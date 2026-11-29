// physics.js — a small original 2D rigid-body engine for the Salvage Yard.
// Circles and oriented boxes, gravity, friction, restitution, distance
// constraints (rope / chain / crane cable), weld constraints (glue), and
// radial explosions. No libraries: plain arithmetic, sequential impulses.
export const GRAVITY = 1500; // px / s^2, yard scale

let nextBodyId = 1;
let nextConstraintId = 1;

export function makeBody(opts) {
  const b = {
    id: nextBodyId++,
    shape: opts.shape || 'box', // 'box' | 'circle'
    x: opts.x || 0, y: opts.y || 0,
    vx: opts.vx || 0, vy: opts.vy || 0,
    angle: opts.angle || 0, av: opts.av || 0,
    w: opts.w || 40, h: opts.h || 40, r: opts.r || 20,
    density: opts.density ?? 1,
    restitution: opts.restitution ?? 0.15,
    friction: opts.friction ?? 0.5,
    material: opts.material || 'wood',
    label: opts.label || '',
    isStatic: !!opts.isStatic,
    isSensor: !!opts.isSensor,
    health: opts.health ?? 100,
    maxHealth: opts.health ?? 100,
    broken: false,
    color: opts.color || '#c98f4e',
    stroke: opts.stroke || 'rgba(0,0,0,0.35)',
    value: opts.value ?? 5, // salvage value when destroyed
    pinned: !!opts.pinned,
    balloon: false,
    magnet: false,
    rocket: null, // {fx, fy} thrust while active
    userData: opts.userData || null,
    sleep: 0,
  };
  computeMass(b);
  return b;
}

export function computeMass(b) {
  if (b.isStatic || b.pinned) { b.mass = Infinity; b.invMass = 0; b.inertia = Infinity; b.invInertia = 0; return; }
  const area = b.shape === 'circle' ? Math.PI * b.r * b.r : b.w * b.h;
  b.mass = Math.max(0.05, (area / 1600) * b.density);
  b.invMass = 1 / b.mass;
  if (b.shape === 'circle') b.inertia = 0.5 * b.mass * b.r * b.r;
  else b.inertia = (b.mass * (b.w * b.w + b.h * b.h)) / 12;
  b.invInertia = 1 / b.inertia;
}

export function makeWorld() {
  return {
    bodies: [],
    constraints: [], // {id, type:'distance'|'weld', a, b, ...}
    gravity: GRAVITY,
    wind: 0, // horizontal wind accel, px/s^2
    time: 0,
    impacts: [], // {body, speed, x, y} collected during step for damage/sound
    explosions: [], // {x, y, radius, power} pending
  };
}

export function addBody(world, body) { world.bodies.push(body); return body; }

export function removeBody(world, body) {
  const i = world.bodies.indexOf(body);
  if (i >= 0) world.bodies.splice(i, 1);
  world.constraints = world.constraints.filter((c) => c.a !== body && c.b !== body);
}

export function addDistanceConstraint(world, a, b, restLength, stiffness) {
  const c = { id: nextConstraintId++, type: 'distance', a, b, rest: restLength, stiffness: stiffness ?? 1 };
  world.constraints.push(c);
  return c;
}

// A weld holds two bodies at a fixed relative offset and angle (glue).
export function addWeldConstraint(world, a, b) {
  const dx = b.x - a.x, dy = b.y - a.y;
  const c = {
    id: nextConstraintId++, type: 'weld', a, b,
    ox: dx, oy: dy, da: b.angle - a.angle, stiffness: 1,
  };
  world.constraints.push(c);
  return c;
}

export function explode(world, x, y, radius, power) {
  world.explosions.push({ x, y, radius, power });
}

const SUBSTEPS = 3;

export function stepWorld(world, dt) {
  world.time += dt;
  world.impacts.length = 0;
  const h = dt / SUBSTEPS;
  for (let s = 0; s < SUBSTEPS; s++) {
    applyForces(world, h);
    integrate(world, h);
    solveConstraints(world, 3);
    detectAndSolveCollisions(world, h);
  }
  // Explosions apply after the substeps so the impulse is one clean event.
  for (const e of world.explosions) applyExplosion(world, e);
  world.explosions.length = 0;
}

