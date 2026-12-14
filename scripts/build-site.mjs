import { execSync } from "node:child_process";
import fs from "node:fs";
import os from "node:os";
import path from "node:path";
import { applySeoBlock } from "./seo-meta.mjs";

const root = process.cwd();
const dist = path.join(root, "dist");
const dashboardOut = path.join(dist, "dashboard");
const hold = path.join(os.tmpdir(), `jet-dashboard-${process.pid}`);

function run(command) {
  execSync(command, { stdio: "inherit", cwd: root });
}

const dashboardModules = path.join(root, "dashboard", "node_modules");
if (!fs.existsSync(dashboardModules)) {
  run("npm --prefix dashboard ci");
}

run("npm --prefix dashboard run build");

if (!fs.existsSync(path.join(dashboardOut, "index.html"))) {
  console.error("Dashboard build did not write dist/dashboard/index.html");
  process.exit(1);
}

fs.rmSync(hold, { recursive: true, force: true });
fs.cpSync(dashboardOut, hold, { recursive: true });

try {
  run("./node_modules/.bin/tsc --noEmit && ./node_modules/.bin/vite build");
} catch (error) {
  fs.rmSync(hold, { recursive: true, force: true });
  throw error;
}

fs.mkdirSync(dist, { recursive: true });
fs.cpSync(hold, path.join(dist, "dashboard"), { recursive: true });
fs.rmSync(hold, { recursive: true, force: true });
const dashboardHtml = path.join(dist, "dashboard", "index.html");
fs.writeFileSync(dashboardHtml, applySeoBlock(fs.readFileSync(dashboardHtml, "utf8"), "/dashboard"));
run("node scripts/inject-csp.mjs");
