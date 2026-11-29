# EverAfter

**Your story. Your forever.**

EverAfter turns photos, small memories and a letter into a beautiful, interactive
digital celebration card. The recipient opens an envelope, walks through a photo
gallery, reads a letter on textured paper, counts the years together, leaves a
guestbook note, and can send a reaction back — all from one private link.

The repository is a two-part app:

| Folder | Stack | What it does |
|--------|-------|--------------|
| `everafter-server` | Express · TypeScript · MongoDB · Mongoose · Cloudinary · Zod | Auth, cards, uploads, privacy, guestbook, reactions, Open Graph previews |
| `everafter-client` | React 18 · Vite · TypeScript · Tailwind · React Hook Form · Zod | Landing page, editor, live preview, dashboard, public card experience |

---

## What's inside

### The card experience
- **Four opening ceremonies** — envelope, curtain, petals, or straight in.
- **Eight complete themes** — blush, golden hour, sage, lavender, ocean, terracotta, midnight, ivory. Each changes paper, ink and accent together.
- **Five gallery styles** — masonry, grid, filmstrip, scrapbook and carousel.
- **Photo studio** — nine colour looks, six frames, rotation, vignette, film grain and stickers. The original upload is never overwritten; Cloudinary applies the look to a display copy.
- **Letters** — serif, handwritten or sans, with signature, closing line and paper textures.
- **Story timeline** — short memories with an optional attached photo.
- **A little gift** — an extra message behind an "open your gift" button.
- **Countdown and together-counter** — counted in the visitor's local calendar, with no timezone drift.
- **Guestbook and reactions** — anonymous, rate-limited, soft-hideable by the creator.
- **Ambient music** — music-box, twilight, seaside and starlight moods synthesised in the browser (no audio files, no third-party requests).
- **Accessible by default** — keyboard lightbox, focus rings, reduced-motion support, escaped React text, labelled controls.

### The card editor
- Six tabs: **Details, Photos, Story, Letter, Design, Share**.
- Greeting starters per occasion and letter/memory prompts from the server's curated presets.
- Section order controls, theme previews, paper/tape/decor, sticker picker, gift editor and music mood.
- A sticky live phone preview that updates as you type.
- Instant photo upload, reorder, cover selection and non-destructive edits.
- Privacy controls: secret link, password, expiry date, guestbook on/off.
- Publish/unpublish checklist, share link, WhatsApp share, native share, downloadable QR code.
- Creator moderation for guestbook notes and a reaction summary.

### The server
- Session auth with MongoDB-backed sessions, bcrypt hashes and session regeneration on sign-in.
- Zod validation on every mutating route; strict schemas reject unknown fields.
- Ownership middleware (`ownCard`) so changing an id in the URL cannot reach another user's card.
- Per-route rate limits for auth, unlock attempts, uploads, guestbook posts and reactions.
- One reaction per visitor per card, keyed by a salted SHA-256 visitor hash — no raw session ids or IPs stored.
- Privacy is enforced on the server; locked content is never sent before the password check.
- Server-rendered `/p/:slug` pages for WhatsApp/Open Graph previews, with a strict CSP and `noindex`.
- Cloudinary uploads cap dimensions, strip profiles/EXIF and serve `f_auto` WebP/AVIF.
- Health endpoint, JSON 404s, structured error responses and startup validation of secrets.

---

## Quick start

### 1. Server

```bash
cd everafter-server
cp .env.example .env      # fill in MongoDB, Cloudinary, SESSION_SECRET
npm install
npm run dev               # http://localhost:4000
```

### 2. Client

```bash
cd everafter-client
npm install
npm run dev               # http://localhost:5173
```

The Vite dev server proxies `/api` and `/p` to `localhost:4000`, so cookies work
on the same origin during development. There is no client env needed for local
development. In production set `VITE_API_URL` to the API origin.

### 3. Try it

1. Register at `/register`.
2. Create a card at `/cards/new`.
3. Add photos from the **Photos** tab, write a letter, pick a theme.
4. Open **Share**, pass the checklist and publish.
5. Open the link (or scan the QR) and sign the guestbook.

---

## Environment

### `everafter-server/.env`

