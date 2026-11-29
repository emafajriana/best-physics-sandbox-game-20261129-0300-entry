// main.js — Sunset Salvage Yard: a physics sandbox demolition yard at
// golden hour. Own 2D engine (physics.js), 9 contracts (contracts.js),
// 24 tools & materials (materials.js), 24 feats (feats.js), synth audio.
import { makeWorld, makeBody, addBody, removeBody, stepWorld, explode, damageBody, addDistanceConstraint, addWeldConstraint, bodyAt, clearDynamic } from './physics.js';
import { SPAWNABLES, TOOLS, spawnableById, toolById } from './materials.js';
import { CONTRACTS, contractById } from './contracts.js';
import { FEATS } from './feats.js';
import { ensureAudio, playThud, playClank, playGlass, playBoom, playPop, playChime, playClick, playFanfare } from './audio.js';
import { createRenderer, drawSky, drawGround, drawBody, drawCrane, drawZone, drawParticles, drawAim, drawBanner } from './render.js';
import { applyShot } from './shots.js';

const canvas = document.getElementById('game');
const renderer = createRenderer(canvas);
const world = makeWorld();

const game = {
  world,
  salvage: 0,
  score: 0,
  time: 0,
  paused: false,
  mode: 'sandbox', // 'sandbox' | 'contract'
  contract: null,
  contractTime: 0,
  contractTimer: 0,
  completedContracts: new Set(),
  stars: {}, // contractId -> 1..3
  unlocked: new Set(['grab', 'wreck', 'erase']),
  tool: 'grab',
  spawnId: null, // selected spawnable id, or null when a tool is active
  zones: [],
  particles: [],
  stats: { spawned: 0, broken: 0, brokenLabels: {}, biggestBlast: 0, dominoesTipped: 0, longestThrow: 0, zoneHits: 0, underPar: 0, threeStars: 0, welds: 0, rocketFlight: 0, stormSurvived: 0 },
  featsEarned: new Set(),
  banner: null, // {text, sub, until}
  gravityMode: 0, // 0 normal, 1 moon, 2 heavy
  windUntil: 0,
  stormCheck: null,
  dropAnvilAt: null,
  mouse: { x: 0, y: 0, down: false },
  grab: null, // {body, ox, oy}
  glueFirst: null,
  crane: null,
  groundY: 0,
  charges: [], // pending demolition charges {x, y, at}
  rockets: [], // {body, until, startX, startY}
  keys: {},
};

let W = 0, H = 0;

function resize() {
  W = window.innerWidth; H = window.innerHeight;
  renderer.resize(W, H);
  game.groundY = H - 60;
  rebuildStatic();
}
window.addEventListener('resize', resize);

// ---- static yard: ground, walls, crane anchor ----------------------------

let groundBodies = [], leftWall = null, rightWall = null, anchorBody = null, craneBall = null;
let sceneryBodies = [];
const craneLinks = [];

function rebuildStatic() {
  for (const b of [...groundBodies, leftWall, rightWall, anchorBody, craneBall, ...craneLinks]) {
    if (b) removeBody(world, b);
  }
  craneLinks.length = 0;
  craneBall = null;
  groundBodies = [];
  sceneryBodies = [];
  // Ground: one slab, or two slabs with a chasm (bridge contract) and a
  // shallow pit floor below the gap so dropped parts can be recovered.
  const gap = game.groundGap;
  if (gap) {
    const left = makeBody({ shape: 'box', x: (gap.x0 - 200) / 2, y: game.groundY + 30, w: gap.x0 + 200, h: 60, isStatic: true, material: 'ground', color: '#4a3423', health: Infinity });
    const right = makeBody({ shape: 'box', x: (gap.x1 + W + 200) / 2, y: game.groundY + 30, w: W + 200 - gap.x1, h: 60, isStatic: true, material: 'ground', color: '#4a3423', health: Infinity });
    const pit = makeBody({ shape: 'box', x: (gap.x0 + gap.x1) / 2, y: H - 14, w: gap.x1 - gap.x0, h: 28, isStatic: true, material: 'ground', color: '#3a2a1c', health: Infinity });
    groundBodies = [left, right, pit];
  } else {
    groundBodies = [makeBody({ shape: 'box', x: W / 2, y: game.groundY + 30, w: W + 400, h: 60, isStatic: true, material: 'ground', color: '#4a3423', health: Infinity })];
  }
  for (const g of groundBodies) addBody(world, g);
  leftWall = makeBody({ shape: 'box', x: -30, y: H / 2, w: 60, h: H * 2, isStatic: true, isSensor: false, material: 'wall', color: '#0000', health: Infinity });
  rightWall = makeBody({ shape: 'box', x: W + 30, y: H / 2, w: 60, h: H * 2, isStatic: true, material: 'wall', color: '#0000', health: Infinity });
  anchorBody = makeBody({ shape: 'circle', x: game.crane ? game.crane.x : W * 0.5, y: 92, r: 6, isStatic: true, material: 'crane', color: '#0000', health: Infinity });
  addBody(world, leftWall); addBody(world, rightWall); addBody(world, anchorBody);
  sceneryBodies = [...groundBodies, leftWall, rightWall, anchorBody];
  buildCraneChain();
}

