import fs from "node:fs";
import path from "node:path";
import { defineConfig, type Plugin } from "vite";
import react from "@vitejs/plugin-react";
import { SECURITY_HEADERS } from "./scripts/security-headers.mjs";

function spaRouteFallback(): Plugin {
  let outDir = "dist";
  return {
    name: "spa-route-fallback",
    apply: "build",
    configResolved(config) {
      outDir = config.build.outDir;
    },
    closeBundle() {
      const index = path.join(outDir, "index.html");
      if (!fs.existsSync(index)) return;
      for (const route of ["pricing", "demo", "quote", "work-with-us", "login"]) {
        const dir = path.join(outDir, route);
        fs.mkdirSync(dir, { recursive: true });
        fs.copyFileSync(index, path.join(dir, "index.html"));
      }
    },
  };
}

export default defineConfig({
  plugins: [react(), spaRouteFallback()],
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
