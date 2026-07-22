import { useEffect, useMemo, useState } from 'react';
import { clampPan, coverScale } from '../core/geometry';
import { FORMATS } from '../core/formats';
import { decodeImage, DecodeError, overlayHasAlpha } from '../image/decode';
import {
  buildFilename, canvasToBlob, downloadBlob, renderSceneToCanvas, shareBlob,
} from '../image/exportImage';
import { loadFonts } from '../render/fonts';
import { ControlsPanel } from './ControlsPanel';
import { PreviewStage } from './PreviewStage';
import type { AdjustTarget, AppState } from './state';
import { computeWarnings, initialState, toRenderScene } from './state';

export function App() {
  const [state, setState] = useState<AppState>(initialState);
  const [fontsReady, setFontsReady] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);

  useEffect(() => { loadFonts().then(() => setFontsReady(true)).catch(() => setFontsReady(true)); }, []);

  const update = (patch: Partial<AppState>) => setState((s) => ({ ...s, ...patch }));

  // Warnings are derived from state — never set imperatively, so no update can be
  // dropped by a state change racing with an in-flight decode.
  const warnings = useMemo(() => computeWarnings(state), [state]);

  async function onPhotoFile(file: File) {
    setError(null);
    try {
      const img = await decodeImage(file);
      setState((s) => ({ ...s, photo: img, photoTransform: { zoom: 1, offset: { x: 0, y: 0 } } }));
    } catch (e) {
      setError(e instanceof DecodeError ? e.message : 'Could not load that photo.');
    }
  }

  async function onOverlayFile(file: File) {
    setError(null);
    try {
      const img = await decodeImage(file);
      const hasAlpha = await overlayHasAlpha(img.bitmap);
      setState((s) => ({ ...s, uploadOverlay: img, overlayMode: 'upload', overlayOpaque: !hasAlpha }));
    } catch (e) {
      setError(e instanceof DecodeError ? e.message : 'Could not load that overlay.');
    }
  }

  const onPan = (target: AdjustTarget, dx: number, dy: number) => {
    setState((s) => {
      if (target === 'photo') {
        if (!s.photo) return s;
        const fmt = FORMATS[s.formatId];
        const scale = coverScale(s.photo.width, s.photo.height, fmt.width, fmt.height) * Math.max(1, s.photoTransform.zoom);
        const raw = { x: s.photoTransform.offset.x + dx, y: s.photoTransform.offset.y + dy };
        const clamped = clampPan(raw, s.photo.width * scale, s.photo.height * scale, fmt.width, fmt.height);
        return { ...s, photoTransform: { ...s.photoTransform, offset: clamped } };
      }
      return {
        ...s,
        overlayTransform: {
          ...s.overlayTransform,
          offset: { x: s.overlayTransform.offset.x + dx, y: s.overlayTransform.offset.y + dy },
        },
      };
    });
  };

  const onZoom = (target: AdjustTarget, factor: number) => {
    setState((s) => {
      if (target === 'photo') {
        const zoom = Math.min(4, Math.max(1, s.photoTransform.zoom * factor));
        return { ...s, photoTransform: { ...s.photoTransform, zoom } };
      }
      const scale = Math.min(2, Math.max(0.3, s.overlayTransform.scale * factor));
      return { ...s, overlayTransform: { ...s.overlayTransform, scale } };
    });
  };

  async function exportImage(share: boolean) {
    if (!state.photo) return;
    setBusy(true);
    setError(null);
    try {
      if (!fontsReady) await loadFonts();
      const canvas = renderSceneToCanvas(toRenderScene(state));
      const blob = await canvasToBlob(canvas, { type: state.exportType, quality: 0.92 });
      const name = buildFilename(state.formatId, state.exportType);
      if (share) {
        const shared = await shareBlob(blob, name);
        if (!shared) downloadBlob(blob, name);
      } else {
        downloadBlob(blob, name);
      }
    } catch (e) {
      setError((e as Error).message || 'Export failed.');
    } finally {
      setBusy(false);
    }
  }

  function reset() {
    setState((s) => {
      s.photo?.bitmap.close?.();
      s.uploadOverlay?.bitmap.close?.();
      return { ...initialState };
    });
    setError(null);
  }

  const canShare = typeof navigator !== 'undefined' && typeof navigator.share === 'function';

  return (
    <div className="app">
      <header className="app-header">
        <h1>Strava Overlay Builder</h1>
        <p className="tagline">Blend your run photo with Strava stats — all in your browser, nothing uploaded.</p>
      </header>
      {error && <div className="error" role="alert">{error}</div>}
      <div className="layout">
        <PreviewStage state={state} fontsReady={fontsReady} onPan={onPan} onZoom={onZoom} />
        <ControlsPanel
          state={state}
          update={update}
          onPhotoFile={onPhotoFile}
          onOverlayFile={onOverlayFile}
          onExport={() => exportImage(false)}
          onShare={() => exportImage(true)}
          onReset={reset}
          canShare={canShare}
          warnings={warnings}
          busy={busy}
        />
      </div>
      <footer className="app-footer">
        <p>Private by design · not affiliated with Strava · STRAVA is a trademark of Strava, Inc.</p>
      </footer>
    </div>
  );
}
