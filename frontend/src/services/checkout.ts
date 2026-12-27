// Checkout + payment services. ALL amounts, discounts, and payment states in
// production must be validated by the backend — the frontend is never authoritative.
// QRIS here is a clearly-labeled demonstration placeholder, never a real payment QR.
import type { Order, Payment, QuoteResult, UpgradeQuote } from "@/types";
import { PACKAGES } from "@/config/site";
import { db, persist, nextId } from "./mock/store";
import { MockApiError, ok } from "./api/base";
import { TIER_LABEL, canUseTemplate, packageByCode, tierRank, upgradeDiff, type TierCode } from "@/features/packages/tiers";

const MONTH_MS = 30 * 24 * 3600 * 1000;
const orderNumber = () => `RYN-${new Date().getFullYear()}-${String(db.orders.length + 1).padStart(4, "0")}`;

const PAYMENT_WINDOW_MINUTES = 30;

type QuoteInput = { packageCode: string; referralCode?: string; couponCode?: string; userId?: string };

export const checkoutService = {
  quote(input: QuoteInput): Promise<QuoteResult> {
    return ok(computeQuote(input));
  },
  createOrder(input: {
    userId: string; userName: string; invitationId: string; invitationTitle: string;
    packageCode: string; referralCode?: string; couponCode?: string;
  }): Promise<Order> {
    return ok(createOrderSync(input));
  },
  // Upgrade quote: regular-price difference only (no referral/coupon in phase 1).
  upgradeQuote(invitationId: string, toPackageCode: TierCode): Promise<UpgradeQuote> {
    return ok(computeUpgrade(invitationId, toPackageCode));
  },
  createUpgradeOrder(input: { userId: string; userName: string; invitationId: string; toPackageCode: TierCode }): Promise<Order> {
    const q = computeUpgrade(input.invitationId, input.toPackageCode);
    const inv = db.invitations.find((i) => i.id === input.invitationId)!;
    // Replace any still-pending upgrade for this invitation (one open upgrade at a time).
    for (const o of db.orders) if (o.invitationId === inv.id && o.kind === "upgrade" && o.status === "pending") o.status = "cancelled";
    const to = packageByCode(q.toPackageCode);
    const order: Order = {
      id: nextId("ord"), number: orderNumber(), kind: "upgrade", fromPackageCode: q.fromPackageCode,
      userId: input.userId, userName: input.userName, invitationId: inv.id, invitationTitle: inv.title,
      packageCode: to.code, packageName: `${TIER_LABEL[q.fromPackageCode]} → ${to.name}`,
      amount: q.amount, referralDiscount: 0, couponDiscount: 0, total: q.amount,
      referralCode: null, couponCode: null, status: "pending", createdAt: new Date().toISOString(),
      expiresAt: new Date(Date.now() + PAYMENT_WINDOW_MINUTES * 60 * 1000).toISOString(),
    };
    pushOrderWithPayment(order);
    return ok(order);
  },
  ...ops(),
};

function computeUpgrade(invitationId: string, toPackageCode: TierCode): UpgradeQuote {
  const inv = db.invitations.find((i) => i.id === invitationId);
  if (!inv) throw new MockApiError(404, "Undangan tidak ditemukan.");
  if (!inv.paid || !inv.packageCode) throw new MockApiError(409, "Undangan belum dibayar — paket dapat diganti langsung tanpa biaya.");
  if (tierRank(toPackageCode) <= tierRank(inv.packageCode)) throw new MockApiError(422, "Setelah lunas, paket hanya dapat dinaikkan.");
  const to = packageByCode(toPackageCode);
  const anchor = inv.firstPaidAt ?? inv.publishedAt;
  return {
    invitationId: inv.id, fromPackageCode: inv.packageCode, toPackageCode,
    amount: upgradeDiff(inv.packageCode, toPackageCode),
    newExpiresAt: anchor ? new Date(new Date(anchor).getTime() + to.activePeriodMonths * MONTH_MS).toISOString() : null,
  };
}

function pushOrderWithPayment(order: Order) {
  db.orders.push(order);
  const payment: Payment = {
    id: nextId("pay"), orderId: order.id, method: "qris", status: "pending",
    expiresAt: order.expiresAt ?? "", paidAt: null, reference: `QRIS-DEMO-${order.number}`,
  };
  db.payments.push(payment);
  persist();
}

