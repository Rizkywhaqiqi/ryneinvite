import { useQuery } from "@tanstack/react-query";
import { invitationService } from "@/services/invitations";
import { useSession } from "@/hooks/useSession";

// Shared query hooks — one cache key per resource so components never fetch independently.
export function useMyInvitations() {
  const s = useSession();
  return useQuery({
    queryKey: ["invitations", s?.userId],
    queryFn: () => invitationService.listMine(s!.userId, { pageSize: 100, sort: "updatedAt" }),
    enabled: !!s,
  });
}

export function useInvitation(id: string | undefined) {
  return useQuery({
    queryKey: ["invitation", id],
    queryFn: () => invitationService.get(id!),
    enabled: !!id,
    retry: false,
  });
}
