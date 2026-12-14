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
});