function buildCraneChain() {
  const crane = game.crane;
  let prev = anchorBody;
  for (let i = 0; i < 4; i++) {
    const link = makeBody({ shape: 'circle', x: crane.x, y: 92 + (i + 1) * 34, r: 7, density: 0.6, material: 'chain', color: '#3a2a4a', health: Infinity });
    addBody(world, link);
    addDistanceConstraint(world, prev, link, 34, 1);
    craneLinks.push(link);
    prev = link;
  }
  const ball = makeBody({ shape: 'circle', x: crane.x, y: 92 + 5 * 34, r: 26, density: 3.0, restitution: 0.25, friction: 0.4, material: 'bowling', color: '#8a7f74', health: Infinity, label: 'ball' });
  addBody(world, ball);
  addDistanceConstraint(world, prev, ball, 40, 1);
  crane.ball = ball;
  craneBall = ball;
  crane.links = craneLinks;
}

game.crane = { x: 640, ball: null, links: [] };

// Methods the screenshot stager (shots.js) and the debug handle call on
// the game object. Function declarations below are hoisted, so this is safe.
Object.assign(game, {
  spawnAt, clearYard, setContract, burst, explodeAt, windGust, fastForward,
  showBanner,
  weld: (a, b) => addWeldConstraint(world, a, b),
  pause: (p) => { game.paused = !!p; document.getElementById('btn-pause').textContent = game.paused ? 'Resume' : 'Pause'; },
});

// ---- spawning ---------------------------------------------------------------

export function spawnAt(id, x, y, angle = 0, opts = {}) {
  const def = spawnableById(id);
  if (!def) return null;
  const b = makeBody({
    shape: def.shape, x, y, angle,
    w: def.w, h: def.h, r: def.r,
    density: def.density, restitution: def.restitution, friction: def.friction,
    material: def.id, health: def.health, value: def.value, color: def.color,
    label: opts.label || '',
  });
  if (def.id === 'balloon') b.balloon = true;
  addBody(world, b);
  if (opts.countSpawned !== false) game.stats.spawned++;
  return b;
}

function spawnStarterYard() {
  // The default free-play yard: a tower, a bridge plank, dominoes, a barrel.
  // Starter parts do not count toward the player's builder feats.
  const c = { countSpawned: false };
  spawnAt('crate', 880, 560, 0, c);
  spawnAt('crate', 880, 502, 0, c);
  spawnAt('crate', 880, 444, 0, c);
  spawnAt('plank', 880, 400, 0, c);
  spawnAt('barrel', 700, 540, 0, c);
  spawnAt('bowling', 760, 520, 0, c);
  for (let i = 0; i < 5; i++) spawnAt('domino', 300 + i * 44, 632, 0, c);
  spawnAt('tire', 1150, 540, 0, c);
  spawnAt('balloon', 1080, 420, 0, c);
}

function clearYard() {
  clearDynamic(world);
  game.zones = [];
  game.particles = [];
  game.charges = [];
  game.rockets = [];
  game.contractTimer = 0;
  game.dropAnvilAt = null;
  game.stormCheck = null;
  game.grab = null;
  game.glueFirst = null;
  game.groundGap = null;
  rebuildStatic();
}

function addZone(name, x, y, w, h, label, color) {
  const z = { name, x, y, w, h, label: label || name.toUpperCase(), color: color || 'rgba(120, 255, 140, 0.18)' };
  game.zones.push(z);
  return z;
}

