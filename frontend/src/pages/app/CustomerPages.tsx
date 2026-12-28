import { included } from "@/features/shop/rules";
import { useState } from "react";
import { Link, useNavigate, useParams } from "react-router-dom";
import { useMutation, useQuery, useQueryClient, keepPreviousData } from "@tanstack/react-query";
import { toast } from "sonner";
import { Plus, Pencil, Trash2, MessageCircle, Download, EyeOff, Eye, RefreshCw, Lock } from "lucide-react";
import { PackageDialog, OrderKindBadge } from "@/features/packages/components";
import { TIER_LABEL } from "@/features/packages/tiers";
import { Button } from "@/components/ui/button";
import { buttonVariants } from "@/components/ui/buttonVariants";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { Dialog, DialogContent, DialogFooter, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { PageHeader, StatusBadge, EmptyState, SectionCard, StatBlock, ConfirmDialog, CopyButton, ShareButton, SearchInput, Pagination, Skeleton, ErrorState } from "@/components/shared";
import { whatsappUrl } from "@/lib/whatsapp";
import { guestService, rsvpService, guestbookService } from "@/services/guests";
import { checkoutService } from "@/services/checkout";
import { referralService, walletService, withdrawalService, bankService } from "@/services/referral";
import { settingsService } from "@/services/settings";
import { useInvitation, useMyInvitations } from "@/features/invitations/hooks";
import { InvitationSubnav } from "./InvitationPages";
import { publicUrl } from "@/features/invitations/publicUrl";
import { useSession, useSessionActions } from "@/hooks/useSession";
import { useDebounced } from "@/hooks/useDebounced";
import { formatDateTime, formatIDR, formatDate } from "@/lib/format";
import type { Guest, Order } from "@/types";
import { cn } from "@/lib/utils";

function exportCsv(name: string, rows: (string | number)[][]) {
  const csv = rows.map((r) => r.map((c) => `"${String(c).replace(/"/g, '""')}"`).join(",")).join("\n");
  const url = URL.createObjectURL(new Blob([csv], { type: "text/csv;charset=utf-8" }));
  const a = document.createElement("a");
  a.href = url; a.download = name; a.click();
  setTimeout(() => URL.revokeObjectURL(url), 1000);
}

export function GuestsPage() {
  const { id } = useParams();
  const qc = useQueryClient();
  const inv = useInvitation(id);
  const owner = useSession();
  const allowed=!!owner&&inv.data?.ownerId===owner.userId;
  const [search, setSearch] = useState("");
  const [group, setGroup] = useState("all");
  const [page, setPage] = useState(1);
  const [edit, setEdit] = useState<Partial<Guest> | null>(null);
  const [del, setDel] = useState<Guest | null>(null);
  const ds = useDebounced(search);
  const params = { search: ds, page, pageSize: 20, filters: { group }, sort: "name", dir: "asc" as const };
  const q = useQuery({ queryKey: ["guests", id, params], queryFn: () => guestService.list(id!, params), placeholderData: keepPreviousData, enabled: !!id&&allowed });
  const all = useQuery({ queryKey: ["guests", id, "groups"], queryFn: () => guestService.list(id!, { pageSize: 100 }), enabled: !!id&&allowed });
  const groups = [...new Set((all.data?.items ?? []).map((g) => g.group).filter(Boolean))];
  const inval = () => qc.invalidateQueries({ queryKey: ["guests", id] });
  const save = useMutation({
    mutationFn: (g: Partial<Guest>) => g.id ? guestService.update(g.id, g) : guestService.add({ invitationId: id!, name: g.name ?? "", group: g.group ?? "", phone: g.phone ?? "", note: g.note ?? "" }),
    onSuccess: () => { setEdit(null); inval(); toast.success("Tamu disimpan"); },
  });
  const remove = useMutation({ mutationFn: (gid: string) => guestService.remove(gid), onSuccess: () => { setDel(null); inval(); toast.success("Tamu dihapus"); } });
  const importOn = settingsService.isEnabled("guest_import");
  const qrOn = inv.data?.paid&&included(inv.data,"qr");

  const link = (g: Guest) => inv.data ? `${publicUrl(inv.data)}?g=${g.token}` : "";
  const waText = (g: Guest) => `Kepada Yth. ${g.name},\n\nTanpa mengurangi rasa hormat, kami mengundang Anda untuk hadir di acara kami: ${inv.data?.title}.\n\nInfo lengkap: ${link(g)}\n\nTerima kasih.`;

  if(inv.isError || (inv.data&&!allowed))return <ErrorState message="Undangan tidak tersedia."/>;
  if (!inv.data) return <Skeleton className="h-64" />;
  return (
    <>
      <PageHeader eyebrow="Tamu" title={inv.data.title} actions={<Button onClick={() => setEdit({ name: "", group: "", phone: "", note: "" })} data-testid="guest-add-btn"><Plus className="h-4 w-4" />Tambah tamu</Button>} />
      <InvitationSubnav id={inv.data.id} />
      {inv.data.status !== "published" && <p className="mb-4 border-l-2 border-info bg-info/10 px-3 py-2 text-xs text-info">Tautan personal aktif setelah undangan dipublikasikan.</p>}
      <div className="mb-4 flex flex-col gap-2 sm:flex-row">
        <SearchInput value={search} onChange={(v) => { setSearch(v); setPage(1); }} placeholder="Cari tamu..." testId="guest-search" />
        <Select value={group} onValueChange={(v) => { setGroup(v); setPage(1); }}>
          <SelectTrigger className="h-10 sm:w-44" data-testid="guest-group-filter"><SelectValue>{(v) => (v === "all" ? "Semua grup" : (v as string))}</SelectValue></SelectTrigger>
          <SelectContent><SelectItem value="all">Semua grup</SelectItem>{groups.map((g) => <SelectItem key={g} value={g}>{g}</SelectItem>)}</SelectContent>
        </Select>
        <div className="flex gap-2 sm:ml-auto">
          <Button variant="outline" size="sm" disabled={!importOn} title={importOn ? "" : "Fitur lanjutan — belum diaktifkan"} data-testid="guest-import-btn"><Lock className="h-3.5 w-3.5" />Impor CSV/Excel</Button>
          <Link className={buttonVariants({variant:"outline",size:"sm"})} data-testid="guest-qr-btn" to={qrOn?"/app/invitations/"+id+"?scan=1":"/app/invitations/"+id}>{qrOn?"QR check-in":"Lihat paket untuk QR"}</Link>
        </div>
      </div>
      {q.data?.items.length === 0 ? <EmptyState title="Belum ada tamu" description="Tambahkan tamu untuk membuat tautan undangan personal." /> : (
        <div className="border border-border bg-card">
          <Table>
            <TableHeader><TableRow><TableHead>Nama</TableHead><TableHead className="hidden sm:table-cell">Grup</TableHead><TableHead>RSVP</TableHead><TableHead className="hidden md:table-cell">Catatan</TableHead><TableHead className="text-right">Aksi</TableHead></TableRow></TableHeader>
            <TableBody>
              {q.data?.items.map((g) => (
                <TableRow key={g.id} data-testid={`guest-row-${g.id}`}>
                  <TableCell className="font-medium">{g.name}<p className="text-xs font-normal text-muted-foreground sm:hidden">{g.group}</p></TableCell>
                  <TableCell className="hidden sm:table-cell">{g.group || "—"}</TableCell>
                  <TableCell><StatusBadge status={g.rsvpStatus} /></TableCell>
                  <TableCell className="hidden max-w-[12rem] truncate md:table-cell">{g.note || "—"}</TableCell>
                  <TableCell>
                    <div className="flex justify-end gap-1">
                      <CopyButton value={link(g)} label="Salin tautan" size="icon-sm" variant="ghost" testId={`guest-copy-${g.id}`} toastLabel="Tautan personal disalin" />
                      <a href={whatsappUrl(waText(g))} target="_blank" rel="noopener noreferrer" className={buttonVariants({ size: "icon-sm", variant: "ghost" })} aria-label="Kirim via WhatsApp" data-testid={`guest-wa-${g.id}`}><MessageCircle className="h-3.5 w-3.5" /></a>
                      <Button size="icon-sm" variant="ghost" onClick={() => setEdit(g)} aria-label="Edit" data-testid={`guest-edit-${g.id}`}><Pencil className="h-3.5 w-3.5" /></Button>
                      <Button size="icon-sm" variant="ghost" onClick={() => setDel(g)} aria-label="Hapus" data-testid={`guest-delete-${g.id}`}><Trash2 className="h-3.5 w-3.5 text-destructive" /></Button>
                    </div>
                  </TableCell>
                </TableRow>
              ))}
            </TableBody>
          </Table>
        </div>
      )}
      {q.data && <Pagination page={q.data.page} totalPages={q.data.totalPages} total={q.data.total} onPage={setPage} testId="guest-pagination" />}

      <Dialog open={!!edit} onOpenChange={(o) => !o && setEdit(null)}>
        <DialogContent data-testid="guest-dialog">
          <DialogHeader><DialogTitle>{edit?.id ? "Edit tamu" : "Tambah tamu"}</DialogTitle></DialogHeader>
          {edit && (
            <form id="guest-form" className="space-y-3" onSubmit={(e) => { e.preventDefault(); if (!edit.name?.trim()) { toast.error("Nama wajib diisi"); return; } save.mutate(edit); }}>
              <div><Label htmlFor="g-name">Nama *</Label><Input id="g-name" value={edit.name ?? ""} onChange={(e) => setEdit({ ...edit, name: e.target.value })} className="mt-1" data-testid="guest-name-input" /></div>
              <div><Label htmlFor="g-group">Grup</Label><Input id="g-group" list="guest-groups" value={edit.group ?? ""} onChange={(e) => setEdit({ ...edit, group: e.target.value })} className="mt-1" data-testid="guest-group-input" /><datalist id="guest-groups">{groups.map((g) => <option key={g} value={g} />)}</datalist></div>
              <div><Label htmlFor="g-phone">Nomor WhatsApp</Label><Input id="g-phone" inputMode="tel" value={edit.phone ?? ""} onChange={(e) => setEdit({ ...edit, phone: e.target.value })} className="mt-1" data-testid="guest-phone-input" /></div>
              <div><Label htmlFor="g-note">Catatan</Label><Textarea id="g-note" value={edit.note ?? ""} onChange={(e) => setEdit({ ...edit, note: e.target.value })} className="mt-1" data-testid="guest-note-input" /></div>
            </form>
          )}
          <DialogFooter><Button variant="outline" onClick={() => setEdit(null)}>Batal</Button><Button type="submit" form="guest-form" data-testid="guest-save-btn">Simpan</Button></DialogFooter>
        </DialogContent>
      </Dialog>
      {del && <ConfirmDialog open onOpenChange={(o) => !o && setDel(null)} title="Hapus tamu?" description={`${del.name} akan dihapus beserta tautan personalnya.`} confirmLabel="Hapus" destructive onConfirm={() => remove.mutate(del.id)} testId="confirm-guest-delete" />}
    </>
  );
}

export function RsvpPage() {
  const { id } = useParams();
  const inv = useInvitation(id);
  const owner = useSession();
  const allowed=!!owner&&inv.data?.ownerId===owner.userId;
  const [status, setStatus] = useState("all");
  const [search, setSearch] = useState("");
  const [page, setPage] = useState(1);
  const ds = useDebounced(search);
  const params = { search: ds, page, pageSize: 20, filters: { status }, sort: "createdAt" };
  const q = useQuery({ queryKey: ["rsvp", id, params], queryFn: () => rsvpService.list(id!, params), placeholderData: keepPreviousData, enabled: !!id&&allowed });
  const sum = useQuery({ queryKey: ["rsvp-summary", id], queryFn: () => rsvpService.summary(id!), enabled: !!id&&allowed });
  if(inv.isError || (inv.data&&!allowed))return <ErrorState message="Undangan tidak tersedia."/>;
  if (!inv.data) return <Skeleton className="h-64" />;
  const evName = (eid: string | null) => inv.data!.content.schedules.find((s) => s.id === eid)?.title ?? "—";
  return (
    <>
      <PageHeader eyebrow="RSVP" title={inv.data.title} actions={<>
        <Button variant="outline" size="sm" onClick={() => { void q.refetch(); void sum.refetch(); }} data-testid="rsvp-refresh"><RefreshCw className="h-3.5 w-3.5" />Muat ulang</Button>
        <Button variant="outline" size="sm" onClick={async () => { const all = await rsvpService.list(id!, { pageSize: 100 }); exportCsv(`rsvp-${inv.data!.slug}.csv`, [["Nama", "Status", "Jumlah", "Acara", "Pesan", "Waktu"], ...all.items.map((r) => [r.name, r.status, r.count, evName(r.eventId), r.message, r.createdAt])]); }} data-testid="rsvp-export"><Download className="h-3.5 w-3.5" />Ekspor CSV</Button>
      </>} />
      <InvitationSubnav id={inv.data.id} />
      <div className="mb-6 grid grid-cols-2 gap-3 md:grid-cols-4">
        <StatBlock testId="rsvp-stat-attending" label="Hadir" value={sum.data?.attending ?? 0} hint={`${sum.data?.seats ?? 0} kursi`} />
        <StatBlock testId="rsvp-stat-undecided" label="Ragu-ragu" value={sum.data?.undecided ?? 0} />
        <StatBlock testId="rsvp-stat-not" label="Tidak hadir" value={sum.data?.notAttending ?? 0} />
        <StatBlock testId="rsvp-stat-pending" label="Belum merespons" value={sum.data?.pending ?? 0} />
      </div>
      <div className="mb-4 flex flex-col gap-2 sm:flex-row">
        <SearchInput value={search} onChange={(v) => { setSearch(v); setPage(1); }} placeholder="Cari nama..." testId="rsvp-search" />
        <div className="flex gap-1.5 overflow-x-auto">
          {["all", "attending", "undecided", "not_attending"].map((s) => (
            <button key={s} type="button" onClick={() => { setStatus(s); setPage(1); }} aria-pressed={status === s} data-testid={`rsvp-filter-${s}`} className={cn("shrink-0 border px-3 py-1.5 text-xs", status === s ? "border-foreground bg-foreground text-background" : "border-border")}>
              {{ all: "Semua", attending: "Hadir", undecided: "Ragu", not_attending: "Tidak hadir" }[s]}
            </button>
          ))}
        </div>
      </div>
      {q.data?.items.length === 0 ? <EmptyState title="Belum ada respons RSVP" description="Respons tamu akan muncul di sini." /> : (
        <ul className="divide-y divide-border border border-border bg-card">
          {q.data?.items.map((r) => (
            <li key={r.id} className="flex flex-col gap-1 p-4 sm:flex-row sm:items-start sm:justify-between" data-testid={`rsvp-row-${r.id}`}>
              <div className="min-w-0"><p className="font-medium">{r.name}</p>{r.message && <p className="mt-1 text-sm text-muted-foreground">{r.message}</p>}<p className="mt-1 text-xs text-muted-foreground">{evName(r.eventId)} · {formatDateTime(r.createdAt)}</p></div>
              <div className="flex shrink-0 items-center gap-2"><span className="text-xs text-muted-foreground">{r.count} org</span><StatusBadge status={r.status} /></div>
            </li>
          ))}
        </ul>
      )}
      {q.data && <Pagination page={q.data.page} totalPages={q.data.totalPages} total={q.data.total} onPage={setPage} testId="rsvp-pagination" />}
    </>
  );
}

export function GuestbookPage() {
  const { id } = useParams();
  const qc = useQueryClient();
  const inv = useInvitation(id);
  const owner = useSession();
  const allowed=!!owner&&inv.data?.ownerId===owner.userId;
  const [page, setPage] = useState(1);
  const [del, setDel] = useState<string | null>(null);
  const q = useQuery({ queryKey: ["guestbook-mod", id, page], queryFn: () => guestbookService.listModeration(id!, { page, pageSize: 20, sort: "createdAt" }), placeholderData: keepPreviousData, enabled: !!id&&allowed });
  const inval = () => qc.invalidateQueries({ queryKey: ["guestbook-mod", id] });
  const toggle = useMutation({ mutationFn: (g: { id: string; status: "visible" | "hidden" }) => guestbookService.setStatus(g.id, g.status), onSuccess: inval });
  const remove = useMutation({ mutationFn: (gid: string) => guestbookService.remove(gid), onSuccess: () => { setDel(null); inval(); toast.success("Ucapan dihapus"); } });
  if(inv.isError || (inv.data&&!allowed))return <ErrorState message="Undangan tidak tersedia."/>;
  if (!inv.data) return <Skeleton className="h-64" />;
  return (
    <>
      <PageHeader eyebrow="Buku tamu" title={inv.data.title} description={`Buku tamu ${inv.data.content.guestbook.enabled ? "aktif" : "nonaktif"} — ubah di editor > Pengaturan.`} />
      <InvitationSubnav id={inv.data.id} />
      {q.data?.items.length === 0 ? <EmptyState title="Belum ada ucapan" /> : (
        <ul className="divide-y divide-border border border-border bg-card">
          {q.data?.items.map((g) => (
            <li key={g.id} className={cn("flex gap-4 p-4", g.status === "hidden" && "opacity-60")} data-testid={`guestbook-row-${g.id}`}>
              <div className="min-w-0 flex-1"><p className="font-medium">{g.name} <StatusBadge status={g.status} className="ml-2" /></p><p className="mt-1 text-sm whitespace-pre-line text-muted-foreground">{g.message}</p><p className="mt-1 text-xs text-muted-foreground">{formatDateTime(g.createdAt)}</p></div>
              <div className="flex shrink-0 gap-1">
                <Button size="icon-sm" variant="ghost" onClick={() => toggle.mutate({ id: g.id, status: g.status === "visible" ? "hidden" : "visible" })} aria-label={g.status === "visible" ? "Sembunyikan" : "Tampilkan"} data-testid={`guestbook-toggle-${g.id}`}>{g.status === "visible" ? <EyeOff className="h-3.5 w-3.5" /> : <Eye className="h-3.5 w-3.5" />}</Button>
                <Button size="icon-sm" variant="ghost" onClick={() => setDel(g.id)} aria-label="Hapus" data-testid={`guestbook-delete-${g.id}`}><Trash2 className="h-3.5 w-3.5 text-destructive" /></Button>
              </div>
            </li>
          ))}
        </ul>
      )}
      {q.data && <Pagination page={q.data.page} totalPages={q.data.totalPages} total={q.data.total} onPage={setPage} testId="guestbook-pagination" />}
      {del && <ConfirmDialog open onOpenChange={(o) => !o && setDel(null)} title="Hapus ucapan?" description="Ucapan akan dihapus permanen dari buku tamu." confirmLabel="Hapus" destructive onConfirm={() => remove.mutate(del)} testId="confirm-guestbook-delete" />}
    </>
  );
}

export function OrdersPage() {
  const s = useSession()!;
  const q = useQuery({ queryKey: ["orders", s.userId], queryFn: () => checkoutService.listMine(s.userId) });
  const invs = useMyInvitations();
  const [upgradeFor, setUpgradeFor] = useState<string | null>(null);
  // Offer "Naik paket" on the latest paid order of each invitation that is not yet Infinity.
  const latestPaid = new Map<string, string>();
  for (const o of q.data ?? []) if (o.status === "paid" && !latestPaid.has(o.invitationId)) latestPaid.set(o.invitationId, o.id);
  const upgradable = (o: Order) => latestPaid.get(o.invitationId) === o.id && (invs.data?.items ?? []).some((i) => i.id === o.invitationId && i.paid && i.packageCode !== "infinity");
  return (
    <>
      <PageHeader title="Pesanan" description="Riwayat pesanan baru dan upgrade paket." />
      {upgradeFor && <PackageDialog invitationId={upgradeFor} open onOpenChange={(o) => !o && setUpgradeFor(null)} />}
      {q.data?.length === 0 ? <EmptyState title="Belum ada pesanan" /> : (
        <div className="border border-border bg-card"><Table>
          <TableHeader><TableRow><TableHead>Nomor</TableHead><TableHead className="hidden sm:table-cell">Undangan</TableHead><TableHead>Jenis</TableHead><TableHead>Total</TableHead><TableHead>Status</TableHead><TableHead /></TableRow></TableHeader>
          <TableBody>{q.data?.map((o) => (
            <TableRow key={o.id} data-testid={`order-row-${o.id}`}>
              <TableCell><Link to={`/app/orders/${o.id}`} className="font-mono text-xs hover:underline">{o.number}</Link><p className="text-xs text-muted-foreground">{formatDate(o.createdAt)}</p></TableCell>
              <TableCell className="hidden sm:table-cell">{o.invitationTitle}<p className="text-xs text-muted-foreground">{o.packageName}</p></TableCell>
              <TableCell><OrderKindBadge kind={o.kind} testId={`order-kind-${o.id}`} /></TableCell>
              <TableCell className="font-mono text-xs">{formatIDR(o.total)}</TableCell><TableCell><StatusBadge status={o.status} /></TableCell>
              <TableCell className="text-right">{upgradable(o) && <Button size="xs" variant="outline" onClick={() => setUpgradeFor(o.invitationId)} data-testid={`order-upgrade-${o.id}`}>Naik paket</Button>}</TableCell>
            </TableRow>))}
          </TableBody></Table></div>
      )}
    </>
  );
}

export function OrderDetail() {
  const { id } = useParams();
  const o = useQuery({ queryKey: ["order", id], queryFn: () => checkoutService.getOrder(id!), retry: false });
  const owner=useSession();
  if (o.isError||(o.data&&o.data.userId!==owner?.userId)) return <ErrorState message="Pesanan tidak ditemukan." />;
  const d = o.data;
  if (!d) return <Skeleton className="h-40" />;
  return (
    <>
      <PageHeader eyebrow="Pesanan" title={d.number} actions={<StatusBadge status={d.status} />} />
      <SectionCard title="Detail" testId="order-detail">
        <dl className="grid gap-3 text-sm sm:grid-cols-2">
          <div><dt className="text-xs text-muted-foreground">Undangan</dt><dd>{d.invitationTitle}</dd></div>
          <div><dt className="text-xs text-muted-foreground">Jenis</dt><dd className="mt-0.5"><OrderKindBadge kind={d.kind} testId="order-detail-kind" /></dd></div>
          <div><dt className="text-xs text-muted-foreground">Paket</dt><dd data-testid="order-detail-package">{d.kind === "upgrade" && d.fromPackageCode ? `${TIER_LABEL[d.fromPackageCode]} → ${TIER_LABEL[d.packageCode]}` : d.packageName}</dd></div>
          <div><dt className="text-xs text-muted-foreground">{d.kind === "upgrade" ? "Selisih harga reguler" : d.addonOnly?"100 QR tamu tambahan":"Harga paket"}</dt><dd className="font-mono">{formatIDR(d.addonOnly?d.extraCost??0:d.amount)}</dd></div>
          <div><dt className="text-xs text-muted-foreground">Biaya layanan</dt><dd>Rp0</dd></div><div><dt className="text-xs text-muted-foreground">Potongan</dt><dd className="font-mono">{formatIDR(d.referralDiscount + d.couponDiscount)} {d.referralCode && `(referral ${d.referralCode})`} {d.couponCode && `(kupon ${d.couponCode})`}</dd></div>
          <div><dt className="text-xs text-muted-foreground">Total</dt><dd className="font-mono font-semibold">{formatIDR(d.total)}</dd></div>
          <div><dt className="text-xs text-muted-foreground">Dibuat</dt><dd>{formatDateTime(d.createdAt)}</dd></div>
        </dl>
        {["pending", "failed", "expired"].includes(d.status) && <Link to={`/payment/${d.id}`} className={cn(buttonVariants({ size: "sm" }), "mt-5")} data-testid="order-pay-btn">Lanjutkan pembayaran</Link>}
      </SectionCard>
    </>
  );
}

export function ReferralPage({ history = false }: { history?: boolean }) {
  const s = useSession()!;
  const me = useQuery({ queryKey: ["referral-me", s.userId], queryFn: () => referralService.me(s.userId) });
  const sum = useQuery({ queryKey: ["referral-summary", s.userId], queryFn: () => referralService.summary(s.userId) });
  const wallet = useQuery({ queryKey: ["wallet", s.userId], queryFn: () => walletService.summary(s.userId) });
  const [page, setPage] = useState(1);
  const hist = useQuery({ queryKey: ["referral-history", s.userId, page], queryFn: () => referralService.history(s.userId, { page, pageSize: history ? 20 : 5, sort: "createdAt" }), placeholderData: keepPreviousData });
  const waText = me.data ? `Bikin undangan digital elegan di RyneInvite. Pakai kode ${me.data.code} saat checkout: ${me.data.url}` : "";
  return (
    <>
      <PageHeader eyebrow="Refer & Earn" title={history ? "Riwayat referral" : "Program referral Anda"} actions={!history && <Link to="/app/referral/history" className={buttonVariants({ variant: "outline", size: "sm" })} data-testid="referral-history-link">Riwayat lengkap</Link>} />
      {!history && (
        <>
          <SectionCard title="Kode & tautan Anda" testId="referral-share">
            <div className="grid gap-4 md:grid-cols-2">
              <div><p className="text-xs text-muted-foreground">Kode referral</p><div className="mt-1 flex items-center gap-2"><code className="border border-border bg-muted px-3 py-2 font-mono text-lg" data-testid="referral-code">{me.data?.code}</code><CopyButton value={me.data?.code ?? ""} testId="referral-copy-code" toastLabel="Kode disalin" /></div></div>
              <div className="min-w-0"><p className="text-xs text-muted-foreground">Tautan referral</p><div className="mt-1 flex items-center gap-2"><code className="min-w-0 flex-1 truncate border border-border bg-muted px-3 py-2 font-mono text-xs" data-testid="referral-url">{me.data?.url}</code><CopyButton value={me.data?.url ?? ""} testId="referral-copy-link" toastLabel="Tautan disalin" /></div></div>
            </div>
            <div className="mt-4 flex flex-wrap gap-2">
              <a href={whatsappUrl(waText)} target="_blank" rel="noopener noreferrer" className={buttonVariants({ size: "sm" })} data-testid="referral-share-wa"><MessageCircle className="h-3.5 w-3.5" />Bagikan via WhatsApp</a>
              <ShareButton url={me.data?.url ?? ""} text={waText} testId="referral-share-native" />
            </div>
          </SectionCard>
          <div className="my-6 grid grid-cols-2 gap-3 lg:grid-cols-5">
            <StatBlock testId="referral-rate" label="Komisi" value="Sesuai paket" />
            <StatBlock testId="referral-successful" label="Referral berhasil" value={sum.data?.successful ?? 0} />
            <StatBlock testId="referral-pending" label="Komisi tertunda" value={formatIDR(sum.data?.pendingCommission ?? 0)} />
            <StatBlock testId="referral-available" label="Saldo tersedia" value={formatIDR(wallet.data?.available ?? 0)} />
            <StatBlock testId="referral-withdrawn" label="Sudah dicairkan" value={formatIDR(wallet.data?.paid ?? 0)} />
          </div>
          <SectionCard title="Kampanye aktif" testId="referral-campaigns" className="mb-6"><p className="text-sm">Komisi dihitung dari pembayaran paket setelah diskon, sesuai ketentuan saat checkout.</p></SectionCard>
        </>
      )}
      <SectionCard title="Riwayat komisi" testId="referral-history">
        {hist.data?.items.length === 0 ? <EmptyState title="Belum ada komisi" description="Bagikan tautan Anda untuk mulai mendapatkan komisi." /> : (
          <ul className="divide-y divide-border">{hist.data?.items.map((r) => (
            <li key={r.id} className="flex items-center justify-between gap-3 py-3 text-sm" data-testid={`commission-row-${r.id}`}>
              <div className="min-w-0"><p className="truncate font-medium">{r.referredUserName}</p><p className="text-xs text-muted-foreground">{formatDate(r.createdAt)} · rate {r.commissionRate}%{r.campaign && ` · ${r.campaign}`}</p></div>
              <div className="flex items-center gap-2"><span className="font-mono text-xs">{formatIDR(r.commissionAmount)}</span><StatusBadge status={r.status} /></div>
            </li>))}
          </ul>
        )}
        {history && hist.data && <Pagination page={hist.data.page} totalPages={hist.data.totalPages} total={hist.data.total} onPage={setPage} />}
      </SectionCard>
      {!history && <p className="mt-4 text-xs text-muted-foreground">Cara kerja: bagikan kode → teman membeli paket → komisi tercatat "menunggu" → disetujui setelah masa tahan → dapat dicairkan. Komisi diverifikasi oleh sistem; pembelian dengan kode sendiri tidak dihitung.</p>}
    </>
  );
}

export function WalletPage({ list = false }: { list?: boolean }) {
  const s = useSession()!;
  const qc = useQueryClient();
  const wallet = useQuery({ queryKey: ["wallet", s.userId], queryFn: () => walletService.summary(s.userId) });
  const wds = useQuery({ queryKey: ["withdrawals", s.userId], queryFn: () => withdrawalService.list(s.userId, { sort: "requestedAt", pageSize: 50 }) });
  const cancel = useMutation({ mutationFn: (id: string) => withdrawalService.cancel(id), onSuccess: () => { qc.invalidateQueries({ queryKey: ["withdrawals"] }); qc.invalidateQueries({ queryKey: ["wallet"] }); toast.success("Permintaan dibatalkan"); }, onError: (e: Error) => toast.error(e.message) });
  const w = wallet.data;
  return (
    <>
      <PageHeader eyebrow="Saldo" title={list ? "Riwayat pencairan" : "Saldo komisi"} actions={<Link to="/app/withdrawals/new" className={buttonVariants()} data-testid="wallet-withdraw-btn">Ajukan pencairan</Link>} />
      {!list && (
        <div className="mb-6 grid grid-cols-2 gap-3 lg:grid-cols-4">
          <StatBlock testId="wallet-pending" label="Menunggu" value={formatIDR(w?.pending ?? 0)} hint={`Masa tahan ${w?.holdingDays ?? 0} hari`} />
          <StatBlock testId="wallet-available" label="Tersedia" value={formatIDR(w?.available ?? 0)} />
          <StatBlock testId="wallet-reserved" label="Dalam proses" value={formatIDR(w?.reserved ?? 0)} />
          <StatBlock testId="wallet-paid" label="Dibayar" value={formatIDR(w?.paid ?? 0)} />
        </div>
      )}
      <SectionCard title="Permintaan pencairan" testId="withdrawal-list" action={!list && <Link to="/app/withdrawals" className="text-xs text-olive underline">Semua</Link>}>
        {wds.data?.items.length === 0 ? <EmptyState title="Belum ada pencairan" /> : (
          <ul className="divide-y divide-border">{wds.data?.items.map((x) => (
            <li key={x.id} className="flex flex-wrap items-center justify-between gap-2 py-3 text-sm" data-testid={`withdrawal-row-${x.id}`}>
              <div><p className="font-mono">{formatIDR(x.amount)}</p><p className="text-xs text-muted-foreground">{x.bankName} •••{x.accountNumber.slice(-4)} · {formatDateTime(x.requestedAt)}</p>{x.adminNote && <p className="text-xs text-muted-foreground">Catatan admin: {x.adminNote}</p>}</div>
              <div className="flex items-center gap-2"><StatusBadge status={x.status} />{["requested", "review"].includes(x.status) && <Button size="xs" variant="ghost" onClick={() => cancel.mutate(x.id)} data-testid={`withdrawal-cancel-${x.id}`}>Batalkan</Button>}</div>
            </li>))}
          </ul>
        )}
      </SectionCard>
      <p className="mt-4 text-xs text-muted-foreground">Pencairan diproses manual melalui transfer bank. Minimum {formatIDR(w?.minWithdrawal ?? 0)}. Pencairan otomatis belum tersedia.</p>
    </>
  );
}

export function WithdrawalNew() {
  const s = useSession()!;
  const nav = useNavigate();
  const qc = useQueryClient();
  const wallet = useQuery({ queryKey: ["wallet", s.userId], queryFn: () => walletService.summary(s.userId) });
  const banks = useQuery({ queryKey: ["bank", s.userId], queryFn: () => bankService.list(s.userId) });
  const [amount, setAmount] = useState(0);
  const [review, setReview] = useState(false);
  const bank = banks.data?.[0];
  const w = wallet.data;
  const err = !bank ? "Atur rekening bank terlebih dahulu." : w && amount < w.minWithdrawal ? `Minimum pencairan ${formatIDR(w.minWithdrawal)}.` : w && amount > w.available ? "Melebihi saldo tersedia." : "";
  const submit = useMutation({
    mutationFn: () => withdrawalService.create({ userId: s.userId, amount, bankName: bank!.bankName, accountNumber: bank!.accountNumber, accountHolder: bank!.accountHolder }),
    onSuccess: () => { qc.invalidateQueries({ queryKey: ["withdrawals"] }); qc.invalidateQueries({ queryKey: ["wallet"] }); toast.success("Permintaan pencairan dikirim"); nav("/app/withdrawals"); },
    onError: (e: Error) => toast.error(e.message),
  });
  return (
    <>
      <PageHeader eyebrow="Pencairan" title="Ajukan pencairan" />
      <div className="max-w-lg space-y-5">
        <SectionCard title="Rekening tujuan" testId="withdraw-bank">
          {bank ? <p className="text-sm">{bank.bankName} · <span className="font-mono">{bank.accountNumber}</span> · a.n. {bank.accountHolder}</p> : <p className="text-sm">Belum ada rekening. <Link to="/app/settings/bank" className="text-olive underline" data-testid="withdraw-setup-bank">Atur rekening</Link></p>}
        </SectionCard>
        <SectionCard title="Nominal" testId="withdraw-amount-card">
          <p className="mb-2 text-xs text-muted-foreground">Saldo tersedia: <span className="font-mono">{formatIDR(w?.available ?? 0)}</span></p>
          <Input type="number" inputMode="numeric" min={0} value={amount || ""} onChange={(e) => { setAmount(Number(e.target.value)); setReview(false); }} placeholder="50000" className="font-mono" data-testid="withdraw-amount-input" aria-describedby="wd-err" />
          {amount > 0 && err && <p id="wd-err" role="alert" className="mt-2 text-xs text-destructive" data-testid="withdraw-error">{err}</p>}
        </SectionCard>
        {!review ? (
          <Button disabled={!!err || !amount} onClick={() => setReview(true)} data-testid="withdraw-review-btn">Tinjau permintaan</Button>
        ) : (
          <SectionCard title="Konfirmasi" testId="withdraw-review">
            <p className="text-sm">Cairkan <strong className="font-mono">{formatIDR(amount)}</strong> ke {bank?.bankName} {bank?.accountNumber}?</p>
            <p className="mt-2 text-xs text-muted-foreground">Dana akan ditahan hingga admin memproses transfer manual.</p>
            <div className="mt-4 flex gap-2"><Button variant="outline" onClick={() => setReview(false)}>Ubah</Button><Button onClick={() => submit.mutate()} disabled={submit.isPending} data-testid="withdraw-submit-btn">Kirim permintaan</Button></div>
          </SectionCard>
        )}
      </div>
    </>
  );
}

export function SettingsPage({ tab }: { tab: "profile" | "security" | "bank" }) {
  const s = useSession()!;
  const { end } = useSessionActions();
  const nav = useNavigate();
  const qc = useQueryClient();
  const banks = useQuery({ queryKey: ["bank", s.userId], queryFn: () => bankService.list(s.userId) });
  const [bank, setBank] = useState<{ bankName: string; accountNumber: string; accountHolder: string } | null>(null);
  const b = bank ?? banks.data?.[0] ?? { bankName: "BCA", accountNumber: "", accountHolder: "" };
  const saveBank = useMutation({ mutationFn: () => bankService.save(s.userId, b), onSuccess: () => { qc.invalidateQueries({ queryKey: ["bank"] }); toast.success("Rekening disimpan"); } });
  const tabs = [["profile", "Profil"], ["security", "Keamanan"], ["bank", "Rekening bank"]] as const;
  return (
    <>
      <PageHeader title="Pengaturan akun" />
      <nav className="mb-6 flex gap-1 border-b border-border">{tabs.map(([k, l]) => <Link key={k} to={`/app/settings/${k}`} data-testid={`settings-tab-${k}`} className={cn("border-b-2 px-3 py-2.5 text-sm", tab === k ? "border-olive font-medium" : "border-transparent text-muted-foreground")}>{l}</Link>)}</nav>
      <div className="max-w-lg">
        {tab === "profile" && (
          <form className="space-y-4" onSubmit={(e) => { e.preventDefault(); toast.success("Profil disimpan (demo)"); }} data-testid="settings-profile-form">
            <div><Label htmlFor="p-name">Nama</Label><Input id="p-name" defaultValue={s.name} className="mt-1" data-testid="settings-name" /></div>
            <div><Label htmlFor="p-email">Email</Label><Input id="p-email" defaultValue={s.email} disabled className="mt-1" /></div>
            <p className="text-xs text-muted-foreground">Penautan akun Google & email akan tersedia setelah integrasi Better Auth.</p>
            <Button type="submit" data-testid="settings-profile-save">Simpan</Button>
          </form>
        )}
        {tab === "security" && (
          <div className="space-y-5">
            <SectionCard title="Sesi aktif"><p className="text-sm">Perangkat ini · {navigator.userAgent.includes("Mobile") ? "Ponsel" : "Desktop"}</p><Button size="sm" variant="outline" className="mt-3" onClick={() => { end(); toast.success("Keluar dari semua perangkat (demo)"); nav("/"); }} data-testid="settings-logout-all">Keluar dari semua perangkat</Button></SectionCard>
            <SectionCard title="Autentikasi dua faktor"><p className="text-sm text-muted-foreground">MFA akan tersedia pada fase berikutnya.</p></SectionCard>
          </div>
        )}
        {tab === "bank" && (
          <form className="space-y-4" onSubmit={(e) => { e.preventDefault(); if (!b.accountNumber || !b.accountHolder) { toast.error("Lengkapi data rekening"); return; } saveBank.mutate(); }} data-testid="settings-bank-form">
            <div><Label htmlFor="b-bank">Bank</Label><Input id="b-bank" value={b.bankName} onChange={(e) => setBank({ ...b, bankName: e.target.value })} className="mt-1" data-testid="settings-bank-name" /></div>
            <div><Label htmlFor="b-no">Nomor rekening</Label><Input id="b-no" inputMode="numeric" value={b.accountNumber} onChange={(e) => setBank({ ...b, accountNumber: e.target.value.replace(/\D/g, "") })} className="mt-1 font-mono" data-testid="settings-bank-number" /></div>
            <div><Label htmlFor="b-holder">Nama pemilik</Label><Input id="b-holder" value={b.accountHolder} onChange={(e) => setBank({ ...b, accountHolder: e.target.value })} className="mt-1" data-testid="settings-bank-holder" /></div>
            <p className="text-xs text-muted-foreground">Data rekening adalah informasi keuangan terbatas dan hanya digunakan untuk pencairan komisi.</p>
            <Button type="submit" data-testid="settings-bank-save">Simpan rekening</Button>
          </form>
        )}
      </div>
    </>
  );
}

export function CustomerHelp() {
  return (
    <>
      <PageHeader title="Bantuan" description="Panduan singkat dan cara menghubungi dukungan." />
      <div className="grid gap-4 md:grid-cols-2">
        <SectionCard title="Panduan"><ul className="space-y-2 text-sm"><li><Link to="/how-it-works" className="underline">Cara kerja RyneInvite</Link></li><li><Link to="/faq" className="underline">Pertanyaan umum</Link></li><li><Link to="/help" className="underline">Pusat bantuan</Link></li></ul></SectionCard>
        <SectionCard title="Hubungi dukungan"><p className="text-sm">Email: halo@ryneinvite.id</p><Link to="/contact" className={cn(buttonVariants({ size: "sm" }), "mt-3")} data-testid="help-contact">Kirim pesan</Link></SectionCard>
      </div>
    </>
  );
}
