import { FormEvent, ReactNode, useEffect, useId, useMemo, useRef, useState } from "react";
import {
  ChevronLeft, ChevronRight, Gift as GiftIcon, Heart, MailOpen,
  Pause, Play, Printer, Send, Sparkles, Volume2, VolumeX, X,
} from "lucide-react";
import { audioTrackIds, startAmbient, stopAmbient } from "../audio";
import {
  countdown, FONT_STACKS, greetingFor, OCCASION_EMOJI, OCCASION_LABELS, prettyDate,
  since, themeFor, withDesignDefaults,
} from "../theme";
import type {
  Design, Gift, Greeting, GuestbookEntry, Memory, Music, OccasionPreset, PhotoEdit,
  ReactionKind, ReactionState, ThemeOption,
} from "../types";

export interface ViewPhoto {
  _id?: string;
  id?: string;
  url: string;
  displayUrl?: string | null;
  caption?: string;
  date?: string;
  location?: string;
  sticker?: string;
  edit?: PhotoEdit;
  width?: number;
  height?: number;
}

export interface CardViewData {
  occasion?: string;
  occasionMeta?: OccasionPreset | null;
  theme?: ThemeOption;
  creatorName: string;
  recipientName: string;
  title?: string;
  dedication?: string;
  startDate?: string;
  celebrationDate?: string;
  letter?: { body: string; signature?: string; font?: string };
  closingMessage?: string;
  greeting?: Greeting;
  gift?: Gift;
  photos: ViewPhoto[];
  memories: Memory[];
  design?: Partial<Design>;
  music?: Music;
  coverPhotoId?: string;
  reactions?: ReactionState;
}

export interface GuestbookViewState {
  enabled: boolean;
  items: GuestbookEntry[];
  total: number;
  page: number;
  pages: number;
  loading?: boolean;
  pending?: boolean;
  error?: string;
  onPost?: (entry: { name: string; message: string; emoji: string }) => Promise<void>;
  onPage?: (page: number) => void;
}

interface Props {
  card: CardViewData;
  startOpen?: boolean;
  preview?: boolean;
  guestbook?: GuestbookViewState | null;
  onReact?: (kind: ReactionKind) => void;
}

const REACTIONS: { kind: ReactionKind; emoji: string; label: string }[] = [
  { kind: "love", emoji: "💗", label: "Love" },
  { kind: "smile", emoji: "😊", label: "Smile" },
  { kind: "tears", emoji: "🥹", label: "Tears" },
  { kind: "wow", emoji: "✨", label: "Wow" },
  { kind: "hug", emoji: "🫂", label: "Hug" },
];

const photoId = (p: ViewPhoto) => p.id ?? p._id ?? "";
const photoSrc = (p: ViewPhoto) => p.displayUrl || p.url;
const stickerOf = (s?: string) => (s && s !== "none" ? s : "");

