import { createHash, randomUUID } from "crypto";
import type { Request } from "express";
import { Types } from "mongoose";
import { Reaction } from "./models.js";

export const REACTION_KINDS = ["love", "smile", "tears", "wow", "hug"] as const;
export type ReactionKind = typeof REACTION_KINDS[number];

/** Stable, anonymous visitor id stored in the signed session cookie. */
export function visitorId(req: Request) {
  if (!req.session.visitorId) req.session.visitorId = randomUUID();
  return req.session.visitorId;
}

/** Never store a raw session id: hash it together with the card slug. */
export const visitorKeyFor = (id: string, slug: string) =>
  createHash("sha256").update(`${id}:${slug}`).digest("hex");
export const visitorKey = (req: Request, slug: string) => visitorKeyFor(visitorId(req), slug);
export const currentVisitorKey = (req: Request, slug: string) =>
  req.session.visitorId ? visitorKeyFor(req.session.visitorId, slug) : null;

export async function reactionSummary(cardId: Types.ObjectId, key?: string | null) {
  const [rows, mine] = await Promise.all([
    Reaction.aggregate([{ $match: { cardId } }, { $group: { _id: "$kind", n: { $sum: 1 } } }]),
    key ? Reaction.findOne({ cardId, visitorKey: key }).select("kind").lean() : null,
  ]);
  const counts = Object.fromEntries(REACTION_KINDS.map(k => [k, 0])) as Record<ReactionKind, number>;
  for (const row of rows) if (row._id in counts) counts[row._id as ReactionKind] = row.n;
  return { counts, mine: (mine as any)?.kind ?? null };
}

/** One reaction per visitor: tapping the same one again removes it. */
export async function toggleReaction(cardId: Types.ObjectId, key: string, kind: ReactionKind) {
  const existing = await Reaction.findOne({ cardId, visitorKey: key });
  if (existing?.kind === kind) await existing.deleteOne();
  else if (existing) { existing.kind = kind; await existing.save(); }
  else {
    try { await Reaction.create({ cardId, kind, visitorKey: key }); }
    catch (e: any) { if (e?.code === 11000) await Reaction.updateOne({ cardId, visitorKey: key }, { kind }); else throw e; }
  }
  return reactionSummary(cardId, key);
}
