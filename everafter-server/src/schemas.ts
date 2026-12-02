import { z } from "zod";
const day = z.string().regex(/^\d{4}-\d{2}-\d{2}$/).optional();
const email = z.string().trim().toLowerCase().email().max(254);
export const registerSchema = z.object({ name: z.string().trim().min(1).max(80), email, password: z.string().min(10).max(128) });
export const loginSchema = z.object({ email, password: z.string().min(1).max(128) });
export const googleSchema = z.object({ credential: z.string().min(10).max(4096) });
export const verifyCodeSchema = z.object({ code: z.string().trim().regex(/^\d{6}$/, "Enter the 6-digit code.") });
export const forgotSchema = z.object({ email });
export const resetSchema = z.object({
  email,
  code: z.string().trim().regex(/^\d{6}$/, "Enter the 6-digit code."),
  password: z.string().min(10).max(128),
});
const objectId = z.string().regex(/^[a-f\d]{24}$/i);
const look = z.enum(["original", "golden", "warm", "soft", "film", "bw", "sepia", "dreamy", "vintage"]);
const frame = z.enum(["none", "polaroid", "postcard", "taped", "rounded", "filmstrip"]);

export const photoEdit = z.object({
  look: look.optional(),
  frame: frame.optional(),
  captionStyle: z.enum(["none", "handwritten", "label"]).optional(),
  rotation: z.union([z.literal(0), z.literal(90), z.literal(180), z.literal(270)]).optional(),
  vignette: z.boolean().optional(),
  grain: z.boolean().optional(),
}).strict();

export const cardInput = z.object({
  occasion: z.string().max(40), creatorName: z.string().trim().min(1).max(60), recipientName: z.string().trim().min(1).max(60),
  title: z.string().max(120).optional(), dedication: z.string().max(200).optional(),
  coverPhotoId: objectId.optional(), startDate: day, celebrationDate: day,
  letter: z.object({ body: z.string().max(6000), signature: z.string().max(60).optional(), font: z.enum(["serif", "handwritten", "sans"]).optional() }).optional(),
  closingMessage: z.string().max(200).optional(),
  greeting: z.object({
    eyebrow: z.string().max(40).optional(), headline: z.string().max(120).optional(),
    subtitle: z.string().max(200).optional(), sticker: z.string().max(16).optional(),
    showCountdown: z.boolean().optional(), reveal: z.enum(["none", "envelope", "curtain", "petals"]).optional(),
  }).partial().optional(),
  gift: z.object({
    enabled: z.boolean().optional(), title: z.string().max(80).optional(),
    message: z.string().max(800).optional(), emoji: z.string().max(16).optional(),
  }).partial().optional(),
  memories: z.array(z.object({ title: z.string().max(100), description: z.string().max(600), memoryDate: z.string().max(40).optional(), location: z.string().max(80).optional(), photoId: objectId.optional() })).max(40).optional(),
  design: z.object({
    theme: z.string().max(40), layout: z.string().max(40), galleryStyle: z.string().max(40),
    animation: z.enum(["off", "subtle", "full"]), petals: z.boolean(), confetti: z.boolean(),
    sections: z.array(z.string().max(20)).max(10), fontPair: z.string().max(40).optional(),
    colors: z.record(z.string().max(40)).optional(),
    decor: z.object({
      tape: z.enum(["none", "washi-pink", "washi-gold", "lace", "hearts"]).optional(),
      corners: z.enum(["soft", "deckle", "scallop"]).optional(),
      paper: z.enum(["none", "linen", "rice", "watercolor"]).optional(),
      stickers: z.array(z.string().max(16)).max(12).optional(), seal: z.boolean().optional(),
    }).partial().optional(),
  }).partial().optional(),
  music: z.object({ trackId: z.string().max(40).optional(), volume: z.number().min(0).max(1).optional() }).optional(),
}).strict();
export const photoOrder = z.object({ order: z.array(objectId).max(30) });
export const coverInput = z.object({ photoId: objectId });
export const photoMeta = z.object({
  caption: z.string().max(200).optional(), date: z.string().max(40).optional(),
  location: z.string().max(80).optional(), sticker: z.string().max(16).optional(),
  edit: photoEdit.optional(),
}).strict();
export const privacyInput = z.object({
  mode: z.enum(["unlisted", "password"]), password: z.string().min(6).max(64).optional(),
  guestbook: z.boolean().optional(), expiresAt: z.string().datetime().nullable().optional(), confirmExpiry: z.boolean().optional(),
});
export const unlockInput = z.object({ password: z.string().max(64) });
export const guestbookInput = z.object({
  name: z.string().trim().max(60).optional(),
  message: z.string().trim().min(1, "Write a few words.").max(500),
  emoji: z.string().max(8).optional(),
});
export const guestbookFlag = z.object({ hidden: z.boolean() });
export const reactionInput = z.object({ kind: z.enum(["love", "smile", "tears", "wow", "hug"]) });
