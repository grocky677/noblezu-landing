import fs from "node:fs";
import path from "node:path";
import { defineConfig, type Plugin } from "vite";
import react from "@vitejs/plugin-react";
import { SECURITY_HEADERS } from "./scripts/security-headers.mjs";
import { applySeoBlock } from "./scripts/seo-meta.mjs";

const ROUTE_HEADS: Array<[string, string]> = [
  ["pricing", "/pricing"],
  ["demo", "/demo"],
  ["quote", "/quote"],
  ["work-with-us", "/work-with-us"],
  ["login", "/login"],
];

function seoRoutes(): Plugin {
  let outDir = "dist";
  let homeHtml = "";
  return {
    name: "seo-routes",
    configResolved(config) {
      outDir = config.build.outDir;
    },
    transformIndexHtml: {
      order: "post",
      handler(html: string) {
        homeHtml = applySeoBlock(html, "/");
        return homeHtml;
      },
    },
    closeBundle() {
      if (!homeHtml) return;
      for (const [dir, route] of ROUTE_HEADS) {
        const folder = path.join(outDir, dir);
        fs.mkdirSync(folder, { recursive: true });
        fs.writeFileSync(path.join(folder, "index.html"), applySeoBlock(homeHtml, route));
      }
    },
  };
}

export default defineConfig({
  plugins: [react(), seoRoutes()],
  build: {
    outDir: "dist",
    sourcemap: false,
  },
  preview: {
    host: "0.0.0.0",
    port: 4173,
    headers: SECURITY_HEADERS,
  },
  server: {
    host: "0.0.0.0",
    headers: SECURITY_HEADERS,
  },
});
