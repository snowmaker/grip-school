#!/bin/bash
set -eu
exec 8>/tmp/astra-local-browser.lock
flock 8
# Avoid starting a second local capture while another workspace is shooting.
while pgrep -u "$USER" -f '^/.*/chrome-headless-shell( |$)' >/dev/null 2>&1 || pgrep -u "$USER" -f '^node .*snapshot\.mjs ' >/dev/null 2>&1; do
 sleep 2
done
exec "$@"