export default function CardView({ card, startOpen = false, preview = false, guestbook = null, onReact }: Props) {
  const design = useMemo(() => withDesignDefaults(card.design), [card.design]);
  const layout = ["editorial", "storybook", "collage", "minimal"].includes(design.layout) ? design.layout : "editorial";
  const t = card.theme ?? themeFor(design.theme);
  const reveal = card.greeting?.reveal ?? "envelope";
  const [opened, setOpened] = useState(startOpen || reveal === "none");
  const [soundOn, setSoundOn] = useState(false);
  const [lightbox, setLightbox] = useState<number | null>(null);
  const [cinema, setCinema] = useState(false);
  const [scrollPct, setScrollPct] = useState(0);
  const [sparks, setSparks] = useState<{ id: number; x: number; y: number; sx: number; sy: number; emoji: string }[]>([]);
  const sparkEmojis = ["✨", "💗", "🎉", "🌸", "⭐"];
  const launchSparks = (cx = window.innerWidth / 2, cy = window.innerHeight * 0.65) => {
    const batch = Array.from({ length: 14 }, (_, i) => {
      const angle = (Math.PI * 2 * i) / 14 + (Math.random() - 0.5) * 0.35;
      const dist = 70 + Math.random() * 110;
      return {
        id: Date.now() + i + Math.random(),
        x: cx,
        y: cy,
        sx: Math.cos(angle) * dist,
        sy: Math.sin(angle) * dist - 30,
        emoji: sparkEmojis[i % sparkEmojis.length],
      };
    });
    setSparks((prev) => [...prev.slice(-28), ...batch]);
    window.setTimeout(() => setSparks((prev) => prev.filter((s) => !batch.some((b) => b.id === s.id))), 1050);
  };
  const track = card.music?.trackId && card.music.trackId !== "none" && audioTrackIds.includes(card.music.trackId) ? card.music.trackId : undefined;
  const volume = card.music?.volume ?? 0.5;

  useEffect(() => {
    if (preview || !opened) return;
    const onScroll = () => {
      const h = document.documentElement.scrollHeight - window.innerHeight;
      setScrollPct(h > 0 ? Math.min(100, Math.max(0, (window.scrollY / h) * 100)) : 0);
    };
    window.addEventListener("scroll", onScroll, { passive: true });
    onScroll();
    return () => window.removeEventListener("scroll", onScroll);
  }, [preview, opened]);

  const photos = useMemo(() => card.photos.map((p) => ({ ...p, id: photoId(p) })), [card.photos]);
  const cover = photos.find((p) => p.id === card.coverPhotoId) ?? photos[0] ?? null;
  const occasionLabel = card.occasionMeta?.label ?? OCCASION_LABELS[card.occasion ?? ""] ?? "";
  const occasionEmoji = card.occasionMeta?.emoji ?? OCCASION_EMOJI[card.occasion ?? ""] ?? "✨";
  const greeting = card.greeting ?? {};
  const title = card.title || greeting.headline || greetingFor(card.occasion, card.recipientName);
  const headline = greeting.headline || title;
  const subtitle = greeting.subtitle || card.dedication || "For the one who makes ordinary days feel like a celebration.";

  useEffect(() => () => stopAmbient(), []);
  useEffect(() => { stopAmbient(); setSoundOn(false); }, [track]);

  const toggleSound = () => {
    if (!track) return;
    if (soundOn) { stopAmbient(); setSoundOn(false); }
    else { startAmbient(track, volume); setSoundOn(true); }
  };

  const openCard = () => {
    setOpened(true);
    if (track) { startAmbient(track, volume); setSoundOn(true); }
  };

  const paperClass = design.decor.paper === "linen" ? "paper-linen" : design.decor.paper === "rice" ? "paper-rice" : design.decor.paper === "watercolor" ? "paper-watercolor" : "";
  const rootStyle = {
    "--ea-petal": t.dark ? "rgba(255,255,255,.22)" : t.accent,
    backgroundColor: t.paper,
    color: t.ink,
  } as React.CSSProperties;

  if (!opened) {
    return <Opening card={card} theme={t} cover={cover} reveal={reveal as "envelope" | "curtain" | "petals"} onOpen={openCard} />;
  }

  const sections = normaliseSections(design.sections);
  const letterFont = FONT_STACKS[card.letter?.font ?? "serif"] ?? FONT_STACKS.serif;
  const cornerClass = design.decor.corners === "deckle" ? "deckle" : design.decor.corners === "scallop" ? "scallop" : "rounded-[18px]";

  return (
    <div style={rootStyle} className={`${paperClass} layout-${layout} relative ${preview ? "min-h-full" : "min-h-screen"} overflow-x-hidden ${design.animation === "off" ? "ea-still" : ""}`}>
      {!preview && <div className="pointer-events-none fixed left-0 top-0 z-50 h-[3px] transition-[width] duration-150" style={{ width: `${scrollPct}%`, background: t.accent }} aria-hidden />}
      <a href="#ea-content" className="skip-link">Skip to the card</a>
      {design.animation !== "off" && (design.petals || design.confetti) && <Drift design={design} theme={t} />}

      <Hero
        theme={t} cover={cover} title={title} headline={headline} subtitle={subtitle} layout={layout} preview={preview}
        eyebrow={greeting.eyebrow || (occasionLabel ? `${occasionEmoji} ${occasionLabel}` : "A little celebration")}
        sticker={stickerOf(greeting.sticker)} recipient={card.recipientName} creator={card.creatorName}
        seal={design.decor.seal} onOpenPhoto={() => cover && setLightbox(photos.indexOf(cover))}
      />

      <div id="ea-content">
        {sections.map((section) => {
          if (section === "greeting") {
            return (
              <GreetingSection
                key={section} theme={t} eyebrow={greeting.eyebrow} headline={headline} subtitle={subtitle}
                dedication={card.dedication} recipient={card.recipientName} creator={card.creatorName}
                sticker={stickerOf(greeting.sticker)} stickers={design.decor.stickers}
                showCountdown={greeting.showCountdown !== false} celebrationDate={card.celebrationDate}
                occasionEmoji={occasionEmoji}
              />
            );
          }
          if (section === "gallery" && photos.length) {
            return <Gallery key={section} photos={photos} style={design.galleryStyle} theme={t} decor={design.decor} onOpen={(i, auto = false) => { setCinema(Boolean(auto)); setLightbox(i); }} />;
          }
          if (section === "timeline" && card.memories.length) {
            return <Timeline key={section} memories={card.memories} photos={photos} theme={t} />;
          }
          if (section === "letter" && card.letter?.body) {
            return <Letter key={section} letter={card.letter} theme={t} font={letterFont} cornerClass={cornerClass} tape={design.decor.tape} />;
          }
          if (section === "gift" && card.gift?.enabled) {
            return <GiftBox key={section} gift={card.gift} theme={t} cornerClass={cornerClass} onCelebrate={() => !preview && launchSparks()} />;
          }
          if (section === "final") {
            return (
              <Finale
                key={section} theme={t} startDate={card.startDate} closing={card.closingMessage}
                reactions={card.reactions} onReact={onReact} guestbook={guestbook}
                creator={card.creatorName} recipient={card.recipientName} preview={preview}
              />
            );
          }
          return null;
        })}
      </div>

      <div className="no-print fixed bottom-5 right-5 z-40 flex items-center gap-2.5">
        {!preview && (
          <button
            type="button"
            onClick={(e) => {
              const r = e.currentTarget.getBoundingClientRect();
              launchSparks(r.left + r.width / 2, r.top);
            }}
            className="grid h-12 w-12 place-items-center rounded-full border shadow-lg backdrop-blur transition hover:-translate-y-0.5 active:scale-90"
            style={{ background: `${t.paper}ee`, borderColor: `${t.ink}22`, color: t.accent }}
            aria-label="Celebrate with sparkles"
            title="Celebrate!"
          >
            <Sparkles size={19} />
          </button>
        )}
        {track && (
          <button
            type="button" onClick={toggleSound}
            className="relative grid h-12 w-12 place-items-center rounded-full border shadow-lg backdrop-blur transition hover:-translate-y-0.5 active:scale-90"
            style={{ background: `${t.paper}ee`, borderColor: `${t.ink}22`, color: t.ink }}
            aria-label={soundOn ? "Turn ambient music off" : "Play ambient music"} aria-pressed={soundOn}
            title={soundOn ? "Music on" : "Play music"}
          >
            {soundOn ? <Volume2 size={19} /> : <VolumeX size={19} />}
            {soundOn && <span className="pointer-events-none absolute inset-0 animate-ping rounded-full" style={{ border: `1px solid ${t.accent}66` }} />}
          </button>
        )}
      </div>

      {sparks.map((s) => (
        <span key={s.id} className="spark-particle text-2xl" style={{ left: s.x, top: s.y, ["--sx" as string]: `${s.sx}px`, ["--sy" as string]: `${s.sy}px` }} aria-hidden>
          {s.emoji}
        </span>
      ))}

      {lightbox !== null && photos[lightbox] && (
        <Lightbox photos={photos} index={lightbox} setIndex={setLightbox} theme={t} autoplay={cinema} onClose={() => { setCinema(false); setLightbox(null); }} />
      )}
      <p className="sr-only">A digital celebration card for {card.recipientName}, made by {card.creatorName}.</p>
    </div>
  );
}

function normaliseSections(sections: string[]): string[] {
  const known = ["greeting", "gallery", "timeline", "letter", "gift", "final"];
  const list = (sections?.length ? sections : ["greeting", "gallery", "timeline", "letter", "final"]).filter((s) => known.includes(s));
  return [...new Set([...list, "final"])];
}

/* -------------------------------------------------------------------------- */
/*  Opening                                                                   */
/* -------------------------------------------------------------------------- */

