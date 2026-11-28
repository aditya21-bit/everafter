import multer from "multer";
import { v2 as cloudinary } from "cloudinary";
import { env } from "./env.js";
import { frameStyle, lookEffects } from "./presets.js";
cloudinary.config({ cloud_name: env.CLOUDINARY_CLOUD_NAME, api_key: env.CLOUDINARY_API_KEY, api_secret: env.CLOUDINARY_API_SECRET, secure: true });

/** Some pickers/OSes report these labels for the same formats (or none at all). */
const MIME = new Set(["image/jpeg", "image/jpg", "image/pjpeg", "image/png", "image/webp"]);
const EXT = /\.(jpe?g|png|webp)$/i;

/**
 * Trust the bytes rather than the browser's MIME label: Windows, some Android
 * pickers and files without an extension can arrive as application/octet-stream.
 * Returns the real format, or null when the file is not a supported image.
 */
export function sniffImage(buf: Buffer): "jpeg" | "png" | "webp" | null {
  if (buf.length >= 3 && buf[0] === 0xff && buf[1] === 0xd8 && buf[2] === 0xff) return "jpeg";
  if (buf.length >= 8 && buf.subarray(0, 8).equals(Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]))) return "png";
  if (buf.length >= 12 && buf.subarray(0, 4).toString("ascii") === "RIFF" && buf.subarray(8, 12).toString("ascii") === "WEBP") return "webp";
  return null;
}

export const upload = multer({
  storage: multer.memoryStorage(), limits: { fileSize: 8 * 1024 * 1024, files: 10 },
  // Accept anything that looks like an image by MIME type or extension; the
  // actual bytes are verified with sniffImage() once multer has the buffer.
  fileFilter: (_r, f, cb) => MIME.has(f.mimetype) || f.mimetype === "application/octet-stream" || !f.mimetype || EXT.test(f.originalname ?? "")
    ? cb(null, true) : cb(new Error("Only JPG, PNG or WebP images are allowed.")),
});

/** Marks failures that came from Cloudinary so the API can return a useful message. */
export class PhotoStorageError extends Error {
  code = "PHOTO_STORAGE";
  status = 502;
  constructor(public detail: string, public httpCode?: number) {
    super("Photo storage could not accept the upload.");
  }
}

/**
 * Cloudinary re-encodes on upload (strips profiles/EXIF, caps size). The stored
 * asset stays untouched; f_auto/q_auto are applied to the delivery URL instead.
 */
export const sendToCloudinary = (buf: Buffer, folder: string) => new Promise<{ public_id: string; secure_url: string; width: number; height: number }>((ok, fail) =>
  cloudinary.uploader.upload_stream({ folder, resource_type: "image", transformation: [{ width: 2000, height: 2000, crop: "limit", flags: "strip_profile" }] },
    (e, r) => {
      if (e) {
        // Cloudinary rejects with a plain object ({ error: { message, http_code } }),
        // not an Error, which used to log as "undefined undefined" and hide the cause.
        const detail = (e as any)?.error?.message ?? (e as any)?.message ?? "Unknown storage error";
        return fail(new PhotoStorageError(detail, (e as any)?.error?.http_code ?? (e as any)?.http_code));
      }
      return r ? ok(r as any) : fail(new PhotoStorageError("Photo storage returned an empty response."));
    }).end(buf));

export const deleteFromCloudinary = (id: string) => cloudinary.uploader.destroy(id).catch(() => undefined);

/** Boot-time sanity check, so a bad Cloudinary config is visible before the first upload. */
export const verifyPhotoStorage = () => cloudinary.api.ping()
  .then(() => console.log("Photo storage (Cloudinary) is reachable."))
  .catch((e: any) => console.warn("Photo storage (Cloudinary) check failed:", e?.error?.message ?? e?.message ?? "unknown error", "— uploads will fail until the credentials are fixed."));

/**
 * Builds a delivery URL with the saved look/frame baked in. The original asset
 * is untouched, so switching looks is instant and lossless.
 */
export function photoDisplayUrl(photo: any, width = 1800): string | null {
  if (!photo?.publicId) return photo?.url ?? null;
  const edit = photo.edit ?? {};
  const effects = [...lookEffects(edit.look)];
  if (edit.vignette) effects.push("vignette");
  if (edit.grain) effects.push("noise:12");
  const frame = frameStyle(edit.frame);
  const transformation: Record<string, unknown> = { width, crop: "limit", quality: "auto", fetch_format: "auto", flags: "progressive" };
  if (effects.length) transformation.effect = effects;
  if (frame.border) transformation.border = frame.border;
  if (frame.radius) transformation.radius = frame.radius;
  if (edit.rotation) transformation.angle = edit.rotation;
  return cloudinary.url(photo.publicId, { secure: true, transformation: [transformation] });
}
