# EverAfter client

The React + Vite + Tailwind front end for EverAfter.

## Routes

| Path | Description |
|------|-------------|
| `/` | Landing page |
| `/login`, `/register` | Account access |
| `/dashboard` | Your cards, search/filter, duplicate/delete/share |
| `/cards/new` | New card editor |
| `/cards/:id/edit` | Full editor with live preview |
| `/card/:slug` | Public card (no account needed) |

## Local development

Start the API on `:4000`, then:

```bash
npm install
npm run dev
```

Vite proxies `/api` and `/p` to `localhost:4000`, so session cookies work on
the same origin. No `.env` is needed locally.

## Production

```bash
npm run build
```

Set `VITE_API_URL` to the API origin (for example
`https://everafter-api.onrender.com`), and set the server's `CLIENT_ORIGIN` to
this app's exact URL. `vercel.json` rewrites SPA routes to `index.html`.

## What the editor covers

- Details: occasion, names, dates, title/dedication, greeting starters,
  reveal style, countdown.
- Photos: upload, reorder, cover choice, captions/place, non-destructive looks,
  frames, rotation, grain/vignette and stickers.
- Story: ordered memories with optional attached photos.
- Letter: body, signature, font, closing line, writing prompts.
- Design: eight themes, layout/gallery style, motion, sections order, paper/tape
  textures, decorative stickers, gift message and ambient music mood.
- Share: publish checklist, password/expiry/guestbook privacy, link, WhatsApp,
  native share, QR download, guestbook moderation and reaction summary.

## Structure

```
src/
  api.ts          fetch wrapper with friendly ApiError
  auth.tsx        session-backed auth context
  audio.ts        generative Web Audio ambience
  presets.ts      cached /design/options + resilient fallbacks
  theme.ts        themes, fonts, date/countdown helpers
  types.ts        shared API types
  components/     CardView, SharePanel, Toaster
  pages/          Landing, Auth, Dashboard, Editor, Public
```