function Opening({ card, theme: t, cover, reveal, onOpen }: {
  card: CardViewData; theme: ThemeOption; cover: ViewPhoto | null; reveal: "envelope" | "curtain" | "petals"; onOpen: () => void;
}) {
  const [leaving, setLeaving] = useState(false);
  const timer = useRef<number | null>(null);
  useEffect(() => () => { if (timer.current) window.clearTimeout(timer.current); }, []);
  const start = () => {
    if (leaving) return;
    setLeaving(true);
    timer.current = window.setTimeout(onOpen, reveal === "curtain" ? 1050 : 650);
  };
  const style = { "--ea-petal": t.accent, background: t.paper, color: t.ink } as React.CSSProperties;
  const image = cover ? photoSrc(cover) : null;

  return (
    <div style={style} className="relative flex min-h-[100svh] items-center justify-center overflow-hidden px-5 py-12">
      {image && <img src={image} alt="" className="absolute inset-0 h-full w-full object-cover opacity-25 blur-[1.5px]" />}
      <div className="absolute inset-0" style={{ background: `radial-gradient(circle at 50% 30%, transparent, ${t.paper} 68%)` }} />
      <div className="pointer-events-none absolute inset-0 opacity-70">
        {Array.from({ length: 16 }, (_, i) => <span key={i} className="twinkle absolute rounded-full" style={{ left: `${(i * 37) % 94 + 3}%`, top: `${(i * 53) % 88 + 4}%`, width: i % 3 ? 3 : 4, height: i % 3 ? 3 : 4, background: t.accent, animationDelay: `${i * 0.37}s` }} />)}
      </div>

      {reveal === "curtain" && (
        <>
          <div className={`absolute inset-y-0 left-0 z-20 w-1/2 ${leaving ? "reveal-curtain-left" : ""}`} style={{ background: `linear-gradient(90deg, ${t.accent}, ${t.ink})` }} />
          <div className={`absolute inset-y-0 right-0 z-20 w-1/2 ${leaving ? "reveal-curtain-right" : ""}`} style={{ background: `linear-gradient(270deg, ${t.accent}, ${t.ink})` }} />
        </>
      )}

      <div className={`relative z-30 w-full max-w-md text-center ${reveal === "petals" && leaving ? "reveal-petals" : ""}`}>
        {reveal === "petals" && <Petals color={t.accent} />}
        <p className="eyebrow opacity-70">{card.occasionMeta ? `${card.occasionMeta.emoji} ${card.occasionMeta.label}` : "A little celebration"}</p>
        <div className="relative mx-auto my-8 w-[260px] max-w-full">
          <button type="button" onClick={start} disabled={leaving} aria-label="Tap envelope to open your card" className="group relative mx-auto block aspect-[4/3] w-full cursor-pointer rounded-[10px] border shadow-2xl transition-transform duration-300 hover:-translate-y-1 active:scale-[0.98]" style={{ background: t.dark ? "#222a42" : "#fffdf7", borderColor: `${t.ink}18` }}>
            <div className="envelope-flap absolute inset-x-0 top-0 h-2/3" style={{ background: `linear-gradient(180deg, ${t.accent}22, ${t.accent}05)`, borderBottom: `1px solid ${t.ink}12` }} />
            <div className="seal seal-pulse absolute left-1/2 top-[55%] h-14 w-14 -translate-x-1/2 -translate-y-1/2 transition-transform group-hover:scale-105" />
          </button>
          <span className="float-slow pointer-events-none absolute -right-4 -top-5 text-4xl" aria-hidden>{stickerOf(card.greeting?.sticker) || (card.occasionMeta?.emoji ?? "💌")}</span>
        </div>
        <h1 className="mt-3 text-4xl leading-tight sm:text-5xl">{card.title || greetingFor(card.occasion, card.recipientName)}</h1>
        <p className="mx-auto mt-3 max-w-sm text-base opacity-70">A card for {card.recipientName}, made with love by {card.creatorName}.</p>
        <button className="btn mt-7" style={{ background: t.accent, color: t.dark ? "#141a2e" : "#fff" }} onClick={start} disabled={leaving}>
          <MailOpen size={18} /> {leaving ? "Opening…" : "Open your card"}
        </button>
        <p className="mt-4 text-xs uppercase tracking-[0.2em] opacity-45">Tap to open · sound optional</p>
      </div>
    </div>
  );
}

function Petals({ color }: { color: string }) {
  return <div className="pointer-events-none fixed inset-0 z-40 overflow-hidden" aria-hidden>
    {Array.from({ length: 26 }, (_, i) => <i key={i} className="petal" style={{
      left: `${(i * 17) % 100}%`, background: i % 4 ? color : "#f4c8b8",
      animationDuration: `${3.6 + (i % 5)}s`, animationDelay: `${(i % 8) * 0.13}s`, width: 8 + (i % 3) * 3, height: 11 + (i % 4) * 3,
    }} />)}
  </div>;
}

/* -------------------------------------------------------------------------- */
/*  Hero + greeting                                                           */
/* -------------------------------------------------------------------------- */

function Hero({ theme: t, cover, title, headline, subtitle, eyebrow, sticker, recipient, creator, seal, layout, preview, onOpenPhoto }: {
  theme: ThemeOption; cover: ViewPhoto | null; title: string; headline: string; subtitle: string;
  eyebrow: string; sticker: string; recipient: string; creator: string; seal: boolean;
  layout: string; preview: boolean; onOpenPhoto: () => void;
}) {
  const minimal = layout === "minimal";
  const centered = layout === "storybook" || minimal;
  const width = minimal ? "max-w-2xl" : layout === "storybook" ? "max-w-3xl" : layout === "collage" ? "max-w-5xl" : "max-w-4xl";
  return (
    <header className={`relative flex ${preview ? "min-h-[560px]" : "min-h-[100svh]"} flex-col overflow-hidden px-5 pb-12 pt-24 text-white sm:px-10 sm:pb-16 ${centered ? "items-center justify-center text-center" : "justify-end"}`}>
      {cover ? (
        <button type="button" onClick={onOpenPhoto} className="absolute inset-0 h-full w-full cursor-zoom-in" aria-label="View the cover photo">
          <img src={photoSrc(cover)} alt="" className="h-full w-full object-cover" />
        </button>
      ) : (
        <div className="absolute inset-0" style={{ background: `radial-gradient(circle at 25% 15%, ${t.accent}, ${t.ink} 78%)` }} />
      )}
      <div className="absolute inset-0" style={{ background: "linear-gradient(180deg, rgba(12,8,12,.16), rgba(12,8,12,.05) 34%, rgba(12,8,12,.78) 100%)" }} />
      {!minimal && <div className="absolute inset-0 opacity-30" style={{ backgroundImage: "radial-gradient(rgba(255,255,255,.5) 1px, transparent 1px)", backgroundSize: "28px 28px", maskImage: "radial-gradient(circle at 50% 30%, transparent 30%, #000 100%)" }} />}
      <div className={`relative mx-auto w-full ${width} fade-up`}>
        <p className="eyebrow text-white/80">{eyebrow}</p>
        <h1 className={`mt-3 ${centered ? "mx-auto" : ""} max-w-3xl ${minimal ? "text-[clamp(2.2rem,6vw,4.2rem)] leading-[1.02]" : "text-[clamp(2.5rem,8vw,5.5rem)] leading-[0.98]"} tracking-[-0.02em]`}>{headline}</h1>
        <p className={`mt-5 max-w-xl text-base leading-relaxed text-white/85 sm:text-lg ${centered ? "mx-auto" : ""}`}>{subtitle}</p>
        <div className={`mt-8 flex flex-wrap items-center gap-3 ${centered ? "justify-center" : ""}`}>
          <span className="rounded-full border border-white/30 bg-white/10 px-4 py-2 text-sm backdrop-blur">For {recipient}</span>
          <span className="text-sm text-white/70">with love, {creator}</span>
        </div>
      </div>
      {!minimal && sticker && <span className="absolute right-6 top-24 text-6xl drop-shadow-lg float-slow sm:right-12 sm:top-28 sm:text-7xl" aria-hidden>{sticker}</span>}
      {!minimal && seal && <span className="seal absolute bottom-10 right-8 h-16 w-16 rotate-6 sm:right-14" aria-hidden />}
      <a href="#ea-content" className="absolute bottom-5 left-1/2 -translate-x-1/2 text-xs uppercase tracking-[0.25em] text-white/60 transition hover:text-white">Scroll to open ↓</a>
      <span className="sr-only">{title}</span>
    </header>
  );
}

