import {labels,count} from "@/features/sales/metrics";
import {thumbnail} from "@/features/studio/manifest";
import Studio from "@/features/studio/Studio";
import {AdminShop} from "@/features/shop/AdminShop";
import { useState, type ReactNode } from "react";
import { Link, useParams, useNavigate } from "react-router-dom";
import { useMutation, useQuery, useQueryClient, keepPreviousData } from "@tanstack/react-query";
import { toast } from "sonner";
import { ResponsiveContainer, BarChart, Bar, XAxis, YAxis, Tooltip, CartesianGrid } from "recharts";
import { Button } from "@/components/ui/button";
import { buttonVariants } from "@/components/ui/buttonVariants";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { Checkbox } from "@/components/ui/checkbox";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { Dialog, DialogContent, DialogFooter, DialogHeader, DialogTitle, DialogDescription } from "@/components/ui/dialog";
import { PageHeader, StatusBadge, StatBlock, SectionCard, ConfirmDialog, SearchInput, Pagination, EmptyState, Skeleton } from "@/components/shared";
import { adminService } from "@/services/admin";

import { CATEGORIES } from "@/config/site";
import { useDebounced } from "@/hooks/useDebounced";
import { formatDate, formatDateTime, formatIDR } from "@/lib/format";
import { cn } from "@/lib/utils";
import type { WithdrawalStatus, PackagePlan, OrderKind } from "@/types";
import { OrderKindBadge } from "@/features/packages/components";
import { TierBadge } from "@/features/packages/TierBadge";
import { TIER_LABEL, TIER_ORDER, type TierCode } from "@/features/packages/tiers";

function DataTable<T>({ rows, cols, testId, empty = "Tidak ada data" }: { rows: T[]; cols: { h: string; c: (r: T) => ReactNode; hide?: boolean }[]; testId: string; empty?: string }) {
  if (rows.length === 0) return <EmptyState title={empty} />;
  return (
    <div className="border border-border bg-card" data-testid={testId}>
      <Table>
        <TableHeader><TableRow>{cols.map((c) => <TableHead key={c.h} className={cn(c.hide && "hidden md:table-cell")}>{c.h}</TableHead>)}</TableRow></TableHeader>
        <TableBody>{rows.map((r, i) => <TableRow key={i}>{cols.map((c) => <TableCell key={c.h} className={cn(c.hide && "hidden md:table-cell")}>{c.c(r)}</TableCell>)}</TableRow>)}</TableBody>
      </Table>
    </div>
  );
}

const RANGES = [[7, "7 hari"], [30, "30 hari"], [90, "90 hari"], [365, "1 tahun"]] as const;

