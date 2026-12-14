/** Single source for the landing site security headers. render.yaml, server.mjs, and the built meta tag read this. */

import { createHash } from "node:crypto";
import { jsonLdBody, REDIRECT_SCRIPT } from "./seo-meta.mjs";

export const API_ORIGIN = "https://visual-intake-demo.onrender.com";
/** Owner sign-in and dashboard use a first-party calljetai.com subdomain. */
export const OWNER_API_SOURCE = "https://*.calljetai.com";

function scriptHash(source) {
  return `'sha256-${createHash("sha256").update(source).digest("base64")}'`;
}

/** Allows the host-redirect snippet and the home-page JSON-LD block. */
const INLINE_SCRIPTS = `${scriptHash(REDIRECT_SCRIPT)} ${scriptHash(jsonLdBody())}`;

const FONT_STYLE = "https://fonts.googleapis.com";
const FONT_FILES = "https://fonts.gstatic.com";

export function contentSecurityPolicy({ frameAncestors = true } = {}) {
  const directives = [
    "default-src 'self'",
    "base-uri 'self'",
    "object-src 'none'",
    frameAncestors ? "frame-ancestors 'none'" : "",
    `script-src 'self' ${INLINE_SCRIPTS}`,
    `style-src 'self' 'unsafe-inline' ${FONT_STYLE}`,
    `img-src 'self' data: https://randomuser.me ${OWNER_API_SOURCE} ${API_ORIGIN}`,
    `font-src 'self' data: ${FONT_FILES}`,
    `connect-src 'self' ${OWNER_API_SOURCE} ${API_ORIGIN} ${FONT_STYLE} ${FONT_FILES}`,
    `media-src 'self' blob: data: ${OWNER_API_SOURCE} ${API_ORIGIN}`,
    "worker-src 'self' blob:",
    "form-action mailto:",
    "upgrade-insecure-requests",
  ];
  return directives.filter(Boolean).join("; ");
}

export const SECURITY_HEADERS = {
  "Content-Security-Policy": contentSecurityPolicy({ frameAncestors: true }),
  "X-Content-Type-Options": "nosniff",
  "Referrer-Policy": "strict-origin-when-cross-origin",
  "X-Frame-Options": "DENY",
  "Permissions-Policy": "camera=(), microphone=(), geolocation=(), payment=()",
  "X-Permitted-Cross-Domain-Policies": "none",
};

export const META_CSP = contentSecurityPolicy({ frameAncestors: false });
