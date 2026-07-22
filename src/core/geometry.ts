import type {
  DestRect, DrawRect, Format, OverlayTransform, PhotoTransform, Sized,
} from './types';

/** Cover-fit scale: smallest scale that makes the image fully cover the frame. */
export function coverScale(imgW: number, imgH: number, frameW: number, frameH: number): number {
  if (imgW <= 0 || imgH <= 0) return 1;
  return Math.max(frameW / imgW, frameH / imgH);
}

const clamp = (v: number, min: number, max: number): number =>
  Math.min(Math.max(v, min), max);

/**
 * Clamp a pan offset so a scaled image of size (scaledW x scaledH) still fully
 * covers a frame (frameW x frameH). When the image is larger than the frame the
 * offset may range within the overhang; when equal/smaller it is pinned to 0.
 */
export function clampPan(
  offset: { x: number; y: number },
  scaledW: number, scaledH: number,
  frameW: number, frameH: number,
): { x: number; y: number } {
  const maxX = Math.max(0, (scaledW - frameW) / 2);
  const maxY = Math.max(0, (scaledH - frameH) / 2);
  return { x: clamp(offset.x, -maxX, maxX), y: clamp(offset.y, -maxY, maxY) };
}

/**
 * Compute the draw rectangle for the photo layer. The whole source image is
 * drawn (sx/sy=0, sw/sh=full) into a destination rect scaled by cover*zoom,
 * centered plus a clamped pan. Guarantees the frame is always covered (no gutters).
 */
export function computePhotoDraw(
  img: Sized, transform: PhotoTransform, frame: Format,
): DrawRect {
  const zoom = Math.max(1, transform.zoom);
  const scale = coverScale(img.width, img.height, frame.width, frame.height) * zoom;
  const dw = img.width * scale;
  const dh = img.height * scale;
  const pan = clampPan(transform.offset, dw, dh, frame.width, frame.height);
  const dx = (frame.width - dw) / 2 + pan.x;
  const dy = (frame.height - dh) / 2 + pan.y;
  return { sx: 0, sy: 0, sw: img.width, sh: img.height, dx, dy, dw, dh };
}

/**
 * Compute the destination rect for an overlay. Baseline: fit to frame width
 * (scale=1). scale multiplies that; aspect ratio preserved. Anchored, then
 * shifted by offset. No clamp — overlay may extend past the frame by design.
 */
export function computeOverlayDraw(
  overlay: Sized, transform: OverlayTransform, frame: Format,
): DestRect {
  const aspect = overlay.height / overlay.width;
  const dw = frame.width * transform.scale;
  const dh = dw * aspect;
  let dy: number;
  switch (transform.anchor) {
    case 'top': dy = 0; break;
    case 'bottom': dy = frame.height - dh; break;
    default: dy = (frame.height - dh) / 2;
  }
  const dx = (frame.width - dw) / 2 + transform.offset.x;
  dy += transform.offset.y;
  return { dx, dy, dw, dh };
}

/**
 * When the output format changes, keep the user's zoom but recenter the pan
 * (the previous pan was in the old frame's pixel space). Re-clamped by the
 * renderer via computePhotoDraw on the next draw.
 */
export function refitOnFormatChange(prev: PhotoTransform): PhotoTransform {
  return { zoom: prev.zoom, offset: { x: 0, y: 0 } };
}

/** True if the source image must be upscaled to cover the frame (quality warning). */
export function isUpscaling(img: Sized, frame: Format): boolean {
  return coverScale(img.width, img.height, frame.width, frame.height) > 1;
}
