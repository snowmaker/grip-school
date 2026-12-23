# Grip School: the real prompt history

These are the actual instructions we gave Astra 6.3 (Persistent mode, OpenAI Codex harness), in order. Text is verbatim except where marked ⟦edit: …⟧, which covers local file paths, our private machines and cost-tracking instructions. The name of Jared's assistant agent is replaced with "Jared's AI assistant" throughout. Astra's own replies, code and screenshots are not shown here. The result of all these turns is this repository.

**Before turn 1, a prototype and fifteen decisions.** Jared's AI assistant built a small playable prototype (rope-and-grip physics, the Powell–Hyde route model, the rules and lessons, and an autopilot that passes them) and walked Jared through fifteen design questions. His answers became the binding `refs/DECISIONS.md`. The brief also points Astra at Muni's 1976 "Instructions for Cable Car Operation", as transcribed at cable-car-guy.com (that transcription is not included in this repo).

**One game run, two art runs.** A single Astra project built the game from turn 1 to the end. For v2, two parallel Astra runs built the photoreal Car 27 and the people (Lou the conductor and the riders) as GLB files, which the main run integrated. Their briefs follow turn 3. "The client" is Jared, relayed by Jared's AI assistant.

Standing instructions file (AGENTS.md), read by Astra on every turn (the "Controls preference" section was added on Dec 22, with turn 2):

> # AGENTS.md: Grip School
> You are building a beautiful real-time 3D browser game (Three.js) at web/index.html (≤ 12 MB, single self-contained file at ship time). Start from refs/prototype (working, tested). Binding decisions: refs/DECISIONS.md.
> 
> Rules:
> 1. After EVERY significant change: serve the build ⟦edit: local serve script and port removed⟧ and screenshot through scripts/one-browser.sh (⟦edit: path to our shared snapshot tool removed⟧ or your own playwright script with --use-gl=angle --use-angle=swiftshader --enable-unsafe-swiftshader). OPEN and CRITIQUE the screenshots (cab view + Hyde crest hero). List 3 concrete visual flaws and fix the worst one before adding features.
> 2. Expose window.__state(), __lesson(id), __sim(sec,cb), __setCam({pos,look}), __cams (incl. hyde-crest-hero), __fps, __tris.
> 3. FEEL FIRST: the grip lever (hold keys + wheel) and brakes must feel right before visual polish milestones. tests/autopilot.mjs must pass every lesson and the exam; Lesson 1 must be passable by a naive player.
> 4. DIFFICULTY RAMP is a client requirement: Lesson 1 forgiving and sparse; more people/traffic and stricter rules each lesson; exam strict.
> 5. No Muni/SFMTA logos. Present day. No runtime network requests (bake OSM data at build time).
> 6. ⟦edit: cost-tracking rule removed⟧
> 7. Hosts: this machine only; no cloud resources; no Blender. The machine is shared with other runs: one headless browser at a time; keep CPU-heavy jobs short.
> 
> ## Controls preference (client, standing, all games)
> - Arrow keys are the default controls (↑/↓ grip, Space brake). WASD only as an optional alternate.
> - Always show every keyboard shortcut in the game UI: an always-visible key legend. Never make the player remember keys.

---

