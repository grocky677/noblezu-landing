import { readFileSync } from "node:fs";
import { describe, expect, it } from "vitest";
import { allPages, indexablePages, jsonLdBody, REDIRECT_SCRIPT } from "../scripts/seo-meta.mjs";
import { pageForLocation, syncDocumentHead } from "./seo";

describe("search metadata", () => {
  it("gives every indexable page a unique CallJetAI title and canonical", () => {
    const pages = indexablePages();
    const titles = pages.map((page: { title: string }) => page.title);
    expect(new Set(titles).size).toBe(titles.length);
    for (const page of pages) {
      expect(page.title).toContain("Jet AI");
      expect(page.title).toContain("CallJetAI");
      expect(page.robots).toBe("index,follow");
      expect(page.canonical.startsWith("https://calljetai.com")).toBe(true);
      expect(page.description).toContain("Jet AI");
      expect(page.description).toContain("CallJetAI");
    }
    expect(pages.map((page: { path: string }) => page.path)).toEqual([
      "/",
      "/demo",
      "/quote",
      "/pricing",
      "/privacy-policy.html",
      "/terms.html",
      "/cookie-policy.html",
      "/accessibility.html",
      "/refund-policy.html",
    ]);
  });

  it("keeps the client head and the built head on the same pages", () => {
    for (const page of allPages()) {
      const client = pageForLocation(page.path);
      expect(client.title).toBe(page.title);
      expect(client.description).toBe(page.description);
      expect(client.robots).toBe(page.robots);
      expect(client.canonical).toBe(page.canonical);
    }
  });

  it("noindexes login and the dashboard", () => {
    expect(pageForLocation("/login").robots).toBe("noindex");
    expect(pageForLocation("/dashboard").robots).toBe("noindex");
    expect(pageForLocation("/missing-page").robots).toBe("noindex");
  });

  it("describes Jet AI for search engines on the home page", () => {
    const data = JSON.parse(jsonLdBody());
    const organization = data["@graph"][0];
    const website = data["@graph"][1];
    expect(organization["@type"]).toBe("Organization");
    expect(organization.name).toBe("Jet AI");
    expect(organization.alternateName).toEqual(["CallJetAI", "Call Jet AI", "calljetai.com"]);
    expect(organization.url).toBe("https://calljetai.com");
    expect(organization.email).toBe("calljetai03@gmail.com");
    expect(organization.logo).toBe("https://calljetai.com/logo.png");
    expect(website["@type"]).toBe("WebSite");
    expect(website.name).toBe("Jet AI");
    expect(website.url).toBe("https://calljetai.com");
  });

  it("redirects only the Render hostname, and keeps the same path", () => {
    const go = (hostname: string) => {
      let replaced: string | null = null;
      const location = {
        hostname,
        pathname: "/quote",
        search: "?ref=1",
        hash: "#top",
        replace(url: string) {
          replaced = url;
        },
      };
      new Function("location", REDIRECT_SCRIPT)(location);
      return replaced;
    };
    expect(go("noblezu-landing.onrender.com")).toBe("https://calljetai.com/quote?ref=1#top");
    expect(go("calljetai.com")).toBeNull();
    expect(go("www.calljetai.com")).toBeNull();
    expect(go("localhost")).toBeNull();
  });

  it("writes canonical, robots, and social tags into the document", () => {
    syncDocumentHead(pageForLocation("/demo"));
    expect(document.title).toContain("Jet AI");
    expect(document.title).toContain("CallJetAI");
    expect(document.querySelector('meta[name="robots"]')?.getAttribute("content")).toBe("index,follow");
    expect(document.querySelector('link[rel="canonical"]')?.getAttribute("href")).toBe("https://calljetai.com/demo");
    expect(document.querySelector('meta[property="og:site_name"]')?.getAttribute("content")).toBe("Jet AI");
    expect(document.querySelector('meta[property="og:url"]')?.getAttribute("href") ?? document.querySelector('meta[property="og:url"]')?.getAttribute("content")).toBe(
      "https://calljetai.com/demo",
    );
    syncDocumentHead(pageForLocation("/login"));
    expect(document.querySelector('meta[name="robots"]')?.getAttribute("content")).toBe("noindex");
  });

  it("keeps Jet AI in each public h1 without replacing the visible line", () => {
    expect(readFileSync("src/components/Showcase.tsx", "utf8")).toContain('srLabel="Jet AI."');
    expect(readFileSync("src/pages/Demo.tsx", "utf8")).toContain('srLabel="Jet AI."');
    expect(readFileSync("src/pages/Quote.tsx", "utf8")).toContain('srLabel="Jet AI."');
    expect(readFileSync("src/components/Package.tsx", "utf8")).toContain('heading === "h1" ? "Jet AI."');
    for (const name of ["privacy-policy.html", "terms.html", "cookie-policy.html", "accessibility.html", "refund-policy.html"]) {
      const html = readFileSync(`public/${name}`, "utf8");
      expect(html).toContain('<span class="sr-only">Jet AI. </span>');
      expect(html).toContain("index,follow");
      expect(html).toContain(`https://calljetai.com/${name}`);
    }
  });
});