function GreetingSection({ theme: t, eyebrow, headline, subtitle, dedication, recipient, creator, sticker, stickers, showCountdown, celebrationDate, occasionEmoji }: {
  theme: ThemeOption; eyebrow?: string; headline: string; subtitle: string; dedication?: string;
  recipient: string; creator: string; sticker?: string; stickers: string[]; showCountdown: boolean; celebrationDate?: string; occasionEmoji: string;
}) {
  return (
    <section className="relative mx-auto max-w-3xl px-6 py-24 text-center sm:py-28">
      <DecorStickers items={stickers} color={t.accent} />
      <p className="eyebrow" style={{ color: t.accent }}>{eyebrow || `${occasionEmoji} A little celebration`}</p>
      <h2 className="mx-auto mt-4 max-w-2xl text-[clamp(2.2rem,6vw,4.75rem)] leading-[1.02] tracking-[-0.02em]">{headline}</h2>
      <p className="mx-auto mt-6 max-w-xl text-lg leading-8 opacity-80">{subtitle}</p>
      {dedication && dedication !== subtitle && <p className="mx-auto mt-4 max-w-lg text-base italic leading-7 opacity-65">“{dedication}”</p>}
      {sticker && <div className="mt-7 text-5xl float-slow" aria-hidden>{sticker}</div>}
      <p className="mt-8 text-sm uppercase tracking-[0.24em] opacity-55">With all my heart, {creator}</p>
      {showCountdown && celebrationDate && <CountdownBox date={celebrationDate} theme={t} recipient={recipient} />}
    </section>
  );
}

function CountdownBox({ date, theme: t, recipient }: { date: string; theme: ThemeOption; recipient: string }) {
  const [now, setNow] = useState(() => new Date());
  useEffect(() => { const id = window.setInterval(() => setNow(new Date()), 1000); return () => window.clearInterval(id); }, []);
  const c = countdown(date, now);
  if (!c) return null;
  if (c.past) return <div className="mx-auto mt-10 max-w-md rounded-2xl border p-5" style={{ borderColor: `${t.ink}18`, background: t.dark ? "rgba(255,255,255,.04)" : "rgba(255,255,255,.55)" }}>
    <p className="text-sm opacity-70">{prettyDate(date)} was a day worth keeping.</p>
  </div>;
  const units: [string, number][] = c.today && c.hours === 0 && c.minutes === 0 ? [["today", 0]] : [["days", c.days], ["hours", c.hours], ["minutes", c.minutes], ["seconds", c.seconds]];
  return (
    <div className="mx-auto mt-10 max-w-lg">
      <p className="mb-3 text-xs uppercase tracking-[0.25em] opacity-55">{c.today ? `It's ${recipient}'s day` : `Counting down to ${prettyDate(date)}`}</p>
      <div className="flex flex-wrap justify-center gap-2" aria-live="off">
        {units.map(([label, value]) => value === 0 && label === "today"
          ? <span key={label} className="rounded-full px-6 py-3 text-lg font-semibold" style={{ background: t.accent, color: t.dark ? "#141a2e" : "#fff" }}>Today</span>
          : <div key={label} className="min-w-[74px] rounded-2xl border px-4 py-3" style={{ borderColor: `${t.ink}14`, background: t.dark ? "rgba(255,255,255,.045)" : "rgba(255,255,255,.6)" }}>
            <div className="text-2xl font-semibold tabular-nums" style={{ color: t.accent }}>{value}</div>
            <div className="text-[10px] uppercase tracking-[0.18em] opacity-55">{label}</div>
          </div>)}
      </div>
    </div>
  );
}

function DecorStickers({ items, color }: { items: string[]; color: string }) {
  const spots = [{ left: "4%", top: "8%", size: "text-3xl" }, { right: "3%", top: "20%", size: "text-4xl" }, { left: "8%", bottom: "10%", size: "text-2xl" }, { right: "8%", bottom: "14%", size: "text-3xl" }];
  return <div className="pointer-events-none absolute inset-0 hidden sm:block" aria-hidden>
    {items.slice(0, 4).map((s, i) => <span key={`${s}-${i}`} className={`absolute ${spots[i].size} float-slow`} style={{ ...spots[i], animationDelay: `${i * 0.7}s`, opacity: 0.8, filter: `drop-shadow(0 6px 12px ${color}22)` }}>{s}</span>)}
  </div>;
}

/* -------------------------------------------------------------------------- */
/*  Gallery                                                                   */
/* -------------------------------------------------------------------------- */

function Gallery({ photos, style, theme: t, decor, onOpen }: {
  photos: (ViewPhoto & { id: string })[]; style: string; theme: ThemeOption;
  decor: Design["decor"]; onOpen: (i: number, autoplay?: boolean) => void;
}) {
  const [carousel, setCarousel] = useState(0);
  const go = (d: number) => setCarousel((c) => (c + d + photos.length) % photos.length);

  return (
    <section className="mx-auto max-w-6xl px-5 py-16 sm:px-8 sm:py-24">
      <div className="mb-8 flex flex-wrap items-end justify-between gap-3">
        <div><p className="eyebrow" style={{ color: t.accent }}>The keepsakes</p><h2 className="mt-2 text-4xl sm:text-5xl">Our memories</h2></div>
        <div className="flex flex-wrap items-center gap-3">
          {photos.length > 1 && (
            <button type="button" onClick={() => onOpen(0, true)} className="no-print inline-flex min-h-9 items-center gap-1.5 rounded-full border px-3.5 text-xs font-semibold uppercase tracking-wider transition hover:-translate-y-0.5" style={{ borderColor: `${t.ink}25`, color: t.ink }}>
              <Play size={13} /> Cinema mode
            </button>
          )}
          <p className="text-sm opacity-60">{photos.length} photo{photos.length === 1 ? "" : "s"} · tap to open</p>
        </div>
      </div>

      {style === "carousel" ? (
        <div className="relative overflow-hidden rounded-[26px] border p-2" style={{ borderColor: `${t.ink}14`, background: t.dark ? "rgba(255,255,255,.035)" : "rgba(255,255,255,.45)" }}>
          <div className="relative aspect-[4/3] w-full overflow-hidden rounded-[18px] bg-black/5">
            <img src={photoSrc(photos[carousel])} alt={photos[carousel].caption || `Memory ${carousel + 1}`} className="h-full w-full object-contain" />
            <button className="absolute left-3 top-1/2 grid h-11 w-11 -translate-y-1/2 place-items-center rounded-full bg-black/45 text-white backdrop-blur hover:bg-black/65" onClick={() => go(-1)} aria-label="Previous photo"><ChevronLeft /></button>
            <button className="absolute right-3 top-1/2 grid h-11 w-11 -translate-y-1/2 place-items-center rounded-full bg-black/45 text-white backdrop-blur hover:bg-black/65" onClick={() => go(1)} aria-label="Next photo"><ChevronRight /></button>
          </div>
          <div className="flex items-center justify-between gap-3 px-3 py-3">
            <p className="min-h-6 text-sm opacity-75">{photos[carousel].caption || `Memory ${carousel + 1} of ${photos.length}`}</p>
            <div className="flex gap-1.5" role="tablist" aria-label="Choose photo">
              {photos.map((p, i) => <button key={p.id} role="tab" aria-selected={i === carousel} aria-label={`Photo ${i + 1}`} onClick={() => setCarousel(i)} className="h-2 rounded-full transition-all" style={{ width: i === carousel ? 22 : 8, background: i === carousel ? t.accent : `${t.ink}33` }} />)}
            </div>
          </div>
        </div>
      ) : style === "filmstrip" ? (
        <div className="scroll-x -mx-5 flex snap-x snap-mandatory gap-4 overflow-x-auto px-5 pb-5 sm:-mx-8 sm:px-8">
          {photos.map((p, i) => <div key={p.id} className="w-[78vw] max-w-[420px] flex-none snap-center sm:w-[380px]">
            <PhotoCard photo={p} index={i} theme={t} decor={decor} onOpen={() => onOpen(i)} tall />
          </div>)}
        </div>
      ) : style === "grid" ? (
        <div className="grid grid-cols-1 gap-3 min-[380px]:grid-cols-2 sm:grid-cols-3 sm:gap-5">{photos.map((p, i) => <PhotoCard key={p.id} photo={p} index={i} theme={t} decor={decor} onOpen={() => onOpen(i)} square />)}</div>
      ) : style === "scrapbook" ? (
        <div className="columns-1 gap-4 min-[420px]:columns-2 sm:columns-3 sm:gap-6">{photos.map((p, i) => <div key={p.id} className="mb-4 break-inside-avoid sm:mb-6"><PhotoCard photo={p} index={i} theme={t} decor={decor} onOpen={() => onOpen(i)} rotate /></div>)}</div>
      ) : (
        <div className="columns-1 gap-3 min-[420px]:columns-2 sm:columns-3 sm:gap-5">{photos.map((p, i) => <div key={p.id} className="mb-3 break-inside-avoid sm:mb-5"><PhotoCard photo={p} index={i} theme={t} decor={decor} onOpen={() => onOpen(i)} /></div>)}
        </div>
      )}
    </section>
  );
}

