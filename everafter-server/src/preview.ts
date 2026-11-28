import { Router } from "express";
import { Card } from "./models.js";
import { wrap } from "./middleware.js";
import { photoDisplayUrl } from "./uploads.js";
import { OCCASIONS, THEMES } from "./presets.js";
import { cardUrl } from "./links.js";

const r = Router();
const esc = (s: unknown) => String(s ?? "").replace(/[&<>"']/g, ch => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[ch]!));
const live = (c: any) => c && c.status === "published" && !(c.privacy.expiresAt && c.privacy.expiresAt < new Date());

/**
 * A tiny, self-contained celebration page for link previews. It carries only
 * what /meta already exposes and never the locked card content.
 */
r.get("/:slug", wrap(async (req, res) => {
  res.set("Content-Security-Policy", "default-src 'none'; img-src 'self' data: https://res.cloudinary.com; style-src 'unsafe-inline'; base-uri 'none'; form-action 'none'; frame-ancestors 'none'");
  res.set("X-Robots-Tag", "noindex, nofollow, noarchive");
  res.set("Cache-Control", "public, max-age=60");

  const c: any = await Card.findOne({ slug: req.params.slug });
  if (!live(c)) return res.status(404).type("html").send(shell({ notFound: true }));
  const locked = c.privacy.mode === "password";
  const cover: any = c.photos.find((p: any) => String(p._id) === String(c.coverPhotoId)) ?? c.photos[0];
  const image = locked || !cover ? null : photoDisplayUrl(cover, 1200);
  const theme = THEMES.find(t => t.id === c.design?.theme) ?? THEMES[0];
  const occasion = OCCASIONS.find(o => o.id === c.occasion);
  res.type("html").send(shell({
    title: locked ? "A surprise is waiting for you" : c.title || `A card for ${c.recipientName}`,
    description: locked ? "Open the link and enter the password." : c.dedication || `A card for ${c.recipientName}`,
    recipient: locked ? "" : c.recipientName,
    creator: locked ? "" : c.creatorName,
    occasion: locked ? "" : (occasion ? `${occasion.emoji} ${occasion.label}` : c.occasion),
    image, locked, theme,
    openUrl: cardUrl(c.slug),
    shareUrl: `${req.protocol}://${req.get("host")}${req.originalUrl}`,
  }));
}));

type Page = {
  title?: string; description?: string; recipient?: string; creator?: string; occasion?: string;
  image?: string | null; locked?: boolean; openUrl?: string; shareUrl?: string; theme?: typeof THEMES[number]; notFound?: boolean;
};

function shell(p: Page) {
  const t = p.theme ?? THEMES[0];
  const dark = t.dark;
  const pageTitle = p.notFound ? "This card has floated away" : p.title ?? "A card for you";
  const description = p.notFound ? "The link may have expired, or the card was made private." : p.description ?? "";
  const css = `
    :root{--paper:${t.paper};--ink:${t.ink};--accent:${t.accent};--soft:${dark ? "rgba(255,255,255,.08)" : "rgba(0,0,0,.05)"}}
    *{box-sizing:border-box}
    html,body{margin:0;min-height:100%}
    body{background:var(--paper);color:var(--ink);font-family:Georgia,'Times New Roman',serif;display:grid;place-items:center;padding:32px 18px;position:relative;overflow-x:hidden}
    body::before,body::after{content:"";position:fixed;width:52vmax;height:52vmax;border-radius:50%;filter:blur(80px);opacity:.24;pointer-events:none;z-index:0}
    body::before{background:var(--accent);top:-28vmax;left:-18vmax}
    body::after{background:${dark ? "#5b6ba8" : "#f4c8b8"};bottom:-30vmax;right:-20vmax}
    main{position:relative;z-index:1;width:min(680px,100%);background:${dark ? "rgba(255,255,255,.045)" : "rgba(255,255,255,.56)"};border:1px solid ${dark ? "rgba(255,255,255,.14)" : "rgba(67,38,45,.10)"};border-radius:26px;padding:clamp(24px,5vw,52px);box-shadow:0 30px 80px -40px rgba(20,10,15,.45);backdrop-filter:blur(10px);text-align:center;animation:rise .9s cubic-bezier(.2,.7,.2,1) both}
    .eyebrow{font-family:'Trebuchet MS',Arial,sans-serif;font-size:11px;letter-spacing:.28em;text-transform:uppercase;color:var(--accent);margin:0 0 14px}
    h1{font-size:clamp(30px,6vw,50px);line-height:1.08;font-weight:400;margin:0 0 14px;letter-spacing:-.02em}
    p{font-size:clamp(15px,2.2vw,18px);line-height:1.7;margin:0 auto 24px;max-width:46ch;opacity:.84}
    .frame{margin:24px auto 28px;max-width:460px;padding:10px 10px 0;background:${dark ? "#222a42" : "#fffdf8"};border-radius:6px;box-shadow:0 18px 40px -24px rgba(0,0,0,.5);transform:rotate(-1.2deg)}
    .frame img{display:block;width:100%;height:auto;max-height:58vh;object-fit:cover;border-radius:2px}
    .frame .caption{font-family:'Segoe Script','Bradley Hand',cursive;font-size:14px;opacity:.7;padding:10px 4px 12px}
    .envelope{width:92px;height:92px;margin:8px auto 26px;border-radius:50%;display:grid;place-items:center;font-size:40px;background:var(--soft);border:1px solid ${dark ? "rgba(255,255,255,.16)" : "rgba(67,38,45,.12)"}}
    .cta{display:inline-block;background:var(--accent);color:${dark ? "#12172a" : "#fff"};text-decoration:none;padding:15px 30px;border-radius:999px;font-family:'Trebuchet MS',Arial,sans-serif;font-size:15px;letter-spacing:.02em;box-shadow:0 12px 26px -12px var(--accent);transition:transform .2s ease,box-shadow .2s ease}
    .cta:hover{transform:translateY(-2px);box-shadow:0 18px 34px -14px var(--accent)}
    .meta{font-family:'Trebuchet MS',Arial,sans-serif;font-size:12px;letter-spacing:.05em;opacity:.58;margin-top:26px}
    .dots{position:absolute;inset:0;z-index:0;pointer-events:none;background-image:radial-gradient(${dark ? "rgba(255,255,255,.16)" : "rgba(217,123,147,.28)"} 1px,transparent 1px);background-size:26px 26px;mask-image:radial-gradient(circle at center,transparent 35%,#000 100%)}
    @keyframes rise{from{opacity:0;transform:translateY(22px) scale(.985)}to{opacity:1;transform:none}}
    @media(prefers-reduced-motion:reduce){main{animation:none}.cta{transition:none}}
    @media(max-width:420px){.frame{transform:none}}
  `;
  return `<!doctype html>
<html lang="en">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width,initial-scale=1">
<title>${esc(pageTitle)}</title>
<meta name="description" content="${esc(description)}">
<meta name="robots" content="noindex,nofollow,noarchive">
<meta property="og:type" content="website">
<meta property="og:title" content="${esc(pageTitle)}">
<meta property="og:description" content="${esc(description)}">
${p.image ? `<meta property="og:image" content="${esc(p.image)}">` : ""}
${p.shareUrl ? `<meta property="og:url" content="${esc(p.shareUrl)}">` : ""}
<meta name="twitter:card" content="${p.image ? "summary_large_image" : "summary"}">
<meta name="twitter:title" content="${esc(pageTitle)}">
<meta name="twitter:description" content="${esc(description)}">
${p.image ? `<meta name="twitter:image" content="${esc(p.image)}">` : ""}
<meta name="theme-color" content="${esc(t.paper)}">
<style>${css}</style>
</head>
<body>
<div class="dots" aria-hidden="true"></div>
<main>
${p.notFound ? `<div class="envelope" aria-hidden="true">🕯️</div><h1>This card has floated away</h1><p>The link may have expired, or the card was made private. Ask the person who sent it for a fresh link.</p>` : `
  <p class="eyebrow">${p.locked ? "A surprise, sealed with love" : esc(p.occasion || "A little celebration")}</p>
  <h1>${esc(pageTitle)}</h1>
  <p>${esc(description)}</p>
  ${p.image ? `<figure class="frame"><img src="${esc(p.image)}" alt="A photograph from the card"><figcaption class="caption">${esc(p.recipient ? `for ${p.recipient}` : "")}</figcaption></figure>` : `<div class="envelope" aria-hidden="true">${p.locked ? "💌" : "✨"}</div>`}
  <a class="cta" href="${esc(p.openUrl || "#")}">${p.locked ? "Enter the password" : "Open your card"}</a>
  <p class="meta">${p.creator ? `Made with love by ${esc(p.creator)} · ` : ""}EverAfter</p>
`}
</main>
</body>
</html>`;
}

export default r;