export function AdminOverview() {
  const [range, setRange] = useState(30);
  const q = useQuery({ queryKey: ["admin-dashboard", range], queryFn: () => adminService.dashboard(range) });
  const d = q.data;
  return (
    <>
      <PageHeader eyebrow="Superadmin" title="Overview operasional" actions={
        <div className="flex border border-border" role="group" aria-label="Rentang tanggal">{RANGES.map(([v, l]) => <button key={v} type="button" onClick={() => setRange(v)} aria-pressed={range === v} data-testid={`admin-range-${v}`} className={cn("px-3 py-1.5 text-xs", range === v && "bg-foreground text-background")}>{l}</button>)}</div>
      } />
      <section className="mb-6 rounded-xl border bg-card p-5" data-testid="sales-events">
        <h2 className="font-heading text-xl">Aktivitas pembelian</h2>
        <p className="mt-1 text-sm text-muted-foreground">Jumlah tindakan selama demo di browser ini, termasuk kunjungan berulang. Rentang tanggal di atas hanya untuk ringkasan operasional.</p>
        <dl className="mt-4 grid grid-cols-2 gap-4 sm:grid-cols-4">
          {Object.entries(labels).map(([key,label])=><div key={key}><dt className="text-xs text-muted-foreground">{label}</dt><dd className="text-2xl">{count(key as keyof typeof labels)}</dd></div>)}
        </dl>
      </section>
      {!d ? <Skeleton className="h-40" /> : (
        <>
          <div className="grid grid-cols-2 gap-3 lg:grid-cols-4">
            <StatBlock testId="admin-gross" label="Pendapatan kotor" value={formatIDR(d.grossRevenue)} hint="Harga reguler pesanan lunas" />
            <StatBlock testId="admin-verified" label="Pembayaran terverifikasi" value={formatIDR(d.verifiedPayments)} />
            <StatBlock testId="admin-pending-pay" label="Pembayaran tertunda" value={d.pendingPaymentsCount} hint={formatIDR(d.pendingPaymentsAmount)} />
            <StatBlock testId="admin-customers" label="Total pelanggan" value={d.totalCustomers} hint={`${d.newCustomers} baru`} />
            <StatBlock testId="admin-active-inv" label="Undangan aktif" value={d.activeInvitations} hint={`${d.publishedInvitations} dipublikasikan`} />
            <StatBlock testId="admin-expiring" label="Segera berakhir (30 hr)" value={d.expiringInvitations} />
            <StatBlock testId="admin-ref-orders" label="Pesanan via referral" value={d.referralOrders} />
            <StatBlock testId="admin-pending-comm" label="Komisi tertunda" value={formatIDR(d.pendingCommissions)} />
            <StatBlock testId="admin-pending-wd" label="Penarikan tertunda" value={formatIDR(d.pendingWithdrawals)} />
            <StatBlock testId="admin-opex" label="Biaya operasional" value={formatIDR(d.estimatedOpex)} estimate />
          </div>
          <div className="mt-6 grid gap-6 lg:grid-cols-[1.4fr_1fr]">
            <SectionCard title="Pembayaran terverifikasi (distribusi demo)" testId="admin-chart">
              <div className="h-56"><ResponsiveContainer width="100%" height="100%"><BarChart data={d.series}><CartesianGrid strokeDasharray="3 3" stroke="var(--border)" /><XAxis dataKey="label" fontSize={11} stroke="var(--muted-foreground)" /><YAxis fontSize={11} stroke="var(--muted-foreground)" tickFormatter={(v: number) => `${Math.round(v / 1000)}k`} /><Tooltip formatter={(v: number) => formatIDR(v)} /><Bar dataKey="value" fill="var(--chart-1)" /></BarChart></ResponsiveContainer></div>
            </SectionCard>
            <SectionCard title="Aktivitas admin terbaru" testId="admin-recent-audit">
              <ul className="space-y-2.5 text-sm">{d.recentAudit.map((l) => <li key={l.id}><p>{l.action} — <span className="text-muted-foreground">{l.target}</span></p><p className="text-xs text-muted-foreground">{formatDateTime(l.createdAt)}</p></li>)}</ul>
            </SectionCard>
          </div>
          <div className="mt-6"><SectionCard title="Transaksi terbaru" testId="admin-recent-orders">
            <DataTable testId="admin-recent-orders-table" rows={d.recentOrders} cols={[{ h: "Nomor", c: (o) => <span className="font-mono text-xs">{o.number}</span> }, { h: "Pelanggan", c: (o) => o.userName }, { h: "Total", c: (o) => <span className="font-mono text-xs">{formatIDR(o.total)}</span> }, { h: "Status", c: (o) => <StatusBadge status={o.status} /> }]} />
          </SectionCard></div>
        </>
      )}
    </>
  );
}

export function AdminUsers() {
  const [search, setSearch] = useState("");
  const [status, setStatus] = useState("all");
  const [page, setPage] = useState(1);
  const ds = useDebounced(search);
  const params = { search: ds, page, pageSize: 20, filters: { status, role: "customer" } };
  const q = useQuery({ queryKey: ["admin-users", params], queryFn: () => adminService.users(params), placeholderData: keepPreviousData });
  return (
    <>
      <PageHeader title="Manajemen pengguna" />
      <div className="mb-4 flex flex-col gap-2 sm:flex-row">
        <SearchInput value={search} onChange={(v) => { setSearch(v); setPage(1); }} placeholder="Cari nama/email/kode..." testId="admin-users-search" />
        <div className="flex gap-1.5">{["all", "active", "suspended"].map((s) => <button key={s} type="button" onClick={() => { setStatus(s); setPage(1); }} aria-pressed={status === s} data-testid={`admin-users-filter-${s}`} className={cn("border px-3 py-1.5 text-xs", status === s ? "border-foreground bg-foreground text-background" : "border-border")}>{{ all: "Semua", active: "Aktif", suspended: "Ditangguhkan" }[s]}</button>)}</div>
      </div>
      <DataTable testId="admin-users-table" rows={q.data?.items ?? []} cols={[
        { h: "Nama", c: (u) => <Link to={`/admin/users/${u.id}`} className="font-medium hover:underline" data-testid={`admin-user-link-${u.id}`}>{u.name}<p className="text-xs font-normal text-muted-foreground">{u.email}</p></Link> },
        { h: "Terdaftar", c: (u) => formatDate(u.createdAt), hide: true },
        { h: "Kode", c: (u) => <span className="font-mono text-xs">{u.referralCode}</span>, hide: true },
        { h: "Komisi", c: (u) => `${u.commissionRate}%` },
        { h: "Status", c: (u) => <StatusBadge status={u.status} /> },
      ]} />
      {q.data && <Pagination page={q.data.page} totalPages={q.data.totalPages} total={q.data.total} onPage={setPage} />}
    </>
  );
}

