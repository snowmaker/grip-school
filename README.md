# Grip School

Learn to drive a San Francisco cable car: take the rope, drop it on time, and land on the stripe down the Powell–Hyde line.

**Play it: https://cablecardriver.com**

![Grip School: Car 27 on the Hyde Street crest](media/poster.jpg)

## What it is

Grip School is a real-time 3D browser game about the hardest job on the cable cars: the gripman. You're at the controls of Car 27 on the Powell–Hyde line, rebuilt from OpenStreetMap and city survey data, from the Market Street turntable over Nob Hill and down the 21% Hyde Street drop toward the bay and Alcatraz. Close the grip on the moving cable to climb, open it before crossings and stops, and use the wheel brake (and sand on wet rails) to stop on the mark. Your conductor, Lou, rings the bells and talks you through it. A short run of lessons leads to the Final Exam, where every stop gets a live letter grade, and then First Shift, with signals, double-parked trucks, a stalled robotaxi and the occasional SantaCon crowd. There's also a daily challenge, a Rulebook mode and the turntable at both ends.

![From the gripman's position on Powell Street](media/screenshot.jpg)

## Controls

**Desktop (keyboard).** The key legend is always on screen.

| Key | Action |
|---|---|
| ↑ | Close the grip (take the rope) |
| ↓ | Open the grip (let go) |
| Space | Wheel brake |
| X | Sand the rails (Fog on Hyde lesson) |
| B | Gong |
| V | Look ahead |
| R | Restart |
| Esc | Pause |

On a hill, take the rope before you let off the brake, or you'll roll back.

**Phones (touch, portrait or landscape).** Slide the brass handle up into the green band to grip and down to coast, tap the red pedal to brake, and tap the gong and Sand buttons. Phones get a set of short rides, starting with a one-minute ride down Hyde Street. The full course, Final Exam, First Shift and Rulebook stay on desktop. Add `?touch=1` or `?touch=0` to force either mode.

## Run it locally

The playable build is in `web/` and needs no build step:

```sh
npx serve web
# or
python3 -m http.server -d web 8000
```

Then open the printed URL (for example http://localhost:8000). A desktop browser with WebGPU or WebGL 2 is required; the full desktop download is about 140 MB, and phones load only the 4.6 MB entry page.

To rebuild `web/index.html` from source (Node 20+):

```sh
npm ci
node build.mjs
```

The build bundles `src/` and the baked map data in `data/` with esbuild and reproduces the shipped `web/index.html` byte for byte. The 3D models and textures in `web/assets/` are prebuilt. `scripts/` holds the map, terrain and texture generators (see [data/README.md](data/README.md)), and `tests/` holds the simulation and browser tests used during development. Some tests expect Playwright browsers or local capture folders that aren't part of this repo.

Cheat: type **GRIPMAN** on the title screen, or open the game with `?unlock=all`, to unlock every class.

## How it was made

Grip School was built with **Astra 6.3**, YC's AI game builder (https://astra-games.ycombinator.com), over **10 prompt turns** from Jared, plus briefs for two parallel art runs that built Car 27 and the people. Every prompt is in [prompts/history/](prompts/history/), lightly edited to remove private details. Before the first turn, Jared's AI assistant built a small prototype and walked him through fifteen design questions; his answers are in [refs/DECISIONS.md](refs/DECISIONS.md).

### What it took

- **Model:** Astra 6.3 (gpt-6.3-astra)
- **Prompt turns:** 10 for the game, plus 2 art-run briefs
- **Agent time:** roughly 48 agent-hours across the game run and the two art runs, over about two and a half days
- **Compute:** about $1,200 of model usage

## Part of How the Bay Works

Grip School is one of six games in Jared Friedman's [How the Bay Works](https://howthebayworks.com) series:

- [sfroadzipper.com](https://sfroadzipper.com)
- [cargocraneoperator.com](https://cargocraneoperator.com)
- [recyclingsorter.com](https://recyclingsorter.com)
- [cablecardriver.com](https://cablecardriver.com) (this game)
- [cargoshipcaptain.com](https://cargoshipcaptain.com)
- [underthestreetsf.com](https://underthestreetsf.com)

## Disclaimer

This is an independent fan project. It is not affiliated with or endorsed by the San Francisco Municipal Transportation Agency (SFMTA/Muni), the cable car museum or any other agency, company or vehicle operator depicted, including robotaxi companies. The car carries no agency logos. Lou and the passengers are fictional. The route, grades and operating rules are a game interpretation, not training material.

## License

- **Code:** MIT, see [LICENSE](LICENSE).
- **Original art, models, textures and fonts:** CC BY 4.0, see [LICENSE-ASSETS.md](LICENSE-ASSETS.md).
- **Third-party material** (three.js and other libraries, OpenStreetMap-derived data under the ODbL, MakeHuman CC0 data, font glyphs): see [CREDITS.md](CREDITS.md).
