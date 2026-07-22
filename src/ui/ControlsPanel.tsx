import { useRef } from 'react';
import { FORMAT_LIST } from '../core/formats';
import type { ScrimType } from '../core/types';
import type { AppState, OverlayMode } from './state';

interface Props {
  state: AppState;
  update: (patch: Partial<AppState>) => void;
  onPhotoFile: (file: File) => void;
  onOverlayFile: (file: File) => void;
  onExport: () => void;
  onShare: () => void;
  onReset: () => void;
  canShare: boolean;
  warnings: string[];
  busy: boolean;
}

const SCRIMS: { id: ScrimType; label: string }[] = [
  { id: 'none', label: 'None' },
  { id: 'bottom', label: 'Bottom' },
  { id: 'top', label: 'Top' },
  { id: 'full', label: 'Full' },
];

export function ControlsPanel(p: Props) {
  const { state, update } = p;
  const photoInput = useRef<HTMLInputElement>(null);
  const overlayInput = useRef<HTMLInputElement>(null);

  const setManual = (patch: Partial<AppState['manual']>) =>
    update({ manual: { ...state.manual, ...patch } });
  const setScrim = (patch: Partial<AppState['scrim']>) =>
    update({ scrim: { ...state.scrim, ...patch } });
  const setOverlayT = (patch: Partial<AppState['overlayTransform']>) =>
    update({ overlayTransform: { ...state.overlayTransform, ...patch } });

  const activeZoom = state.adjust === 'photo' ? state.photoTransform.zoom : state.overlayTransform.scale;
  const setActiveZoom = (v: number) => {
    if (state.adjust === 'photo') {
      update({ photoTransform: { ...state.photoTransform, zoom: v } });
    } else {
      setOverlayT({ scale: v });
    }
  };

  const overlayPresent = state.overlayMode === 'upload' ? Boolean(state.uploadOverlay) : true;

  return (
    <aside className="controls">
      {p.warnings.length > 0 && (
        <div className="warnings" role="status">
          {p.warnings.map((w) => <p key={w}>⚠︎ {w}</p>)}
        </div>
      )}

      <section>
        <h2>1 · Photo</h2>
        <input
          ref={photoInput} type="file" accept="image/*" hidden data-testid="photo-input"
          onClick={(e) => { (e.currentTarget as HTMLInputElement).value = ''; }}
          onChange={(e) => { const f = e.target.files?.[0]; if (f) p.onPhotoFile(f); e.target.value = ''; }}
        />
        <button className="btn" onClick={() => photoInput.current?.click()}>
          {state.photo ? 'Replace photo' : 'Choose photo'}
        </button>
      </section>

      <section>
        <h2>2 · Format</h2>
        <div className="segmented">
          {FORMAT_LIST.map((f) => (
            <button
              key={f.id}
              className={state.formatId === f.id ? 'seg on' : 'seg'}
              onClick={() => update({ formatId: f.id })}
            >{f.label}</button>
          ))}
        </div>
      </section>

      <section>
        <h2>3 · Overlay</h2>
        <div className="segmented">
          {(['upload', 'manual'] as OverlayMode[]).map((m) => (
            <button
              key={m}
              className={state.overlayMode === m ? 'seg on' : 'seg'}
              onClick={() => update({ overlayMode: m })}
            >{m === 'upload' ? 'Upload PNG' : 'Type stats'}</button>
          ))}
        </div>

        {state.overlayMode === 'upload' ? (
          <div className="field-group">
            <input
              ref={overlayInput} type="file" accept="image/png,image/webp" hidden data-testid="overlay-input"
              onClick={(e) => { (e.currentTarget as HTMLInputElement).value = ''; }}
              onChange={(e) => { const f = e.target.files?.[0]; if (f) p.onOverlayFile(f); e.target.value = ''; }}
            />
            <button className="btn" onClick={() => overlayInput.current?.click()}>
              {state.uploadOverlay ? 'Replace overlay PNG' : 'Choose transparent overlay PNG'}
            </button>
            <p className="hint">Export it from Strava as “Share → without background”.</p>
          </div>
        ) : (
          <div className="field-group">
            <label>Distance
              <span className="row">
                <input value={state.manual.distance?.value ?? ''} inputMode="decimal"
                  placeholder="4.44"
                  onChange={(e) => setManual({ distance: { value: e.target.value, unit: state.manual.distance?.unit ?? 'km' } })} />
                <select value={state.manual.distance?.unit ?? 'km'}
                  onChange={(e) => setManual({ distance: { value: state.manual.distance?.value ?? '', unit: e.target.value as 'km' | 'mi' } })}>
                  <option value="km">km</option><option value="mi">mi</option>
                </select>
              </span>
            </label>
            <label>Pace
              <span className="row">
                <input value={state.manual.pace?.value ?? ''} placeholder="7:39"
                  onChange={(e) => setManual({ pace: { value: e.target.value, unit: state.manual.pace?.unit ?? '/km' } })} />
                <select value={state.manual.pace?.unit ?? '/km'}
                  onChange={(e) => setManual({ pace: { value: state.manual.pace?.value ?? '', unit: e.target.value as '/km' | '/mi' } })}>
                  <option value="/km">/km</option><option value="/mi">/mi</option>
                </select>
              </span>
            </label>
            <label>Time
              <input value={state.manual.time ?? ''} placeholder="34m 0s"
                onChange={(e) => setManual({ time: e.target.value })} />
            </label>
            <label>Title (optional)
              <input value={state.manual.title ?? ''} placeholder="Morning Run"
                onChange={(e) => setManual({ title: e.target.value })} />
            </label>
          </div>
        )}
      </section>

      <section>
        <h2>4 · Adjust</h2>
        <div className="segmented">
          <button className={state.adjust === 'photo' ? 'seg on' : 'seg'}
            onClick={() => update({ adjust: 'photo' })}>Photo</button>
          <button className={state.adjust === 'overlay' ? 'seg on' : 'seg'}
            disabled={!overlayPresent}
            onClick={() => update({ adjust: 'overlay' })}>Overlay</button>
        </div>
        <p className="hint">Drag on the preview to move · scroll to zoom.</p>
        <label>{state.adjust === 'photo' ? 'Photo zoom' : 'Overlay size'}
          <input type="range" min={state.adjust === 'photo' ? 1 : 0.3} max={state.adjust === 'photo' ? 4 : 2}
            step="0.01" value={activeZoom}
            onChange={(e) => setActiveZoom(Number(e.target.value))} />
        </label>
      </section>

      <section>
        <h2>5 · Legibility</h2>
        <div className="segmented small">
          {SCRIMS.map((s) => (
            <button key={s.id} className={state.scrim.type === s.id ? 'seg on' : 'seg'}
              onClick={() => setScrim({ type: s.id })}>{s.label}</button>
          ))}
        </div>
        <label>Darkness
          <input type="range" min="0" max="1" step="0.02" value={state.scrim.strength}
            disabled={state.scrim.type === 'none'}
            onChange={(e) => setScrim({ strength: Number(e.target.value) })} />
        </label>
      </section>

      <section>
        <h2>6 · Export</h2>
        <div className="segmented small">
          <button className={state.exportType === 'image/png' ? 'seg on' : 'seg'}
            onClick={() => update({ exportType: 'image/png' })}>PNG</button>
          <button className={state.exportType === 'image/jpeg' ? 'seg on' : 'seg'}
            onClick={() => update({ exportType: 'image/jpeg' })}>JPG</button>
        </div>
        <div className="row">
          <button className="btn primary" data-testid="download" disabled={!state.photo || p.busy} onClick={p.onExport}>
            {p.busy ? 'Working…' : 'Download'}
          </button>
          {p.canShare && (
            <button className="btn" disabled={!state.photo || p.busy} onClick={p.onShare}>Share</button>
          )}
        </div>
        <button className="btn ghost" onClick={p.onReset}>Reset</button>
      </section>
    </aside>
  );
}
