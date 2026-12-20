/**
 * Our own photos in /photos have small WebP copies (640, 960 and 1280 px wide,
 * made at build time from the JPG). Phones download the small one instead of
 * the full JPG. Other images (uploads) are returned unchanged.
 */
const OWN_PHOTO = /^\/photos\/([a-z0-9-]+)\.jpg(?:\?.*)?$/i;
const WIDTHS = [640, 960, 1280];

export function photoSrcSet(src?: string | null): string | undefined {
  if (!src) return undefined;
  const m = OWN_PHOTO.exec(src);
  if (!m) return undefined;
  return WIDTHS.map((w) => `/photos/${m[1]}-${w}.webp ${w}w`).join(", ");
}
