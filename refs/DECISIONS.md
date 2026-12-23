# Grip School: Jared's decisions

These are the binding design decisions the Astra brief points to (`refs/DECISIONS.md`). Jared's AI assistant built a small prototype and asked fifteen design questions; these are his answers. ⟦edit: date and chat thread reference, the prototype's hosting link and the build-cost estimates removed⟧

1. Frame: School → First Shift (passing unlocks a real shift)
2. Rulebook: curated ~8 rules (+ optional Rulebook mode)
3. Lever: HOLD KEYS (prototype) – Jared overrode the assistant's mouse-drag pick
4. Camera: cab + under-the-street inset; external only in replay
5. Route: Powell–Hyde only
6. Exam: true scale, ~11 passenger stops
7. Traffic: light life, RAMPED – lesson 1 easy/minimal obstacles, more people & life as lessons progress (not only in First Shift)
8. Conductor: character (bell code + voiced TTS lines)
9. Failure: between scored and forgiving – lesson 1 forgiving, progressively stricter through lessons → exam
10. Golden hour + fog/wet-rails lesson
11. Real OSM footprints + heights, procedural facades; Hyde&Lombard→Alcatraz sightline
12. Extras: turntable both ends + daily challenge share line
13. Generic "Powell & Hyde Sts." car, no Muni logo
14. Desktop + mobile landscape
15. Build: B. Full v1

## Controls preference (client, standing, all games)
- Arrow keys are the default controls (↑/↓ grip, Space brake). WASD only as an optional alternate.
- Always show every keyboard shortcut in the game UI: an always-visible key legend. Never make the player remember keys.

## v2 feedback + decisions (Jared, Dec 22)
Feedback: "Lift your finger" confusing (drop); "Pull ↑ all the way" read as route not lever; coach prompt doesn't track position (should go pull → approaching stop: open ↓ → near stop: Space); unclear if grip should exceed green; stop zone invisible; no feedback when stopping outside zone; stop accuracy should be graded live (core reward loop); upscale graphics toward 1915-level photorealism (cab + passengers top priority, distant city a bit lower); Jackson & Mason stop sign hidden behind a traffic light; L3 Taylor should be a real stop; planters across the track at Beach; Slot/Track plates confusing.
Decisions: grip model (a) two-step (green to start, tighten after lock), WITH gameplay consequences if left loose; stop zone = painted street zone AND route-strip zone/readout; live letter grade per stop (A+/A/A-...); photorealism GO, desktop-only OK; cab shows ONLY controls you're supposed to use.