function PhotoCard({ photo, index, theme: t, decor, onOpen, square, tall, rotate }: {
  photo: ViewPhoto & { id: string }; index: number; theme: ThemeOption; decor: Design["decor"];
  onOpen: () => void; square?: boolean; tall?: boolean; rotate?: boolean;
}) {
  const angle = [-2.2, 1.4, -1.2, 2][index % 4];
  const taped = decor.tape !== "none";
  return (
    <figure className="group relative" style={rotate ? { transform: `rotate(${angle}deg)` } : undefined}>
      {taped && <span className={`tape tape-${decor.tape} -top-2 left-1/2 -translate-x-1/2 -rotate-2 z-10`} aria-hidden />}
      <button type="button" onClick={onOpen} className={`relative block w-full overflow-hidden rounded-[6px] bg-white p-1.5 pb-2 text-left shadow-[0_18px_40px_-26px_rgba(20,10,15,.6)] transition duration-500 hover:-translate-y-1 hover:shadow-[0_26px_60px_-30px_rgba(20,10,15,.65)] ${rotate ? "rotate-0" : ""}`} aria-label={`Open photo ${index + 1}${photo.caption ? `: ${photo.caption}` : ""}`}>
        <div className={`relative overflow-hidden bg-black/5 ${square ? "aspect-square" : tall ? "aspect-[4/5]" : ""}`}>
          <img src={photoSrc(photo)} alt={photo.caption || `Memory ${index + 1}`} loading="lazy" decoding="async" className={`w-full object-cover transition duration-700 group-hover:scale-[1.025] ${square || tall ? "h-full" : "h-auto"}`} />
          {stickerOf(photo.sticker) && <span className="absolute bottom-2 right-2 text-3xl drop-shadow" aria-hidden>{photo.sticker}</span>}
        </div>
        {(photo.caption || photo.date || photo.location) && (
          <figcaption className="px-1.5 pb-0.5 pt-2.5">
            {photo.caption && <span className="block font-display text-lg leading-tight text-[#292526]">{photo.caption}</span>}
            {(photo.date || photo.location) && <span className="mt-0.5 block text-[11px] uppercase tracking-[0.14em] text-[#292526]/50">{[photo.date, photo.location].filter(Boolean).join(" · ")}</span>}
          </figcaption>
        )}
      </button>
    </figure>
  );
}

/* -------------------------------------------------------------------------- */
/*  Timeline                                                                  */
/* -------------------------------------------------------------------------- */

function Timeline({ memories, photos, theme: t }: { memories: Memory[]; photos: (ViewPhoto & { id: string })[]; theme: ThemeOption }) {
  return (
    <section className="mx-auto max-w-3xl px-6 py-16 sm:py-24">
      <p className="eyebrow" style={{ color: t.accent }}>How we got here</p>
      <h2 className="mt-2 text-4xl sm:text-5xl">Our story</h2>
      <ol className="relative mt-10 border-l pl-7 sm:pl-9" style={{ borderColor: `${t.ink}18` }}>
        {memories.map((m, i) => {
          const photo = photos.find((p) => p.id === m.photoId);
          return (
            <li key={m._id ?? `${m.title}-${i}`} className="relative pb-11 last:pb-0">
              <span className="absolute -left-[35px] top-1.5 grid h-4 w-4 place-items-center rounded-full ring-4 sm:-left-[43px]" style={{ background: t.accent, boxShadow: `0 0 0 6px ${t.paper}` }} />
              {(m.memoryDate || m.location) && <p className="text-xs uppercase tracking-[0.2em] opacity-55">{[m.memoryDate, m.location].filter(Boolean).join(" · ")}</p>}
              <div className={photo ? "mt-2 sm:flex sm:items-start sm:gap-5" : ""}>
                {photo && <img src={photoSrc(photo)} alt={m.title || "A memory"} loading="lazy" className="mb-3 h-32 w-full rounded-lg object-cover sm:mb-0 sm:w-36 sm:flex-none" />}
                <div>
                  {m.title && <h3 className="text-2xl leading-tight sm:text-3xl">{m.title}</h3>}
                  {m.description && <p className="mt-1.5 text-base leading-7 opacity-75">{m.description}</p>}
                </div>
              </div>
            </li>
          );
        })}
      </ol>
    </section>
  );
}

/* -------------------------------------------------------------------------- */
/*  Letter                                                                    */
/* -------------------------------------------------------------------------- */

function Letter({ letter, theme: t, font, cornerClass, tape }: {
  letter: { body: string; signature?: string; font?: string }; theme: ThemeOption; font: string; cornerClass: string; tape: string;
}) {
  return (
    <section className="mx-auto max-w-3xl px-5 py-16 sm:px-8 sm:py-24">
      <div className="mb-8 text-center"><p className="eyebrow" style={{ color: t.accent }}>Words for you</p><h2 className="mt-2 text-4xl sm:text-5xl">A letter for you</h2></div>
      <div className={`relative ${cornerClass} p-5 shadow-[0_30px_80px_-48px_rgba(20,10,15,.55)] sm:p-12`} style={{ background: "#fffdf8", color: "#332c2a", border: "1px solid rgba(67,38,45,.10)" }}>
        {tape !== "none" && <><span className={`tape tape-${tape} -top-3 left-6 -rotate-3 sm:left-9`} aria-hidden /><span className={`tape tape-${tape} -bottom-3 right-6 rotate-2 sm:right-9`} aria-hidden /></>}
        <span className="absolute right-5 top-4 font-display text-6xl leading-none opacity-10 sm:right-7 sm:top-5 sm:text-7xl" aria-hidden>“</span>
        <div className="whitespace-pre-wrap text-[1.0625rem] leading-[1.9] sm:text-[1.28rem] sm:leading-[2.05]" style={{ fontFamily: font }}>{letter.body}</div>
        {letter.signature && <div className="mt-9 text-right"><span className="font-display text-4xl leading-none sm:text-5xl" style={{ color: t.accent, fontFamily: font }}>{letter.signature}</span></div>}
      </div>
    </section>
  );
}

