import {db} from "@/services/mock/store";
import { included } from "@/features/shop/rules";
// Public invitation route — independent layout, no dashboard chrome.
// Production: served as static-first edge HTML; guest name comes from the URL and is
// rendered client-side only so personalized content is never shared-cached.
import { useParams, useSearchParams } from "react-router-dom";
import { useQuery } from "@tanstack/react-query";
import { invitationService } from "@/services/invitations";
import InvitationRenderer from "@/features/invitation-runtime/InvitationRenderer";

export default function PublicInvitation() {
  const { slug } = useParams();
  const [params] = useSearchParams();
  const q = useQuery({ queryKey: ["public-invitation", slug], queryFn: () => invitationService.getPublicBySlug(slug!), retry: false, staleTime: 5 * 60_000 });
  const guest=db.guests.find(g=>g.invitationId===q.data?.id && g.token===params.get("g"));
  const guestName = guest?.name ?? (params.get("to") ?? "").slice(0,80);

  if (q.isError) {
    return (
      <div className="flex min-h-svh items-center justify-center bg-[#F4F3EC] p-6 text-center text-[#2E342D]" data-testid="public-invitation-not-found">
        <div>
          <p className="font-heading text-3xl">Undangan tidak tersedia</p>
          <p className="mt-2 text-sm opacity-70">Undangan ini belum dipublikasikan, telah berakhir, atau tautannya salah.</p>
        </div>
      </div>
    );
  }
  if (!q.data) return <div className="min-h-svh bg-[#F4F3EC]" />;
  return (
    <InvitationRenderer
      hideBrand={!!included(q.data,"brand")} content={q.data.content} mode="live" guestName={guestName}
      invitationId={q.data.id} slug={q.data.slug} guestToken={guest?.token}
    />
  );
}
