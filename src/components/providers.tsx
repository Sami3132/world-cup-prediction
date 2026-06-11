"use client";

import { Suspense, useState } from "react";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { TopLoader } from "@/components/ui/top-loader";

/** App-wide client providers (TanStack Query for server-state caching). */
export function Providers({ children }: { children: React.ReactNode }) {
  const [queryClient] = useState(
    () =>
      new QueryClient({
        defaultOptions: {
          queries: {
            staleTime: 30_000,
            refetchOnWindowFocus: false,
            retry: 1,
          },
        },
      }),
  );

  return (
    <QueryClientProvider client={queryClient}>
      {/* useSearchParams in TopLoader needs a Suspense boundary. */}
      <Suspense fallback={null}>
        <TopLoader />
      </Suspense>
      {children}
    </QueryClientProvider>
  );
}
