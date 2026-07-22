import type { Ctx2D } from '../render/context';
import { render } from '../render/drawScene';
import type { RenderScene } from '../render/scene';

export interface ExportOptions {
  type: 'image/png' | 'image/jpeg';
  quality?: number;
}

/**
 * Render a scene into a fresh canvas at the format's exact pixel dimensions.
 * This is the single export surface; the preview draws the same scene into a
 * CSS-scaled canvas, guaranteeing WYSIWYG (Constitution Art. III / NFR3).
 * Fonts must be loaded before calling for manual mode (see render/fonts).
 */
export function renderSceneToCanvas(scene: RenderScene): HTMLCanvasElement {
  const canvas = document.createElement('canvas');
  canvas.width = scene.format.width;
  canvas.height = scene.format.height;
  const ctx = canvas.getContext('2d');
  if (!ctx) throw new Error('Canvas 2D context unavailable in this browser.');
  render(ctx as unknown as Ctx2D, scene);
  return canvas;
}

export function canvasToBlob(
  canvas: HTMLCanvasElement,
  opts: ExportOptions,
): Promise<Blob> {
  return new Promise((resolve, reject) => {
    canvas.toBlob(
      (blob) => (blob ? resolve(blob) : reject(new Error('Failed to encode image.'))),
      opts.type,
      opts.quality,
    );
  });
}

export function buildFilename(formatId: string, type: ExportOptions['type']): string {
  const ext = type === 'image/png' ? 'png' : 'jpg';
  const stamp = new Date().toISOString().slice(0, 19).replace(/[:T]/g, '-');
  return `strava-overlay-${formatId}-${stamp}.${ext}`;
}

export function downloadBlob(blob: Blob, filename: string): void {
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = filename;
  document.body.appendChild(a);
  a.click();
  a.remove();
  // Revoke after the click has a chance to start the download.
  setTimeout(() => URL.revokeObjectURL(url), 4000);
}

/**
 * Share via the Web Share API when the browser can share files (E16), otherwise
 * signal the caller to fall back to download. Returns true if shared.
 */
export async function shareBlob(blob: Blob, filename: string): Promise<boolean> {
  const file = new File([blob], filename, { type: blob.type });
  const nav = navigator as Navigator & {
    canShare?: (data?: ShareData) => boolean;
  };
  if (typeof navigator.share === 'function' && nav.canShare?.({ files: [file] })) {
    try {
      await navigator.share({ files: [file], title: 'Strava overlay' });
      return true;
    } catch (err) {
      // User cancelled or share failed; caller may fall back to download.
      if ((err as Error).name === 'AbortError') return false;
      return false;
    }
  }
  return false;
}
