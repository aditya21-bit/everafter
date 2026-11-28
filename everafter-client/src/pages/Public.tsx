import { FormEvent, useCallback, useEffect, useMemo, useState } from "react";
import { Link, useParams } from "react-router-dom";
import { ArrowLeft, Eye, EyeOff, Flower2, Loader2, LockKeyhole, RefreshCw } from "lucide-react";
import { api, ApiError } from "../api";
import type { GuestbookViewState } from "../components/CardView";
import CardView from "../components/CardView";
import type { GuestbookEntry, PublicCard, ReactionKind, ReactionState } from "../types";

type State = "loading" | "locked" | "gone" | "error" | "ok";

export default function Public() {
  const { slug = "" } = useParams();
  const [state, setState] = useState<State>("loading");
  const [card, setCard] = useState<PublicCard | null>(null);
  const [pw, setPw] = useState("");
  const [showPw, setShowPw] = useState(false);
  const [err, setErr] = useState("");
  const [unlocking, setUnlocking] = useState(false);
  const [gbItems, setGbItems] = useState<GuestbookEntry[]>([]);
  const [gbTotal, setGbTotal] = useState(0);
  const [gbPage, setGbPage] = useState(1);
  const [gbPages, setGbPages] = useState(0);
  const [gbLoading, setGbLoading] = useState(false);
  const [gbError, setGbError] = useState("");
  const [reacting, setReacting] = useState(false);

  const load = useCallback(async () => {
    setState("loading"); setErr("");
    try {
      const d = await api.get<PublicCard>(`/public/${slug}`);
      setCard(d);
      setState("ok");
    } catch (e) {
      if (e instanceof ApiError && e.status === 401) setState("locked");
      else if (e instanceof ApiError && e.status === 404) setState("gone");
      else { setState("error"); setErr(e instanceof Error ? e.message : ""); }
    }
  }, [slug]);

  useEffect(() => { load(); }, [load]);

  const loadGuestbook = useCallback(async (page = 1) => {
    if (!slug) return;
    setGbLoading(true); setGbError("");
    try {
      const d = await api.get<{ enabled: boolean; items: GuestbookEntry[]; total: number; page: number; pages: number }>(`/public/${slug}/guestbook?page=${page}`);
      setGbItems(d.items); setGbTotal(d.total); setGbPage(d.page); setGbPages(d.pages);
    } catch (e) {
      setGbError(e instanceof Error ? e.message : "The guestbook could not be loaded.");
    } finally { setGbLoading(false); }
  }, [slug]);

  useEffect(() => {
    if (state === "ok" && card?.guestbook) loadGuestbook(1);
  }, [state, card?.guestbook, loadGuestbook]);

  useEffect(() => {
    if (!card) return;
    document.title = card.title || `A card for ${card.recipientName} · EverAfter`;
    const meta = document.querySelector('meta[name="description"]');
    if (meta) meta.setAttribute("content", card.dedication || `A celebration card for ${card.recipientName}, made by ${card.creatorName}.`);
  }, [card]);

  const unlock = async (e: FormEvent) => {
    e.preventDefault();
    if (unlocking) return;
    setUnlocking(true); setErr("");
    try {
      await api.post(`/public/${slug}/unlock`, { password: pw });
      setPw("");
      await load();
    } catch (x: any) { setErr(x.message); }
    finally { setUnlocking(false); }
  };

  const react = async (kind: ReactionKind) => {
    if (!card || reacting) return;
    setReacting(true);
    try {
      const next = await api.post<ReactionState>(`/public/${slug}/reactions`, { kind });
      setCard((c) => c ? { ...c, reactions: next } : c);
    } catch (e: any) {
      // A friendly inline fallback without interrupting the card.
      const el = document.getElementById("ea-reaction-error");
      if (el) { el.textContent = e.message; el.hidden = false; window.setTimeout(() => { el.hidden = true; }, 3500); }
    } finally { setReacting(false); }
  };

  const guestbook: GuestbookViewState | null = useMemo(() => card?.guestbook ? {
    enabled: true, items: gbItems, total: gbTotal, page: gbPage, pages: gbPages,
    loading: gbLoading, error: gbError,
    onPost: async (entry) => { await api.post(`/public/${slug}/guestbook`, entry); await loadGuestbook(1); },
    onPage: (p) => loadGuestbook(p),
  } : null, [card?.guestbook, gbItems, gbTotal, gbPage, gbPages, gbLoading, gbError, slug, loadGuestbook]);

  if (state === "loading") {
    return (
      <div className="grid min-h-[100svh] place-items-center bg-[#FFF7F4]" role="status" aria-label="Opening your card">
        <div className="text-center">
          <span className="relative mx-auto grid h-16 w-16 place-items-center rounded-full bg-[#F5C6D0]/50"><Flower2 className="animate-pulse text-[#722F37]" /></span>
          <p className="mt-4 font-display text-2xl text-[#722F37]">Opening your card…</p>
          <p className="mt-1 text-sm opacity-50">A little patience for something lovely.</p>
        </div>
      </div>
    );
  }

  if (state === "gone") {
    return (
      <main className="grid min-h-[100svh] place-items-center bg-[#FFF7F4] px-5 text-center">
        <div className="max-w-md">
          <div className="mx-auto grid h-16 w-16 place-items-center rounded-full bg-[#EADCCF]/60 text-3xl">🕯️</div>
          <h1 className="mt-5 text-5xl text-[#722F37]">This card has floated away</h1>
          <p className="mt-3 text-base leading-7 opacity-65">The link may have expired, or the card was made private. Ask the person who sent it for a fresh link.</p>
          <Link to="/" className="btn mt-7"><ArrowLeft size={17} /> Visit EverAfter</Link>
        </div>
      </main>
    );
  }

  if (state === "error") {
    return (
      <main className="grid min-h-[100svh] place-items-center bg-[#FFF7F4] px-5 text-center">
        <div className="max-w-md">
          <div className="mx-auto grid h-16 w-16 place-items-center rounded-full bg-[#EADCCF]/60"><RefreshCw className="text-[#722F37]" /></div>
          <h1 className="mt-5 text-4xl text-[#722F37]">We couldn't load this card</h1>
          <p className="mt-2 text-sm opacity-60">{err || "The connection had a small hiccup."}</p>
          <button className="btn mt-6" onClick={() => load()}><RefreshCw size={17} /> Try again</button>
        </div>
      </main>
    );
  }

  if (state === "locked") {
    return (
      <main className="relative grid min-h-[100svh] place-items-center overflow-hidden bg-[#151b30] px-5 text-[#eef1ff]">
        <div className="pointer-events-none absolute inset-0 opacity-40" style={{ background: "radial-gradient(circle at 20% 20%, #9aa9d6, transparent 45%), radial-gradient(circle at 80% 75%, #d97b93, transparent 42%)" }} />
        <form onSubmit={unlock} className="relative w-full max-w-sm rounded-[28px] border border-white/15 bg-white/[.055] p-7 text-center shadow-2xl backdrop-blur-xl">
          <div className="mx-auto grid h-16 w-16 place-items-center rounded-full border border-white/20 bg-white/10"><LockKeyhole /></div>
          <p className="eyebrow mt-5 text-[#d8b5bd]">A surprise, sealed with love</p>
          <h1 className="mt-2 text-4xl leading-tight">A card is waiting for you</h1>
          <p className="mt-2 text-sm leading-6 text-white/60">Enter the password the sender shared with you.</p>
          <label className="lbl mt-6 text-left text-white/75" htmlFor="card-pw">Password</label>
          <div className="relative">
            <input id="card-pw" type={showPw ? "text" : "password"} className="field pr-12" value={pw} onChange={(e) => setPw(e.target.value)} autoComplete="current-password" autoFocus required />
            <button type="button" onClick={() => setShowPw((s) => !s)} className="absolute right-1.5 top-1.5 grid h-9 w-9 place-items-center rounded-lg text-[#292526]/60 hover:bg-black/5" aria-label={showPw ? "Hide password" : "Show password"}>{showPw ? <EyeOff size={17} /> : <Eye size={17} />}</button>
          </div>
          {err && <p className="mt-2 text-sm font-medium text-[#f0a8b6]" role="alert">{err}</p>}
          <button className="btn mt-5 w-full !bg-[#d8b5bd] !text-[#151b30]" disabled={unlocking || !pw}>{unlocking ? <Loader2 size={17} className="animate-spin" /> : <LockKeyhole size={17} />}{unlocking ? "Opening…" : "Open the card"}</button>
          <p className="mt-4 text-xs text-white/35">Made with EverAfter</p>
        </form>
      </main>
    );
  }

  return (
    <>
      <CardView card={card!} onReact={react} guestbook={guestbook} />
      <p id="ea-reaction-error" hidden role="status" className="fixed bottom-20 left-1/2 z-50 -translate-x-1/2 rounded-full bg-[#292526] px-4 py-2 text-sm text-white shadow-xl" />
    </>
  );
}
