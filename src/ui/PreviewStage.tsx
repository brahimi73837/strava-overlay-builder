import { useEffect, useRef } from 'react';
import type { Ctx2D } from '../render/context';
import { render } from '../render/drawScene';
import type { AdjustTarget, AppState } from './state';
import { toRenderScene } from './state';

interface Props {
  state: AppState;
  fontsReady: boolean;
  onPan: (target: AdjustTarget, dx: number, dy: number) => void;
  onZoom: (target: AdjustTarget, factor: number) => void;
}

/**
 * The single WYSIWYG surface: a canvas at the format's exact pixel size, scaled
 * down by CSS. Pointer drag pans and wheel zooms the active layer (photo or
 * overlay); deltas are converted from screen px to target px so the tested
 * geometry clamp stays authoritative.
 */
export function PreviewStage({ state, fontsReady, onPan, onZoom }: Props) {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const dragRef = useRef<{ x: number; y: number } | null>(null);
  const scene = toRenderScene(state);

  // Redraw whenever the scene or font readiness changes. fontsReady is a dep so
  // manual text repaints once fonts finish loading.
  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    if (canvas.width !== scene.format.width || canvas.height !== scene.format.height) {
      canvas.width = scene.format.width;
      canvas.height = scene.format.height;
    }
    const ctx = canvas.getContext('2d');
    if (!ctx) return;
    try {
      render(ctx as unknown as Ctx2D, scene);
    } catch (err) {
      // A single bad draw must never wedge the preview; log and keep the app alive.
      console.error('render failed', err);
    }
  });

  const screenToTarget = () => {
    const canvas = canvasRef.current;
    if (!canvas) return 1;
    const rect = canvas.getBoundingClientRect();
    return rect.width > 0 ? canvas.width / rect.width : 1;
  };

  const handleDown = (e: React.PointerEvent) => {
    if (!state.photo) return;
    (e.target as Element).setPointerCapture(e.pointerId);
    dragRef.current = { x: e.clientX, y: e.clientY };
  };
  const handleMove = (e: React.PointerEvent) => {
    if (!dragRef.current) return;
    const k = screenToTarget();
    const dx = (e.clientX - dragRef.current.x) * k;
    const dy = (e.clientY - dragRef.current.y) * k;
    dragRef.current = { x: e.clientX, y: e.clientY };
    onPan(state.adjust, dx, dy);
  };
  const handleUp = (e: React.PointerEvent) => {
    dragRef.current = null;
    try { (e.target as Element).releasePointerCapture(e.pointerId); } catch { /* noop */ }
  };
  const handleWheel = (e: React.WheelEvent) => {
    if (!state.photo) return;
    onZoom(state.adjust, e.deltaY < 0 ? 1.04 : 1 / 1.04);
  };

  void fontsReady;

  return (
    <div className="stage">
      <canvas
        ref={canvasRef}
        className="stage-canvas"
        style={{ aspectRatio: `${scene.format.width} / ${scene.format.height}` }}
        onPointerDown={handleDown}
        onPointerMove={handleMove}
        onPointerUp={handleUp}
        onPointerCancel={handleUp}
        onWheel={handleWheel}
        aria-label="Composite preview"
      />
      {!state.photo && (
        <div className="stage-empty">
          <p>Add a photo to start</p>
        </div>
      )}
    </div>
  );
}