export function AdminUserDetail() {
  const { id } = useParams();
  const qc = useQueryClient();
  const q = useQuery({ queryKey: ["admin-user", id], queryFn: () => adminService.user(id!), retry: false });
  const [rateOpen, setRateOpen] = useState(false);
  const [rate, setRate] = useState(0);
  const [eff, setEff] = useState(new Date().toISOString().slice(0, 10));
  const [reason, setReason] = useState("");
  const [confirmRate, setConfirmRate] = useState(false);
  const [suspend, setSuspend] = useState(false);
  const [notes, setNotes] = useState<string | null>(null);
  const inval = () => { qc.invalidateQueries({ queryKey: ["admin-user", id] }); qc.invalidateQueries({ queryKey: ["admin-users"] }); };
  const upd = useMutation({ mutationFn: () => adminService.updateCommission(id!, { rate, effectiveDate: eff, reason }), onSuccess: () => { setConfirmRate(false); setRateOpen(false); setReason(""); inval(); toast.success("Rate komisi diperbarui"); }, onError: (e: Error) => { setConfirmRate(false); toast.error(e.message); } });
  const st = useMutation({ mutationFn: (s: "active" | "suspended") => adminService.setUserStatus(id!, s), onSuccess: () => { setSuspend(false); inval(); } });
  const sn = useMutation({ mutationFn: () => adminService.setUserNotes(id!, notes ?? ""), onSuccess: () => { inval(); toast.success("Catatan disimpan"); } });
  if (q.isError) return <EmptyState title="Pengguna tidak ditemukan" />;
  const d = q.data;
  if (!d) return <Skeleton className="h-40" />;
  const u = d.user;
  return (
    <>
      <PageHeader eyebrow="Pengguna" title={u.name} description={`${u.email} · terdaftar ${formatDate(u.createdAt)}`} actions={<>
        <StatusBadge status={u.status} />
        <Button size="sm" variant={u.status === "active" ? "destructive" : "default"} onClick={() => setSuspend(true)} data-testid="admin-user-suspend">{u.status === "active" ? "Tangguhkan" : "Aktifkan kembali"}</Button>
      </>} />
      <div className="grid gap-6 lg:grid-cols-2">
        <SectionCard title="Komisi referral" testId="admin-user-commission" action={<Button size="xs" onClick={() => { setRate(u.commissionRate); setRateOpen(true); }} data-testid="admin-user-change-rate">Ubah rate</Button>}>
          <p className="font-mono text-3xl" data-testid="admin-user-rate">{u.commissionRate}%</p>
          <p className="text-xs text-muted-foreground">Kode {u.referralCode} · {d.referrals.length} referral · perubahan tidak mengubah komisi historis</p>
          <ul className="mt-4 space-y-2 text-xs">{d.commissionAudit.map((l) => <li key={l.id} className="border-l-2 border-border pl-2">{l.detail}<br /><span className="text-muted-foreground">{formatDateTime(l.createdAt)} · {l.actor}</span></li>)}</ul>
        </SectionCard>
        <SectionCard title="Catatan admin" testId="admin-user-notes">
          <Textarea value={notes ?? u.adminNotes} onChange={(e) => setNotes(e.target.value)} rows={4} data-testid="admin-user-notes-input" />
          <Button size="sm" className="mt-3" onClick={() => sn.mutate()} data-testid="admin-user-notes-save">Simpan catatan</Button>
        </SectionCard>
        <SectionCard title={`Undangan (${d.invitations.length})`}><ul className="space-y-1.5 text-sm">{d.invitations.map((i) => <li key={i.id} className="flex justify-between"><span className="truncate">{i.title}</span><StatusBadge status={i.status} /></li>)}</ul></SectionCard>
        <SectionCard title={`Pesanan (${d.orders.length})`}><ul className="space-y-1.5 text-sm">{d.orders.map((o) => <li key={o.id} className="flex justify-between gap-2"><span className="font-mono text-xs">{o.number}</span><span className="font-mono text-xs">{formatIDR(o.total)}</span><StatusBadge status={o.status} /></li>)}</ul></SectionCard>
        <SectionCard title="Riwayat komisi"><ul className="space-y-1.5 text-sm">{d.referrals.map((r) => <li key={r.id} className="flex justify-between gap-2"><span>{r.referredUserName} · {r.commissionRate}%</span><span className="font-mono text-xs">{formatIDR(r.commissionAmount)}</span></li>)}</ul></SectionCard>
        <SectionCard title="Riwayat penarikan"><ul className="space-y-1.5 text-sm">{d.withdrawals.map((w) => <li key={w.id} className="flex justify-between gap-2"><span className="font-mono text-xs">{formatIDR(w.amount)}</span><StatusBadge status={w.status} /></li>)}</ul></SectionCard>
      </div>
      <Dialog open={rateOpen} onOpenChange={setRateOpen}>
        <DialogContent data-testid="admin-rate-dialog">
          <DialogHeader><DialogTitle>Ubah rate komisi</DialogTitle><DialogDescription>Rate sebelumnya: {u.commissionRate}%. Hanya berlaku untuk komisi baru.</DialogDescription></DialogHeader>
          <div className="space-y-3">
            <div><Label htmlFor="r-rate">Rate baru (%)</Label><Input id="r-rate" type="number" min={0} max={50} value={rate} onChange={(e) => setRate(Number(e.target.value))} className="mt-1" data-testid="admin-rate-input" /></div>
            <div><Label htmlFor="r-eff">Tanggal berlaku</Label><Input id="r-eff" type="date" value={eff} onChange={(e) => setEff(e.target.value)} className="mt-1" data-testid="admin-rate-effective" /></div>
            <div><Label htmlFor="r-reason">Alasan *</Label><Textarea id="r-reason" value={reason} onChange={(e) => setReason(e.target.value)} className="mt-1" data-testid="admin-rate-reason" /></div>
          </div>
          <DialogFooter><Button variant="outline" onClick={() => setRateOpen(false)}>Batal</Button><Button disabled={!reason.trim()} onClick={() => setConfirmRate(true)} data-testid="admin-rate-continue">Lanjut</Button></DialogFooter>
        </DialogContent>
      </Dialog>
      {confirmRate && <ConfirmDialog open onOpenChange={setConfirmRate} title="Konfirmasi perubahan rate" description={`${u.commissionRate}% → ${rate}% mulai ${eff}. Tercatat di audit log.`} onConfirm={() => upd.mutate()} testId="confirm-rate" />}
      {suspend && <ConfirmDialog open onOpenChange={setSuspend} title={u.status === "active" ? "Tangguhkan akun?" : "Aktifkan kembali akun?"} description="Perubahan status dicatat di audit log." destructive={u.status === "active"} onConfirm={() => st.mutate(u.status === "active" ? "suspended" : "active")} testId="confirm-suspend" />}
    </>
  );
}