/* -------------------------------------------------------------------------- */
/*  Gift                                                                      */
/* -------------------------------------------------------------------------- */

function GiftBox({ gift, theme: t, cornerClass, onCelebrate }: { gift: Gift; theme: ThemeOption; cornerClass: string; onCelebrate?: () => void }) {
  const [open, setOpen] = useState(false);
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const drawing = useRef(false);
  const strokes = useRef(0);

  useEffect(() => {
    if (open) return;
    const c = canvasRef.current;
    if (!c) return;
    const ctx = c.getContext("2d");
    if (!ctx) return;
    const g = ctx.createLinearGradient(0, 0, c.width, c.height);
    g.addColorStop(0, t.accent);
    g.addColorStop(0.5, "#e2c184");
    g.addColorStop(1, t.accent);
    ctx.fillStyle = g;
    ctx.fillRect(0, 0, c.width, c.height);
    ctx.fillStyle = "rgba(255,255,255,0.88)";
    ctx.font = "600 15px sans-serif";
    ctx.textAlign = "center";
    ctx.textBaseline = "middle";
    ctx.fillText("✨ Scratch here to reveal ✨", c.width / 2, c.height / 2);
  }, [open, t.accent]);

  const reveal = () => {
    if (open) return;
    setOpen(true);
    onCelebrate?.();
  };

  const scratch = (clientX: number, clientY: number) => {
    const c = canvasRef.current;
    if (!c || open) return;
    const ctx = c.getContext("2d");
    if (!ctx) return;
    const r = c.getBoundingClientRect();
    const x = ((clientX - r.left) / r.width) * c.width;
    const y = ((clientY - r.top) / r.height) * c.height;
    ctx.globalCompositeOperation = "destination-out";
    ctx.beginPath();
    ctx.arc(x, y, 22, 0, Math.PI * 2);
    ctx.fill();
    strokes.current += 1;
    if (strokes.current > 18) reveal();
  };

  return (
    <section className="mx-auto max-w-2xl px-5 py-16 sm:px-8 sm:py-20">
      <div className={`relative overflow-hidden ${cornerClass} border p-7 text-center sm:p-12`} style={{ borderColor: `${t.ink}16`, background: t.dark ? "rgba(255,255,255,.04)" : "rgba(255,255,255,.55)" }}>
        <div className="pointer-events-none absolute inset-0 opacity-30" style={{ backgroundImage: `radial-gradient(${t.accent} 1px, transparent 1px)`, backgroundSize: "22px 22px" }} />
        <div className="relative">
          <div className="mx-auto grid h-16 w-16 place-items-center rounded-full text-3xl" style={{ background: `${t.accent}18` }}>{gift.emoji || "🎁"}</div>
          <p className="eyebrow mt-5" style={{ color: t.accent }}>One more thing</p>
          <h2 className="mt-2 text-3xl sm:text-4xl">{gift.title || "A little gift for you"}</h2>
          {open ? (
            <p className="mx-auto mt-5 max-w-lg whitespace-pre-wrap text-lg leading-8 opacity-85 fade-up">{gift.message}</p>
          ) : (
            <div className="mx-auto mt-6 max-w-sm">
              <div className="relative mx-auto overflow-hidden rounded-2xl border shadow-inner" style={{ borderColor: `${t.ink}18`, background: t.dark ? "rgba(0,0,0,.22)" : "#fffdf8" }}>
                <p className="px-4 py-7 text-sm opacity-45 blur-[3px] select-none" aria-hidden>{(gift.message || "A special surprise just for you").slice(0, 60)}</p>
                <canvas
                  ref={canvasRef}
                  width={320}
                  height={96}
                  className="absolute inset-0 h-full w-full cursor-crosshair touch-none"
                  onMouseDown={() => { drawing.current = true; }}
                  onMouseUp={() => { drawing.current = false; }}
                  onMouseLeave={() => { drawing.current = false; }}
                  onMouseMove={(e) => { if (drawing.current) scratch(e.clientX, e.clientY); }}
                  onTouchStart={(e) => { if (e.touches[0]) scratch(e.touches[0].clientX, e.touches[0].clientY); }}
                  onTouchMove={(e) => { if (e.touches[0]) scratch(e.touches[0].clientX, e.touches[0].clientY); }}
                />
              </div>
              <button type="button" className="btn btn-sm mt-4" style={{ background: t.accent, color: t.dark ? "#141a2e" : "#fff" }} onClick={reveal}><GiftIcon size={15} /> Tap to unwrap</button>
            </div>
          )}
        </div>
      </div>
    </section>
  );
}

/* -------------------------------------------------------------------------- */
/*  Finale, reactions, guestbook                                              */
/* -------------------------------------------------------------------------- */

function Finale({ theme: t, startDate, closing, reactions, onReact, guestbook, creator, recipient, preview }: {
  theme: ThemeOption; startDate?: string; closing?: string; reactions?: ReactionState;
  onReact?: (kind: ReactionKind) => void; guestbook: GuestbookViewState | null;
  creator: string; recipient: string; preview: boolean;
}) {
  const stats = since(startDate);
  const [revealed, setRevealed] = useState(false);
  return (
    <>
      <section className="mx-auto max-w-3xl px-6 py-16 text-center sm:py-24">
        {stats && (
          <div className="mb-12">
            <p className="eyebrow" style={{ color: t.accent }}>Together</p>
            <dl className="mt-5 flex flex-wrap justify-center gap-8 sm:gap-12">
              {([["years", stats.years], ["months", stats.months], ["days", stats.days]] as const).map(([label, value]) => (
                <div key={label}><dd className="font-display text-5xl tabular-nums sm:text-6xl" style={{ color: t.accent }}>{value.toLocaleString()}</dd><dt className="mt-1 text-[11px] uppercase tracking-[0.2em] opacity-55">{label}</dt></div>
              ))}
            </dl>
          </div>
        )}
        <div className="mx-auto max-w-xl">
          {!revealed ? (
            <button className="btn btn-alt" style={{ color: t.accent, boxShadow: `inset 0 0 0 1px ${t.accent}88` }} onClick={() => setRevealed(true)}>
              <Heart size={17} /> There's one more thing I want to tell you
            </button>
          ) : (
            <blockquote className="fade-up font-display text-3xl leading-snug sm:text-4xl" style={{ color: t.accent }}>
              {closing || "If I could choose again, I would still choose you."}
            </blockquote>
          )}
        </div>

        {reactions && <ReactionBar state={reactions} onReact={onReact} theme={t} />}

        <div className="mt-14 border-t pt-8" style={{ borderColor: `${t.ink}14` }}>
          <p className="text-sm leading-6 opacity-60">Made with love by <span className="font-semibold opacity-90">{creator}</span> for {recipient}.</p>
          <p className="mt-2 text-[11px] uppercase tracking-[0.25em] opacity-40">EverAfter · a little forever</p>
          {!preview && (
            <div className="no-print mt-5 flex flex-wrap items-center justify-center gap-2.5">
              <button type="button" onClick={() => window.print()} className="inline-flex min-h-10 items-center gap-1.5 rounded-full border px-4 text-sm transition hover:opacity-80" style={{ borderColor: `${t.ink}22`, color: t.ink }}>
                <Printer size={15} /> Save keepsake (PDF)
              </button>
              <a href="/" className="inline-flex min-h-10 items-center rounded-full border px-4 text-sm transition hover:opacity-80" style={{ borderColor: `${t.ink}22`, color: t.ink }}>Create a card like this <ChevronRight size={15} className="ml-1" /></a>
            </div>
          )}
        </div>
      </section>

      {guestbook?.enabled && <GuestbookSection state={guestbook} theme={t} />}
    </>
  );
}

