import { Router } from "express";
import bcrypt from "bcryptjs";
import rateLimit from "express-rate-limit";
import { Card, Guestbook } from "./models.js";
import { guestbookInput, reactionInput, unlockInput } from "./schemas.js";
import { limitHandler, validate, wrap } from "./middleware.js";
import { photoDisplayUrl } from "./uploads.js";
import { currentVisitorKey, reactionSummary, toggleReaction, visitorKey } from "./interactions.js";
import { OCCASIONS, THEMES } from "./presets.js";
const r = Router();
r.use((_q, res, next) => { res.set("X-Robots-Tag", "noindex, nofollow, noarchive"); res.set("Cache-Control", "private, no-store"); next(); });

const gone = (res: any) => res.status(404).json({ error: "This card isn’t available." }); // same reply for missing, unpublished and expired
const live = (c: any) => c && c.status === "published" && !(c.privacy.expiresAt && c.privacy.expiresAt < new Date());
const unlocked = (req: any, c: any) => c.privacy.mode !== "password" || Boolean(req.session.unlocked?.includes(c.slug));
const load = (slug: string) => Card.findOne({ slug }).select("+privacy.passwordHash");

const photoView = (p: any) => {
  const o = p.toObject ? p.toObject() : p;
  return {
    id: o._id, url: o.url, displayUrl: photoDisplayUrl(o), caption: o.caption, date: o.date,
    location: o.location, width: o.width, height: o.height, sticker: o.sticker ?? "", edit: o.edit ?? {},
  };
};

/** Only called after the server has checked liveness and the password. */
async function buildCard(c: any, req: any) {
  const key = currentVisitorKey(req, c.slug);
  const [reactions, guestbookCount] = await Promise.all([
    reactionSummary(c._id, key),
    c.privacy.guestbook ? Guestbook.countDocuments({ cardId: c._id, hidden: false }) : 0,
  ]);
  const design = c.design?.toObject?.({ flattenMaps: true }) ?? {};
  const photos = c.photos.map(photoView);
  const cover = photos.find((p: any) => String(p.id) === String(c.coverPhotoId)) ?? photos[0] ?? null;
  const gift = c.gift?.toObject?.() ?? {};
  const occasion = OCCASIONS.find(o => o.id === c.occasion) ?? null;
  const theme = THEMES.find(t => t.id === design.theme) ?? THEMES[0];
  return {
    slug: c.slug, occasion: c.occasion, occasionMeta: occasion, theme,
    creatorName: c.creatorName, recipientName: c.recipientName,
    title: c.title, dedication: c.dedication, startDate: c.startDate, celebrationDate: c.celebrationDate,
    letter: c.letter, greeting: c.greeting?.toObject?.() ?? {}, closingMessage: c.closingMessage,
    gift: gift.enabled ? { enabled: true, title: gift.title ?? "", message: gift.message ?? "", emoji: gift.emoji || "🎁" } : { enabled: false },
    design: {
      ...design,
      decor: { tape: "washi-pink", corners: "soft", paper: "none", stickers: [], seal: true, ...(design.decor ?? {}) },
    },
    music: c.music, guestbook: c.privacy.guestbook, guestbookCount,
    coverPhotoId: c.coverPhotoId, coverPhoto: cover,
    photos, memories: c.memories.map((m: any) => m.toObject?.() ?? m),
    reactions,
  };
}

r.get("/:slug/meta", wrap(async (req, res) => {   // powers WhatsApp/Open Graph previews; never leaks locked content
  const c: any = await load(req.params.slug); if (!live(c)) return gone(res);
  const locked = c.privacy.mode === "password";
  const cover: any = c.photos.find((p: any) => String(p._id) === String(c.coverPhotoId)) ?? c.photos[0];
  res.json({
    title: locked ? "A surprise is waiting for you" : c.title || `A card for ${c.recipientName}`,
    description: locked ? "Open the link and enter the password." : c.dedication || `A card for ${c.recipientName}`,
    image: locked || !cover ? null : photoDisplayUrl(cover, 1200), locked, theme: c.design?.theme ?? "romantic-pink",
  });
}));
r.get("/:slug", wrap(async (req, res) => {
  const c: any = await load(req.params.slug); if (!live(c)) return gone(res);
  if (!unlocked(req, c)) return res.status(401).json({ locked: true, error: "Password required." });
  res.json(await buildCard(c, req));                // content is only sent after the SERVER has checked access
}));
r.post("/:slug/unlock", rateLimit({ windowMs: 10 * 60_000, limit: 10, standardHeaders: true, handler: limitHandler }), validate(unlockInput), wrap(async (req, res) => {
  const c: any = await load(req.params.slug); if (!live(c) || !c.privacy.passwordHash) return gone(res);
  if (!(await bcrypt.compare(req.body.password, c.privacy.passwordHash))) return res.status(401).json({ error: "That password isn’t right." });
  req.session.unlocked = [...new Set([...(req.session.unlocked ?? []), c.slug])];
  res.json({ ok: true, token: req.sessionID });     // lets a cross-site client keep the unlocked state
}));

r.get("/:slug/guestbook", wrap(async (req, res) => {
  const c: any = await load(req.params.slug); if (!live(c)) return gone(res);
  if (!unlocked(req, c)) return res.status(401).json({ locked: true, error: "Password required." });
  if (!c.privacy.guestbook) return res.json({ enabled: false, items: [], total: 0, page: 1, pages: 0 });
  const page = Math.max(1, +(req.query.page ?? 1) || 1), limit = 20;
  const [items, total] = await Promise.all([
    Guestbook.find({ cardId: c._id, hidden: { $ne: true } }).select("name message emoji createdAt").sort({ createdAt: -1 }).skip((page - 1) * limit).limit(limit).lean(),
    Guestbook.countDocuments({ cardId: c._id, hidden: { $ne: true } }),
  ]);
  res.json({ enabled: true, items, total, page, pages: Math.ceil(total / limit) });
}));
r.post("/:slug/guestbook", rateLimit({ windowMs: 10 * 60_000, limit: 8, keyGenerator: q => q.session.visitorId ?? q.ip ?? "x", handler: limitHandler }), validate(guestbookInput), wrap(async (req, res) => {
  const c: any = await load(req.params.slug); if (!live(c)) return gone(res);
  if (!unlocked(req, c)) return res.status(401).json({ locked: true, error: "Password required." });
  if (!c.privacy.guestbook) return res.status(403).json({ error: "The guestbook is closed for this card." });
  if (await Guestbook.countDocuments({ cardId: c._id }) >= 500) return res.status(429).json({ error: "This guestbook is full of love. Try again later." });
  const entry = await Guestbook.create({
    cardId: c._id, visitorKey: visitorKey(req, c.slug), name: req.body.name || "Someone who loves you",
    message: req.body.message, emoji: req.body.emoji || "💌",
  });
  res.status(201).json({ id: entry._id, name: entry.name, message: entry.message, emoji: entry.emoji, createdAt: entry.createdAt, token: req.sessionID });
}));

const reactionLimiter = rateLimit({ windowMs: 60_000, limit: 60, keyGenerator: q => q.session.visitorId ?? q.ip ?? "x", handler: limitHandler });
r.post("/:slug/reactions", reactionLimiter, validate(reactionInput), wrap(async (req, res) => {
  const c: any = await load(req.params.slug); if (!live(c)) return gone(res);
  if (!unlocked(req, c)) return res.status(401).json({ locked: true, error: "Password required." });
  res.json({ ...(await toggleReaction(c._id, visitorKey(req, c.slug), req.body.kind)), token: req.sessionID });
}));
export default r;
