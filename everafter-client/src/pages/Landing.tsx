import { useState } from "react";
import { Link } from "react-router-dom";
import {
  ArrowRight, Camera, Gift, Heart, ImageIcon, LockKeyhole, Mail, MessageSquareHeart,
  Music2, QrCode, Sparkles, Star, Users,
} from "lucide-react";
import { useAuth } from "../auth";
import { THEMES } from "../theme";

const FEATURES = [
  { Icon: Camera, title: "A photo studio, not a grid", text: "Nine looks, six frames, grain, vignette and stickers. Your photos stay original — every edit is applied to the display copy." },
  { Icon: Mail, title: "A letter that feels handwritten", text: "Write in a serif, a soft script or clean sans. Add a signature, a closing line, and let it breathe on real paper." },
  { Icon: MessageSquareHeart, title: "A guestbook full of love", text: "Visitors leave notes and reactions. You can hide or delete anything, and nobody has to make an account." },
  { Icon: LockKeyhole, title: "Privacy with a password", text: "Share by secret link, add a password, or let the link expire on a date. Search engines are always kept out." },
  { Icon: Music2, title: "Ambient music, synthesised", text: "Choose a tiny mood — music box, twilight, seaside. It plays softly in the browser, with no audio files or third parties." },
  { Icon: QrCode, title: "A link, QR and keepsake", text: "Copy the link, send it on WhatsApp, or print the QR and tuck it inside a real card." },
];

const STEPS = [
  { n: "01", title: "Tell us who it's for", text: "Pick an occasion, their name, and the date you're counting toward." },
  { n: "02", title: "Fill it with your people", text: "Photos, small memories, a letter, and one more thing you've been meaning to say." },
  { n: "03", title: "Send a little forever", text: "Publish, copy the secret link, and watch the guestbook fill up." },
];

const HERO_SAMPLES = [
  {
    id: "birthday",
    pill: "🎂 Birthday",
    badge: "Birthday · 2026",
    headline: <>Another year<br />of you.</>,
    forName: "For Meera",
    quote: "“The kitchen at midnight, two spoons, and the worst joke I've ever loved.”",
    grad: "linear-gradient(135deg, #e8aab6, #c97f91 55%, #6f3d4c)",
    accent: "#722F37",
    paper: "#ffffff",
    ink: "#43262d",
    emoji: "💌",
  },
  {
    id: "anniversary",
    pill: "🌙 Midnight",
    badge: "Anniversary · 3 yrs",
    headline: <>Still my<br />favourite.</>,
    forName: "For Aarav",
    quote: "“Three years, four apartments, and I still save you the last bite.”",
    grad: "linear-gradient(135deg, #27345a, #1d2645 55%, #11162b)",
    accent: "#9aa9d6",
    paper: "#192038",
    ink: "#eef1ff",
    emoji: "✨",
  },
  {
    id: "golden",
    pill: "🌅 Golden",
    badge: "Just because",
    headline: <>You make<br />days bright.</>,
    forName: "For Nisha",
    quote: "“Every road trip playlist still reminds me of that summer.”",
    grad: "linear-gradient(135deg, #e5aa6b, #c07a3e 55%, #6e3d19)",
    accent: "#b5692c",
    paper: "#fffdf8",
    ink: "#3a2718",
    emoji: "🌻",
  },
] as const;