export function AdminInvitations() {
  const [search, setSearch] = useState("");
  const ds = useDebounced(search);
  const q = useQuery({ queryKey: ["admin-invitations", ds], queryFn: () => adminService.invitations({ search: ds, pageSize: 50 }) });
  return (
    <>
      <PageHeader title="Manajemen undangan" />
      <div className="mb-4"><SearchInput value={search} onChange={setSearch} placeholder="Cari undangan..." testId="admin-inv-search" /></div>
      <DataTable testId="admin-invitations-table" rows={q.data?.items ?? []} cols={[{ h: "Judul", c: (i) => <span className="font-medium">{i.title}</span> }, { h: "Pemilik", c: (i) => i.ownerName, hide: true }, { h: "Template", c: (i) => i.templateName, hide: true }, { h: "Kunjungan", c: (i) => i.views }, { h: "Status", c: (i) => <StatusBadge status={i.status} /> }]} />
    </>
  );
}

export function AdminTemplates() {
  const q = useQuery({ queryKey: ["admin-templates"], queryFn: () => adminService.templates() });
  const [tier, setTier] = useState<"all" | TierCode>("all");
  const rows = (q.data ?? []).filter((t) => tier === "all" || t.tier === tier);
  return (
    <>
      <Studio/>
      <PageHeader title="Manajemen template" description="Paket minimum menentukan paket mana yang dapat memakai template." actions={<Link to="/admin/templates/new" className={buttonVariants()} data-testid="admin-template-new">Template baru</Link>} />
      <div className="mb-4 flex gap-1.5 overflow-x-auto">{(["all", ...TIER_ORDER] as const).map((k) => <button key={k} type="button" onClick={() => setTier(k)} aria-pressed={tier === k} data-testid={`admin-templates-filter-${k}`} className={cn("shrink-0 border px-3 py-1.5 text-xs", tier === k ? "border-foreground bg-foreground text-background" : "border-border")}>{k === "all" ? `Semua (${q.data?.length ?? 0})` : `${TIER_LABEL[k]} (${(q.data ?? []).filter((t) => t.tier === k).length})`}</button>)}</div>
      <DataTable testId="admin-templates-table" rows={rows} cols={[
        { h: "Template", c: (t) => <Link to={t.series?"/admin/templates":`/admin/templates/${t.id}`} className="flex items-center gap-3 hover:underline" data-testid={`admin-template-link-${t.id}`}>{t.thumbnail && <img src={thumbnail(t,80)} alt="" className="h-10 w-8 object-cover" />}<span className="font-medium">{t.name}</span></Link> },
        { h: "Paket minimum", c: (t) => <TierBadge tier={t.tier} testId={`admin-template-tier-${t.id}`} /> },
        { h: "Versi", c: (t) => <span className="font-mono text-xs">{t.version}</span>, hide: true },
        { h: "Kategori", c: (t) => t.categoryIds.length, hide: true },
        { h: "Status", c: (t) => <StatusBadge status={t.status} /> },
      ]} />
    </>
  );
}