function applyForces(world, h) {
  // A balloon welded to a load lifts the load: each balloon hands its
  // buoyancy to its weld partners, so two balloons barely hold a crate
  // and four lift it briskly.
  for (const c of world.constraints) {
    if (c.type !== 'weld') continue;
    const bl = c.a.balloon ? c.a : (c.b.balloon ? c.b : null);
    if (!bl) continue;
    const other = bl === c.a ? c.b : c.a;
    if (other.invMass === 0) continue;
    // Lift only up to a gentle rise speed: the load floats, it never rockets.
    if (other.vy > -300) other.vy -= world.gravity * 0.55 * h;
  }
  for (const b of world.bodies) {
    if (b.invMass === 0) continue;
    b.vy += world.gravity * h;
    b.vx += world.wind * h;
    if (b.balloon) {
      // Balloons float up, but gently: a capped rise speed so a welded load
      // can follow, and a soft ceiling so they stay in the yard's sky.
      b.vy -= world.gravity * 1.55 * h;
      if (b.vy < -260) b.vy = -260;
      if (b.y < 60 && b.vy < 0) b.vy = 0;
    }
    if (b.rocket) { b.vx += b.rocket.fx * h; b.vy += b.rocket.fy * h; }
    if (b.magnet) { /* magnet pull is applied by the game, not the engine */ }
    // Mild air drag so stacks settle and chaos stays fair.
    b.vx *= (1 - 0.08 * h);
    b.vy *= (1 - 0.02 * h);
    b.av *= (1 - 0.25 * h);
  }
}

function integrate(world, h) {
  for (const b of world.bodies) {
    if (b.invMass === 0) continue;
    b.x += b.vx * h;
    b.y += b.vy * h;
    b.angle += b.av * h;
  }
}

function solveConstraints(world, iterations) {
  for (let it = 0; it < iterations; it++) {
    for (const c of world.constraints) {
      if (c.type === 'distance') solveDistance(c);
      else if (c.type === 'weld') solveWeld(c);
    }
  }
}

function solveDistance(c) {
  const { a, b } = c;
  const dx = b.x - a.x, dy = b.y - a.y;
  const dist = Math.hypot(dx, dy) || 0.0001;
  const diff = (dist - c.rest) / dist;
  const w = a.invMass + b.invMass;
  if (w === 0) return;
  const corr = diff * c.stiffness;
  a.x += dx * corr * (a.invMass / w);
  a.y += dy * corr * (a.invMass / w);
  b.x -= dx * corr * (b.invMass / w);
  b.y -= dy * corr * (b.invMass / w);
}

function solveWeld(c) {
  const { a, b } = c;
  // Hold b at a's frame: target position = a + rotated offset, target angle.
  // Both bodies move toward the target, weighted by inverse mass, so a
  // balloon welded to a crate can actually lift it.
  const cos = Math.cos(a.angle), sin = Math.sin(a.angle);
  const tx = a.x + c.ox * cos - c.oy * sin;
  const ty = a.y + c.ox * sin + c.oy * cos;
  const ta = a.angle + c.da;
  const w = a.invMass + b.invMass;
  if (w === 0) return;
  const k = 0.5 * c.stiffness;
  let ex = tx - b.x, ey = ty - b.y;
  // Clamp the per-iteration correction so a weld never yanks a body
  // violently (a balloon glued to a grounded crate must lift it, not snap it).
  const el = Math.hypot(ex, ey);
  if (el > 8) { ex *= 8 / el; ey *= 8 / el; }
  a.x -= ex * k * (a.invMass / w);
  a.y -= ey * k * (a.invMass / w);
  b.x += ex * k * (b.invMass / w);
  b.y += ey * k * (b.invMass / w);
  let da = ta - b.angle;
  while (da > Math.PI) da -= 2 * Math.PI;
  while (da < -Math.PI) da += 2 * Math.PI;
  const wi = a.invInertia + b.invInertia;
  if (wi > 0) {
    a.angle -= da * k * (a.invInertia / wi);
    b.angle += da * k * (b.invInertia / wi);
  }
}

