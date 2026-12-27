// Referral, commission, wallet, and withdrawal services.
// Commission rates are per-user configurable; production values must come from the backend.
import type { ReferralRecord, WalletSummary, Withdrawal } from "@/types";
import { db, persist, nextId } from "./mock/store";
import { processList } from "./mock/engine";
import { MockApiError, ok } from "./api/base";
import type { ListQuery, Paginated } from "@/types";

const MIN_WITHDRAWAL = 50000;
const HOLDING_DAYS = 3;

export const referralService = {
  me(userId: string): Promise<{ code: string; url: string; rate: number }> {
    const user = db.users.find((u) => u.id === userId);
    if (!user) throw new MockApiError(404, "Pengguna tidak ditemukan.");
    const base = `${location.origin}/?ref=${user.referralCode}`;
    return ok({ code: user.referralCode, url: base, rate: user.commissionRate });
  },

  history(userId: string, q: ListQuery = {}): Promise<Paginated<ReferralRecord>> {
    return ok(processList(
      db.referrals.filter((r) => r.referrerId === userId),
      q,
      ["referredUserName"],
    ));
  },

  summary(userId: string): Promise<{
    successful: number; pendingCount: number; pendingCommission: number;
    approvedCommission: number; paidCommission: number; totalEarned: number;
  }> {
    const mine = db.referrals.filter((r) => r.referrerId === userId);
    const sum = (arr: ReferralRecord[]) => arr.reduce((s, r) => s + r.commissionAmount, 0);
    return ok({
      successful: mine.filter((r) => r.status !== "pending").length,
      pendingCount: mine.filter((r) => r.status === "pending").length,
      pendingCommission: sum(mine.filter((r) => r.status === "pending")),
      approvedCommission: sum(mine.filter((r) => r.status === "approved")),
      paidCommission: sum(mine.filter((r) => r.status === "paid")),
      totalEarned: sum(mine),
    });
  },
};

export const walletService = {
  summary(userId: string): Promise<WalletSummary> {
    const mine = db.referrals.filter((r) => r.referrerId === userId);
    const sum = (arr: ReferralRecord[]) => arr.reduce((s, r) => s + r.commissionAmount, 0);
    const wd = db.withdrawals.filter((w) => w.userId === userId);
    const reserved = wd.filter((w) => ["requested", "review", "approved", "processing"].includes(w.status))
      .reduce((s, w) => s + w.amount, 0);
    const paidOut = wd.filter((w) => w.status === "paid").reduce((s, w) => s + w.amount, 0);
    const available = Math.max(0, sum(mine.filter((r) => r.status === "approved")) + sum(mine.filter((r) => r.status === "paid")) - reserved - paidOut);
    return ok({
      pending: sum(mine.filter((r) => r.status === "pending")),
      available, reserved, paid: paidOut,
      minWithdrawal: MIN_WITHDRAWAL, holdingDays: HOLDING_DAYS,
    });
  },
};

export const bankService = {
  list(userId: string) {
    return ok(db.bankAccounts.filter((b) => b.userId === userId));
  },
  save(userId: string, input: { bankName: string; accountNumber: string; accountHolder: string }) {
    const existing = db.bankAccounts.find((b) => b.userId === userId);
    if (existing) {
      Object.assign(existing, input);
    } else {
      db.bankAccounts.push({ id: nextId("bank"), userId, ...input });
    }
    persist();
    return ok({ saved: true });
  },
};

export const withdrawalService = {
  list(userId: string, q: ListQuery = {}): Promise<Paginated<Withdrawal>> {
    return ok(processList(db.withdrawals.filter((w) => w.userId === userId), q, ["status"]));
  },
  create(input: { userId: string; amount: number; bankName: string; accountNumber: string; accountHolder: string }): Promise<Withdrawal> {
    if (input.amount < MIN_WITHDRAWAL) {
      throw new MockApiError(422, `Minimum penarikan Rp ${MIN_WITHDRAWAL.toLocaleString("id-ID")}.`);
    }
    const user = db.users.find((u) => u.id === input.userId);
    if (!user) throw new MockApiError(404, "Pengguna tidak ditemukan.");
    const account = db.bankAccounts.find((b) => b.userId === input.userId);
    if (!account && !input.accountNumber) throw new MockApiError(422, "Atur rekening bank terlebih dahulu.");
    const wd: Withdrawal = {
      id: nextId("wd"), userId: input.userId, userName: user.name,
      amount: input.amount,
      bankName: account?.bankName ?? input.bankName,
      accountNumber: account?.accountNumber ?? input.accountNumber,
      accountHolder: account?.accountHolder ?? input.accountHolder,
      status: "requested", adminNote: "",
      requestedAt: new Date().toISOString(), paidAt: null,
    };
    db.withdrawals.push(wd);
    persist();
    return ok(wd);
  },
  cancel(id: string): Promise<Withdrawal> {
    const w = db.withdrawals.find((x) => x.id === id);
    if (!w) throw new MockApiError(404, "Penarikan tidak ditemukan.");
    if (!["requested", "review"].includes(w.status)) throw new MockApiError(409, "Permintaan sudah diproses admin.");
    w.status = "cancelled";
    persist();
    return ok(w);
  },
};
