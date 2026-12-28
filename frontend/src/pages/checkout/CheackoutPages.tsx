import {missingDetails} from "@/features/invitations/readiness";
import { cost,keys,extras,canAdd,planFor,type Extra } from "@/features/shop/rules";
import { useEffect, useState } from "react";
import { Link, Navigate, useNavigate, useParams, useSearchParams } from "react-router-dom";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { toast } from "sonner";
import { QrCode, RefreshCw, CheckCircle2, XCircle, Clock } from "lucide-react";
import { Button } from "@/components/ui/button";
import { buttonVariants } from "@/components/ui/buttonVariants";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Logo, StatusBadge, SectionCard, ErrorState, DemoBanner, PageHeader, EmptyState } from "@/components/shared";
import { checkoutService } from "@/services/checkout";
import { PackageDialog, TierBadge } from "@/features/packages/components";
import { TIER_LABEL, effectivePackage, packageByCode, type TierCode } from "@/features/packages/tiers";
import { useInvitation, useMyInvitations } from "@/features/invitations/hooks";
import { useSession } from "@/hooks/useSession";
import { useDebounced } from "@/hooks/useDebounced";
import { getAttributedReferral } from "@/features/referral/attribution";
import { formatDateTime, formatIDR } from "@/lib/format";
import { cn } from "@/lib/utils";

function CheckoutShell({ children }: { children: React.ReactNode }) {
  const s = useSession();
  if (!s) return <Navigate to={`/login?next=${encodeURIComponent(location.pathname + location.search)}`} replace />;
  return (
    <div className="min-h-svh bg-background text-foreground">
      <DemoBanner text="Mode Demonstrasi — pembayaran QRIS tiruan. Tidak ada uang yang berpindah." />
      <header className="border-b border-border bg-card"><div className="mx-auto flex h-14 max-w-5xl items-center justify-between px-4"><Logo to="/app" /><Link to="/app" className="text-sm text-muted-foreground hover:text-foreground" data-testid="checkout-to-dashboard">Dashboard</Link></div></header>
      <main className="mx-auto max-w-5xl px-4 py-8 sm:py-12">{children}</main>
    </div>
  );
}

