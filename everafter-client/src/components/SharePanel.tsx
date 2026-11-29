import { useCallback, useEffect, useMemo, useState } from "react";
import QRCode from "qrcode";
import {
  Check, Copy, Download, Eye, EyeOff, ExternalLink, Globe2, Heart,
  Link2, Loader2, LockKeyhole, MessageCircle, Save, Share2, ShieldCheck, Trash2, Users,
} from "lucide-react";
import { api, ApiError } from "../api";
import type { CardData, GuestbookEntry, ReactionKind, ReactionState } from "../types";
import { toast } from "./Toaster";

interface ShareInfo { url: string; previewUrl: string; title: string; text: string; whatsapp: string }
/** A stored expiry is an absolute instant; show it on the viewer's local calendar. */
const localDay = (iso?: string | null) => {
  if (!iso) return "";
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return "";
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")}`;
};

const REACTION_LABELS: { kind: ReactionKind; emoji: string; label: string }[] = [
  { kind: "love", emoji: "💗", label: "Love" }, { kind: "smile", emoji: "😊", label: "Smile" },
  { kind: "tears", emoji: "🥹", label: "Tears" }, { kind: "wow", emoji: "✨", label: "Wow" },
  { kind: "hug", emoji: "🫂", label: "Hug" },
];

export default function SharePanel({ card, dirty = false, onSave, onChange }: {
  card: CardData; dirty?: boolean; onSave?: () => void | Promise<void>; onChange: (c: Partial<CardData>) => void;
}) {
  const live = card.status === "published";
  const [shareInfo, setShareInfo] = useState<ShareInfo | null>(null);
  const [qr, setQr] = useState("");
  const [mode, setMode] = useState<"unlisted" | "password">(card.privacy?.mode ?? "unlisted");
  const [pw, setPw] = useState("");
  const [showPw, setShowPw] = useState(false);
  const [exp, setExp] = useState(localDay(card.privacy?.expiresAt));
  const [guestbook, setGuestbook] = useState(Boolean(card.privacy?.guestbook));
  const [busy, setBusy] = useState<"privacy" | "publish" | null>(null);
  const [saving, setSaving] = useState(false);
  const [copied, setCopied] = useState(false);
  const url = `${location.origin}/card/${card.slug}`;
  const whatsappUrl = `https://wa.me/?text=${encodeURIComponent(`${shareInfo?.text || "I made this for you"} ${url}`)}`;

  const loadShare = useCallback(() => {
    api.get<ShareInfo>(`/cards/${card._id}/share`).then(setShareInfo).catch(() => undefined);
  }, [card._id]);
  useEffect(() => { loadShare(); }, [loadShare, card.status]);

  useEffect(() => {
    if (!live) { setQr(""); return; }
    let alive = true;
    QRCode.toDataURL(url, { width: 640, margin: 2, color: { dark: "#43262d", light: "#fffdf8" } })
      .then((d) => { if (alive) setQr(d); }).catch(() => undefined);
    return () => { alive = false; };
  }, [url, live]);

  const copy = async (text = url) => {
    try { await navigator.clipboard.writeText(text); setCopied(true); toast("Link copied"); setTimeout(() => setCopied(false), 1600); }
    catch { toast("Copy the link from the box above."); }
  };

  const saveFirst = async () => {
    if (!onSave || saving) return;
    setSaving(true);
    try { await onSave(); } finally { setSaving(false); }
  };

  const savePrivacy = (confirmExpiry = false) => {
    if (pw && pw.length < 6) return toast("Use at least 6 characters for the password.");
    setBusy("privacy");
    const body = {
      mode, password: pw || undefined, guestbook,
      expiresAt: exp ? new Date(`${exp}T23:59:59`).toISOString() : null,
      confirmExpiry,
    };
    api.put(`/cards/${card._id}/privacy`, body)
      .then(() => {
        onChange({ privacy: { mode, guestbook, expiresAt: body.expiresAt ?? undefined } });
        setPw(""); toast("Privacy saved");
      })
      .catch((e) => {
        if (e instanceof ApiError && e.data?.needsConfirmation && confirm(`After ${exp}, this link will stop working. Save this expiry date?`)) return savePrivacy(true);
        toast(e.message);
      })
      .finally(() => setBusy(null));
  };

  const publish = async () => {
    setBusy("publish");
    try {
      await api.post(`/cards/${card._id}/${live ? "unpublish" : "publish"}`);
      onChange({ status: live ? "unpublished" : "published" });
      toast(live ? "Unpublished. The link no longer works." : "Published — your card is ready to share.");
      loadShare();
    } catch (e: any) { toast(e.message); }
    finally { setBusy(null); }
  };

  const nativeShare = () => {
    if (!("share" in navigator)) return copy();
    navigator.share({ title: shareInfo?.title ?? card.title ?? "A card for you", text: shareInfo?.text, url }).catch(() => undefined);
  };

  const ready = card.photos.length > 0 && Boolean(card.letter?.body?.trim());

  return (
    <div className="space-y-8">
      <section>
        <div className="flex flex-wrap items-start justify-between gap-3">
          <div><h2 className="text-3xl">Publish & share</h2><p className="mt-1 text-sm opacity-65">A card needs one photo and a letter before it can go live.</p></div>
          <span className={`inline-flex min-h-8 items-center gap-1.5 rounded-full px-3 text-xs font-semibold uppercase tracking-wide ${live ? "bg-green-100 text-green-800" : "bg-[#EADCCF]/60 text-[#722F37]"}`}>
            {live ? <Globe2 size={13} /> : <LockKeyhole size={13} />}{card.status}
          </span>
        </div>

        {dirty && (
          <div className="mt-5 flex flex-wrap items-center justify-between gap-3 rounded-xl border border-amber-200 bg-amber-50 p-4 text-sm text-amber-950" role="status">
            <p><strong>Unsaved edits.</strong> Save your latest words and photos before publishing so the checklist and live card are up to date.</p>
            <button className="btn btn-alt btn-sm !bg-white" onClick={saveFirst} disabled={saving || busy !== null}>
              {saving ? <Loader2 size={15} className="animate-spin" /> : <Save size={15} />}{saving ? "Saving…" : "Save changes"}
            </button>
          </div>
        )}

        <ul className="mt-5 grid gap-2 sm:grid-cols-2">
          <CheckLine done={card.photos.length > 0} label={`At least one photo (${card.photos.length})`} />
          <CheckLine done={Boolean(card.letter?.body?.trim())} label="A letter for them" />
        </ul>

        <div className="mt-5 flex flex-wrap gap-2">
          <button className="btn" disabled={busy !== null || dirty || (!live && !ready)} onClick={publish}>
            {busy === "publish" ? <Loader2 size={17} className="animate-spin" /> : live ? <EyeOff size={17} /> : <Globe2 size={17} />}
            {live ? "Unpublish" : "Publish card"}
          </button>
          {live && <a className="btn btn-alt" href={url} target="_blank" rel="noreferrer"><Eye size={17} /> View live card</a>}
          {live && shareInfo?.previewUrl && <a className="btn btn-alt" href={shareInfo.previewUrl} target="_blank" rel="noreferrer"><ExternalLink size={17} /> Link preview</a>}
        </div>
        {dirty && <p className="hint">Save your edits before publishing or unpublishing.</p>}
        {!dirty && !live && !ready && <p className="hint">Finish the checklist above, then publish.</p>}
      </section>

      {live && (
        <section className="rounded-2xl border border-[#EADCCF] bg-[#FFFDF8] p-5">
          <p className="eyebrow text-[#722F37]">Your link</p>
          <div className="mt-3 flex flex-col gap-2 sm:flex-row">
            <input readOnly value={url} className="field font-medium" aria-label="Shareable card link" onFocus={(e) => e.target.select()} />
            <button className="btn flex-none" onClick={() => copy()}>{copied ? <Check size={17} /> : <Copy size={17} />}{copied ? "Copied" : "Copy"}</button>
          </div>
          <div className="mt-4 flex flex-wrap gap-2">
            <a className="btn btn-alt btn-sm" target="_blank" rel="noreferrer" href={whatsappUrl}><MessageCircle size={16} /> WhatsApp</a>
            <button className="btn btn-alt btn-sm" onClick={nativeShare}><Share2 size={16} /> Share…</button>
            <a className="btn btn-alt btn-sm" href={url} target="_blank" rel="noreferrer"><Link2 size={16} /> Open</a>
          </div>
          {qr && (
            <div className="mt-5 flex flex-wrap items-center gap-4">
              <img src={qr} alt={`QR code for ${url}`} width={132} height={132} className="rounded-xl border border-[#EADCCF] bg-white p-1" />
              <div><p className="text-sm font-semibold">Print it, pin it, tuck it in a card</p><p className="hint max-w-xs">The QR code opens this card on any phone. It works as a keepsake tag or a gift insert.</p>
                <a className="btn btn-alt btn-sm mt-2" href={qr} download={`everafter-${card.slug}.png`}><Download size={15} /> Download QR</a></div>
            </div>
          )}
        </section>
      )}

      <section>
        <h2 className="text-2xl">Privacy</h2>
        <div className="mt-3 flex flex-wrap gap-2" role="group" aria-label="Privacy mode">
          <button aria-pressed={mode === "unlisted"} className={`chip ${mode === "unlisted" ? "is-on" : ""}`} onClick={() => setMode("unlisted")}><Link2 size={15} /> Link only</button>
          <button aria-pressed={mode === "password"} className={`chip ${mode === "password" ? "is-on" : ""}`} onClick={() => setMode("password")}><LockKeyhole size={15} /> Password</button>
        </div>
        <p className="hint max-w-xl">A link-only card can be opened by anyone who has the link. Search engines are always told not to index it.</p>

        {mode === "password" && (
          <div className="mt-4 max-w-md">
            <label className="lbl" htmlFor="card-password">{card.privacy?.mode === "password" ? "New password" : "Password"} <span className="font-normal opacity-60">{card.privacy?.mode === "password" ? "(leave blank to keep it)" : "(6+ characters)"}</span></label>
            <div className="relative">
              <input id="card-password" type={showPw ? "text" : "password"} className="field pr-12" value={pw} onChange={(e) => setPw(e.target.value)} autoComplete="new-password" />
              <button type="button" className="absolute right-1.5 top-1.5 grid h-9 w-9 place-items-center rounded-lg hover:bg-black/5" onClick={() => setShowPw((s) => !s)} aria-label={showPw ? "Hide password" : "Show password"}>{showPw ? <EyeOff size={17} /> : <Eye size={17} />}</button>
            </div>
          </div>
        )}

        <label className="lbl" htmlFor="card-expiry">Link expires on <span className="font-normal opacity-60">(optional)</span></label>
        <div className="max-w-xs"><input id="card-expiry" type="date" className="field" value={exp} onChange={(e) => setExp(e.target.value)} /></div>

        <label className="mt-5 flex max-w-xl cursor-pointer items-start gap-3 rounded-xl border border-[#EADCCF] bg-white p-4">
          <input type="checkbox" className="mt-0.5 h-5 w-5 accent-[#722F37]" checked={guestbook} onChange={(e) => setGuestbook(e.target.checked)} />
          <span><span className="flex items-center gap-1.5 font-semibold"><Users size={15} /> Open the guestbook</span><span className="mt-0.5 block text-sm leading-6 opacity-65">Visitors can leave a note. You can hide or delete any message below.</span></span>
        </label>

        <button className="btn btn-alt mt-5" disabled={busy !== null || (mode === "password" && !pw && card.privacy?.mode !== "password")} onClick={() => savePrivacy()}>
          {busy === "privacy" ? <Loader2 size={16} className="animate-spin" /> : <ShieldCheck size={16} />} Save privacy
        </button>
      </section>

      {guestbook && <GuestbookManager cardId={card._id} />}
      <ReactionSummary cardId={card._id} />
    </div>
  );
}

