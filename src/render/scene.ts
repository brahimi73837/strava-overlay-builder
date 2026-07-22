import type {
  Format, ManualStats, OverlayTransform, PhotoTransform, Scrim,
} from '../core/types';
import type { Drawable } from './context';

export type RenderOverlay =
  | { mode: 'upload'; image: Drawable }
  | { mode: 'manual'; stats: ManualStats; route?: Drawable };

/** Everything render() needs: pure geometry from core + actual drawable images. */
export interface RenderScene {
  format: Format;
  photo?: Drawable;
  photoTransform: PhotoTransform;
  overlay?: RenderOverlay;
  overlayTransform: OverlayTransform;
  scrim: Scrim;
}