export function Checkout() {
  const [params] = useSearchParams();
  const nav = useNavigate();
  const qc = useQueryClient();
  const s = useSession();
  const invId = params.get("invitation") ?? "";
  const inv = useInvitation(invId || undefined);
  const mine = useMyInvitations();
  const missing=inv.data&&!inv.data.paid?missingDetails(inv.data.content):[];
  const [pkgOpen, setPkgOpen] = useState(false);
  // Package is chosen at the start of the wizard and stored on the invitation.
  const pkg: TierCode = effectivePackage(inv.data?.packageCode);
  const plan = inv.data?planFor(inv.data):packageByCode(pkg);
 const [picks,setPicks]=useState<Extra[]>([])
 const selected=picks.filter(()=>inv.data&&canAdd(inv.data))
 const sum=selected.reduce((n,k)=>n+cost(k),0)
  const [referral, setReferral] = useState(getAttributedReferral());
  const [coupon, setCoupon] = useState("");
  const dRef = useDebounced(referral.trim(), 500);
  const dCoupon = useDebounced(coupon.trim(), 500);
  // Authoritative pricing comes from the quote endpoint (mocked), never local math.
  const quote = useQuery({
    queryKey: ["quote", invId,inv.data?.templateId,plan.price,selected,pkg, dRef, dCoupon, s?.userId],
    queryFn: () => checkoutService.quote({ invitationId:invId,extras:selected,packageCode: pkg, referralCode: dRef || undefined, couponCode: dCoupon || undefined, userId: s?.userId }),
    enabled: !!s && !!inv.data && s.userId===inv.data.ownerId,
  });
  const order = useMutation({
    mutationFn: () => checkoutService.createOrder({ extras:selected,userId: s!.userId, userName: s!.name, invitationId: inv.data!.id, invitationTitle: inv.data!.title, packageCode: pkg, referralCode: quote.data?.referralApplied ? dRef : undefined, couponCode: quote.data?.couponApplied ? dCoupon : undefined }),
    onSuccess: (o) => { qc.invalidateQueries({ queryKey: ["orders"] }); nav(`/payment/${o.id}`); },
    onError: (e: Error) => toast.error(e.message),
  });

  return (
    <CheckoutShell>
      <PageHeader eyebrow="Checkout" title="Selesaikan pesanan" />
      {!invId ? (
        <SectionCard title="Pilih undangan">
          {(mine.data?.items ?? []).filter((i) => !i.paid).length === 0 ? <EmptyState title="Tidak ada undangan yang perlu dibayar" action={<Link to="/app/invitations/new" className={buttonVariants({ size: "sm" })}>Buat undangan</Link>} /> : (
            <ul className="divide-y divide-border">{mine.data!.items.filter((i) => !i.paid).map((i) => <li key={i.id}><Link to={`/checkout?invitation=${i.id}`} className="block py-3 text-sm hover:underline" data-testid={`checkout-pick-${i.id}`}>{i.title}</Link></li>)}</ul>
          )}
        </SectionCard>
      ) : inv.isError || (inv.data&&inv.data.ownerId!==s?.userId) ? <ErrorState message="Undangan tidak ditemukan." /> : inv.data?.paid && !params.has("extras") ? (
        <SectionCard title="Undangan sudah lunas" testId="checkout-already-paid">
          <p className="text-sm text-muted-foreground">{inv.data.title} sudah dibayar dengan paket {TIER_LABEL[pkg]}. Untuk membuka template & fitur lebih banyak, naikkan paket dengan membayar selisihnya.</p>
          <div className="mt-4 flex gap-2">
            <Button size="sm" onClick={() => setPkgOpen(true)} data-testid="checkout-open-upgrade">Naik paket</Button>
            <Link to={`/app/invitations/${inv.data.id}`} className={buttonVariants({ size: "sm", variant: "outline" })}>Ke undangan</Link>
          </div>
        </SectionCard>
      ) : (
        <div className="grid gap-6 lg:grid-cols-[1.4fr_1fr]">
          <div className="space-y-6">
            <SectionCard title="Undangan" testId="checkout-invitation"><p className="font-medium">{inv.data?.title}</p><p className="text-xs text-muted-foreground">{inv.data?.templateName}</p>
            {missing.length>0&&<p className="mt-3 text-sm">Draf bisa dibayar sekarang. Sebelum terbit, lengkapi {missing.join(", ")} di <Link className="underline" to={"/app/invitations/"+invId+"/editor"}>editor</Link>.</p>}
            </SectionCard>
            {!inv.data?.paid&&<SectionCard title="Paket" testId="checkout-package-summary" action={<button type="button" className="text-xs text-olive underline underline-offset-4" onClick={() => setPkgOpen(true)} data-testid="checkout-change-package">Ganti paket</button>}>
              <div className="flex flex-wrap items-center gap-3">
                <TierBadge tier={pkg} testId="checkout-package-tier" />
                <span className="font-medium" data-testid="checkout-package-name">{plan.name}</span>
                <span className="font-mono text-sm">{formatIDR(plan.price)}</span>
                <span className="text-xs text-muted-foreground">aktif 180 hari sejak terbit · {plan.photoLimit} foto</span>
              </div>
            </SectionCard>}
            {inv.data&&canAdd(inv.data)&&<SectionCard title="Kuota QR tambahan">
              {keys.map(k=>inv.data&&canAdd(inv.data)?<label key={k} className="flex items-center gap-3 border-b py-3 text-sm"><input type="checkbox" checked={selected.includes(k)} onChange={e=>setPicks(e.target.checked?[...selected,k]:selected.filter(x=>x!==k))}/>{extras[k][0]}<span className="ml-auto">{formatIDR(cost(k))}</span></label>:null)}
            </SectionCard>}
            {!inv.data?.paid&&<SectionCard title="Kode referral & kupon" testId="checkout-codes">
              <div className="grid gap-4 sm:grid-cols-2">
                <div><Label htmlFor="ck-ref">Kode referral</Label><Input id="ck-ref" value={referral} onChange={(e) => setReferral(e.target.value.toUpperCase())} placeholder="RYNE-XXXX" className="mt-1.5 font-mono" data-testid="checkout-referral-input" /></div>
                <div><Label htmlFor="ck-cpn">Kode kupon</Label><Input id="ck-cpn" value={coupon} onChange={(e) => setCoupon(e.target.value.toUpperCase())} placeholder="KODEKUPON" className="mt-1.5 font-mono" data-testid="checkout-coupon-input" /></div>
              </div>
              {quote.data?.referralApplied && <p className="mt-3 text-xs">Kode referral diterima.</p>}{quote.data?.couponMessage && <p className="mt-3 text-xs text-warning" data-testid="checkout-code-message">{quote.data.couponMessage}</p>}
              <p className="mt-2 text-xs text-muted-foreground">Referral memberi komisi pada pengajak. Demo: coba referral <span className="font-mono">RYNE-SITI</span> atau kupon pembelian pertama <span className="font-mono">WEDDING10</span>.</p>
            </SectionCard>}
            <SectionCard title="Metode pembayaran" testId="checkout-method">
              <label className="flex items-center gap-3 border border-olive bg-accent p-3 text-sm"><input type="radio" checked readOnly className="accent-[var(--olive)]" /><QrCode className="h-5 w-5" /><span><strong>QRIS</strong> — e-wallet & mobile banking</span></label>
            </SectionCard>
          </div>
          <aside>
            <SectionCard title="Ringkasan pesanan" testId="checkout-summary" className="lg:sticky lg:top-6">
              {quote.isError&&<p role="alert">{quote.error.message} {inv.data?.templateBlocked&&<Link className="underline" to={`/app/invitations/${invId}/editor`}>Pilih desain lain</Link>}</p>}
              {quote.data && (
                <dl className="space-y-2 text-sm">
                  <div className="flex justify-between"><dt>Biaya layanan</dt><dd>Rp0</dd></div><div className="flex justify-between"><dt>Paket</dt><dd data-testid="checkout-summary-package">{plan.name} · 180 hari</dd></div>
                  <div className="flex justify-between"><dt>{inv.data?.paid?"Paket sudah dibayar":plan.price<plan.regularPrice?"Harga peluncuran":"Harga reguler"}</dt><dd className="font-mono" data-testid="checkout-amount">{formatIDR(quote.data.amount)}</dd></div>
                  {sum>0&&<div className="flex justify-between"><dt>Tambahan</dt><dd>{formatIDR(sum)}</dd></div>}{quote.data.referralDiscount > 0 && <div className="flex justify-between text-success"><dt>Harga referral</dt><dd className="font-mono" data-testid="checkout-referral-discount">−{formatIDR(quote.data.referralDiscount)}</dd></div>}
                  {quote.data.couponDiscount > 0 && <div className="flex justify-between text-success"><dt>Kupon</dt><dd className="font-mono" data-testid="checkout-coupon-discount">−{formatIDR(quote.data.couponDiscount)}</dd></div>}
                  <div className="flex justify-between border-t border-border pt-3 text-base font-semibold"><dt>Total bayar</dt><dd className="font-mono" data-testid="checkout-total">{formatIDR(quote.data.total)}</dd></div>
                </dl>
              )}
              <p className="mt-3 text-[0.7rem] text-muted-foreground">Periksa total sebelum membuat pesanan. Pembayaran di sini hanya simulasi.</p>
              <p className="mt-3 text-xs text-muted-foreground">Pelanggan: {s?.name} · {s?.email}</p>
              <button type="button" className="mt-4 block text-xs text-olive underline underline-offset-4" onClick={() => setPkgOpen(true)} data-testid="checkout-summary-change-package">Ganti paket</button>
              <Button className="mt-5 h-11 w-full" disabled={!inv.data || inv.data.templateBlocked || quote.isError || !quote.data?.total || (!!dCoupon&&!quote.data.couponApplied) || order.isPending||referral.trim()!==dRef||coupon.trim()!==dCoupon} onClick={() => order.mutate()} data-testid="checkout-create-order">Buat pesanan & bayar</Button>
            </SectionCard>
          </aside>
        </div>
      )}
      {invId && pkgOpen && <PackageDialog invitationId={invId} open={pkgOpen} onOpenChange={setPkgOpen} />}
    </CheckoutShell>
  );
}

