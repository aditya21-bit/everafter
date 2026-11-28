import type { ThemeOption } from "./types";

/** Mirrors the server's curated themes so first paint (and offline previews) are always on-brand. */
export const THEMES: Record<string, ThemeOption> = {
  "romantic-pink": { id: "romantic-pink", name: "Romantic pink", note: "Blush, ink and a little shimmer.", accent: "#d97b93", ink: "#43262d", paper: "#fff7f4", dark: false },
  "golden-hour": { id: "golden-hour", name: "Golden hour", note: "Sunlight on the last page of a letter.", accent: "#c08a3e", ink: "#3f2e1a", paper: "#fffaf0", dark: false },
  "sage-whisper": { id: "sage-whisper", name: "Sage whisper", note: "Quiet green, like a garden at dusk.", accent: "#75927a", ink: "#2f3a2f", paper: "#f7faf3", dark: false },
  "lavender-dream": { id: "lavender-dream", name: "Lavender dream", note: "Dusty violet and slow evenings.", accent: "#8e77b5", ink: "#332a44", paper: "#faf7ff", dark: false },
  "ocean-breeze": { id: "ocean-breeze", name: "Ocean breeze", note: "Sea glass, salt and open windows.", accent: "#4f8fa4", ink: "#1f3540", paper: "#f3fafc", dark: false },
  "terracotta-sunset": { id: "terracotta-sunset", name: "Terracotta sunset", note: "Clay, marigold and warm hands.", accent: "#b96a4b", ink: "#3d251d", paper: "#fff7f1", dark: false },
  "midnight-stars": { id: "midnight-stars", name: "Midnight stars", note: "For the memories that glow after dark.", accent: "#9aa9d6", ink: "#eef1ff", paper: "#151b30", dark: true },
  "ivory-classic": { id: "ivory-classic", name: "Ivory classic", note: "Cream paper and timeless ink.", accent: "#8a765d", ink: "#3a342c", paper: "#fdfaf3", dark: false },
};

export const themeFor = (id?: string): ThemeOption => THEMES[id ?? "romantic-pink"] ?? THEMES["romantic-pink"];

export const FONT_STACKS: Record<string, string> = {
  serif: "'Cormorant Garamond', Georgia, 'Times New Roman', serif",
  handwritten: "'Caveat', 'Segoe Script', cursive",
  sans: "'DM Sans', 'Helvetica Neue', Arial, sans-serif",
};

export const OCCASION_LABELS: Record<string, string> = {
  birthday: "Birthday", anniversary: "Anniversary", wedding: "Wedding", valentine: "Valentine's Day",
  "mothers-day": "Mother's Day", "fathers-day": "Father's Day", friendship: "Friendship",
  graduation: "Graduation", "new-baby": "New baby", congratulations: "Congratulations",
  "thank-you": "Thank you", "just-because": "Just because", diwali: "Diwali",
  "raksha-bandhan": "Raksha Bandhan", christmas: "Christmas", "in-memory": "In memory",
};

export const OCCASION_EMOJI: Record<string, string> = {
  birthday: "🎂", anniversary: "💞", wedding: "💍", valentine: "💌", "mothers-day": "🌷",
  "fathers-day": "🌿", friendship: "🫶", graduation: "🎓", "new-baby": "🍼",
  congratulations: "🎉", "thank-you": "🌻", "just-because": "✨", diwali: "🪔",
  "raksha-bandhan": "🧵", christmas: "🎄", "in-memory": "🕯️",
};

const GREETINGS: Record<string, string> = {
  birthday: "Happy birthday", anniversary: "Happy anniversary", wedding: "Congratulations",
  valentine: "Happy Valentine's Day", "mothers-day": "Happy Mother's Day", "fathers-day": "Happy Father's Day",
  friendship: "To my favourite person", graduation: "Congratulations", "new-baby": "Welcome, little one",
  congratulations: "Congratulations", "thank-you": "Thank you", "just-because": "Just because",
  diwali: "Happy Diwali", "raksha-bandhan": "Happy Raksha Bandhan", christmas: "Merry Christmas",
  "in-memory": "In loving memory",
};

export const greetingFor = (occasion?: string, recipient?: string) => {
  const g = GREETINGS[occasion ?? ""] ?? "For you";
  return recipient ? `${g}, ${recipient}` : g;
};

export interface Since {
  years: number;
  months: number;
  days: number;
  totalDays: number;
}

/** Whole years/months/days since a YYYY-MM-DD date, using the viewer's local calendar. */
export function since(iso?: string): Since | null {
  const m = iso?.match(/^(\d{4})-(\d{2})-(\d{2})$/);
  if (!m) return null;
  const [y, mo, d] = m.slice(1).map(Number);
  const now = new Date();
  const start = new Date(y, mo - 1, d);
  if (Number.isNaN(start.getTime()) || start > now) return null;
  let months = (now.getFullYear() - y) * 12 + now.getMonth() - (mo - 1);
  if (now.getDate() < d) months--;
  const today = new Date(now.getFullYear(), now.getMonth(), now.getDate());
  const totalDays = Math.round((today.getTime() - start.getTime()) / 864e5);
  return { years: Math.floor(months / 12), months, days: totalDays, totalDays };
}

export interface Countdown {
  days: number;
  hours: number;
  minutes: number;
  seconds: number;
  past: boolean;
  today: boolean;
}

/** Counts down to local midnight on a YYYY-MM-DD date. */
export function countdown(iso: string | undefined, now = new Date()): Countdown | null {
  const m = iso?.match(/^(\d{4})-(\d{2})-(\d{2})$/);
  if (!m) return null;
  const [y, mo, d] = m.slice(1).map(Number);
  const target = new Date(y, mo - 1, d);
  if (Number.isNaN(target.getTime())) return null;
  const diff = target.getTime() - now.getTime();
  const today = target.getFullYear() === now.getFullYear() && target.getMonth() === now.getMonth() && target.getDate() === now.getDate();
  if (diff <= 0) return { days: 0, hours: 0, minutes: 0, seconds: 0, past: !today, today };
  return {
    days: Math.floor(diff / 864e5),
    hours: Math.floor((diff % 864e5) / 36e5),
    minutes: Math.floor((diff % 36e5) / 6e4),
    seconds: Math.floor((diff % 6e4) / 1000),
    past: false,
    today: false,
  };
}

export const prettyDate = (iso?: string) => {
  const m = iso?.match(/^(\d{4})-(\d{2})-(\d{2})$/);
  if (!m) return "";
  const date = new Date(Number(m[1]), Number(m[2]) - 1, Number(m[3]));
  return date.toLocaleDateString(undefined, { day: "numeric", month: "long", year: "numeric" });
};

/** Normalises a card's partial design into the full shape the renderer expects. */
export const withDesignDefaults = (d?: Partial<import("./types").Design>): import("./types").Design => ({
  theme: "romantic-pink",
  layout: "editorial",
  galleryStyle: "masonry",
  animation: "subtle",
  sections: ["greeting", "gallery", "timeline", "letter", "final"],
  petals: true,
  confetti: false,
  ...d,
  decor: { tape: "washi-pink", corners: "soft", paper: "none", stickers: [], seal: true, ...(d?.decor ?? {}) },
});
