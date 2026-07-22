// Core data contracts (see specs/001-overlay-builder/data-model.md).
// Pure: no DOM/Canvas imports. Bitmaps are referenced by a minimal shape so the
// core can run in Node (QA harness) and the browser alike.

export type FormatId = 'story' | 'post' | 'square';

export interface Format {
  id: FormatId;
  label: string;
  width: number;
  height: number;
}

/** Minimal bitmap contract shared by browser ImageBitmap and node-canvas images. */
export interface Sized {
  width: number;
  height: number;
}

export interface PhotoTransform {
  /** >= 1, multiplies the cover-fit scale (extra zoom-in). */
  zoom: number;
  /** Pan in target pixels; clamped so the photo always covers the frame. */
  offset: { x: number; y: number };
}

export type OverlayMode = 'upload' | 'manual';

export interface DistanceStat { value: string; unit: 'km' | 'mi' }
export interface PaceStat { value: string; unit: '/km' | '/mi' }

export interface ManualStats {
  distance?: DistanceStat;
  pace?: PaceStat;
  time?: string;
  title?: string;
}

export interface OverlayTransform {
  /** Relative to the fit-to-frame-width baseline (1 = fit width). */
  scale: number;
  offset: { x: number; y: number };
  anchor: 'center' | 'bottom' | 'top';
}

export type ScrimType = 'none' | 'bottom' | 'top' | 'full';
export interface Scrim {
  type: ScrimType;
  /** 0..1 opacity of the black scrim. */
  strength: number;
}

/** Rectangle in target pixels: source crop rect + destination draw rect. */
export interface DrawRect {
  sx: number; sy: number; sw: number; sh: number;
  dx: number; dy: number; dw: number; dh: number;
}

/** Destination-only rect (overlay draws whole source). */
export interface DestRect {
  dx: number; dy: number; dw: number; dh: number;
}