export function CheckoutOrder() {
  const { orderId } = useParams();
  return <Navigate to={`/payment/${orderId}`} replace />;
}

// Bounded, adaptive status checks: a few auto-checks with backoff, only while the tab is
// visible, stopped on terminal state/expiry. Manual "Cek status" is always available.
const CHECK_SCHEDULE = [5000, 10000, 20000, 30000];

export function Payment() {
  const { orderId } = useParams();
  const nav = useNavigate();
  const qc = useQueryClient();
  const [checks, setChecks] = useState(0);
  const [now, setNow] = useState(Date.now());
  const user=useSession();
  const st=useQuery({queryKey:["payment",orderId,user?.userId],queryFn:()=>checkoutService.checkStatus(orderId!),enabled:!!user,retry:false,staleTime:0});
  const refetch=st.refetch;
  const status = st.data?.order.userId===user?.userId?st.data?.order.status:undefined;
  const expires = st.data?.order.expiresAt ? new Date(st.data.order.expiresAt).getTime() : 0;
  const remaining = Math.max(0, expires - now);

  useEffect(() => { const t = setInterval(() => setNow(Date.now()), 1000); return () => clearInterval(t); }, []);
  useEffect(() => {
    if(status!=="pending"||checks>=CHECK_SCHEDULE.length)return;
    let timer:number;
    const schedule=()=>{
      window.clearTimeout(timer);
      if(document.hidden)return;
      timer=window.setTimeout(()=>{
        void refetch();
        setChecks(c=>c+1);
      },CHECK_SCHEDULE[checks]);
    };
    schedule();
    document.addEventListener("visibilitychange",schedule);
    return ()=>{window.clearTimeout(timer);document.removeEventListener("visibilitychange",schedule)};
  }, [status, checks, refetch, orderId]);
  useEffect(() => {
    if (status === "paid") nav(`/payment/success?order=${orderId}`, { replace: true });

  }, [status, nav, orderId]);

  const after = () => { qc.invalidateQueries({ queryKey: ["payment", orderId] }); qc.invalidateQueries({ queryKey: ["invitations"] }); qc.invalidateQueries({ queryKey: ["invitation"] }); qc.invalidateQueries({ queryKey: ["orders"] }); qc.invalidateQueries({queryKey:["quote"]}); qc.invalidateQueries({queryKey:["order",orderId]}); };
  const paid = useMutation({ mutationFn: () => checkoutService.simulatePaid(orderId!), onSuccess: after, onError: (e: Error) => toast.error(e.message) });
  const fail = useMutation({ mutationFn: () => checkoutService.simulateFailed(orderId!), onSuccess: ()=>{after();nav(`/payment/failed?order=${orderId}`,{replace:true})} });
  const retry = useMutation({ mutationFn: () => checkoutService.retry(orderId!), onError:(e:Error)=>toast.error(e.message), onSuccess: () => { setChecks(0); after(); } });

  if (st.isError||(st.data&&st.data.order.userId!==user?.userId)) return <CheckoutShell><ErrorState message="Pesanan tidak ditemukan." /></CheckoutShell>;
  const o = st.data?.order;
  const mm = String(Math.floor(remaining / 60000)).padStart(2, "0");
  const ss = String(Math.floor((remaining / 1000) % 60)).padStart(2, "0");
  return (
    <CheckoutShell>
      <div className="mx-auto max-w-md">
        <SectionCard title="Pembayaran QRIS" testId="payment-card" action={o && <StatusBadge status={o.status} />}>
          {o && (
            <>
              <p className="text-xs text-muted-foreground">{o.kind === "upgrade" ? "Upgrade paket" : "Pesanan"} <span className="font-mono">{o.number}</span>{o.kind === "upgrade" && <span className="ml-1" data-testid="payment-upgrade-label">· {o.packageName}</span>}</p>
              <p className="mt-1 text-sm">{o.packageName} {o.extras?.map(k=>extras[k][0]).join(" · ")}</p>
              <p className="mt-1 font-mono text-3xl" data-testid="payment-total">{formatIDR(o.total)}</p>
              {o.status === "pending" && remaining > 0 ? (
                <>
                  <div className="relative mx-auto mt-6 flex aspect-square w-56 items-center justify-center border-2 border-dashed border-warning/60 bg-[repeating-linear-gradient(45deg,transparent,transparent_8px,var(--muted)_8px,var(--muted)_16px)]" data-testid="payment-qr-placeholder">
                    <div className="bg-card px-3 py-2 text-center"><QrCode className="mx-auto h-10 w-10" /><p className="mt-1 text-xs font-semibold text-warning">QR DEMO</p><p className="text-[0.65rem] text-muted-foreground">Bukan kode pembayaran nyata</p></div>
                  </div>
                  <p className="mt-4 flex items-center justify-center gap-1.5 text-sm" data-testid="payment-countdown"><Clock className="h-4 w-4" />Berlaku {mm}:{ss}</p>
                  <ol className="mt-5 list-decimal space-y-1 pl-5 text-xs text-muted-foreground">
                    <li>Buka aplikasi e-wallet atau mobile banking yang mendukung QRIS.</li><li>Pindai kode QR di atas.</li><li>Periksa nominal lalu konfirmasi pembayaran.</li>
                  </ol>
                  <Button variant="outline" className="mt-5 w-full" onClick={() => { void st.refetch(); }} data-testid="payment-check-status"><RefreshCw className="h-4 w-4" />Cek status pembayaran</Button>
                  <div className="mt-5 border-t border-dashed border-warning/40 pt-4">
                    <p className="text-[0.7rem] font-semibold tracking-wide text-warning uppercase">Simulasi demo (bukan verifikasi nyata)</p>
                    <div className="mt-2 grid grid-cols-2 gap-2">
                      <Button size="sm" onClick={() => paid.mutate()} data-testid="payment-simulate-paid">Simulasikan lunas</Button>
                      <Button size="sm" variant="outline" onClick={() => fail.mutate()} data-testid="payment-simulate-failed">Simulasikan gagal</Button>
                    </div>
                  </div>
                </>
              ) : (
                <div className="mt-6 space-y-3 text-sm">
                  <p>{o.status === "pending" ? "Waktu pembayaran telah habis." : `Status pembayaran: ${o.status}.`}</p>
                  {["pending", "expired", "failed"].includes(o.status) && <Button onClick={() => retry.mutate()} data-testid="payment-retry">Buat ulang pembayaran</Button>}
                </div>
              )}
            </>
          )}
        </SectionCard>
      </div>
    </CheckoutShell>
  );
}

