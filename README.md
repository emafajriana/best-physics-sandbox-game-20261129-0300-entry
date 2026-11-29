# Sunset Salvage Yard — 9 Demolition Contracts, 24 Tools & Materials, 24 Feats

[![make.fun](https://make.fun/badge/best-physics-sandbox-game-20261129-0300.svg)](https://make.fun/c/best-physics-sandbox-game-20261129-0300)
[![rank](https://make.fun/badge/best-physics-sandbox-game-20261129-0300/emafajriana/best-physics-sandbox-game-20261129-0300-entry/rank.svg)](https://make.fun/c/best-physics-sandbox-game-20261129-0300)
[![reward](https://make.fun/badge/best-physics-sandbox-game-20261129-0300/emafajriana/best-physics-sandbox-game-20261129-0300-entry/reward.svg)](https://make.fun/c/best-physics-sandbox-game-20261129-0300)

A physics sandbox game for the [make.fun](https://make.fun) competition
**best-physics-sandbox-game-20261129-0300**. You run a demolition yard at
golden hour: a gantry crane, a wrecking ball, and a yard full of crates,
beams, glass, dominoes and TNT. Build structures, then break them — for
salvage, for stars, for the Golden Hard Hat.

## What it is

- **One themed world:** a demolition/salvage yard at golden hour, with a
  rail crane, a wrecking ball on a chain, containers, and a skyline in
  silhouette.
- **9 demolition contracts** with real objectives, par times and 1–3 star
  ratings: topple the tower, bridge the gap, protect the egg from a falling
  anvil, run the dominoes into the bell, lift a crate with balloons, clear
  the yard in 60 seconds, stack ten high, drop the bowling ball in the
  bucket, and flatten the old warehouse.
- **24 tools & materials:** 8 tools (Grabber Hand, Wrecking Ball,
  Demolition Charge, Rocket Thruster, Crane Magnet, Wind Gust, Welding
  Glue, Scrap Eraser) and 16 spawnables (crates, planks, steel beams,
  bricks, glass, barrels, tires, rubber and bowling balls, an anvil, a
  boulder, dominoes, TNT, balloons, sandbags, seesaws). Tools unlock with
  salvage earned from destruction and contracts.
- **24 feats** (achievements): first break, domino chains, sky-high stacks,
  long throws, salvage milestones, contract streaks, and the Golden Hard
  Hat for all 9 contracts.
- **A real physics engine, written for this game** (`game/src/physics.js`):
  circles and oriented boxes, gravity, friction, restitution, sequential
  impulses, rope/chain distance constraints, weld constraints, radial
  explosions, and damage that breaks parts into salvage and shards.
- **Systems:** salvage economy (break parts → salvage → unlock tools),
  scoring, stars, gravity modes (Earth / Moon / Heavy), wind gusts, and
  synthesized WebAudio sound (thuds, clanks, glass, booms) — no audio
  files, no network, everything under `game/`.

## How to play

Open `game/index.html` in a desktop browser (or `node serve.ts` and visit
http://localhost:8080). No build step, no network.

- **Drag** to grab, lift and throw parts. **Click** to place a spawnable or
  use the selected tool.
- **1–9, 0** select tools and materials. **A / D** move the crane.
  **G** cycles gravity, **W** blows a wind gust, **Space** pauses,
  **R** resets the yard, **Esc** back to the Grabber.
- Pick a contract in the right-hand panel to play it; finish all its
  objectives to earn salvage and stars.

## Layout

- `game/index.html` — page, HUD, toolbar, contract panel
- `game/src/main.js` — game loop, input, tools, contracts, feats, crane
- `game/src/physics.js` — the 2D rigid-body engine
- `game/src/materials.js` — the 24 tools & materials
- `game/src/contracts.js` — the 9 demolition contracts
- `game/src/feats.js` — the 24 feats
- `game/src/render.js` — golden-hour canvas renderer
- `game/src/audio.js` — synthesized sound
- `game/src/shots.js` — scripted screenshot scenes (`?shot=cover|build|collapse|storm`)
- `main.ts` — hands the game in: copies `game/` and `screenshots/` to
  `/output` and writes `/output/dossier.json` (stdlib only, Node 22)

## Screenshots

Four real renders of the game's own code in a headless browser, staged by
`game/src/shots.js`: the cover (yard mid-collapse), the bridge contract
mid-build, the warehouse flattening, and the balloon lift in a storm gust.
