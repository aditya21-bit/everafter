import { Schema, model, Types } from "mongoose";

const userSchema = new Schema({
  name: { type: String, required: true, trim: true, maxlength: 80 },
  email: { type: String, required: true, unique: true, lowercase: true, trim: true },
  passwordHash: { type: String, select: false },
  googleId: { type: String, sparse: true, unique: true },
  avatarUrl: { type: String, default: "" },
  emailVerified: { type: Boolean, default: false },
  verifyCodeHash: { type: String, select: false },
  verifyExpiresAt: { type: Date, select: false },
  resetCodeHash: { type: String, select: false },
  resetExpiresAt: { type: Date, select: false },
}, { timestamps: true });
export const User = model("User", userSchema);

// The edit is metadata only: the original file is never overwritten, so a look
// can be changed or removed at any time. Cloudinary applies it to the display URL.
const photoEditSchema = new Schema({
  look: { type: String, enum: ["original", "golden", "warm", "soft", "film", "bw", "sepia", "dreamy", "vintage"], default: "original" },
  frame: { type: String, enum: ["none", "polaroid", "postcard", "taped", "rounded", "filmstrip"], default: "none" },
  captionStyle: { type: String, enum: ["none", "handwritten", "label"], default: "handwritten" },
  rotation: { type: Number, enum: [0, 90, 180, 270], default: 0 },
  vignette: { type: Boolean, default: false },
  grain: { type: Boolean, default: false },
}, { _id: false });

// Memories and photos are EMBEDDED: they are always read with the card, capped at 30,
// and reordering is one atomic document update. A separate collection would add joins for no gain.
const photoSchema = new Schema({
  publicId: { type: String, required: true },      // Cloudinary id, used for deletes
  url: { type: String, required: true },
  caption: { type: String, maxlength: 200, default: "" },
  date: { type: String, maxlength: 40, default: "" },
  location: { type: String, maxlength: 80, default: "" },
  sticker: { type: String, maxlength: 16, default: "" },
  edit: { type: photoEditSchema, default: () => ({}) },
  width: Number, height: Number,
}, { _id: true });

const memorySchema = new Schema({
  title: { type: String, maxlength: 100, default: "" },
  description: { type: String, maxlength: 600, default: "" },
  memoryDate: { type: String, maxlength: 40, default: "" },
  location: { type: String, maxlength: 80, default: "" },
  photoId: { type: Types.ObjectId },
}, { _id: true }); // array order IS displayOrder

const cardSchema = new Schema({
  creatorId: { type: Types.ObjectId, ref: "User", required: true, index: true },
  slug: { type: String, required: true, unique: true },
  occasion: { type: String, required: true },
  creatorName: { type: String, required: true, maxlength: 60 },
  recipientName: { type: String, required: true, maxlength: 60 },
  title: { type: String, maxlength: 120, default: "" },
  dedication: { type: String, maxlength: 200, default: "" },
  coverPhotoId: Types.ObjectId,
  startDate: String,            // "YYYY-MM-DD" kept as a plain date: no timezone drift
  celebrationDate: String,
  letter: { body: { type: String, maxlength: 6000, default: "" }, signature: { type: String, maxlength: 60, default: "" }, font: { type: String, default: "serif" } },
  closingMessage: { type: String, maxlength: 200, default: "" },
  greeting: {
    eyebrow: { type: String, maxlength: 40, default: "" },
    headline: { type: String, maxlength: 120, default: "" },
    subtitle: { type: String, maxlength: 200, default: "" },
    sticker: { type: String, maxlength: 16, default: "" },
    showCountdown: { type: Boolean, default: true },
    reveal: { type: String, enum: ["none", "envelope", "curtain", "petals"], default: "envelope" },
  },
  gift: {
    enabled: { type: Boolean, default: false },
    title: { type: String, maxlength: 80, default: "" },
    message: { type: String, maxlength: 800, default: "" },
    emoji: { type: String, maxlength: 16, default: "🎁" },
  },
  photos: { type: [photoSchema], validate: (v: unknown[]) => v.length <= 30 },
  memories: { type: [memorySchema], validate: (v: unknown[]) => v.length <= 40 },
  design: {
    theme: { type: String, default: "romantic-pink" }, layout: { type: String, default: "editorial" },
    galleryStyle: { type: String, default: "masonry" }, fontPair: String, colors: { type: Map, of: String },
    animation: { type: String, enum: ["off", "subtle", "full"], default: "subtle" },
    sections: { type: [String], default: ["greeting", "gallery", "timeline", "letter", "final"] },
    petals: { type: Boolean, default: true }, confetti: { type: Boolean, default: false },
    decor: {
      tape: { type: String, enum: ["none", "washi-pink", "washi-gold", "lace", "hearts"], default: "washi-pink" },
      corners: { type: String, enum: ["soft", "deckle", "scallop"], default: "soft" },
      paper: { type: String, enum: ["none", "linen", "rice", "watercolor"], default: "none" },
      stickers: { type: [String], default: [], validate: (v: string[]) => v.length <= 12 && v.every(s => s.length <= 16) },
      seal: { type: Boolean, default: true },
    },
  },
  music: { trackId: String, volume: { type: Number, min: 0, max: 1, default: 0.5 } },
  privacy: {
    mode: { type: String, enum: ["unlisted", "password"], default: "unlisted" },
    passwordHash: { type: String, select: false },
    guestbook: { type: Boolean, default: false },
    expiresAt: Date,
  },
  status: { type: String, enum: ["draft", "published", "unpublished"], default: "draft", index: true },
}, { timestamps: true });
export const Card = model("Card", cardSchema);

// The guestbook is UNBOUNDED, so it lives in its own collection. Entries are
// soft-hidden for moderation and never expose the visitor's session or IP.
const guestbookSchema = new Schema({
  cardId: { type: Types.ObjectId, ref: "Card", required: true, index: true },
  name: { type: String, maxlength: 60, default: "Someone who loves you" },
  message: { type: String, required: true, maxlength: 500 },
  emoji: { type: String, maxlength: 8, default: "💌" },
  hidden: { type: Boolean, default: false },
  visitorKey: { type: String, required: true },      // salted hash, never the raw session id
}, { timestamps: true });
guestbookSchema.index({ cardId: 1, createdAt: -1 });
export const Guestbook = model("Guestbook", guestbookSchema);

// One reaction per visitor per card. Switching a reaction updates the same row,
// so the counts cannot be inflated by repeated taps.
const reactionSchema = new Schema({
  cardId: { type: Types.ObjectId, ref: "Card", required: true, index: true },
  kind: { type: String, enum: ["love", "smile", "tears", "wow", "hug"], required: true },
  visitorKey: { type: String, required: true },
}, { timestamps: true });
reactionSchema.index({ cardId: 1, visitorKey: 1 }, { unique: true });
export const Reaction = model("Reaction", reactionSchema);
