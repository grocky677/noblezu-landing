import { readFileSync } from "node:fs";
import path from "node:path";
import { describe, expect, it } from "vitest";
import { brandHits } from "../scripts/check-brand.mjs";

const root = process.cwd();

function page(name: string) {
  return readFileSync(path.join(root, "public", name), "utf8");
}

describe("privacy and terms", () => {
  it("covers texts, recordings, opt-out, sharing, retention, and export", () => {
    const privacy = page("privacy-policy.html");
    const terms = page("terms.html");
    for (const html of [privacy, terms]) {
      expect(html).toContain("Template notice");
      expect(html).toContain("not legal advice");
      expect(html).toContain("Reply STOP");
      expect(html).toContain("kept for 2 years, then archived");
      expect(html).toContain("Deleted list and can be recovered");
      expect(html).toContain("voice and AI assistant");
      expect(html).not.toMatch(/<p[^>]*>[^<]*\d{1,5}\s+\w+\s+(Street|Avenue|Road|Blvd)/);
    }
    expect(privacy).toContain("download their own leads");
    expect(terms).toContain("short-lived recording links");
    expect(privacy).toContain('href="/terms.html"');
    expect(terms).toContain('href="/privacy-policy.html"');
  });

  it("does not show the forbidden brand words in visible copy", () => {
    expect(brandHits(root)).toEqual([]);
  });
});
