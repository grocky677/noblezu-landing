import { readFileSync } from "node:fs";
import { describe, expect, it } from "vitest";
import { META_CSP, SECURITY_HEADERS } from "../scripts/security-headers.mjs";

describe("security headers", () => {
  it("keeps render.yaml, the meta tag, and the server on one policy", () => {
    const blueprint = readFileSync("render.yaml", "utf8");
    const server = readFileSync("server.mjs", "utf8");
    const home = readFileSync("index.html", "utf8");
    expect(blueprint).toContain(SECURITY_HEADERS["Content-Security-Policy"]);
    expect(blueprint).toContain("X-Frame-Options");
    expect(blueprint).toContain("DENY");
    expect(blueprint).toContain(SECURITY_HEADERS["Referrer-Policy"]);
    expect(blueprint).toContain(SECURITY_HEADERS["Permissions-Policy"]);
    expect(server).toContain("SECURITY_HEADERS");
    expect(home).toContain(META_CSP);
    expect(META_CSP).not.toContain("frame-ancestors");
    expect(SECURITY_HEADERS["Content-Security-Policy"]).toContain("frame-ancestors 'none'");
  });
});
