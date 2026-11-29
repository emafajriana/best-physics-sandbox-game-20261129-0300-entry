// contracts.js — 9 demolition contracts. Each builds a scene in the yard and
// lists objectives the game checks every frame. Completing one pays salvage
// and stars (1-3 by speed / parts used); all 9 finished is the yard's
// "Golden Hard Hat". Checks receive ctx: {world, game, stats}.
export const CONTRACTS = [
  {
    id: 'topple-tower',
    name: '1 · Topple the Tower',
    desc: 'A six-crate tower guards the east wall. Knock every crate below the red line — or flat onto the ground.',
    reward: 60,
    build(ctx) {
      const { world, spawn } = ctx;
      for (let i = 0; i < 6; i++) spawn('crate', 980, 560 - i * 58, 0, { label: 'tower' });
      spawn('barrel', 700, 540, 0);
      spawn('bowling', 620, 520, 0);
    },
    objectives: [
      { id: 'fallen', text: 'All 6 tower crates down or destroyed', check: (ctx) => ctx.countLabel('tower', (b) => b.y > 500) + (ctx.game.stats.brokenLabels['tower'] || 0) >= 6 },
    ],
    par: 45,
  },
  {
    id: 'bridge-gap',
    name: '2 · Bridge the Gap',
    desc: 'A 260px chasm splits the yard. Span it with planks and beams, then roll the barrel across to the green pad.',
    reward: 80,
    build(ctx) {
      const { spawn, world } = ctx;
      // A real chasm in the ground: the yard's floor splits here, with a
      // shallow pit floor below, so the barrel cannot just roll across.
      ctx.groundGap = { x0: 560, x1: 820 };
      spawn('barrel', 380, 520, 0);
      spawn('plank', 380, 430, 0);
      spawn('plank', 460, 430, 0);
      spawn('beam', 540, 430, 0);
      // Green landing pad marker (sensor).
      ctx.addZone('pad', 900, 630, 120, 40);
    },
    objectives: [
      { id: 'crossed', text: 'Barrel resting on the green pad', check: (ctx) => ctx.inZone('pad', (b) => b.material === 'barrel') },
    ],
    par: 75,
  },
  {
    id: 'protect-egg',
    name: '3 · Protect the Egg',
    desc: 'An anvil drops from the crane in 8 seconds. Build a shelter over the glass egg so it survives the hit.',
    reward: 90,
    build(ctx) {
      const { spawn } = ctx;
      spawn('glass', 640, 585, 0, { label: 'egg' });
      spawn('plank', 500, 560, 0);
      spawn('plank', 500, 500, 0);
      spawn('crate', 420, 560, 0);
      spawn('crate', 420, 500, 0);
      ctx.dropAnvilAt = { x: 640, at: 8 };
    },
    objectives: [
      { id: 'survived', text: 'Egg intact after the anvil lands', check: (ctx) => ctx.game.contractTime > 10 && ctx.findLabel('egg') && !ctx.findLabel('egg').broken },
      { id: 'anvil-down', text: 'Anvil has landed', check: (ctx) => ctx.game.contractTime > 8.5 },
    ],
    par: 60,
  },
  {
    id: 'domino-run',
    name: '4 · Domino Run',
    desc: 'Eight dominoes stand in a row, then a ramp, then the brass bell. Tip the first and ring the bell.',
    reward: 70,
    build(ctx) {
      const { spawn } = ctx;
      for (let i = 0; i < 8; i++) spawn('domino', 300 + i * 44, 632, 0);
      spawn('plank', 700, 520, -0.5);
      spawn('rball', 660, 480, 0, { label: 'bellball' });
      ctx.addZone('bell', 820, 600, 70, 60);
    },
    objectives: [
      { id: 'tipped', text: 'At least 6 dominoes tipped over', check: (ctx) => ctx.countMaterial('domino', (b) => Math.abs(b.angle) > 0.9) >= 6 },
      { id: 'bell', text: 'Ball in the bell zone', check: (ctx) => ctx.inZone('bell', (b) => b.label === 'bellball') },
    ],
    par: 60,
  },
  {
    id: 'balloon-lift',
    name: '5 · Balloon Lift',
    desc: 'A crate must reach the high scaffold (y < 260). Glue balloons to it — each balloon lifts, too many pop the load.',
    reward: 100,
    build(ctx) {
      const { spawn } = ctx;
      // The lift happens on the west side, clear of the crane at x=640,
      // so the balloons and their load never tangle in its chain.
      spawn('crate', 400, 560, 0, { label: 'lift' });
      spawn('balloon', 260, 500, 0);
      spawn('balloon', 260, 440, 0);
      spawn('balloon', 540, 500, 0);
      spawn('balloon', 540, 440, 0);
      ctx.addZone('scaffold', 400, 200, 220, 90);
    },
    objectives: [
      { id: 'lifted', text: 'Crate floating above the scaffold line', check: (ctx) => { const b = ctx.findLabel('lift'); return b && b.y < 260; } },
    ],
    par: 90,
  },
  {
    id: 'clear-yard',
    name: '6 · Clear the Yard',
    desc: 'Ten marked crates and barrels must be destroyed in 60 seconds. Charges, bowling balls, anvils — your call.',
    reward: 110,
    build(ctx) {
      const { spawn } = ctx;
      const spots = [[420, 560], [500, 560], [580, 560], [660, 560], [740, 560], [820, 560], [460, 500], [620, 500], [780, 500], [700, 440]];
      for (const [x, y] of spots) spawn(Math.random() < 0.5 ? 'crate' : 'barrel', x, y, 0, { label: 'target' });
      ctx.contractTimer = 60;
    },
    objectives: [
      { id: 'cleared', text: 'All 10 marked targets destroyed', check: (ctx) => ctx.countLabel('target', () => true) === 0 },
    ],
    par: 60,
  },
  {
    id: 'stack-ten',
    name: '7 · Stack Ten High',
    desc: 'Stack ten crates or bricks so the top one sits above y = 180. Gravity is not on your side. Glue helps.',
    reward: 100,
    build(ctx) {
      const { spawn } = ctx;
      for (let i = 0; i < 4; i++) spawn('crate', 420 + i * 70, 560, 0);
      for (let i = 0; i < 3; i++) spawn('brick', 450 + i * 60, 500, 0);
      spawn('crate', 900, 560, 0);
      spawn('crate', 970, 560, 0);
      spawn('crate', 1040, 560, 0);
    },
    objectives: [
      { id: 'tall', text: 'A stack reaching above y = 180', check: (ctx) => ctx.world.bodies.some((b) => !b.isStatic && b.y < 180 && Math.abs(b.vx) + Math.abs(b.vy) < 40) },
      { id: 'ten-up', text: 'Ten parts stacked above the ground', check: (ctx) => ctx.world.bodies.filter((b) => !b.isStatic && b.y < 560).length >= 10 },
    ],
    par: 120,
  },
  {
    id: 'precision-drop',
    name: '8 · Precision Drop',
    desc: 'Drop the bowling ball from the crane into the bucket. No pushing it along the ground — it must fall in.',
    reward: 90,
    build(ctx) {
      const { spawn } = ctx;
      spawn('bowling', 640, 220, 0, { label: 'dropball' });
      // Bucket: two walls + floor (static).
      ctx.addStaticBox(880, 560, 16, 90);
      ctx.addStaticBox(1000, 560, 16, 90);
      ctx.addStaticBox(940, 600, 136, 16);
      ctx.addZone('bucket', 940, 570, 110, 70);
    },
    objectives: [
      { id: 'dropped', text: 'Bowling ball inside the bucket', check: (ctx) => ctx.inZone('bucket', (b) => b.label === 'dropball') },
    ],
    par: 45,
  },
  {
    id: 'wrecking-crew',
    name: '9 · Wrecking Crew',
    desc: 'The old warehouse: two storeys of crates, beams and glass. Flatten everything below y = 480 before the clock runs out.',
    reward: 150,
    build(ctx) {
      const { spawn } = ctx;
      for (let row = 0; row < 3; row++) {
        for (let col = 0; col < 5; col++) {
          spawn(row === 2 ? 'glass' : 'crate', 520 + col * 62, 560 - row * 58, 0, { label: 'warehouse' });
        }
      }
      spawn('beam', 640, 380, 0, { label: 'warehouse' });
      spawn('beam', 760, 380, 0, { label: 'warehouse' });
      spawn('bowling', 420, 500, 0);
      ctx.contractTimer = 90;
    },
    objectives: [
      { id: 'flattened', text: 'Warehouse flattened below y = 480', check: (ctx) => ctx.countLabel('warehouse', (b) => b.y < 480) === 0 },
    ],
    par: 90,
  },
];

export const CONTRACT_COUNT = CONTRACTS.length; // 9

export function contractById(id) {
  return CONTRACTS.find((c) => c.id === id) || null;
}

