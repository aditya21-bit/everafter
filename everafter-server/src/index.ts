import express, { NextFunction, Request, Response } from "express";
import helmet from "helmet";
import cors from "cors";
import session from "express-session";
import MongoStore from "connect-mongo";
import rateLimit from "express-rate-limit";
import mongoose from "mongoose";
import { env } from "./env.js";
import { limitHandler, originGuard } from "./middleware.js";
import auth from "./auth.js";
import cards from "./cards.js";
import pub from "./public.js";
import design from "./design.js";
import preview from "./preview.js";
import { verifyPhotoStorage } from "./uploads.js";

const app = express(), prod = env.NODE_ENV === "production";
app.set("trust proxy", 1);                           // Render sits behind a proxy; needed for secure cookies and rate-limit IPs
app.use(helmet());
app.use(cors({
  origin: env.CLIENT_ORIGIN,
  credentials: true,
  methods: ["GET", "POST", "PUT", "PATCH", "DELETE", "OPTIONS"],
  allowedHeaders: ["Content-Type", "Authorization"],
}));
app.use(express.json({ limit: "100kb" }));
app.use(rateLimit({ windowMs: 60_000, limit: 120, standardHeaders: true, handler: limitHandler }));
app.use(session({
  name: "ea.sid", secret: env.SESSION_SECRET, resave: false, saveUninitialized: false,
  store: MongoStore.create({ mongoUrl: env.MONGODB_URI }),
  cookie: {
    httpOnly: true,
    secure: prod,
    sameSite: prod ? "none" as const : "lax" as const,
    maxAge: 14 * 864e5,
    // Allow the cookie to be shared across .onrender.com subdomains
    domain: prod ? ".onrender.com" : undefined,
  },
}));
app.use(originGuard(env.CLIENT_ORIGIN));
app.get("/api/health", (_q, res) => res.json({ ok: true }));
app.use("/api/design", rateLimit({ windowMs: 60_000, limit: 60, handler: limitHandler }), design);
app.use("/api/auth", auth);  // credential routes carry their own limiter (also protects session reads from 429s)
app.use("/api/cards", cards);
app.use("/api/public", pub);
app.use("/p", preview);
app.use((_q, res) => res.status(404).json({ error: "Not found." }));
app.use((e: any, _q: Request, res: Response, _n: NextFunction) => {
  if (e?.type === "entity.parse.failed") return res.status(400).json({ error: "The request body was not valid JSON." });
  if (e?.name === "MulterError") {
    const msg = e.code === "LIMIT_FILE_SIZE" ? "Each photo must be under 8 MB."
      : e.code === "LIMIT_FILE_COUNT" ? "Upload up to 10 photos at a time." : "That upload could not be accepted.";
    return res.status(400).json({ error: msg });
  }
  if (e?.message?.startsWith("Only JPG")) return res.status(400).json({ error: e.message });
  if (e?.code === "PHOTO_STORAGE") {
    console.error("Photo storage error:", e.httpCode ?? "", e.detail ?? e.message);
    return res.status(502).json({ error: "We couldn't save that photo. Photo storage rejected the upload — check the server's Cloudinary settings and try again." });
  }
  console.error("Unhandled:", e?.name ?? "Error", e?.message ?? e?.detail ?? String(e));  // log the error type only, never request bodies or card content
  res.status(500).json({ error: "Something went wrong. Please try again." });
});
await mongoose.connect(env.MONGODB_URI);
app.listen(env.PORT, () => {
  console.log(`API on :${env.PORT}`);
  verifyPhotoStorage();   // warns at boot when the Cloudinary keys are wrong, instead of only on the first upload
});
