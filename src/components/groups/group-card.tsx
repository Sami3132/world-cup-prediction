import Link from "next/link";
import { ChevronRightIcon } from "@heroicons/react/24/outline";
import { Badge } from "@/components/ui/badge";
import type { GroupSummary } from "@/lib/groups";

/** A row in the "my groups" list — links into the group detail page. */
export function GroupCard({ group }: { group: GroupSummary }) {
  return (
    <Link
      href={`/groups/${group.slug}`}
      className="flex items-center gap-3 rounded-2xl border border-border-s bg-surface p-4 transition-colors hover:bg-s2"
    >
      <div className="min-w-0 flex-1">
        <div className="flex items-center gap-2">
          <span className="truncate font-semibold text-text">{group.name}</span>
          {group.isAdmin && <Badge variant="accent">Admin</Badge>}
        </div>
        <p className="mt-0.5 text-sm text-t2">
          {group.memberCount} {group.memberCount === 1 ? "member" : "members"}
          {!group.isPublic && " · Private"}
        </p>
      </div>
      <ChevronRightIcon className="h-5 w-5 shrink-0 text-t3" />
    </Link>
  );
}
