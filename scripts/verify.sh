#!/usr/bin/env bash
# Run from a project checkout or inside a release archive after npm ci.
# A full check needs Playwright Chromium. All browser activities share one lock.
set -euo pipefail
cd "$(dirname "$0")/.."
mkdir -p work shots
node build.mjs
python3 scripts/verify-signals.py
scripts/serve.sh
suite=(
  standalone departure surfaces route line-clear rail repairs wires broadway underpass roofs tiers upper walls houses walks sills prop-clear sightline hyde
  car27 cab-sand cast ticket idle souvenir footway grip-demo seams geometry crew rebound
  first-try hill-start first-halt grades rules road road-coach road-resume road-margins road-student interruptions all-sites crossings road-effects road-render service-seeds service-calendar road-lag upgrade wet sanding coach approaches descent advice reactions reaction-window landings student
  traffic motorists bells tape dom controls course checkpoints resume-all report replay notes portable push turn deck turn-contact
  shift daily shoes pacing harbour wharf basin docklight island headlands west gate pioneer town pacific avenue victoria sterling towers estuary sunmap visibility
)
failed=()
logs=$(mktemp -d work/verify-XXXXXX)
echo "Verification logs in $logs"
case "${1:-}" in
   ''|--full|--local) ;;
   *) echo "Use scripts/verify.sh [--full | --local]" >&2; exit 2 ;;
esac
full=0
if [[ "${1:-}" == '--full' ]]; then
   full=1
   # Queue each suite once. Only one browser can run at a time. Local checks
   # can proceed while a browser waits on another project's screenshot.
   groups=(simulation input sound models rendering recovery)
   pids=()
   for group in "${groups[@]}"; do
      scripts/browser-batch.sh "$group" web/index.html >"$logs/$group.log" 2>&1 &
      pids+=("$!")
   done
   # The first-use hill briefing needs to precede the other downhill runs.
   pictures=(market hill-tip powell california hyde-crest-hero descent beach-turntable result crest
             new-school menu classes guide settings failed film photo hands-start steep-pedal grip-detail hyde-crest-cab chestnut-braking
             jackson-first jackson-heads-up jackson-release mason-coast mason-brake taylor-heads-up taylor-approach taylor-arrival taylor-graded
             overrun-c overrun-d overrun-f overrun-card turn-rest turn-push turn-green turn-locked
             resume-failed resume-dialog resume-cab resume-pause resume-report resume-log resume-hill resume-hill-cab
             red-class red-lesson red-yellow red-cab red-hold red-green block-truck-80 block-truck-35 block-truck block-wave
             block-leave block-tourist-15 block-tourist block-tourist-replay block-tourist-leave red-sheet red-violation red-book
             red-cross red-yield block-contact block-contact-sheet block-margin block-tourist-gong approach-ex-post-call approach-ex-post approach-ex-sutter-brake
             approach-book-vallejo-call approach-book-vallejo approach-shift-post-call approach-shift-truck-call
             approach-shift-tourist-call approach-shift-truck-preview shift-roads shift-book-roads
             crosswalk-d crosswalk-card ellis-short ellis-long ellis-crept mason-rear california-rear hill-stop hill-roll hill-bite hill-go sand-call sand-puff sand-streak sand-crunch sand-wheel
             haz-robotaxi-cab haz-robotaxi-hold haz-crossing-cab haz-crossing-18 haz-crossing-go haz-crossing-drop haz-crossing-hold haz-crossing-call haz-scooter-hold haz-santa-cab haz-crowd-cab haz-santa-cab-fog haz-flag-hold haz-flag-go)
   gallery="${VERIFY_ALBUM:-verification-v23}"
   (
      SNAPSHOT_FILE=web/index.html scripts/one-browser.sh node tests/shots.mjs "$gallery" "${pictures[@]}"
      python3 scripts/sheet.py "$gallery" "${pictures[@]}"
      echo "Verified ${#pictures[@]} screenshots in shots/$gallery"
   ) >"$logs/gallery.log" 2>&1 &
   gallerypid=$!
fi
for test in "${suite[@]}"; do
   echo "-- $test $(date -u +%T)"
   if node "tests/$test.mjs" 2>&1 | tee "$logs/$test.log"; then
      echo "Passed $test"
   else
      failed+=("$test")
      echo "Failed $test" >&2
   fi
done
echo "Completed ${#suite[@]} local checks with ${#failed[@]} failures"
if (( full )); then
   for i in "${!groups[@]}"; do
      group="${groups[$i]}"
      if ! wait "${pids[$i]}"; then failed+=("browser-$group"); fi
      cat "$logs/$group.log"
   done
   if ! wait "$gallerypid"; then failed+=(gallery); fi
   cat "$logs/gallery.log"
elif [[ "${1:-}" != '--local' ]]; then
   scripts/one-browser.sh node tests/autopilot.mjs || failed+=(autopilot)
fi
if (( ${#failed[@]} )); then
   printf 'Failed checks %s\n' "${failed[*]}" >&2
   exit 1
fi
echo 'Grip School checks complete.'
