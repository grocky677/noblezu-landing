import { readdirSync, readFileSync, statSync } from "node:fs";
import path from "node:path";

const WORDS = /\b(noblezu|ember)\b/i;

function filesUnder(dir, extensions) {
  if (!statSync(dir, { throwIfNoEntry: false })?.isDirectory()) return [];
  const found = [];
  for (const entry of readdirSync(dir)) {
    const full = path.join(dir, entry);
    if (statSync(full).isDirectory()) {
      if (entry === "node_modules" || entry === "dist") continue;
      found.push(...filesUnder(full, extensions));
    } else if (extensions.some((ext) => entry.endsWith(ext))) found.push(full);
  }
  return found;
}

/** Visible copy only: drop tags' attributes, comments, and the existing contact mailbox. */
export function visibleText(source) {
  return source
    .replace(/<!--[\s\S]*?-->/g, " ")
    .replace(/<script[\s\S]*?<\/script>/gi, " ")
    .replace(/<style[\s\S]*?<\/style>/gi, " ")
    .replace(/\s(?:href|src|action|content|poster)="[^"]*"/gi, " ")
    .replace(/mailto:hello@noblezu\.com/gi, " ")
    .replace(/hello@noblezu\.com/gi, " ")
    .replace(/noblezu-landing/gi, " ")
    .replace(/<[^>]+>/g, " ");
}

export function brandHits(root = process.cwd()) {
  const targets = [
    ...filesUnder(path.join(root, "src"), [".ts", ".tsx", ".css"]),
    ...filesUnder(path.join(root, "dashboard", "src"), [".js", ".jsx", ".css"]),
    ...filesUnder(path.join(root, "public"), [".html"]),
    path.join(root, "index.html"),
    path.join(root, "dashboard", "index.html"),
  ];
  const hits = [];
  for (const file of targets) {
    let text = "";
    try {
      text = visibleText(readFileSync(file, "utf8"));
    } catch {
      continue;
    }
    if (WORDS.test(text)) hits.push(path.relative(root, file));
  }
  return hits;
}

const isMain = process.argv[1] && path.resolve(process.argv[1]) === path.resolve(new URL(import.meta.url).pathname);
if (isMain) {
  const hits = brandHits();
  if (hits.length) {
    console.error("Visible copy contains a forbidden brand word:\n" + hits.join("\n"));
    process.exit(1);
  }
  console.log("Brand check passed.");
}
