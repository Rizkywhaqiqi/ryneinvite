import { useEffect, useState } from "react";
import { Link, useNavigate, useSearchParams } from "react-router-dom";
import { useMutation } from "@tanstack/react-query";
import { toast } from "sonner";
import { ShieldAlert } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Logo } from "@/components/shared";
import { authService } from "@/services/auth";
import { useSession, useSessionActions } from "@/hooks/useSession";
import { DEMO, COUPLE_IMAGE } from "@/config/site";
import type { Session } from "@/types";

function GoogleMark() {
  return (
    <svg viewBox="0 0 24 24" className="h-4 w-4" aria-hidden>
      <path fill="#4285F4" d="M23.5 12.3c0-.8-.1-1.6-.2-2.3H12v4.5h6.5a5.6 5.6 0 0 1-2.4 3.6v3h3.9c2.3-2.1 3.5-5.2 3.5-8.8z" />
      <path fill="#34A853" d="M12 24c3.2 0 6-1.1 7.9-2.9l-3.9-3c-1.1.7-2.4 1.2-4 1.2-3.1 0-5.7-2.1-6.6-4.9h-4v3.1A12 12 0 0 0 12 24z" />
      <path fill="#FBBC05" d="M5.4 14.4a7.2 7.2 0 0 1 0-4.7V6.6h-4a12 12 0 0 0 0 10.8z" />
      <path fill="#EA4335" d="M12 4.8c1.7 0 3.3.6 4.5 1.8l3.4-3.4A12 12 0 0 0 1.4 6.6l4 3.1C6.3 6.9 8.9 4.8 12 4.8z" />
    </svg>
  );
}

function AuthShell({ title, lead, children }: { title: string; lead: string; children: React.ReactNode }) {
  return (
    <div className="grid min-h-svh bg-ivory text-charcoal lg:grid-cols-[1fr_1.1fr]">
      <div className="relative hidden overflow-hidden bg-charcoal lg:block">
        <img src={`${COUPLE_IMAGE}&w=1000`} alt="" className="absolute inset-0 h-full w-full object-cover opacity-45" />
        <div className="relative flex h-full flex-col justify-between p-12 text-ivory">
          <Logo inverse />
          <p className="max-w-md font-heading text-4xl leading-tight">Setiap perayaan dimulai dari sebuah undangan.</p>
        </div>
      </div>
      <div className="flex flex-col px-5 py-8 sm:px-10">
        <div className="lg:hidden"><Logo /></div>
        <div className="mx-auto flex w-full max-w-sm flex-1 flex-col justify-center py-10">
          <h1 className="font-heading text-3xl tracking-tight" data-testid="auth-title">{title}</h1>
          <p className="mt-2 text-sm text-charcoal/65">{lead}</p>
          <div className="mt-8">{children}</div>
          <p className="mt-10 border-l-2 border-warning/60 pl-3 text-xs text-charcoal/60" data-testid="auth-demo-note">
            Mode demonstrasi: autentikasi tiruan, bukan keamanan produksi. Kode OTP demo <strong className="font-mono">{DEMO.otpCode}</strong>.
          </p>
        </div>
      </div>
    </div>
  );
}

function useAfterLogin() {
  const nav = useNavigate();
  const [params] = useSearchParams();
  const { begin } = useSessionActions();
  return (s: Session) => {
    begin(s);
    toast.success(`Selamat datang, ${s.name}`);
    const next = params.get("next");
    nav(next && next.startsWith("/") && !next.startsWith("//") ? next : s.role === "admin" ? "/admin" : "/app", { replace: true });
  };
}

