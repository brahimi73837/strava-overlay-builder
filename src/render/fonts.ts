import { FONT } from './context';
import barlowBold from '../assets/fonts/Barlow-Bold.ttf?url';
import barlowSemi from '../assets/fonts/Barlow-SemiBold.ttf?url';
import condBold from '../assets/fonts/BarlowCondensed-Bold.ttf?url';
import condSemi from '../assets/fonts/BarlowCondensed-SemiBold.ttf?url';
import condMed from '../assets/fonts/BarlowCondensed-Medium.ttf?url';

const DEFS: [string, string][] = [
  [FONT.sansBold, barlowBold],
  [FONT.sansSemi, barlowSemi],
  [FONT.condBold, condBold],
  [FONT.condSemi, condSemi],
  [FONT.condMed, condMed],
];

let loaded: Promise<void> | null = null;

/**
 * Load and register all overlay fonts. Canvas silently falls back to a default
 * face if a font isn't ready at draw time, so callers must await this before
 * rendering manual-mode text (research R5).
 */
export function loadFonts(): Promise<void> {
  if (loaded) return loaded;
  loaded = Promise.all(
    DEFS.map(async ([family, url]) => {
      const face = new FontFace(family, `url(${url})`);
      await face.load();
      document.fonts.add(face);
    }),
  ).then(() => undefined);
  return loaded;
}
