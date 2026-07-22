# Strava Overlay Builder

Blend a post-run athlete photo with Strava stats into a share-ready Instagram
image — **entirely in your browser**. No upload, no server, nothing stored.

**▶ Live app:** https://brahimi73837.github.io/strava-overlay-builder/

## What it does
- Add any photo (any resolution / orientation; phone EXIF rotation handled).
- Add the overlay two ways:
  - **Upload** a transparent Strava export (in Strava: *Share → without background*), or
  - **Type stats** (distance / pace / time / title) and it renders a Strava-style overlay.
- Pick a format: **Story 9:16** (default), **Post 4:5**, **Square 1:1**.
- Drag on the preview to reposition, scroll / slider to zoom (photo or overlay).
- Add a legibility scrim so white text stays readable on bright photos.
- Download PNG / JPG at exact Instagram pixel sizes, or Share (Web Share API).

## Privacy
Everything runs client-side. Your image bytes never leave your device — there is
no backend and nothing is stored. That is also what makes the app safe to embed
anywhere.

## Develop
```bash
npm install
npm run dev      # http://localhost:5173
npm run build    # static bundle in dist/
npm test         # geometry unit tests (Vitest)
```

## How it's built
- **Pure core** (`src/core`) — fit / crop / overlay geometry, no DOM, unit-tested.
- **Renderer** (`src/render`) — one `render(ctx, scene)` drives the preview and the
  export from a single code path, so what you see is exactly what downloads.
- **Image pipeline** (`src/image`) — decode (EXIF + large-image guard) and export.
- **UI** (`src/ui`) — a thin React shell over one composite canvas.

Stack: React + TypeScript + Vite. Deployed as a static bundle to GitHub Pages.

## Embedding
The build is a self-contained static bundle with a relative base path, so it drops
into an `<iframe>` or any static host with no backend:
```html
<iframe src="https://brahimi73837.github.io/strava-overlay-builder/"
        style="width:100%;height:900px;border:0"></iframe>
```

## Notes
Not affiliated with Strava. “STRAVA” is a trademark of Strava, Inc. The typed-stats
mode uses the open-source Barlow typeface as a close stand-in for Strava's font.

Licensed under the [MIT License](LICENSE).
