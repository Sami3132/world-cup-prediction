import { PageContainer } from "./page-container";

export interface TopBarProps {
  title: string;
  action?: React.ReactNode;
}

/** Sticky 52px page header: title + optional contextual action. */
export function TopBar({ title, action }: TopBarProps) {
  return (
    <header className="sticky top-0 z-40 border-b border-border bg-bg/80 backdrop-blur-md pt-safe">
      <PageContainer>
        <div className="flex h-[52px] items-center justify-between">
          <h1 className="text-base font-bold">{title}</h1>
          {action}
        </div>
      </PageContainer>
    </header>
  );
}
