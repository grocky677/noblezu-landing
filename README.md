# Noblezu

Editorial site for Noblezu’s visual intake, quoting, and phone receptionist.

The home page is a long scroll: a zooming intake still, the original sample call with its voice clips, the three-part engine, plan cards, and a short FAQ. Pricing lives at `/pricing`. A 15-minute walkthrough request lives at `/demo` (and `/work-with-us`). The form stays in the browser and opens the visitor’s email to hello@noblezu.com. It is not stored on a server.

The published flagship price is $5,000 for live visual intake, AI quoting, and the approved lead messenger. Other plans are confirmed on a demo.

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

The five policy pages are plain-English templates for Noblezu and New York law. They are not legal advice. `node scripts/render-policies.mjs` rewrites the HTML in `public/` from the same source.
