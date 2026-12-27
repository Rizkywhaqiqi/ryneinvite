import { QueryClient } from "@tanstack/react-query";

// One shared server-state cache for the whole app (request dedup + caching).
// - No refetch on window focus/tab switch, no background polling.
// - Controlled retries with exponential backoff; never retry 4xx (incl. auth/validation);
//   429 respects Retry-After once the production adapter surfaces it.
// - Mutations never auto-retry (financial ops need backend idempotency first).
export const queryClient = new QueryClient({
  defaultOptions: {
    queries: {
      staleTime: 60_000,
      gcTime: 10 * 60_000,
      refetchOnWindowFocus: false,
      retry: (count, err) => {
        const status = (err as { status?: number }).status ?? 0;
        if (status >= 400 && status < 500 && status !== 429) return false;
        return count < 2;
      },
      retryDelay: (attempt) => Math.min(1000 * 2 ** attempt, 8000),
    },
    mutations: { retry: false },
  },
});
