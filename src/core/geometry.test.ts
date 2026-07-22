import { describe, it, expect } from 'vitest';
import {
  coverScale, clampPan, computePhotoDraw, computeOverlayDraw,
  refitOnFormatChange, isUpscaling,
} from './geometry';
import { FORMATS } from './formats';
import type { OverlayTransform, PhotoTransform } from './types';

const story = FORMATS.story; // 1080x1920
const square = FORMATS.square; // 1080x1080
const noPan: PhotoTransform = { zoom: 1, offset: { x: 0, y: 0 } };

describe('coverScale', () => {
  it('scales up a small image to cover', () => {
    expect(coverScale(540, 960, 1080, 1920)).toBe(2);
  });
  it('picks the larger ratio (landscape into portrait frame) — E1', () => {
    // 2048x1366 into 1080x1920: max(1080/2048, 1920/1366)= max(.527,1.405)=1.405
    expect(coverScale(2048, 1366, 1080, 1920)).toBeCloseTo(1920 / 1366, 6);
  });
  it('portrait into square crops top/bottom — E2', () => {
    // 1366x2048 into 1080x1080: max(1080/1366, 1080/2048)= .790
    expect(coverScale(1366, 2048, 1080, 1080)).toBeCloseTo(1080 / 1366, 6);
  });
  it('guards zero dims', () => {
    expect(coverScale(0, 0, 1080, 1920)).toBe(1);
  });
});

describe('computePhotoDraw covers the frame', () => {
  const cases = [
    { name: 'landscape', w: 2048, h: 1366 },
    { name: 'portrait', w: 1366, h: 2048 },
    { name: 'square src', w: 1000, h: 1000 },
    { name: 'tiny', w: 200, h: 150 },
  ];
  for (const c of cases) {
    it(`${c.name} fully covers story frame with no gutters`, () => {
      const r = computePhotoDraw({ width: c.w, height: c.h }, noPan, story);
      // destination must cover [0,frameW] x [0,frameH]
      expect(r.dx).toBeLessThanOrEqual(0.0001);
      expect(r.dy).toBeLessThanOrEqual(0.0001);
      expect(r.dx + r.dw).toBeGreaterThanOrEqual(story.width - 0.0001);
      expect(r.dy + r.dh).toBeGreaterThanOrEqual(story.height - 0.0001);
    });
  }
});

describe('clampPan', () => {
  it('pins pan to 0 when image exactly fits', () => {
    expect(clampPan({ x: 50, y: 50 }, 1080, 1920, 1080, 1920)).toEqual({ x: 0, y: 0 });
  });
  it('limits pan to the overhang', () => {
    // scaled 1280 wide vs 1080 frame -> maxX = 100
    const p = clampPan({ x: 999, y: -999 }, 1280, 2120, 1080, 1920);
    expect(p.x).toBe(100);
    expect(p.y).toBe(-100);
  });
  it('keeps in-range values untouched', () => {
    expect(clampPan({ x: 30, y: -30 }, 1280, 2120, 1080, 1920)).toEqual({ x: 30, y: -30 });
  });
});

describe('computePhotoDraw with zoom + pan stays covering — E3/clamp', () => {
  it('zoomed image can pan but never reveals a gutter', () => {
    const t: PhotoTransform = { zoom: 1.5, offset: { x: 5000, y: -5000 } };
    const r = computePhotoDraw({ width: 2048, height: 1366 }, t, story);
    expect(r.dx).toBeLessThanOrEqual(0.0001);
    expect(r.dy).toBeLessThanOrEqual(0.0001);
    expect(r.dx + r.dw).toBeGreaterThanOrEqual(story.width - 0.0001);
    expect(r.dy + r.dh).toBeGreaterThanOrEqual(story.height - 0.0001);
  });
  it('zoom below 1 is clamped to 1', () => {
    const t: PhotoTransform = { zoom: 0.2, offset: { x: 0, y: 0 } };
    const r = computePhotoDraw({ width: 2048, height: 1366 }, t, story);
    const base = computePhotoDraw({ width: 2048, height: 1366 }, noPan, story);
    expect(r.dw).toBeCloseTo(base.dw, 6);
  });
});

describe('computeOverlayDraw — E7/E8', () => {
  const t = (o: Partial<OverlayTransform>): OverlayTransform => ({
    scale: 1, offset: { x: 0, y: 0 }, anchor: 'center', ...o,
  });
  it('fits to frame width at scale 1, preserving aspect — E7', () => {
    const r = computeOverlayDraw({ width: 1080, height: 1920 }, t({}), story);
    expect(r.dw).toBe(1080);
    expect(r.dh).toBeCloseTo(1920, 6);
    expect(r.dx).toBeCloseTo(0, 6);
  });
  it('scales smaller overlay and centers it — E8', () => {
    const r = computeOverlayDraw({ width: 500, height: 250 }, t({ scale: 0.5 }), story);
    expect(r.dw).toBe(540);
    expect(r.dh).toBeCloseTo(270, 6);
    expect(r.dx).toBeCloseTo((1080 - 540) / 2, 6);
  });
  it('anchors bottom and top correctly', () => {
    const bottom = computeOverlayDraw({ width: 1080, height: 540 }, t({ anchor: 'bottom' }), story);
    expect(bottom.dy).toBeCloseTo(story.height - bottom.dh, 6);
    const top = computeOverlayDraw({ width: 1080, height: 540 }, t({ anchor: 'top' }), story);
    expect(top.dy).toBeCloseTo(0, 6);
  });
  it('applies offset on top of anchor', () => {
    const r = computeOverlayDraw({ width: 1080, height: 540 }, t({ offset: { x: 20, y: -40 } }), story);
    expect(r.dx).toBeCloseTo((1080 - 1080) / 2 + 20, 6);
  });
});

describe('refitOnFormatChange — E17', () => {
  it('keeps zoom, recenters pan', () => {
    const prev: PhotoTransform = { zoom: 1.8, offset: { x: 100, y: -200 } };
    expect(refitOnFormatChange(prev)).toEqual({ zoom: 1.8, offset: { x: 0, y: 0 } });
  });
});

describe('isUpscaling — E3 warning', () => {
  it('flags a small source', () => {
    expect(isUpscaling({ width: 400, height: 400 }, story)).toBe(true);
  });
  it('does not flag a large source', () => {
    expect(isUpscaling({ width: 4000, height: 4000 }, square)).toBe(false);
  });
});
