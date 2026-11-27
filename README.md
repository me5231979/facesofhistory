# Faces of History

**The people behind the turning points.**

The website for *Faces of History*, a documentary series that tells history through
the people who shaped it — and shows that AI, used with care, can help more people learn.

## Structure

```
index.html        Single-page site: hero, episodes, mission/vision/values,
                  why history, why AI (with cited stats), approach, sources
styles.css        Brand styles (ink green, warm bone, oxidized copper, sage)
script.js         Mobile nav, click-to-play YouTube embeds, scroll reveal
assets/img/       Optimized artwork (JPG + WebP), logo mark, favicons
brand/            Brand notes and episode asset notes
```

No build step — it is plain HTML/CSS/JS.

## Preview locally

```bash
python3 -m http.server 8000
```

Then open http://localhost:8000.

## Adding an episode

1. Add the thumbnail to `assets/img/` (1280×720 JPG + WebP).
   If the person is listed under "On the horizon", remove their lineup card.
2. Copy the Episode 01 `<article class="episode episode-featured">` block in `index.html`.
3. Set `data-video-id` to the YouTube video ID (the part after `/embed/` or `?v=`).

## Deploying

Live at https://www.facesofhistory.ai (Vercel project `facesofhistory`; the apex domain redirects to www).

## Imagery note

Portraits and scenes are AI-generated editorial interpretations, not archival photographs
or archaeological evidence. Historical claims rely on identified, properly licensed sources.

## Hero

The hero cycles portrait crops (`assets/img/face-*.jpg`, 720×900) with a slow push-in.
To use a video loop instead, see the comment above `.hero-reel` in `index.html`:
keep the clip muted, ~10–20 s, under ~3 MB, with a poster image.
