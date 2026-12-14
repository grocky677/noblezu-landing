/** Single source for the landing site security headers. render.yaml, server.mjs, and the built meta tag read this. */

export const API_ORIGIN = "https://visual-intake-demo.onrender.com";

const FONT_STYLE = "https://fonts.googleapis.com";
const FONT_FILES = "https://fonts.gstatic.com";

export function contentSecurityPolicy({ frameAncestors = true } = {}) {
  const directives = [
    "default-src 'self'",
    "base-uri 'self'",
    "object-src 'none'",
    frameAncestors ? "frame-ancestors 'none'" : "",
    "script-src 'self'",
    `style-src 'self' 'unsafe-inline' ${FONT_STYLE}`,
    `img-src 'self' data: https://randomuser.me ${API_ORIGIN}`,
    `font-src 'self' data: ${FONT_FILES}`,
    `connect-src 'self' ${API_ORIGIN} ${FONT_STYLE} ${FONT_FILES}`,
    `media-src 'self' blob: data: ${API_ORIGIN}`,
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