function applyExplosion(world, e) {
  for (const b of world.bodies) {
    if (b.invMass === 0) continue;
    const dx = b.x - e.x, dy = b.y - e.y;
    const d = Math.hypot(dx, dy);
    if (d > e.radius) continue;
    const fall = 1 - d / e.radius;
    const imp = e.power * fall;
    const nx = d > 0.001 ? dx / d : 0, ny = d > 0.001 ? dy / d : -1;
    b.vx += nx * imp * b.invMass * 60;
    b.vy += ny * imp * b.invMass * 60 - imp * 0.4;
    b.av += (Math.random() - 0.5) * imp * 0.02;
    // Cap the blast kick: tiny shards must not inherit absurd speeds.
    const sp = Math.hypot(b.vx, b.vy);
    if (sp > 1500) { b.vx *= 1500 / sp; b.vy *= 1500 / sp; }
    damageBody(world, b, imp * 4.0, e.x, e.y);
  }
}

export function damageBody(world, body, amount, x, y) {
  if (body.invMass === 0 || body.health === Infinity) return;
  body.health -= amount;
  if (body.health <= 0 && !body.broken) {
    body.broken = true;
    world.impacts.push({ body, speed: amount, x: x ?? body.x, y: y ?? body.y, broke: true });
  }
}

// ---- collision detection -------------------------------------------------

function boxCorners(b) {
  const c = Math.cos(b.angle), s = Math.sin(b.angle);
  const hw = b.w / 2, hh = b.h / 2;
  return [
    { x: b.x + (-hw * c - -hh * s), y: b.y + (-hw * s + -hh * c) },
    { x: b.x + (hw * c - -hh * s), y: b.y + (hw * s + -hh * c) },
    { x: b.x + (hw * c - hh * s), y: b.y + (hw * s + hh * c) },
    { x: b.x + (-hw * c - hh * s), y: b.y + (-hw * s + hh * c) },
  ];
}

function project(corners, ax, ay) {
  let min = Infinity, max = -Infinity;
  for (const p of corners) {
    const d = p.x * ax + p.y * ay;
    if (d < min) min = d;
    if (d > max) max = d;
  }
  return { min, max };
}

// Returns {nx, ny, depth} or null. Normal points from a to b.
function collideCircleCircle(a, b) {
  const dx = b.x - a.x, dy = b.y - a.y;
  const dist = Math.hypot(dx, dy);
  const minDist = a.r + b.r;
  if (dist >= minDist || dist === 0) return null;
  return { nx: dx / dist, ny: dy / dist, depth: minDist - dist };
}

function collideCircleBox(circle, box) {
  const c = Math.cos(-box.angle), s = Math.sin(-box.angle);
  const dx = circle.x - box.x, dy = circle.y - box.y;
  const lx = dx * c - dy * s, ly = dx * s + dy * c; // circle in box frame
  const qx = Math.max(-box.w / 2, Math.min(box.w / 2, lx));
  const qy = Math.max(-box.h / 2, Math.min(box.h / 2, ly));
  const ddx = lx - qx, ddy = ly - qy;
  const distSq = ddx * ddx + ddy * ddy;
  if (distSq > circle.r * circle.r) return null;
  let nx, ny, depth;
  if (distSq > 0.0001) {
    const dist = Math.sqrt(distSq);
    // Back to world frame: normal from box toward circle.
    const wnx = (ddx / dist) * c + (ddy / dist) * s;
    const wny = -(ddx / dist) * s + (ddy / dist) * c;
    nx = wnx; ny = wny; depth = circle.r - dist;
  } else {
    // Circle centre inside the box: push out along the smallest axis.
    const px = box.w / 2 - Math.abs(lx), py = box.h / 2 - Math.abs(ly);
    if (px < py) { nx = lx >= 0 ? 1 : -1; ny = 0; depth = circle.r + px; }
    else { nx = 0; ny = ly >= 0 ? 1 : -1; depth = circle.r + py; }
    const wnx = nx * c + ny * s, wny = -nx * s + ny * c;
    nx = wnx; ny = wny;
  }
  return { nx, ny, depth };
}

