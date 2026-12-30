# Faces of History

**The people behind the turning points.**

The website for *Faces of History*, a documentary series that tells history through
the people who shaped it — and shows that AI, used with care, can help more people learn.

Live at https://www.facesofhistory.ai.

## Structure

```
index.html              Home page: hero, episodes, Kid Cuts, mission, sources
samuel-mudd.html        Episode landing pages (generated)
hannibal.html
frederick-douglass.html
harriet-tubman.html
kid-cuts.html           Kid Cuts landing page (generated)
privacy.html            Privacy Notice
terms.html              Terms of Use
accessibility.html      Accessibility statement
404.html
styles.css              Brand styles (ink green, warm bone, oxidized copper, sage)
script.js               Mobile nav, click-to-play YouTube embeds, hero, AI chats
assets/img/             Artwork (JPG + WebP), logo mark, favicons
assets/fonts/           Self-hosted fonts
api/chat.js             Vercel serverless function for "Talk with…" chats
api/_guard.js           Origin filter and shared rate limits
api/_messages.js        Conversation validation
api/_redact.js          Email and phone redaction
api/_characters.js      Character prompts and Kid Cuts question lists
brand/                  Brand notes, episode notes, and brand/build_pages.py
test/                   Unit tests for the chat guards
.github/workflows/      CI: syntax check and unit tests
vercel.json             Clean URLs and security headers
.vercelignore           Paths kept off the deployed website
```

There is no front-end build step. The site is plain HTML/CSS/JS. Episode and
Kid Cuts landing pages are generated from `index.html` by `brand/build_pages.py`.

## Chat API

`POST /api/chat` powers the historical-character chats. It needs
`ANTHROPIC_API_KEY` in the Vercel environment. The key is never shipped to the
browser.

Optional shared rate-limit store (recommended in production): set either

- `KV_REST_API_URL` and `KV_REST_API_TOKEN`, or
- `UPSTASH_REDIS_REST_URL` and `UPSTASH_REDIS_REST_TOKEN`

Without those variables the function falls back to Vercel Runtime Cache, which
can undercount. Keep a hard monthly spend cap on the Anthropic account either way.

`GET /api/chat?kids=<character>` returns the fixed Kid Cuts question list.

## Preview locally

Static pages:

```bash
python3 -m http.server 8000
```

Then open http://localhost:8000. The chat API needs a Vercel dev server
(`npx vercel dev`) and `ANTHROPIC_API_KEY`.

## Tests

```bash
npm ci
npm test
npm run check
```

## Adding an episode

1. Add the thumbnail to `assets/img/` (1280×720 JPG + WebP, plus a 640-wide WebP).
   If the person is listed under "On the horizon", remove their lineup card.
2. Copy the Episode 01 `<article class="episode episode-featured">` block in `index.html`.
3. Set `data-video-id` to the YouTube video ID (the part after `/embed/` or `?v=`).
4. Add a landing page in `brand/build_pages.py` and regenerate:

```bash
python3 brand/build_pages.py
```

## Deploying

Vercel project `facesofhistory`; the apex domain redirects to www.
`.vercelignore` keeps `brand/`, `README.md`, `store/`, tests, and CI files off
the public website.

## Imagery note

Portraits and scenes are AI-generated editorial interpretations, not archival photographs
or archaeological evidence. Historical claims rely on identified, properly licensed sources.

## Hero

Full-bleed hero: three sets of three portrait panels (`assets/img/face-*.jpg`, all color-graded to the brand palette) rotating every 9 s, title overlaid.
On phones it shows all nine faces one at a time, every 6 s.
To swap in a video loop, see the comment at the top of the hero in `index.html`:
keep the clip muted, ~10–20 s, under ~3 MB, with a poster image.

## License

All rights reserved. See `LICENSE`.
