// Minimal structural 2D context shared by browser CanvasRenderingContext2D and
// @napi-rs/canvas's context. Only the members the renderer actually uses are
// declared, so the same drawScene() code runs in the browser and in Node QA.

export interface Gradient {
  addColorStop(offset: number, color: string): void;
}

export interface Drawable {
  width: number;
  height: number;
}

export interface Ctx2D {
  fillStyle: string | Gradient;
  font: string;
  textAlign: 'left' | 'right' | 'center' | 'start' | 'end';
  textBaseline: 'top' | 'middle' | 'bottom' | 'alphabetic' | 'hanging' | 'ideographic';
  globalAlpha: number;
  save(): void;
  restore(): void;
  translate(x: number, y: number): void;
  scale(x: number, y: number): void;
  fillRect(x: number, y: number, w: number, h: number): void;
  fillText(text: string, x: number, y: number): void;
  measureText(text: string): { width: number };
  createLinearGradient(x0: number, y0: number, x1: number, y1: number): Gradient;
  drawImage(img: Drawable, dx: number, dy: number, dw: number, dh: number): void;
  drawImage(
    img: Drawable,
    sx: number, sy: number, sw: number, sh: number,
    dx: number, dy: number, dw: number, dh: number,
  ): void;
}

/** Canonical font family names, registered identically in browser and Node. */
export const FONT = {
  sansBold: 'BarlowBold',
  sansSemi: 'BarlowSemiBold',
  condBold: 'BarlowCondensedBold',
  condSemi: 'BarlowCondensedSemiBold',
  condMed: 'BarlowCondensedMedium',
} as const;

/** Strava brand orange. */
export const STRAVA_ORANGE = '#FC4C02';
