import { Router } from "express";
import bcrypt from "bcryptjs";
import rateLimit from "express-rate-limit";
import { User } from "./models.js";
import { loginSchema, registerSchema } from "./schemas.js";
import { bearerToken, limitHandler, requireAuth, validate, wrap } from "./middleware.js";
const r = Router();
const DUMMY = bcrypt.hashSync("not-a-real-password", 12); // equalizes timing when the email doesn't exist

// Only credential endpoints are rate-limited. `GET /me` runs on every page load,
// so counting it here used to exhaust the budget and block /register with a 429.
// Login and registration get SEPARATE budgets: repeated sign-in failures must
// never prevent someone from creating an account.
const makeLimiter = (windowMs: number, limit: number, skipSuccessfulRequests = false) => rateLimit({
  windowMs,
  limit,
  skipSuccessfulRequests,
  standardHeaders: true,
  legacyHeaders: false,
  handler: limitHandler,
});
const loginLimiter = makeLimiter(15 * 60_000, 20, true);
const registerLimiter = makeLimiter(60 * 60_000, 30);

/** Regenerate the session id on every sign-in to prevent session fixation. */
const signIn = (req: any, userId: string) => new Promise<void>((ok, fail) =>
  req.session.regenerate((e: unknown) => {
    if (e) return fail(e);
    req.session.userId = userId;
    req.session.save((err: unknown) => err ? fail(err) : ok());
  }));

r.post("/register", registerLimiter, validate(registerSchema), wrap(async (req, res) => {
  const { name, email, password } = req.body;
  if (await User.exists({ email })) return res.status(409).json({ error: "That email is already registered. Try signing in." });
  let u;
  try { u = await User.create({ name, email, passwordHash: await bcrypt.hash(password, 12) }); }
  catch (e: any) {                                // covers the rare race between exists() and create()
    if (e?.code === 11000) return res.status(409).json({ error: "That email is already registered. Try signing in." });
    throw e;
  }
  await signIn(req, String(u._id));
  // The client stores this and sends it as `Authorization: Bearer` when a browser
  // refuses to keep the cross-site session cookie.
  res.status(201).json({ id: u._id, name: u.name, email: u.email, token: req.sessionID });
}));
r.post("/login", loginLimiter, validate(loginSchema), wrap(async (req, res) => {
  const u = await User.findOne({ email: req.body.email }).select("+passwordHash");
  const ok = await bcrypt.compare(req.body.password, u?.passwordHash ?? DUMMY);
  if (!u || !ok) return res.status(401).json({ error: "Email or password is incorrect." });
  await signIn(req, String(u._id));
  res.json({ id: u._id, name: u.name, email: u.email, token: req.sessionID });
}));
r.post("/logout", (req, res) => {
  const token = bearerToken(req);
  req.session.destroy(() => {
    const clear = () => res.clearCookie("ea.sid").json({ ok: true });
    // A bearer session may be different from the cookie session; remove both.
    if (token && token !== req.sessionID) req.sessionStore.destroy(token, clear);
    else clear();
  });
});
r.get("/me", requireAuth, wrap(async (req, res) => {
  const u = await User.findById(req.session.userId);
  u ? res.json({ id: u._id, name: u.name, email: u.email, token: req.sessionID }) : res.status(401).json({ error: "Please sign in." });
}));
export default r;
