import "server-only";
import { randomUUID } from "node:crypto";
import { v2 as cloudinary } from "cloudinary";

/*
 * Cloudinary holds the photo files as private ("authenticated") assets.
 * Nothing can be fetched without a URL signed here, and callers sign only
 * rows they were allowed to read under RLS (a couple's own photos). Keys are
 * server-only.
 *
 *   dalin-app/c/<couple id>/<photo id>   diary photos (photos.storage_path)
 *   dalin-app/avatars/<uuid>             profile photos (profiles.avatar_path)
 */

const cloudName = process.env.CLOUDINARY_CLOUD_NAME;
const apiKey = process.env.CLOUDINARY_API_KEY;
const apiSecret = process.env.CLOUDINARY_API_SECRET;

const ROOT = "dalin-app";
const UUID = "[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}";
const AVATAR_ID_PATTERN = new RegExp(`^${ROOT}/avatars/${UUID}$`);

export type AssetKind = "photo" | "avatar";
const ALLOWED_FORMATS = ["webp", "jpg"];
const MAX_UPLOAD_BYTES = 10 * 1024 * 1024;

/** Widths offered to the browser; each gets its own signed URL. */
const WIDTHS = [256, 640, 828, 1200, 1920, 2560];

function client() {
  if (!cloudName || !apiKey || !apiSecret) {
    throw new Error(
      "Cloudinary isn't configured. Add CLOUDINARY_CLOUD_NAME, CLOUDINARY_API_KEY and " +
        "CLOUDINARY_API_SECRET to the environment.",
    );
  }
  cloudinary.config({
    cloud_name: cloudName,
    api_key: apiKey,
    api_secret: apiSecret,
    secure: true,
  });
  return cloudinary;
}

export function isCloudinaryConfigured() {
  return Boolean(cloudName && apiKey && apiSecret);
}

export function photoPublicId(coupleId: string, photoId: string) {
  return `${ROOT}/c/${coupleId}/${photoId}`;
}

export function isValidPublicId(publicId: string, kind: AssetKind, coupleId?: string) {
  if (kind === "avatar") return AVATAR_ID_PATTERN.test(publicId);
  return (
    !!coupleId &&
    new RegExp(`^${ROOT}/c/${coupleId.replace(/[^0-9a-f-]/g, "")}/${UUID}$`).test(publicId)
  );
}

/** The uuid at the end of a public_id; for photos it doubles as the row id. */
export function photoIdFromPublicId(publicId: string) {
  return publicId.split("/").pop()!;
}

export type ImageSource = { width: number; url: string };

/** Signed, resized, auto-format URLs for the widths an image can fill. */
export function signedSources(publicId: string, originalWidth: number): ImageSource[] {
  const cld = client();
  const widths = WIDTHS.filter((w) => w < originalWidth);
  widths.push(Math.min(originalWidth, WIDTHS[WIDTHS.length - 1]));
  return [...new Set(widths)].map((width) => ({
    width,
    url: cld.url(publicId, {
      type: "authenticated",
      sign_url: true,
      transformation: [
        { width, crop: "limit" },
        { fetch_format: "auto", quality: "auto" },
      ],
    }),
  }));
}

export type UploadTicket = { url: string; publicId: string; fields: Record<string, string> };

/**
 * A one-time signed upload for a server-chosen public_id. The browser posts
 * the file straight to Cloudinary with these fields.
 */
export function createUploadTicket(kind: AssetKind, coupleId?: string): UploadTicket {
  const cld = client();
  const publicId =
    kind === "avatar" ? `${ROOT}/avatars/${randomUUID()}` : photoPublicId(coupleId!, randomUUID());
  const params = {
    public_id: publicId,
    type: "authenticated",
    overwrite: "false",
    allowed_formats: ALLOWED_FORMATS.join(","),
    timestamp: String(Math.floor(Date.now() / 1000)),
  };
  const signature = cld.utils.api_sign_request(params, apiSecret!);
  return {
    url: `https://api.cloudinary.com/v1_1/${cloudName}/image/upload`,
    publicId,
    fields: { ...params, signature, api_key: apiKey! },
  };
}

/**
 * Confirms an upload landed as a private image within limits, and returns its
 * real size and bytes (never trust the browser's numbers). Null if not acceptable.
 */
export async function verifyUpload(publicId: string, kind: AssetKind, coupleId?: string) {
  if (!isValidPublicId(publicId, kind, coupleId)) return null;
  try {
    const r = await client().api.resource(publicId, { type: "authenticated" });
    const ok =
      r.type === "authenticated" &&
      ALLOWED_FORMATS.includes(r.format === "jpeg" ? "jpg" : r.format) &&
      r.bytes <= MAX_UPLOAD_BYTES &&
      r.width > 0 &&
      r.height > 0;
    return ok
      ? { width: r.width as number, height: r.height as number, bytes: r.bytes as number }
      : null;
  } catch {
    return null;
  }
}

/** Deletes assets and clears cached copies. Failures are logged, not thrown. */
export async function destroyAssets(publicIds: string[]) {
  if (!publicIds.length) return;
  const cld = client();
  // The Admin API deletes up to 100 at a time.
  for (let i = 0; i < publicIds.length; i += 100) {
    const batch = publicIds.slice(i, i + 100);
    await cld.api
      .delete_resources(batch, { type: "authenticated", invalidate: true })
      .catch((e: unknown) => console.error("Cloudinary delete failed", e));
  }
}

/** Deletes every file of a couple (used when the couple's space is deleted). */
export async function destroyCoupleFolder(coupleId: string) {
  if (!/^[0-9a-f-]{36}$/.test(coupleId)) return;
  await client()
    .api.delete_resources_by_prefix(`${ROOT}/c/${coupleId}/`, {
      type: "authenticated",
      invalidate: true,
    })
    .catch((e: unknown) => console.error("Cloudinary folder delete failed", e));
}
