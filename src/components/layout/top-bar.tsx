import { PageContainer } from "./page-container";
import { AboutButton } from "./about-button";

export interface TopBarProps {
  title: string;
  action?: React.ReactNode;
}

/** Sticky 52px page header: title + optional contextual action + global "About game". */
export function TopBar({ title, action }: TopBarProps) {
  return (
    <header className="sticky top-0 z-40 border-b border-border bg-bg/80 backdrop-blur-md pt-safe">
      <PageContainer>
        <div className="flex h-[52px] items-center justify-between gap-2">
          <h1 className="min-w-0 truncate text-base font-bold">{title}</h1>
          <div className="flex shrink-0 items-center gap-2">
            {action}
            <AboutButton />
          </div>
        </div>
      </PageContainer>
    </header>
  );
}
