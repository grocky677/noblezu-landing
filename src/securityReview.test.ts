import { readdirSync, readFileSync, statSync } from "node:fs";
import path from "node:path";
import { describe, expect, it } from "vitest";

function files(dir: string, exts: string[]): string[] {
  const found: string[] = [];
  for (const entry of readdirSync(dir)) {
    if (entry === "node_modules" || entry === "dist") continue;
    const full = path.join(dir, entry);
    if (statSync(full).isDirectory()) found.push(...files(full, exts));
    else if (!entry.includes(".test.") && exts.some((ext) => entry.endsWith(ext))) found.push(full);
  }
  return found;
}

describe("browser security review", () => {
  it("has no face recognition or voiceprint code", () => {
    const sources = [
      ...files("src", [".ts", ".tsx"]),
      ...files("dashboard/src", [".js", ".jsx"]),
    ];
    const combined = sources.map((file) => readFileSync(file, "utf8")).join("\n");
    expect(combined).not.toMatch(/faceprint|voiceprint|face recognition|facial recognition/i);
  });

  it("lists the public pages and has no debug route", () => {
    const router = readFileSync("src/router.tsx", "utf8");
    expect(router).toContain('path === "/"');
    expect(router).toContain('"/pricing"');
    expect(router).toContain('"/demo"');
    expect(router).toContain('"/quote"');
    expect(router).toContain('"/login"');
    expect(router).not.toMatch(/\/debug|\/admin/);
  });

  it("gitignores local env files and keeps the example free of values", () => {
    for (const file of [".gitignore", "dashboard/.gitignore"]) {
      const ignore = readFileSync(file, "utf8");
      expect(ignore).toMatch(/^\.env$/m);
      expect(ignore).toMatch(/^\.env\.\*$/m);
      expect(ignore).toMatch(/^!\.env\.example$/m);
    }

    const example = readFileSync(".env.example", "utf8");
    const names = [];
    for (const line of example.split("\n")) {
      const trimmed = line.trim();
      if (!trimmed || trimmed.startsWith("#")) continue;
      expect(trimmed).toMatch(/^[A-Z][A-Z0-9_]*=$/);
      names.push(trimmed.slice(0, -1));
    }
    expect(names).toEqual(
      expect.arrayContaining(["VITE_API_BASE", "VITE_API_SAME_ORIGIN", "JET_MAILING_ADDRESS", "RETENTION_DAYS"]),
    );

    const sources = [
      ...files("src", [".ts", ".tsx"]),
      ...files("dashboard/src", [".js", ".jsx"]),
      ...files("scripts", [".mjs", ".js", ".sh"]),
    ];
    const combined = sources.map((file) => readFileSync(file, "utf8")).join("\n");
    expect(combined).not.toMatch(/VITE_[A-Z0-9_]*(?:SECRET|PASSWORD|PRIVATE|API_KEY)/);
    expect(combined).not.toMatch(/\b[A-Z0-9_]*(?:DIGEST|SECRET|PASSWORD|API_KEY)\s*=\s*["'][a-f0-9]{32,}["']/i);
    expect(combined).not.toMatch(/-----BEGIN [A-Z ]*PRIVATE KEY-----/);
  });
});