function computeQuote(input: QuoteInput): QuoteResult {
    const pkg = PACKAGES.find((p) => p.code === input.packageCode);
    if (!pkg || pkg.status !== "active") throw new MockApiError(422, "Paket tidak tersedia.");
    const amount = pkg.price;
    let referralDiscount = 0;
    let couponDiscount = 0;
    let referralApplied = false;
    let couponApplied = false;
    let couponMessage = "";

    if (input.referralCode) {
      const referrer = db.users.find((u) => u.referralCode === (input.referralCode ?? "").trim().toUpperCase());
      if (input.userId && referrer && referrer.id === input.userId) {
        couponMessage = "Kode referral tidak boleh milik sendiri.";
      } else if (!referrer || referrer.status !== "active") {
        couponMessage = "Kode referral tidak valid.";
      } else {
        referralDiscount = amount - pkg.referralPrice;
        referralApplied = true;
      }
    }

    if (input.couponCode) {
      const coupon = db.coupons.find((c) => c.code === (input.couponCode ?? "").trim().toUpperCase());
      if (!coupon || coupon.status !== "active") {
        if (!referralApplied) couponMessage = "Kode kupon tidak valid.";
      } else if (!coupon.packages.includes(pkg.code)) {
        if (!referralApplied) couponMessage = "Kupon tidak berlaku untuk paket ini.";
      } else if (coupon.usedCount >= coupon.usageLimit) {
        if (!referralApplied) couponMessage = "Kuota kupon telah habis.";
      } else if (amount < coupon.minPurchase) {
        if (!referralApplied) couponMessage = `Minimal pembelian Rp ${coupon.minPurchase.toLocaleString("id-ID")}.`;
      } else if (referralApplied && !coupon.stackableWithReferral) {
        couponMessage = "Kupon tidak dapat digabung dengan harga referral — harga referral diterapkan.";
      } else {
        const raw = coupon.type === "percent" ? Math.round((amount * coupon.value) / 100) : coupon.value;
        couponDiscount = Math.min(raw, coupon.maxDiscount || raw);
        couponApplied = true;
      }
    }

    return {
      amount,
      referralDiscount,
      couponDiscount,
      total: amount - referralDiscount - couponDiscount,
      referralApplied,
      couponApplied,
      couponMessage,
    };
}

function createOrderSync(input: {
    userId: string; userName: string; invitationId: string; invitationTitle: string;
    packageCode: string; referralCode?: string; couponCode?: string;
  }): Order {
    const pkg = PACKAGES.find((p) => p.code === input.packageCode);
    if (!pkg) throw new MockApiError(422, "Paket tidak tersedia.");
    const inv = db.invitations.find((i) => i.id === input.invitationId);
    if (!inv) throw new MockApiError(404, "Undangan tidak ditemukan.");
    if (inv.paid) throw new MockApiError(409, "Undangan sudah lunas. Gunakan Naik paket untuk mengganti paket.");
    const tpl = db.templates.find((t) => t.id === inv.templateId);
    if (tpl && !canUseTemplate(pkg.code, tpl)) {
      throw new MockApiError(422, `Template ${tpl.name} memerlukan paket ${TIER_LABEL[tpl.tier]}.`);
    }
    // A new checkout replaces any earlier unpaid order for this invitation.
    for (const o of db.orders) if (o.invitationId === inv.id && o.kind === "new" && o.status === "pending") o.status = "cancelled";
    const quote = computeQuote({ packageCode: input.packageCode, referralCode: input.referralCode, couponCode: input.couponCode, userId: input.userId });
    const order: Order = {
      id: nextId("ord"),
      number: orderNumber(), kind: "new", fromPackageCode: null,
      userId: input.userId, userName: input.userName,
      invitationId: input.invitationId, invitationTitle: input.invitationTitle,
      packageCode: pkg.code, packageName: pkg.name,
      amount: quote.amount, referralDiscount: quote.referralDiscount,
      couponDiscount: quote.couponDiscount, total: quote.total,
      referralCode: quote.referralApplied ? input.referralCode!.trim().toUpperCase() : null,
      couponCode: quote.couponApplied ? input.couponCode!.trim().toUpperCase() : null,
      status: "pending",
      createdAt: new Date().toISOString(),
      expiresAt: new Date(Date.now() + PAYMENT_WINDOW_MINUTES * 60 * 1000).toISOString(),
    };
    inv.packageCode = pkg.code;
    inv.updatedAt = new Date().toISOString();
    pushOrderWithPayment(order);
    return order;
}

