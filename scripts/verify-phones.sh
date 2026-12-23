#!/bin/bash
# Verify the built entry file at the loopback server. Use a single browser
# at a time, yielding the shared host between the longer checks.
set -euo pipefail
cd "$(dirname "$0")/.."
if [[ "$#" == 0 ]]; then
  set -- local entry transitions play lifecycle courses ruler
fi
case " $* " in
  *" entry "*|*" transitions "*|*" play "*|*" lifecycle "*|*" courses "*|*" ruler "*) scripts/serve.sh;;
esac
expected="$(sha256sum web/index.html)"
# The matrix directory is the archived phone release. Keep the v2.3
# playtest captures apart from the handset review and its checksums.
export PROOF_SET="${PROOF_SET:-playtest}"
export PROOF_OUT="${PROOF_OUT:-work/mobile/$PROOF_SET/review}"
for part in "$@"; do
  case "$part" in
    local)
      for check in phone-rules phone-four-taps phone-strokes phone-cadence phone-save phone-recovery phone-memory phone-surface; do
        nice -n 17 node "tests/$check.mjs"
      done;;
    entry)
      nice -n 17 node tests/phone-choice.mjs
      nice -n 16 scripts/one-browser.sh node tests/phone-entry.mjs;;
    transitions)
      nice -n 16 scripts/one-browser.sh node tests/phone-transitions.mjs;;
    play)
      nice -n 16 scripts/one-browser.sh node tests/phone-play.mjs pixel7-portrait pixel7-landscape
      nice -n 16 scripts/one-browser.sh node tests/phone-play.mjs iphone15-portrait iphone15-landscape iphone-se-portrait;;
    lifecycle)
      nice -n 16 scripts/one-browser.sh node tests/phone-lifecycle.mjs;;
    ruler)
      nice -n 16 scripts/one-browser.sh node tests/phone-ruler.mjs pixel7-portrait pixel7-landscape iphone15-portrait iphone15-landscape iphone-se-portrait;;
    courses)
      for device in pixel7-portrait iphone15-landscape; do
        COURSES_ONLY=1 nice -n 16 scripts/one-browser.sh node tests/phone-courses.mjs "$device"
      done;;
    *)
      echo 'Use scripts/verify-phones.sh [local] [entry] [transitions] [play] [lifecycle] [courses] [ruler]' >&2
      exit 2;;
  esac
  [[ "$(sha256sum web/index.html)" == "$expected" ]] || { echo 'Entry changed during test.' >&2; exit 1; }
done
echo "All requested phone checks passed on $expected"
