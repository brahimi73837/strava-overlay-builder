import type { Format, FormatId } from './types';

// Instagram target sizes. Width fixed at 1080 (IG's canonical upload width).
export const FORMATS: Record<FormatId, Format> = {
  story: { id: 'story', label: 'Story 9:16', width: 1080, height: 1920 },
  post: { id: 'post', label: 'Post 4:5', width: 1080, height: 1350 },
  square: { id: 'square', label: 'Square 1:1', width: 1080, height: 1080 },
};

export const DEFAULT_FORMAT: FormatId = 'story';

export const FORMAT_LIST: Format[] = [FORMATS.story, FORMATS.post, FORMATS.square];
