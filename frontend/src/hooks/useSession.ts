// Session state hook — wraps the mock auth service with TanStack Query so every
// component shares one cached session (no repeated session checks on navigation).
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { authService } from "@/services/auth";
import type { Session } from "@/types";

export const SESSION_KEY = ["session"] as const;

export function useSession() {
  const { data } = useQuery({
    queryKey: SESSION_KEY,
    queryFn: () => authService.me(),
    initialData: () => authService.me(),
    staleTime: Infinity,
  });
  return data ?? null;
}

export function useSessionActions() {
  const qc = useQueryClient();
  return {
    begin(session: Session) {
      authService.setSession(session);
      qc.clear();
      qc.setQueryData(SESSION_KEY, session);
    },
    end() {
      authService.logout();
      qc.clear();
      qc.setQueryData(SESSION_KEY, null);
    },
  };
}
