import { packageByCode } from "@/features/packages/tiers";
import { useState } from "react";
import { Link } from "react-router-dom";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { toast } from "sonner";
import { AlertTriangle, ShieldCheck } from "lucide-react";
import { Button } from "@/components/ui/button";
import { buttonVariants } from "@/components/ui/buttonVariants";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { Checkbox } from "@/components/ui/checkbox";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { Dialog, DialogContent, DialogFooter, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { PageHeader, StatusBadge, StatBlock, SectionCard, SearchInput, Pagination, EmptyState } from "@/components/shared";
import { adminService } from "@/services/admin";
import { settingsService } from "@/services/settings";
import { useDebounced } from "@/hooks/useDebounced";
import { formatDate, formatDateTime, formatIDR } from "@/lib/format";
import { cn } from "@/lib/utils";
import type { Campaign, Coupon, Promotion } from "@/types";

const PKGS = ["essential", "alive", "story", "beyond", "infinity"] as const;

type FieldSpec<T> = { k: keyof T & string; l: string; t: "text" | "number" | "date" | "bool" | "pkgs" | "select"; opts?: string[] };

function EntityDialog<T extends { id: string }>({ value, fields, onClose, onSave, title }: { value: T | null; fields: FieldSpec<T>[]; onClose: () => void; onSave: (v: T) => void; title: string }) {
  const [v, setV] = useState<T | null>(value);
  if (!v) return null;
  const set = (k: string, val: unknown) => setV({ ...v, [k]: val } as T);
  const rec = v as unknown as Record<string, unknown>;
  return (
    <Dialog open onOpenChange={(o) => !o && onClose()}>
      <DialogContent className="max-h-[90svh] overflow-y-auto" data-testid="marketing-dialog">
        <DialogHeader><DialogTitle>{title}</DialogTitle></DialogHeader>
        <div className="grid grid-cols-2 gap-3">
          {fields.map((f) => (
            <div key={f.k} className={cn(["text", "pkgs"].includes(f.t) && "col-span-2")}>
              {f.t === "bool" ? (
                <label className="flex items-center gap-2 text-sm"><Checkbox checked={!!rec[f.k]} onCheckedChange={(c) => set(f.k, !!c)} data-testid={`mk-field-${f.k}`} />{f.l}</label>
              ) : f.t === "pkgs" ? (
                <fieldset><legend className="text-sm">{f.l}</legend><div className="mt-1 flex gap-1.5">{PKGS.map((p) => { const arr = rec[f.k] as string[]; const on = arr.includes(p); return <button key={p} type="button" aria-pressed={on} onClick={() => set(f.k, on ? arr.filter((x) => x !== p) : [...arr, p])} className={cn("border px-2.5 py-1 text-xs capitalize", on ? "border-foreground bg-foreground text-background" : "border-border")} data-testid={`mk-pkg-${p}`}>{p}</button>; })}</div></fieldset>
              ) : f.t === "select" ? (
                <><Label>{f.l}</Label><div className="mt-1 flex gap-1">{f.opts!.map((o) => <button key={o} type="button" aria-pressed={rec[f.k] === o} onClick={() => set(f.k, o)} className={cn("border px-2 py-1 text-xs", rec[f.k] === o ? "border-foreground bg-foreground text-background" : "border-border")} data-testid={`mk-field-${f.k}-${o}`}>{o}</button>)}</div></>
              ) : (
                <><Label htmlFor={`mk-${f.k}`}>{f.l}</Label><Input id={`mk-${f.k}`} type={f.t} value={String(rec[f.k] ?? "")} onChange={(e) => set(f.k, f.t === "number" ? Number(e.target.value) : e.target.value)} className="mt-1" data-testid={`mk-field-${f.k}`} /></>
              )}
            </div>
          ))}
        </div>
        <DialogFooter><Button variant="outline" onClick={onClose}>Batal</Button><Button onClick={() => onSave(v)} data-testid="marketing-save">Simpan</Button></DialogFooter>
      </DialogContent>
    </Dialog>
  );
}

function Rows<T>({ rows, cols, testId }: { rows: T[]; cols: [string, (r: T) => React.ReactNode][]; testId: string }) {
  if (!rows.length) return <EmptyState title="Belum ada data" />;
  return <div className="border border-border bg-card" data-testid={testId}><Table><TableHeader><TableRow>{cols.map(([h]) => <TableHead key={h}>{h}</TableHead>)}</TableRow></TableHeader><TableBody>{rows.map((r, i) => <TableRow key={i}>{cols.map(([h, c]) => <TableCell key={h}>{c(r)}</TableCell>)}</TableRow>)}</TableBody></Table></div>;
}

export function AdminMarketing() {
  const c = useQuery({ queryKey: ["admin-coupons"], queryFn: () => adminService.coupons() });
  const p = useQuery({ queryKey: ["admin-promotions"], queryFn: () => adminService.promotions() });
  const k = useQuery({ queryKey: ["admin-campaigns"], queryFn: () => adminService.campaigns() });
  return (
    <>
      <PageHeader title="Marketing" description="Harga, komisi dan batas voucher diatur per paket. Kampanye tambahan masih berupa simulasi." />
      <div className="grid grid-cols-2 gap-3 lg:grid-cols-4">
        <StatBlock testId="mk-promos" label="Promosi aktif" value={(p.data ?? []).filter((x) => x.status === "active").length} />
        <StatBlock testId="mk-coupons" label="Kupon aktif" value={(c.data ?? []).filter((x) => x.status === "active").length} />
        <StatBlock testId="mk-campaigns" label="Kampanye aktif" value={(k.data ?? []).filter((x) => x.status === "active").length} />
        <StatBlock testId="mk-coupon-use" label="Pemakaian kupon" value={(c.data ?? []).reduce((s, x) => s + x.usedCount, 0)} />
      </div>
      <SectionCard title="Aturan konflik promosi" className="mt-6" testId="mk-conflict-rules">
        <ul className="space-y-2 text-sm">
          <li className="flex justify-between"><span>Penumpukan voucher</span><StatusBadge status="inactive" /></li>
          <li className="flex justify-between"><span>Prioritas kampanye</span><span className="text-xs">angka terkecil menang</span></li>
          <li className="flex justify-between"><span>Diskon maksimum per pesanan</span><span className="font-mono text-xs">10%</span></li>
          <li className="flex justify-between"><span>Komisi awal</span><span className="font-mono text-xs">5%</span></li>
          <li className="flex justify-between"><span>Profit Guard</span><Link to="/admin/finance/profit-guard" className="text-xs text-olive underline">Konfigurasi</Link></li>
        </ul>
        <p className="mt-3 text-xs text-muted-foreground">Default demo menghindari penumpukan diskon. Evaluasi final dilakukan oleh aturan backend.</p>
      </SectionCard>
      <div className="mt-6 flex flex-wrap gap-2">
        <Link to="/admin/marketing/promotions" className={buttonVariants({ variant: "outline" })}>Promosi</Link>
        <Link to="/admin/marketing/coupons" className={buttonVariants({ variant: "outline" })}>Kupon</Link>
        <Link to="/admin/marketing/campaigns" className={buttonVariants({ variant: "outline" })}>Kampanye</Link>
      </div>
    </>
  );
}

export function AdminCoupons() {
  const qc = useQueryClient();
  const q = useQuery({ queryKey: ["admin-coupons"], queryFn: () => adminService.coupons() });
  const [edit, setEdit] = useState<Coupon | null>(null);
  const m = useMutation({ mutationFn: (c: Coupon) => adminService.saveCoupon(c), onSuccess: () => { setEdit(null); qc.invalidateQueries({ queryKey: ["admin-coupons"] }); toast.success("Kupon disimpan"); } });
  const blank: Coupon = { id: "", code: "", type: "percent", value: 10, packages: ["alive"], minPurchase: 0, maxDiscount: 25000, usageLimit: 100, usedCount: 0, perUserLimit: 1, newCustomersOnly: false, startDate: new Date().toISOString().slice(0, 10), endDate: "", publicVisible: true, stackableWithReferral: false, status: "active" };
  return (
    <>
      <PageHeader title="Kupon" actions={<Button onClick={() => setEdit(blank)} data-testid="coupon-new">Kupon baru</Button>} />
      <Rows testId="coupons-table" rows={q.data ?? []} cols={[["Kode", (c) => <span className="font-mono text-xs">{c.code}</span>], ["Diskon", (c) => c.type === "percent" ? `${c.value}%` : formatIDR(c.value)], ["Pemakaian", (c) => `${c.usedCount}/${c.usageLimit}`], ["Periode", (c) => `${formatDate(c.startDate)} – ${formatDate(c.endDate)}`], ["Status", (c) => <StatusBadge status={c.status} />], ["", (c) => <Button size="xs" variant="outline" onClick={() => setEdit(c)} data-testid={`coupon-edit-${c.code}`}>Edit</Button>]]} />
      {edit && <EntityDialog<Coupon> title={edit.id ? `Edit ${edit.code}` : "Kupon baru"} value={edit} onClose={() => setEdit(null)} onSave={(v) => m.mutate({ ...v, code: v.code.toUpperCase() })} fields={[
        { k: "code", l: "Kode kupon", t: "text" }, { k: "type", l: "Jenis", t: "select", opts: ["percent", "fixed"] }, { k: "value", l: "Nilai", t: "number" }, { k: "packages", l: "Paket berlaku", t: "pkgs" },
        { k: "minPurchase", l: "Minimal pembelian", t: "number" }, { k: "maxDiscount", l: "Diskon maksimum", t: "number" }, { k: "usageLimit", l: "Batas total", t: "number" }, { k: "perUserLimit", l: "Batas per pengguna", t: "number" },
        { k: "startDate", l: "Mulai", t: "date" }, { k: "endDate", l: "Selesai", t: "date" }, { k: "newCustomersOnly", l: "Hanya pelanggan baru", t: "bool" }, { k: "publicVisible", l: "Kupon publik", t: "bool" },
        { k: "stackableWithReferral", l: "Dapat digabung referral", t: "bool" }, { k: "status", l: "Status", t: "select", opts: ["active", "inactive"] },
      ]} />}
    </>
  );
}

export function AdminPromotions() {
  const qc = useQueryClient();
  const q = useQuery({ queryKey: ["admin-promotions"], queryFn: () => adminService.promotions() });
  const [edit, setEdit] = useState<Promotion | null>(null);
  const m = useMutation({ mutationFn: (p: Promotion) => adminService.savePromotion(p), onSuccess: () => { setEdit(null); qc.invalidateQueries({ queryKey: ["admin-promotions"] }); toast.success("Promosi disimpan"); } });
  const blank: Promotion = { id: "", name: "", packages: ["essential"], discountType: "percent", discountValue: 10, startDate: "", endDate: "", status: "draft", budget: 1000000, usageLimit: 100, eligibility: "Semua pelanggan" };
  return (
    <>
      <PageHeader title="Promosi" actions={<Button onClick={() => setEdit(blank)} data-testid="promotion-new">Promosi baru</Button>} />
      <Rows testId="promotions-table" rows={q.data ?? []} cols={[["Nama", (p) => p.name], ["Diskon", (p) => p.discountType === "percent" ? `${p.discountValue}%` : formatIDR(p.discountValue)], ["Paket", (p) => p.packages.join(", ")], ["Anggaran", (p) => <span className="font-mono text-xs">{formatIDR(p.budget)}</span>], ["Status", (p) => <StatusBadge status={p.status} />], ["", (p) => <Button size="xs" variant="outline" onClick={() => setEdit(p)} data-testid={`promotion-edit-${p.id}`}>Edit</Button>]]} />
      {edit && <EntityDialog<Promotion> title={edit.id ? "Edit promosi" : "Promosi baru"} value={edit} onClose={() => setEdit(null)} onSave={(v) => m.mutate(v)} fields={[
        { k: "name", l: "Nama promosi", t: "text" }, { k: "packages", l: "Paket berlaku", t: "pkgs" }, { k: "discountType", l: "Jenis", t: "select", opts: ["percent", "fixed"] }, { k: "discountValue", l: "Nilai", t: "number" },
        { k: "startDate", l: "Mulai", t: "date" }, { k: "endDate", l: "Selesai", t: "date" }, { k: "budget", l: "Anggaran", t: "number" }, { k: "usageLimit", l: "Batas pemakaian", t: "number" },
        { k: "eligibility", l: "Kelayakan", t: "text" }, { k: "status", l: "Status", t: "select", opts: ["draft", "active", "ended"] },
      ]} />}
    </>
  );
}

export function AdminCampaigns() {
  const qc = useQueryClient();
  const q = useQuery({ queryKey: ["admin-campaigns"], queryFn: () => adminService.campaigns() });
  const [edit, setEdit] = useState<Campaign | null>(null);
  const m = useMutation({ mutationFn: (c: Campaign) => adminService.saveCampaign(c), onSuccess: () => { setEdit(null); qc.invalidateQueries({ queryKey: ["admin-campaigns"] }); toast.success("Kampanye disimpan"); } });
  const blank: Campaign = { id: "", name: "", description: "", startDate: "", endDate: "", eligiblePackages: ["alive"], bonusType: "percent", bonusValue: 5, maxRate: 20, budget: 1000000, priority: 1, status: "draft", participants: 0 };
  return (
    <>
      <PageHeader title="Kampanye komisi" description="Kampanye dievaluasi oleh backend saat transaksi — tidak mengubah akun pengguna dan tidak memakai timer frontend." actions={<Button onClick={() => setEdit(blank)} data-testid="campaign-new">Kampanye baru</Button>} />
      <Rows testId="campaigns-table" rows={q.data ?? []} cols={[["Nama", (c) => <>{c.name}<p className="text-xs text-muted-foreground">{c.description}</p></>], ["Bonus", (c) => c.bonusType === "percent" ? `+${c.bonusValue}%` : `+${formatIDR(c.bonusValue)}`], ["Maks rate", (c) => `${c.maxRate}%`], ["Prioritas", (c) => c.priority], ["Peserta", (c) => c.participants], ["Status", (c) => <StatusBadge status={c.status} />], ["", (c) => <Button size="xs" variant="outline" onClick={() => setEdit(c)} data-testid={`campaign-edit-${c.id}`}>Edit</Button>]]} />
      {edit && <EntityDialog<Campaign> title={edit.id ? "Edit kampanye" : "Kampanye baru"} value={edit} onClose={() => setEdit(null)} onSave={(v) => m.mutate(v)} fields={[
        { k: "name", l: "Nama kampanye", t: "text" }, { k: "description", l: "Deskripsi", t: "text" }, { k: "startDate", l: "Mulai", t: "date" }, { k: "endDate", l: "Selesai", t: "date" },
        { k: "eligiblePackages", l: "Paket berlaku", t: "pkgs" }, { k: "bonusType", l: "Jenis bonus", t: "select", opts: ["percent", "fixed"] }, { k: "bonusValue", l: "Nilai bonus", t: "number" }, { k: "maxRate", l: "Rate maksimum (%)", t: "number" },
        { k: "budget", l: "Anggaran", t: "number" }, { k: "priority", l: "Prioritas", t: "number" }, { k: "status", l: "Status", t: "select", opts: ["draft", "active", "ended"] },
      ]} />}
    </>
  );
}

export function AdminFinance() {
  const d = useQuery({ queryKey: ["admin-dashboard", 30], queryFn: () => adminService.dashboard(30) });
  const x = d.data;
  const gross = x?.grossRevenue ?? 0;
  const net = x?.verifiedPayments ?? 0;
  const commission = x?.pendingCommissions ?? 0;
  const gateway = Math.round(net * 0.007);
  const infra = 350000;
  const contribution = net - commission - gateway - infra;
  const fixed = x?.estimatedOpex ?? 0;
  const rows: [string, number, boolean][] = [["Pendapatan kotor (harga reguler)", gross, false], ["Diskon (referral + kupon)", -(gross - net), false], ["Pendapatan bersih tertagih", net, false], ["Beban komisi", -commission, false], ["Biaya payment gateway (0,7%)", -gateway, true], ["Biaya infrastruktur variabel", -infra, true], ["Margin kontribusi", contribution, true], ["Biaya operasional tetap", -fixed, true], ["Estimasi laba operasional", contribution - fixed, true]];
  return (
    <>
      <PageHeader title="Ikhtisar keuangan" description="30 hari terakhir · angka demonstrasi. Data produksi berasal dari backend." />
      <div className="border border-border bg-card" data-testid="finance-statement">
        {rows.map(([l, v, est]) => (
          <div key={l} className={cn("flex items-center justify-between border-b border-border px-4 py-3 text-sm last:border-0", ["Margin kontribusi", "Estimasi laba operasional", "Pendapatan bersih tertagih"].includes(l) && "bg-muted font-semibold")}>
            <span className="flex items-center gap-2">{l}{est && <span className="rounded-sm border border-warning/30 px-1 text-[0.6rem] text-warning">Estimasi</span>}</span>
            <span className={cn("font-mono", v < 0 && "text-destructive")}>{formatIDR(v)}</span>
          </div>
        ))}
      </div>
      <p className="mt-3 text-xs text-muted-foreground">Margin kontribusi bukan laba bersih. Cadangan pajak adalah estimasi, bukan kewajiban pajak aktual.</p>
    </>
  );
}

export function ProfitGuard() {
  const [v, setV] = useState(() => {
    const alive = packageByCode("alive");
    const infra = Math.min(1500, alive.hpp);
    return {
      regular: alive.regularPrice,
      selling: alive.price,
      discount: Math.floor(alive.price * alive.voucherCap / 100),
      commissionPct: alive.commission,
      gatewayPct: 0,
      infra,
      other: alive.hpp - infra,
      taxPct: 0,
      minContribution: 0,
      minContributionPct: 50,
    };
  });
  const [override, setOverride] = useState(false);
  const commission = Math.round(((v.selling - v.discount) * v.commissionPct) / 100);
  const collected = v.selling - v.discount;
  const gateway = Math.round((collected * v.gatewayPct) / 100);
  const tax = Math.round((collected * v.taxPct) / (100 + v.taxPct));
  const contribution = collected - commission - gateway - v.infra - v.other;
  const pct = collected > 0 ? (contribution / collected) * 100 : 0;
  const breach = contribution < v.minContribution || pct < v.minContributionPct;
  const field = (k: keyof typeof v, l: string) => <div key={k}><Label htmlFor={`pg-${k}`} className="text-xs">{l}</Label><Input id={`pg-${k}`} type="number" step="any" value={v[k]} onChange={(e) => setV({ ...v, [k]: Number(e.target.value) })} className="mt-1 font-mono" data-testid={`pg-${k}`} /></div>;
  return (
    <>
      <PageHeader eyebrow="Internal" title="Profit Guard" description="Simulasi perlindungan margin per transaksi. Hanya untuk superadmin." />
      <div className="grid gap-6 lg:grid-cols-[1fr_1fr]">
        <SectionCard title="Input" testId="pg-inputs">
          <div className="grid grid-cols-2 gap-3">
            {field("regular", "Harga reguler")}{field("selling", "Harga jual aktual")}{field("discount", "Diskon tambahan")}{field("commissionPct", "Komisi (%)")}
            {field("gatewayPct", "Fee gateway (%)")}{field("infra", "Biaya infrastruktur")}{field("other", "Biaya variabel lain")}{field("taxPct", "Cadangan pajak (%)")}
            {field("minContribution", "Kontribusi minimum (Rp)")}{field("minContributionPct", "Kontribusi minimum (%)")}
          </div>
        </SectionCard>
        <SectionCard title="Hasil" testId="pg-result">
          <dl className="space-y-2 text-sm">
            {([["Pendapatan tertagih", collected], ["Komisi", -commission], ["Fee gateway", -gateway], ["Infrastruktur + lainnya", -(v.infra + v.other)], ["Cadangan pajak (estimasi)", -tax]] as const).map(([l, n]) => <div key={l} className="flex justify-between"><dt>{l}</dt><dd className="font-mono">{formatIDR(n)}</dd></div>)}
            <div className="flex justify-between border-t border-border pt-2 font-semibold"><dt>Margin sebelum pajak</dt><dd className="font-mono" data-testid="pg-contribution">{formatIDR(contribution)} ({pct.toFixed(1)}%)</dd></div>
          </dl>
          {breach ? (
            <div className="mt-5 border border-destructive/30 bg-destructive/10 p-3 text-sm text-destructive" data-testid="pg-warning" role="alert">
              <p className="flex items-center gap-2 font-medium"><AlertTriangle className="h-4 w-4" />Di bawah ambang batas keuangan</p>
              <p className="mt-1 text-xs">Promosi dengan konfigurasi ini memerlukan persetujuan khusus.</p>
              <Button size="xs" variant="outline" className="mt-2" onClick={() => { setOverride(true); toast.info("Permintaan override dicatat (demo)"); }} data-testid="pg-request-override">{override ? "Menunggu persetujuan" : "Ajukan override"}</Button>
            </div>
          ) : <p className="mt-5 flex items-center gap-2 border border-success/30 bg-success/10 p-3 text-sm text-success" data-testid="pg-ok"><ShieldCheck className="h-4 w-4" />Memenuhi ambang batas</p>}
          <p className="mt-3 text-xs text-muted-foreground">Kalkulasi demonstrasi. Perhitungan produksi berasal dari data backend yang otoritatif.</p>
        </SectionCard>
      </div>
    </>
  );
}

export function AdminAnalytics() {
  const on = settingsService.isEnabled("advanced_analytics");
  return (
    <>
      <PageHeader title="Analitik bisnis" description="Modul analitik dimuat hanya saat dibuka." />
      {!on ? <EmptyState title="Analitik lanjutan dinonaktifkan" description="Aktifkan melalui Feature Flags." /> : (
        <div className="grid gap-3 sm:grid-cols-3">
          <StatBlock testId="an-conv" label="Konversi draf → lunas" value="38%" estimate />
          <StatBlock testId="an-aov" label="Rata-rata nilai pesanan" value={formatIDR(123214)} />
          <StatBlock testId="an-ref-share" label="Pangsa pesanan referral" value="57%" />
        </div>
      )}
    </>
  );
}

export function AdminContent() {
  const qc = useQueryClient();
  const q = useQuery({ queryKey: ["admin-content"], queryFn: () => adminService.content() });
  const [draft, setDraft] = useState<Record<string, string>>({});
  const m = useMutation({ mutationFn: (x: { id: string; body: string; status: "published" | "draft" }) => adminService.saveContent(x.id, { body: x.body, status: x.status }), onSuccess: () => { qc.invalidateQueries({ queryKey: ["admin-content"] }); toast.success("Konten disimpan · cache publik akan diinvalidasi (produksi)"); } });
  return (
    <>
      <PageHeader title="Konten situs" description="Konten terstruktur — FAQ, hero, pengumuman, dan draf legal." />
      <div className="space-y-4">{(q.data ?? []).map((c) => (
        <SectionCard key={c.id} title={c.title} testId={`content-${c.key}`} action={<StatusBadge status={c.status === "published" ? "published" : "draft"} />}>
          <Textarea value={draft[c.id] ?? c.body} onChange={(e) => setDraft({ ...draft, [c.id]: e.target.value })} rows={3} data-testid={`content-input-${c.key}`} />
          <div className="mt-3 flex gap-2"><Button size="sm" variant="outline" onClick={() => m.mutate({ id: c.id, body: draft[c.id] ?? c.body, status: "draft" })}>Simpan draf</Button><Button size="sm" onClick={() => m.mutate({ id: c.id, body: draft[c.id] ?? c.body, status: "published" })} data-testid={`content-publish-${c.key}`}>Publikasikan</Button></div>
          <p className="mt-2 text-xs text-muted-foreground">Diperbarui {formatDateTime(c.updatedAt)}</p>
        </SectionCard>
      ))}</div>
    </>
  );
}

export function AdminSupport() {
  return <><PageHeader title="Dukungan pelanggan" /><EmptyState title="Belum ada tiket" description="Integrasi helpdesk akan ditambahkan pada fase berikutnya. Pesan kontak saat ini dikirim ke email dukungan." /></>;
}

export function AdminAuditLogs() {
  const [search, setSearch] = useState("");
  const [page, setPage] = useState(1);
  const ds = useDebounced(search);
  const q = useQuery({ queryKey: ["admin-audit", ds, page], queryFn: () => adminService.auditLogs({ search: ds, page, pageSize: 20 }) });
  return (
    <>
      <PageHeader title="Audit log" />
      <div className="mb-4"><SearchInput value={search} onChange={(v) => { setSearch(v); setPage(1); }} placeholder="Cari aksi/target..." testId="audit-search" /></div>
      <ul className="divide-y divide-border border border-border bg-card" data-testid="audit-list">{q.data?.items.map((l) => <li key={l.id} className="p-3 text-sm"><p><strong>{l.action}</strong> · {l.target}</p>{l.detail && <p className="text-muted-foreground">{l.detail}</p>}<p className="text-xs text-muted-foreground">{l.actor} · {formatDateTime(l.createdAt)}</p></li>)}</ul>
      {q.data && <Pagination page={q.data.page} totalPages={q.data.totalPages} total={q.data.total} onPage={setPage} />}
    </>
  );
}

export function AdminFeatureFlags() {
  const qc = useQueryClient();
  const q = useQuery({ queryKey: ["feature-flags"], queryFn: () => settingsService.flags() });
  const m = useMutation({ mutationFn: (x: { key: string; enabled: boolean }) => settingsService.setFlag(x.key, x.enabled), onSuccess: (f) => { qc.invalidateQueries({ queryKey: ["feature-flags"] }); toast.success(`${f.label} ${f.enabled ? "diaktifkan" : "dinonaktifkan"}`); } });
  return (
    <>
      <PageHeader title="Feature flags" description="Mengontrol navigasi & ketersediaan antarmuka. Backend produksi menegakkan ketersediaan secara independen." />
      <ul className="divide-y divide-border border border-border bg-card">{q.data?.map((f) => (
        <li key={f.key} className="flex items-center justify-between gap-4 p-4" data-testid={`flag-row-${f.key}`}>
          <div><p className="text-sm font-medium">{f.label} <span className="ml-1 text-[0.65rem] tracking-wide text-muted-foreground uppercase">{f.scope}</span></p><p className="text-xs text-muted-foreground">{f.description}</p></div>
          <button type="button" role="switch" aria-checked={f.enabled} aria-label={f.label} onClick={() => m.mutate({ key: f.key, enabled: !f.enabled })} data-testid={`flag-toggle-${f.key}`} className={cn("relative h-6 w-11 shrink-0 rounded-full transition-colors", f.enabled ? "bg-olive" : "bg-muted-foreground/30")}>
            <span className={cn("absolute top-0.5 h-5 w-5 rounded-full bg-white transition-transform", f.enabled ? "translate-x-5" : "translate-x-0.5")} />
          </button>
        </li>
      ))}</ul>
    </>
  );
}

export function AdminSettings({ tab }: { tab: "general" | "integrations" | "security" | "system" }) {
  const items: Record<typeof tab, [string, string, string][]> = {
    general: [["Mata uang", "IDR", "active"], ["Zona waktu", "Asia/Jakarta", "active"], ["Minimum pencairan", formatIDR(50000), "active"], ["Masa tahan komisi", "3 hari", "active"], ["Jadwal payout", "Setiap Jumat", "active"]],
    integrations: [["DOKU QRIS", "Belum terhubung — mode demo", "inactive"], ["Better Auth + Google OAuth", "Belum terhubung — mock auth", "inactive"], ["Email transaksional", "Belum terhubung", "inactive"], ["Cloudflare R2", "Belum terhubung", "inactive"], ["Cloudflare Turnstile", "Belum terhubung", "inactive"], ["Payout otomatis", "Dinonaktifkan", "inactive"]],
    security: [["MFA admin", "Direncanakan", "inactive"], ["Sesi HttpOnly cookie", "Menunggu backend", "inactive"], ["Proteksi CSRF", "Menunggu backend", "inactive"], ["Rate limiting", "Menunggu backend", "inactive"], ["Verifikasi webhook pembayaran", "Menunggu backend", "inactive"]],
    system: [["Frontend", "Berjalan (mode demo)", "active"], ["API backend", "Belum tersedia — mock adapter", "inactive"], ["Database D1", "Belum tersedia", "inactive"], ["CDN", "Belum tersedia", "inactive"]],
  };
  const titles = { general: "Pengaturan sistem", integrations: "Integrasi", security: "Pengaturan keamanan", system: "Kesehatan sistem" };
  return (
    <>
      <PageHeader title={titles[tab]} description="Status dilaporkan jujur — tidak ada integrasi produksi yang aktif pada fase ini." />
      <ul className="divide-y divide-border border border-border bg-card" data-testid={`admin-settings-${tab}`}>{items[tab].map(([l, d, s]) => <li key={l} className="flex items-center justify-between gap-3 p-4 text-sm"><div><p className="font-medium">{l}</p><p className="text-xs text-muted-foreground">{d}</p></div><StatusBadge status={s} /></li>)}</ul>
      {tab === "general" && <Link to="/admin/settings/features" className={cn(buttonVariants({ variant: "outline" }), "mt-4")} data-testid="admin-settings-to-flags">Kelola feature flags</Link>}
    </>
  );
}