export function PaymentResult() {
  const user=useSession();
  const [params] = useSearchParams();
  const orderId = params.get("order");
  const result=useQuery({queryKey:["payment",orderId,user?.userId],queryFn:()=>checkoutService.checkStatus(orderId!),enabled:!!orderId&&!!user,retry:false,staleTime:0});
  const order=result.data?.order;
  if(!orderId||result.isError||(order&&order.userId!==user?.userId))return <CheckoutShell><ErrorState message="Pesanan tidak ditemukan."/></CheckoutShell>;
  if(!order||result.isFetching)return <CheckoutShell><p role="status">Memeriksa pembayaran…</p></CheckoutShell>;
  const kind=order.status==="paid"?"success":order.status==="pending"?"pending":"failed";
  const retryable=["pending","expired","failed"].includes(order.status);
  const cfg = {
    success: { Icon: CheckCircle2, cls: "text-success", title: "Pembayaran berhasil (demo)", text: order.addonOnly?"Kuota bertambah 100 QR. Masa aktif tetap sama.":order.kind === "upgrade" ? `Paket berhasil dinaikkan (${order.packageName}). Template & fitur paket baru sudah terbuka di editor.` : "Status pembayaran tercatat lunas dalam simulasi. Periksa detail acara sebelum menerbitkan undangan." },
    pending: { Icon: Clock, cls: "text-warning", title: "Menunggu pembayaran", text: "Kami belum menerima konfirmasi pembayaran Anda." },
    failed: { Icon: XCircle, cls: "text-destructive", title: order.status==="expired"?"Pembayaran kedaluwarsa":order.status==="refunded"?"Dana dikembalikan":order.status==="cancelled"?"Pesanan dibatalkan":"Pembayaran gagal", text:retryable?"Anda dapat mencoba lagi.":"Lihat daftar pesanan untuk detail." },
  }[kind];
  return (
    <CheckoutShell>
      <div className="mx-auto max-w-md text-center" data-testid={`payment-result-${kind}`}>
        <cfg.Icon className={cn("mx-auto h-12 w-12", cfg.cls)} />
        <h1 className="mt-4 text-2xl font-semibold">{cfg.title}</h1>
        <p className="mt-2 text-sm text-muted-foreground">{cfg.text}</p>
        {order && <p className="mt-4 font-mono text-sm">{order.number} · {formatIDR(order.total)} · {formatDateTime(order.createdAt)}</p>}
        <div className="mt-6 flex flex-wrap justify-center gap-2">
          {kind === "success" && order.kind === "new" && !order.addonOnly && <Link to={`/app/invitations/${order.invitationId}/publish`} className={buttonVariants()} data-testid="result-publish-btn">Publikasikan undangan</Link>}
          {kind==="success"&&order.addonOnly&&<Link className={buttonVariants()} to={"/app/invitations/"+order.invitationId}>Kelola undangan</Link>}
          {kind === "success" && order.kind === "upgrade" && <Link to={`/app/invitations/${order.invitationId}/editor`} className={buttonVariants()} data-testid="result-editor-btn">Buka editor</Link>}
          {retryable && orderId && <Link to={`/payment/${orderId}`} className={buttonVariants()} data-testid="result-retry-btn">{kind==="pending"?"Lanjut bayar":"Coba bayar lagi"}</Link>}
          <Link to="/app/orders" className={buttonVariants({ variant: "outline" })} data-testid="result-orders-btn">Lihat pesanan</Link>
        </div>
      </div>
    </CheckoutShell>
  );
}