function CheckLine({ done, label }: { done: boolean; label: string }) {
  return <li className={`flex items-center gap-2 rounded-xl border px-3 py-2.5 text-sm ${done ? "border-green-200 bg-green-50 text-green-900" : "border-[#EADCCF] bg-[#FBF7F2] text-[#292526]/60"}`}>
    <span className={`grid h-5 w-5 place-items-center rounded-full ${done ? "bg-green-600 text-white" : "border border-[#292526]/20"}`}>{done && <Check size={12} />}</span>{label}
  </li>;
}

function GuestbookManager({ cardId }: { cardId: string }) {
  const [items, setItems] = useState<GuestbookEntry[] | null>(null);
  const [page, setPage] = useState(1);
  const [pages, setPages] = useState(1);
  const [total, setTotal] = useState(0);
  const [error, setError] = useState("");
  const load = useCallback(() => {
    api.get<{ items: GuestbookEntry[]; total: number; pages: number }>(`/cards/${cardId}/guestbook?page=${page}`)
      .then((d) => { setItems(d.items); setTotal(d.total); setPages(d.pages); setError(""); })
      .catch((e) => setError(e.message));
  }, [cardId, page]);
  useEffect(() => { load(); }, [load]);

  const toggle = async (entry: GuestbookEntry) => {
    try { await api.patch(`/cards/${cardId}/guestbook/${entry._id}`, { hidden: !entry.hidden }); load(); toast(entry.hidden ? "Message shown" : "Message hidden"); }
    catch (e: any) { toast(e.message); }
  };
  const remove = async (entry: GuestbookEntry) => {
    if (!confirm("Delete this guestbook message for good?")) return;
    try { await api.del(`/cards/${cardId}/guestbook/${entry._id}`); load(); toast("Message deleted"); }
    catch (e: any) { toast(e.message); }
  };

  return (
    <section>
      <div className="flex items-center justify-between gap-3"><h2 className="text-2xl">Guestbook</h2><span className="text-sm opacity-55">{total} {total === 1 ? "note" : "notes"}</span></div>
      <p className="hint">Notes are public on the card unless you hide them. Hiding keeps a copy here.</p>
      {error && <p className="err" role="alert">{error}</p>}
      {items === null && !error && <p className="mt-4 text-sm opacity-55" role="status">Loading notes…</p>}
      {items?.length === 0 && <p className="mt-4 rounded-xl border border-dashed border-[#EADCCF] p-5 text-sm opacity-60">No notes yet. Share the link and they will appear here.</p>}
      <ul className="mt-4 space-y-2">
        {items?.map((entry) => (
          <li key={entry._id} className={`rounded-xl border p-3.5 ${entry.hidden ? "border-dashed border-[#EADCCF] bg-[#FBF7F2]/60 opacity-70" : "border-[#EADCCF] bg-white"}`}>
            <div className="flex items-start justify-between gap-3">
              <div className="min-w-0"><p className="text-sm font-semibold">{entry.emoji} {entry.name} {entry.hidden && <span className="ml-1 rounded bg-[#EADCCF] px-1.5 py-0.5 text-[10px] uppercase tracking-wide">hidden</span>}</p>
                <p className="mt-1 whitespace-pre-wrap text-sm leading-6 opacity-80">{entry.message}</p>
                <time className="mt-1 block text-[11px] uppercase tracking-wide opacity-45" dateTime={entry.createdAt}>{new Date(entry.createdAt).toLocaleString()}</time></div>
              <div className="flex flex-none gap-1">
                <button className="btn btn-alt btn-sm" onClick={() => toggle(entry)} aria-label={entry.hidden ? "Show message" : "Hide message"}>{entry.hidden ? <Eye size={14} /> : <EyeOff size={14} />}</button>
                <button className="btn btn-alt btn-sm" onClick={() => remove(entry)} aria-label="Delete message"><Trash2 size={14} /></button>
              </div>
            </div>
          </li>
        ))}
      </ul>
      {pages > 1 && <div className="mt-3 flex items-center gap-3"><button className="btn btn-alt btn-sm" disabled={page <= 1} onClick={() => setPage(page - 1)}>Previous</button><span className="text-sm opacity-55">{page} / {pages}</span><button className="btn btn-alt btn-sm" disabled={page >= pages} onClick={() => setPage(page + 1)}>Next</button></div>}
    </section>
  );
}

