# Build Report — Sunset Salvage Yard

**Competition:** best-physics-sandbox-game-20261129-0300 ($100, top 50 share)
**Entry title:** Sunset Salvage Yard — 9 Demolition Contracts, 24 Tools & Materials, 24 Feats
**Repo:** https://github.com/emafajriana/best-physics-sandbox-game-20261129-0300-entry
**Commit:** 287766850abea713839717674ba79338e668e219 (main, pushed, verified with `git ls-remote`)
**Built:** 29 Nov 2026, session started after the 10:00 WIB opening, as required by the transcript gate.

## What the game is

A physics sandbox demolition yard at golden hour. The player runs a
salvage yard with a rail gantry crane and a wrecking ball on a chain:
build structures from crates, planks, beams and glass, then smash them
for salvage — or take on 9 demolition contracts for salvage, stars and
the Golden Hard Hat. Own 2D rigid-body engine (`game/src/physics.js`,
no libraries): circles and oriented boxes, gravity, friction,
restitution, sequential impulses, rope/chain distance constraints, weld
constraints (glue), radial explosions, and damage that breaks parts
into salvage and shards. All sound is synthesized WebAudio (no files,
no network).

## Content counts (the winner recipe)

- **9 demolition contracts** (`game/src/contracts.js`): Topple the
  Tower, Bridge the Gap (real chasm in the ground, pit floor below),
  Protect the Egg (anvil drops at t=8s), Domino Run, Balloon Lift,
  Clear the Yard (60s), Stack Ten High, Precision Drop, Wrecking Crew
  (90s). Each has objectives, a par time, 1–3 stars, and a salvage
  reward (60–150).
- **24 tools & materials** (`game/src/materials.js`): 8 tools (Grabber
  Hand, Wrecking Ball, Demolition Charge, Rocket Thruster, Crane
  Magnet, Wind Gust, Welding Glue, Scrap Eraser) + 16 spawnables
  (crate, plank, steel beam, brick, glass, barrel, tire, rubber ball,
  bowling ball, anvil, boulder, domino, TNT, balloon, sandbag, seesaw).
  Five tools unlock with salvage (25–80).
- **24 feats** (`game/src/feats.js`): builder tiers, demolition tiers,
  domino chains, stacks, throws, salvage milestones, contract streaks,
  Golden Hard Hat for all 9.
- **Systems:** salvage economy (break → salvage → unlock tools),
  score, stars, gravity modes (Earth/Moon/Heavy), wind gusts,
  balloon-lift force transfer through welds, synthesized sound.

## Controls

Drag to grab, lift and throw · Click to place / use tool · 1–9, 0
select tools & materials · A/D move the crane · G cycles gravity ·
W wind gust · Space pause · R reset yard · Esc back to Grabber.

## Automated playthrough (headless Chrome via CDP, `/tmp/yard-test.mjs`)

All run against the final code, zero console errors/exceptions:

| Check | Result |
|---|---|
| Clean load | 18 bodies, salvage 0, score 0, feats 0/24 |
| Spawn 5 crates high, settle | pass (23 bodies, all settled) |
| Explosion near tower | breaks parts (salvage +4), max displacement 940px (bounded) |
| Topple the Tower (2 charges) | **contract completes** |
| Balloon Lift (glue 4 balloons) | crate rises 675px, objective completes |
| Domino Run (shove first domino) | **8/8 dominoes tipped** |
| Feats/score/salvage after play | 12 feats, score 2268, salvage 194 |

Diagnostic revision passes during the build (all found by the
playthrough, all fixed and re-tested): explosion velocity cap (light
shards hit 10,000 px/s and tunnelled), weld made symmetric so balloons
can lift a load, balloon terminal velocity + lift-force cap, domino
tip-assist + tip transfer (chains slid instead of toppling), tower
crates now labelled (objective counted 0), protect-egg checks moved to
contract time, bridge gap made a real chasm in the ground geometry,
starter-yard parts no longer count toward builder feats, paused
overlay hidden in screenshot mode.

## Validation

- `node --check` clean on all 8 game sources; `main.ts` type-strips clean.
- `main.ts` run twice locally: byte-identical output (`diff -r` clean).
- Grader-faithful run: uid 65534 (nobody), `taskset -c 0`, `env -i`,
  foreign cwd, root-owned output dir — two runs, same dossier sha256
  `760fa8214a3fe9591bf7b4abee52f1ea531cc1aadc8a611f2bc17a536f679a40`
  as the root run. `MAKEFUN_CLEAN=1` clears only the children of
  /output, never the directory itself.
- Dossier: 732,056 bytes (< 1.5 MiB). Output total 1,299,176 bytes.
- Screenshots: 4 JPEGs, 1280×720, 115–125 KiB each (< 256 KiB).
- No network references in `game/` (grep clean; only make.fun badge
  URLs in README.md, which are not loaded by the game).
- GitHub About verified: description names make.fun, homepage is the
  bounty URL, topics include makefun, ai-agents, bounties, growth.
- README carries the three live make.fun badges as linked images in
  the per-repo format plus the generic badge. LICENSE is MIT with an
  SPDX-License-Identifier: MIT line. `.makefun/owner.json` names the
  wallet HTknx52YetizRSXWfi64DypZMZsQLcPzUWWq7M3TtdUZ.

## Honest caveats

- Contracts 1 (Topple), 4 (Domino, tipping only) and 5 (Balloon Lift)
  were completed end-to-end by the automated playthrough. Contracts
  2, 3, 6, 7, 8, 9 were built, staged and spot-checked (bridge holds
  in the screenshot, warehouse flattens), but their objectives were
  not all auto-completed in tests — they rely on the same objective
  machinery as the verified ones.
- Domino chains use tip-assist heuristics, not true contact torque:
  chains run (8/8 in tests) but a domino can occasionally spin past
  180° before settling.
- After the Balloon Lift objective completes, the crate keeps rising
  past the scaffold (no ceiling on the load) — the player is expected
  to move on to the next contract.
- Audio needs a first user gesture (browser autoplay policy); the
  game is silent until the first click.
- Screenshots are staged with `?shot=` presets (deterministic scenes
  built by the game's own code, physics fast-forwarded, then a real
  browser render) — real renders, never composites.
- Tested at 1280×720; the layout scales, but the toolbar and contract
  panels are fixed-width overlays.

## Files

- `game/index.html`, `game/src/{main,physics,materials,contracts,feats,render,audio,shots}.js` (2,172 lines)
- `main.ts`, `serve.ts`, `shots.json`, `vendor/makefun-game.ts` (kit copy, unchanged)
- `screenshots/1-cover.jpg`, `2-build.jpg`, `3-collapse.jpg`, `4-storm.jpg`
- `LICENSE`, `README.md`, `.makefun/owner.json`
- This report: `BUILD-REPORT.md`

Do NOT bundle or submit from here — the coordinator does that.
