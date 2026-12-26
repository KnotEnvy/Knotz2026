# 2026: Storm Atlas

**Play now: https://knotenvy.github.io/Knotz2026/**

An original vertical arcade shooter from Hacktivate Nation Studios, playable in your browser. Choose one of three aircraft and fight through six sectors across two acts, each ending in a flagship battle.

- **Act I / Operation Long Meridian:** the Shallows, the Storm Wall and the Crown.
- **Act II / Iron Monsoon:** LEVIATHAN in the typhoon, HALCYON above the clouds at SKYFORGE, and THE SOVEREIGN at the edge of space in ZERO MERIDIAN.

Your arsenal builds as you collect power, escorts, sidewinders and shields. Taking a hit scatters it as salvage you can sweep back up. Graze bullets to charge WAKE, then roll to turn them into score.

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
