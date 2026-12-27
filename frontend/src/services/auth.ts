// Mock authentication service — clearly isolated demo auth, NOT production security.
// Future: Better Auth + Google OAuth. The shape of these calls is the integration contract.
import type { Session, User } from "@/types";
import { DEMO } from "@/config/site";
import { db, persist, nextId } from "./mock/store";
import { MockApiError, ok } from "./api/base";

const SESSION_KEY = "ryneinvite_demo_session";

function readSession(): Session | null {
  try {
    const raw = localStorage.getItem(SESSION_KEY);
    return raw ? (JSON.parse(raw) as Session) : null;
  } catch {
    return null;
  }
}

export const authService = {
  me(): Session | null {
    return readSession();
  },

  requestOtp(email: string): Promise<{ sent: boolean; demoHint: string }> {
    if (!email.includes("@")) throw new MockApiError(422, "Format email tidak valid.");
    return ok({ sent: true, demoHint: DEMO.otpCode });
  },

  verifyOtp(email: string, code: string): Promise<Session> {
    if (code !== DEMO.otpCode) {
      throw new MockApiError(401, "Kode OTP salah. Gunakan kode demo 123456.");
    }
    let user = db.users.find((u) => u.email.toLowerCase() === email.toLowerCase());
    if (!user) {
      user = {
        id: nextId("usr"),
        email,
        name: email.split("@")[0].replace(/[._-]/g, " ").replace(/\b\w/g, (c) => c.toUpperCase()),
        role: "customer",
        phone: "",
        status: "active",
        createdAt: new Date().toISOString(),
        commissionRate: 10,
        referralCode: `RYNE-${Math.random().toString(36).slice(2, 7).toUpperCase()}`,
        referredByCode: null,
        adminNotes: "",
      };
      db.users.push(user);
      persist();
    }
    if (user.status === "suspended") throw new MockApiError(403, "Akun ini ditangguhkan. Hubungi dukungan.");
    return ok(this.toSession(user));
  },

  loginGoogle(): Promise<Session> {
    const user = db.users.find((u) => u.email === DEMO.customerEmail)!;
    return ok(this.toSession(user));
  },

  loginAdminDemo(): Promise<Session> {
    const user = db.users.find((u) => u.email === DEMO.adminEmail)!;
    return ok(this.toSession(user));
  },

  setSession(session: Session): void {
    localStorage.setItem(SESSION_KEY, JSON.stringify(session));
  },

  logout(): void {
    localStorage.removeItem(SESSION_KEY);
  },

  toSession(user: User): Session {
    return { userId: user.id, email: user.email, name: user.name, role: user.role };
  },
};