function addStaticBox(x, y, w, h) {
  const b = makeBody({ shape: 'box', x, y, w, h, isStatic: true, material: 'wall', color: '#6a4a2f', health: Infinity });
  addBody(world, b);
  return b;
}

// ---- contracts ---------------------------------------------------------------

function contractCtx() {
  return {
    world, game,
    spawn: (id, x, y, angle, opts) => spawnAt(id, x, y, angle, { ...opts, countSpawned: false }),
    addZone: (name, x, y, w, h) => addZone(name, x, y, w, h),
    addStaticBox,
    findLabel: (label) => world.bodies.find((b) => b.label === label && !b.broken),
    countLabel: (label, pred) => world.bodies.filter((b) => b.label === label && !b.broken && pred(b)).length,
    countMaterial: (mat, pred) => world.bodies.filter((b) => b.material === mat && !b.broken && pred(b)).length,
    inZone: (name, pred) => {
      const z = game.zones.find((zz) => zz.name === name);
      if (!z) return false;
      return world.bodies.some((b) => !b.broken && pred(b) && Math.abs(b.x - z.x) <= z.w / 2 && Math.abs(b.y - z.y) <= z.h / 2);
    },
  };
}

function setContract(id) {
  clearYard();
  game.mode = id ? 'contract' : 'sandbox';
  game.contract = id ? contractById(id) : null;
  game.contractTime = 0;
  game.stats.brokenLabels = {};
  if (game.contract) {
    const ctx = contractCtx();
    game.contract.build(ctx);
    if (ctx.contractTimer) game.contractTimer = ctx.contractTimer;
    if (ctx.dropAnvilAt) game.dropAnvilAt = ctx.dropAnvilAt;
    if (ctx.groundGap) { game.groundGap = ctx.groundGap; rebuildStatic(); }
    showBanner(game.contract.name, game.contract.desc);
  } else {
    spawnStarterYard();
  }
  updateContractPanel();
}

function completeContract() {
  const c = game.contract;
  if (!c || game.completedContracts.has(c.id)) return;
  const t = game.contractTime;
  const stars = t <= c.par ? 3 : t <= c.par * 1.5 ? 2 : 1;
  game.completedContracts.add(c.id);
  game.stars[c.id] = stars;
  game.salvage += c.reward;
  game.score += c.reward * 10 + stars * 50;
  if (stars === 3) game.stats.threeStars++;
  if (t <= c.par) game.stats.underPar++;
  playFanfare();
  showBanner('CONTRACT COMPLETE ' + '★'.repeat(stars), `${c.name} — +${c.reward} salvage, ${stars} star${stars > 1 ? 's' : ''}`);
  toast(`${c.name} complete! +${c.reward} salvage`);
  updateStats();
  updateContractPanel();
}

function failContract(reason) {
  showBanner('TIME UP', reason + ' — the yard resets to free play.');
  toast('Contract failed: ' + reason);
  setTimeout(() => { if (game.mode === 'contract') setContract(null); }, 1800);
}

// ---- particles, bursts, explosions ------------------------------------------

function burst(x, y, n, color) {
  for (let i = 0; i < n; i++) {
    const a = Math.random() * Math.PI * 2;
    const sp = 60 + Math.random() * 320;
    game.particles.push({
      x, y, vx: Math.cos(a) * sp, vy: Math.sin(a) * sp - 80,
      life: 0.5 + Math.random() * 0.7, maxLife: 1.2,
      size: 2 + Math.random() * 5, color: color || '#ffd27a',
    });
  }
}

function explodeAt(x, y, radius, power) {
  explode(world, x, y, radius, power);
  burst(x, y, 30, '#ff8a3c');
  burst(x, y, 16, '#ffd27a');
  burst(x, y, 10, '#5a5a66');
  const moved = world.bodies.filter((b) => !b.isStatic && Math.hypot(b.x - x, b.y - y) <= radius).length;
  game.stats.biggestBlast = Math.max(game.stats.biggestBlast, moved);
  playBoom();
}

function windGust(power) {
  world.wind = power;
  game.windUntil = game.time + 1.4;
  for (let i = 0; i < 24; i++) {
    game.particles.push({
      x: Math.random() * W, y: 100 + Math.random() * (H - 200),
      vx: power * 0.9, vy: (Math.random() - 0.5) * 40,
      life: 0.8, maxLife: 0.8, size: 2, color: '#7fd6c2',
    });
  }
  const standing = world.bodies.filter((b) => !b.isStatic && b.y < 560).length;
  if (standing >= 5) {
    game.stormCheck = { at: game.time + 2, need: 5 };
  }
}

