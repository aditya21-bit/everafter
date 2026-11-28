import { Router } from "express";
import {
  ANIMATIONS, DECOR, FONTS, FRAMES, GALLERY_STYLES, GIFT_IDEAS, GREETING_STARTERS,
  LAYOUTS, LETTER_PROMPTS, LOOKS, MEMORY_PROMPTS, MUSIC_TRACKS, OCCASIONS, REVEALS,
  STICKER_GROUPS, THEMES,
} from "./presets.js";

const r = Router();

/** Everything the card editor needs to stay on-brand. Public: no private data. */
r.get("/options", (_q, res) => res.json({
  occasions: OCCASIONS,
  themes: THEMES,
  looks: LOOKS.map(({ effects, ...look }) => look),   // effects are an implementation detail
  frames: FRAMES,
  layouts: LAYOUTS,
  galleryStyles: GALLERY_STYLES,
  reveals: REVEALS,
  animations: ANIMATIONS,
  music: MUSIC_TRACKS,
  fonts: FONTS,
  decor: DECOR,
  stickers: STICKER_GROUPS,
  starters: GREETING_STARTERS,
  prompts: { letter: LETTER_PROMPTS, memories: MEMORY_PROMPTS, gifts: GIFT_IDEAS },
}));

export default r;
