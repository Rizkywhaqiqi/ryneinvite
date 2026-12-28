import { pinDesign, requireDesign } from "./templateAccess";
import { record } from "@/features/sales/metrics";
// Checkout + payment services. ALL amounts, discounts, and payment states in
// production must be validated by the backend — the frontend is never authoritative.
// QRIS here is a clearly-labeled demonstration placeholder, never a real payment QR.
import {
  planFor,
  credit,
  estimate,
  cost,
  keys,
  canAdd,
  draftExpired,
  type Extra,
} from "@/features/shop/rules";
import type { Order, Payment, QuoteResult, UpgradeQuote } from "@/types";
import { PACKAGES } from "@/config/site";
import { db, persist, nextId } from "./mock/store";
import { MockApiError, ok } from "./api/base";
import {
  TIER_LABEL,
  packageByCode,
  tierRank,
  type TierCode,
} from "@/features/packages/tiers";

const orderNumber = () =>
  `RYN-${new Date().getFullYear()}-${String(db.orders.length + 1).padStart(4, "0")}`;

const PAYMENT_WINDOW_MINUTES = 30;

type QuoteInput = {
  invitationId?: string;
  extras?: Extra[];
  packageCode: string;
  referralCode?: string;
  couponCode?: string;
  userId?: string;
};

export const checkoutService = {
  quote(input: QuoteInput): Promise<QuoteResult> {
    return ok(computeQuote(input));
  },
  createOrder(input: {
    userId: string;
    userName: string;
    invitationId: string;
    invitationTitle: string;
    extras?: Extra[];
    packageCode: string;
    referralCode?: string;
    couponCode?: string;
  }): Promise<Order> {
    return ok(createOrderSync(input));
  },
  // Upgrade quote: regular-price difference only (no referral/coupon in phase 1).
  upgradeQuote(
    invitationId: string,
    toPackageCode: TierCode,
  ): Promise<UpgradeQuote> {
    return ok(computeUpgrade(invitationId, toPackageCode));
  },
  createUpgradeOrder(input: {
    userId: string;
    userName: string;
    invitationId: string;
    toPackageCode: TierCode;
  }): Promise<Order> {
    const q = computeUpgrade(input.invitationId, input.toPackageCode);
    const inv = db.invitations.find((i) => i.id === input.invitationId)!;
    if (inv.ownerId !== input.userId) throw Error("Pemilik tidak sesuai.");
    // Replace any still-pending upgrade for this invitation (one open upgrade at a time).
    for (const o of db.orders)
      if (o.invitationId === inv.id && o.status === "pending")
        o.status = "cancelled";
    const to = packageByCode(q.toPackageCode);
    const order: Order = {
      terms: structuredClone(to),
      id: nextId("ord"),
      number: orderNumber(),
      kind: "upgrade",
      fromPackageCode: q.fromPackageCode,
      userId: input.userId,
      userName: input.userName,
      invitationId: inv.id,
      invitationTitle: inv.title,
      packageCode: to.code,
      packageName: `${TIER_LABEL[q.fromPackageCode]} → ${to.name}`,
      amount: q.amount,
      referralDiscount: 0,
      couponDiscount: 0,
      total: q.amount,
      referralCode: null,
      couponCode: null,
      status: "pending",
      createdAt: new Date().toISOString(),
      expiresAt: new Date(
        Date.now() + PAYMENT_WINDOW_MINUTES * 60 * 1000,
      ).toISOString(),
    };
    pushOrderWithPayment(order);
    return ok(order);
  },
  ...ops(),
};

