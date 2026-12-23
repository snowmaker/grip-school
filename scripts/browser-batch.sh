#!/usr/bin/env bash
# Tests take turns under the same lock as the screenshot tool. Keep checking
# independent behaviours if one test fails. Exit nonzero for the batch.
set -euo pipefail
cd "$(dirname "$0")/.."
suite="${1:?simulation, input, sound, rendering, recovery or models}"
if [[ -n "${2:-}" ]]; then
   test -s "$2"
   export SNAPSHOT_FILE="$2"
fi
case "$suite" in
   simulation) group=(autopilot file) ;;
   input) group=(desktop layout flow access continuation) ;;
   sound) group=(audio download) ;;
   rendering) group=(webgl optics parked-light) ;;
   models) group=(cab-web) ;;
   recovery) group=(device parked-gpu) ;;
   *) echo "Unknown browser group $suite" >&2; exit 2 ;;
esac
# Replace this launcher before waiting on the shared lock. A later edit
# must not resume a suspended shell at a stale byte offset in the file.
exec scripts/one-browser.sh bash -u -c '
   function run_check(){
      if [[ "$1" == file ]]; then
         GRIP_URL="file://$PWD/${SNAPSHOT_FILE:-web/index.html}" SNAPSHOT_FILE="" node tests/autopilot.mjs
      elif [[ "$1" == parked-gpu ]]; then
         TEST_WEBGPU=1 node tests/parked-light.mjs
      else
         node "tests/$1.mjs"
      fi
   }
   failed=0
   for check in "$@"; do
      echo "-- $check $(date -u +%T)"
      if run_check "$check"; then
         echo "Passed $check $(date -u +%T)"
      else
         echo "Failed $check $(date -u +%T)" >&2
         failed=1
      fi
   done
   exit "$failed"
' grip-browser "${group[@]}"
