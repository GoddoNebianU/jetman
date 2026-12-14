# JETMAN · Endless Jetpack Run

[简体中文](README.zh-CN.md)

[![License: MIT](https://img.shields.io/badge/License-MIT-yellow.svg)](LICENSE)
[![Bun](https://img.shields.io/badge/Bun-1.4-000000?logo=bun&logoColor=white)](https://bun.sh/)
[![Vite](https://img.shields.io/badge/Vite-8-646CFF?logo=vite&logoColor=white)](https://vite.dev/)
[![TypeScript](https://img.shields.io/badge/TypeScript-5.9-3178C6?logo=typescript&logoColor=white)](https://www.typescriptlang.org/)
[![Canvas 2D](https://img.shields.io/badge/Canvas-2D-E34F26)](https://developer.mozilla.org/docs/Web/API/Canvas_API)
[![Web Audio](https://img.shields.io/badge/Web_Audio-synth-8B5CF6)](https://developer.mozilla.org/docs/Web/API/Web_Audio_API)

A one-button jetpack arcade run: the craft flies forward on its own, hold thrust to climb, release to glide, and thread the gaps through five different biomes. Collect coins and power-ups on the way, then spend the coins in the hangar on permanent upgrades. The route never ends; each 700 m region changes the scenery, hazards, and weather.

Everything is drawn with Canvas 2D and synthesized with Web Audio. The bundle contains no image or audio assets.

**Play:** <https://goddonebianu.github.io/jetman/> (GitHub Pages, deployed from `main`).

## Features

- **Five biomes, one endless route**: gantry, meadow, glacier, desert, and night regions cycle every 700 m, each with its own sky, parallax scenery, ground, obstacles, weather, and HUD ink.
- **Biome transitions**: palettes and parallax cross-fade over 90 m, and a region card announces each new area.
- **Coins in patterns**: lines, arcs, waves, clusters, and rings placed through gaps and open lanes; gold discs are worth 1, diamonds are worth 5.
- **Five power-ups**: shield, magnet, turbo, slow time, and coin cache appear as floating capsules.
- **Six permanent upgrades**: nozzle, glide vanes, salvage magnet, hull plating, coin assay, and power coupler, with 17 total levels bought with banked coins.
- **Rebalanced thrust**: the net climb is 480 px/s² with a -340 px/s rise cap, so a tap nudges and a hold climbs instead of launching the craft off-screen.
- **Varied obstacles**: steel gates, single-sided beams, swaying gaps, and floating hazards (containers, hives, ice blocks, boulders, patrol drones).
- **Clear progress**: region number, region name, and a progress bar in the HUD, plus every-100 m markers and a best-distance record.
- **English and Chinese**: every label, result, announcement, and ARIA description switches instantly; the choice persists.
- **Synthesized audio**: engine, wind, coin blips, power-up cues, shield break, region swell, crash impact, and a 100 m chime, all generated live and mutable.
- **Pause, hangar, records**: `P` / `Esc` pauses, result and pause cards return to the hangar, and coins, upgrades, best distance, sound, and language persist in `localStorage`.
- **Responsive and accessible**: keyboard and pointer/touch input, focus-visible styles, live-region announcements, reduced-motion support, and a descriptive canvas label.

## Screens

Start card with controls, best distance, and the hangar upgrade list.

![JETMAN start screen with the hangar](screenshots/ready.webp)

Flying the meadow: coins, a hive hazard, active shield, and region progress.

![JETMAN meadow gameplay](screenshots/gameplay.webp)

Glacier Pass with ice cliffs, snow, and a floating ice block.

![JETMAN glacier gameplay](screenshots/biome-glacier.webp)

Red Mesa with sandstone slabs, drifting boulders, and sand.

![JETMAN desert gameplay](screenshots/biome-desert.webp)

Night Drift with a crescent moon, town lights, neon pylons, and embers.

![JETMAN night gameplay](screenshots/biome-night.webp)

The gantry region, unchanged in spirit but now part of the larger route.

![JETMAN gantry gameplay](screenshots/biome-gantry.webp)

Game-over card with cause, distance, coins earned, bank, and record state.

![JETMAN game-over card](screenshots/game-over.webp)

Portrait play at 390 × 844: stacked HUD plates, coins, and a shield absorb.

![JETMAN portrait gameplay](screenshots/gameplay-mobile.webp)

The same interface in Chinese, including the hangar and the region HUD.

![JETMAN start screen in Chinese](screenshots/ready-zh.webp)

![JETMAN Chinese gameplay](screenshots/gameplay-zh.webp)

![JETMAN Chinese game-over card](screenshots/game-over-zh.webp)

## Controls

| Input | Action |
| --- | --- |
| `Space` / `W` / `↑` (hold) | Thrust and climb |
| Release the key | Stop thrusting and glide under gravity |
| Mouse / touch held on the scene | Thrust and climb |
| `P` / `Esc` | Pause / resume |
| `Space` on a result card, 700 ms after it appears | Fly again |
| `EN` / `中文` | Switch the entire interface language immediately |
| Pause and sound buttons | Pause, mute / unmute |
| Hangar buttons | Return to the start card to buy upgrades |

Losing window focus releases held thrust; hiding the tab also pauses a run in progress.

## Biomes

| Region | Scenery | Hazards | Weather |
| --- | --- | --- | --- |
| Gantry Zone | Cranes, towers, trusses, distance posts | Riveted steel gates, single-sided beams, hanging containers | Dust motes |
| Meadow Ridge | Rolling hills, trees, birds | Bark-textured slabs, drifting hives | Pollen |
| Glacier Pass | Peaks with snow caps, ice shelves | Ice cliffs with icicles, floating ice blocks | Snow |
| Red Mesa | Mesas, dunes, cacti | Sandstone slabs, drifting boulders | Sand streaks |
| Night Drift | Moon, stars, town windows | Neon pylons, patrol drones | Embers |

Each region is 700 m long; after Night Drift the cycle starts again with a higher region number. Obstacles sway vertically, and floating hazards bob, so the same biome does not play the same way twice.

## Power-ups

| Pickup | Effect | Duration |
| --- | --- | --- |
| Shield | Adds one shield charge, up to 3. A charge absorbs one hit and grants 1.4 s of invulnerability. | Until used |
| Magnet | Pulls nearby coins toward the craft within 108 px, plus 26 px per magnet upgrade level. | 12 s |
| Turbo | Raises forward speed by 32% and doubles coin values. | 9 s |
| Slow time | Runs the world at 62% speed while input stays responsive. | 6.5 s |
| Coin cache | Instantly adds 16 coins to the run and the bank. | Instant |

Base durations scale by 25% per Power coupler level (up to 1.75×). Timers show in the bottom-left HUD, and shield count appears as arcs around the craft.

## Hangar upgrades

Coins are banked as they are collected, so an abandoned run still keeps them. Upgrades are permanent and apply from the next flight.

| Upgrade | Effect per level | Levels | Cost per level |
| --- | --- | ---: | --- |
| Jet nozzle | +10% thrust | 3 | 40, 90, 170 |
| Glide vanes | -7% gravity | 3 | 50, 110, 200 |
| Salvage magnet | +10 px pickup radius, +26 px magnet field | 3 | 45, 100, 180 |
| Hull plating | Start each flight with one shield; two at max | 2 | 70, 160 |
| Coin assay | +20% coin value | 3 | 60, 130, 240 |
| Power coupler | +25% power-up duration | 3 | 55, 120, 210 |

Maxing everything costs 2,030 coins.

## Rules and feel

| Item | Value |
| --- | ---: |
| Gravity | 1200 px/s² |
| Thrust | 1680 px/s² (net 480 px/s² upward) |
| Maximum rise / fall speed | -340 / 580 px/s |
| Forward speed | 300 px/s at launch, capped at 590 px/s; turbo ×1.32 |
| Distance scale | 10 px = 1 m; HUD airspeed is speed × 0.36 km/h |
| Craft collision radius | 13 px |
| Region length / transition | 700 m / 90 m cross-fade |
| Obstacle width | 46 px (floating hazards 50 to 74 px) |
| Gap height | 250 px at launch, easing to 158 px; at least 128 px |
| Spawn spacing | 500 px base, shrinking to 330 px with 0.94 to 1.08× jitter |
| Shield charges | Up to 3; 1.4 s invulnerability after a break |
| Coin patterns | 5 kinds, 4 to 6 coins per pattern |

The first gantry is a tutorial gate with a wide fixed gap. Every 100 m plays a chime and floats a marker. The run ends only on a crash; the best distance and banked coins are saved.

## Language

The interface is English by default. `src/i18n.ts` holds every EN and ZH string; `data-i18n`, `data-i18n-html`, `data-i18n-aria-label`, and `data-i18n-content` attributes cover static markup, while game code calls `t()` for causes, results, upgrades, power-ups, announcements, and button states.

Switching language:

1. Updates the whole visible interface, the document title, meta description, and ARIA labels.
2. Sets `<html lang>` to `en` or `zh-CN`.
3. Writes `jetman.lang` and refreshes dynamic labels on pause, result, and hangar cards.
4. Announces the new language through the polite live region.

## Visual design

The interface stays a printed test-flight card, not a sci-fi HUD:

- Paper `#e9e0cc`, ink `#1a1814`, signal red `#b03a14`, gold `#b98a24`; each biome supplies its own sky, ground, silhouette, slab, accent, and HUD ink.
- 1 px ink outlines, 2 px radii, and hard offset shadows; no blurred glow, glass, or pill labels.
- HUD readouts sit on translucent paper plates so they stay legible over every sky, including Night Drift.
- Condensed system sans for headings and a monospace stack for readouts; no web fonts are loaded.
- A `feTurbulence` grain layer sits over the canvas; `prefers-reduced-motion` disables shakes and cuts particle counts.
- Canvas scenery is layered: sky gradient and sun/moon, two parallax silhouettes, weather (split in front of and behind the craft), themed ceiling and ground, obstacles, collectibles, craft, particles, and floats.

## Tech stack

| Layer | Choice |
| --- | --- |
| Package manager / scripts | [Bun](https://bun.sh) 1.4 |
| Dev server and bundler | [Vite](https://vite.dev) 8.4 (`base: './'`) |
| Language | TypeScript 5.9 (`strict`, `noUncheckedIndexedAccess`) |
| Rendering | Canvas 2D with one `requestAnimationFrame` loop |
| Styling | Plain CSS, no framework or preprocessor |
| Audio | Web Audio API: noise buffers, biquad filters, oscillators |
| UI text | Small bilingual dictionary in `src/i18n.ts` |
| Game config | Pure data and functions in `src/config.ts` |
| Tests | `bun:test` over the config layer |
| State | In-memory state machine plus `localStorage` |
| Deployment | GitHub Actions → GitHub Pages |
| Dependencies | `vite` and `typescript` only (dev dependencies) |

## Quick start

Requires **Bun 1.4+**.

```bash
bun install
bun run dev
```

Open <http://localhost:3000>. Vite serves the TypeScript and CSS entries directly with hot updates.

Production build and local preview:

```bash
bun run build
bun run preview
```

`bun run preview` also listens on port `3000`. The build uses `base: './'`, so the generated `dist/index.html` references `./assets/...` and works from a project subpath such as GitHub Pages.

## Scripts

```bash
bun run dev       # Vite dev server on port 3000
bun run build     # static production build in dist/
bun run preview   # preview the built site on port 3000
bun run start     # alias for preview
bun run check     # tsc --noEmit
bun run test      # bun:test config and progression tests
```

## Deploying to GitHub Pages

`.github/workflows/pages.yml` runs on every push to `main` and on manual dispatch:

1. Install with `bun install --frozen-lockfile`.
2. Run `bun run check`, `bun run test`, and `bun run build`.
3. Upload `dist/` with `actions/upload-pages-artifact`.
4. Deploy with `actions/deploy-pages`.

The workflow has `pages: write` and `id-token: write` permissions, uses the `github-pages` environment, and the repository Pages source is the GitHub Actions workflow. The published URL is <https://goddonebianu.github.io/jetman/>.

## Project structure

```text
.
├── index.html              # Stage, HUD, start / result / pause cards, hangar markup
├── vite.config.ts          # base: './', dev and preview port 3000
├── src/
│   ├── game.ts             # Loop, physics, spawning, Canvas render, input, audio
│   ├── config.ts           # Tuning, biomes, upgrades, power-ups, coin patterns, regions
│   ├── i18n.ts             # EN / ZH dictionary, DOM application, persistence
│   └── style.css           # Tokens, cards, HUD plates, hangar, responsive rules
├── tests/
│   └── config.test.ts      # Upgrade, power-up, region, and level-generation tests
├── screenshots/            # Real browser captures at 1440×900, 1280×720, 390×844
├── .github/workflows/
│   └── pages.yml           # GitHub Pages check, test, build, deploy
├── package.json
└── tsconfig.json
```

## Implementation notes

- **Pure config layer**: `src/config.ts` holds the tuning constants, five biome definitions, six upgrades, five power-ups, region math, gap sizing, obstacle plans, and coin-pattern generators. It imports no DOM, so tests run in plain Bun.
- **World scale**: the camera advances on X; obstacles, coins, pickups, and the craft share world coordinates. Resizing remaps heights proportionally instead of resetting the run.
- **Biome blending**: `regionAt(meters)` returns the current and previous biome plus a 0 to 1 blend for the first 90 m of a region; the renderer mixes sky gradients, ground colors, and both parallax layers.
- **Sway and collisions**: rocking obstacles update their live gap or float height each frame, and collision, coin placement, and gap clearance all read those live values. Coin margins exceed the maximum sway so coins never sit inside a moving slab.
- **Frame-rate independence**: `dt` is capped at 50 ms so a backgrounded tab cannot tunnel through a beam on return.
- **Object reuse**: thrust particles are capped at 280 and trimmed from the front; obstacles, coins, and pickups are removed behind the camera.
- **Cheap DOM writes**: distance, airspeed, coins, bank, power chips, and the region meter update only when their displayed value changes.
- **No game assets**: flame, smoke, hills, peaks, mesas, town lights, ice, beam texture, warning strips, coins, pickups, and particles are path and rectangle draws each frame.
- **Localized logic**: crash causes, upgrade names, and power-up names are message keys, so open cards re-render correctly when the language changes.
- **Storage keys**: `jetman.best`, `jetman.coins`, `jetman.upgrades`, `jetman.lang`, `jetman.sound`.

## Verification

Measured on 2026-12-14 with Bun 1.4.5, Vite 8.4.2, and TypeScript 5.9.3:

```text
$ bun run check
$ tsc --noEmit                    # clean, exit code 0

$ bun run test
19 pass, 0 fail, 821 expect() calls

$ bun run build
✓ 7 modules transformed.
dist/index.html                  7.99 kB │ gzip:  2.30 kB
dist/assets/index-DKuCbRUE.css  14.42 kB │ gzip:  3.85 kB
dist/assets/index-DHndIKpU.js   59.18 kB │ gzip: 20.74 kB
✓ built in 86ms
```

Browser checks in headless Chromium:

- 1280 × 720 and 390 × 844 report no horizontal overflow and no console or page errors.
- All five biomes render at 240, 980, 1640, 2480, and 3200 m with their own sky, scenery, weather, and obstacle style.
- Starting a run, holding thrust, pausing with `P`, resuming, crashing, and returning to the hangar all work.
- Buying an upgrade deducts the cost (`210 → 120`), raises the stored level, and survives reload.
- The language switch updates the whole page and the in-game region HUD, and persists in `localStorage`.
- A shield charge absorbs a ceiling hit (`SHIELD ×2 → SHIELD ×1`) and play continues with 1.4 s of invulnerability.
- Picking up a slow-time capsule applies a 7 s timer and changes the world speed; turbo and magnet timers display in the HUD.
- Screenshots are real captures from the built site at 1440 × 900 (cards), 1280 × 720 (gameplay), and 390 × 844 portrait.

Known limitations:

- Records, coins, and upgrades are local only; there is no backend, account, or leaderboard.
- Audio needs one user gesture before it can start, per browser autoplay policy.
- The start card scrolls inside its sheet on short viewports; the hangar is fully visible at 1440 × 900 and wider.
- GitHub Pages serves static files only; there is no server runtime.

## License

[MIT](./LICENSE) © 2026 GoddoNebianU
