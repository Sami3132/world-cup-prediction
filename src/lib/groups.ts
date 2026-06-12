import "server-only";
import { createAdminClient } from "./supabase/admin";
import { normalizeInviteCode, slugify } from "./utils";
import type { Database, GroupRow } from "./supabase/types";

/**
 * Groups data layer.
 *
 * These helpers run on the SERVER ONLY and use the service-role (admin) client,
 * so they BYPASS Row Level Security. Authorization is therefore enforced *in code*
 * here: every read takes the acting user's app id and filters by it.
 *
 * Why not the RLS server client? The `group_members` SELECT policy self-references
 * `group_members` (`group_id IN (SELECT group_id FROM group_members WHERE ...)`),
 * which Postgres rejects as infinite recursion. Until that policy is replaced with a
 * SECURITY DEFINER `is_group_member()` helper (see PROJECT_SUMMARY known gaps), the
 * admin client is the pragmatic, recursion-free path. Never expose these to the client.
 */

export interface GroupSummary {
  id: string;
  name: string;
  slug: string;
  description: string | null;
  isPublic: boolean;
  memberCount: number;
  isAdmin: boolean;
}

export interface GroupMemberLite {
  userId: string;
  username: string;
  favoriteCountry: string;
  isAdmin: boolean;
  joinedAt: string;
}

export interface GroupDetail extends GroupSummary {
  inviteCode: string;
  adminId: string;
  /** Whether the viewer is a member (false for non-members viewing a public group). */
  isMember: boolean;
  members: GroupMemberLite[];
}

/** Public, code-only view shown on the invite landing page (no membership required). */
export interface GroupInvitePreview {
  name: string;
  slug: string;
  description: string | null;
  memberCount: number;
}

const MAX_SLUG_RETRIES = 5;

/** Count members for a set of group ids in one query → Map<groupId, count>. */
async function memberCounts(groupIds: string[]): Promise<Map<string, number>> {
  const counts = new Map<string, number>();
  if (groupIds.length === 0) return counts;
  const admin = createAdminClient();
  const { data } = await admin
    .from("group_members")
    .select("group_id")
    .in("group_id", groupIds);
  for (const row of data ?? []) {
    counts.set(row.group_id, (counts.get(row.group_id) ?? 0) + 1);
  }
  return counts;
}

function toSummary(g: GroupRow, count: number, userId: string): GroupSummary {
  return {
    id: g.id,
    name: g.name,
    slug: g.slug,
    description: g.description,
    isPublic: g.is_public,
    memberCount: count,
    isAdmin: g.admin_id === userId,
  };
}

/** Groups the user belongs to (newest first). */
export async function getMyGroups(userId: string): Promise<GroupSummary[]> {
  const admin = createAdminClient();
  const { data: memberships } = await admin
    .from("group_members")
    .select("group_id")
    .eq("user_id", userId);

  const ids = (memberships ?? []).map((m) => m.group_id);
  if (ids.length === 0) return [];

  const { data: groups } = await admin
    .from("groups")
    .select("*")
    .in("id", ids)
    .order("created_at", { ascending: false });

  const counts = await memberCounts(ids);
  return (groups ?? []).map((g) => toSummary(g, counts.get(g.id) ?? 0, userId));
}

/** Public groups for discovery, excluding ones the user is already in. */
export async function getPublicGroups(
  userId: string,
  limit = 20,
): Promise<GroupSummary[]> {
  const admin = createAdminClient();
  const [{ data: groups }, { data: mine }] = await Promise.all([
    admin
      .from("groups")
      .select("*")
      .eq("is_public", true)
      .order("created_at", { ascending: false })
      .limit(limit),
    admin.from("group_members").select("group_id").eq("user_id", userId),
  ]);

  const mineSet = new Set((mine ?? []).map((m) => m.group_id));
  const visible = (groups ?? []).filter((g) => !mineSet.has(g.id));
  const counts = await memberCounts(visible.map((g) => g.id));
  return visible.map((g) => toSummary(g, counts.get(g.id) ?? 0, userId));
}

/** True if the user is a member of the group. */
export async function isMember(
  groupId: string,
  userId: string,
): Promise<boolean> {
  const admin = createAdminClient();
  const { data } = await admin
    .from("group_members")
    .select("id")
    .eq("group_id", groupId)
    .eq("user_id", userId)
    .maybeSingle();
  return !!data;
}

/**
 * Full group detail for a viewer. Returns null if the group doesn't exist or the
 * viewer may not see it (private + not a member). Members get the invite code + roster.
 */
