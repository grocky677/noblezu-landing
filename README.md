# Noblezu

A one-page landing site for Noblezu, the private concierge for service brands. It introduces the flagship FaceTime AI Visual Intake, AI Quoting Agent, and Lead Messenger, with a scroll-driven walkthrough, a small WebGL studio, and the written offer.

## Scripts

```bash
npm install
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

Security headers (content security policy, frame denial, referrer policy, and a locked-down permissions policy) are set in the blueprint and mirrored on the local preview server.

## Policies

The five policy pages follow the plain-English shape used on The Mami House site, rewritten for Noblezu, New York law, and the visual-intake, receptionist, and chatbot services. They are templates, not legal advice.
