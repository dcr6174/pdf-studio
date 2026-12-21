#!/usr/bin/env bash
# Serve the built site on a local port and run the compress preset check against
# it. The server is stopped however the check ends.
set -euo pipefail
port="${PORT:-8788}"
npm run build:public >/dev/null
npx wrangler dev --config dist/server/wrangler.json --port "$port" >/tmp/compress-presets-server.log 2>&1 &
server=$!
trap 'kill "$server" 2>/dev/null || true' EXIT
for _ in $(seq 1 60); do
  if curl -fsS -o /dev/null "http://localhost:$port/tools/compress-pdf"; then break; fi
  sleep 2
done
CHROMIUM_PATH="${CHROMIUM_PATH:-/usr/bin/chromium}" python3 checks/verify-compress-presets-browser.py "http://localhost:$port"
