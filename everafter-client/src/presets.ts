import { useEffect, useState } from "react";
import { api } from "./api";
import type { DesignOptions, OccasionPreset, Preset, StickerGroup } from "./types";
import { OCCASION_EMOJI, OCCASION_LABELS } from "./theme";

let cached: Promise<DesignOptions> | null = null;

/** One request per session: the design vocabulary rarely changes. */
export const loadDesignOptions = () =>
  cached ??= api.get<DesignOptions>("/design/options").catch((e) => { cached = null; throw e; });

export function useDesignOptions() {
  const [options, setOptions] = useState<DesignOptions | null>(null);
  const [error, setError] = useState("");
  useEffect(() => {
    let alive = true;
    loadDesignOptions()
      .then((o) => { if (alive) setOptions(o); })
      .catch((e) => { if (alive) setError(e?.message ?? "Could not load design options."); });
    return () => { alive = false; };
  }, []);
  return { options, error };
}

export const allStickers = (options: DesignOptions | null) =>
  (options?.stickers ?? []).flatMap((g) => g.items);

/* Local fallbacks keep the editor usable if the options request is slow or fails. */
export const FALLBACK_OCCASIONS: OccasionPreset[] = Object.entries(OCCASION_LABELS).map(([id, label]) => ({
  id, label, emoji: OCCASION_EMOJI[id] ?? "✨", note: "",
}));

const fallback = (id: string, name: string, note = ""): Preset => ({ id, name, note });
export const FALLBACK_LOOKS = [
  fallback("original", "True to you", "No filter, just the moment."),
  fallback("golden", "Golden hour", "Warm light and a little glow."),
  fallback("warm", "Softly warm", "A gentle hug of colour."),
  fallback("soft", "Cloud soft", "Airy, quiet and tender."),
  fallback("film", "Old film", "A roll of memories from 1998."),
  fallback("bw", "Just us", "Black and white, all feeling."),
  fallback("sepia", "Tea-stained", "Like a letter kept in a drawer."),
  fallback("dreamy", "Daydream", "Soft light with a faraway glow."),
  fallback("vintage", "Vintage soul", "Faded colour, warm shadows."),
];
export const FALLBACK_FRAMES = [
  fallback("none", "Bare", "Let the photo breathe."),
  fallback("polaroid", "Polaroid", "A thick cream border."),
  fallback("postcard", "Postcard", "A slim paper edge."),
  fallback("taped", "Taped in", "Scrapbook edges."),
  fallback("rounded", "Soft corners", "Rounded and modern."),
  fallback("filmstrip", "Filmstrip", "Dark cinematic edges."),
];
export const FALLBACK_LAYOUTS = [
  fallback("editorial", "Editorial"), fallback("storybook", "Storybook"),
  fallback("collage", "Collage"), fallback("minimal", "Minimal"),
];
export const FALLBACK_GALLERIES = [
  fallback("masonry", "Masonry"), fallback("grid", "Grid"), fallback("filmstrip", "Filmstrip"),
  fallback("scrapbook", "Scrapbook"), fallback("carousel", "Carousel"),
];
export const FALLBACK_REVEALS = [
  fallback("envelope", "Envelope"), fallback("curtain", "Curtain"), fallback("petals", "Petals"), fallback("none", "Straight in"),
];
export const FALLBACK_ANIMATIONS = [
  fallback("off", "Still"), fallback("subtle", "Subtle"), fallback("full", "Full celebration"),
];
export const FALLBACK_MUSIC = [
  fallback("none", "No music"), fallback("music-box", "Music box"), fallback("twilight", "Twilight"),
  fallback("seaside", "Seaside"), fallback("starlight", "Starlight"),
];
export const FALLBACK_FONTS = [
  fallback("serif", "Classic serif"), fallback("handwritten", "Handwritten"), fallback("sans", "Modern sans"),
];
export const FALLBACK_TAPES = [
  fallback("none", "No tape"), fallback("washi-pink", "Blush washi"), fallback("washi-gold", "Gold washi"),
  fallback("lace", "Lace"), fallback("hearts", "Heart tape"),
];
export const FALLBACK_CORNERS = [fallback("soft", "Soft"), fallback("deckle", "Deckle"), fallback("scallop", "Scallop")];
export const FALLBACK_PAPERS = [fallback("none", "Smooth"), fallback("linen", "Linen"), fallback("rice", "Rice paper"), fallback("watercolor", "Watercolour")];
export const FALLBACK_STICKERS: StickerGroup[] = [
  { id: "love", label: "Love", items: ["💗", "💌", "💐", "🫶", "💞", "🕊️", "💍", "🌹"] },
  { id: "celebration", label: "Celebration", items: ["🎉", "🎂", "🎈", "🥂", "✨", "🎁", "🎊", "🪔"] },
  { id: "nature", label: "Nature", items: ["🌻", "🌷", "🍃", "🌙", "⭐", "🌊", "🌿", "🍂"] },
  { id: "keepsake", label: "Keepsake", items: ["📷", "✉️", "🕰️", "🎞️", "📖", "🪶", "🧵", "🕯️"] },
  { id: "playful", label: "Playful", items: ["😊", "🥳", "😭", "🤍", "🫂", "🐾", "☕", "🍰"] },
];
