// shots.js — scripted scenes for the entry's screenshots. ?shot=cover|build|
// collapse|storm&seed=N stages a busy yard, fast-forwards the physics so
// parts are mid-motion, then leaves the game paused on one readable frame.
// The same code runs the game in normal play; these are just presets.
export function mulberry32(seed) {
  let a = seed >>> 0;
  return function () {
    a |= 0; a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

const SHOTS = {
  // Cover: the whole yard at once — tower mid-topple, ball swinging,
  // dominoes tipped, balloons up, charge going off.
  cover(game, rng) {
    game.clearYard();
    game.setContract(null);
    for (let i = 0; i < 5; i++) game.spawnAt('crate', 880 + (rng() - 0.5) * 14, 560 - i * 58, (rng() - 0.5) * 0.12);
    game.spawnAt('beam', 880, 560 - 5 * 58 - 8, 0.15);
    game.spawnAt('barrel', 700, 540, 0);
    game.spawnAt('bowling', 600, 520, 0);
    for (let i = 0; i < 6; i++) game.spawnAt('domino', 300 + i * 44, 632, (rng() - 0.5) * 0.1);
    game.spawnAt('balloon', 520, 420, 0);
    game.spawnAt('balloon', 1080, 380, 0);
    game.spawnAt('tnt', 800, 540, 0);
    game.spawnAt('tire', 420, 540, 0);
    game.spawnAt('anvil', 1010, 560, 0);
    game.crane.x = 760;
    game.crane.ball.x = 700; game.crane.ball.y = 300;
    game.crane.ball.vx = 420; game.crane.ball.vy = 0;
    game.fastForward(95);
    game.burst(800, 500, 26, '#ff8a3c');
    game.burst(880, 300, 14, '#ffd27a');
    game.showBanner('SUNSET SALVAGE YARD', '9 contracts · 24 tools & materials · 24 feats');
  },
  // Build: the bridge contract mid-solve — planks welded across the chasm,
  // barrel rolling over them, crane ball hovering.
  build(game, rng) {
    game.clearYard();
    game.setContract('bridge-gap');
    const left = game.spawnAt('crate', 540, 632, 0, { countSpawned: false });
    const right = game.spawnAt('crate', 840, 632, 0, { countSpawned: false });
    const p1 = game.spawnAt('plank', 600, 594, 0.03, { countSpawned: false });
    const p2 = game.spawnAt('plank', 700, 594, -0.02, { countSpawned: false });
    const p3 = game.spawnAt('plank', 790, 594, 0.02, { countSpawned: false });
    game.weld(left, p1); game.weld(p1, p2); game.weld(p2, p3); game.weld(p3, right);
    const barrel = game.spawnAt('barrel', 600, 556, 0, { countSpawned: false });
    barrel.vx = 90;
    game.spawnAt('crate', 420, 560, 0, { countSpawned: false });
    game.spawnAt('crate', 1040, 560, 0, { countSpawned: false });
    game.crane.x = 640;
    game.crane.ball.x = 640; game.crane.ball.y = 260;
    game.fastForward(45);
    game.showBanner('CONTRACT 2 — BRIDGE THE GAP', 'Span the chasm, roll the barrel home');
  },
  // Collapse: the warehouse contract flattened by a charge.
  collapse(game, rng) {
    game.clearYard();
    game.setContract('wrecking-crew');
    game.fastForward(40);
    game.explodeAt(640, 480, 220, 26);
    game.fastForward(55);
    game.burst(640, 480, 40, '#ff8a3c');
    game.burst(700, 520, 22, '#c9a06a');
    game.showBanner('CONTRACT 9 — WRECKING CREW', 'Flatten the old warehouse');
  },
  // Storm: balloon lift in a wind gust — balloons glued to the crate,
  // the whole load rising, a stack leaning in the wind.
  storm(game, rng) {
    game.clearYard();
    game.setContract('balloon-lift');
    const crate = game.world.bodies.find((b) => b.label === 'lift');
    const b1 = game.spawnAt('balloon', 360, 500, 0, { countSpawned: false });
    const b2 = game.spawnAt('balloon', 440, 490, 0, { countSpawned: false });
    const b3 = game.spawnAt('balloon', 400, 470, 0, { countSpawned: false });
    if (crate) { game.weld(crate, b1); game.weld(crate, b2); game.weld(crate, b3); }
    game.spawnAt('plank', 500, 560, 0.2, { countSpawned: false });
    game.spawnAt('crate', 980, 560, 0.3, { countSpawned: false });
    game.spawnAt('crate', 980, 500, -0.2, { countSpawned: false });
    game.spawnAt('tire', 380, 540, 0, { countSpawned: false });
    game.windGust(420);
    game.fastForward(70);
    game.burst(400, 300, 18, '#7fd6c2');
    game.showBanner('CONTRACT 5 — BALLOON LIFT', 'Ride the storm wind to the scaffold');
  },
};

export function applyShot(game, name) {
  const fn = SHOTS[name] || SHOTS.cover;
  const params = new URLSearchParams(location.search);
  const seed = Number(params.get('seed') || 7);
  const rng = mulberry32(seed);
  game.shotMode = true;
  const toast = document.getElementById('toast');
  if (toast) toast.style.display = 'none';
  fn(game, rng);
  game.pause(true);
  window.__shotReady = true;
  document.title = 'SHOT ' + name + ' — Sunset Salvage Yard';
}