export function AdminTemplateForm() {
  const { id } = useParams();
  const nav = useNavigate();
  const qc = useQueryClient();
  const isNew = !id;
  const q = useQuery({ queryKey: ["admin-template", id], queryFn: () => adminService.template(id!), enabled: !isNew });
  const [form, setForm] = useState<{ name: string; style: string; thumbnail: string; categoryIds: string[]; status: "draft" | "published" | "archived"; version: string; tier: TierCode } | null>(null);
  const f = form ?? (q.data ? { name: q.data.name, style: q.data.style, thumbnail: q.data.thumbnail, categoryIds: q.data.categoryIds, status: q.data.status, version: q.data.version, tier: q.data.tier } : { name: "", style: "Modern", thumbnail: "", categoryIds: [], status: "draft" as const, version: "0.1.0", tier: "essential" as TierCode });
  const save = useMutation({ mutationFn: () => adminService.saveTemplate({ ...(id ? { id } : {}), ...f }), onSuccess: (t) => { qc.invalidateQueries({ queryKey: ["admin-templates"] }); qc.invalidateQueries({ queryKey: ["templates"] }); toast.success("Template disimpan"); if (isNew) nav(`/admin/templates/${t.id}`); } });
  return (
    <>
      <PageHeader eyebrow="Template" title={isNew ? "Template baru" : f.name} actions={!isNew && <StatusBadge status={f.status} />} />
      <div className="grid gap-6 lg:grid-cols-2">
        <SectionCard title="Metadata" testId="admin-template-meta">
          <div className="space-y-3">
            <div><Label htmlFor="t-name">Nama</Label><Input id="t-name" value={f.name} onChange={(e) => setForm({ ...f, name: e.target.value })} className="mt-1" data-testid="admin-template-name" /></div>
            <div><Label htmlFor="t-style">Gaya</Label><Input id="t-style" value={f.style} onChange={(e) => setForm({ ...f, style: e.target.value })} className="mt-1" /></div>
            <div><Label htmlFor="t-thumb">URL thumbnail (WebP)</Label><Input id="t-thumb" value={f.thumbnail} onChange={(e) => setForm({ ...f, thumbnail: e.target.value })} className="mt-1" /></div>
            <fieldset><legend className="text-sm font-medium">Kompatibilitas kategori</legend><div className="mt-2 grid grid-cols-2 gap-2">{CATEGORIES.map((c) => <label key={c.id} className="flex items-center gap-2 text-sm"><Checkbox checked={f.categoryIds.includes(c.id)} onCheckedChange={(on) => setForm({ ...f, categoryIds: on ? [...f.categoryIds, c.id] : f.categoryIds.filter((x) => x !== c.id) })} />{c.name}</label>)}</div></fieldset>
            <fieldset><legend className="text-sm font-medium">Paket minimum</legend>
              <div className="mt-2 flex flex-wrap gap-1.5" role="radiogroup">{TIER_ORDER.map((k) => <button key={k} type="button" role="radio" aria-checked={f.tier === k} onClick={() => setForm({ ...f, tier: k })} data-testid={`admin-template-tier-option-${k}`} className={cn("border px-3 py-1.5 text-xs", f.tier === k ? "border-foreground bg-foreground text-background" : "border-border")}>{TIER_LABEL[k]}</button>)}</div>
              <p className="mt-1.5 text-xs text-muted-foreground">Tersedia untuk paket yang dipilih dan semua tingkat di atasnya. Undangan lama tetap memakai template-nya.</p>
            </fieldset>
            <div className="flex gap-1.5">{(["draft", "published", "archived"] as const).map((s) => <button key={s} type="button" onClick={() => setForm({ ...f, status: s })} aria-pressed={f.status === s} data-testid={`admin-template-status-${s}`} className={cn("border px-3 py-1.5 text-xs", f.status === s ? "border-foreground bg-foreground text-background" : "border-border")}>{s}</button>)}</div>
            <Button onClick={() => save.mutate()} disabled={!f.name.trim()} data-testid="admin-template-save">Simpan</Button>
          </div>
        </SectionCard>
        <div className="space-y-6">
          <SectionCard title="Unggah paket template" testId="admin-template-upload">
            <div className="border border-dashed border-border p-5 text-center text-sm text-muted-foreground">Seret file .zip ke sini<p className="mt-2 font-mono text-[0.7rem]">manifest.json · index.html · style.css · motion.js · thumbnail.webp · assets/</p></div>
            <p className="mt-3 text-xs text-muted-foreground">Validasi, ekstraksi, dan penyimpanan ZIP dilakukan oleh backend. Script template tidak pernah dieksekusi di aplikasi admin.</p>
          </SectionCard>
          {!isNew && <SectionCard title="Riwayat versi" testId="admin-template-versions"><ul className="space-y-2 text-sm"><li className="flex justify-between"><span className="font-mono">{f.version}</span><span className="text-xs text-success">Aktif</span></li><li className="flex justify-between"><span className="font-mono">1.0.0</span><Button size="xs" variant="outline" onClick={() => toast.info("Rollback memerlukan backend (demo)")} data-testid="admin-template-rollback">Rollback</Button></li></ul></SectionCard>}
          {!isNew && q.data && <SectionCard title="Kemampuan & pratinjau"><p className="text-sm">{q.data.capabilities.join(", ")}</p><Link to={`/preview/${q.data.slug}`} className="mt-2 inline-block text-sm text-olive underline">Buka pratinjau terisolasi</Link></SectionCard>}
        </div>
      </div>
    </>
  );
}