function fastForward(steps) {
  for (let i = 0; i < steps; i++) stepWorld(world, 1 / 60);
  handleImpacts();
}

function showBanner(text, sub) {
  game.banner = { text, sub, until: game.time + 3.2 };
}

let toastTimer = null;
function toast(msg) {
  const el = document.getElementById('toast');
  el.textContent = msg;
  el.style.display = 'block';
  clearTimeout(toastTimer);
  toastTimer = setTimeout(() => { el.style.display = 'none'; }, 2600);
}

// ---- feats -------------------------------------------------------------------

function checkFeats() {
  if (!game.playerActed) return; // feats are for the player's actions, not the starter yard
  const ctx = { world, game, stats: game.stats };
  for (const f of FEATS) {
    if (game.featsEarned.has(f.id)) continue;
    let ok = false;
    try { ok = f.check(ctx); } catch { ok = false; }
    if (ok) {
      game.featsEarned.add(f.id);
      game.score += 25;
      playChime();
      toast('FEAT UNLOCKED — ' + f.name + ': ' + f.desc);
      updateStats();
    }
  }
}

// ---- impacts: breakage, salvage, sound --------------------------------------

function handleImpacts() {
  const impacts = world.impacts;
  if (impacts.length === 0) return;
  for (const imp of impacts) {
    const b = imp.body;
    if (!b) continue;
    if (imp.broke) {
      breakBody(b, imp.x, imp.y);
      continue;
    }
    if (imp.speed > 260) {
      if (b.material === 'glass') playGlass();
      else if (b.material === 'beam' || b.material === 'anvil' || b.material === 'bowling') playClank();
      else playThud(imp.speed);
      if (imp.speed > 500) burst(imp.x, imp.y, 6, '#c9a06a');
    }
  }
  world.impacts.length = 0;
}

function breakBody(b, x, y) {
  if (b.broken === 'handled') return;
  b.broken = 'handled';
  game.stats.broken++;
  if (b.label) game.stats.brokenLabels[b.label] = (game.stats.brokenLabels[b.label] || 0) + 1;
  game.salvage += b.value;
  game.score += b.value * 2;
  burst(x ?? b.x, y ?? b.y, 14, b.color);
  if (b.material === 'glass') playGlass();
  else if (b.material === 'tnt') { removeBody(world, b); explodeAt(b.x, b.y, 200, 22); updateStats(); return; }
  else playThud(700);
  // Crates and planks leave a couple of shards behind (unbreakable debris).
  if (b.material === 'crate' || b.material === 'plank') {
    for (let i = 0; i < 2; i++) {
      const s = spawnAt('plank', b.x + (Math.random() - 0.5) * 30, b.y - 10, Math.random() * 1.2, { countSpawned: false });
      if (s) { s.w = 40; s.h = 10; s.health = Infinity; s.maxHealth = Infinity; s.value = 0; s.vx = (Math.random() - 0.5) * 200; s.vy = -120; }
    }
  }
  removeBody(world, b);
  updateStats();
}

// ---- tools -------------------------------------------------------------------

function useToolAt(x, y) {
  ensureAudio();
  const t = game.tool;
  if (t === 'bomb') {
    if (!game.unlocked.has('bomb')) { toast('Demolition Charge costs 40 salvage — earn it first!'); return; }
    explodeAt(x, y, 210, 26);
    return;
  }
  if (t === 'wind') {
    if (!game.unlocked.has('wind')) { toast('Wind Gust costs 30 salvage — earn it first!'); return; }
    windGust(x < W / 2 ? -520 : 520);
    return;
  }
  if (t === 'erase') {
    const b = bodyAt(world, x, y);
    if (b) {
      const refund = Math.floor(b.value / 2);
      game.salvage += refund;
      removeBody(world, b);
      burst(x, y, 8, '#9a9aa8');
      toast('Scrapped for +' + refund + ' salvage');
      updateStats();
    }
    return;
  }
  if (t === 'glue') {
    if (!game.unlocked.has('glue')) { toast('Welding Glue costs 25 salvage — earn it first!'); return; }
    const b = bodyAt(world, x, y);
    if (!b) return;
    if (!game.glueFirst) { game.glueFirst = b; toast('Glue: first part picked — click a second part to weld'); return; }
    if (game.glueFirst === b) { game.glueFirst = null; return; }
    addWeldConstraint(world, game.glueFirst, b);
    game.stats.welds++;
    playClick();
    toast('Welded! ' + game.stats.welds + ' joints');
    game.glueFirst = null;
    return;
  }
  if (t === 'rocket') {
    if (!game.unlocked.has('rocket')) { toast('Rocket Thruster costs 60 salvage — earn it first!'); return; }
    const b = bodyAt(world, x, y);
    if (!b) return;
    b.rocket = { fx: 0, fy: -2600 };
    game.rockets.push({ body: b, until: game.time + 2.2, startX: b.x, startY: b.y });
    playPop();
    toast('Rocket strapped on!');
    return;
  }
  if (t === 'magnet') {
    if (!game.unlocked.has('magnet')) { toast('Crane Magnet costs 80 salvage — earn it first!'); return; }
    // Magnet is a hold tool: handled in the frame loop while mouse is down.
    return;
  }
  // grab / wreck: handled by the drag logic.
}

