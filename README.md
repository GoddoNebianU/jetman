# JETMAN · Jetpack Test Flight

[简体中文](README.zh-CN.md)

[![License: MIT](https://img.shields.io/badge/License-MIT-yellow.svg)](LICENSE)
[![Bun](https://img.shields.io/badge/Bun-1.4-000000?logo=bun&logoColor=white)](https://bun.sh/)
[![Vite](https://img.shields.io/badge/Vite-8-646CFF?logo=vite&logoColor=white)](https://vite.dev/)
[![TypeScript](https://img.shields.io/badge/TypeScript-5.9-3178C6?logo=typescript&logoColor=white)](https://www.typescriptlang.org/)
[![Canvas 2D](https://img.shields.io/badge/Canvas-2D-E34F26)](https://developer.mozilla.org/docs/Web/API/Canvas_API)
[![Web Audio](https://img.shields.io/badge/Web_Audio-synth-8B5CF6)](https://developer.mozilla.org/docs/Web/API/Web_Audio_API)

A one-button jetpack glide arcade game: the craft flies forward on its own, hold thrust to climb, release to glide under gravity, and thread the gaps between gantry beams without hitting the steel, the ceiling, or the ground. The game ships in English by default with an instant EN / 中文 switch, draws its entire flight scene with Canvas 2D, synthesizes every sound with Web Audio, and builds to a static Vite site with no image or audio asset files.

**Play:** <https://goddonebianu.github.io/jetman/> (GitHub Pages, deployed from `main`).

## Features

- **One-button flight** — hold `Space`, `W`, `↑`, or the screen to thrust; release to glide. No separate jump or brake.
- **English first, Chinese on demand** — every menu, HUD label, result string, live-region announcement, document title, and ARIA label switches immediately via the visible `EN / 中文` control on the start, pause, game-over, and victory cards. The choice persists in `localStorage`, and `document.documentElement.lang` flips between `en` and `zh-CN`.
- **Procedural gantry run** — parallax city silhouettes, distance posts, riveted beam textures, warning stripes, and paper grain are drawn each frame; the game bundle contains no images or audio files.
- **Random gates** — ceiling and floor beams close in as distance grows; after the opening gates, single-sided top and bottom beams appear as well.
- **Speed ramp** — launches at 300 px/s, accelerates with distance, and caps at 590 px/s, with distance, airspeed, and an altitude tape in the HUD.
- **1,000 m route** — clear the test route to trigger a dedicated flight-complete card; crash earlier and the result card shows the cause and the best distance.
- **Synthesized audio** — engine rumble, wind noise, a 100 m chime, crash impact, and a three-note victory cue are generated live; sound can be muted and the preference is persisted.
- **Feedback** — near misses throw sparks, crashes burst into smoke and sparks, and reduced-motion mode cuts particles and screen shake.
- **Pause and restart** — `P` / `Esc` freezes altitude and distance; `Space` restarts from either result card after 700 ms.
- **Local records** — best distance is stored under `jetman.best`; sound and language use `jetman.sound` and `jetman.lang`.
- **Responsive and accessible** — pointer input for touch devices, visible keyboard focus, live announcements, and a descriptive canvas label.

## Screens

Start card with the language switch, controls, and local best.

![JETMAN start screen](screenshots/ready.webp)

In flight: distance and airspeed readouts, altitude tape, and the first gantry.

![JETMAN flight screen](screenshots/gameplay.webp)

Game-over card with the crash cause, distance, and record state.

![JETMAN game-over screen](screenshots/game-over.webp)

The same start card in Chinese; the switch updates the whole page without a reload.

![JETMAN start screen in Chinese](screenshots/ready-zh.webp)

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

Losing window focus releases held thrust; hiding the tab also pauses a run in progress. Pause provides both resume and restart, so a run can be abandoned without waiting for a crash.

## Language

The interface is English by default. The small typed dictionary in `src/i18n.ts` holds every EN and ZH string; `data-i18n`, `data-i18n-html`, `data-i18n-aria-label`, and `data-i18n-content` attributes cover static markup, while game code calls `t()` for causes, results, announcements, and button states.

Switching language:

1. Updates the whole visible interface, the document title, meta description, and ARIA labels.
2. Sets `<html lang>` to `en` or `zh-CN`.
3. Writes `jetman.lang` and refreshes dynamic labels if a pause, game-over, or victory card is open.
4. Announces the new language through the polite live region.

## Rules and feel

| Item | Value |
| --- | ---: |
| Gravity | 1200 px/s² |
| Thrust | 2400 px/s² |
| Maximum rise / fall speed | -600 / 650 px/s |
| Forward speed | 300 px/s at launch, capped at 590 px/s |
| Distance scale | 10 px = 1 m; HUD airspeed is speed × 0.36 km/h |
| Craft collision radius | 13 px |
| Gantry width | 46 px |
| Gap height | 248 px, shrinking to 162 px with distance; at least 120 px |
| Spawn spacing | 500 px, shrinking to a 340 px base (0.94–1.08× jitter) |
| Near-miss threshold | Less than 10 px of clearance when passing |
| Route length | 1,000 m |

The first gantry is a tutorial gate with a fixed 240–276 px gap on the vertical centre. Every 100 m plays a chime and floats a distance marker. Reaching 1,000 m stops the run with the completion card.

## Visual design

The interface reads as a printed test-flight card, not a sci-fi HUD:

- Paper `#e9e0cc`, ink `#1a1814`, signal red `#b03a14`; hot orange `#d9572b` is reserved for flame, warning strips, and near-miss sparks.
- 1 px ink outlines, 2 px radii, and hard offset shadows; no gradient buttons, glow, blur, or pill labels.
- Condensed system sans for headings and a monospace stack for readouts; no web fonts are loaded.
- A `feTurbulence` grain layer sits over the canvas; `prefers-reduced-motion` disables shakes and cuts particle counts.
- Design tokens live in `:root` in `src/style.css`; the Canvas renderer reads the same colour variables.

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
```

## Deploying to GitHub Pages

`.github/workflows/pages.yml` runs on every push to `main` and on manual dispatch:

1. Install with `bun install --frozen-lockfile`.
2. Run `bun run check` and `bun run build`.
3. Upload `dist/` with `actions/upload-pages-artifact`.
4. Deploy with `actions/deploy-pages`.

The workflow has `pages: write` and `id-token: write` permissions, uses the `github-pages` environment, and the repository Pages source is the GitHub Actions workflow. The published URL is <https://goddonebianu.github.io/jetman/>.

## Project structure

```text
.
├── index.html              # Stage, HUD, start / pause / result / victory cards
├── vite.config.ts          # base: './', dev and preview port 3000
├── src/
│   ├── game.ts             # Loop, physics, gantry spawning, Canvas render, audio
│   ├── i18n.ts             # EN / ZH dictionary, DOM application, persistence
│   └── style.css           # Tokens, cards, HUD, responsive and reduced-motion rules
├── screenshots/            # Real 1440×900 runs in English and Chinese
├── .github/workflows/
│   └── pages.yml           # GitHub Pages build and deploy
├── package.json
└── tsconfig.json
```

## Implementation notes

- **World scale** — the camera only advances on X; obstacles and the craft share world coordinates. Resizing remaps heights proportionally instead of resetting the run.
- **Frame-rate independence** — `dt` is capped at 50 ms so a backgrounded tab cannot tunnel through a beam on return.
- **Object reuse** — thrust particles are capped at 280 and trimmed from the front; obstacles are removed 140 px behind the camera.
- **Cheap DOM writes** — distance and airspeed text update only when the integer metre or km/h value changes.
- **No game assets** — flame, smoke, skyline, beam texture, warning strips, and particles are path and rectangle draws each frame.
- **Localized logic** — crash causes are message keys, not display strings, so an open result card re-renders correctly when the language changes.

## Verification

Measured on 2026-12-13 with Bun 1.4.5, Vite 8.4.2, and TypeScript 5.9.3:

```text
$ bun run check
$ tsc --noEmit                    # clean, exit code 0

$ bun run build
vite v8.4.2 building client environment for production...
✓ 6 modules transformed.
dist/index.html                   8.34 kB │ gzip:  2.28 kB
dist/assets/index-4CCmWxBD.css   10.20 kB │ gzip:  3.03 kB
dist/assets/index-BknqmJ3Y.js    27.57 kB │ gzip: 10.29 kB
✓ built in 187ms
```

Browser checks in headless Chromium at 1440×900:

- First load reports `<html lang="en">`, the English title, and `None yet` for the local best.
- The start-card switch changes all visible copy to Chinese, sets `lang="zh-CN"`, persists `jetman.lang=zh`, and survives reload; switching back restores English.
- Pause and game-over cards each carry the switch; their titles, buttons, crash causes, record labels, HUD labels, and sound/pause states update in place.
- The victory card was exercised by temporarily lowering the route threshold for the UI check, then restoring it to 1,000 m and rebuilding.
- Screenshots are real headless captures from the built site; English and Chinese images are each under 20 KB.

The repository has no automated test suite. Regression checks are the typecheck, the production build, and a manual run through start → thrust → pause → resume → crash → restart, plus the language checks above.

Known limitations:

- Records and preferences are local only; there is no backend, account, or leaderboard.
- Audio needs one user gesture before it can start, per browser autoplay policy.
- The layout is designed for landscape play; on very narrow portrait screens the start card fills the lower half but remains playable.
- GitHub Pages serves static files only; there is no server runtime.

## License

[MIT](./LICENSE) © 2026 GoddoNebianU
