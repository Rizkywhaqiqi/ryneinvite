import { publicInvitationService } from "@/services/publicInvitation";
// Public invitation route — independent layout, no dashboard chrome.
// Production: served as static-first edge HTML; guest name comes from the URL and is
// rendered client-side only so personalized content is never shared-cached.

import { useQuery } from "@tanstack/react-query";

import InvitationRenderer from "@/features/invitation-runtime/InvitationRenderer";

export default function PublicInvitation({
  slug,
  search,
}: {
  slug: string;
  search: string;
}) {
  const params = new URLSearchParams(search);
  const q = useQuery({
    queryKey: ["public-invitation", slug],
    queryFn: () => publicInvitationService.getPublicBySlug(slug),
    retry: false,
    staleTime: 0,
    gcTime: 0,
  });
  const token = params.get("g") || "";
  const access = useQuery({
    queryKey: ["personal-invitation", q.data?.id, token],
    enabled: !!q.data && !!token,
    queryFn: () => publicInvitationService.resolveGuest(q.data!.id, token),
    retry: false,
    staleTime: 0,
    gcTime: 0,
  });
  const guest = access.data;
  const guestName = guest?.name ?? (params.get("to") ?? "").slice(0, 80);
  if (q.isError) {
    return (
      <div
        className="flex min-h-svh items-center justify-center bg-[#F4F3EC] p-6 text-center text-[#2E342D]"
        data-testid="public-invitation-not-found"
      >
        <div>
          <p className="font-heading text-3xl">Undangan tidak tersedia</p>
          <p className="mt-2 text-sm opacity-70">
            Undangan ini belum dipublikasikan, telah berakhir, atau tautannya
            salah.
          </p>
        </div>
      </div>
    );
  }
  if (!q.data || (token && access.isPending))
    return <div className="min-h-svh bg-[#F4F3EC]" />;
  return (
    <InvitationRenderer
      key={JSON.stringify([q.data.id, token, guestName])}
      hideBrand={q.data.hideBrand}
      content={q.data.content}
      mode="live"
      guestName={guestName}
      invitationId={q.data.id}
      slug={q.data.slug}
      guestToken={guest ? token : undefined}
      seats={guest?.seats}
    />
  );
}