export default function Landing() {
  const { user } = useAuth();
  const [sampleIdx, setSampleIdx] = useState(0);
  const [tapCount, setTapCount] = useState(6);
  const [popKey, setPopKey] = useState(0);
  const [tilt, setTilt] = useState({ x: 0, y: 0 });
  const sample = HERO_SAMPLES[sampleIdx];
  const isDark = sample.id === "anniversary";
  return (
    <div className="min-h-screen overflow-x-hidden bg-[#FFF9F5]">
      <header className="sticky top-0 z-40 border-b border-[#EADCCF]/60 bg-[#FFF9F5]/85 backdrop-blur-xl">
        <div className="mx-auto flex max-w-6xl items-center gap-3 px-5 py-3.5">
          <Link to="/" className="mr-auto flex items-center gap-2.5">
            <span className="grid h-9 w-9 place-items-center rounded-full bg-[#722F37] font-display text-xl text-white shadow-lg">E</span>
            <span className="font-display text-2xl tracking-tight text-[#722F37]">EverAfter</span>
          </Link>
          <nav className="hidden items-center gap-6 text-sm opacity-70 md:flex" aria-label="Main">
            <a href="#how" className="hover:opacity-100">How it works</a>
            <a href="#features" className="hover:opacity-100">Features</a>
            <a href="#themes" className="hover:opacity-100">Themes</a>
          </nav>
          {user ? <Link to="/dashboard" className="btn btn-sm">Dashboard</Link> : <>
            <Link to="/login" className="inline-flex min-h-10 items-center rounded-full px-3 text-sm font-medium hover:bg-black/5 sm:px-4">Sign in</Link>
            <Link to="/register" className="btn btn-sm">Start a card</Link>
          </>}
        </div>
      </header>

      <main>
        <section className="relative mx-auto max-w-6xl px-5 pb-16 pt-10 sm:pt-20 lg:pb-28">
          <div className="pointer-events-none absolute -left-40 top-10 h-96 w-96 rounded-full bg-[#F5C6D0]/50 blur-3xl" />
          <div className="pointer-events-none absolute -right-32 top-32 h-[28rem] w-[28rem] rounded-full bg-[#EADCCF]/70 blur-3xl" />
          <div className="relative grid items-center gap-10 lg:grid-cols-[1.05fr_.95fr] lg:gap-14">
            <div className="fade-up">
              <p className="inline-flex items-center gap-2 rounded-full border border-[#EADCCF] bg-white/70 px-3.5 py-1.5 text-xs font-medium tracking-wide text-[#722F37] backdrop-blur"><Sparkles size={14} /> The internet's softest celebration card</p>
              <h1 className="mt-5 max-w-[12ch] text-[clamp(3.2rem,8vw,6.4rem)] leading-[0.9] tracking-[-0.035em] text-[#43262d]">
                Your story.<br /><span className="italic text-[#722F37]">Your forever.</span>
              </h1>
              <p className="mt-6 max-w-lg text-lg leading-8 text-[#43262d]/70">Turn a few favourite photos and the thing you've been meaning to say into a beautiful digital gift. Letters, memories, a guestbook, and a little music — all in one link.</p>
              <div className="mt-8 flex flex-wrap items-center gap-3">
                <Link to={user ? "/cards/new" : "/register"} className="btn btn-shimmer">Create your memory card <ArrowRight size={18} /></Link>
                <a href="#how" className="btn btn-alt">See how it works</a>
              </div>
              <div className="mt-7 flex flex-wrap items-center gap-x-5 gap-y-2 text-xs text-[#43262d]/55">
                <span className="inline-flex items-center gap-1.5"><Heart size={13} className="text-[#d97b93]" /> No account needed to receive</span>
                <span className="inline-flex items-center gap-1.5"><LockKeyhole size={13} /> Private by design</span>
                <span className="inline-flex items-center gap-1.5"><Star size={13} /> Free to start</span>
              </div>
            </div>

            <div className="relative mx-auto w-full max-w-[420px]">
              <div className="mb-4 flex flex-wrap justify-center gap-1.5 lg:justify-start" role="group" aria-label="Try card moods">
                {HERO_SAMPLES.map((s, idx) => (
                  <button
                    key={s.id}
                    type="button"
                    onClick={() => setSampleIdx(idx)}
                    aria-pressed={sampleIdx === idx}
                    className={`chip !min-h-8 text-xs ${sampleIdx === idx ? "is-on" : ""}`}
                  >
                    {s.pill}
                  </button>
                ))}
              </div>
              <div
                className="relative"
                onMouseMove={(e) => {
                  const r = e.currentTarget.getBoundingClientRect();
                  const x = ((e.clientY - r.top) / r.height - 0.5) * -10;
                  const y = ((e.clientX - r.left) / r.width - 0.5) * 12;
                  setTilt({ x, y });
                }}
                onMouseLeave={() => setTilt({ x: 0, y: 0 })}
                style={{ perspective: "1100px" }}
              >
                <div className="pointer-events-none absolute -inset-6 rounded-[40px] opacity-40 blur-3xl transition-all duration-700" style={{ background: sample.grad }} aria-hidden />
                <div className="absolute inset-x-6 top-8 h-[92%] rotate-[5deg] rounded-[30px] bg-[#f0d8db] shadow-2xl transition-colors duration-500" />
                <div className="absolute inset-x-3 top-4 h-[95%] -rotate-3 rounded-[30px] bg-[#f7e8df] shadow-xl transition-colors duration-500" />
                <div
                  className="relative rotate-1 overflow-hidden rounded-[30px] border border-[#EADCCF] shadow-[0_40px_100px_-40px_rgba(67,38,45,.55)] transition-transform duration-200 ease-out"
                  style={{ background: sample.paper, color: sample.ink, transform: `rotate(1deg) rotateX(${tilt.x}deg) rotateY(${tilt.y}deg)` }}
                >
                  <div className="relative h-[285px] overflow-hidden transition-all duration-500 sm:h-[300px]" style={{ background: sample.grad }}>
                    <div className="absolute inset-0 opacity-30" style={{ backgroundImage: "radial-gradient(rgba(255,255,255,.65) 1px, transparent 1px)", backgroundSize: "20px 20px" }} />
                    <div className="absolute -bottom-16 -left-10 h-44 w-44 rounded-full bg-white/20 blur-2xl" />
                    <div className="absolute right-5 top-5 rounded-full border border-white/30 bg-white/15 px-3 py-1.5 text-[10px] uppercase tracking-[0.22em] text-white backdrop-blur">{sample.badge}</div>
                    <p className="absolute left-6 top-20 font-display text-4xl leading-[0.95] text-white sm:top-24 sm:text-5xl">{sample.headline}</p>
                    <div className="absolute bottom-4 left-6 right-6 flex items-end justify-between">
                      <span className="text-xs uppercase tracking-[0.2em] text-white/75">{sample.forName}</span>
                      <button
                        type="button"
                        onClick={() => { setTapCount((c) => c + 1); setPopKey((k) => k + 1); }}
                        aria-label="Tap wax seal"
                        className="seal seal-pulse relative h-12 w-12 rotate-6 cursor-pointer rounded-full transition-transform active:scale-90"
                      >
                        {popKey > 0 && <span key={popKey} className="reaction-burst text-xl" aria-hidden>💗</span>}
                      </button>
                    </div>
                  </div>
                  <div className="space-y-3 p-5">
                    <div className="flex gap-2.5">
                      <div className="h-24 w-20 -rotate-3 overflow-hidden rounded-[5px] border-[5px] border-b-[14px] border-white bg-gradient-to-br from-[#f2d7c4] to-[#b98d76] shadow-lg" />
                      <div className="h-24 flex-1 rotate-1 overflow-hidden rounded-[5px] border-[5px] border-b-[14px] border-white bg-gradient-to-br from-[#dfe8dc] to-[#7f9a80] shadow-lg" />
                      <div className="h-24 w-16 -rotate-2 overflow-hidden rounded-[5px] border-[5px] border-b-[14px] border-white bg-gradient-to-br from-[#dedcf0] to-[#8d86b4] shadow-lg" />
                    </div>
                    <p className="font-display text-xl leading-snug opacity-90">{sample.quote}</p>
                    <div className="flex items-center justify-between border-t pt-3" style={{ borderColor: isDark ? "rgba(255,255,255,.12)" : "#EADCCF" }}>
                      <span className="text-[10px] uppercase tracking-[0.2em] opacity-55">Made with love, always</span>
                      <button
                        type="button"
                        onClick={() => { setTapCount((c) => c + 1); setPopKey((k) => k + 1); }}
                        className="flex items-center gap-1 rounded-full px-2 py-0.5 text-sm transition hover:bg-black/5 active:scale-95"
                        aria-label="React to sample card"
                      >
                        💗 😊 🥹
                      </button>
                    </div>
                  </div>
                </div>
                <span className="float-slow absolute -right-3 -top-6 grid h-16 w-16 rotate-6 place-items-center rounded-full border border-[#EADCCF] bg-white text-3xl shadow-xl" aria-hidden>{sample.emoji}</span>
                <span className="absolute -bottom-5 -left-2 rounded-2xl border border-[#EADCCF] bg-white px-4 py-2.5 text-xs text-[#43262d] shadow-xl" aria-hidden><span className="font-semibold text-[#722F37]">{tapCount} notes</span> & reactions</span>
              </div>
            </div>
          </div>
        </section>

        <section id="how" className="border-y border-[#EADCCF]/70 bg-[#FFFDF8]">
          <div className="mx-auto max-w-6xl px-5 py-16 sm:py-20">
            <div className="flex flex-wrap items-end justify-between gap-4"><div><p className="eyebrow text-[#b96a4b]">The whole thing</p><h2 className="mt-2 text-4xl sm:text-5xl">Ten minutes to something they'll keep</h2></div><p className="max-w-sm text-sm leading-6 opacity-60">No templates that look like everyone else's. You choose the paper, the words, the motion and the music.</p></div>
            <ol className="mt-10 grid gap-6 md:grid-cols-3">
              {STEPS.map((s) => <li key={s.n} className="relative rounded-2xl border border-[#EADCCF] bg-white p-6"><span className="font-display text-5xl text-[#F5C6D0]">{s.n}</span><h3 className="mt-3 text-2xl leading-tight">{s.title}</h3><p className="mt-2 text-sm leading-6 opacity-65">{s.text}</p></li>)}
            </ol>
          </div>
        </section>

        <section id="features" className="mx-auto max-w-6xl px-5 py-16 sm:py-24">
          <div className="mx-auto max-w-2xl text-center"><p className="eyebrow text-[#b96a4b]">Made with care</p><h2 className="mt-2 text-4xl sm:text-5xl">Not a slideshow. A keepsake.</h2><p className="mt-3 text-base leading-7 opacity-65">Every detail is designed to feel like something someone made by hand — because you did.</p></div>
          <div className="mt-11 grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
            {FEATURES.map(({ Icon, title, text }) => <article key={title} className="group rounded-2xl border border-[#EADCCF]/80 bg-white p-5 transition hover:-translate-y-1 hover:shadow-[0_24px_60px_-38px_rgba(67,38,45,.4)]">
              <span className="grid h-11 w-11 place-items-center rounded-xl bg-[#F5C6D0]/35 text-[#722F37] transition group-hover:bg-[#722F37] group-hover:text-white"><Icon size={20} /></span>
              <h3 className="mt-4 text-xl leading-tight">{title}</h3><p className="mt-2 text-sm leading-6 opacity-65">{text}</p>
            </article>)}
          </div>
        </section>

        <section id="themes" className="border-y border-[#EADCCF]/70 bg-[#FFFDF8]">
          <div className="mx-auto max-w-6xl px-5 py-16 sm:py-20">
            <div className="flex flex-wrap items-end justify-between gap-4"><div><p className="eyebrow text-[#b96a4b]">A palette for every feeling</p><h2 className="mt-2 text-4xl sm:text-5xl">Eight quiet moods</h2></div><p className="max-w-sm text-sm leading-6 opacity-60">From blush and ivory to midnight blue. Each theme changes the paper, ink and accent together.</p></div>
            <div className="mt-8 grid grid-cols-2 gap-3 sm:grid-cols-4">
              {Object.values(THEMES).map((t) => <div key={t.id} className="rounded-2xl border border-black/5 p-4 shadow-sm" style={{ background: t.paper, color: t.ink }}>
                <div className="flex items-center gap-1.5"><span className="h-5 w-5 rounded-full" style={{ background: t.accent }} /><span className="h-5 w-5 rounded-full" style={{ background: t.ink }} /><span className="h-5 w-5 rounded-full border" style={{ borderColor: `${t.ink}33` }} /></div>
                <p className="mt-3 font-display text-lg leading-tight">{t.name}</p><p className="mt-1 text-[11px] leading-4 opacity-55">{t.note}</p>
              </div>)}
            </div>
          </div>
        </section>

        <section className="mx-auto max-w-6xl px-5 py-16 sm:py-24">
          <div className="grid items-center gap-8 rounded-[32px] border border-[#EADCCF] bg-gradient-to-br from-[#FFFDF8] to-[#F8E9E4] p-7 sm:p-12 lg:grid-cols-[1.2fr_.8fr]">
            <div><p className="eyebrow text-[#b96a4b]">For birthdays, anniversaries, and ordinary Tuesdays</p><h2 className="mt-2 max-w-xl text-4xl leading-tight sm:text-5xl">Some things are too big for a text message.</h2><p className="mt-4 max-w-lg text-base leading-7 opacity-65">Make a card for the people who show up. A birthday, a wedding, a new baby, a goodbye, or no occasion at all.</p>
              <div className="mt-7 flex flex-wrap gap-3"><Link to={user ? "/cards/new" : "/register"} className="btn">Start your card <ArrowRight size={17} /></Link><Link to="/login" className="btn btn-alt">I have an account</Link></div>
            </div>
            <div className="grid grid-cols-4 gap-2 text-center text-2xl" aria-hidden>
              {["🎂", "💞", "💍", "💌", "🌷", "🎓", "🫶", "🪔", "🎄", "🍼", "✨", "🕯️"].map((e) => <span key={e} className="grid aspect-square place-items-center rounded-2xl border border-[#EADCCF]/70 bg-white/70">{e}</span>)}
            </div>
          </div>
        </section>
      </main>

      <footer className="border-t border-[#EADCCF]/70 bg-[#FFFDF8]">
        <div className="mx-auto flex max-w-6xl flex-wrap items-center gap-3 px-5 py-7 text-sm">
          <span className="mr-auto flex items-center gap-2 font-display text-xl text-[#722F37]"><span className="grid h-7 w-7 place-items-center rounded-full bg-[#722F37] text-sm text-white">E</span>EverAfter</span>
          <span className="opacity-45">Made for the people who keep us.</span>
          <span className="flex items-center gap-1.5 opacity-45"><Users size={13} /> Guestbooks · <Gift size={13} /> Gifts · <ImageIcon size={13} /> Photos</span>
        </div>
      </footer>
    </div>
  );
}
