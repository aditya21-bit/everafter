import { z } from "zod";

if (typeof process.loadEnvFile === "function") {
  try {
    process.loadEnvFile();
  } catch {
    // ignore missing .env (e.g. production environment provides process.env)
  }
}

export const env = z.object({
  PORT: z.coerce.number().default(4000),
  NODE_ENV: z.enum(["development", "production", "test"]).default("development"),
  MONGODB_URI: z.string().min(1),
  SESSION_SECRET: z.string().min(24),
  CLIENT_ORIGIN: z.string().url().transform(s => new URL(s).origin).default("https://everafter-jy0v.onrender.com"),
  PUBLIC_CARD_BASE: z.string().url().optional().transform(s => s?.replace(/\/+$/, "")),   // optional: defaults to CLIENT_ORIGIN + "/card"
  CLOUDINARY_CLOUD_NAME: z.string().min(1),
  CLOUDINARY_API_KEY: z.string().min(1),
  CLOUDINARY_API_SECRET: z.string().min(1),
  GOOGLE_CLIENT_ID: z.string().min(1).optional(),
  RESEND_API_KEY: z.string().min(1).optional(),
  RESEND_FROM: z.string().min(1).default("EverAfter <onboarding@resend.dev>"),
}).parse(process.env); // fails fast at boot if a secret is missing