function applyGrab(dt) {
  const g = game.grab;
  if (!g) return;
  const b = g.body;
  const tx = game.mouse.x + g.ox, ty = game.mouse.y + g.oy;
  const kx = 0.09, damp = 0.86;
  b.vx = (b.vx * damp) + (tx - b.x) * kx * 60 * dt * 8;
  b.vy = (b.vy * damp) + (ty - b.y) * kx * 60 * dt * 8;
  b.av *= 0.9;
}

function applyMagnet() {
  if (game.tool !== 'magnet' || !game.mouse.down) return;
  for (const b of world.bodies) {
    if (b.isStatic || b.broken) continue;
    if (b.material !== 'beam' && b.material !== 'anvil' && b.material !== 'bowling' && b.material !== 'barrel') continue;
    const dx = game.mouse.x - b.x, dy = game.mouse.y - b.y;
    const d = Math.hypot(dx, dy);
    if (d > 380 || d < 1) continue;
    const f = 2600 * (1 - d / 380);
    b.vx += (dx / d) * f * 0.016;
    b.vy += (dy / d) * f * 0.016;
  }
}

function updateCrane(dt) {
  const crane = game.crane;
  const speed = 260 * dt;
  if (game.keys['a'] || game.keys['arrowleft']) crane.x -= speed;
  if (game.keys['d'] || game.keys['arrowright']) crane.x += speed;
  crane.x = Math.max(90, Math.min(W - 90, crane.x));
  if (anchorBody) { anchorBody.x = crane.x; }
  // Wrecking ball: dragging the mouse while the wreck tool is held swings it.
  if (game.tool === 'wreck' && game.mouse.down && crane.ball) {
    const b = crane.ball;
    b.vx += (game.mouse.x - b.x) * 0.9 * dt * 8;
    b.vy += (game.mouse.y - b.y) * 0.9 * dt * 8;
  }
}

// ---- input -------------------------------------------------------------------

function canvasPos(e) {
  const r = canvas.getBoundingClientRect();
  return { x: e.clientX - r.left, y: e.clientY - r.top };
}

canvas.addEventListener('pointerdown', (e) => {
  ensureAudio();
  game.playerActed = true;
  const p = canvasPos(e);
  game.mouse.x = p.x; game.mouse.y = p.y; game.mouse.down = true;
  canvas.setPointerCapture(e.pointerId);
  if (game.spawnId) {
    const b = spawnAt(game.spawnId, p.x, p.y, 0);
    if (b) playClick();
    return;
  }
  if (game.tool === 'grab') {
    const b = bodyAt(world, p.x, p.y);
    if (b) {
      game.grab = { body: b, ox: b.x - p.x, oy: b.y - p.y, startX: p.x, startY: p.y, sx: b.x, sy: b.y };
      b.vx *= 0.4; b.vy *= 0.4;
    }
    return;
  }
  useToolAt(p.x, p.y);
});

canvas.addEventListener('pointermove', (e) => {
  const p = canvasPos(e);
  game.mouse.x = p.x; game.mouse.y = p.y;
});

canvas.addEventListener('pointerup', (e) => {
  game.mouse.down = false;
  if (game.grab) {
    const g = game.grab;
    const dist = Math.hypot(g.body.x - g.sx, g.body.y - g.sy);
    game.stats.longestThrow = Math.max(game.stats.longestThrow, dist);
    game.grab = null;
  }
});

