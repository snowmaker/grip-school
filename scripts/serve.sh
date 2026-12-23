#!/usr/bin/env bash
# Idempotent loopback server. It also works from a standalone version archive.
set -euo pipefail
cd "$(dirname "$0")/.."
mkdir -p work
url='http://127.0.0.1:8789/index.html'
if ! curl -fsI "$url" >/dev/null 2>&1; then
  setsid python3 -m http.server 8789 --bind 127.0.0.1 --directory web </dev/null >>work/server.log 2>&1 &
  echo $! > work/server.pid
  for attempt in {1..40}; do
    if curl -fsI "$url" >/dev/null 2>&1; then break; fi
    sleep .1
  done
fi
if ! curl -fsS "$url" | cmp --silent - web/index.html; then
  echo "Port 8789 is not serving this copy of Grip School." >&2
  exit 1
fi
echo "$url"
