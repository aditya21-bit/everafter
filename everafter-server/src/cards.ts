import { Router } from "express";
import bcrypt from "bcryptjs";
import { Types } from "mongoose";
import { customAlphabet } from "nanoid";
import rateLimit from "express-rate-limit";
import { Card, Guestbook, Reaction } from "./models.js";
import { cardInput, coverInput, guestbookFlag, photoMeta, photoOrder, privacyInput } from "./schemas.js";
import { limitHandler, ownCard, requireAuth, validate, wrap } from "./middleware.js";
import { deleteFromCloudinary, photoDisplayUrl, sendToCloudinary, sniffImage, upload } from "./uploads.js";
import { reactionSummary } from "./interactions.js";
import { cardUrl } from "./links.js";
const slugId = customAlphabet("abcdefghijkmnpqrstuvwxyz23456789", 12); // unguessable, no look-alike chars
const r = Router();
r.use(requireAuth);
const summary = "slug occasion recipientName title status photos coverPhotoId createdAt updatedAt";

const photoView = (p: any, width?: number) => {
  const o = p.toObject ? p.toObject() : p;
  return { ...o, displayUrl: photoDisplayUrl(o, width) };
};

/** The owner editor gets the same transformed preview URLs as visitors. */
const cardView = (c: any) => {
  const o = c.toObject ? c.toObject() : c;
  // Never serialise the bcrypt hash, even to the owner who set it.
  const { passwordHash: _hash, ...privacy } = o.privacy ?? {};
  return {
    ...o,
    ...(o.privacy ? { privacy } : {}),
    photos: (o.photos ?? []).map((p: any) => photoView(p, 1400)),
  };
};

const escapeRegex = (s: string) => s.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");

r.get("/", wrap(async (req, res) => {           // dashboard list, paginated + optional status/search
  const page = Math.max(1, +(req.query.page ?? 1) || 1), limit = 12;
  const filter: Record<string, unknown> = { creatorId: req.session.userId };
  const status = typeof req.query.status === "string" ? req.query.status : "";
  if (["draft", "published", "unpublished"].includes(status)) filter.status = status;
  const q = typeof req.query.q === "string" ? req.query.q.trim().slice(0, 60) : "";
  if (q) {
    const rx = new RegExp(escapeRegex(q), "i");
    filter.$or = [{ title: rx }, { recipientName: rx }, { creatorName: rx }, { occasion: rx }];
  }
  const [items, total] = await Promise.all([
    Card.find(filter).select(summary).sort({ updatedAt: -1 }).skip((page - 1) * limit).limit(limit).lean(),
    Card.countDocuments(filter)]);
  res.json({
    items: items.map(c => {
      const chosen: any = c.photos.find(p => String(p._id) === String(c.coverPhotoId)) ?? c.photos[0];
      return { ...c, photos: undefined, thumbnail: chosen ? photoDisplayUrl(chosen, 640) : null };
    }), total, page, pages: Math.ceil(total / limit),
  });
}));
r.post("/", validate(cardInput), wrap(async (req, res) => {
  const c = await Card.create({ ...req.body, creatorId: req.session.userId, slug: slugId() });
  res.status(201).json(cardView(c));
}));
r.get("/:id", ownCard, (_q, res) => res.json(cardView(res.locals.card)));
r.put("/:id", ownCard, validate(cardInput), wrap(async (req, res) => {
  const c = res.locals.card, body = req.body;
  const photoIds = new Set(c.photos.map((p: any) => String(p._id)));
  if (body.coverPhotoId && !photoIds.has(String(body.coverPhotoId))) return res.status(400).json({ error: "Choose a cover photo from this card." });
  if (body.memories?.some((m: any) => m.photoId && !photoIds.has(String(m.photoId)))) return res.status(400).json({ error: "A memory points to a photo that is not on this card." });
  c.set(body); await c.save(); res.json(cardView(c));   // drafts and published cards update the same way
}));
r.post("/:id/duplicate", ownCard, wrap(async (req, res) => {
  const o = res.locals.card.toObject(); delete o._id; delete o.createdAt; delete o.updatedAt;
  // Photos are shared by reference; the delete handler checks other cards before removing from Cloudinary.
  const c = await Card.create({ ...o, slug: slugId(), status: "draft", title: o.title ? `${o.title} (copy)`.slice(0, 120) : "", creatorId: req.session.userId, privacy: { mode: "unlisted" } });
  res.status(201).json(cardView(c));
}));
r.delete("/:id", ownCard, wrap(async (_q, res) => {
  const c = res.locals.card;
  for (const p of c.photos) if (!(await Card.exists({ _id: { $ne: c._id }, "photos.publicId": p.publicId }))) await deleteFromCloudinary(p.publicId);
  await Promise.all([Guestbook.deleteMany({ cardId: c._id }), Reaction.deleteMany({ cardId: c._id })]);
  await c.deleteOne(); res.status(204).end();
}));

