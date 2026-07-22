import type { Format, ManualStats } from '../core/types';
import { computeOverlayDraw } from '../core/geometry';
import { FONT } from './context';
import type { Ctx2D, Drawable } from './context';

/** Draw centered text with manual letter-tracking (canvas letterSpacing is unreliable in Node). */
function drawTracked(
  ctx: Ctx2D, text: string, cx: number, y: number, tracking: number,
): void {
  if (tracking === 0) {
    ctx.textAlign = 'center';
    ctx.fillText(text, cx, y);
    return;
  }
  ctx.textAlign = 'left';
  const chars = [...text];
  const widths = chars.map((c) => ctx.measureText(c).width + tracking);
  const total = widths.reduce((a, b) => a + b, 0) - tracking;
  let x = cx - total / 2;
  chars.forEach((c, i) => {
    ctx.fillText(c, x, y);
    x += widths[i];
  });
}

interface StatLine { label: string; value: string }

function buildLines(stats: ManualStats): StatLine[] {
  const lines: StatLine[] = [];
  if (stats.distance?.value) {
    lines.push({ label: 'Distance', value: `${stats.distance.value} ${stats.distance.unit}` });
  }
  if (stats.pace?.value) {
    lines.push({ label: 'Pace', value: `${stats.pace.value} ${stats.pace.unit}` });
  }
  if (stats.time) lines.push({ label: 'Time', value: stats.time });
  return lines;
}

/**
 * Render the Strava-style stat stack for manual mode, sized to the frame.
 * Layout is proportional to frame width so it holds across formats.
 * Draws (top→bottom): optional title, stat groups, optional route, STRAVA wordmark.
 */
export function drawManualOverlay(
  ctx: Ctx2D, stats: ManualStats, frame: Format, route?: Drawable,
): void {
  const W = frame.width;
  const H = frame.height;
  const cx = W / 2;
  const unit = W / 1080; // scale factor relative to the 1080 baseline

  const labelSize = 34 * unit;
  const valueSize = 132 * unit;
  const titleSize = 46 * unit;
  const groupGap = 58 * unit;
  const labelToValue = 8 * unit;

  const lines = buildLines(stats);

  // Center the stat block around ~0.30H to mirror the Strava sample layout
  // (stats upper-mid, wordmark lower). Proportional to height so it holds across
  // formats; the whole block is still draggable via the overlay transform.
  const groupHeight = labelSize + labelToValue + valueSize;
  const blockH = lines.length * groupHeight + Math.max(0, lines.length - 1) * groupGap
    + (stats.title ? titleSize * 1.6 : 0);
  let y = H * 0.30 - blockH / 2;

  ctx.textBaseline = 'top';

  if (stats.title) {
    ctx.font = `${titleSize}px "${FONT.condSemi}"`;
    ctx.fillStyle = '#ffffff';
    ctx.globalAlpha = 0.95;
    drawTracked(ctx, stats.title.toUpperCase(), cx, y, 2 * unit);
    ctx.globalAlpha = 1;
    y += titleSize * 1.6;
  }

  for (const line of lines) {
    // Label
    ctx.font = `${labelSize}px "${FONT.condSemi}"`;
    ctx.fillStyle = '#ffffff';
    ctx.globalAlpha = 0.7;
    drawTracked(ctx, line.label, cx, y, 3 * unit);
    ctx.globalAlpha = 1;
    y += labelSize + labelToValue;

    // Value
    ctx.font = `${valueSize}px "${FONT.sansBold}"`;
    ctx.fillStyle = '#ffffff';
    drawTracked(ctx, line.value, cx, y, 0);
    y += valueSize + groupGap;
  }

  // Optional route line, centered, in the lower-middle band (matches sample).
  if (route) {
    const t = { scale: 0.42, offset: { x: 0, y: 0 }, anchor: 'center' as const };
    const r = computeOverlayDraw(route, t, frame);
    ctx.drawImage(route, r.dx, H * 0.58, r.dw, r.dh);
  }

  // STRAVA wordmark ~0.86H, white to mirror the sample's lower-center placement.
  const markSize = 54 * unit;
  ctx.font = `${markSize}px "${FONT.condBold}"`;
  ctx.fillStyle = '#ffffff';
  ctx.textBaseline = 'alphabetic';
  drawTracked(ctx, 'STRAVA', cx, H * 0.86, 6 * unit);
}
