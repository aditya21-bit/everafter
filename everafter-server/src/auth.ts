import { Router } from "express";
import { createHash, randomInt } from "crypto";
import bcrypt from "bcryptjs";
import rateLimit from "express-rate-limit";
import { User } from "./models.js";
import { forgotSchema, googleSchema, loginSchema, registerSchema, resetSchema, verifyCodeSchema } from "./schemas.js";
import { bearerToken, limitHandler, requireAuth, validate, wrap } from "./middleware.js";
import { env } from "./env.js";
import { codeEmailTemplate, sendAuthEmail } from "./email.js";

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
const emailActionLimiter = makeLimiter(15 * 60_000, 10);

const hashCode = (code: string) => createHash("sha256").update(code).digest("hex");
const makeCode = () => String(randomInt(100000, 1000000));
const userDto = (u: any) => ({
  id: u._id,
  name: u.name,
  email: u.email,
  emailVerified: Boolean(u.emailVerified),
  avatarUrl: u.avatarUrl || "",
});

/** Regenerate the session id on every sign-in to prevent session fixation. */
const signIn = (req: any, userId: string) => new Promise<void>((ok, fail) =>
  req.session.regenerate((e: unknown) => {
    if (e) return fail(e);
    req.session.userId = userId;
    req.session.save((err: unknown) => err ? fail(err) : ok());
  }));

r.get("/config", (_req, res) => {
  res.json({
    googleClientId: env.GOOGLE_CLIENT_ID ?? "",
    emailEnabled: Boolean(env.RESEND_API_KEY),
  });
});

r.post("/register", registerLimiter, validate(registerSchema), wrap(async (req, res) => {
  const { name, email, password } = req.body;
  if (await User.exists({ email })) return res.status(409).json({ error: "That email is already registered. Try signing in." });

  const emailEnabled = Boolean(env.RESEND_API_KEY);
  const code = emailEnabled ? makeCode() : "";
  let u;
  try {
    u = await User.create({
      name,
      email,
      passwordHash: await bcrypt.hash(password, 12),
      emailVerified: !emailEnabled,
      ...(emailEnabled ? { verifyCodeHash: hashCode(code), verifyExpiresAt: new Date(Date.now() + 15 * 60_000) } : {}),
    });
  } catch (e: any) {                                // covers the rare race between exists() and create()
    if (e?.code === 11000) return res.status(409).json({ error: "That email is already registered. Try signing in." });
    throw e;
  }

  if (emailEnabled) {
    const tpl = codeEmailTemplate(
      "Verify your email",
      `Hi ${u.name}, enter this 6-digit code in EverAfter to verify your email address.`,
      code,
      "This code expires in 15 minutes. If you didn't create an account, you can ignore this email.",
    );
    await sendAuthEmail({ to: u.email, subject: "Your EverAfter verification code", ...tpl });
  }

  await signIn(req, String(u._id));
  // The client stores this and sends it as `Authorization: Bearer` when a browser
  // refuses to keep the cross-site session cookie.
  res.status(201).json({ ...userDto(u), token: req.sessionID });
}));

r.post("/login", loginLimiter, validate(loginSchema), wrap(async (req, res) => {
  const u = await User.findOne({ email: req.body.email }).select("+passwordHash");
  if (u && !u.passwordHash) {
    return res.status(401).json({ error: "This account uses Google Sign-In. Click Continue with Google below." });
  }
  const ok = await bcrypt.compare(req.body.password, u?.passwordHash ?? DUMMY);
  if (!u || !ok) return res.status(401).json({ error: "Email or password is incorrect." });
  await signIn(req, String(u._id));
  res.json({ ...userDto(u), token: req.sessionID });
}));

r.post("/google", loginLimiter, validate(googleSchema), wrap(async (req, res) => {
  if (!env.GOOGLE_CLIENT_ID) {
    return res.status(503).json({ error: "Google Sign-In is not configured on the server yet." });
  }
  const verifyRes = await fetch(`https://oauth2.googleapis.com/tokeninfo?id_token=${encodeURIComponent(req.body.credential)}`);
  if (!verifyRes.ok) {
    return res.status(401).json({ error: "Google sign-in could not be verified. Please try again." });
  }
  const payload = await verifyRes.json() as Record<string, any>;
  const validAud = payload.aud === env.GOOGLE_CLIENT_ID;
  const validExp = Number(payload.exp) * 1000 > Date.now();
  const verified = payload.email_verified === true || payload.email_verified === "true";
  const email = typeof payload.email === "string" ? payload.email.trim().toLowerCase() : "";
  const sub = typeof payload.sub === "string" ? payload.sub : "";
  if (!validAud || !validExp || !verified || !email || !sub) {
    return res.status(401).json({ error: "Google account verification failed." });
  }

  let u: any = await User.findOne({ $or: [{ googleId: sub }, { email }] });
  if (u) {
    let dirty = false;
    if (!u.googleId) { u.googleId = sub; dirty = true; }
    if (!u.emailVerified) { u.emailVerified = true; dirty = true; }
    if (!u.avatarUrl && typeof payload.picture === "string") { u.avatarUrl = payload.picture; dirty = true; }
    if (dirty) await u.save();
  } else {
    const name = (typeof payload.name === "string" && payload.name.trim()) ? payload.name.trim().slice(0, 80) : email.split("@")[0];
    u = await User.create({
      name,
      email,
      googleId: sub,
      avatarUrl: typeof payload.picture === "string" ? payload.picture : "",
      emailVerified: true,
    });
  }

  await signIn(req, String(u._id));
  res.json({ ...userDto(u), token: req.sessionID });
}));

