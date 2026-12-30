# 2026: Storm Atlas

[![Storm Atlas: three aircraft over the Pacific under a breaking storm. Play the game.](assets/brand/og-image.png)](https://knotenvy.github.io/Knotz2026/)

**[Play free in your browser](https://knotenvy.github.io/Knotz2026/)** · [itch.io game page](https://hacktivatenation.itch.io/2026-storm-atlas) · [Gameplay on X](https://x.com/Hacktivate16708/status/2136970126494929141) · [Storm Atlas on YouTube](https://www.youtube.com/playlist?list=PLEJkVq92W5Lg)

Three aircraft. One flight through the storm. Pick a plane and fly from the reefs of **The Shallows** to **Zero Meridian**, where the last flagship copies your guns. Storm Atlas is a free, original pixel-art arcade shooter from **Hacktivate Nation Studios**, playable with a keyboard, touch or gamepad.

## The run

The tempting part isn't the safe gap. It's the bullet you can *almost* touch. Graze enemy fire to charge **WAKE**, then barrel-roll through the pattern to turn shots into score. Getting hit scatters your upgrades; it's up to you whether that last piece of salvage is worth flying back for.

| Aircraft | What it feels like to fly |
| --- | --- |
| **Kestrel** · Nova | The all-rounder. Spread fire covers crowded lanes; Nova clears space when you run out of room. |
| **Manta** · Barrier | The heavy. Let homing missiles find their marks while layered shields buy you time. |
| **Wraith** · Storm | Quick and fragile. Line up piercing rail shots to build the chain. |

The current campaign spans **six sectors in two playable acts**. Operation Long Meridian takes you through The Shallows, Storm Wall and The Crown. Iron Monsoon runs from the typhoon through Skyforge to the edge of space. Every sector ends in its own flagship fight.

## Flight gallery

Actual screenshots from the browser game. Select a frame to open the full 1440 × 900 capture.

| | |
| --- | --- |
| [![The Shallows: the aircraft leaves the reef with the sector chart beside the playfield.](docs/media/sector1_lagoon.png)](docs/media/sector1_lagoon.png) **01 · The Shallows** | [![The Crown: blue shots cross dark water over the swirling sector marked on the flight chart.](docs/media/sector3_maelstrom.png)](docs/media/sector3_maelstrom.png) **03 · The Crown** |
| [![Leviathan in the third phase of its typhoon encounter.](docs/media/boss_leviathan_p3.png)](docs/media/boss_leviathan_p3.png) **04 · Leviathan** | [![Skyforge: enemy formations and purple fire fill a crowded lane.](docs/media/sector5_busy.png)](docs/media/sector5_busy.png) **05 · Skyforge** |
| [![The Halcyon carrier sends a purple laser lattice down the screen.](docs/media/boss_halcyon_p3.png)](docs/media/boss_halcyon_p3.png) **05 · Halcyon** | [![The Sovereign and its reflection face the player at Zero Meridian.](docs/media/sector6_mirrored_sovereign.png)](docs/media/sector6_mirrored_sovereign.png) **06 · Zero Meridian** |

## Watch it move

[![Animated full-power flight in Storm Atlas. Select to watch the mirrored battle clip on X.](docs/media/full-power.gif)](https://x.com/Hacktivate16708/status/2136970126494929141)

**[Watch the mirrored battle on X](https://x.com/Hacktivate16708/status/2136970126494929141)** · **[Gameplay, trailers & behind the build on YouTube](https://www.youtube.com/playlist?list=PLEJkVq92W5Lg)**

**[▶ This Is a Browser Tab. | STORM ATLAS (4K gameplay showcase)](https://youtu.be/R0bWK2Pb0rw)** · **[Watch the 26-second Short: Okay. One more go.](https://youtube.com/shorts/HwcrwefXewA)**

## Controls

| Action | Keyboard | Mouse / touch | Controller |
| --- | --- | --- | --- |
| Move | WASD / arrows | Drag on playfield | Left stick / D-pad |
| Fire | Space / Z | Hold on playfield | A / right trigger |
| Focus | Shift | FOCUS button | Left trigger / bumper |
| Ship special | X | NOVA / BARRIER / STORM button | B |
| Barrel roll | C | ROLL button | X |
| Pause / resume | P / Esc | PAUSE button | Start |
| Choose in menus | Enter / Space | Tap | A |
| Back | Esc | On-screen buttons | B |
| Move in menus | Arrows / WASD / Tab | Tap | Left stick / D-pad |
| Sound on / off | M | Options or pause | Options or pause |

Sound starts on your first input, since browsers block audio until then. M mutes it. OPTIONS has music, effects and weather levels, continuous fire, a hitbox marker and reduced effects. MANUAL explains the rules in four short pages.

## Drills and career

The Vesper drill is open from the start, and each other flagship unlocks its drill once you meet it in a campaign. Drills are unranked and never affect your campaign score. Each aircraft keeps its own best score, sectors cleared and flight records on your device.

## Run locally

Requires Node.js 20.11 or newer.

```bash
npm run dev            # play at http://127.0.0.1:4173/
npm test               # game and audio tests
npm run build          # public build in dist/
npm run preview        # serve dist/ (PORT and BASE_PATH apply to both servers)
npm run art            # pack the .aseprite drawings into assets/
npm run replay:update  # record the replays again after a deliberate change of play
```

Browser checks run against a server that is already up, at `GAME_URL` (port 4173 by default). They need `npm ci` and `npx playwright install chromium`, then `npm run qa` (also `qa:audio`, `qa:career`, `qa:reactors`, `qa:lance`).

| Folder | What is in it |
| --- | --- |
| `src/sim` | The rules: one `Game`, stepped at 120 Hz, with no drawing or sound |
| `src/gfx` | Drawing in WebGL 2 from what the simulation holds |
| `src/audio` | Music, effects and weather, driven by the simulation's events |
| `src/ui` | Menus, instruments and settings |
| `art` | Pixel art sources, their builders and the sound renderer |
| `assets` | What the game loads, written by the tools in `art` |
| `test`, `qa` | Tests in Node, checks in a browser |

Pushes to `main` are tested and deployed to GitHub Pages by `.github/workflows/pages.yml`.

---

**Hacktivate Nation Studios** · [Games & devlogs](https://hacktivatenation.itch.io/) · [YouTube](https://www.youtube.com/@hacktivatenation) · [Build updates on X](https://x.com/Hacktivate16708)
