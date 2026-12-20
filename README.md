# Tailao Storm Lantern Run

[![make.fun · best-flight-game-20261220-1200](https://make.fun/badge/best-flight-game-20261220-1200.svg)](https://make.fun/bounty/best-flight-game-20261220-1200?utm_source=github&utm_medium=readme&utm_campaign=best-flight-game-20261220-1200)
[![rank](https://make.fun/badge/best-flight-game-20261220-1200/cnjiayuan/tailao-storm-lantern-run/rank.svg)](https://make.fun/bounty/best-flight-game-20261220-1200/leaderboard?utm_source=github&utm_medium=readme&utm_campaign=best-flight-game-20261220-1200)
[![reward](https://make.fun/badge/best-flight-game-20261220-1200/cnjiayuan/tailao-storm-lantern-run/reward.svg)](https://make.fun/bounty/best-flight-game-20261220-1200?utm_source=github&utm_medium=readme&utm_campaign=best-flight-game-20261220-1200)

The granite coast after dark. Thread fourteen lantern gates across
moonlit peaks and stepped tea terraces, skim Lantern Lake, light the
sixteen floating paper lanterns strung between the gates, and bring the
little cream-and-teal tourer home to the lit headland runway — before
the storm building over the bay arrives, and before the fuel runs dry.

New in this round: a full night sky with moon, stars and lightning; a
sweeping lighthouse whose bearing rides the compass ribbon; three
drifting storm cells that shake the airframe and pay a bonus to anyone
who threads one cleanly; collectable lanterns; and a landing light
that picks the course out of the black.

Everything is original and self-contained: Canvas 2D pseudo-3D terrain,
a hand-drawn aircraft, lit cockpit gauges, and synthesized WebAudio for
the engine, slipstream, rain and thunder. No libraries, no network
calls.

## Flying

Open `game/index.html` in a desktop browser, or run `node serve.ts` and
visit http://localhost:8080. Press Enter to take off.

- **W/S** pitch (stick forward, nose down) · **A/D** bank · **Q/E** rudder
- **Shift/Ctrl** throttle · **F** chop throttle · **Space** boost
- **L** landing light · **C** cockpit or chase camera · **P** pause · **M** mute · **T** restart
- The mouse steers too

Each gate is worth 100 points plus a centre bonus, each lantern 40,
and threading a storm cell's core fast pays 75. Landing adds 250,
beating the 2:55 par adds a time bonus, and leftover fuel counts too.
Watch the pulsing STALL and STORM banners — inside a cell the wind
curls and the downdraught deepens toward the core.

## How it is put together

- `main.ts` — the hand-in program (Node 22, standard library only). It
  copies `game/` and `screenshots/` to `$MAKEFUN_OUTPUT_DIR` (default
  `/output`) and writes `dossier.json` with the vendored kit library in
  `vendor/makefun-game.ts`, unchanged.
- `game/src/config.js` — every tuning number in one place, including
  the night rules (lanterns, storm cells, storm bonus).
- `game/src/terrain.js` — analytic heightfield: ridges, terraces,
  river, Lantern Lake, coast, lighthouse headland, moonlight per cell.
- `game/src/course.js` — the fourteen lantern gates and the runway.
- `game/src/missions.js` — the floating lanterns, the three storm
  cells and the shared lightning clock.
- `game/src/render.js` — night sky, moon and stars, terrain mesh,
  lantern rings, storm shafts, rain, lighthouse beam, mist.
- `game/src/aircraft.js` — the chase-view tourer, prop disc, nav
  strobes and the switchable landing-light cone.
- `game/src/hud.js` — tapes, heading ribbon with lighthouse marker,
  attitude ball, lantern tally, cockpit dash with STORM lamp.
- `game/src/input.js` — keyboard and mouse pilot controls.
- `game/src/audio.js` — synthesized engine, wind, rain, thunder and
  gate / lantern chimes.
- `game/src/weather.js` — night breeze plus the storm cells' curling
  wind and downdraughts.
- `game/src/shots.js` — deterministic screenshot poses (`?shot=1..4`).
- `game/src/main.js` — flight model, scoring, fuel and game states.
- `screenshots/` — four real renders of the game, 1280×720 JPEG.
- `shots.json` — how each screenshot was staged.

MIT licensed; see `LICENSE`.
