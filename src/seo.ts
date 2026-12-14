import seo from "./seo-pages.json";

export type SeoPage = {
  path: string;
  title: string;
  description: string;
  robots: string;
  canonical: string;
};

type StoredPage = {
  path: string;
  title: string;
  description: string;
  robots: string;
  canonical?: string;
};

function canonicalOf(page: StoredPage) {
  if (page.canonical) return page.canonical;
  if (page.path === "/") return `${seo.origin}/`;
  return `${seo.origin}${page.path}`;
}

function decorate(page: StoredPage): SeoPage {
  return {
    path: page.path,
    title: page.title,
    description: page.description,
    robots: page.robots,
    canonical: canonicalOf(page),
  };
}

export function pageForLocation(pathname: string): SeoPage {
  const path = (pathname || "/").replace(/\/+$/, "") || "/";
  const found = (seo.pages as StoredPage[]).find((page) => page.path === path);
  if (found) return decorate(found);
  const missing = (seo.pages as StoredPage[]).find((page) => page.path === "/404");
  if (!missing) throw new Error("Missing /404 SEO entry");
  return decorate(missing);
}

function setMeta(attr: "name" | "property", key: string, value: string) {
  const selector = `meta[${attr}="${key}"]`;
  let el = document.head.querySelector(selector);
  if (!el) {
    el = document.createElement("meta");
    el.setAttribute(attr, key);
    document.head.appendChild(el);
  }
  el.setAttribute("content", value);
}

/** Keep the tab and social tags aligned with the static head after a client-side navigation. */
export function syncDocumentHead(page: SeoPage) {
  document.title = page.title;
  setMeta("name", "description", page.description);
  setMeta("name", "robots", page.robots);
  setMeta("property", "og:type", "website");
  setMeta("property", "og:site_name", seo.siteName);
  setMeta("property", "og:title", page.title);
  setMeta("property", "og:description", page.description);
  setMeta("property", "og:url", page.canonical);
  setMeta("property", "og:image", seo.ogImage);
  setMeta("property", "og:image:alt", "Jet AI (CallJetAI)");
  setMeta("property", "og:image:width", "1200");
  setMeta("property", "og:image:height", "630");
  setMeta("name", "twitter:card", "summary_large_image");
  setMeta("name", "twitter:title", page.title);
  setMeta("name", "twitter:description", page.description);
  setMeta("name", "twitter:image", seo.ogImage);
  setMeta("name", "twitter:image:alt", "Jet AI (CallJetAI)");

  let link = document.head.querySelector('link[rel="canonical"]');
  if (!link) {
    link = document.createElement("link");
    link.setAttribute("rel", "canonical");
    document.head.appendChild(link);
  }
  link.setAttribute("href", page.canonical);
}
