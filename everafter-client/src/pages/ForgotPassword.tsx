import { FormEvent, useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import { ArrowLeft, KeyRound, Loader2, Mail } from "lucide-react";
import { api } from "../api";
import { useAuth } from "../auth";
import { toast } from "../components/Toaster";

export default function ForgotPassword() {
  const { resetPassword } = useAuth();
  const nav = useNavigate();
  const [step, setStep] = useState<"email" | "reset">("email");
  const [email, setEmail] = useState("");
  const [code, setCode] = useState("");
  const [password, setPassword] = useState("");
  const [busy, setBusy] = useState(false);
  const [err, setErr] = useState("");

  const sendCode = async (e: FormEvent) => {
    e.preventDefault();
    if (busy || !email.trim()) return;
    setBusy(true);
    setErr("");
    try {
      await api.post("/auth/forgot-password", { email: email.trim().toLowerCase() });
      toast("Check your email for the 6-digit reset code.");
      setStep("reset");
    } catch (x: any) {
      setErr(x?.message ?? "Could not send reset code.");
    } finally {
      setBusy(false);
    }
  };

  const applyReset = async (e: FormEvent) => {
    e.preventDefault();
    if (busy) return;
    setBusy(true);
    setErr("");
    try {
      await resetPassword(email.trim().toLowerCase(), code.trim(), password);
      toast("Password updated — you are signed in.");
      nav("/dashboard", { replace: true });
    } catch (x: any) {
      setErr(x?.message ?? "Could not reset password.");
    } finally {
      setBusy(false);
    }
  };

  return (
    <main className="grid min-h-[100svh] place-items-center bg-[#FFF9F5] px-5 py-12">
      <div className="surface w-full max-w-md p-7 sm:p-9">
        <Link to="/login" className="mb-6 inline-flex items-center gap-2 text-sm opacity-60 hover:opacity-100">
          <ArrowLeft size={15} /> Back to sign in
        </Link>
        <p className="eyebrow text-[#b96a4b]">Account recovery</p>
        <h1 className="mt-2 text-4xl text-[#722F37]">{step === "email" ? "Forgot password?" : "Set new password"}</h1>
        <p className="mt-2 text-sm leading-6 opacity-65">
          {step === "email"
            ? "Enter your email and we will send a 6-digit reset code."
            : `Enter the 6-digit code sent to ${email} and choose a new password.`}
        </p>

        {step === "email" ? (
          <form onSubmit={sendCode} className="mt-6">
            <label className="lbl mt-0" htmlFor="forgot-email">Email</label>
            <div className="relative">
              <Mail size={17} className="pointer-events-none absolute left-3.5 top-1/2 -translate-y-1/2 opacity-40" />
              <input id="forgot-email" type="email" className="field pl-10" value={email} onChange={(e) => setEmail(e.target.value)} placeholder="you@example.com" required />
            </div>
            {err && <p className="err mt-3 rounded-lg bg-red-50 px-3 py-2" role="alert">{err}</p>}
            <button className="btn mt-5 w-full" disabled={busy || !email.trim()}>
              {busy ? <Loader2 size={17} className="animate-spin" /> : null}
              {busy ? "Sending…" : "Send reset code"}
            </button>
          </form>
        ) : (
          <form onSubmit={applyReset} className="mt-6">
            <label className="lbl mt-0" htmlFor="reset-code">6-digit code</label>
            <input
              id="reset-code"
              inputMode="numeric"
              maxLength={6}
              className="field text-center font-mono text-2xl tracking-[0.35em]"
              placeholder="000000"
              value={code}
              onChange={(e) => setCode(e.target.value.replace(/\D/g, "").slice(0, 6))}
              required
            />
            <label className="lbl" htmlFor="reset-pw">New password</label>
            <div className="relative">
              <KeyRound size={17} className="pointer-events-none absolute left-3.5 top-1/2 -translate-y-1/2 opacity-40" />
              <input id="reset-pw" type="password" minLength={10} maxLength={128} className="field pl-10" placeholder="At least 10 characters" value={password} onChange={(e) => setPassword(e.target.value)} required />
            </div>
            {err && <p className="err mt-3 rounded-lg bg-red-50 px-3 py-2" role="alert">{err}</p>}
            <button className="btn mt-5 w-full" disabled={busy || code.length !== 6 || password.length < 10}>
              {busy ? <Loader2 size={17} className="animate-spin" /> : null}
              {busy ? "Updating…" : "Reset password"}
            </button>
          </form>
        )}
      </div>
    </main>
  );
}