function ops() {
  return {
  getOrder(id: string): Promise<Order> {
    const o = db.orders.find((x) => x.id === id);
    if (!o) throw new MockApiError(404, "Pesanan tidak ditemukan.");
    return ok(o);
  },

  getPayment(orderId: string): Promise<Payment> {
    const p = db.payments.find((x) => x.orderId === orderId);
    if (!p) throw new MockApiError(404, "Pembayaran tidak ditemukan.");
    return ok(p);
  },

  // Bounded status check — invoked by explicit user action, never by background polling.
  checkStatus(orderId: string): Promise<{ order: Order; payment: Payment }> {
    const o = db.orders.find((x) => x.id === orderId);
    const p = db.payments.find((x) => x.orderId === orderId);
    if (!o || !p) throw new MockApiError(404, "Pesanan tidak ditemukan.");
    if (o.status === "pending" && o.expiresAt && new Date(o.expiresAt) < new Date()) {
      o.status = "expired";
      p.status = "expired";
      persist();
    }
    return ok({ order: o, payment: p });
  },

  // DEMO-ONLY simulation: clearly not a real payment verification. Production flow is
  // webhook-driven from DOKU QRIS on the backend.
  simulatePaid(orderId: string): Promise<{ order: Order; payment: Payment }> {
    const o = db.orders.find((x) => x.id === orderId);
    const p = db.payments.find((x) => x.orderId === orderId);
    if (!o || !p) throw new MockApiError(404, "Pesanan tidak ditemukan.");
    if (o.status !== "pending") throw new MockApiError(409, "Pesanan tidak sedang menunggu pembayaran.");
    const now = new Date().toISOString();
    o.status = "paid";
    p.status = "paid";
    p.paidAt = now;
    const inv = db.invitations.find((i) => i.id === o.invitationId);
    if (inv && o.kind === "upgrade") {
      // Upgrade: unlock the new package immediately; active period re-anchored to first payment.
      const to = packageByCode(o.packageCode);
      inv.packageCode = o.packageCode;
      const anchor = inv.firstPaidAt ?? inv.publishedAt;
      if (inv.expiresAt && anchor) inv.expiresAt = new Date(new Date(anchor).getTime() + to.activePeriodMonths * MONTH_MS).toISOString();
      inv.publicationHistory.push({ at: now, action: `Naik paket ke ${to.name}` });
      inv.updatedAt = now;
    } else if (inv) {
      inv.paid = true;
      inv.packageCode = o.packageCode;
      inv.firstPaidAt = inv.firstPaidAt ?? now;
      if (inv.status === "draft") inv.status = "ready";
      inv.updatedAt = now;
    }
    if (o.referralCode) {
      const referrer = db.users.find((u) => u.referralCode === o.referralCode && u.id !== o.userId);
      if (referrer) {
        const rate = referrer.commissionRate;
        db.referrals.push({
          id: nextId("ref"), referrerId: referrer.id, referrerName: referrer.name,
          referredUserId: o.userId, referredUserName: o.userName,
          orderId: o.id, amount: o.total, commissionRate: rate,
          commissionAmount: Math.round((o.total * rate) / 100),
          status: "pending", campaign: null, createdAt: now,
        });
      }
    }
    if (o.couponCode) {
      const coupon = db.coupons.find((c) => c.code === o.couponCode);
      if (coupon) coupon.usedCount += 1;
    }
    persist();
    return ok({ order: o, payment: p });
  },

  simulateFailed(orderId: string): Promise<{ order: Order; payment: Payment }> {
    const o = db.orders.find((x) => x.id === orderId);
    const p = db.payments.find((x) => x.orderId === orderId);
    if (!o || !p) throw new MockApiError(404, "Pesanan tidak ditemukan.");
    o.status = "failed";
    p.status = "failed";
    persist();
    return ok({ order: o, payment: p });
  },

  // Retry: create a fresh pending payment for an unpaid order.
  retry(orderId: string): Promise<Payment> {
    const o = db.orders.find((x) => x.id === orderId);
    if (!o) throw new MockApiError(404, "Pesanan tidak ditemukan.");
    if (["paid", "cancelled", "refunded"].includes(o.status)) {
      throw new MockApiError(409, "Pesanan ini tidak dapat dibayar ulang.");
    }
    const p = db.payments.find((x) => x.orderId === orderId);
    if (p) {
      p.status = "pending";
      p.paidAt = null;
      p.expiresAt = new Date(Date.now() + PAYMENT_WINDOW_MINUTES * 60 * 1000).toISOString();
    }
    o.status = "pending";
    o.expiresAt = p?.expiresAt ?? null;
    persist();
    return ok(p!);
  },
  listMine(userId: string): Promise<Order[]> {
    return ok(db.orders.filter((o) => o.userId === userId).sort((a, b) => b.createdAt.localeCompare(a.createdAt)));
  },
  };
}