function ReactionSummary({ cardId }: { cardId: string }) {
  const [state, setState] = useState<ReactionState | null>(null);
  const [err, setErr] = useState("");
  useEffect(() => {
    let alive = true;
    api.get<ReactionState>(`/cards/${cardId}/reactions`).then((d) => { if (alive) setState(d); }).catch((e) => { if (alive) setErr(e.message); });
    return () => { alive = false; };
  }, [cardId]);
  const total = useMemo(() => state ? Object.values(state.counts).reduce((a, b) => a + b, 0) : 0, [state]);
  return (
    <section>
      <div className="flex items-center justify-between gap-3"><h2 className="text-2xl">Reactions</h2><span className="inline-flex items-center gap-1 text-sm opacity-55"><Heart size={14} /> {total}</span></div>
      {err && <p className="err" role="alert">{err}</p>}
      {state && <div className="mt-3 flex flex-wrap gap-2">{REACTION_LABELS.map(({ kind, emoji, label }) => (
        <span key={kind} className="inline-flex min-h-10 items-center gap-2 rounded-full border border-[#EADCCF] bg-white px-3.5 text-sm" title={label}>
          <span className="text-lg">{emoji}</span><span className="tabular-nums">{state.counts?.[kind] ?? 0}</span><span className="text-xs opacity-55">{label}</span>
        </span>))}</div>}
    </section>
  );
}