export function LoginPage({ mode = "login" }: { mode?: "login" | "register" }) {
  const [email, setEmail] = useState("");
  const [step, setStep] = useState<"email" | "otp">("email");
  const [code, setCode] = useState("");
  const [cooldown, setCooldown] = useState(0);
  const [error, setError] = useState("");
  const [params] = useSearchParams();
  const after = useAfterLogin();
  const nav = useNavigate();
  const expired = params.get("expired") === "1";

  useEffect(() => {
    if (cooldown <= 0) return;
    const t = setTimeout(() => setCooldown((c) => c - 1), 1000);
    return () => clearTimeout(t);
  }, [cooldown]);

  const google = useMutation({ mutationFn: () => authService.loginGoogle(), onSuccess: after });
  const admin = useMutation({ mutationFn: () => authService.loginAdminDemo(), onSuccess: after });
  const request = useMutation({
    mutationFn: () => authService.requestOtp(email),
    onSuccess: () => { setStep("otp"); setCooldown(30); setError(""); toast.info("Kode OTP dikirim (demo: 123456)"); },
    onError: (e: Error) => setError(e.message),
  });
  const verify = useMutation({ mutationFn: () => authService.verifyOtp(email, code), onSuccess: after, onError: (e: Error) => setError(e.message) });

  return (
    <AuthShell
      title={mode === "login" ? "Masuk ke RyneInvite" : "Buat akun RyneInvite"}
      lead={mode === "login" ? "Kelola undangan, tamu, dan komisi referral Anda." : "Gratis mendaftar. Bayar hanya saat undangan siap dipublikasikan."}
    >
      {expired && <p role="alert" className="mb-5 flex gap-2 border border-warning/30 bg-warning/10 p-3 text-sm text-warning" data-testid="auth-session-expired"><ShieldAlert className="h-4 w-4 shrink-0" />Sesi Anda telah berakhir. Silakan masuk kembali.</p>}
      <Button type="button" variant="outline" size="lg" className="h-12 w-full bg-white" onClick={() => google.mutate()} data-testid="auth-google-btn">
        <GoogleMark /> Lanjutkan dengan Google
      </Button>
      <div className="my-6 flex items-center gap-3 text-xs text-charcoal/50"><span className="h-px flex-1 bg-charcoal/15" />atau dengan email<span className="h-px flex-1 bg-charcoal/15" /></div>
      {step === "email" ? (
        <form onSubmit={(e) => { e.preventDefault(); setError(""); if (!/^\S+@\S+\.\S+$/.test(email)) { setError("Masukkan alamat email yang valid."); return; } request.mutate(); }} className="space-y-4">
          <div>
            <Label htmlFor="auth-email">Email</Label>
            <Input id="auth-email" type="email" inputMode="email" autoComplete="email" value={email} onChange={(e) => setEmail(e.target.value)} placeholder="nama@email.com" className="mt-1.5 h-12 bg-white" data-testid="auth-email-input" aria-invalid={!!error} aria-describedby={error ? "auth-error" : undefined} />
          </div>
          {error && <p id="auth-error" role="alert" className="text-sm text-destructive" data-testid="auth-error">{error}</p>}
          <Button type="submit" size="lg" className="h-12 w-full bg-charcoal text-ivory hover:bg-charcoal/90" disabled={request.isPending} data-testid="auth-request-otp-btn">Kirim kode OTP</Button>
        </form>
      ) : (
        <form onSubmit={(e) => { e.preventDefault(); setError(""); verify.mutate(); }} className="space-y-4">
          <p className="text-sm">Kode 6 digit dikirim ke <strong>{email}</strong>. <button type="button" className="text-olive underline" onClick={() => { setStep("email"); setCode(""); }} data-testid="auth-change-email">Ubah</button></p>
          <div>
            <Label htmlFor="auth-otp">Kode OTP</Label>
            <Input id="auth-otp" inputMode="numeric" autoComplete="one-time-code" maxLength={6} value={code} onChange={(e) => setCode(e.target.value.replace(/\D/g, ""))} className="mt-1.5 h-12 bg-white text-center font-mono text-xl tracking-[0.5em]" data-testid="auth-otp-input" />
          </div>
          {error && <p role="alert" className="text-sm text-destructive" data-testid="auth-error">{error}</p>}
          <Button type="submit" size="lg" className="h-12 w-full bg-charcoal text-ivory hover:bg-charcoal/90" disabled={code.length !== 6 || verify.isPending} data-testid="auth-verify-otp-btn">Verifikasi &amp; masuk</Button>
          <button type="button" disabled={cooldown > 0} onClick={() => request.mutate()} className="w-full text-center text-sm text-olive disabled:text-charcoal/40" data-testid="auth-resend-otp">
            {cooldown > 0 ? `Kirim ulang dalam ${cooldown} dtk` : "Kirim ulang kode"}
          </button>
        </form>
      )}
      <p className="mt-8 text-center text-sm text-charcoal/65">
        {mode === "login" ? <>Belum punya akun? <Link to={"/register"+location.search} className="text-olive underline" data-testid="auth-to-register">Daftar</Link></> : <>Sudah punya akun? <Link to={"/login"+location.search} className="text-olive underline" data-testid="auth-to-login">Masuk</Link></>}
      </p>
      <p className="mt-3 text-center text-xs text-charcoal/50">Tidak dapat mengakses email Anda? Hubungi <Link to="/contact" className="underline">dukungan</Link> untuk pemulihan akun.</p>
      <div className="mt-6 grid grid-cols-2 gap-2 border-t border-charcoal/10 pt-6">
        <Button type="button" variant="ghost" size="sm" onClick={() => google.mutate()} data-testid="auth-demo-customer">Demo pelanggan</Button>
        <Button type="button" variant="ghost" size="sm" onClick={() => admin.mutate()} data-testid="auth-demo-admin">Demo superadmin</Button>
      </div>
      <button type="button" className="sr-only" onClick={() => nav("/")}>Kembali ke beranda</button>
    </AuthShell>
  );
}