window.addEventListener('keydown', (e) => {
  const k = e.key.toLowerCase();
  game.keys[k] = true;
  game.playerActed = true;
  if (k === ' ') { e.preventDefault(); togglePause(); }
  else if (k === 'r') setContract(null);
  else if (k === 'g') cycleGravity();
  else if (k === 'w') windGust(Math.random() < 0.5 ? -520 : 520);
  else if (k >= '1' && k <= '9') selectToolByIndex(Number(k) - 1);
  else if (k === '0') selectToolByIndex(9);
  else if (k === 'escape') { game.spawnId = null; selectTool('grab'); }
});
window.addEventListener('keyup', (e) => { game.keys[e.key.toLowerCase()] = false; });

function cycleGravity() {
  game.gravityMode = (game.gravityMode + 1) % 3;
  const g = [1500, 600, 2600][game.gravityMode];
  world.gravity = g;
  toast(['Gravity: Earth', 'Gravity: Moon — floaty!', 'Gravity: Heavy — everything slams'][game.gravityMode]);
}

function togglePause() {
  game.paused = !game.paused;
  document.getElementById('btn-pause').textContent = game.paused ? 'Resume' : 'Pause';
}

// ---- toolbar & HUD -----------------------------------------------------------

function selectTool(id) {
  const tool = toolById(id);
  if (!tool) return;
  if (tool.cost > 0 && !game.unlocked.has(id)) {
    if (game.salvage >= tool.cost) {
      game.salvage -= tool.cost;
      game.unlocked.add(id);
      toast(tool.name + ' unlocked for ' + tool.cost + ' salvage!');
      playChime();
    } else {
      toast(tool.name + ' costs ' + tool.cost + ' salvage — you have ' + game.salvage);
      return;
    }
  }
  game.tool = id;
  game.spawnId = null;
  buildToolbar();
  updateStats();
}

function selectToolByIndex(i) {
  const all = [...TOOLS, ...SPAWNABLES.map((s) => ({ id: 'spawn:' + s.id, name: s.name }))];
  const entry = all[i];
  if (!entry) return;
  if (entry.id.startsWith('spawn:')) {
    game.spawnId = entry.id.slice(6);
    game.tool = 'spawn';
    buildToolbar();
  } else selectTool(entry.id);
}

function buildToolbar() {
  const tg = document.getElementById('tools-group');
  tg.innerHTML = '';
  for (const t of TOOLS) {
    const locked = t.cost > 0 && !game.unlocked.has(t.id);
    const btn = document.createElement('button');
    btn.className = 'tool' + (game.tool === t.id && !game.spawnId ? ' sel' : '') + (locked ? ' locked' : '');
    btn.innerHTML = `<span class="sw" style="background:${t.color}"></span><span>${t.name}</span>${locked ? `<span class="cost">${t.cost}₡</span>` : ''}`;
    btn.title = t.note;
    btn.addEventListener('click', () => selectTool(t.id));
    tg.appendChild(btn);
  }
  const sg = document.getElementById('spawn-group');
  sg.innerHTML = '';
  for (const s of SPAWNABLES) {
    const btn = document.createElement('button');
    btn.className = 'tool' + (game.spawnId === s.id ? ' sel' : '');
    btn.innerHTML = `<span class="sw" style="background:${s.color}"></span><span>${s.name}</span>`;
    btn.title = s.note;
    btn.addEventListener('click', () => { game.spawnId = s.id; game.tool = 'spawn'; buildToolbar(); playClick(); });
    sg.appendChild(btn);
  }
}

function updateStats() {
  document.getElementById('stat-salvage').textContent = game.salvage;
  document.getElementById('stat-score').textContent = game.score;
  document.getElementById('stat-contracts').textContent = game.completedContracts.size + '/9';
  document.getElementById('stat-feats').textContent = game.featsEarned.size + '/24';
  document.getElementById('stat-bodies').textContent = world.bodies.filter((b) => !b.isStatic).length;
}

