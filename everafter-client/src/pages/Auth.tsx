import { useEffect, useRef, useState } from "react";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { z } from "zod";
import { Link, useNavigate } from "react-router-dom";
import { ArrowLeft, Eye, EyeOff, Flower2, Loader2, LockKeyhole, Mail, UserRound } from "lucide-react";
import { useAuth } from "../auth";
import { toast } from "../components/Toaster";

const schema = z.object({
  name: z.string().trim().max(80, "Keep your name under 80 characters.").optional(),
  // Trim/normalise like the server does: autofill often adds a trailing space.
  email: z.string().trim().toLowerCase().email("Enter a valid email.").max(254, "That email is too long."),
  password: z.string().min(10, "Use at least 10 characters.").max(128, "Use 128 characters or fewer."),
});
type F = z.infer<typeof schema>;

export default function Auth({ mode }: { mode: "login" | "register" }) {
  const { user, loading, config, login, register: reg, loginWithGoogle } = useAuth();
  const nav = useNavigate();
  const [err, setErr] = useState("");
  const [showPw, setShowPw] = useState(false);
  const [googleBusy, setGoogleBusy] = useState(false);
  const googleBtnRef = useRef<HTMLDivElement>(null);
  const { register, handleSubmit, setError, formState: { errors, isSubmitting } } = useForm<F>({ resolver: zodResolver(schema) });

  useEffect(() => { if (!loading && user) nav("/dashboard", { replace: true }); }, [user, loading, nav]);

  useEffect(() => {
    const clientId = config.googleClientId;
    if (!clientId || !googleBtnRef.current) return;
    let cancelled = false;
    const renderBtn = () => {
      const g = (window as any).google?.accounts?.id;
      if (cancelled || !g || !googleBtnRef.current) return;
      g.initialize({
        client_id: clientId,
        callback: async (resp: { credential?: string }) => {
          if (!resp?.credential) return;
          setGoogleBusy(true);
          setErr("");
          try {
            await loginWithGoogle(resp.credential);
            toast("Signed in with Google");
            nav("/dashboard", { replace: true });
          } catch (x: any) {
            setErr(x?.message ?? "Google Sign-In failed.");
          } finally {
            setGoogleBusy(false);
          }
        },
      });
      googleBtnRef.current.innerHTML = "";
      g.renderButton(googleBtnRef.current, {
        theme: "outline",
        size: "large",
        shape: "pill",
        text: mode === "register" ? "signup_with" : "continue_with",
        width: Math.min(380, googleBtnRef.current.offsetWidth || 360),
      });
    };
    if ((window as any).google?.accounts?.id) {
      renderBtn();
    } else {
      const existing = document.querySelector('script[src="https://accounts.google.com/gsi/client"]') as HTMLScriptElement | null;
      if (existing) {
        existing.addEventListener("load", renderBtn, { once: true });
      } else {
        const s = document.createElement("script");
        s.src = "https://accounts.google.com/gsi/client";
        s.async = true;
        s.defer = true;
        s.onload = renderBtn;
        document.head.appendChild(s);
      }
    }
    return () => { cancelled = true; };
  }, [config.googleClientId, loginWithGoogle, mode, nav]);

  const submit = async (v: F) => {
    if (mode === "register" && !v.name) return setError("name", { message: "Tell us your name." });
    setErr("");
    try {
      if (mode === "login") {
        await login(v.email, v.password);
        nav("/dashboard");
      } else {
        const u = await reg(v.name!, v.email, v.password);
        nav(u.emailVerified === false ? "/verify-email" : "/dashboard");
      }
    } catch (e: any) {
      // The server returns per-field `issues` for 400s; show them on the inputs
      // instead of the unhelpful "Invalid input." banner.
      const issues: { path?: string; message?: string }[] = Array.isArray(e?.data?.issues) ? e.data.issues : [];
      let mapped = false;
      for (const issue of issues) {
        if (issue?.path === "name" || issue?.path === "email" || issue?.path === "password") {
          setError(issue.path, { message: issue.message || "Please check this field." });
          mapped = true;
        }
      }
      if (!mapped) setErr(e?.message ?? "Something went wrong. Please try again.");
    }
  };

  return (
    <div className="grid min-h-[100svh] bg-[#FFF9F5] lg:grid-cols-[1.05fr_.95fr]">
      <div className="relative hidden overflow-hidden bg-[#43262d] p-12 text-[#fff7f4] lg:flex lg:flex-col lg:justify-between">
        <div className="pointer-events-none absolute inset-0 opacity-45" style={{ background: "radial-gradient(circle at 20% 15%, #d97b93, transparent 42%), radial-gradient(circle at 75% 80%, #c08a3e, transparent 45%)" }} />
        <div className="pointer-events-none absolute inset-0 opacity-25" style={{ backgroundImage: "radial-gradient(rgba(255,255,255,.5) 1px, transparent 1px)", backgroundSize: "30px 30px", maskImage: "radial-gradient(circle at center, transparent 25%, #000 100%)" }} />
        <Link to="/" className="relative flex items-center gap-2.5"><span className="grid h-9 w-9 place-items-center rounded-full bg-white/15 font-display text-xl backdrop-blur">E</span><span className="font-display text-2xl">EverAfter</span></Link>
        <div className="relative max-w-md">
          <Flower2 className="mb-6 text-[#f5c6d0]" />
          <blockquote className="font-display text-4xl leading-[1.12]">“The best gifts are just proof that someone was paying attention.”</blockquote>
          <p className="mt-6 text-sm leading-7 text-white/60">A photo, a letter, a small guestbook of everyone who loves them. One link that opens like an envelope.</p>
        </div>
        <div className="relative flex items-center gap-2 text-xs uppercase tracking-[0.22em] text-white/40"><LockKeyhole size={13} /> Private by design · no ads · no noise</div>
      </div>

      <main className="flex items-center justify-center px-5 py-12 sm:px-10">
        <div className="w-full max-w-md">
          <Link to="/" className="mb-8 inline-flex items-center gap-2 text-sm opacity-60 hover:opacity-100 lg:hidden"><ArrowLeft size={15} /> Back to EverAfter</Link>
          <p className="eyebrow text-[#b96a4b]">{mode === "login" ? "Welcome back" : "A little forever"}</p>
          <h1 className="mt-2 text-5xl leading-none text-[#722F37]">{mode === "login" ? "Sign in" : "Create your account"}</h1>
          <p className="mt-3 text-sm leading-6 opacity-65">{mode === "login" ? "Your cards, your people, all still here." : "Ten minutes from now, you could have something wonderful to send."}</p>

          {config.googleClientId && (
            <div className="mt-7">
              <div ref={googleBtnRef} className={`flex min-h-[44px] justify-center ${googleBusy ? "pointer-events-none opacity-60" : ""}`} />
              <div className="my-5 flex items-center gap-3 text-xs uppercase tracking-[0.2em] opacity-40">
                <span className="h-px flex-1 bg-[#292526]/20" />
                <span>or with email</span>
                <span className="h-px flex-1 bg-[#292526]/20" />
              </div>
            </div>
          )}

          <form onSubmit={handleSubmit(submit)} noValidate className={config.googleClientId ? "" : "mt-8"}>
            {mode === "register" && <>
              <label className="lbl mt-0" htmlFor="name">Your name</label>
              <div className="relative"><UserRound size={17} className="pointer-events-none absolute left-3.5 top-1/2 -translate-y-1/2 opacity-40" /><input id="name" className="field pl-10" autoComplete="name" placeholder="Ada Lovelace" {...register("name")} /></div>
              {errors.name && <p className="err" role="alert">{errors.name.message}</p>}
            </>}
            <label className="lbl" htmlFor="email">Email</label>
            <div className="relative"><Mail size={17} className="pointer-events-none absolute left-3.5 top-1/2 -translate-y-1/2 opacity-40" /><input id="email" type="email" className="field pl-10" autoComplete="email" placeholder="you@example.com" {...register("email")} /></div>
            {errors.email && <p className="err" role="alert">{errors.email.message}</p>}
            <div className="mt-5 mb-1.5 flex items-baseline justify-between">
              <label className="lbl m-0" htmlFor="password">Password</label>
              {mode === "login" && <Link to="/forgot-password" className="text-xs font-semibold text-[#722F37] hover:underline">Forgot password?</Link>}
            </div>
            <div className="relative">
              <LockKeyhole size={17} className="pointer-events-none absolute left-3.5 top-1/2 -translate-y-1/2 opacity-40" />
              <input id="password" type={showPw ? "text" : "password"} className="field pl-10 pr-12" autoComplete={mode === "login" ? "current-password" : "new-password"} placeholder={mode === "register" ? "At least 10 characters" : "Your password"} {...register("password")} />
              <button type="button" className="absolute right-1.5 top-1.5 grid h-9 w-9 place-items-center rounded-lg hover:bg-black/5" onClick={() => setShowPw((s) => !s)} aria-label={showPw ? "Hide password" : "Show password"}>{showPw ? <EyeOff size={17} /> : <Eye size={17} />}</button>
            </div>
            {errors.password && <p className="err" role="alert">{errors.password.message}</p>}
            {mode === "register" && <p className="hint">Use 10+ characters. A short phrase only you would think of is perfect.</p>}
            {err && <p className="err mt-4 rounded-lg bg-red-50 px-3 py-2" role="alert">{err}</p>}
            <button className="btn mt-6 w-full" disabled={isSubmitting}>{isSubmitting ? <Loader2 size={17} className="animate-spin" /> : null}{isSubmitting ? "One moment…" : mode === "login" ? "Sign in" : "Create my account"}</button>
          </form>

          <p className="mt-6 text-center text-sm opacity-65">{mode === "login" ? <>New here? <Link className="font-semibold text-[#722F37] underline decoration-[#722F37]/30 underline-offset-4" to="/register">Create an account</Link></> : <>Already have one? <Link className="font-semibold text-[#722F37] underline decoration-[#722F37]/30 underline-offset-4" to="/login">Sign in</Link></>}</p>
          <p className="mt-8 text-center text-xs leading-5 opacity-40">By continuing you agree to be kind to the people you make cards for.</p>
        </div>
      </main>
    </div>
  );
}
