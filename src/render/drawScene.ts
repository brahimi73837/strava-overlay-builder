import { computeOverlayDraw, computePhotoDraw } from '../core/geometry';
import type { Scrim } from '../core/types';
import type { Ctx2D } from './context';
import { drawManualOverlay } from './manualOverlay';
import type { RenderScene } from './scene';

function drawScrim(ctx: Ctx2D, scrim: Scrim, W: number, H: number): void {
  if (scrim.type === 'none' || scrim.strength <= 0) return;
  const a = Math.min(1, Math.max(0, scrim.strength));
  if (scrim.type === 'full') {
    ctx.fillStyle = `rgba(0,0,0,${a})`;
    ctx.fillRect(0, 0, W, H);
    return;
  }
  const grad = scrim.type === 'bottom'
    ? ctx.createLinearGradient(0, H * 0.4, 0, H)
    : ctx.createLinearGradient(0, H, 0, H * 0.45);
  grad.addColorStop(0, 'rgba(0,0,0,0)');
  grad.addColorStop(1, `rgba(0,0,0,${a})`);
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, W, H);
}

/**
 * The single render path (Constitution Art. III): draws the full scene into a
 * target-pixel context. Used by both the browser preview/export and the Node QA
 * harness. Draw order: background → photo → scrim → overlay.
 */
export function render(ctx: Ctx2D, scene: RenderScene): void {
  const { format } = scene;
  const W = format.width;
  const H = format.height;

  // Background (shows only if photo somehow fails to cover; it always should).
  ctx.fillStyle = '#000000';
  ctx.fillRect(0, 0, W, H);

  if (scene.photo) {
    const r = computePhotoDraw(scene.photo, scene.photoTransform, format);
    ctx.drawImage(scene.photo, r.sx, r.sy, r.sw, r.sh, r.dx, r.dy, r.dw, r.dh);
  }

  drawScrim(ctx, scene.scrim, W, H);

  if (!scene.overlay) return;

  if (scene.overlay.mode === 'upload') {
    const r = computeOverlayDraw(scene.overlay.image, scene.overlayTransform, format);
    ctx.drawImage(scene.overlay.image, r.dx, r.dy, r.dw, r.dh);
    return;
  }

  // Manual overlay: apply transform (scale about center + offset) then draw stats.
  const t = scene.overlayTransform;
  ctx.save();
  ctx.translate(W / 2 + t.offset.x, H / 2 + t.offset.y);
  ctx.scale(t.scale, t.scale);
  ctx.translate(-W / 2, -H / 2);
  drawManualOverlay(ctx, scene.overlay.stats, format, scene.overlay.route);
  ctx.restore();
}
