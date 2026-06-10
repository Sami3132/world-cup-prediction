import Link from "next/link";
import { ChevronLeftIcon } from "@heroicons/react/24/outline";
import { TopBar } from "@/components/layout/top-bar";
import { PageContainer } from "@/components/layout/page-container";
import { CreateGroupForm } from "@/components/groups/create-group-form";

export default function NewGroupPage() {
  return (
    <>
      <TopBar
        title="Create group"
        action={
          <Link
            href="/groups"
            aria-label="Back to groups"
            className="-mr-1 grid h-9 w-9 place-items-center rounded-lg text-t2 hover:bg-s2"
          >
            <ChevronLeftIcon className="h-5 w-5" />
          </Link>
        }
      />
      <PageContainer className="py-6">
        <p className="mb-6 text-sm text-t2">
          Start a group, then share the invite link with friends to compete on
          your own leaderboard.
        </p>
        <CreateGroupForm />
      </PageContainer>
    </>
  );
}
