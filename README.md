# Noblezu

A one-page site for the three services Noblezu sells.

The page is black, type-only, and has no pictures. The first screen is a short statement. Each service enters as you scroll to it. The flagship service is listed at $5,000.

## Scripts

```bash
npm ci
npm run build
npm run preview
```

`npm run build` typechecks and writes the static site to `dist/`.

## Render

`render.yaml` is a static site: build command `npm ci && npm run build`, publish path `dist/`. Policy pages are real files:

- `/privacy-policy.html`
- `/terms.html`
- `/cookie-policy.html`
- `/accessibility.html`
- `/refund-policy.html`

Security headers are set in the blueprint and mirrored on the local preview server.

## Policies

The five policy pages are plain-English templates for Noblezu and New York law. They are not legal advice. `node scripts/render-policies.mjs` rewrites the HTML in `public/` from the same source.