function ReactionBar({ state, onReact, theme: t }: { state: ReactionState; onReact?: (kind: ReactionKind) => void; theme: ThemeOption }) {
  const [burst, setBurst] = useState<{ kind: ReactionKind; key: number } | null>(null);
  return (
    <div className="mt-12">
      <p className="mb-4 text-xs uppercase tracking-[0.24em] opacity-50">Send a little love back</p>
      <div className="flex flex-wrap justify-center gap-2" role="group" aria-label="Reactions">
        {REACTIONS.map(({ kind, emoji, label }) => {
          const mine = state.mine === kind;
          const count = state.counts?.[kind] ?? 0;
          const popping = burst?.kind === kind;
          return (
            <button key={kind} type="button" disabled={!onReact} onClick={() => { setBurst({ kind, key: Date.now() }); onReact?.(kind); }} aria-pressed={mine} aria-label={`${label}${count ? `, ${count}` : ""}`}
              className="relative inline-flex min-h-11 items-center gap-2 rounded-full border px-4 text-sm transition duration-200 enabled:hover:-translate-y-0.5 enabled:active:scale-90 disabled:cursor-default"
              style={{ borderColor: mine ? t.accent : `${t.ink}18`, background: mine ? `${t.accent}18` : "transparent", color: t.ink }}>
              <span className="text-lg leading-none">{emoji}</span><span className="tabular-nums opacity-75">{count}</span>
              {popping && (
                <>
                  <span key={`${burst.key}-1`} className="reaction-burst text-base" style={{ ["--bx" as string]: "-14px" }} aria-hidden>{emoji}</span>
                  <span key={`${burst.key}-2`} className="reaction-burst text-lg" style={{ ["--bx" as string]: "0px", animationDelay: "60ms" }} aria-hidden>{emoji}</span>
                  <span key={`${burst.key}-3`} className="reaction-burst text-base" style={{ ["--bx" as string]: "14px", animationDelay: "120ms" }} aria-hidden>{emoji}</span>
                </>
              )}
            </button>
          );
        })}
      </div>
    </div>
  );
}

const GUEST_EMOJI = ["💌", "💗", "🎉", "🥹", "🫶", "✨"];

function GuestbookSection({ state, theme: t }: { state: GuestbookViewState; theme: ThemeOption }) {
  const [name, setName] = useState("");
  const [message, setMessage] = useState("");
  const [emoji, setEmoji] = useState("💌");
  const [sending, setSending] = useState(false);
  const [signed, setSigned] = useState(false);
  const [error, setError] = useState("");
  const id = useId();

  const submit = async (e: FormEvent) => {
    e.preventDefault();
    if (!message.trim() || sending || !state.onPost) return;
    setSending(true); setError("");
    try {
      await state.onPost({ name: name.trim(), message: message.trim(), emoji });
      setMessage(""); setName(""); setSigned(true);
    } catch (x: any) { setError(x?.message ?? "Your message could not be posted."); }
    finally { setSending(false); }
  };

  return (
    <section className="mx-auto max-w-3xl px-5 pb-20 sm:px-8">
      <div className="rounded-[26px] border p-6 sm:p-9" style={{ borderColor: `${t.ink}16`, background: t.dark ? "rgba(255,255,255,.04)" : "rgba(255,255,255,.52)" }}>
        <div className="flex flex-wrap items-end justify-between gap-3">
          <div><p className="eyebrow" style={{ color: t.accent }}>Leave a note</p><h2 className="mt-1 text-3xl sm:text-4xl">The guestbook</h2></div>
          <p className="text-sm opacity-55">{state.total} {state.total === 1 ? "message" : "messages"}</p>
        </div>

        {state.onPost && (
          <form onSubmit={submit} className="mt-6 rounded-2xl border p-4" style={{ borderColor: `${t.ink}14`, background: t.dark ? "rgba(0,0,0,.12)" : "rgba(255,255,255,.5)" }}>
            <div className="flex flex-wrap gap-2" role="group" aria-label="Pick an emoji">
              {GUEST_EMOJI.map((e) => <button key={e} type="button" aria-pressed={emoji === e} onClick={() => setEmoji(e)} className="grid h-9 w-9 place-items-center rounded-full border text-lg transition" style={{ borderColor: emoji === e ? t.accent : `${t.ink}14`, background: emoji === e ? `${t.accent}18` : "transparent" }}>{e}</button>)}
            </div>
            <label className="lbl" htmlFor={`${id}-name`}>Your name <span className="font-normal opacity-60">(optional)</span></label>
            <input id={`${id}-name`} className="field" value={name} onChange={(e) => setName(e.target.value)} maxLength={60} placeholder="Someone who loves you" autoComplete="name" />
            <label className="lbl" htmlFor={`${id}-message`}>Your message</label>
            <textarea id={`${id}-message`} className="field" rows={3} value={message} onChange={(e) => setMessage(e.target.value)} maxLength={500} required placeholder="Happy birthday! Thank you for being you…" />
            <div className="mt-3 flex flex-wrap items-center justify-between gap-2">
              <span className="text-xs opacity-50">{message.length}/500</span>
              <button className="btn" disabled={sending || !message.trim()} style={{ background: t.accent, color: t.dark ? "#141a2e" : "#fff" }}><Send size={16} /> {sending ? "Sending…" : "Sign the guestbook"}</button>
            </div>
            {(error || state.error) && <p className="err" role="alert">{error || state.error}</p>}
            {signed && (
              <div className="mt-3 flex flex-wrap items-center justify-between gap-2 rounded-xl border px-3.5 py-2.5 text-xs fade-up" style={{ borderColor: `${t.accent}44`, background: `${t.accent}12` }}>
                <span>Your note is in the book! Want to make a card for someone you love?</span>
                <a href="/register" className="font-semibold underline underline-offset-2" style={{ color: t.accent }}>Create one free →</a>
              </div>
            )}
          </form>
        )}

        <div className="mt-7 space-y-3">
          {state.loading && <p className="py-6 text-center text-sm opacity-55" role="status">Loading the guestbook…</p>}
          {!state.loading && !state.items.length && <p className="py-6 text-center text-sm opacity-55">No notes yet. Be the first to leave one.</p>}
          {state.items.map((entry) => (
            <article key={entry._id} className="rounded-2xl border p-4" style={{ borderColor: `${t.ink}12`, background: t.dark ? "rgba(255,255,255,.03)" : "rgba(255,255,255,.45)" }}>
              <div className="flex items-baseline justify-between gap-3">
                <p className="text-sm font-semibold">{entry.emoji} {entry.name || "Someone who loves you"}</p>
                <time className="text-[11px] uppercase tracking-wide opacity-45" dateTime={entry.createdAt}>{new Date(entry.createdAt).toLocaleDateString(undefined, { day: "numeric", month: "short", year: "numeric" })}</time>
              </div>
              <p className="mt-1.5 whitespace-pre-wrap text-[15px] leading-7 opacity-80">{entry.message}</p>
            </article>
          ))}
        </div>

        {state.pages > 1 && (
          <div className="mt-5 flex items-center justify-center gap-3">
            <button className="btn btn-alt btn-sm" disabled={state.page <= 1} onClick={() => state.onPage?.(state.page - 1)}>Previous</button>
            <span className="text-sm opacity-55">Page {state.page} of {state.pages}</span>
            <button className="btn btn-alt btn-sm" disabled={state.page >= state.pages} onClick={() => state.onPage?.(state.page + 1)}>Next</button>
          </div>
        )}
      </div>
    </section>
  );
}

