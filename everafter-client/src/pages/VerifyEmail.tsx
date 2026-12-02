import { FormEvent, useEffect, useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import { ArrowLeft, CheckCircle2, Loader2, MailCheck, RefreshCw } from "lucide-react";
import { useAuth } from "../auth";
import { toast } from "../components/Toaster";

export default function VerifyEmail() {
  const { user, loading, verifyEmail, resendVerification } = useAuth();
  const nav = useNavigate();
  const [code, setCode] = useState("");
  const [busy, setBusy] = useState(false);
  const [resending, setResending] = useState(false);
  const [err, setErr] = useState("");

  useEffect(() => {
    if (!loading && !user) nav("/login", { replace: true });
    if (!loading && user?.emailVerified) nav("/dashboard", { replace: true });
  }, [user, loading, nav]);

  const submit = async (e: FormEvent) => {
    e.preventDefault();
    if (busy || code.trim().length !== 6) return;
    setBusy(true);
    setErr("");
    try {
      await verifyEmail(code.trim());
      toast("Email verified! Welcome to EverAfter.");
      nav("/dashboard", { replace: true });
    } catch (x: any) {
      setErr(x?.message ?? "Could not verify that code.");
    } finally {
      setBusy(false);
    }
  };

  const resend = async () => {
    if (resending) return;
    setResending(true);
    setErr("");
    try {
      await resendVerification();
      toast("Fresh 6-digit code sent to your inbox.");
    } catch (x: any) {
      setErr(x?.message ?? "Could not resend the email.");
    } finally {
      setResending(false);
    }
  };

  if (loading || !user) return null;

  return (
    <main className="grid min-h-[100svh] place-items-center bg-[#FFF9F5] px-5 py-12">
      <div className="surface w-full max-w-md p-7 sm:p-9">
        <div className="mx-auto grid h-14 w-14 place-items-center rounded-full bg-[#F5C6D0]/45 text-[#722F37]">
          <MailCheck size={26} />
        </div>
        <p className="eyebrow mt-5 text-center text-[#b96a4b]">One quick check</p>
        <h1 className="mt-2 text-center text-4xl text-[#722F37]">Verify your email</h1>
        <p className="mt-2 text-center text-sm leading-6 opacity-65">
          We sent a 6-digit code to <span className="font-semibold text-[#292526]">{user.email}</span>.
        </p>

        <form onSubmit={submit} className="mt-6">
          <label className="lbl mt-0" htmlFor="verify-code">6-digit code</label>
          <input
            id="verify-code"
            inputMode="numeric"
            autoComplete="one-time-code"
            maxLength={6}
            className="field text-center font-mono text-2xl tracking-[0.35em]"
            placeholder="000000"
            value={code}
            onChange={(e) => setCode(e.target.value.replace(/\D/g, "").slice(0, 6))}
            required
          />
          {err && <p className="err mt-3 rounded-lg bg-red-50 px-3 py-2" role="alert">{err}</p>}
          <button className="btn mt-5 w-full" disabled={busy || code.length !== 6}>
            {busy ? <Loader2 size={17} className="animate-spin" /> : <CheckCircle2 size={17} />}
            {busy ? "Verifying…" : "Verify & continue"}
          </button>
        </form>

        <div className="mt-5 flex flex-wrap items-center justify-between gap-2 text-sm">
          <button type="button" onClick={resend} disabled={resending} className="inline-flex items-center gap-1.5 font-semibold text-[#722F37] hover:underline disabled:opacity-50">
            <RefreshCw size={14} className={resending ? "animate-spin" : ""} /> {resending ? "Sending…" : "Resend code"}
          </button>
          <Link to="/dashboard" className="inline-flex items-center gap-1 opacity-60 hover:opacity-100">
            Skip for now <ArrowLeft size={14} className="rotate-180" />
          </Link>
        </div>
      </div>
    </main>
  );
}