function collideBoxBox(a, b) {
  const ca = boxCorners(a), cb = boxCorners(b);
  const axes = [];
  for (const box of [a, b]) {
    const c = Math.cos(box.angle), s = Math.sin(box.angle);
    axes.push({ x: c, y: s });
    axes.push({ x: -s, y: c });
  }
  let minOverlap = Infinity, best = null;
  for (const ax of axes) {
    const pa = project(ca, ax.x, ax.y), pb = project(cb, ax.x, ax.y);
    const overlap = Math.min(pa.max, pb.max) - Math.max(pa.min, pb.min);
    if (overlap <= 0) return null;
    if (overlap < minOverlap) { minOverlap = overlap; best = ax; }
  }
  // Orient the normal from a toward b.
  let nx = best.x, ny = best.y;
  if ((b.x - a.x) * nx + (b.y - a.y) * ny < 0) { nx = -nx; ny = -ny; }
  return { nx, ny, depth: minOverlap };
}

function collide(a, b) {
  if (a.shape === 'circle' && b.shape === 'circle') return collideCircleCircle(a, b);
  if (a.shape === 'circle' && b.shape === 'box') {
    const r = collideCircleBox(a, b);
    return r ? { nx: -r.nx, ny: -r.ny, depth: r.depth } : null; // normal a->b
  }
  if (a.shape === 'box' && b.shape === 'circle') return collideCircleBox(b, a);
  return collideBoxBox(a, b);
}

// ---- solver ---------------------------------------------------------------

function bodyRadius(b) {
  return b.shape === 'circle' ? b.r : Math.hypot(b.w, b.h) / 2;
}

function detectAndSolveCollisions(world, h) {
  const bodies = world.bodies;
  const contacts = [];
  for (let i = 0; i < bodies.length; i++) {
    const a = bodies[i];
    for (let j = i + 1; j < bodies.length; j++) {
      const b = bodies[j];
      if (a.invMass === 0 && b.invMass === 0) continue;
      if (a.isSensor || b.isSensor) continue;
      // Cheap broadphase: bounding circles.
      const dx = b.x - a.x, dy = b.y - a.y;
      const rr = bodyRadius(a) + bodyRadius(b);
      if (dx * dx + dy * dy > rr * rr) continue;
      const c = collide(a, b);
      if (c) contacts.push({ a, b, nx: c.nx, ny: c.ny, depth: c.depth });
    }
  }
  // Positional correction first so deep overlaps never tunnel.
  for (const ct of contacts) {
    const w = ct.a.invMass + ct.b.invMass;
    if (w === 0) continue;
    const slop = 0.5, percent = 0.7;
    const corr = Math.max(ct.depth - slop, 0) * percent / w;
    ct.a.x -= ct.nx * corr * ct.a.invMass;
    ct.a.y -= ct.ny * corr * ct.a.invMass;
    ct.b.x += ct.nx * corr * ct.b.invMass;
    ct.b.y += ct.ny * corr * ct.b.invMass;
  }
  // Sequential impulses, a few passes for stable stacks.
  for (let it = 0; it < 4; it++) {
    for (const ct of contacts) solveContact(world, ct, h);
  }
}

