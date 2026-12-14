import { readFileSync } from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const seo = JSON.parse(readFileSync(path.join(root, "src", "seo-pages.json"), "utf8"));

export const SITE_ORIGIN = seo.origin;

/** Exact inline source. The CSP hash is this string and nothing else. */
export const REDIRECT_SCRIPT =
  'if(location.hostname==="noblezu-landing.onrender.com"){location.replace("https://calljetai.com"+location.pathname+location.search+location.hash)}';

export function esc(value) {
  return String(value)
    .replace(/&/g, "&amp;")
    .replace(/"/g, "&quot;")
    .replace(/</g, "&lt;");
}

function canonicalOf(page) {
  if (page.canonical) return page.canonical;
  if (page.path === "/") return `${seo.origin}/`;
  return `${seo.origin}${page.path}`;
}

export function allPages() {
  return seo.pages.map((page) => ({ ...page, canonical: canonicalOf(page) }));
}

export function pageForPath(pathname) {
  const normalized = String(pathname || "/").replace(/\/+$/, "") || "/";
  const found = allPages().find((page) => page.path === normalized);
  if (found) return found;
  const missing = allPages().find((page) => page.path === "/404");
  if (!missing) throw new Error("Missing /404 SEO entry");
  return missing;
}

export function indexablePages() {
  return allPages().filter((page) => page.sitemap);
}

export function jsonLdBody() {
  const orgId = `${seo.origin}/#organization`;
  return JSON.stringify({
    "@context": "https://schema.org",
    "@graph": [
      {
        "@type": "Organization",
        "@id": orgId,
        name: seo.siteName,
        alternateName: seo.alternateName,
        url: seo.origin,
        logo: seo.logo,
        email: seo.email,
      },
      {
        "@type": "WebSite",
        "@id": `${seo.origin}/#website`,
        name: seo.siteName,
        alternateName: seo.alternateName,
        url: seo.origin,
        publisher: { "@id": orgId },
      },
    ],
  });
}

export function seoBlock(pathname) {
  const page = pageForPath(pathname);
  const lines = [
    `<title>${esc(page.title)}</title>`,
    `<meta name="description" content="${esc(page.description)}" />`,
    `<meta name="robots" content="${esc(page.robots)}" />`,
    `<link rel="canonical" href="${esc(page.canonical)}" />`,
    `<meta property="og:type" content="website" />`,
    `<meta property="og:site_name" content="${esc(seo.siteName)}" />`,
    `<meta property="og:title" content="${esc(page.title)}" />`,
    `<meta property="og:description" content="${esc(page.description)}" />`,
    `<meta property="og:url" content="${esc(page.canonical)}" />`,
    `<meta property="og:image" content="${esc(seo.ogImage)}" />`,
    `<meta property="og:image:alt" content="Jet AI (CallJetAI)" />`,
    `<meta property="og:image:width" content="1200" />`,
    `<meta property="og:image:height" content="630" />`,
    `<meta name="twitter:card" content="summary_large_image" />`,
    `<meta name="twitter:title" content="${esc(page.title)}" />`,
    `<meta name="twitter:description" content="${esc(page.description)}" />`,
    `<meta name="twitter:image" content="${esc(seo.ogImage)}" />`,
    `<meta name="twitter:image:alt" content="Jet AI (CallJetAI)" />`,
  ];
  if (page.jsonLd) {
    lines.push(`<script type="application/ld+json" id="site-jsonld">${jsonLdBody()}</script>`);
  }
  return lines.join("\n");
}

const START = "<!--seo:start-->";
const END = "<!--seo:end-->";

export function applySeoBlock(html, pathname) {
  const start = html.indexOf(START);
  const end = html.indexOf(END);
  if (start < 0 || end < start) throw new Error(`SEO markers missing while applying ${pathname}`);
  const indented = seoBlock(pathname)
    .split("\n")
    .map((line) => `    ${line}`)
    .join("\n");
  return `${html.slice(0, start + START.length)}\n${indented}\n    ${html.slice(end)}`;
}

export function sitemapXml() {
  const body = indexablePages()
    .map((page) =>
      [
        "  <url>",
        `    <loc>${page.canonical}</loc>`,
        `    <lastmod>${seo.updated}</lastmod>`,
        `    <changefreq>${page.changefreq}</changefreq>`,
        `    <priority>${page.priority}</priority>`,
        "  </url>",
      ].join("\n"),
    )
    .join("\n");
  return `<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n${body}\n</urlset>\n`;
}