export async function getGroupForViewer(
  slug: string,
  userId: string,
): Promise<GroupDetail | null> {
  const admin = createAdminClient();
  const { data: group } = await admin
    .from("groups")
    .select("*")
    .eq("slug", slug)
    .maybeSingle();
  if (!group) return null;

  const member = await isMember(group.id, userId);
  if (!member && !group.is_public) return null;

  const { data: memberRows } = await admin
    .from("group_members")
    .select("user_id, joined_at")
    .eq("group_id", group.id)
    .order("joined_at", { ascending: true });

  // Fetch the member profiles separately (the hand-authored types carry no FK
  // relationship metadata, so we avoid an embedded join and merge in code).
  const memberIds = (memberRows ?? []).map((m) => m.user_id);
  const profiles = new Map<string, { username: string; favorite_country: string }>();
  if (memberIds.length > 0) {
    const { data: users } = await admin
      .from("users")
      .select("id, username, favorite_country")
      .in("id", memberIds);
    for (const u of users ?? []) {
      profiles.set(u.id, {
        username: u.username,
        favorite_country: u.favorite_country,
      });
    }
  }

  const members: GroupMemberLite[] = (memberRows ?? []).map((m) => {
    const u = profiles.get(m.user_id);
    return {
      userId: m.user_id,
      username: u?.username ?? "unknown",
      favoriteCountry: u?.favorite_country ?? "",
      isAdmin: m.user_id === group.admin_id,
      joinedAt: m.joined_at,
    };
  });

  return {
    ...toSummary(group, members.length, userId),
    inviteCode: group.invite_code,
    adminId: group.admin_id,
    isMember: member,
    members,
  };
}

/** Public preview of a group by invite code, for the invite landing page. */
export async function getGroupByInviteCode(
  code: string,
): Promise<GroupInvitePreview | null> {
  const admin = createAdminClient();
  const { data: group } = await admin
    .from("groups")
    .select("id, name, slug, description")
    .eq("invite_code", code)
    .maybeSingle();
  if (!group) return null;

  const counts = await memberCounts([group.id]);
  return {
    name: group.name,
    slug: group.slug,
    description: group.description,
    memberCount: counts.get(group.id) ?? 0,
  };
}

export interface CreateGroupInput {
  name: string;
  description?: string | null;
  isPublic: boolean;
  inviteCode?: string | null;
}

export type CreateGroupResult =
  | { ok: true; slug: string; inviteCode: string }
  | { ok: false; error: string };

/**
 * Create a group owned by `userId` and add them as the first member.
 * Retries on the (rare) slug collision since slugify appends a random suffix.
 */
export async function createGroup(
  userId: string,
  input: CreateGroupInput,
): Promise<CreateGroupResult> {
  const admin = createAdminClient();
  const inviteCode = normalizeInviteCode(input.inviteCode ?? input.name);

  if (!inviteCode) {
    return { ok: false, error: "Invite link is required" };
  }

  const { data: existingInvite } = await admin
    .from("groups")
    .select("id")
    .eq("invite_code", inviteCode)
    .maybeSingle();
  if (existingInvite) {
    return { ok: false, error: "Invite link is already taken" };
  }

  for (let attempt = 0; attempt < MAX_SLUG_RETRIES; attempt++) {
    const slug = slugify(input.name);
    const { data: group, error } = await admin
      .from("groups")
      .insert({
        name: input.name,
        slug,
        invite_code: inviteCode,
        admin_id: userId,
        is_public: input.isPublic,
        description: input.description ?? null,
      })
      .select("id, slug, invite_code")
      .single();

    if (error) {
      // 23505 = unique violation; only retry when it's the slug that clashed.
      if ((error as { code?: string }).code === "23505") {
        const [{ data: slugTaken }, { data: inviteTaken }] = await Promise.all([
          admin
            .from("groups")
            .select("id")
            .eq("slug", slug)
            .maybeSingle(),
          admin
            .from("groups")
            .select("id")
            .eq("invite_code", inviteCode)
            .maybeSingle(),
        ]);

        if (inviteTaken) {
          return { ok: false, error: "Invite link is already taken" };
        }
        if (slugTaken) {
          continue;
        }
        return { ok: false, error: "Could not create group" };
      }
      return { ok: false, error: "Could not create group" };
    }

    const { error: memberError } = await admin
      .from("group_members")
      .insert({ group_id: group.id, user_id: userId });
    if (memberError) {
      return { ok: false, error: "Group created but membership failed" };
    }

    return { ok: true, slug: group.slug, inviteCode: group.invite_code };
  }

  return { ok: false, error: "Could not generate a unique group link" };
}

export type JoinResult =
  | { ok: true; slug: string; name: string; alreadyMember: boolean }
  | { ok: false; error: string };