export function AdminCategories() {
  return (
    <>
      <PageHeader title="Kategori acara" description="Definisi kategori terpusat — kategori baru dapat ditambahkan melalui data API." />
      <DataTable testId="admin-categories-table" rows={CATEGORIES} cols={[{ h: "Urutan", c: (c) => c.order }, { h: "Nama", c: (c) => <span className="font-medium">{c.name}</span> }, { h: "Slug", c: (c) => <span className="font-mono text-xs">{c.slug}</span>, hide: true }, { h: "Skema editor", c: (c) => c.schemaId, hide: true }, { h: "Status", c: (c) => <StatusBadge status={c.status} /> }]} />
    </>
  );
}

export function AdminPackages() {
  const qc = useQueryClient();
  const q = useQuery({ queryKey: ["admin-packages"], queryFn: () => adminService.packages() });
  const [edit, setEdit] = useState<PackagePlan | null>(null);
  const save = useMutation({ mutationFn: () => adminService.savePackage(edit!.code, edit!), onSuccess: () => { setEdit(null); qc.invalidateQueries(); toast.success("Paket diperbarui — pesanan historis tidak berubah"); } });
  return (
    <>
      <PageHeader title="Paket & harga" description="Harga peluncuran berlaku hingga tanggal yang dipilih. Kosongkan untuk periode terbuka. Pesanan menyimpan ketentuan saat checkout." />
      <DataTable testId="admin-packages-table" rows={q.data ?? []} cols={[
        { h: "Paket", c: (p) => <span className="font-medium">{p.name}</span> }, { h: "Saat ini", c: (p) => <span className="font-mono text-xs">{formatIDR(p.price)}</span> },
        { h: "Reguler", c: (p) => <span className="font-mono text-xs">{formatIDR(p.regularPrice)}</span> }, { h: "Kuota", c: (p) => `${p.qrLimit} QR`, hide: true },
        { h: "Foto", c: (p) => p.photoLimit, hide: true }, { h: "Status", c: (p) => <StatusBadge status={p.status === "active" ? "active" : "hidden"} /> },
        { h: "", c: (p) => <Button size="xs" variant="outline" onClick={() => setEdit({ ...p })} data-testid={`admin-package-edit-${p.code}`}>Edit</Button> },
      ]} />
      {save.error&&<p role="alert">{save.error.message}</p>}<AdminShop/>
      <Dialog open={!!edit} onOpenChange={(o) => !o && setEdit(null)}>
        <DialogContent data-testid="admin-package-dialog">
          <DialogHeader><DialogTitle>Edit paket {edit?.name}</DialogTitle></DialogHeader>
          {edit && <div className="grid grid-cols-2 gap-3">
            {([["launchPrice","Harga peluncuran"], ["regularPrice","Harga reguler"],["commission","Komisi (%)"],["voucherCap","Batas voucher (%)"],["hpp","Estimasi total biaya (Rp)"],["qrLimit","QR tamu"],["photoLimit","Foto galeri"]] as const).map(([k, l]) => (
              <div key={k}><Label htmlFor={`pk-${k}`}>{l}</Label><Input id={`pk-${k}`} type="number" value={edit[k]} onChange={(e) => setEdit({ ...edit, [k]: Number(e.target.value) })} className="mt-1 font-mono" data-testid={`admin-package-${k}`} /></div>
            ))}
            <label>Akhir promo<Input type="datetime-local" value={edit.launchEnd} onChange={e=>setEdit({...edit,launchEnd:e.target.value})}/></label>{save.error&&<p role="alert" className="col-span-2 text-sm">{save.error.message}</p>}<label className="col-span-2 flex items-center gap-2 text-sm"><Checkbox checked={edit.status === "active"} onCheckedChange={(c) => setEdit({ ...edit, status: c ? "active" : "hidden" })} />Tampilkan di katalog publik</label>
          </div>}
          <DialogFooter><Button variant="outline" onClick={() => setEdit(null)}>Batal</Button><Button onClick={() => save.mutate()} data-testid="admin-package-save">Simpan</Button></DialogFooter>
        </DialogContent>
      </Dialog>
    </>
  );
}