| Variable | Required | Notes |
|----------|----------|-------|
| `PORT` | no | Defaults to `4000` |
| `NODE_ENV` | no | `development` / `production` / `test` |
| `MONGODB_URI` | **yes** | Atlas or local MongoDB connection string |
| `SESSION_SECRET` | **yes** | 24+ chars; rotate carefully |
| `CLIENT_ORIGIN` | **yes** | Exact browser origin, used for CORS and origin checks |
| `PUBLIC_CARD_BASE` | no | Defaults to `CLIENT_ORIGIN + "/card"` |
| `CLOUDINARY_CLOUD_NAME` | **yes** | Cloudinary cloud |
| `CLOUDINARY_API_KEY` | **yes** | Cloudinary key |
| `CLOUDINARY_API_SECRET` | **yes** | Cloudinary secret |

### `everafter-client/.env`

| Variable | Required | Notes |
|----------|----------|-------|
| `VITE_API_URL` | production | API origin, e.g. `https://everafter-api.onrender.com`. Empty in local dev. |

---

## API at a glance

| Area | Routes |
|------|--------|
| Health | `GET /api/health` |
| Auth | `POST /api/auth/register`, `/login`, `/logout` · `GET /api/auth/me` |
| Cards (auth) | `GET/POST /api/cards` · `GET/PUT/DELETE /api/cards/:id` · `POST /:id/duplicate` · `POST /:id/publish` · `POST /:id/unpublish` |
| Photos | `POST /:id/photos` · `PUT /:id/cover` · `PUT /:id/photos/order` · `PATCH/DELETE /:id/photos/:photoId` |
| Privacy & share | `PUT /:id/privacy` · `GET /:id/share` |
| Moderation | `GET /:id/guestbook` · `PATCH/DELETE /:id/guestbook/:entryId` · `GET /:id/reactions` |
| Public (no auth) | `GET /api/public/:slug` · `GET /:slug/meta` · `POST /:slug/unlock` · `GET/POST /:slug/guestbook` · `POST /:slug/reactions` |
| Design | `GET /api/design/options` |
| Social preview | `GET /p/:slug` |

`GET /api/cards` accepts `page`, `status` (`draft` / `published` / `unpublished`) and `q` (title, recipient, creator or occasion).

---

## Testing and builds

```bash
# server: 131 unit tests (schemas, presets, pure helpers) + TypeScript build
cd everafter-server
npm test
npm run build

# client: strict type-check + production bundle
cd everafter-client
npm run build
```

---

## Deploy

### API on Render
- Build command: `npm install && npm run build`
- Start command: `npm start`
- Set every server env var. Set `CLIENT_ORIGIN` to the exact Vercel URL.
- If the client is served on a different origin, set `PUBLIC_CARD_BASE` if cards live at a custom path.

### Client on Vercel
- Root directory: `everafter-client`
- Build command: `npm run build`
- Output directory: `dist`
- Set `VITE_API_URL` to the Render API origin.
- `vercel.json` already rewrites SPA routes to `index.html`.

The API cookie uses `Secure` + `SameSite=None` in production so the client can send
session cookies cross-origin. Mutating requests are additionally checked against
`CLIENT_ORIGIN`.

Because browsers such as Safari and Firefox block third-party cookies outright,
sign-in also works without the cookie: `POST /api/auth/login` and `/register` return
the session id as `token`, the client stores it in `localStorage` and sends it as
`Authorization: Bearer <token>`, and the server loads that session for the request.
This keeps the dashboard, uploads, password unlocks and guestbook all working when
the client and API are on different origins.

For the simplest, most robust deployment you can also let the API serve the built
client (it already does at `everafter-server/client`), so everything is same-origin
and no cross-site cookies or tokens are involved at all.

---

## Design notes

- **Embedded photos and memories** live inside the card document: always read
  together, capped at 30 photos / 40 memories, reordered in one atomic update.
- **Guestbook and reactions** live in separate collections because they grow
  without bound, and are soft-hidden rather than destroyed by default.
- **Edits are metadata.** Switching a look is instant and lossless; Cloudinary
  generates transformed display URLs from the untouched original.
- **No dangerous HTML.** All card text is rendered as React text nodes or escaped
  in the server preview template.
- **Motion is optional.** `prefers-reduced-motion` disables petals, confetti,
  reveals and transitions.
