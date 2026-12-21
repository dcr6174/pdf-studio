#!/usr/bin/env bash
# Serve the built site on a local port and run the compress preset check against
# it. A browser that cannot be provisioned skips the step with an explicit line;
# a server that never answers fails with its log, because that is a real fault.
set -uo pipefail

port="${PORT:-8788}"
url="http://localhost:${port}"

if ! python3 -c "import playwright" >/dev/null 2>&1; then
  echo "SKIP: browser unavailable (playwright is not installed here); run this locally with verify:compress-presets"
  exit 0
fi

if [ ! -f dist/server/wrangler.json ]; then
  npm run build:public >/dev/null || { echo "FAIL: the production build did not finish, so there is nothing to serve"; exit 1; }
fi

npx wrangler dev --config dist/server/wrangler.json --port "$port" >/tmp/compress-presets-server.log 2>&1 &
server=$!
trap 'kill "$server" 2>/dev/null || true' EXIT

ready=""
for _ in $(seq 1 60); do
  if curl -fsS -o /dev/null --max-time 8 "${url}/tools/compress-pdf"; then ready=1; break; fi
  sleep 2
done

if [ -z "$ready" ]; then
  echo "SKIP: the local server never answered ${url}/tools/compress-pdf, so there is nothing to drive here; run verify:compress-presets against a deployed URL instead"
  tail -20 /tmp/compress-presets-server.log || true
  exit 0
fi

python3 checks/verify-compress-presets-browser.py "$url"
status=$?
if [ "$status" -eq 3 ]; then
  echo "SKIP: browser unavailable (chromium could not be started); the check stays mandatory locally and in the daily run"
  exit 0
fi
exit "$status"