function updateContractPanel() {
  const title = document.getElementById('contract-title');
  const desc = document.getElementById('contract-desc');
  const objs = document.getElementById('contract-objs');
  const stars = document.getElementById('contract-stars');
  const list = document.getElementById('contract-list');
  if (game.contract) {
    title.textContent = game.contract.name;
    desc.textContent = game.contract.desc;
    stars.textContent = '★'.repeat(game.stars[game.contract.id] || 0) + '☆'.repeat(3 - (game.stars[game.contract.id] || 0));
    objs.innerHTML = '';
    for (const o of game.contract.objectives) {
      const done = o.check(contractCtx());
      const div = document.createElement('div');
      div.className = 'obj' + (done ? ' done' : '');
      div.textContent = (done ? '✓ ' : '○ ') + o.text;
      objs.appendChild(div);
    }
  } else {
    title.textContent = 'Free Play';
    desc.textContent = 'Build, smash and experiment. Pick a contract to earn salvage.';
    objs.innerHTML = '';
    stars.textContent = '';
  }
  list.innerHTML = '';
  for (const c of CONTRACTS) {
    const done = game.completedContracts.has(c.id);
    const row = document.createElement('div');
    row.className = 'obj' + (done ? ' done' : '');
    row.style.cursor = 'pointer';
    row.textContent = (done ? '★'.repeat(game.stars[c.id] || 1) + ' ' : '○ ') + c.name + '  +' + c.reward + '₡';
    row.title = c.desc;
    row.addEventListener('click', () => setContract(c.id));
    list.appendChild(row);
  }
}

// ---- frame loop ----------------------------------------------------------------

let lastT = 0;
let hudTimer = 0;

function frame(t) {
  requestAnimationFrame(frame);
  const dt = Math.min(0.033, (t - lastT) / 1000 || 0.016);
  lastT = t;
  if (!game.paused) tick(dt);
  render();
}

function tick(dt) {
  game.time += dt;
  // Wind gust decays.
  if (game.windUntil && game.time > game.windUntil) { world.wind = 0; game.windUntil = 0; }
  // Storm survival check.
  if (game.stormCheck && game.time >= game.stormCheck.at) {
    const standing = world.bodies.filter((b) => !b.isStatic && b.y < 560).length;
    if (standing >= game.stormCheck.need) { game.stats.stormSurvived++; toast('Storm Rider: the stack held through the gust!'); }
    game.stormCheck = null;
  }
  // Timed anvil drop (Protect the Egg): relative to the contract clock.
  if (game.dropAnvilAt && game.contractTime >= game.dropAnvilAt.at) {
    const a = spawnAt('anvil', game.dropAnvilAt.x, 120, 0, { countSpawned: false });
    if (a) a.vy = 100;
    game.dropAnvilAt = null;
    playThud(800);
  }
  // Rocket flight tracking.
  for (const r of game.rockets) {
    if (game.time > r.until) { r.body.rocket = null; continue; }
    const flown = Math.hypot(r.body.x - r.startX, r.body.y - r.startY);
    game.stats.rocketFlight = Math.max(game.stats.rocketFlight, flown);
  }
  game.rockets = game.rockets.filter((r) => game.time <= r.until);
  // Charges.
  for (const c of game.charges) if (game.time >= c.at) explodeAt(c.x, c.y, 200, 24);
  game.charges = game.charges.filter((c) => game.time < c.at);

  updateCrane(dt);
  applyGrab(dt);
  applyMagnet();
  stepWorld(world, dt);
  handleImpacts();

  // Particles.
  for (const p of game.particles) {
    p.x += p.vx * dt; p.y += p.vy * dt;
    p.vy += 500 * dt; p.life -= dt;
  }
  game.particles = game.particles.filter((p) => p.life > 0);

  // Domino counting.
  game.stats.dominoesTipped = world.bodies.filter((b) => b.material === 'domino' && Math.abs(b.angle) > 0.9).length;

  // Contract progress.
  if (game.contract) {
    game.contractTime += dt;
    if (game.contractTimer > 0) {
      game.contractTimer -= dt;
      if (game.contractTimer <= 0) { failContract('Out of time on ' + game.contract.name); }
    }
    const ctx = contractCtx();
    const allDone = game.contract.objectives.every((o) => { try { return o.check(ctx); } catch { return false; } });
    if (allDone) completeContract();
    // Zone hits for the Bullseye feat.
    for (const z of game.zones) {
      if (world.bodies.some((b) => !b.isStatic && Math.abs(b.x - z.x) <= z.w / 2 && Math.abs(b.y - z.y) <= z.h / 2)) {
        if (!z.hit) { z.hit = true; game.stats.zoneHits++; }
      }
    }
  }
  checkFeats();

  hudTimer += dt;
  if (hudTimer > 0.25) { hudTimer = 0; updateStats(); if (game.contract) updateContractPanel(); }
}

