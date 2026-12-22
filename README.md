# Jet

Editorial site for Jet’s visual intake, quoting desk, and follow-up.

The home page is a long scroll: a zooming intake still, the original sample call with its voice clips, the three-part engine, plan cards, and a short FAQ. Pricing lives at `/pricing`. A 15-minute walkthrough request for business owners lives at `/demo` (and `/work-with-us`). That form stays in the browser and opens the visitor’s email to calljetai03@gmail.com. It is not stored on a server. After a successful submit, the page opens that email note and then sends the visitor to the live demo calendar, with a Pick a Time on Our Calendar button if the redirect does not run. Homeowners request a free visual estimate at `/quote` (for example `/quote?trade=hvac`). That page is a standalone link for a shop to share and is not in the site navigation. The estimate is saved in this browser and posted to the visual intake service, so it appears on the owner dashboard even when it was submitted on another device.

Pricing is custom and tailored to the trade, call volume, and setup. No fixed fee is printed on the site.

## Scripts

```bash
npm ci
npm run build
npm run preview
```

`npm run build` typechecks and writes the static site to `dist/`.

## Tests

```bash
npm test
npm --prefix dashboard test
npm run build
node scripts/check-bundle.mjs
node scripts/check-brand.mjs
```

## Config

Local development reads a gitignored `.env`. Vite loads it for `npm run dev` and `npm run build`. `.env.example` lists the names and has no values. Copy it to `.env` and fill in only what this machine needs.

A name that starts with `VITE_` is compiled into the pages visitors download. Those names are for public settings, such as `VITE_API_BASE` (empty means `https://api.calljetai.com`). Do not put a secret, password, or private token in a `VITE_` variable. A secret has to stay on the API service.

`JET_MAILING_ADDRESS` is empty until a postal address is known. While it is empty, marketing and follow-up email must not be sent. `RETENTION_DAYS` defaults to 730 when unset: leads and recordings are kept for two years, then archived, and can be recovered. This site does not read those values. Set them on the API service.

## Security headers

`scripts/security-headers.mjs` is the one copy of the header values. `render.yaml` repeats them for a blueprint-managed static site. The live site does not apply that file today. `npm start` runs `server.mjs`, which serves `dist/` with those headers and the page fallback. It is not wired to Render. A person has to paste the headers in the Render dashboard or switch the service to this server.

## Render

`render.yaml` is a static site: build command `npm ci && npm run build`, publish path `dist/`. Unknown paths rewrite to `index.html` so `/pricing`, `/demo`, and `/quote` survive a refresh. Real files win over that rewrite, including:

- `/privacy-policy.html`
- `/terms.html`
- `/cookie-policy.html`
- `/accessibility.html`
- `/refund-policy.html`
- `/audio/*.mp3`

Security headers are set in the blueprint and mirrored on the local preview server.

## Policies

The five policy pages are plain-English templates for Jet and New York law. They are not legal advice. `node scripts/render-policies.mjs` rewrites the HTML in `public/` from the same source.
