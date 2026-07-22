import type {
  FormatId, ManualStats, OverlayTransform, PhotoTransform, Scrim,
} from '../core/types';
import { FORMATS } from '../core/formats';
import type { DecodedImage } from '../image/decode';
import type { RenderScene } from '../render/scene';

export type AdjustTarget = 'photo' | 'overlay';
export type OverlayMode = 'upload' | 'manual';

export interface AppState {
  photo: DecodedImage | null;
  photoTransform: PhotoTransform;
  formatId: FormatId;
  overlayMode: OverlayMode;
  uploadOverlay: DecodedImage | null;
  manual: ManualStats;
  overlayTransform: OverlayTransform;
  scrim: Scrim;
  adjust: AdjustTarget;
  exportType: 'image/png' | 'image/jpeg';
  /** True when the uploaded overlay PNG has no transparency (would hide the photo). */
  overlayOpaque: boolean;
}

export const initialState: AppState = {
  photo: null,
  photoTransform: { zoom: 1, offset: { x: 0, y: 0 } },
  formatId: 'story',
  overlayMode: 'upload',
  uploadOverlay: null,
  manual: {
    distance: { value: '', unit: 'km' },
    pace: { value: '', unit: '/km' },
    time: '',
    title: '',
  },
  overlayTransform: { scale: 1, offset: { x: 0, y: 0 }, anchor: 'center' },
  scrim: { type: 'none', strength: 0.35 },
  adjust: 'photo',
  exportType: 'image/png',
  overlayOpaque: false,
};

/** Compute user-facing warnings purely from state (no side effects). */
export function computeWarnings(s: AppState): string[] {
  const w: string[] = [];
  if (s.photo) {
    const fmt = FORMATS[s.formatId];
    const cover = Math.max(fmt.width / s.photo.width, fmt.height / s.photo.height);
    if (cover > 1) w.push('Photo is smaller than the target — it will be upscaled and may look soft.');
  }
  if (s.overlayMode === 'upload' && s.uploadOverlay && s.overlayOpaque) {
    w.push('This overlay has no transparency, so it covers the photo. Use Strava’s “Share → without background” export.');
  }
  return w;
}

/** True if manual mode has at least one stat worth rendering. */
export function hasManualStats(m: ManualStats): boolean {
  return Boolean(m.distance?.value || m.pace?.value || m.time || m.title);
}

// ImageBitmap has width/height and is a valid CanvasImageSource, so it satisfies
// the renderer's Drawable directly.
const drawable = (d: DecodedImage) => d.bitmap as unknown as import('../render/context').Drawable;

/** Build the pure RenderScene the renderer consumes from UI state. */
export function toRenderScene(s: AppState): RenderScene {
  const format = FORMATS[s.formatId];
  const scene: RenderScene = {
    format,
    photo: s.photo ? drawable(s.photo) : undefined,
    photoTransform: s.photoTransform,
    overlayTransform: s.overlayTransform,
    scrim: s.scrim,
  };
  if (s.overlayMode === 'upload' && s.uploadOverlay) {
    scene.overlay = { mode: 'upload', image: drawable(s.uploadOverlay) };
  } else if (s.overlayMode === 'manual' && hasManualStats(s.manual)) {
    scene.overlay = { mode: 'manual', stats: s.manual };
  }
  return scene;
}