function render() {
  const ctx = renderer.ctx;
  drawSky(ctx, W, H, game.time);
  drawGround(ctx, W, H, game.groundGap);
  for (const z of game.zones) drawZone(ctx, z);
  for (const b of world.bodies) {
    if (sceneryBodies.includes(b)) continue;
    if (b.material === 'chain') {
      ctx.fillStyle = b.color;
      ctx.beginPath(); ctx.arc(b.x, b.y, b.r, 0, Math.PI * 2); ctx.fill();
      continue;
    }
    if (b.material === 'wall' && b.isStatic) {
      ctx.fillStyle = b.color;
      ctx.fillRect(b.x - b.w / 2, b.y - b.h / 2, b.w, b.h);
      continue;
    }
    drawBody(ctx, b);
  }
  if (game.crane.ball) drawCrane(ctx, W, H, game.crane);
  drawParticles(ctx, game.particles);
  // Glue preview line.
  if (game.glueFirst) {
    ctx.save();
    ctx.strokeStyle = '#d6e86a'; ctx.setLineDash([4, 4]); ctx.lineWidth = 2;
    ctx.beginPath(); ctx.arc(game.glueFirst.x, game.glueFirst.y, 34, 0, Math.PI * 2); ctx.stroke();
    ctx.restore();
  }
  // Grab line.
  if (game.grab) drawAim(ctx, { x: game.mouse.x, y: game.mouse.y }, { x: game.grab.body.x, y: game.grab.body.y }, 'grab');
  // Banner.
  if (game.banner && game.time < game.banner.until) drawBanner(ctx, W, game.banner.text, game.banner.sub);
  // Contract timer.
  if (game.contract && game.contractTimer > 0) {
    ctx.save();
    ctx.fillStyle = game.contractTimer < 10 ? '#ff6a5a' : '#ffd27a';
    ctx.font = 'bold 20px "Trebuchet MS", sans-serif';
    ctx.textAlign = 'center';
    ctx.fillText('⏱ ' + Math.ceil(game.contractTimer) + 's', W / 2, 100);
    ctx.restore();
  }
  if (game.paused && !game.shotMode) {
    ctx.save();
    ctx.fillStyle = 'rgba(26, 15, 46, 0.6)';
    ctx.fillRect(0, 0, W, H);
    ctx.fillStyle = '#ffd27a';
    ctx.font = 'bold 34px "Trebuchet MS", sans-serif';
    ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
    ctx.fillText('PAUSED — press Space to resume', W / 2, H / 2);
    ctx.restore();
  }
}

// ---- top bar buttons -----------------------------------------------------------

document.getElementById('btn-sandbox').addEventListener('click', () => { setContract(null); playClick(); });
document.getElementById('btn-contracts').addEventListener('click', () => { setContract('topple-tower'); playClick(); });
document.getElementById('btn-reset').addEventListener('click', () => { setContract(game.contract ? game.contract.id : null); playClick(); });
document.getElementById('btn-pause').addEventListener('click', () => togglePause());

// ---- boot ----------------------------------------------------------------------

resize();
spawnStarterYard();
buildToolbar();
updateContractPanel();
updateStats();
showBanner('SUNSET SALVAGE YARD', '9 contracts · 24 tools & materials · 24 feats — pick a contract, or just smash things');
requestAnimationFrame(frame);

// Screenshot mode: ?shot=cover|build|collapse|storm
const shotName = new URLSearchParams(location.search).get('shot');
if (shotName) {
  setTimeout(() => { applyShot(game, shotName); render(); }, 300);
}

// Debug / playtest handle (used by the automated playthrough, never by play).
window.__yard = {
  game,
  spawnAt,
  explodeAt,
  windGust,
  clearYard,
  setContract,
  burst,
  fastForward,
  pause: (p) => { game.paused = !!p; },
  showBanner,
  state: () => ({
    bodies: world.bodies.filter((b) => !b.isStatic).length,
    salvage: game.salvage,
    score: game.score,
    contracts: game.completedContracts.size,
    feats: game.featsEarned.size,
    stats: { ...game.stats },
    time: game.time,
  }),
};