function computeUpgrade(
  invitationId: string,
  toPackageCode: TierCode,
): UpgradeQuote {
  const inv = db.invitations.find((i) => i.id === invitationId);
  if (!inv) throw new MockApiError(404, "Undangan tidak ditemukan.");
  if (!inv.paid || !inv.packageCode)
    throw new MockApiError(
      409,
      "Undangan belum dibayar — paket dapat diganti langsung tanpa biaya.",
    );
  if (
    tierRank(toPackageCode) <= tierRank(inv.packageCode) ||
    packageByCode(toPackageCode).regularPrice <= credit(inv)
  )
    throw new MockApiError(422, "Setelah lunas, paket hanya dapat dinaikkan.");
  const to = packageByCode(toPackageCode);
  if (to.status !== "active")
    throw Error("Upgrade tidak tersedia untuk desain ini.");

  return {
    invitationId: inv.id,
    fromPackageCode: inv.packageCode,
    toPackageCode,
    amount: to.regularPrice - credit(inv),
    newExpiresAt: inv.expiresAt,
  };
}

function pushOrderWithPayment(order: Order) {
  db.orders.push(order);
  if (order.kind === "new" && !order.addonOnly) record("order");
  const payment: Payment = {
    id: nextId("pay"),
    orderId: order.id,
    method: "qris",
    status: "pending",
    expiresAt: order.expiresAt ?? "",
    paidAt: null,
    reference: `QRIS-DEMO-${order.number}`,
  };
  db.payments.push(payment);
  persist();
}

function couponLimit(code: string, userId?: string) {
  const coupon = db.coupons.find((c) => c.code === code);
  if (!coupon) return "Kupon tidak tersedia.";
  const paid = db.orders.filter(
    (o) => o.status === "paid" && o.userId === userId,
  );
  if (coupon.newCustomersOnly && paid.length)
    return "Kupon hanya berlaku untuk pembelian pertama.";
  if (
    coupon.perUserLimit > 0 &&
    paid.filter((o) => o.couponCode === code).length >= coupon.perUserLimit
  )
    return "Batas pemakaian kupon akun ini sudah tercapai.";
  if (coupon.usedCount >= coupon.usageLimit) return "Kuota kupon telah habis.";
  return "";
}
function computeQuote(input: QuoteInput): QuoteResult {
  const item = db.invitations.find((i) => i.id === input.invitationId);
  const pkg = item
    ? planFor(item)
    : PACKAGES.find((p) => p.code === input.packageCode);
  const add = [...new Set(input.extras ?? [])];
  if (add.some((k) => !keys.includes(k) || !item || !canAdd(item)))
    throw Error("Opsi tidak tersedia.");
  const extraCost = add.reduce((a, k) => a + cost(k), 0);
  if (!pkg || (!item?.paid && pkg.status !== "active"))
    throw new MockApiError(422, "Paket tidak tersedia.");
  if (item) {
    if (input.packageCode !== pkg.code)
      throw new MockApiError(409, "Paket berubah. Periksa ulang pesanan.");
    requireDesign(item, pkg.code);
  }
  const amount = item?.paid ? 0 : pkg.price;
  const referralDiscount = 0;
  let couponDiscount = 0;
  let referralApplied = false;
  let couponApplied = false;
  let couponMessage = "";

  if (amount && input.referralCode) {
    const referrer = db.users.find(
      (u) => u.referralCode === (input.referralCode ?? "").trim().toUpperCase(),
    );
    if (input.userId && referrer && referrer.id === input.userId) {
      couponMessage = "Kode referral tidak boleh milik sendiri.";
    } else if (!referrer || referrer.status !== "active") {
      couponMessage = "Kode referral tidak valid.";
    } else {
      referralApplied = true;
    }
  }

  if (amount && input.couponCode) {
    const coupon = db.coupons.find(
      (c) => c.code === (input.couponCode ?? "").trim().toUpperCase(),
    );
    const reason = coupon ? couponLimit(coupon.code, input.userId) : "";
    if (
      !coupon ||
      coupon.status !== "active" ||
      Date.parse(coupon.startDate) > Date.now() ||
      Date.parse(coupon.endDate) < Date.now()
    ) {
      couponMessage = "Kode kupon tidak valid.";
    } else if (!coupon.packages.includes(pkg.code)) {
      couponMessage = "Kupon tidak berlaku untuk paket ini.";
    } else if (reason) {
      couponMessage = reason;
    } else if (amount < coupon.minPurchase) {
      couponMessage = `Minimal pembelian Rp ${coupon.minPurchase.toLocaleString("id-ID")}.`;
    } else {
      const raw =
        coupon.type === "percent"
          ? Math.round((amount * coupon.value) / 100)
          : coupon.value;
      couponDiscount = Math.max(
        0,
        Math.min(
          raw,
          coupon.maxDiscount || raw,
          Math.floor((amount * pkg.voucherCap) / 100),
        ),
      );
      couponApplied = couponDiscount > 0;
      if (!couponApplied)
        couponMessage = "Voucher tidak tersedia untuk paket ini.";
    }
  }

  if (
    amount &&
    estimate(
      amount - couponDiscount,
      pkg.hpp,
      referralApplied ? pkg.commission : 0,
    ).margin < 0.5
  ) {
    throw Error("Kombinasi promosi tidak tersedia.");
  }
  return {
    amount,
    referralDiscount,
    couponDiscount,
    total: amount + extraCost - referralDiscount - couponDiscount,
    referralApplied,
    couponApplied,
    couponMessage,
  };
}

