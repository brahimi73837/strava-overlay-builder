// Browser image decoding with EXIF orientation handling (E5) and a large-image
// downscale guard (E4/E14) so mobile Canvas memory ceilings aren't hit.

const MAX_DIM = 4096;

const ACCEPTED = ['image/jpeg', 'image/png', 'image/webp'];

export interface DecodedImage {
  bitmap: ImageBitmap;
  width: number;
  height: number;
}

export class DecodeError extends Error {}

function assertImageFile(file: File): void {
  // Some browsers leave type empty for odd sources; fall back to extension.
  const type = file.type || '';
  const okType = ACCEPTED.includes(type);
  const okExt = /\.(jpe?g|png|webp)$/i.test(file.name);
  if (!okType && !okExt) {
    throw new DecodeError('Unsupported file. Use a JPEG, PNG, or WebP image.');
  }
}

/**
 * Decode a user-selected image to an ImageBitmap, honoring EXIF orientation and
 * downscaling anything larger than MAX_DIM so compositing stays within mobile
 * canvas limits. The target export is at most 1920px, so downscaling the source
 * to 4096 loses nothing visible.
 */
export async function decodeImage(file: File): Promise<DecodedImage> {
  assertImageFile(file);
  let bitmap: ImageBitmap;
  try {
    bitmap = await createImageBitmap(file, { imageOrientation: 'from-image' });
  } catch (err) {
    throw new DecodeError(`Could not read that image. ${(err as Error).message ?? ''}`.trim());
  }

  const longest = Math.max(bitmap.width, bitmap.height);
  if (longest <= MAX_DIM) {
    return { bitmap, width: bitmap.width, height: bitmap.height };
  }

  const scale = MAX_DIM / longest;
  const rw = Math.round(bitmap.width * scale);
  const rh = Math.round(bitmap.height * scale);
  const resized = await createImageBitmap(bitmap, {
    resizeWidth: rw,
    resizeHeight: rh,
    resizeQuality: 'high',
  });
  bitmap.close();
  return { bitmap: resized, width: resized.width, height: resized.height };
}

/**
 * Cheap alpha probe for an overlay PNG (E6): sample a downscaled copy; if no
 * pixel is meaningfully transparent, the overlay would hide the photo. Returns
 * true when transparency is present.
 */
export async function overlayHasAlpha(bitmap: ImageBitmap): Promise<boolean> {
  const w = Math.min(64, bitmap.width);
  const h = Math.min(64, bitmap.height);
  const canvas = document.createElement('canvas');
  canvas.width = w;
  canvas.height = h;
  const ctx = canvas.getContext('2d', { willReadFrequently: true });
  if (!ctx) return true; // can't tell → assume fine
  ctx.drawImage(bitmap, 0, 0, w, h);
  const { data } = ctx.getImageData(0, 0, w, h);
  for (let i = 3; i < data.length; i += 4) {
    if (data[i] < 250) return true;
  }
  return false;
}