export function VerifyEmail() {
  return (
    <AuthShell title="Verifikasi email" lead="Masukkan kode OTP yang kami kirim ke email Anda melalui halaman masuk.">
      <Link to="/login" className="text-sm text-olive underline" data-testid="verify-to-login">Lanjut ke halaman masuk</Link>
    </AuthShell>
  );
}

// Mock OAuth callback — the future Better Auth callback exchanges the code server-side.
export function AuthCallback() {
  const after = useAfterLogin();
  const [params] = useSearchParams();
  const err = params.get("error");
  useEffect(() => {
    if (err) return;
    let cancelled = false;
    void authService.loginGoogle().then((s) => { if (!cancelled) after(s); });
    return () => { cancelled = true; };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [err]);
  return (
    <AuthShell title={err ? "Autentikasi gagal" : "Memproses masuk…"} lead={err ? "Login Google dibatalkan atau gagal. Silakan coba lagi." : "Mohon tunggu sebentar."}>
      {err && <Link to="/login" className="text-sm text-olive underline" data-testid="callback-retry">Coba lagi</Link>}
    </AuthShell>
  );
}

export function Logout() {
  const session = useSession();
  const { end } = useSessionActions();
  const nav = useNavigate();
  const doLogout = (all: boolean) => {
    end();
    toast.success(all ? "Keluar dari semua perangkat (demo)" : "Anda telah keluar");
    nav("/", { replace: true });
  };
  return (
    <AuthShell title="Keluar dari akun?" lead={session ? `Anda masuk sebagai ${session.email}.` : "Anda belum masuk."}>
      {session ? (
        <div className="space-y-3">
          <Button size="lg" className="h-12 w-full bg-charcoal text-ivory" onClick={() => doLogout(false)} data-testid="logout-confirm">Keluar</Button>
          <Button size="lg" variant="outline" className="h-12 w-full bg-white" onClick={() => doLogout(true)} data-testid="logout-all-devices">Keluar dari semua perangkat</Button>
          <Button size="lg" variant="ghost" className="w-full" onClick={() => nav(-1)} data-testid="logout-cancel">Batal</Button>
        </div>
      ) : <Link to="/login" className="text-sm text-olive underline">Masuk</Link>}
    </AuthShell>
  );
}
