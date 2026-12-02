import { useCallback, useEffect, useRef, useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import {
  Check, Copy, Eye, ImageIcon, Loader2, Pencil, Plus, Search, Sparkles, Trash2, X,
} from "lucide-react";
import { api } from "../api";
import { useAuth } from "../auth";
import { toast } from "../components/Toaster";
import { OCCASION_EMOJI, OCCASION_LABELS } from "../theme";
import type { Status, Summary } from "../types";

type Filter = "all" | Status;
const FILTERS: { id: Filter; label: string }[] = [
  { id: "all", label: "All cards" }, { id: "published", label: "Live" },
  { id: "draft", label: "Drafts" }, { id: "unpublished", label: "Unpublished" },
];

const pretty = (d: string) => new Date(d).toLocaleDateString(undefined, { day: "numeric", month: "short", year: "numeric" });

export default function Dashboard() {
  const { user, logout } = useAuth();
  const nav = useNavigate();
  const [items, setItems] = useState<Summary[] | null>(null);
  const [page, setPage] = useState(1);
  const [pages, setPages] = useState(1);
  const [total, setTotal] = useState(0);
  const [filter, setFilter] = useState<Filter>("all");
  const [query, setQuery] = useState("");
  const [debounced, setDebounced] = useState("");
  const [err, setErr] = useState("");
  const [copied, setCopied] = useState("");
  const [busyId, setBusyId] = useState("");
  const searchRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    const t = window.setTimeout(() => { setDebounced(query.trim()); setPage(1); }, 280);
    return () => window.clearTimeout(t);
  }, [query]);

  const load = useCallback(() => {
    setErr("");
    const params = new URLSearchParams({ page: String(page) });
    if (filter !== "all") params.set("status", filter);
    if (debounced) params.set("q", debounced);
    return api.get<{ items: Summary[]; total: number; pages: number }>(`/cards?${params}`)
      .then((d) => {
        const last = Math.max(1, d.pages);
        setItems(d.items); setTotal(d.total); setPages(last);
        if (page > last) setPage(last);   // deleting the last card on a page should not strand the list
      })
      .catch((e) => { setErr(e.message); setItems([]); });
  }, [page, filter, debounced]);
  useEffect(() => { load(); }, [load]);

  const act = async (id: string, fn: () => Promise<unknown>, message: string) => {
    setBusyId(id);
    try { await fn(); toast(message); await load(); }
    catch (e: any) { toast(e.message); }
    finally { setBusyId(""); }
  };

  const copyLink = async (c: Summary) => {
    const url = `${location.origin}/card/${c.slug}`;
    try { await navigator.clipboard.writeText(url); setCopied(c._id); toast("Link copied"); setTimeout(() => setCopied(""), 1600); }
    catch { toast(url); }
  };

  return (
    <div className="min-h-screen bg-[#FFF9F5]">
      <header className="border-b border-[#EADCCF]/80 bg-[#FFF9F5]/90 backdrop-blur">
        <div className="mx-auto flex max-w-6xl flex-wrap items-center gap-3 px-5 py-4">
          <Link to="/" className="mr-auto flex items-center gap-2" aria-label="EverAfter home">
            <span className="grid h-9 w-9 place-items-center rounded-full bg-[#722F37] font-display text-xl text-white">E</span>
            <span className="font-display text-2xl tracking-tight text-[#722F37]">EverAfter</span>
          </Link>
          <span className="hidden text-sm opacity-60 sm:inline">Signed in as {user?.name}</span>
          <button className="btn btn-alt btn-sm" onClick={async () => { await logout(); nav("/"); }}>Sign out</button>
          <Link to="/cards/new" className="btn btn-sm"><Plus size={16} /> New card</Link>
        </div>
      </header>

      <main className="mx-auto max-w-6xl px-5 py-9">
        {user && user.emailVerified === false && (
          <div className="mb-6 flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-amber-200 bg-amber-50 px-4 py-3 text-sm text-amber-950">
            <span>Please verify your email address (<span className="font-semibold">{user.email}</span>) to secure your account.</span>
            <Link to="/verify-email" className="btn btn-alt btn-sm !bg-white">Verify email</Link>
          </div>
        )}
        <div className="flex flex-wrap items-end justify-between gap-4">
          <div>
            <p className="eyebrow text-[#b96a4b]">Your collection</p>
            <h1 className="mt-2 text-5xl leading-none text-[#722F37] sm:text-6xl">Your cards</h1>
            <p className="mt-3 max-w-lg text-sm leading-6 opacity-65">Every celebration, letter and slightly embarrassing photo, kept in one gentle place.</p>
          </div>
          <div className="flex items-end gap-2">
            <div className="text-right"><p className="font-display text-4xl text-[#722F37]">{total}</p><p className="text-[10px] uppercase tracking-[0.2em] opacity-45">{filter !== "all" || debounced ? "matching cards" : "cards made"}</p></div>
          </div>
        </div>

        <div className="mt-8 flex flex-col gap-2.5 sm:flex-row sm:flex-wrap sm:items-center">
          <div className="scroll-x flex w-full gap-1 overflow-x-auto rounded-full border border-[#EADCCF] bg-white p-1 sm:w-auto sm:flex-1">
            {FILTERS.map((f) => <button key={f.id} onClick={() => { setFilter(f.id); setPage(1); }} aria-pressed={filter === f.id}
              className={`min-h-9 flex-none rounded-full px-4 text-sm transition ${filter === f.id ? "bg-[#722F37] font-semibold text-white" : "opacity-65 hover:bg-[#FBF7F2] hover:opacity-100"}`}>{f.label}</button>)}
          </div>
          <div className="relative w-full sm:w-auto sm:min-w-[220px] sm:max-w-xs">
            <Search size={16} className="pointer-events-none absolute left-3.5 top-1/2 -translate-y-1/2 opacity-45" />
            <input ref={searchRef} value={query} onChange={(e) => setQuery(e.target.value)} className="field !min-h-11 pl-10 pr-9" placeholder="Search a name or title…" aria-label="Search cards" />
            {query && <button className="absolute right-2 top-1/2 grid h-7 w-7 -translate-y-1/2 place-items-center rounded-full hover:bg-black/5" onClick={() => { setQuery(""); searchRef.current?.focus(); }} aria-label="Clear search"><X size={14} /></button>}
          </div>
        </div>

        {err && <div className="mt-6 flex items-center justify-between gap-3 rounded-xl border border-red-200 bg-red-50 p-4 text-sm text-red-800" role="alert"><span>{err}</span><button className="btn btn-alt btn-sm" onClick={load}>Try again</button></div>}

        {items === null && !err && (
          <div className="mt-6 grid gap-5 sm:grid-cols-2 lg:grid-cols-3" aria-busy="true" aria-label="Loading cards">
            {[0, 1, 2].map((i) => <div key={i} className="overflow-hidden rounded-2xl border border-[#EADCCF] bg-white"><div className="h-44 animate-pulse bg-[#EADCCF]" /><div className="space-y-2 p-4"><div className="h-5 w-2/3 animate-pulse rounded bg-[#EADCCF]/70" /><div className="h-3 w-1/2 animate-pulse rounded bg-[#EADCCF]/50" /></div></div>)}
          </div>
        )}

        {items?.length === 0 && !err && (
          <div className="mt-10 rounded-3xl border border-dashed border-[#D98C9A]/60 bg-white/60 px-6 py-16 text-center">
            <div className="mx-auto grid h-14 w-14 place-items-center rounded-full bg-[#F5C6D0]/50"><Sparkles className="text-[#722F37]" /></div>
            <h2 className="mt-4 text-3xl">{debounced || filter !== "all" ? "No cards match that" : "No cards yet"}</h2>
            <p className="mx-auto mt-2 max-w-sm text-sm leading-6 opacity-60">{debounced || filter !== "all" ? "Try a different search, or start something new." : "Your first card takes about ten minutes — a photo, a letter, and a date worth keeping."}</p>
            {(debounced || filter !== "all") ? <button className="btn btn-alt mt-5" onClick={() => { setQuery(""); setFilter("all"); }}>Clear filters</button> : <Link to="/cards/new" className="btn mt-5"><Plus size={17} /> Create your first card</Link>}
          </div>
        )}

        {!!items?.length && (
          <div className="mt-6 grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
            {items.map((c) => (
              <article key={c._id} className="group flex flex-col overflow-hidden rounded-2xl border border-[#EADCCF] bg-white shadow-[0_18px_50px_-40px_rgba(67,38,45,.4)] transition duration-300 hover:-translate-y-1 hover:shadow-[0_30px_70px_-40px_rgba(67,38,45,.5)]">
                <Link to={`/cards/${c._id}/edit`} className="relative block h-44 overflow-hidden bg-gradient-to-br from-[#F5C6D0] to-[#D98C9A]" aria-label={`Edit ${c.title || `card for ${c.recipientName}`}`}>
                  {c.thumbnail ? <img src={c.thumbnail} alt="" loading="lazy" className="h-full w-full object-cover transition duration-700 group-hover:scale-[1.03]" /> : <div className="grid h-full place-items-center"><ImageIcon className="text-white/70" size={34} /></div>}
                  <span className={`absolute left-3 top-3 inline-flex items-center gap-1 rounded-full px-2.5 py-1 text-[10px] font-bold uppercase tracking-wider ${c.status === "published" ? "bg-green-600 text-white" : c.status === "draft" ? "bg-white/90 text-[#722F37]" : "bg-black/55 text-white"}`}>{c.status}</span>
                  <span className="absolute bottom-3 left-3 rounded-full bg-black/45 px-2.5 py-1 text-[11px] text-white backdrop-blur">{OCCASION_EMOJI[c.occasion] ?? "✨"} {OCCASION_LABELS[c.occasion] ?? c.occasion}</span>
                </Link>
                <div className="flex flex-1 flex-col p-4">
                  <h2 className="font-display text-2xl leading-tight"><Link to={`/cards/${c._id}/edit`} className="hover:text-[#722F37]">{c.title || `For ${c.recipientName}`}</Link></h2>
                  <p className="mt-1 text-xs uppercase tracking-wide opacity-45">For {c.recipientName} · {pretty(c.updatedAt ?? c.createdAt)}</p>
                  <div className="mt-auto flex flex-wrap gap-1.5 pt-4">
                    <Link aria-label="Edit card" className="btn btn-alt btn-sm flex-1" to={`/cards/${c._id}/edit`}><Pencil size={14} /> Edit</Link>
                    {c.status === "published" ? <>
                      <Link aria-label="View card" className="btn btn-alt btn-sm" to={`/card/${c.slug}`} target="_blank"><Eye size={14} /></Link>
                      <button aria-label="Copy link" className="btn btn-alt btn-sm" onClick={() => copyLink(c)}>{copied === c._id ? <Check size={14} /> : <Copy size={14} />}</button>
                    </> : <Link to={`/cards/${c._id}/edit`} className="btn btn-alt btn-sm" aria-label="Continue editing"><Pencil size={14} /></Link>}
                    <button aria-label="Duplicate card" className="btn btn-alt btn-sm" disabled={busyId === c._id} onClick={() => act(c._id, () => api.post(`/cards/${c._id}/duplicate`), "Card duplicated")}>{busyId === c._id ? <Loader2 size={14} className="animate-spin" /> : <Copy size={14} />}</button>
                    <button aria-label="Delete card" className="btn btn-alt btn-sm hover:!bg-red-50 hover:!text-red-700" onClick={() => confirm(`Delete “${c.title || `For ${c.recipientName}`}” and its photos for good?`) && act(c._id, () => api.del(`/cards/${c._id}`), "Card deleted")}><Trash2 size={14} /></button>
                  </div>
                </div>
              </article>
            ))}
          </div>
        )}

        {pages > 1 && <nav className="mt-8 flex items-center justify-center gap-3" aria-label="Pages"><button className="btn btn-alt btn-sm" disabled={page <= 1} onClick={() => setPage(page - 1)}>Previous</button><span className="text-sm opacity-55">Page {page} of {pages}</span><button className="btn btn-alt btn-sm" disabled={page >= pages} onClick={() => setPage(page + 1)}>Next</button></nav>}
      </main>
    </div>
  );
}