/** Add `userId` to the group identified by `code`. Idempotent for existing members. */
export async function joinByInviteCode(
  userId: string,
  code: string,
): Promise<JoinResult> {
  const admin = createAdminClient();
  const { data: group } = await admin
    .from("groups")
    .select("id, slug, name")
    .eq("invite_code", code)
    .maybeSingle();
  if (!group) return { ok: false, error: "Invalid or expired invite" };

  if (await isMember(group.id, userId)) {
    return { ok: true, slug: group.slug, name: group.name, alreadyMember: true };
  }

  const { error } = await admin
    .from("group_members")
    .insert({ group_id: group.id, user_id: userId });

  if (error) {
    // 23505 = raced another join; treat as success (already a member now).
    if ((error as { code?: string }).code === "23505") {
      return {
        ok: true,
        slug: group.slug,
        name: group.name,
        alreadyMember: true,
      };
    }
    return { ok: false, error: "Could not join group" };
  }

  return { ok: true, slug: group.slug, name: group.name, alreadyMember: false };
}

// ─── Admin mutations ────────────────────────────────────────────────
// All verify authorization in code (the admin client bypasses RLS). RLS alone
// can't express these: there's no DELETE policy on `groups`, and the
// `group_members` DELETE policy only lets a user remove *themselves*.

/** A mutation result with an HTTP-ish status to map onto the route response. */
export type MutationResult =
  | { ok: true }
  | { ok: false; error: string; status: number };

async function getGroupAuthInfo(
  slug: string,
): Promise<{ id: string; adminId: string } | null> {
  const admin = createAdminClient();
  const { data } = await admin
    .from("groups")
    .select("id, admin_id")
    .eq("slug", slug)
    .maybeSingle();
  return data ? { id: data.id, adminId: data.admin_id } : null;
}

export interface UpdateGroupPatch {
  name?: string;
  description?: string | null;
  isPublic?: boolean;
}

/** Edit a group's settings. Admin only. */
export async function updateGroup(
  userId: string,
  slug: string,
  patch: UpdateGroupPatch,
): Promise<MutationResult> {
  const info = await getGroupAuthInfo(slug);
  if (!info) return { ok: false, error: "Group not found", status: 404 };
  if (info.adminId !== userId) {
    return { ok: false, error: "Only the admin can edit this group", status: 403 };
  }

  const update: Database["public"]["Tables"]["groups"]["Update"] = {};
  if (patch.name !== undefined) update.name = patch.name;
  if (patch.description !== undefined) update.description = patch.description;
  if (patch.isPublic !== undefined) update.is_public = patch.isPublic;
  if (Object.keys(update).length === 0) return { ok: true };

  const admin = createAdminClient();
  const { error } = await admin.from("groups").update(update).eq("id", info.id);
  if (error) return { ok: false, error: "Could not update group", status: 500 };
  return { ok: true };
}

/** Delete a group (cascades members). Admin only. */
export async function deleteGroup(
  userId: string,
  slug: string,
): Promise<MutationResult> {
  const info = await getGroupAuthInfo(slug);
  if (!info) return { ok: false, error: "Group not found", status: 404 };
  if (info.adminId !== userId) {
    return { ok: false, error: "Only the admin can delete this group", status: 403 };
  }

  const admin = createAdminClient();
  const { error } = await admin.from("groups").delete().eq("id", info.id);
  if (error) return { ok: false, error: "Could not delete group", status: 500 };
  return { ok: true };
}

/** Remove another member. Admin only; the admin cannot remove themselves. */
export async function removeMember(
  userId: string,
  slug: string,
  targetUserId: string,
): Promise<MutationResult> {
  const info = await getGroupAuthInfo(slug);
  if (!info) return { ok: false, error: "Group not found", status: 404 };
  if (info.adminId !== userId) {
    return { ok: false, error: "Only the admin can remove members", status: 403 };
  }
  if (targetUserId === info.adminId) {
    return {
      ok: false,
      error: "The admin can't be removed — delete the group instead",
      status: 400,
    };
  }

  const admin = createAdminClient();
  const { error } = await admin
    .from("group_members")
    .delete()
    .eq("group_id", info.id)
    .eq("user_id", targetUserId);
  if (error) return { ok: false, error: "Could not remove member", status: 500 };
  return { ok: true };
}

/** Leave a group. Any member except the admin (who must delete the group). */
export async function leaveGroup(
  userId: string,
  slug: string,
): Promise<MutationResult> {
  const info = await getGroupAuthInfo(slug);
  if (!info) return { ok: false, error: "Group not found", status: 404 };
  if (info.adminId === userId) {
    return {
      ok: false,
      error: "As admin, delete the group instead of leaving",
      status: 400,
    };
  }

  const admin = createAdminClient();
  const { error } = await admin
    .from("group_members")
    .delete()
    .eq("group_id", info.id)
    .eq("user_id", userId);
  if (error) return { ok: false, error: "Could not leave group", status: 500 };
  return { ok: true };
}