const uploadLimiter = rateLimit({ windowMs: 15 * 60_000, limit: 60, keyGenerator: q => q.session.userId ?? q.ip ?? "x", handler: limitHandler });
r.post("/:id/photos", uploadLimiter, ownCard, upload.array("photos", 10), wrap(async (req, res) => {
  const c = res.locals.card, files = (req.files as Express.Multer.File[]) ?? [];
  if (!files.length) return res.status(400).json({ error: "Choose at least one image." });
  if (c.photos.length + files.length > 30) return res.status(400).json({ error: `You can add ${30 - c.photos.length} more photo(s) (limit 30).` });
  const notImages = files.filter(f => !sniffImage(f.buffer));   // verify the bytes, not just the browser's MIME label
  if (notImages.length) return res.status(400).json({ error: `${notImages.map(f => f.originalname || "That file").join(", ")}: use JPG, PNG or WebP.` });

  const added: any[] = [], uploaded: string[] = [];
  try {
    for (const f of files) {
      const u = await sendToCloudinary(f.buffer, `everafter/${c._id}`);
      uploaded.push(u.public_id);
      added.push({ publicId: u.public_id, url: u.secure_url, width: u.width, height: u.height });
    }
  } catch (e) {
    await Promise.all(uploaded.map(deleteFromCloudinary));   // no orphans if a batch fails halfway
    throw e;
  }
  c.photos.push(...added);
  if (!c.coverPhotoId) c.coverPhotoId = c.photos[0]?._id;   // the first upload becomes the cover by default
  await c.save();
  // Return ONLY the photos created by this request: the editor appends the
  // response to the photos it already has, so returning the whole gallery made
  // every later upload duplicate the earlier photos.
  res.status(201).json(c.photos.slice(-added.length).map((p: any) => photoView(p)));
}));
r.put("/:id/cover", ownCard, validate(coverInput), wrap(async (req, res) => {
  const c = res.locals.card, p = c.photos.id(req.body.photoId);
  if (!p) return res.status(404).json({ error: "Photo not found." });
  c.coverPhotoId = p._id; await c.save();
  res.json({ coverPhotoId: p._id, thumbnail: photoDisplayUrl(p, 640) });
}));
r.put("/:id/photos/order", ownCard, validate(photoOrder), wrap(async (req, res) => {
  const c = res.locals.card, byId = new Map(c.photos.map((p: any) => [String(p._id), p]));
  if (req.body.order.length !== c.photos.length || !req.body.order.every((i: string) => byId.has(i))) return res.status(400).json({ error: "Order must list every photo once." });
  c.photos = req.body.order.map((i: string) => byId.get(i)); await c.save(); res.json(c.photos.map((p: any) => photoView(p)));
}));
r.patch("/:id/photos/:photoId", ownCard, validate(photoMeta), wrap(async (req, res) => {
  const p = res.locals.card.photos.id(req.params.photoId); if (!p) return res.status(404).json({ error: "Photo not found." });
  const { edit, ...meta } = req.body;
  p.set(meta);
  if (edit) p.edit = { ...(p.edit?.toObject?.() ?? {}), ...edit };  // partial edits keep the other settings
  await res.locals.card.save(); res.json(photoView(p));
}));
r.delete("/:id/photos/:photoId", ownCard, wrap(async (req, res) => {
  const c = res.locals.card, p = c.photos.id(req.params.photoId); if (!p) return res.status(404).json({ error: "Photo not found." });
  if (!(await Card.exists({ _id: { $ne: c._id }, "photos.publicId": p.publicId }))) await deleteFromCloudinary(p.publicId);
  const wasCover = String(c.coverPhotoId) === String(p._id);
  p.deleteOne();
  if (wasCover) c.coverPhotoId = c.photos[0]?._id;
  await c.save(); res.status(204).end();
}));