export function AdminOrders() {
  const [status, setStatus] = useState("all");
  const [kind, setKind] = useState<"all" | OrderKind>("all");
  const q = useQuery({ queryKey: ["admin-orders", status, kind], queryFn: () => adminService.orders({ filters: { status, kind }, sort: "createdAt", pageSize: 50 }) });
  return (
    <>
      <PageHeader title="Manajemen pesanan" />
      <div className="mb-4 flex gap-1.5 overflow-x-auto">{["all", "pending", "paid", "failed", "expired"].map((s) => <button key={s} type="button" onClick={() => setStatus(s)} aria-pressed={status === s} data-testid={`admin-orders-filter-${s}`} className={cn("shrink-0 border px-3 py-1.5 text-xs", status === s ? "border-foreground bg-foreground text-background" : "border-border")}>{s === "all" ? "Semua" : <StatusBadge status={s} className="border-0 bg-transparent p-0" />}</button>)}</div>
      <div className="mb-4 flex gap-1.5">{(["all", "new", "upgrade"] as const).map((k) => <button key={k} type="button" onClick={() => setKind(k)} aria-pressed={kind === k} data-testid={`admin-orders-kind-${k}`} className={cn("border px-3 py-1.5 text-xs", kind === k ? "border-foreground bg-foreground text-background" : "border-border")}>{k === "all" ? "Semua jenis" : k === "new" ? "Pesanan baru" : "Upgrade"}</button>)}</div>
      <DataTable testId="admin-orders-table" rows={q.data?.items ?? []} cols={[{ h: "Nomor", c: (o) => <span className="font-mono text-xs">{o.number}</span> }, { h: "Jenis", c: (o) => <OrderKindBadge kind={o.kind} testId={`admin-order-kind-${o.id}`} /> }, { h: "Pelanggan", c: (o) => o.userName }, { h: "Paket", c: (o) => o.packageName, hide: true }, { h: "Kode", c: (o) => o.referralCode ?? o.couponCode ?? "—", hide: true }, { h: "Total", c: (o) => <span className="font-mono text-xs">{formatIDR(o.total)}</span> }, { h: "Status", c: (o) => <StatusBadge status={o.status} /> }]} />
    </>
  );
}

export function AdminPayments() {
  const q = useQuery({ queryKey: ["admin-payments"], queryFn: () => adminService.payments() });
  return (
    <>
      <PageHeader title="Manajemen pembayaran" description="Status final di produksi berasal dari webhook DOKU QRIS yang terverifikasi." />
      <DataTable testId="admin-payments-table" rows={q.data ?? []} cols={[{ h: "Referensi", c: (p) => <span className="font-mono text-xs">{p.reference}</span> }, { h: "Pesanan", c: (p) => p.order?.number ?? p.orderId, hide: true }, { h: "Metode", c: () => "QRIS" }, { h: "Dibayar", c: (p) => formatDateTime(p.paidAt), hide: true }, { h: "Status", c: (p) => <StatusBadge status={p.status} /> }]} />
    </>
  );
}