function solveContact(world, ct, h) {
  const { a, b, nx, ny } = ct;
  const w = a.invMass + b.invMass;
  if (w === 0) return;
  const rvx = b.vx - a.vx, rvy = b.vy - a.vy;
  const vn = rvx * nx + rvy * ny;
  if (vn < 0) {
    const e = Math.min(a.restitution, b.restitution);
    const j = -(1 + e) * vn / w;
    const ix = j * nx, iy = j * ny;
    a.vx -= ix * a.invMass; a.vy -= iy * a.invMass;
    b.vx += ix * b.invMass; b.vy += iy * b.invMass;
    // Tall thin bodies tip when shoved sideways: friction at the base turns
    // a horizontal push into rotation (this engine has no contact torque).
    const jx = j * nx;
    const tipK = 0.0016;
    if (a.shape === 'box' && a.h > a.w * 2 && a.invMass > 0) a.av -= jx * tipK * Math.min(3, a.h / a.w);
    if (b.shape === 'box' && b.h > b.w * 2 && b.invMass > 0) b.av += jx * tipK * Math.min(3, b.h / b.w);
    const impactSpeed = -vn;
    if (impactSpeed > 260) {
      world.impacts.push({ body: impactSpeed > 0 ? b : a, speed: impactSpeed, x: (a.x + b.x) / 2, y: (a.y + b.y) / 2, broke: false });
      if (impactSpeed > 850) {
        damageBody(world, a, (impactSpeed - 850) * 0.06, (a.x + b.x) / 2, (a.y + b.y) / 2);
        damageBody(world, b, (impactSpeed - 850) * 0.06, (a.x + b.x) / 2, (a.y + b.y) / 2);
      }
    }
    // Domino tip assist: a hard horizontal hit topples a domino in the
    // push direction, so chains actually run instead of sliding.
    if (impactSpeed > 120) {
      const s = Math.sign(nx) || 1;
      if (a.material === 'domino' && Math.abs(a.av) < 1.5) a.av -= 1.8 * s;
      if (b.material === 'domino' && Math.abs(b.av) < 1.5) b.av += 1.8 * s;
    }
  }
  // Domino tip transfer: a spinning domino topples any domino it touches,
  // on any contact, so the chain runs even at low impact speed.
  if (Math.abs(a.av) > 0.8 && b.material === 'domino' && Math.abs(b.av) < 1.5) b.av += 2.2 * Math.sign(a.av);
  if (Math.abs(b.av) > 0.8 && a.material === 'domino' && Math.abs(a.av) < 1.5) a.av += 2.2 * Math.sign(b.av);
  // Coulomb friction along the tangent.
  const tx = -ny, ty = nx;
  const rvx2 = b.vx - a.vx, rvy2 = b.vy - a.vy;
  const vt = rvx2 * tx + rvy2 * ty;
  const mu = Math.sqrt(a.friction * b.friction);
  const jt = Math.max(-mu * Math.abs(vn), Math.min(mu * Math.abs(vn), -vt / w));
  const jx = jt * tx, jy = jt * ty;
  a.vx -= jx * a.invMass; a.vy -= jy * a.invMass;
  b.vx += jx * b.invMass; b.vy += jy * b.invMass;
  // Spin from friction: rough torque so boxes tumble instead of sliding flat.
  const spin = jt * 0.0012;
  a.av -= spin * (a.invMass > 0 ? 1 : 0);
  b.av += spin * (b.invMass > 0 ? 1 : 0);
}

// ---- queries ---------------------------------------------------------------

export function bodyAt(world, x, y) {
  for (let i = world.bodies.length - 1; i >= 0; i--) {
    const b = world.bodies[i];
    if (b.isStatic || b.isSensor) continue;
    if (b.shape === 'circle') {
      if (Math.hypot(x - b.x, y - b.y) <= b.r) return b;
    } else {
      const c = Math.cos(-b.angle), s = Math.sin(-b.angle);
      const dx = x - b.x, dy = y - b.y;
      const lx = dx * c - dy * s, ly = dx * s + dy * c;
      if (Math.abs(lx) <= b.w / 2 && Math.abs(ly) <= b.h / 2) return b;
    }
  }
  return null;
}

export function bodiesInRadius(world, x, y, r) {
  return world.bodies.filter((b) => !b.isStatic && Math.hypot(b.x - x, b.y - y) <= r + bodyRadius(b));
}

export function clearDynamic(world) {
  world.bodies = world.bodies.filter((b) => b.isStatic || b.isSensor);
  world.constraints = [];
}