r.put("/:id/privacy", ownCard, validate(privacyInput), wrap(async (req, res) => {
  const c = res.locals.card, { mode, password, guestbook, expiresAt, confirmExpiry } = req.body;
  if (expiresAt && !confirmExpiry) return res.status(409).json({ error: "Confirm the expiry date. After it, the link stops working.", needsConfirmation: true });
  if (mode === "password") { if (password) c.privacy.passwordHash = await bcrypt.hash(password, 12); else if (!c.privacy.passwordHash) return res.status(400).json({ error: "Set a password for this card." }); }
  c.privacy.mode = mode; if (guestbook !== undefined) c.privacy.guestbook = guestbook;
  if (expiresAt !== undefined) c.privacy.expiresAt = expiresAt ? new Date(expiresAt) : undefined;
  await c.save(); res.json({ mode, guestbook: c.privacy.guestbook, expiresAt: c.privacy.expiresAt });
}));
r.post("/:id/publish", ownCard, wrap(async (_q, res) => {
  const c = res.locals.card;
  if (!c.photos.length || !c.letter?.body) return res.status(400).json({ error: "Add at least one photo and a letter before publishing." });
  c.status = "published"; await c.save(); res.json({ status: c.status, slug: c.slug, url: cardUrl(c.slug) });
}));
r.post("/:id/unpublish", ownCard, wrap(async (_q, res) => { res.locals.card.status = "unpublished"; await res.locals.card.save(); res.json({ status: "unpublished" }); }));

/** Link + copy for sharing, plus the server-rendered preview used by chat apps. */
r.get("/:id/share", ownCard, wrap(async (req, res) => {
  const c = res.locals.card, url = cardUrl(c.slug);
  res.json({
    slug: c.slug, status: c.status, url,
    previewUrl: `${req.protocol}://${req.get("host")}/p/${c.slug}`,
    title: c.title || `A card for ${c.recipientName}`,
    text: c.dedication || `I made something for you, ${c.recipientName}.`,
    whatsapp: `https://wa.me/?text=${encodeURIComponent(`${c.dedication || "I made this for you"} ${url}`)}`,
  });
}));

r.get("/:id/guestbook", ownCard, wrap(async (req, res) => {
  const c = res.locals.card, page = Math.max(1, +(req.query.page ?? 1) || 1), limit = 30;
  const [items, total] = await Promise.all([
    Guestbook.find({ cardId: c._id }).select("name message emoji hidden createdAt").sort({ createdAt: -1 }).skip((page - 1) * limit).limit(limit).lean(),
    Guestbook.countDocuments({ cardId: c._id }),
  ]);
  res.json({ items, total, page, pages: Math.ceil(total / limit) });
}));
r.patch("/:id/guestbook/:entryId", ownCard, validate(guestbookFlag), wrap(async (req, res) => {
  if (!Types.ObjectId.isValid(req.params.entryId)) return res.status(404).json({ error: "Entry not found." });
  const entry = await Guestbook.findOneAndUpdate({ _id: req.params.entryId, cardId: res.locals.card._id }, { hidden: req.body.hidden }, { new: true }).select("name message emoji hidden createdAt");
  if (!entry) return res.status(404).json({ error: "Entry not found." });
  res.json(entry);
}));
r.delete("/:id/guestbook/:entryId", ownCard, wrap(async (req, res) => {
  if (!Types.ObjectId.isValid(req.params.entryId)) return res.status(404).json({ error: "Entry not found." });
  const out = await Guestbook.deleteOne({ _id: req.params.entryId, cardId: res.locals.card._id });
  if (!out.deletedCount) return res.status(404).json({ error: "Entry not found." });
  res.status(204).end();
}));
r.get("/:id/reactions", ownCard, wrap(async (_q, res) => res.json(await reactionSummary(res.locals.card._id))));

export default r;
