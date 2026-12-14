import fs from "node:fs";
import path from "node:path";
import { defineConfig, type Plugin } from "vitest/config";
import react from "@vitejs/plugin-react";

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

const securityHeaders = {
  "Content-Security-Policy":
    "default-src 'self'; base-uri 'self'; object-src 'none'; frame-ancestors 'none'; script-src 'self'; style-src 'self' 'unsafe-inline' https://fonts.googleapis.com; img-src 'self' data: https://randomuser.me https://visual-intake-demo.onrender.com; font-src 'self' data: https://fonts.gstatic.com; connect-src 'self' https://visual-intake-demo.onrender.com; media-src 'self' blob: data: https://visual-intake-demo.onrender.com; worker-src 'self' blob:; form-action mailto:; upgrade-insecure-requests",
  "X-Content-Type-Options": "nosniff",
  "Referrer-Policy": "strict-origin-when-cross-origin",
  "X-Frame-Options": "DENY",
  "Permissions-Policy": "camera=(), microphone=(), geolocation=(), payment=()",
  "X-Permitted-Cross-Domain-Policies": "none",
};

export default defineConfig({
  plugins: [react(), spaRouteFallback()],
  build: {
    outDir: "dist",
    sourcemap: false,
  },
  preview: {
    host: "0.0.0.0",
    port: 4173,
    headers: securityHeaders,
  },
  server: {
    host: "0.0.0.0",
    headers: securityHeaders,
  },
  test: {
    environment: "node",
    include: ["tests/**/*.test.ts"],
  },
});