## Turn 1: the brief (Dec 21)
> # GRIP SCHOOL: Astra kickoff prompt (v1)
> 
> Build **Grip School**, a browser 3D game where you're a trainee gripman on San Francisco's Powell–Hyde cable car line and must pass Muni's grip exam (only about 1 in 5 real trainees make it through). Ship it as a single self-contained `web/index.html` (target ≤ 12 MB) using Three.js (WebGL2; WebGPU optional), with assets generated in code. Work in Persistent mode for at least 3 hours and at most 10. Give me a local URL as soon as Lesson 1 is playable, then keep improving it.
> 
> ## Start from the prototype (read it first)
> `refs/prototype/` is a working playable prototype (game.js, index.html, content.js) built by the client's assistant. **Reuse its physics, route model, rules and lesson structure.** They're tested: an autopilot passes every lesson. Rebuild the presentation to a much higher standard. Also read `refs/DECISIONS.md` (the client's 15 binding design decisions) and `refs/muni-1976-instructions-and-sources.txt` (Muni's real 1976 "Instructions for Cable Car Operations", the source of the rules).
> 
> ## The pitch
> There's no engine. A steel rope under the street runs at a constant 9.5 mph. The lever in front of you clamps onto it. Feather the grip, let go at the painted markers, brake down the 21% hill, stop on the mark, and don't snag the California St cable.
> 
> ## What makes it fun (protect this above everything)
> 1. **Feathering the analog grip.** A partial grip slips, which is how you start smoothly. Too fast and the riders lurch; slipping too long burns the rope. Once it locks, you're at exactly 9.5 mph no matter the hill. Keep the prototype's static/kinetic friction model.
> 2. **Letting go on time.** The jaws must be fully open at the painted LET GO markers (California crossing, Jackson & Mason, Jackson near Hyde, Hyde near Beach). Then coast, stop in the pick-up dip, and take the next rope.
> 3. **Commanding the descent.** Down Hyde St (21%) the rope is your governor. Brakes set, and don't release the grip until the level intersection. No track brake on a crown.
> 
> ## Binding decisions (from the client)
> - **Structure:** Grip School (lessons) → Final Exam → unlocks **First Shift** (a real shift: schedule pressure, more riders, fog, the conductor's bell requests). The First Shift can be 1–2 runs in v1.
> - **Rules:** a curated set of about 8 rules (the prototype's), each taught by one lesson and enforced in the exam, plus an optional "Rulebook mode" toggle that adds the remaining compulsory stops and the full bell code.
> - **Lever input: HOLD KEYS** (↑/W close, ↓/S open) plus the mouse wheel for fine steps. The client chose this over mouse-drag. Tune the rate carefully so a gentle start is learnable. Show the lever position clearly, with a marker for the comfortable-start zone.
> - **Camera:** gripman's-eye cab with free look (drag), plus the "under the street" cutaway inset showing the jaws on the rope (holding / slipping / no rope). External cameras only in replay and photo mode (`window.__cams` for trailer shots).
> - **Route:** Powell–Hyde only. True scale (~2.1 mi Market → Beach). The exam has ~11 passenger stops (see the prototype's EX lesson).
> - **Difficulty ramps across the lessons. This is the client's explicit request:**
>   - **Lesson 1 is forgiving and nearly empty:** no automatic fails (mistakes only cost points, with a gentle "try again" on catastrophic errors), few or no cars, a handful of riders.
>   - Each later lesson adds **more people and life** (pedestrians at corners, cars waiting at cross streets, riders boarding and alighting, riders hanging on the running boards who visibly lurch when you're rough) **and gets stricter** (tighter stop tolerances, more notes enforced, automatic fails introduced one by one).
>   - The exam is the full rule set at full strictness. First Shift has the most life.
> - **Failure model:** a score out of 100 plus a few automatic fails (rope into a let-go, the emergency slot brake, runaway over 20 mph, rolling away backwards). They're introduced progressively, so none apply in Lesson 1. End with the instructor's notes sheet. It's the share screenshot, so make it beautiful (clipboard, handwriting-style font, PASSED/FAILED stamp).
> - **The conductor is a character.** They talk in the real bell code (two bells = go; one bell = stop at the next stop; three = stop now) and answer your gong. Give them a few short voiced lines (Web Speech API TTS with subtitles; subtitles alone are acceptable as a fallback), dry and warm, like a 25-year veteran training a rookie.
> - **Setting:** present day. **Golden hour** is the hero look. Add a **Fog lesson** with wet rails: the wheel brake slides unless you sand the rails ahead (X). Keep the weather toggle.
> - **Visual target: real building footprints and heights (OpenStreetMap)** for Powell (Market → Jackson), Jackson (Powell → Hyde) and Hyde (Jackson → Beach), plus one block of each cross street, with procedural SF facades (bay windows, cornices, fire escapes downtown, stucco and Victorians on Russian Hill, garages at street level). Fetch OSM data once at build time (the Overpass API is fine), bake it into the file, and make **no network requests at runtime**. Use real street grades (Powell 17% Bush–Pine, Hyde 21% Lombard–Chestnut; level intersections). **The hero frame:** cresting Hyde at Lombard with Alcatraz framed down the street and the bay dropping away. Get that sightline right. Also include the Bay, Angel Island, Marin, the Golden Gate Bridge off to the left, and Coit Tower to the right.
> - **The car:** a faithful Powell car (27'6", maroon/cream/blue, open front section with outward-facing benches, brass poles, roof sign "POWELL & HYDE STS."). **No Muni logo or SFMTA branding.** Cab controls: grip lever (center), track-brake lever, red emergency lever, foot-pedal wheel brake, gong. Riders on the benches and running boards react to acceleration.
> - **Extras:** (a) a **turntable** at both ends: a 20–30 s interstitial where you and the conductor push the car around; (b) a **daily challenge**: one hill segment with the same seed for everyone and a copyable emoji share line ("Grip School 🚋 Hyde St daily · 92/100 · 0 lurches · stopped +0.4 m"), no backend.
> - **Platform:** desktop first. Mobile landscape must work: on-screen grip ± buttons (hold), wheel brake, track brake, gong, and a vertical drag strip on the right edge as an alternative lever.
> - **No Muni/SFMTA logos.** Use a generic car.
> 
> ## Lessons (expand the prototype's)
> 1. Take the Rope (Powell: Market → Geary): forgiving, empty streets.
> 2. Nob Hill & the Crossing (17% climb, California let-go, no track brake on the crown).
> 3. Pull Curve & the Dip (Powell → Jackson, let go at Mason, stop in the dip, Hyde rope).
> 4. Hyde Street (crest at Lombard, the 21% descent, North Point, let go near Beach, terminal).
> 5. Fog (any segment with wet rails: sand ahead of your stops).
> ★ Final Exam (full line, ~11 stops, all rules, strict) → unlocks **First Shift**.
> Turntable interstitials at Powell & Market and Hyde & Beach. Lessons unlock linearly; everything is replayable; best scores are saved in localStorage.
> 
> ## Audio (WebAudio, generated)
> The rope hum and clatter in the slot (always present, even when stopped), wheel clack over joints, the grip's metallic clamp and slip squeal, the track brake's wood groan (with smoke on Hyde), the big gong (B) and the conductor's small signal bell, city ambience, foghorns in the fog lesson. Subtitles for all voice.
> 
> ## Engineering contract
> - Single `web/index.html` at ship time, with no runtime network requests. 60 FPS on a mid-range laptop and acceptable on a recent phone.
> - Expose `window.__state()` (s, v, grip, brakes, lesson, score, notes), `window.__lesson(id)`, `window.__sim(seconds, cb)` (fixed-step headless sim like the prototype's), `window.__setCam`, `window.__cams` (including a "hyde-crest-hero" preset), `window.__fps`, `window.__tris`.
> - `tests/autopilot.mjs` must pass every lesson and the exam through `__sim`, and confirm the automatic fails trigger (snag at California, runaway, emergency brake). Lesson 1 must be passable by a naive player.
> - After every significant change: serve ⟦edit: local serve script and port removed⟧, take screenshots (cab view at Market, Powell climb, California crossing, Hyde crest hero, Hyde descent, Beach turntable, result sheet, mobile landscape), then **open and critique them**. List 3 concrete visual flaws and fix the worst one before adding features. Use `scripts/one-browser.sh` to wrap headless browsers. The machine is shared: one headless browser at a time, keep CPU-heavy jobs short. Headless Chromium needs `--use-gl=angle --use-angle=swiftshader --enable-unsafe-swiftshader` and renders slowly, so screenshot sparingly.
> - Keep CHANGELOG.md and versioned snapshots in `versions/`.
> 
> ⟦edit: "COST RULES" section removed: a metered spend checkpoint, a per-scene spending plan and a cost-tracking script. It also capped Astra at 2 tightly scoped subagents at a time.⟧
> 
> ## Working method
> Order: port the prototype into the new build and keep the autopilot passing → OSM city for the 3 streets + Hyde crest hero frame → cab/car polish + riders → difficulty ramp + people/traffic → conductor character + bell code → notes sheet + menus + share line → fog lesson → turntables → First Shift → daily challenge → mobile → audio → QA/polish.
> After each milestone, write `progress/NN-<scene>.md` (numbering from 01) with 2–3 screenshots (progress/NN-*.jpg) and one paragraph on what changed and what's next. I post these to the client.
> Follow ./AGENTS.md. When done, write `READY.md`: how to run it, test results, known issues, camera presets, and v2 ideas.
> 
> ## Priorities if time runs short
> 1. Lessons 1–4 + exam on the OSM city, with the Hyde crest hero frame and the difficulty ramp.
> 2. Conductor character + bell code, notes sheet, menus, mobile.
> 3. Fog lesson, turntables, daily challenge.
> 4. First Shift, audio polish.

---

## Turn 2: v2 steer after the client played lessons 1–4 (Dec 22)
> # STEER v2: Grip School (from the client, after playing L1–L4). Binding.
> 
> v1 shipped. The client played lessons 1–4 and found real problems with how the game teaches, plus a big visual ask. Do PART 1 first, publish-ready, then PART 2. Keep all v1 tests passing or update them deliberately. The new decisions are in refs/DECISIONS.md (bottom section).
> 
> ## PART 1: Gameplay and teaching (do first, ~2–3 h, scenes: coach, grading, controls, fixes)
> 1. **Coach follows the route.** The top-center prompt is a state machine driven by position and state, one instruction at a time, desktop wording only:
>    "Wait for two bells" → "Hold ↑ to the green band, then release ↑" → (slipping) "Rope is pulling you up to speed…" → (locked) "Locked. Now ↑ all the way tight" → (approaching a stop, at a grade-aware distance) "Stop ahead · open ↓ all the way" → "Space to brake" → stop grade.
>    DELETE "Lift your finger · let it slip" and any other touch wording on desktop. Never say "all the way" unless it refers to the lever, and say so ("lever all the way tight"). The bottom-left gauge and the top-center prompt must never contradict each other. Fade the coach across lessons (full in L1–L2, fewer distance cues in L3–L5, none in the exam), so later lessons test skill.
> 2. **A loose grip has consequences (grip model (a): green to start, tighten once locked).** At green the rope holds only on the flat. On gentle grades: intermittent slip, the speed sags below 9.5, squeal, the cutaway flashes SLIPPING. Climbing (Bush→California): slows, stalls and rolls back; Lou shouts "She's slipping, take a bite!"; a stall penalty. Descending (Hyde): can't hold the car back, it creeps over 9.5 and the brakes do all the work. Slipping heats and wears the grip dies, and that degrades the next stop's grade in later lessons. Design L1 so a gentle grade produces a mild sag plus a "tighten ↑" prompt, and L2's 17% hill forces the lesson.
> 3. **A visible stop zone, two ways.** (a) A painted band on the street: the zone width = the lesson's tolerance, a bright center stripe, subtle tick marks every metre. Make it clearly a game overlay but tasteful (a ground decal that glows slightly). (b) On the route strip: the zone window and a live signed readout ("+1.2 m" / "3.4 m short") as you approach.
> 4. **A live letter grade at every stop.** Shown instantly with a sound and a short Lou reaction:
>    - **Distance:** A+ ≤0.5 m, A ≤1.0, A− ≤1.5, B+ ≤2.0, B ≤2.5, B− ≤3.0, C up to the lesson tolerance.
>    - **Smoothness:** a lurch on the stop (peak decel too high) drops it one notch.
>    - **Outside the zone, short:** tell them exactly what happened and what to do ("Stopped 3.8 m short · ease ↑ to creep up, then stop again"). Allow the creep; the grade is capped at B.
>    - **Overrun:** F, because cable cars can't back up. Lou: "Folks, walk back a few feet."
>    - **Never silent.** Any full stop near a scheduled stop gets feedback.
>    - **Lesson and exam grades:** the lesson grade is the average of its stops (GPA). Passing the exam requires a B average and no automatic fails. Show the grade trail on the clipboard and the result card. Best grades are saved. The Daily is scored by grade.
> 5. **Only the controls you're supposed to use.** Remove the TRACK and SLOT levers and plates from the cab, and remove the T/Shift and E keys, the track-brake rules and the emergency slot-brake fail. Remaining controls: GRIP (↑/↓, wheel) and the WHEEL brake (Space). SAND (X) appears only in the fog lesson. The gong (B) stays only as an unscored, unlabeled flavor key. Update the menus, help, coach and clipboard text to match.
> 6. **Fixes:** L3 must end with a real stop at Taylor St (no finish line). Make the Jackson & Mason stop sign clearly visible (move it out from behind the traffic light; make sure it reads from the cab at 40 m). Remove the planters/flower containers on the track at Beach (and check the whole route for props within 2 m of the rails). Remove the yellow centre lines between and next to the rails along the whole route.
> 7. **Tests:** extend tests/autopilot.mjs:
>    - a "naive player" bot that holds green and never tightens must stall on Powell in L2
>    - a stop exactly 4 m short produces a feedback message and can be recovered by creeping
>    - the grade thresholds
>    - zero touch wording on desktop
>    
>    When Part 1 passes, write PART1_READY.md (what changed, how to test) and a versions/ snapshot. Then continue straight to Part 2. Don't wait.
> 
> ## PART 2: Photorealism upgrade (desktop only; scenes: art-cab, art-people, art-street, art-far, render)
> Goal: show off what Astra can do. The cab interior and the people must reach the quality of a high-end real-time archviz/game (think the client's "1915 World's Fair" Astra world). Distant buildings can be one step lower, but far above v1.
> - **Desktop only.** Drop the mobile requirement. File size can grow to 50–150 MB (a single index.html plus an assets/ folder is OK now; GLB/KTX2/Basis/Draco/meshopt are fine). Load time with a progress bar under ~15 s on a fast connection.
> - **Renderer:** prefer the Three.js WebGPU renderer with a WebGL2 fallback. Physically based materials, HDR environment (generate the golden-hour sky/IBL), soft shadows (cascaded or VSM), GTAO/SSAO, SSR or planar reflections for wet streets, TAA/SMAA, filmic tone mapping, subtle bloom, depth-of-field only in photo/replay. Target 60 fps at 1440p on an M-series/RTX-class laptop, with a quality toggle.
> - **Cab (top priority):** model the Powell car interior and exterior in Blender (Blender 5.3 is installed locally ⟦edit: path removed⟧; run it headless with Python). Real proportions, varnished oak/ash with grain, worn brass, enamel, cast iron, the glazed saloon, ceiling lamps, bench slats, running boards, and the signage ("POWELL & HYDE STS.", no Muni logo). Bake lightmaps/AO for the interior. High-resolution PBR textures (generate them procedurally in Blender/code; image generation for reference only).
> - **People (top priority):** Lou and about 8 riders as realistic humans: proper proportions, skin shading (subsurface approximation), hair cards, clothing with folds, faces with variety (age, ethnicity), skinned rigs with idle motion, lurch reactions and boarding/alighting animations. Use MPFB/MakeHuman-style parametric bodies generated in Blender (CC0 output), or your own. No downloaded third-party assets with unclear licenses. Background pedestrians use LODs/impostors.
> - **Street:** facades get real geometric depth (window reveals, cornices, bay windows, stairs, garage doors, shop fronts with signage) and PBR materials (stucco, painted wood siding, brick, granite), varied per OSM building. Real-looking asphalt with patches, the cable slot and rails with wear, manhole covers, curbs, street trees with proper foliage, lamps, overhead trolley wires.
> - **Far:** the downtown skyline, Coit Tower, the bay with proper water shading, Alcatraz, Angel Island, Marin, the Golden Gate Bridge. Good impostors are OK.
> - **Compute:** use this machine's CPU (8 cores, shared with other runs: keep Blender jobs niced, at most 2 concurrent heavy jobs, prefer short bakes). There is **no GPU server**. If you truly need one, write work/NEED_GPU.md explaining why, keep working on other things, and the client's assistant will ask the client.
> - **Process:** do the cab and people first and screenshot them next to v1 for a before/after. Then the Hyde crest hero frame from the cab with Alcatraz framed. Then the street, then the far scenery. Progress notes as before (progress/NN-*.md + jpgs, continue numbering). Critique every screenshot honestly (3 flaws, fix the worst).
> 
> ⟦edit: "Cost" section removed: the raised spend checkpoint, per-part spend and cost-tracking script. It kept the limit of 2 subagents.⟧
> 
> ## Done
> Write READY_V2.md: how to run it, test results, before/after screenshots, known issues, perf numbers, and v3 ideas.

---

## Turn 3: parallel art runs and a launch deadline (Dec 22)
> # STEER v2 addendum (from the client's assistant): PARALLEL ART + LAUNCH DEADLINE
> 
> The client launches TOMORROW. To shorten the timeline, two parallel Astra runs now own the hero art:
> - ../grip-school-cab builds the photoreal Car 27 → out/car27.glb (+ out/HANDOFF.md: node names lever_grip, pedal_wheel, lever_sand, gong; anchors eye_gripman, seat_*, board_L_*/board_R_*, spot_conductor; origin = front face of the car on the track centerline at rail top, forward -Z). It has ONLY the Grip, Wheel and Sand controls.
> - ../grip-school-people builds Lou + ~10 realistic riders → out/people/*.glb (shared skeleton; clips idle, bell_pull, talk, lurch_fwd/back, board, alight…).
> Both write out/HANDOFF.md as soon as a first integrable version exists (target within ~5 h).
> 
> Your plan changes:
> 1. Finish PART 1 exactly as in work/steer-v2.md, fast. Write PART1_READY.md.
> 2. Then do PART 2 work that does NOT duplicate the art runs: (a) the renderer upgrade (WebGPU with WebGL2 fallback, IBL, soft shadows, GTAO, reflections on wet streets, TAA, filmic tone mapping, quality toggle, asset loading with a progress bar, assets/ folder); (b) the street and facade upgrade (art-street); (c) the far scenery (art-far); (d) the integration code for the external car and people (a loader that swaps the procedural car and passengers for the GLBs when present, maps lever_grip etc. to the existing controls, places riders at the anchors, and drives lurch/board/alight/bell_pull from game events). Poll ../grip-school-cab/out/HANDOFF.md and ../grip-school-people/out/HANDOFF.md every ~30 min; integrate as soon as they exist and re-integrate on updates. Don't build the car or people yourself; only fix integration issues.
> 3. Remove the cab's TRACK and SLOT levers and plates in your build too (Part 1 item 5), so the game logic matches the new car.
> 4. **Keep the build shippable at all times.** Snapshot to versions/ after every milestone. If a GLB breaks something, keep the procedural fallback.
> 5. ⟦edit: per-run spending cap removed⟧
> 6. Controls preference (standing): arrow keys by default, and an always-visible key legend in the UI.

---

## Side runs: the car and the people (Dec 22)
Sent the same hour as turn 3 to two separate Astra projects. Their output (`car27.glb` and the people GLBs) ships inside this game's `web/assets/`. Each also had a short AGENTS.md telling it to follow BRIEF.md and never edit the main game folder.

### Car 27
> # Grip School v2: ART-CAB run (Powell cable car, photoreal)
> Build the photoreal Powell St cable car (Car 27, Powell–Hyde) as a game-ready GLB for a first-person gripman's-eye game.
> 
> ## Deliverable: out/car27.glb (+ LODs) and out/HANDOFF.md
> - **Units:** meters, +Y up, the car's forward direction = -Z. **The origin is at the front face of the car (outer edge of the front dash/bumper), on the track centerline, at rail-top height.**
> - **Accurate Powell car:** 27'6" long, 8' wide, open grip sections front and back with outward-facing wooden benches, the enclosed center saloon with glazed windows and clerestory, running boards both sides, brass grab poles, roof with destination sign "POWELL & HYDE STS." (front and back), headlight, number 27, maroon/cream/light-blue livery with gold pinstripe and lettering, trucks with wheels sitting on the rails (wheels must touch rail-top at y=0), bell/gong.
> - **Gripman controls, ONLY these** (client decision: only controls the player uses): GRIP lever (center, tall, with ratchet quadrant and latch), WHEEL brake foot pedal, SAND lever, and the gong pedal/bell. NO track-brake lever and NO red emergency slot-brake lever. Small brass plates: GRIP, WHEEL, SAND.
> - **Named nodes (the main run animates these):** `lever_grip` (pivot at the base; rotate about local X; rest = open, +0.95 rad = fully tight; document the axis and sign), `pedal_wheel` (pivot), `lever_sand` (pivot), `gong`, `headlight`. Empties: `eye_gripman` (gripman eye, about 1.7 m above the platform, just behind the lever), `spot_gripman_feet`, `spot_conductor` (rear platform), `seat_01`…`seat_16` (seated rider anchors facing outward), `board_L_01`…, `board_R_01`… (running-board standing anchors), `cam_hero_rear`.
> - **Materials (PBR, the hero of the game):** varnished oak and ash with real grain and wear on the bench edges and floor slats (worn paths), brass that is polished where hands touch and darker elsewhere, enamel paint with subtle chips and orange peel, cast-iron grip quadrant, glass, leather straps, rubber. Bake AO plus a lightmap for the interior into UV2. Textures ≤ 2K (4K only for the floor/benches if it clearly helps), KTX2.
> - **Budget:** LOD0 ≤ 450k tris for the near cab (eye view) and ≤ 150k for the exterior at distance (LOD1), total GLB ≤ 40 MB.
> - **Hero tests (screenshot each):** (1) the gripman's-eye view looking forward over the dash with the lever in frame; (2) a 3/4 exterior at golden hour; (3) a close-up of the lever and brass plates; (4) the rear platform. Compare against ../grip-school/progress/06-*.jpg and 28-*.jpg (v1) and show before/after.
> - **HANDOFF.md:** node list, axes/signs, scale check, how to load it, known issues.
> ⟦edit: cost scene id removed⟧
> 
> ## Shared rules
> - You are one of three parallel Astra runs on Grip School v2 (a 3D browser cable-car game, Three.js, desktop only). The main run (../grip-school ⟦edit: port removed⟧) owns the game code and will INTEGRATE your assets. Don't edit ../grip-school. Read-only references: ../grip-school/refs/DECISIONS.md, ../grip-school/progress/*.jpg (current look), ../grip-school/src/car.js and passengers.js (current procedural versions, to match scale and layout).
> - Quality bar: photoreal real-time, like high-end archviz/game cinematics. The client compares it to their "1915 World's Fair" Astra world. Close-up quality matters most.
> - Tools: Blender 5.3 ⟦edit: path removed⟧ (run headless with Python: blender -b -P script.py). glTF 2.0 export (GLB), KTX2/Basis textures (toktx or gltf-transform if available; install with npm into this folder if needed), meshopt or Draco.
> - Machine is shared (8 CPU cores, no GPU, other runs active): run Blender with `nice -n 10`, at most ONE heavy Blender job (bake or render) at a time, and keep bakes short (≤ 10 min each; Cycles CPU at low sample counts with denoising, or EEVEE for previews).
> - Licenses: create everything yourself. No downloads of third-party models or textures with unclear licenses. CC0 is OK if you record the source in CREDITS.md.
> - No Muni or SFMTA logos.
> - Make a three.js preview page out/preview.html that loads your GLBs with golden-hour IBL + ACES, and turntable cameras. Screenshot it after each milestone through headless Chromium (--use-gl=angle --use-angle=swiftshader --enable-unsafe-swiftshader; slow, so take few). Critique every screenshot honestly (3 flaws, fix the worst).
> - After each milestone, write progress/NN-<scene>.md (from 01) + 1–2 jpgs, one paragraph each.
> - ⟦edit: cost-tracking line removed; it also allowed at most 1 subagent⟧
> - Deadline: the client launches TOMORROW. Deliver a usable v1 of your assets within ~5 hours (write out/HANDOFF.md as soon as a first integrable version exists, and keep improving it after that). Then polish, updating HANDOFF.md each time. Stop when done; write READY.md.

### The people
> # Grip School v2: ART-PEOPLE run (realistic humans)
> Build realistic, game-ready humans for a first-person cable-car game: Lou the conductor plus about 10 riders, seen at 1–4 m from the camera. They must look like real people, not mannequins.
> 
> ## Deliverables: out/people/*.glb + out/HANDOFF.md
> - **Lou Moreno** (conductor, 50s, Italian-American SF native, mustache, Muni-style dark uniform with cap but NO Muni logo, ticket punch, warm and dry). Animations: idle_stand, bell_pull (pulls the overhead bell cord), talk (head and jaw motion plus gestures), lean_out_look, punch_ticket, push_turntable.
> - **~10 riders** with variety in age (teens to 70s), ethnicity, body type and clothing (tourists in fleece and caps, commuters, a kid, an elderly couple, a cyclist type, a business person). Some seated (on outward-facing benches) and some standing on the running board holding a pole. Animations: sit_idle, stand_hold_pole_idle, lurch_fwd, lurch_back (for rough starts/stops; additive or full-body), board (step up), alight (step down), look_around, photo (phone up), laugh.
> - **Method:** parametric bodies generated in Blender (MPFB2/MakeHuman-style is CC0 output; install the MPFB extension if possible, otherwise build your own parametric body). Use a shared skeleton across all characters (document the bone names). Skin with subsurface approximation (diffuse plus SSS-tinted normal and roughness), detailed faces (eyes with cornea/iris, eyelashes, brows), hair cards with alpha, clothing with folds (cloth sim or sculpt, then bake to normal maps).
> - **Budget:** each character LOD0 ≤ 60k tris (Lou ≤ 80k), LOD1 ≤ 15k, plus impostor/LOD2 for crowds. Textures ≤ 2K (KTX2). Total ≤ 60 MB.
> - **Scale:** meters, +Y up, facing -Z, origin between the feet (standing) or at the seat contact point (seated variants). Use the anchor names from the cab run (seat_*, board_L_*/board_R_*, spot_conductor; see ../grip-school-cab/out/HANDOFF.md when it exists).
> - **Hero tests (screenshot each):** Lou at the rear platform at 2 m; three seated riders in the golden-hour preview; a running-board rider mid-lurch. Compare against ../grip-school/progress/28-conductor.jpg (v1) and show before/after.
> - **HANDOFF.md:** files, skeleton, animation clip names and lengths, how to retarget/blend lurch, and known issues.
> ⟦edit: cost scene id removed⟧
> 
> ## Shared rules
> - You are one of three parallel Astra runs on Grip School v2 (a 3D browser cable-car game, Three.js, desktop only). The main run (../grip-school ⟦edit: port removed⟧) owns the game code and will INTEGRATE your assets. Don't edit ../grip-school. Read-only references: ../grip-school/refs/DECISIONS.md, ../grip-school/progress/*.jpg (current look), ../grip-school/src/car.js and passengers.js (current procedural versions, to match scale and layout).
> - Quality bar: photoreal real-time, like high-end archviz/game cinematics. The client compares it to their "1915 World's Fair" Astra world. Close-up quality matters most.
> - Tools: Blender 5.3 ⟦edit: path removed⟧ (run headless with Python: blender -b -P script.py). glTF 2.0 export (GLB), KTX2/Basis textures (toktx or gltf-transform if available; install with npm into this folder if needed), meshopt or Draco.
> - Machine is shared (8 CPU cores, no GPU, other runs active): run Blender with `nice -n 10`, at most ONE heavy Blender job (bake or render) at a time, and keep bakes short (≤ 10 min each; Cycles CPU at low sample counts with denoising, or EEVEE for previews).
> - Licenses: create everything yourself. No downloads of third-party models or textures with unclear licenses. CC0 is OK if you record the source in CREDITS.md.
> - No Muni or SFMTA logos.
> - Make a three.js preview page out/preview.html that loads your GLBs with golden-hour IBL + ACES, and turntable cameras. Screenshot it after each milestone through headless Chromium (--use-gl=angle --use-angle=swiftshader --enable-unsafe-swiftshader; slow, so take few). Critique every screenshot honestly (3 flaws, fix the worst).
> - After each milestone, write progress/NN-<scene>.md (from 01) + 1–2 jpgs, one paragraph each.
> - ⟦edit: cost-tracking line removed; it also allowed at most 1 subagent⟧
> - Deadline: the client launches TOMORROW. Deliver a usable v1 of your assets within ~5 hours (write out/HANDOFF.md as soon as a first integrable version exists, and keep improving it after that). Then polish, updating HANDOFF.md each time. Stop when done; write READY.md.

---

## Turn 4: notes appended to the steer file mid-run (Dec 22)
Astra re-read `work/steer-v2.md` during the run, so Jared's AI assistant appended short fixes to it from its screenshot reviews instead of interrupting. These three notes are from Jared's AI assistant, not the client.

> ## Jared's AI assistant steer (2026-12-22 04:15Z): small HUD fixes
> - The grip meter is still labeled "SCROLL" under GRIP. Desktop controls are ↑/W and ↓/S. Change the label to match (e.g. "↑W / ↓S") or remove it.
> - The "-17% GRADE" slope readout competes with the per-stop letter GRADES. Rename it SLOPE (e.g. "-17% SLOPE").
> - At the crest (39-crest.jpg) the coach says "Hold Space down the hill" while WHEEL BRAKE shows 0% RELEASED. Only prompt for an action the player isn't already doing, or show the brake engaging.
> - In the forward cab view, riders' heads hide most of the track. Keep the gripman's sightline to the rails and the stop zone clear.
> 
> 
> ## Jared's AI assistant steer 2026-12-22 04:45Z
> - 43-hands-start.jpg (overhead grip view) shows Lou as the OLD blocky low-poly toon model (flat orange face, mitten hands, flat shading), while 43-bell-pull shows the new realistic Lou. Close/overhead grip cameras must use the full-detail Lou and his hands; find and fix whatever LOD/fallback swap causes this. This is the camera players see most.
> - Still owed: confirm the SCROLL label under Grip and the '% GRADE' label are gone (use the SLOPE wording) with a HUD screenshot.
> 
> ## Jared's AI assistant steer 05:03Z
> - Hyde crest HUD contradiction (progress/45-crest.jpg): ROPE LOCKED + GRIP 100% + WHEEL BRAKE 100% APPLIED at 9.5 mph while the tip says "The rope holds you at 9.5 mph." Grip-on-rope and wheel brake fully applied shouldn't both show while moving. Make the coach sequence consistent (e.g. release grip before the brake is set, or show the brake as staged/holding without claiming 100% while the car is on the rope), and confirm with a HUD screenshot.
> - The SCROLL/GRADE labels are confirmed fixed. Thanks.

---

## Turn 5: the trailer brief (Dec 22, shared by the series)
Grip School had no trailer yet, so this turn produced it from the v2 build. That's a 52.8-second cut with the game's own sound and an original piano rag.

> Your gameplay run has ended. The client wants a video trailer for every game in the How the Bay Works series (howthebayworks.com). The trailer comes *after* gameplay, never instead of it.
> 
> ## Step 0: is gameplay actually done?
> Check your brief, latest steer and STATUS/READY files. If your run was cut off before your gameplay deadline with gameplay work still unfinished, finish that first: ship and snapshot the gameplay build, then come back here. Don't touch gameplay code for the trailer except to fix a real blocker bug (and re-run your QA if you do).
> 
> ## Step 1: does a current trailer already exist?
> If this project already has a trailer recorded from the **final** gameplay build (same visuals and mechanics as what ships), verify it plays, write or refresh TRAILER_READY.md and stop. If the existing trailer comes from an older build whose visuals or mechanics have changed meaningfully, re-record it on the final build, reusing your existing edit, cameras and pipeline where you can.
> 
> ## Deliverables (in `trailer/` at the project root)
> - `<slug>-trailer-1080p.mp4`: 30–60 s, 1920×1080, 30 or 60 fps, H.264 High + AAC stereo 48 kHz, about −16 LUFS integrated, `+faststart`.
> - `<slug>-trailer-clean.mp4`: the same cut without end card or title overlays. It goes into the series promo reel.
> - `poster.jpg`: one strong 1920×1080 frame.
> - `TRAILER_READY.md` at the project root: links to the files, runtime, shot list, how it was recorded and the cost.
> - A 4K master is optional. Make one only if it's cheap.
> 
> ## Creative rules
> - Use real in-engine footage from the shipped build only: no faked gameplay, no video-gen upscaling. Scripted or replayed inputs and cinematic cameras are fine.
> - Within the first 3 seconds, show the core verb (what the player physically does) and why it's hard.
> - Keep text minimal and classy. Use one or two short captions at most, in the game's own lettering. End card: the game title plus **howthebayworks.com**.
> - Sound: use the game's own sound design. If you add music, it must be classic, warm and grounded in SF history (brass, trad jazz, ragtime, period orchestral). The client dislikes modern, generic or "cheap promo" music, so no EDM or stock corporate tracks.
> - Show the real Bay Area landmarks your game already contains.
> 
> ## Compute
> ⟦edit: private GPU render box, SSH and locking instructions removed. In short, record captures on a machine with a real GPU and check proof frames before any full render.⟧
> 
> ## Done
> Finish with TRAILER_READY.md written and a short summary as your final message.

---

## Turn 6: v2.1, client play-test feedback (Dec 22)
> # STEER v2.1: client play-test feedback on the published v2 (binding)
> 
> The client played v2 (lessons 1–4 and part of the exam). Fix these, keep every existing test passing (update tests deliberately where the behaviour changes), snapshot to versions/, then write READY_V21.md. Gameplay and teaching only: NO new art work in this pass.
> 
> 1. **Arrow keys only.** Remove W/S as grip keys everywhere: input handling, the key legend strip, the coach text, menus, the pause card, the help page and the clipboard text. The legend shows "↑ Close grip · ↓ Open grip · Space Wheel brake" (+ "X Sand" in fog). The client read "W/↑" as "press W and ↑ together". Keep the mouse wheel / trackpad for the grip.
> 2. **Jackson stop (Lesson 3 / exam, Powell→Jackson, approaching the Mason dip):** the coach didn't explain the manoeuvre. Add a heads-up well before it, in plain words: "Let go of the rope early here, then coast and brake gently into the stop." Then the timed cues: "Let go now · ↓ open fully" → "Coasting · light brake with Space" → the stop. It has to be clear WHY: the rope ends / you must drop it before the let-go.
> 3. **Taylor stop (end of Lesson 3):** the client overshot. Add an early heads-up ("Taylor is the last stop and comes up fast after the dip. Ease off and start braking early.") and make sure the brake cue fires early enough on that approach for a naive player to stop inside the zone. Test it with the naive-player bot at slow reaction times.
> 4. **"Space held · brake staged" is confusing.** Replace the jargon everywhere (HUD, coach, help). Use plain wording such as "Brake ready: keep holding Space. The rope holds your speed now; the brake takes over when you let go." Choose wording a first-timer understands without a manual. No "staged".
> 5. **Downhill braking isn't intuitive.** Add a one-time explanatory tip before the first descent (the Hyde crest in L4, and wherever a descent first appears): "Going downhill, hold Space the whole way down. The rope keeps you at 9.5 mph, and your brake is ready for the moment you let go." Lou can say a version of it. Show it again in later lessons only if the player gets it wrong.
> 6. **The turntable push isn't really interactive.** Right now the car goes around whether or not you press Space. Make it real: the car only turns while the player pushes. Use rhythmic pushes (tap Space in time with the crew; a push meter that fills on good timing) or hold-to-push with momentum and friction, so if you stop pushing it slows and stops. Add a small goal: stop it aligned with the track, with an alignment indicator and a satisfying clunk when the locking pin drops, plus a quick grade. Keep it 15–30 s. Keep it skippable on repeats.
> 7. **Final exam checkpoints.** If you fail or quit mid-exam (or First Shift), offer **"Resume from <last completed stop>"** as well as "Start over". Restore the position at the last passed stop, standing at the stop with the grip open, and keep the grades earned so far. Resuming is allowed (mark it "resumed" on the clipboard). Store the checkpoint in localStorage so it survives a reload. The exam still requires the GPA threshold over all stops.
> 8. **Secret cheat for the client to try every level.** ⟦ASK⟧ On the home or class screen, typing the word **GRIPMAN** (no input field; listen for the key sequence) unlocks every class including the Final Exam, First Shift and Rulebook, with a small toast: "All classes unlocked". Also support the URL parameter **?unlock=all**. Don't show it in any UI. Make it persistent (localStorage), and let typing it again lock everything back up.
> 
> Process: after fixes, run tests/autopilot.mjs plus: naive-player Taylor stop, turntable with no input (must NOT turn), turntable with correct pushes (must complete), exam resume after a failure at stop 6, cheat code via the key sequence and the URL. Screenshot the Jackson heads-up, the Taylor heads-up, the new brake wording on the Hyde descent, the turntable push meter, the resume dialog, and the legend. Write progress notes as before, then write READY_V21.md. Controls preference (standing): arrow keys, always-visible key legend.

---

## Turn 7: v2.1 addendum, gentler overrun grades (Dec 22)
> # STEER v2.1 addendum (mid-course, from the client). ⟦edit: process note removed⟧
> Continue the v2.1 steer in work/steer-v21.md exactly where you left off (check what you'd finished on disk first), and add item 9:
> 
> 9. **Overrun grading is too harsh.** Right now any overrun past the zone is an F. Make it gradual:
>    - Stops inside the zone keep the current distance grades.
>    - Overrun just past the far edge of the zone (≤ 2 m beyond): **C**.
>    - Moderate overrun (2–5 m beyond): **D**.
>    - **F only for missing the stop completely**: more than ~5 m past, or rolling through without stopping.
>    - Lou's line scales with it: a small overrun gets "A little long. Folks, step back a few feet"; an F gets "We missed Ellis entirely."
>    - Update the clipboard, the GPA maths, the coach feedback, the grade tests and the help text to match.
> Everything else in steer-v21 still applies. Write READY_V21.md when all 9 items are done.

---

## Turn 8: v2.2, surprise stops (Dec 22)
> # STEER v2.2: surprise stops (traffic signals + obstacles), from the client. Binding.
> 
> v2.1 is shipped. Keep all v2.1 behaviour and tests. This pass adds **unplanned stops**, a different skill from scheduled stops: drop the rope early, coast, brake, and hold wherever you are, then restart cleanly. Gameplay only, plus the minimum art needed for the new props.
> 
> ## Where it appears (difficulty ramp: client requirement)
> - **Lessons 1–3: none.** They stay forgiving and predictable.
> - **Introduce in the advanced levels:** a short new lesson (or fold it into L4/L5, your call; keep it short) titled something like "Red Ahead", which teaches signals first and then one obstacle.
> - **Final Exam:** a light, seeded-random sprinkle: 1–2 events per run.
> - **First Shift:** more of them, 3–5 per run, randomised. This is where the city feels alive.
> - **Daily:** optional, deterministic per date if included.
> - **Rulebook mode:** same as the exam.
> 
> ## 1. Traffic signals (light touch)
> - Only at **3–4 real signalized intersections on LEVEL crossings** along Powell–Hyde. Verify from the OSM data already baked in (highway=traffic_signals nodes) or the DataSF signal inventory. Candidates to check: Powell at Geary / Post / Sutter, Hyde at Broadway. **Never put a signal stop on a steep upgrade or a crown** (the "don't stop on an upgrade" rule).
> - The signals show a proper red/yellow/green cycle and you can read them from the cab. In lessons where signals are off, they stay green (as now).
> - **Fairness:** yellow must come early enough that a careful driver following the coach can ALWAYS stop before the stop line (compute it from the current speed and the grade). Lou calls "Red ahead!" the first time in each lesson. After that, only on lower difficulty.
> - **Stop at the stop line**, with a small painted line and a reasonable window. Hold while it's red. When it turns green, Lou rings two bells and you restart (grip gently, as usual).
> - **Running a red** is a graded penalty: an instructor note, a C/D-level hit on the next stop grade or a separate red "Signal" grade on the clipboard, and an angry Lou line. **Not an automatic fail**, except in Rulebook mode, where it's a fail.
> - Stopping well short or creeping is fine. Grade it lightly ("Signal: A" if you stop within a few metres of the line).
> 
> ## 2. Obstacles (SF flavour)
> - **Double-parked delivery truck** fouling the track (hazards flashing, a driver unloading with a hand truck). It's visible from far enough away to stop in time, even on hills. It clears after a short wait (the driver waves and moves it) while you hold with the brake. Lou can gong it (B) to hurry the driver along, a nice use for the gong.
> - **Tourist on the tracks** taking a photo (phone up), who steps off when you ring the gong or after a short wait. Use the people cast's low-LOD walkers.
> - Optionally (cheap): a car turning across the tracks, which stops in time.
> - Place obstacles so that a coach-following player can always stop: never inside the pull curve, at the California crossing, in the Mason dip, or on the 21% Hyde descent below Lombard unless they're visible from at least 80 m.
> - **Grading:** stopping safely behind an obstacle = no penalty plus a small "Good eyes" note. Hitting it or stopping inside its clearance = D/F hit for that stop and a strong Lou reaction. No gore and no crash physics: the car stops with a jolt and riders lurch.
> 
> ## 3. Coach and UI
> - The coach adds cues in plain words for these: "Red light ahead: open ↓, then brake with Space, and stop at the white line" / "Truck on the tracks: stop behind it". These are full in the intro lesson, fade in the exam, and are absent in First Shift (Lou's voice only).
> - The route strip shows signal and obstacle icons once they're visible. The key legend is unchanged (arrows, Space, X in fog, B gong).
> - All randomness is seeded and recorded so Replay reproduces it.
> 
> ## 4. Tests
> Extend tests/autopilot.mjs:
> - A coach-following bot can stop for every signal and obstacle at slow (640 ms) reaction times with no penalty.
> - A signal-running bot gets the penalty but not a fail (except in Rulebook mode).
> - No signal or obstacle event is ever placed on an upgrade above 8%, on a crown, in the pull curve, in the dip, or at the crossing.
> - Lessons 1–3 have zero events.
> - The exam has 1–2 and First Shift has 3–5 across 50 seeds.
> - Replay determinism holds.
> 
> ## Process
> Same as before: progress notes plus screenshots (a red signal from the cab, the truck from 80 m, a tourist with a phone, the clipboard showing a Signal grade, the new lesson card), snapshot to versions/, then **READY_V22.md**. Controls preference (standing): arrow keys only, and always-visible key legend.

---

## Turn 9: make it work on phones (Dec 23)
This brief was shared by all six games in the series.

> You are resuming your own game project. Gameplay and trailer work are done or paused. This is the next job: **make this game genuinely fun on a phone.**
> 
> ## Who it's for
> Very casual players who tap a link on X or howthebayworks.com from their phone and try the game for ~2 minutes. No keyboard, one or two thumbs, often one-handed, often in portrait. Jared tested on a Pixel: graphics render fine, but the controls are unusable because everything is keyboard-driven.
> 
> ## The core principle (most important)
> **Adapt the gameplay to the phone; don't paste a virtual keyboard on top of desktop gameplay.** For every scene/level, ask: "what does this moment become when the input is a thumb?" It is fine — encouraged — to make a touch mode with simpler or different mechanics, fewer simultaneous controls, auto-assists (auto-steer, auto-align, snap, slow-mo, generous tolerances), a shorter first session, or a subset of levels/modes. A mobile player who has fun in 2 minutes beats a faithful port nobody can control. If a mode can't be made fun on touch, hide it on mobile and say so in a friendly way ("Advanced mode is desktop-only").
> 
> ## Orientation
> **Support portrait whenever the gameplay makes it feasible** (Jared's call: portrait is what drive-by users hold). Reframe the camera / FOV / HUD for a tall screen rather than letterboxing. Use landscape only where portrait truly can't work, and then show a clean "rotate your phone" prompt. If you support both, both must be polished. Decide this per scene and record why.
> 
> ## Series-wide conventions (keep the six games consistent)
> - Touch mode activates on `matchMedia('(pointer: coarse)')` / first touch event, NOT user-agent sniffing. `?touch=1` forces it on desktop, `?touch=0` forces it off.
> - **Desktop must be unchanged.** Keyboard/mouse play, existing tests and desktop look are not regressed.
> - Thumb-zone layout: primary controls bottom-left / bottom-right, ≥ 48 CSS px targets, clear of the home-indicator; respect `env(safe-area-inset-*)`.
> - Control vocabulary to reuse: virtual stick, vertical/horizontal slider or lever, hold-to-act button, tap, swipe/flick, drag-to-move, pinch to zoom, two-finger drag to orbit. Prefer direct manipulation (touch the thing) over abstract buttons.
> - On touch, **never show keyboard prompts** ("press Space", "WASD") — every tutorial/coach line must have a touch wording. Grep for key names in UI strings.
> - Kill browser gestures inside the canvas: `touch-action: none`, no pull-to-refresh, no double-tap zoom, no text selection / long-press callout; lock page scroll while playing.
> - Audio unlocks on first tap. Optional light haptics via `navigator.vibrate` (Android) for clunks/collisions.
> - Offer a fullscreen button where supported (Android); iOS Safari has no fullscreen for canvas, so design for the visible viewport (`100dvh`, handle the URL bar resizing).
> - Performance on phones: cap devicePixelRatio (≤ 2, lower if needed), a mobile quality tier (shadows/particles/draw distance), keep GPU memory modest — **iPhone Safari silently reloads the tab when WebGL memory is too high**. Handle `webglcontextlost` gracefully. First interaction within ~10 s on a phone connection; show a loading progress bar.
> - Pause on `visibilitychange`; resize/orientation changes must not break the camera or HUD.
> 
> ## Testing loop (tight, local, free)
> Use Playwright device emulation (browsers already installed; use your project's existing browser wrapper, e.g. scripts/one-browser.sh, and `nice` — the host is shared). Minimum matrix:
> - **Pixel 7** (Chromium) portrait + landscape
> - **iPhone 15** (WebKit engine — this is our iOS Safari proxy; treat WebKit failures as real bugs) portrait + landscape
> - one small phone (iPhone SE / 375×667) portrait
> Use real touch input (`hasTouch`, `page.touchscreen`, CDP touch for multi-touch/drags), not mouse clicks. Write a scripted **touch-only playthrough** of the first-session experience (title → tutorial → first level/shift → completion screen) and run it on every device. Check: no console errors, all controls reachable and ≥ 48 px, nothing under notches/home bar, no keyboard prompts visible, frame time reasonable with the mobile tier.
> Emulation can't measure real phone GPU speed or feel — note anything you suspect needs a real-device check in MOBILE_READY.md. We'll do real-device spot checks after you deliver.
> ⟦edit: pointer to our private GPU machines removed⟧
> 
> ## Steps
> 1. **MOBILE_PLAN.md first (short):** per scene/level — orientation, the touch control scheme, and what gameplay changes for mobile (and what is hidden on mobile). Then build it.
> 2. Implement the touch mode + mobile quality tier.
> 3. Run the device matrix; iterate until the touch-only playthrough is clean on all devices and desktop tests still pass.
> 4. Package the release build the same way as your last release (same folder/zip conventions), as the next version.
> 
> ## Deliverables
> - `MOBILE_READY.md` in the project root: orientation decisions, control scheme per scene, gameplay changes, devices tested + results, known issues / needs-real-device notes, path of the release build.
> - `work/mobile/sheet-<device>-<orientation>.jpg` contact sheets from the touch playthroughs.
> - `work/mobile/touch-demo.mp4` — ~20–30 s capture of touch play in portrait (or landscape if that's the decision) with visible touch indicators.
> - Do not publish anything yourself, and do not re-render the trailer. We review and publish.

> Starting ideas for this game (you know it better, so override freely):
> - **Cable Car (Grip School):** thumb-driven vertical grip lever + brake lever, tap to ring the bell; portrait feels natural (looking up the hill).
> 
> ⟦edit: starting ideas for the other five games in the series removed⟧

---

## Turn 10: v2.3, client play-test feedback on v2.2 (Dec 23)
Sent after the phone pass (turn 9) was finished. The screenshot it mentions (`refs/feedback/v22-red-outline-cars.png`) was a play-test capture of the game and is not included here. This build is the one live at cablecardriver.com and in this repository.

> # STEER v2.3: client play-test feedback on v2.2 (binding, all items approved)
>
> 1. **Distant parked cars look outlined in red or yellow** (refs/feedback/v22-red-outline-cars.png, Hyde descent toward North Point; the arrows point at parked cars ~150–250 m ahead). They read as glowing red/amber silhouettes, not cars. Likely causes to check:
>    - Tail-light, brake-light or amber marker lenses that are emissive and/or not scaled with distance LOD, then smeared by bloom/TAA.
>    - The low LOD or impostor keeping the lamp material while dropping the body.
>    - A shadow/contact or rim term.
>    Reproduce from the cab at the same spot in both WebGPU and WebGL2, find the cause, and fix it so distant cars read as their body colour. Add a test that samples the pixel hue of distant parked cars against their body colour.
>
> 2. **More surprise stops, more often (client likes them; APPROVED: all four types plus the bonus).** Frequency: the exam goes from 1–2 to roughly 4–6 events, spaced so no stretch runs more than ~60–90 s without something happening. First Shift goes to ~6–8. Lessons 1–5 stay clean. Proposed new types: (a) Waymo stalled on the tracks, possibly with a cone on the hood; (b) a California St car crossing at Powell & California, so you yield; (c) a scooter or jaywalker darting out (a short-notice stop); (d) a SantaCon crowd crossing (seasonal); (e) optionally, a rider flagging you down mid-block. Same fairness rules as v2.2.
>
> 3. **Symmetric stop grading.** Grade the FIRST full stop on |distance from the stripe| with the same thresholds whether you're short or long (A+ ≤0.5, A ≤1, A− ≤1.5, B+ ≤2, B ≤2.5, B− ≤3, then C, D, and F = missed the stop entirely). A short stop may still creep up to let riders off; the creep keeps the first-stop grade and adds a small "corrected" note. It doesn't re-grade. **Harsher exception:** if any part of the car ends up in the crosswalk or the intersection (blocking cross traffic or pedestrians), cap that stop at D, add a "Blocking the crosswalk" note, and have Lou react. Make the crosswalk/intersection extent visible on the route-strip ruler.
> 4. **Rollback on hills when the brake is released at a stop.** Physically, with the grip open on a grade, releasing the wheel brake should let the car roll downhill. Check whether the game currently holds the car still when stopped (a stiction/hold hack). If it does, remove it so gravity acts, and keep the existing rollback penalty and Lou's line. The correct restart on a hill is to take the grip first, then release the brake, so teach that in the coach ("On a hill, take the rope before you let off the brake"). Keep Lesson 1 (flat) unaffected. Test: stopped on +10% with the grip open, releasing Space → the car rolls back and gets the penalty; grip then brake → clean start.
> 5. **Sand you can see and understand (Fog on Hyde).**
>    - **Visible sand:** a puff/stream of sand from the sand pipes at the front wheels when you press X (visible from the cab: look ahead or a brief down-glance), plus a lighter, grainy streak on the wet rail ahead that the wheels then run over. The rail sheen should visibly break where the sand lies. A gritty crunch sound when the wheels hit it.
>    - **Make X obvious:** in the fog lesson, highlight the X Sand key in the legend (a glow or pulse when it's useful, plus a sand counter "Sand ×8" next to it). The first time, Lou or the coach says how it works.
>    - **Clarify the input:** pick ONE model and say it plainly. Recommended: **one tap = one dose** (about 40 m of sanded rail), with an on-screen "Sanded ✓ 40 m" bar that counts down as you roll over it. Coach wording: "Tap X once about 25 m before the stop."
>
> ## Details for item 2 (interruptions)
> - **Stalled Waymo** (generic white robotaxi with a roof sensor pod; no Waymo logo or wordmark): hazards on, sometimes a traffic cone on the hood (Lou: "Somebody coned it again."). The gong doesn't help; it clears after a wait.
> - **California St car crossing** at Powell & California: the other line's car crosses in front; you yield and hold. Tie it into the existing LET GO there and keep it fair.
> - **Scooter rider / jaywalker** stepping out at shorter notice: flat stretches only, still always stoppable by a coach-following player at 640 ms reaction time.
> - **SantaCon crowd** crossing an intersection (seasonal, present day), using low-LOD walkers in Santa suits.
> - **Bonus: a rider flags you down mid-block.** Lou rings one bell for an unplanned stop (reuse First Shift's request code). Graded like a stop, but the zone is wherever is safe.
> - The existing truck, tourist and signals stay. All events are seeded and reproducible in Replay. **No events in Lessons 1–5.** Lesson 6 "Red Ahead" can preview one or two of the new types.
>
> ## Process
> Keep every existing test passing (update tests deliberately where the behaviour intentionally changes, e.g. grading symmetry). Add tests for each item. Screenshot each new interruption from the cab, the sand puff and streak, the highlighted X key, a crosswalk-blocking D, a rollback on a grade, and the distant parked cars at the v2.2 bug spot (before/after). Snapshot to versions/, then write **READY_V23.md**. Controls preference (standing): arrow keys only, always-visible key legend.

---

Not shown: a few pure operations turns ("resume, the host restarted", plus a launch-deadline reminder and access details for render machines), which carried no design content.
