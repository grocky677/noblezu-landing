import { readdirSync, readFileSync, statSync } from "node:fs";
import path from "node:path";
import { indexablePages, jsonLdBody, pageForPath, REDIRECT_SCRIPT, sitemapXml } from "./seo-meta.mjs";

const root = process.cwd();
const dist = path.join(root, "dist");
const errors = [];

function fail(message) {
  errors.push(message);
}

function read(rel) {
  return readFileSync(path.join(dist, rel), "utf8");
}

function walk(dir, found = []) {
  for (const entry of readdirSync(dir)) {
    const full = path.join(dir, entry);
    if (statSync(full).isDirectory()) walk(full, found);
    else found.push(full);
  }
  return found;
}

const files = {
  "index.html": "/",
  "demo/index.html": "/demo",
  "quote/index.html": "/quote",
  "pricing/index.html": "/pricing",
  "work-with-us/index.html": "/work-with-us",
  "login/index.html": "/login",
  "privacy-policy.html": "/privacy-policy.html",
  "terms.html": "/terms.html",
  "cookie-policy.html": "/cookie-policy.html",
  "accessibility.html": "/accessibility.html",
  "refund-policy.html": "/refund-policy.html",
  "dashboard/index.html": "/dashboard",
};

for (const [file, route] of Object.entries(files)) {
  let html = "";
  try {
    html = read(file);
  } catch {
    fail(`missing ${file}`);
    continue;
  }
  const page = pageForPath(route);
  const title = page.title.replace(/&/g, "&amp;");
  if (!html.includes(`<title>${title}</title>`)) fail(`${file} title`);
  if (!html.includes(`content="${page.description}"`)) fail(`${file} description`);
  if (!html.includes(`content="${page.robots}"`)) fail(`${file} robots`);
  if (!html.includes(`rel="canonical" href="${page.canonical}"`)) fail(`${file} canonical`);
  if (!html.includes('property="og:site_name" content="Jet AI"')) fail(`${file} og:site_name`);
  if (!html.includes(`property="og:url" content="${page.canonical}"`)) fail(`${file} og:url`);
  if (!html.includes('property="og:image" content="https://calljetai.com/og.png"')) fail(`${file} og:image`);
  if (!html.includes('name="twitter:card" content="summary_large_image"')) fail(`${file} twitter card`);
  if (!html.includes(REDIRECT_SCRIPT)) fail(`${file} redirect script`);
  if (!html.includes("<!DOCTYPE html>") && !html.includes("<!doctype html>")) fail(`${file} is not html`);
  if (page.jsonLd) {
    if (!html.includes(jsonLdBody())) fail(`${file} json-ld`);
  } else if (html.includes("application/ld+json")) {
    fail(`${file} should not include json-ld`);
  }
  if (page.sitemap && !html.includes(">Jet AI")) {
    const h1 = html.match(/<h1[\s\S]*?<\/h1>/i);
    if (!h1 || !h1[0].includes("Jet AI")) fail(`${file} h1 should mention Jet AI`);
  }
}

const robots = read("robots.txt");
if (robots.includes("<html") || robots.includes("<div")) fail("robots.txt is the SPA fallback");
if (!robots.includes("Allow: /")) fail("robots allow");
if (!robots.includes("Disallow: /dashboard")) fail("robots dashboard");
if (!robots.includes("Disallow: /login")) fail("robots login");
if (!robots.includes("Sitemap: https://calljetai.com/sitemap.xml")) fail("robots sitemap");

const sitemap = read("sitemap.xml");
if (sitemap !== sitemapXml()) fail("sitemap.xml does not match the page list");
if (sitemap.includes("<html") || sitemap.includes("id=\"root\"")) fail("sitemap.xml is the SPA fallback");
for (const blocked of ["/login", "/dashboard", "/work-with-us"]) {
  if (sitemap.includes(`calljetai.com${blocked}`)) fail(`sitemap lists ${blocked}`);
}
for (const page of indexablePages()) {
  if (!sitemap.includes(`<loc>${page.canonical}</loc>`)) fail(`sitemap missing ${page.canonical}`);
}

const keyFiles = readdirSync(dist).filter((name) => /^[0-9a-f]{32}\.txt$/.test(name));
if (keyFiles.length !== 1) fail(`expected one IndexNow key file, found ${keyFiles.length}`);
if (keyFiles[0]) {
  const key = keyFiles[0].slice(0, -4);
  if (read(keyFiles[0]).trim() !== key) fail("IndexNow key file contents");
}

function pngSize(rel) {
  const buf = readFileSync(path.join(dist, rel));
  if (buf.toString("ascii", 1, 4) !== "PNG") fail(`${rel} is not a png`);
  return { width: buf.readUInt32BE(16), height: buf.readUInt32BE(20) };
}

const og = pngSize("og.png");
if (og.width !== 1200 || og.height !== 630) fail(`og.png is ${og.width}x${og.height}`);
const logo = pngSize("logo.png");
if (logo.width !== 512 || logo.height !== 512) fail(`logo.png is ${logo.width}x${logo.height}`);

const brand = /\b(noblezu|ember)\b/i;
for (const file of walk(dist)) {
  if (!/\.(html|js|css|svg|txt|xml|json)$/i.test(file)) continue;
  const text = readFileSync(file, "utf8").replaceAll("noblezu-landing.onrender.com", "");
  if (brand.test(text)) fail(`brand word in ${path.relative(dist, file)}`);
  if (/716[-.\s]?402[-.\s]?6088/.test(text)) fail(`phone number in ${path.relative(dist, file)}`);
}

if (errors.length) {
  console.error(errors.join("\n"));
  process.exit(1);
}
console.log("SEO check passed.");
