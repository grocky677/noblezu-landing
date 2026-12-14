#!/usr/bin/env bash
# Ping IndexNow (Bing and other participating engines) with every URL in the sitemap.
# Run after the key file is live at https://calljetai.com/<key>.txt.
set -euo pipefail

ROOT="$(cd "$(dirname "$0")/.." && pwd)"
HOST="calljetai.com"
SITEMAP="$ROOT/public/sitemap.xml"

if [[ ! -f "$SITEMAP" ]]; then
  echo "Missing $SITEMAP" >&2
  exit 1
fi

key_file=""
for candidate in "$ROOT"/public/*.txt; do
  [[ -e "$candidate" ]] || continue
  base="$(basename "$candidate" .txt)"
  if [[ "$base" =~ ^[0-9a-f]{32}$ ]]; then
    key_file="$candidate"
    break
  fi
done

if [[ -z "$key_file" ]]; then
  echo "IndexNow key file not found in public/ (expected <32-hex>.txt)" >&2
  exit 1
fi

KEY="$(tr -d '[:space:]' < "$key_file")"
if [[ "$KEY" != "$(basename "$key_file" .txt)" ]]; then
  echo "Key file contents do not match its name" >&2
  exit 1
fi

urls="$(grep -oE "https://${HOST}[^<[:space:]]+" "$SITEMAP" || true)"
if [[ -z "$urls" ]]; then
  echo "No ${HOST} URLs in sitemap" >&2
  exit 1
fi

payload="$(
  INDEXNOW_KEY="$KEY" INDEXNOW_HOST="$HOST" node --input-type=module -e '
    import { readFileSync } from "node:fs";
    const urls = readFileSync(0, "utf8").trim().split(/\n/).filter(Boolean);
    const key = process.env.INDEXNOW_KEY;
    const host = process.env.INDEXNOW_HOST;
    process.stdout.write(JSON.stringify({
      host,
      key,
      keyLocation: `https://${host}/${key}.txt`,
      urlList: urls,
    }));
  ' <<<"$urls"
)"

body="$(mktemp)"
trap 'rm -f "$body"' EXIT
status="$(
  curl --silent --show-error --output "$body" --write-out "%{http_code}" \
    -X POST "https://api.indexnow.org/indexnow" \
    -H "Content-Type: application/json; charset=utf-8" \
    --data-binary "$payload"
)"

echo "IndexNow HTTP ${status}"
if [[ -s "$body" ]]; then
  cat "$body"
  echo
fi

if [[ "$status" != "200" && "$status" != "202" ]]; then
  exit 1
fi