r.post("/verify-email", requireAuth, emailActionLimiter, validate(verifyCodeSchema), wrap(async (req, res) => {
  const u: any = await User.findById(req.session.userId).select("+verifyCodeHash +verifyExpiresAt");
  if (!u) return res.status(401).json({ error: "Please sign in." });
  if (u.emailVerified) return res.json(userDto(u));
  if (!u.verifyCodeHash || !u.verifyExpiresAt || u.verifyExpiresAt < new Date()) {
    return res.status(400).json({ error: "That code has expired. Request a new one." });
  }
  if (u.verifyCodeHash !== hashCode(req.body.code)) {
    return res.status(400).json({ error: "That verification code isn't right." });
  }
  u.emailVerified = true;
  u.verifyCodeHash = undefined;
  u.verifyExpiresAt = undefined;
  await u.save();
  res.json(userDto(u));
}));

r.post("/resend-verification", requireAuth, emailActionLimiter, wrap(async (req, res) => {
  if (!env.RESEND_API_KEY) {
    return res.status(503).json({ error: "Email sending is not configured yet." });
  }
  const u: any = await User.findById(req.session.userId);
  if (!u) return res.status(401).json({ error: "Please sign in." });
  if (u.emailVerified) return res.json({ ok: true, alreadyVerified: true });
  const code = makeCode();
  u.verifyCodeHash = hashCode(code);
  u.verifyExpiresAt = new Date(Date.now() + 15 * 60_000);
  await u.save();

  const tpl = codeEmailTemplate(
    "Verify your email",
    `Hi ${u.name}, here is your fresh 6-digit verification code for EverAfter.`,
    code,
    "This code expires in 15 minutes.",
  );
  const { sent } = await sendAuthEmail({ to: u.email, subject: "Your EverAfter verification code", ...tpl });
  if (!sent) return res.status(502).json({ error: "We couldn't send the email right now. Please try again shortly." });
  res.json({ ok: true });
}));

r.post("/forgot-password", emailActionLimiter, validate(forgotSchema), wrap(async (req, res) => {
  if (!env.RESEND_API_KEY) {
    return res.status(503).json({ error: "Password reset emails are not configured on the server yet." });
  }
  const u: any = await User.findOne({ email: req.body.email });
  if (u) {
    const code = makeCode();
    u.resetCodeHash = hashCode(code);
    u.resetExpiresAt = new Date(Date.now() + 15 * 60_000);
    await u.save();
    const tpl = codeEmailTemplate(
      "Reset your password",
      `Hi ${u.name}, enter this 6-digit code in EverAfter to set a new password.`,
      code,
      "This code expires in 15 minutes. If you didn't request a password reset, you can ignore this email.",
    );
    await sendAuthEmail({ to: u.email, subject: "Reset your EverAfter password", ...tpl });
  }
  // Always return the same response so we never reveal which emails have accounts.
  res.json({ ok: true, message: "If an account exists for that email, we sent a 6-digit reset code." });
}));

r.post("/reset-password", emailActionLimiter, validate(resetSchema), wrap(async (req, res) => {
  const u: any = await User.findOne({ email: req.body.email }).select("+resetCodeHash +resetExpiresAt");
  if (!u || !u.resetCodeHash || !u.resetExpiresAt || u.resetExpiresAt < new Date()) {
    return res.status(400).json({ error: "That reset code is invalid or expired." });
  }
  if (u.resetCodeHash !== hashCode(req.body.code)) {
    return res.status(400).json({ error: "That reset code isn't right." });
  }
  u.passwordHash = await bcrypt.hash(req.body.password, 12);
  u.emailVerified = true;
  u.resetCodeHash = undefined;
  u.resetExpiresAt = undefined;
  await u.save();

  await signIn(req, String(u._id));
  res.json({ ...userDto(u), token: req.sessionID });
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
  u ? res.json({ ...userDto(u), token: req.sessionID }) : res.status(401).json({ error: "Please sign in." });
}));

export default r;
