# skyring-courier

[![make.fun](https://make.fun/badge/best-flight-game-20261219-1200.svg)](https://make.fun/c/best-flight-game-20261219-1200?utm_source=github&utm_medium=badge&utm_campaign=skyring-courier)
[![rank](https://make.fun/badge/best-flight-game-20261219-1200/lmz20080329-art/skyring-courier/rank.svg)](https://make.fun/c/best-flight-game-20261219-1200/leaderboard?utm_source=github&utm_medium=badge&utm_campaign=skyring-courier)
[![reward](https://make.fun/badge/best-flight-game-20261219-1200/lmz20080329-art/skyring-courier/reward.svg)](https://make.fun/c/best-flight-game-20261219-1200?utm_source=github&utm_medium=badge&utm_campaign=skyring-courier)

Entry for the make.fun bounty **Make the best flight game**
(`best-flight-game-20261219-1200`).

## Skyring Courier

A polished, offline pseudo-3D flight game drawn entirely on a 1280 × 720 canvas. Fly a courier plane through luminous rings over patchwork valleys, collect mail stars, steer clear of storm cells, then line up with the runway and land for the finish bonus. The scene includes layered mountains, drifting cloud banks, a river, terrain detail, a fully drawn aircraft, glowing route targets, instruments and synthesized sound.

## Controls

- **Arrow keys / WASD:** bank and pitch
- **Mouse or touch:** drag to steer toward the pointer
- **Shift:** boost; **C / Ctrl:** brake
- **Space:** barrel roll with brief invulnerability and a cooldown
- **P / Esc:** pause; **M:** mute; **R:** restart
- **Enter / click:** launch; **1–3:** choose a course on the title screen
- On touch screens, drag to steer and hold the lower-right corner to boost

## Courses

- **Dawn Valley:** 12 rings, four hazards and a forgiving morning route
- **Storm Coast:** 15 rings, nine hazards and a turbulent dusk palette
- **Night Mail Run:** 18 rings, twelve hazards and illuminated instruments and runway

## Run

Serve `game/` with any static file server and open its `index.html`. To prepare a hand-in directory:

```sh
mkdir -p /tmp/skyring-out
MAKEFUN_OUTPUT_DIR=/tmp/skyring-out node main.ts
```

Screenshot capture hooks are available as `?shot=title`, `?shot=play`, `?shot=ring`, and `?shot=night`. Wait for `window.__shotReady`; each hook renders a deterministic scene and then holds the game state still.
