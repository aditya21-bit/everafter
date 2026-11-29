import { NextFunction, Request, Response } from "express";
import { ZodSchema } from "zod";
import { Types } from "mongoose";
import { Card } from "./models.js";
declare module "express-session" { interface SessionData { userId?: string; unlocked?: string[]; visitorId?: string } }

export const requireAuth = (req: Request, res: Response, next: NextFunction) =>
  req.session.userId ? next() : res.status(401).json({ error: "Please sign in." });

/** The session id may travel in `Authorization: Bearer <id>` when the cookie cannot. */
export const bearerToken = (req: Request) => {
  const header = req.get("authorization") ?? "";
  return header.toLowerCase().startsWith("bearer ") ? header.slice(7).trim() : "";
};

/**
 * Browsers refuse to store/send a cross-site session cookie (e.g. a static client on
 * one origin calling an API on another), and Safari/Firefox block third-party cookies
 * outright. In that case the client sends the session id it received at sign-in in an
 * Authorization header, and we load that session for the request. Same-origin requests
 * keep using the cookie, so this never weakens the normal flow.
 */
export const bearerSession = (req: Request, _res: Response, next: NextFunction) => {
  const sid = bearerToken(req);
  if (!sid || req.session?.userId) return next();
  req.sessionStore.get(sid, (err, data) => {
    if (err || !data) return next();
    req.sessionID = sid;
    req.sessionStore.createSession(req, data); // gives the session the token's id, so changes are saved back to it
    next();
  });
};

/** JSON (not plain text) when a rate limit trips, so the client can show the message. */
export const limitHandler = (_req: Request, res: Response) =>
  res.status(429).json({ error: "Too many attempts. Take a breath and try again shortly." });

export const validate = (schema: ZodSchema) => (req: Request, res: Response, next: NextFunction) => {
  const r = schema.safeParse(req.body);
  if (!r.success) return res.status(400).json({ error: "Invalid input.", issues: r.error.issues.map(i => ({ path: i.path.join("."), message: i.message })) });
  req.body = r.data; next();
};

// Cookies with SameSite=None (needed for Vercel -> Render) are CSRF-exposed, so mutating requests must come from our origin.
export const originGuard = (allowed: string) => {
  const normalised = allowed.replace(/\/+$/, "");
  return (req: Request, res: Response, next: NextFunction) => {
    if (["GET", "HEAD", "OPTIONS"].includes(req.method)) return next();
    const o = req.get("origin")?.replace(/\/+$/, "");
    return (!o || o === normalised) ? next() : res.status(403).json({ error: "Forbidden origin." });
  };
};

/** Loads a card ONLY if it belongs to the signed-in user. Changing the id in the URL cannot reach someone else's card. */
export async function ownCard(req: Request, res: Response, next: NextFunction) {
  try {
    const id = req.params.id;
    if (!Types.ObjectId.isValid(id)) return res.status(404).json({ error: "Card not found." });
    const card = await Card.findOne({ _id: id, creatorId: req.session.userId }).select("+privacy.passwordHash");
    if (!card) return res.status(404).json({ error: "Card not found." }); // 404, not 403: don't confirm the id exists
    res.locals.card = card;
    next();
  } catch (e) { next(e); }
}
export const wrap = (fn: (req: Request, res: Response, next: NextFunction) => Promise<unknown>) => (req: Request, res: Response, next: NextFunction) => { fn(req, res, next).catch(next); };
