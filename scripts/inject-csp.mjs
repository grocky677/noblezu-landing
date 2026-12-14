import { readdirSync, readFileSync, statSync, writeFileSync } from "node:fs";
import path from "node:path";
import { META_CSP } from "./security-headers.mjs";

const meta = `<meta http-equiv="Content-Security-Policy" content="${META_CSP}" />`;

function htmlFiles(dir) {
  if (!statSync(dir, { throwIfNoEntry: false })?.isDirectory()) return [];
  const found = [];
  for (const entry of readdirSync(dir)) {
    const full = path.join(dir, entry);
    if (statSync(full).isDirectory()) found.push(...htmlFiles(full));
    else if (entry.endsWith(".html")) found.push(full);
  }
  return found;
}

const dist = path.resolve("dist");
for (const file of htmlFiles(dist)) {
  const html = readFileSync(file, "utf8");
  const next = /http-equiv="Content-Security-Policy"/i.test(html)
    ? html.replace(/<meta\s+http-equiv="Content-Security-Policy"[^>]*>/i, meta)
    : html.replace(/<head>/i, `<head>\n    ${meta}`);
  if (next !== html) writeFileSync(file, next);
  if (!next.includes(META_CSP)) {
    console.error(`CSP meta missing from ${file}`);
    process.exit(1);
  }
}
console.log("Injected meta CSP.");
