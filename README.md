# Sabrina Huang — Field notes

Personal site for Sabrina Huang: product, dev and design in New York.

The homepage is a notebook of morning loops around Central Park. Tap it to open,
tap again to ride to the next stop. Below it: a short note, the work, and
everything else.

## Pages

| Page | Path |
| --- | --- |
| Home (notebook, words, work, information) | `index.html` |
| Project Cleris | `work/project-cleris/` |
| Sensair | `work/sensair/` |
| ASL Sign Detector | `work/asl-sign-detector/` |
| Warner Music (password page) | `work/warner-music/` |
| Not found | `404.html` |

## How it's built

Plain HTML, CSS and a little JavaScript. No framework, no build step.

- **Markup** for each page lives in a `<template id="tpl">` with `{{holes}}`.
- **`js/dc-lite.js`** is a ~200 line runtime that fills those holes from the
  page's `class Component extends DCLogic`, wires `on<Event>` handlers, and
  repeats or hides markup with `<sc-for>` and `<sc-if>`. It updates only the
  spots that change, so the notebook can animate at 25 fps cheaply.
- **`js/fit.js`** keeps the 1440px homepage composition intact on smaller
  laptops by scaling it. Phones get a one-column layout from `css/site.css`.
- **`css/site.css`** holds shared tokens, the focus ring, reduced-motion rules
  and the tablet and phone layouts.
- **Fonts:** Inter Tight, EB Garamond and IBM Plex Mono from Google Fonts.
- **Colours:** paper `#FCFCFA`, ink `#1A1A19`, muted `#75736E`, line
  `#E6E4DF`, and one accent, blue `#3434E5`, used with the ✦.

```
.
├── index.html                 homepage
├── work/<project>/index.html  case studies
├── 404.html
├── assets/img, assets/video   images and the Cleris site video
├── css/site.css               shared styles + responsive layouts
├── js/dc-lite.js              template runtime
├── js/fit.js                  homepage scaling
├── favicon.svg                SH stamp
└── .github/workflows/pages.yml  deploys main to GitHub Pages
```

## Run it locally

Any static server works. For example:

```sh
python3 -m http.server 8000
# then open http://localhost:8000
```

## Deploy

Pushes to `main` publish to GitHub Pages through
`.github/workflows/pages.yml`. One-time setup: **Settings → Pages → Build and
deployment → Source: GitHub Actions**.

## Still to fill in

These are marked in the copy with square brackets:

- `[current project]`, `[company]` and `[song]` on the homepage
- `[Your role]` on the Project Cleris card
- `[Teammates]` on Sensair
- Timelines on Cleris, Sensair and ASL
- Experience lines in the Information footer (`[Company], [Role]`, `[School], [Degree]`)
- Email, Resume, LinkedIn and GitHub links (currently `#`), and the Warner
  "Request access" email
- The Warner password page is a placeholder: it always says "Not quite". Real
  protection needs a server or a host feature (for example Netlify or
  Cloudflare Access), since anything in a static page can be read.
