import { readdirSync, readFileSync, statSync } from "node:fs";
import path from "node:path";

const root = process.cwd();
const bundles = [];

function walk(dir) {
  if (!statSync(dir, { throwIfNoEntry: false })?.isDirectory()) return;
  for (const entry of readdirSync(dir)) {
    const full = path.join(dir, entry);
    if (statSync(full).isDirectory()) walk(full);
    else if (entry.endsWith(".js")) bundles.push(full);
  }
}

walk(path.join(root, "dist", "assets"));
walk(path.join(root, "dist", "dashboard", "assets"));

if (bundles.length === 0) {
  console.error("No built bundles found. Run npm run build first.");
  process.exit(1);
}

const forbidden = [/jet-owner-portal-v1/, /matchesDemoLogin/, /DEMO_DIGEST/, /\b[a-f0-9]{64}\b/];
const hits = [];
for (const file of bundles) {
  const text = readFileSync(file, "utf8");
  for (const pattern of forbidden) {
    const match = text.match(pattern);
    if (match) hits.push(`${path.relative(root, file)} matched ${pattern} (${match[0].slice(0, 12)}…)`);
  }
}

if (hits.length) {
  console.error(hits.join("\n"));
  process.exit(1);
}

console.log(`Bundle check passed (${bundles.length} files, no demo hash).`);