export function AdminReferrals({ commissions = false }: { commissions?: boolean }) {
  const q = useQuery({ queryKey: ["admin-referrals"], queryFn: () => adminService.referrals() });
  return (
    <>
      <PageHeader title={commissions ? "Manajemen komisi" : "Manajemen referral"} description={commissions ? "Komisi historis menyimpan rate saat transaksi." : "Atribusi referral diverifikasi backend; self-referral ditolak."} />
      <DataTable testId={commissions ? "admin-commissions-table" : "admin-referrals-table"} rows={q.data ?? []} cols={[{ h: "Referrer", c: (r) => r.referrerName }, { h: "Pelanggan baru", c: (r) => r.referredUserName }, { h: "Rate", c: (r) => `${r.commissionRate}%` }, { h: "Komisi", c: (r) => <span className="font-mono text-xs">{formatIDR(r.commissionAmount)}</span> }, { h: "Kampanye", c: (r) => r.campaign ?? "—", hide: true }, { h: "Status", c: (r) => <StatusBadge status={r.status} /> }]} />
    </>
  );
}

const NEXT: Record<WithdrawalStatus, { to: WithdrawalStatus; label: string }[]> = {
  requested: [{ to: "review", label: "Tinjau" }, { to: "rejected", label: "Tolak" }],
  review: [{ to: "approved", label: "Setujui" }, { to: "rejected", label: "Tolak" }],
  approved: [{ to: "processing", label: "Tandai diproses" }],
  processing: [{ to: "paid", label: "Tandai dibayar" }],
  paid: [], rejected: [], cancelled: [],
};

export function AdminWithdrawals() {
  const qc = useQueryClient();
  const q = useQuery({ queryKey: ["admin-withdrawals"], queryFn: () => adminService.withdrawals({ sort: "requestedAt", pageSize: 50 }) });
  const [act, setAct] = useState<{ id: string; to: WithdrawalStatus; label: string; name: string; amount: number } | null>(null);
  const [note, setNote] = useState("");
  const m = useMutation({ mutationFn: () => adminService.transitionWithdrawal(act!.id, act!.to, note), onSuccess: () => { setAct(null); setNote(""); qc.invalidateQueries({ queryKey: ["admin-withdrawals"] }); toast.success("Status penarikan diperbarui"); }, onError: (e: Error) => toast.error(e.message) });
  return (
    <>
      <PageHeader title="Antrian penarikan manual" description="Tidak ada transfer otomatis. Data bank & bukti transfer adalah informasi keuangan terbatas." />
      <DataTable testId="admin-withdrawals-table" rows={q.data?.items ?? []} cols={[
        { h: "Pelanggan", c: (w) => <>{w.userName}<p className="text-xs text-muted-foreground">{formatDateTime(w.requestedAt)}</p></> },
        { h: "Nominal", c: (w) => <span className="font-mono text-xs">{formatIDR(w.amount)}</span> },
        { h: "Rekening", c: (w) => <span className="font-mono text-xs">{w.bankName} {w.accountNumber}<br />{w.accountHolder}</span>, hide: true },
        { h: "Status", c: (w) => <StatusBadge status={w.status} /> },
        { h: "Aksi", c: (w) => <div className="flex flex-wrap gap-1">{NEXT[w.status].map((n) => <Button key={n.to} size="xs" variant={n.to === "rejected" ? "outline" : "default"} onClick={() => setAct({ id: w.id, to: n.to, label: n.label, name: w.userName, amount: w.amount })} data-testid={`admin-wd-${w.id}-${n.to}`}>{n.label}</Button>)}</div> },
      ]} />
      {act && (
        <ConfirmDialog open onOpenChange={(o) => !o && setAct(null)} title={`${act.label}?`} description={`${act.name} · ${formatIDR(act.amount)}. Perubahan status keuangan dicatat di audit log.`} destructive={act.to === "rejected"} onConfirm={() => m.mutate()} testId="confirm-withdrawal">
          <div className="space-y-2">
            <Label htmlFor="wd-note">Catatan admin</Label><Textarea id="wd-note" value={note} onChange={(e) => setNote(e.target.value)} data-testid="admin-wd-note" />
            {act.to === "paid" && <div><Label htmlFor="wd-proof">Bukti transfer</Label><Input id="wd-proof" type="file" accept="image/*,application/pdf" className="mt-1" data-testid="admin-wd-proof" /><p className="mt-1 text-xs text-muted-foreground">Demo: file tidak diunggah.</p></div>}
          </div>
        </ConfirmDialog>
      )}
      <p className="mt-4 text-xs text-muted-foreground">Payout otomatis: <StatusBadge status="inactive" /> (dinonaktifkan, menunggu integrasi).</p>
    </>
  );
}
