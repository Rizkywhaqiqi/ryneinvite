// Superadmin services. Frontend guards are for demonstration only —
// production authorization MUST be enforced server-side.
import type {
  Campaign, Coupon, PackagePlan, Promotion, Template, User, WithdrawalStatus, ContentBlock,
} from "@/types";
import {defaultContent} from "./mock/fixtures";
const defaultTheme=()=>defaultContent().theme;
import {estimate} from "@/features/shop/rules";
import { refreshPlan, PACKAGES } from "@/config/site";
import { db, persist, nextId } from "./mock/store";
import { processList } from "./mock/engine";
import { MockApiError, ok } from "./api/base";
import type { ListQuery } from "@/types";

function audit(action: string, target: string, detail: string): void {
  db.auditLogs.unshift({
    id: nextId("log"), actor: "admin@ryne.id", action, target, detail, createdAt: new Date().toISOString(),
  });
}

// Packages live in config for public display; admin edits are kept in a mutable copy.
const packages: PackagePlan[] = PACKAGES;

export const adminService = {
  dashboard(rangeDays: number) {
    const since = Date.now() - rangeDays * 24 * 3600 * 1000;
    const inRange = (d: string) => new Date(d).getTime() >= since;
    const paid = db.orders.filter((o) => o.status === "paid" && inRange(o.createdAt));
    const pending = db.orders.filter((o) => o.status === "pending");
    const gross = paid.reduce((s, o) => s + o.amount, 0);
    const verified = paid.reduce((s, o) => s + o.total, 0);
    const soon = Date.now() + 30 * 24 * 3600 * 1000;
    const series = Array.from({ length: 7 }, (_, i) => {
      const d = new Date(Date.now() - (6 - i) * (rangeDays / 7) * 24 * 3600 * 1000);
      const label = d.toLocaleDateString("id-ID", { day: "2-digit", month: "short" });
      // deterministic demo distribution of the verified amount
      const value = Math.round((verified / 7) * (0.6 + ((i * 37) % 10) / 12));
      return { label, value };
    });
    return ok({
      grossRevenue: gross,
      verifiedPayments: verified,
      pendingPaymentsCount: pending.length,
      pendingPaymentsAmount: pending.reduce((s, o) => s + o.total, 0),
      totalCustomers: db.users.filter((u) => u.role === "customer").length,
      newCustomers: db.users.filter((u) => u.role === "customer" && inRange(u.createdAt)).length,
      activeInvitations: db.invitations.filter((i) => ["published", "ready", "draft"].includes(i.status)).length,
      publishedInvitations: db.invitations.filter((i) => i.status === "published").length,
      expiringInvitations: db.invitations.filter((i) => i.expiresAt && new Date(i.expiresAt).getTime() < soon && i.status === "published").length,
      referralOrders: paid.filter((o) => o.referralCode).length,
      pendingCommissions: db.referrals.filter((r) => r.status === "pending").reduce((s, r) => s + r.commissionAmount, 0),
      pendingWithdrawals: db.withdrawals.filter((w) => ["requested", "review", "approved", "processing"].includes(w.status)).reduce((s, w) => s + w.amount, 0),
      estimatedOpex: 1850000, // ESTIMASI (demo)
      recentOrders: [...db.orders].sort((a, b) => b.createdAt.localeCompare(a.createdAt)).slice(0, 6),
      recentAudit: db.auditLogs.slice(0, 6),
      series,
    });
  },

  users(q: ListQuery = {}) {
    return ok(processList(db.users, q, ["name", "email", "referralCode"]));
  },
  user(id: string) {
    const u = db.users.find((x) => x.id === id);
    if (!u) throw new MockApiError(404, "Pengguna tidak ditemukan.");
    return ok({
      user: u,
      invitations: db.invitations.filter((i) => i.ownerId === id),
      orders: db.orders.filter((o) => o.userId === id),
      referrals: db.referrals.filter((r) => r.referrerId === id),
      withdrawals: db.withdrawals.filter((w) => w.userId === id),
      commissionAudit: db.auditLogs.filter((l) => l.target.startsWith(id) && l.action === "Mengubah komisi"),
    });
  },
  // Rate change applies only to future commissions; historical records keep their rate.
  updateCommission(id: string, input: { rate: number; effectiveDate: string; reason: string }) {
    const u = db.users.find((x) => x.id === id);
    if (!u) throw new MockApiError(404, "Pengguna tidak ditemukan.");
    if (input.rate < 0 || input.rate > 50) throw new MockApiError(422, "Rate komisi harus 0–50%.");
    if (!input.reason.trim()) throw new MockApiError(422, "Alasan perubahan wajib diisi.");
    const prev = u.commissionRate;
    u.commissionRate = input.rate;
    audit("Mengubah komisi", `${u.id} (${u.name})`, `${prev}% → ${input.rate}% — berlaku ${input.effectiveDate} — Alasan: ${input.reason}`);
    persist();
    return ok(u);
  },
  setUserStatus(id: string, status: User["status"]) {
    const u = db.users.find((x) => x.id === id);
    if (!u) throw new MockApiError(404, "Pengguna tidak ditemukan.");
    u.status = status;
    audit(status === "suspended" ? "Menangguhkan akun" : "Mengaktifkan kembali akun", `${u.id} (${u.name})`, "");
    persist();
    return ok(u);
  },
  setUserNotes(id: string, notes: string) {
    const u = db.users.find((x) => x.id === id);
    if (!u) throw new MockApiError(404, "Pengguna tidak ditemukan.");
    u.adminNotes = notes;
    persist();
    return ok(u);
  },

  invitations(q: ListQuery = {}) {
    return ok(processList(db.invitations, q, ["title", "ownerName", "slug"]));
  },

  templates() {
    return ok(db.templates);
  },
  template(id: string) {
    const t = db.templates.find((x) => x.id === id);
    if (!t) throw new MockApiError(404, "Template tidak ditemukan.");
    return ok(t);
  },
  saveTemplate(input: Partial<Template> & { name: string }) {
    if (input.id) {
      const t = db.templates.find((x) => x.id === input.id);
      if (!t) throw new MockApiError(404, "Template tidak ditemukan.");
      if(t.series)throw Error("Gunakan Template Studio untuk menerbitkan versi baru.");
      Object.assign(t, input);
      t.defaultContent.theme={...defaultTheme(),...t.defaultContent.theme,master:t.tier};
      audit("Memperbarui template", t.id, `${t.name} v${t.version} — status ${t.status}`);
      persist();
      return ok(t);
    }
    const t: Template = {
      id: nextId("tpl"), slug: input.name.toLowerCase().replace(/\s+/g, "-"), name: input.name,
      version: "0.1.0", categoryIds: input.categoryIds ?? [], thumbnail: input.thumbnail ?? "",
      style: input.style ?? "Modern", palette: input.palette ?? ["#20241F"], tier: input.tier ?? "essential",
      featured: false, isNew: true, status: "draft", capabilities: input.capabilities ?? ["rsvp", "guestbook"],
      themeId: "editorial", defaultContent: {theme:{...defaultTheme(),palette:"editorial",master:input.tier??"essential"}}, createdAt: new Date().toISOString(),
    };
    db.templates.push(t);
    audit("Membuat template", t.id, t.name);
    persist();
    return ok(t);
  },

  packages() {
    return ok(packages);
  },
  savePackage(code: string, patch: Partial<PackagePlan>) {
    const p = packages.find((x) => x.code === code);
    if (!p) throw new MockApiError(404, "Paket tidak ditemukan.");
    const next=refreshPlan({...p,...patch,revision:p.revision+1});
    const {launchPrice, regularPrice, commission, voucherCap, hpp, qrLimit, photoLimit}=next;
    if([launchPrice,regularPrice,photoLimit,qrLimit,commission,voucherCap,hpp].some(n=>!Number.isSafeInteger(n)||n<0) ||
       launchPrice<1 || regularPrice<launchPrice || photoLimit<6 || photoLimit>20 ||
       ((code==="essential" || code==="alive") ? qrLimit!==0 : qrLimit<100) || voucherCap>10 ||
       packages.some(x=>x.code!==code && ((x.regularPrice-regularPrice)*(x.order-next.order)<=0 || (x.launchPrice-launchPrice)*(x.order-next.order)<=0 ||
         (x.price-next.price)*(x.order-next.order)<=0)))
      throw Error("Periksa urutan harga, batas foto, QR dan voucher maksimal 10%.");
    if(estimate(launchPrice-Math.floor(launchPrice*voucherCap/100),hpp,commission).margin<0.5)
      throw Error("Profit Guard · margin simulasi di bawah 50%.");
    localStorage.setItem("ryne:plan:"+code,JSON.stringify(next));
    Object.assign(p,next);
    audit("Memperbarui paket", p.id, p.name+" v"+p.revision+" · "+launchPrice+" / "+regularPrice);
    persist();
    return ok(p);
  },

  orders(q: ListQuery = {}) {
    return ok(processList(db.orders, q, ["number", "userName", "invitationTitle"]));
  },
  payments() {
    return ok(db.payments.map((p) => ({ ...p, order: db.orders.find((o) => o.id === p.orderId) })));
  },
  referrals() {
    return ok(db.referrals);
  },

  withdrawals(q: ListQuery = {}) {
    return ok(processList(db.withdrawals, q, ["userName", "accountNumber"]));
  },
  transitionWithdrawal(id: string, to: WithdrawalStatus, note: string) {
    const w = db.withdrawals.find((x) => x.id === id);
    if (!w) throw new MockApiError(404, "Penarikan tidak ditemukan.");
    const allowed: Record<WithdrawalStatus, WithdrawalStatus[]> = {
      requested: ["review", "rejected"],
      review: ["approved", "rejected"],
      approved: ["processing", "rejected"],
      processing: ["paid", "rejected"],
      paid: [], rejected: [], cancelled: [],
    };
    if (!allowed[w.status].includes(to)) throw new MockApiError(409, `Transisi ${w.status} → ${to} tidak diizinkan.`);
    w.status = to;
    if (note) w.adminNote = note;
    if (to === "paid") w.paidAt = new Date().toISOString();
    audit("Mengubah status penarikan", w.id, `${w.userName}: → ${to}${note ? ` — ${note}` : ""}`);
    persist();
    return ok(w);
  },

  coupons() { return ok(db.coupons); },
  saveCoupon(c: Coupon) {
    const i = db.coupons.findIndex((x) => x.id === c.id);
    if (i >= 0) db.coupons[i] = c; else db.coupons.push({ ...c, id: nextId("cpn") });
    audit(i >= 0 ? "Memperbarui kupon" : "Membuat kupon", c.code, `${c.type === "percent" ? `${c.value}%` : `Rp ${c.value.toLocaleString("id-ID")}`}`);
    persist();
    return ok(c);
  },
  promotions() { return ok(db.promotions); },
  savePromotion(p: Promotion) {
    const i = db.promotions.findIndex((x) => x.id === p.id);
    if (i >= 0) db.promotions[i] = p; else db.promotions.push({ ...p, id: nextId("promo") });
    audit(i >= 0 ? "Memperbarui promosi" : "Membuat promosi", p.name, p.status);
    persist();
    return ok(p);
  },
  campaigns() { return ok(db.campaigns); },
  saveCampaign(c: Campaign) {
    const i = db.campaigns.findIndex((x) => x.id === c.id);
    if (i >= 0) db.campaigns[i] = c; else db.campaigns.push({ ...c, id: nextId("cp") });
    audit(i >= 0 ? "Memperbarui kampanye" : "Membuat kampanye", c.name, c.status);
    persist();
    return ok(c);
  },

  auditLogs(q: ListQuery = {}) {
    return ok(processList(db.auditLogs, q, ["actor", "action", "target", "detail"]));
  },

  content() { return ok(db.content); },
  saveContent(id: string, patch: Partial<ContentBlock>) {
    const c = db.content.find((x) => x.id === id);
    if (!c) throw new MockApiError(404, "Konten tidak ditemukan.");
    Object.assign(c, patch, { updatedAt: new Date().toISOString() });
    audit("Memperbarui konten", c.key, c.status);
    persist();
    return ok(c);
  },
};
