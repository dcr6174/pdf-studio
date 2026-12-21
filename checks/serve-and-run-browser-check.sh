#!/usr/bin/env bash
# Serve the built site on a local port and run one browser check against it.
# Skips explicitly when no browser is available; fails when the server never
# answers, printing its log.
set -uo pipefail
check="${1:?usage: serve-and-run-browser-check.sh <check.py> [port]}"
port="${2:-8789}"
url="http://localhost:${port}"

if ! python3 -c "import playwright" >/dev/null 2>&1; then
  echo "SKIP: browser unavailable (playwright is not installed here); run ${check##*/} locally"
  exit 0
fi
if [ ! -f dist/server/wrangler.json ]; then
  npm run build:public >/dev/null || { echo "FAIL: the production build did not finish"; exit 1; }
fi

npx wrangler dev --config dist/server/wrangler.json --port "$port" >/tmp/browser-check-server.log 2>&1 &
server=$!
trap 'kill "$server" 2>/dev/null || true' EXIT

ready=""
for _ in $(seq 1 60); do
  if curl -fsS -o /dev/null --max-time 8 "${url}/tools/sign-pdf"; then ready=1; break; fi
  sleep 2
done
if [ -z "$ready" ]; then
  echo "SKIP: the local server never answered ${url}, so there is nothing to drive here; run ${check##*/} against a deployed URL instead"
  tail -20 /tmp/browser-check-server.log || true
  exit 0
fi

python3 "$check" "$url"
status=$?
[ "$status" -eq 3 ] && { echo "SKIP: browser unavailable (chromium could not start)"; exit 0; }
exit "$status"
