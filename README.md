# Jet

Editorial site for Jet’s visual intake, quoting desk, and follow-up.

The home page is a long scroll: a zooming intake still, the original sample call with its voice clips, the three-part engine, plan cards, and a short FAQ. Pricing lives at `/pricing`. A 15-minute walkthrough request lives at `/demo` (and `/work-with-us`). The form stays in the browser and opens the visitor’s email to hello@noblezu.com. It is not stored on a server.

Pricing is custom and tailored to the trade, call volume, and setup. No fixed fee is printed on the site.

## Scripts

```bash
npm ci
npm run build
npm run preview
```

`npm run build` typechecks and writes the static site to `dist/`.

## Render

`render.yaml` is a static site: build command `npm ci && npm run build`, publish path `dist/`. Unknown paths rewrite to `index.html` so `/pricing` and `/demo` survive a refresh. Real files win over that rewrite, including:

- `/privacy-policy.html`
- `/terms.html`
- `/cookie-policy.html`
- `/accessibility.html`
- `/refund-policy.html`
- `/audio/*.mp3`

Security headers are set in the blueprint and mirrored on the local preview server.

## Policies

The five policy pages are plain-English templates for Jet and New York law. They are not legal advice. `node scripts/render-policies.mjs` rewrites the HTML in `public/` from the same source.