function createOrderSync(input: {
  userId: string;
  userName: string;
  invitationId: string;
  invitationTitle: string;
  extras?: Extra[];
  packageCode: string;
  referralCode?: string;
  couponCode?: string;
}): Order {
  const item = db.invitations.find((i) => i.id === input.invitationId);
  const pkg = item
    ? planFor(item)
    : PACKAGES.find((p) => p.code === input.packageCode);
  const add = [...new Set(input.extras ?? [])];
  if (add.some((k) => !keys.includes(k) || !item || !canAdd(item)))
    throw Error("Opsi tidak tersedia.");
  const extraCost = add.reduce((a, k) => a + cost(k), 0);
  if (!pkg) throw new MockApiError(422, "Paket tidak tersedia.");
  const inv = db.invitations.find((i) => i.id === input.invitationId);
  if (!inv) throw new MockApiError(404, "Undangan tidak ditemukan.");
  if (
    inv.ownerId !== input.userId ||
    draftExpired(inv) ||
    (inv.paid && !input.extras?.length)
  )
    throw Error("Pesanan tidak tersedia.");
  const quote = computeQuote(input);
  if (input.couponCode && !quote.couponApplied)
    throw Error(quote.couponMessage || "Periksa kupon.");
  if (!quote.total) throw Error("Pilih tambahan QR terlebih dahulu.");
  // A new checkout replaces any earlier unpaid order for this invitation.
  for (const o of db.orders)
    if (o.invitationId === inv.id && o.status === "pending")
      o.status = "cancelled";

  const order: Order = {
    id: nextId("ord"),
    number: orderNumber(),
    kind: "new",
    fromPackageCode: null,
    userId: input.userId,
    userName: input.userName,
    invitationId: input.invitationId,
    invitationTitle: input.invitationTitle,
    terms: structuredClone(pkg),
    templateId: inv.templateId,
    addonOnly: inv.paid,
    extras: [...new Set(input.extras)],
    extraCost,
    packageCode: pkg.code,
    packageName: inv.paid ? "Tambahan" : pkg.name,
    amount: quote.amount,
    referralDiscount: quote.referralDiscount,
    couponDiscount: quote.couponDiscount,
    total: quote.total,
    referralCode: quote.referralApplied
      ? input.referralCode!.trim().toUpperCase()
      : null,
    couponCode: quote.couponApplied
      ? input.couponCode!.trim().toUpperCase()
      : null,
    status: "pending",
    createdAt: new Date().toISOString(),
    expiresAt: new Date(
      Date.now() + PAYMENT_WINDOW_MINUTES * 60 * 1000,
    ).toISOString(),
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
      if (
        o.status === "pending" &&
        o.expiresAt &&
        new Date(o.expiresAt) < new Date()
      ) {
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
      if (
        o.status !== "pending" ||
        (!!o.expiresAt && Date.parse(o.expiresAt) <= Date.now())
      )
        throw new MockApiError(
          409,
          "Pesanan tidak sedang menunggu pembayaran.",
        );
      const now = new Date().toISOString();
      const item = db.invitations.find((i) => i.id === o.invitationId);
      if (
        !item ||
        (o.addonOnly && !canAdd(item)) ||
        (o.kind === "upgrade" && item.packageCode !== o.fromPackageCode) ||
        (o.kind === "new" && !o.addonOnly && item.paid) ||
        item.ownerId !== o.userId ||
        draftExpired(item) ||
        (o.terms && o.terms.code !== o.packageCode) ||
        (o.kind === "new" &&
          o.packageCode !== (item.packageCode ?? "essential")) ||
        (o.templateId && o.templateId !== item.templateId)
      )
        throw Error("Pesanan berubah, silakan checkout ulang.");
      if (o.kind === "upgrade") {
        if (
          !item.paid ||
          !item.packageCode ||
          tierRank(o.packageCode) <= tierRank(item.packageCode)
        )
          throw Error("Upgrade tidak valid.");
      } else requireDesign(item, o.packageCode);
      if (o.couponCode) {
        const reason = couponLimit(o.couponCode, o.userId);
        if (reason) throw Error(reason + " Silakan buat pesanan baru.");
      }
      if (o.kind === "new" && !o.addonOnly) record("paid");
      o.status = "paid";
      p.status = "paid";
      p.paidAt = now;
      const inv = db.invitations.find((i) => i.id === o.invitationId);
      if (inv && o.addonOnly) {
        inv.qrBonus = (inv.qrBonus ?? 0) + 100;
      } else if (inv && o.kind === "upgrade") {
        const to = o.terms ?? packageByCode(o.packageCode);
        inv.terms = to;
        inv.basePaid = to.price;
        inv.packageCode = o.packageCode;

        inv.publicationHistory.push({
          at: now,
          action: `Naik paket ke ${to.name}`,
        });
        inv.updatedAt = now;
      } else if (inv) {
        inv.paid = true;
        inv.extras = o.extras;
        inv.terms = o.terms;
        inv.basePaid = o.total - (o.extraCost ?? 0);
        inv.expiresAt = null;
        inv.packageCode = o.packageCode;
        pinDesign(inv);
        inv.firstPaidAt = inv.firstPaidAt ?? now;
        if (inv.status === "draft") inv.status = "ready";
        inv.updatedAt = now;
      }
      if (o.referralCode) {
        const referrer = db.users.find(
          (u) => u.referralCode === o.referralCode && u.id !== o.userId,
        );
        if (referrer) {
          const rate = o.terms?.commission ?? 5;
          db.referrals.push({
            id: nextId("ref"),
            referrerId: referrer.id,
            referrerName: referrer.name,
            referredUserId: o.userId,
            referredUserName: o.userName,
            orderId: o.id,
            amount: o.total,
            commissionRate: rate,
            commissionAmount: Math.round(
              ((o.total - (o.extraCost ?? 0)) * rate) / 100,
            ),
            status: "pending",
            campaign: null,
            createdAt: now,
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

    simulateFailed(
      orderId: string,
    ): Promise<{ order: Order; payment: Payment }> {
      const o = db.orders.find((x) => x.id === orderId);
      const p = db.payments.find((x) => x.orderId === orderId);
      if (!o || !p) throw new MockApiError(404, "Pesanan tidak ditemukan.");
      if (o.status !== "pending") throw Error("Status sudah final.");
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
      if (
        db.orders.some(
          (x) =>
            x !== o &&
            x.invitationId === o.invitationId &&
            x.status === "pending",
        )
      )
        throw Error("Selesaikan pesanan aktif terlebih dahulu.");
      if (p) {
        p.status = "pending";
        p.paidAt = null;
        p.expiresAt = new Date(
          Date.now() + PAYMENT_WINDOW_MINUTES * 60 * 1000,
        ).toISOString();
      }
      o.status = "pending";
      o.expiresAt = p?.expiresAt ?? null;
      persist();
      return ok(p!);
    },
    listMine(userId: string): Promise<Order[]> {
      return ok(
        db.orders
          .filter((o) => o.userId === userId)
          .sort((a, b) => b.createdAt.localeCompare(a.createdAt)),
      );
    },
  };
}