/* -------------------------------------------------------------------------- */
/*  Lightbox                                                                  */
/* -------------------------------------------------------------------------- */

function Lightbox({ photos, index, setIndex, theme: t, autoplay = false, onClose }: {
  photos: (ViewPhoto & { id: string })[]; index: number; setIndex: (i: number) => void; theme: ThemeOption; autoplay?: boolean; onClose: () => void;
}) {
  const closeRef = useRef<HTMLButtonElement>(null);
  const touchX = useRef<number | null>(null);
  const [playing, setPlaying] = useState(autoplay);

  useEffect(() => {
    if (!playing || photos.length <= 1) return;
    const id = window.setInterval(() => setIndex((index + 1) % photos.length), 3500);
    return () => window.clearInterval(id);
  }, [playing, index, photos.length, setIndex]);
  useEffect(() => {
    closeRef.current?.focus();
    const key = (e: KeyboardEvent) => {
      if (e.key === "Escape") onClose();
      if (e.key === "ArrowRight") setIndex((index + 1) % photos.length);
      if (e.key === "ArrowLeft") setIndex((index + photos.length - 1) % photos.length);
    };
    window.addEventListener("keydown", key);
    const old = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    return () => { window.removeEventListener("keydown", key); document.body.style.overflow = old; };
  }, [index, photos.length, onClose, setIndex]);

  const p = photos[index];
  const prev = () => setIndex((index + photos.length - 1) % photos.length);
  const next = () => setIndex((index + 1) % photos.length);
  return (
    <div
      role="dialog" aria-modal="true" aria-label="Photo viewer"
      className="fixed inset-0 z-[60] flex flex-col items-center justify-center bg-black/92 p-3 text-white backdrop-blur-sm sm:p-4"
      onTouchStart={(e) => { touchX.current = e.touches[0]?.clientX ?? null; }}
      onTouchEnd={(e) => {
        if (touchX.current === null || photos.length <= 1) return;
        const dx = (e.changedTouches[0]?.clientX ?? touchX.current) - touchX.current;
        touchX.current = null;
        if (dx > 45) prev();
        else if (dx < -45) next();
      }}
    >
      <button ref={closeRef} className="absolute right-3 top-3 z-10 grid h-11 w-11 place-items-center rounded-full bg-white/10 hover:bg-white/20 sm:right-4 sm:top-4" onClick={onClose} aria-label="Close photo viewer"><X /></button>
      <div className="flex w-full max-w-5xl flex-1 items-center justify-center gap-3">
        {photos.length > 1 && <button className="hidden h-11 w-11 flex-none place-items-center rounded-full bg-white/10 hover:bg-white/20 sm:grid" onClick={prev} aria-label="Previous photo"><ChevronLeft /></button>}
        <figure className="min-w-0 text-center">
          <img src={photoSrc(p)} alt={p.caption || `Memory ${index + 1}`} className="max-h-[72svh] max-w-full rounded object-contain sm:max-h-[74vh]" />
          {(p.caption || p.date || p.location) && <figcaption className="mt-3 text-sm text-white/80">{p.caption}{p.caption && (p.date || p.location) ? " · " : ""}{[p.date, p.location].filter(Boolean).join(" · ")}</figcaption>}
        </figure>
        {photos.length > 1 && <button className="hidden h-11 w-11 flex-none place-items-center rounded-full bg-white/10 hover:bg-white/20 sm:grid" onClick={next} aria-label="Next photo"><ChevronRight /></button>}
      </div>
      <div className="mt-3 flex items-center gap-3">
        {photos.length > 1 && <button className="grid h-10 w-10 place-items-center rounded-full bg-white/10 hover:bg-white/20 sm:hidden" onClick={prev} aria-label="Previous photo"><ChevronLeft size={18} /></button>}
        <p className="text-xs uppercase tracking-[0.2em] text-white/55">{index + 1} / {photos.length}</p>
        {photos.length > 1 && (
          <button type="button" onClick={() => setPlaying((s) => !s)} className="inline-flex h-9 items-center gap-1.5 rounded-full bg-white/15 px-3 text-xs font-medium hover:bg-white/25">
            {playing ? <Pause size={13} /> : <Play size={13} />} {playing ? "Pause" : "Slideshow"}
          </button>
        )}
        {photos.length > 1 && <button className="grid h-10 w-10 place-items-center rounded-full bg-white/10 hover:bg-white/20 sm:hidden" onClick={next} aria-label="Next photo"><ChevronRight size={18} /></button>}
      </div>
    </div>
  );
}

/* -------------------------------------------------------------------------- */
/*  Ambient particles                                                         */
/* -------------------------------------------------------------------------- */

function Drift({ design, theme: t }: { design: Design; theme: ThemeOption }) {
  return <div className="pointer-events-none fixed inset-0 z-0 overflow-hidden" aria-hidden>
    {design.petals && Array.from({ length: design.animation === "full" ? 16 : 9 }, (_, i) => (
      <i key={`p${i}`} className="petal" style={{
        left: `${(i * 37) % 97}%`, width: 8 + (i % 3) * 3, height: 11 + (i % 4) * 3,
        animationDuration: `${9 + (i % 5) * 3}s`, animationDelay: `-${i * 2.2}s`, background: i % 4 ? t.accent : "#f4c8b8",
      }} />
    ))}
    {design.confetti && Array.from({ length: design.animation === "full" ? 24 : 12 }, (_, i) => (
      <i key={`c${i}`} className="confetti" style={{
        left: `${(i * 53) % 100}%`, background: [t.accent, t.ink, "#f4c8b8", "#e2c184"][i % 4],
        animationDuration: `${7 + (i % 6)}s`, animationDelay: `-${i * 1.4}s`, borderRadius: i % 3 ? 2 : 999,
      }} />
    ))}
  </div>;
}

/* Re-exported for pages that want to reuse the visual wrapper. */
export function CardShell({ children, className = "" }: { children: ReactNode; className?: string }) {
  return <div className={`min-h-screen bg-[#FFF9F5] ${className}`}>{children}</div>;
}
