// materials.js — every tool and spawnable in the yard. 24 entries total:
// 8 tools + 16 spawnable materials/props. Each spawnable names its body
// shape, size, density, bounciness, health and salvage value, so the
// toolbar, the dossier and the physics all read one table.
export const SPAWNABLES = [
  { id: 'crate', name: 'Wood Crate', shape: 'box', w: 56, h: 56, density: 0.9, restitution: 0.1, friction: 0.6, health: 100, value: 6, color: '#c98f4e', note: 'Sturdy, stackable' },
  { id: 'plank', name: 'Wood Plank', shape: 'box', w: 120, h: 16, density: 0.7, restitution: 0.1, friction: 0.6, health: 50, value: 4, color: '#d9a75f', note: 'Bridge & ramp builder' },
  { id: 'beam', name: 'Steel Beam', shape: 'box', w: 150, h: 20, density: 2.4, restitution: 0.05, friction: 0.4, health: 400, value: 12, color: '#7d8aa0', note: 'Heavy, magnet loves it' },
  { id: 'brick', name: 'Brick', shape: 'box', w: 52, h: 26, density: 1.8, restitution: 0.05, friction: 0.7, health: 90, value: 3, color: '#a5503c', note: 'Wall filler' },
  { id: 'glass', name: 'Glass Pane', shape: 'box', w: 70, h: 8, density: 0.5, restitution: 0.05, friction: 0.2, health: 25, value: 5, color: '#a8d8e8', note: 'Shatters at a touch' },
  { id: 'barrel', name: 'Oil Barrel', shape: 'circle', r: 30, density: 1.1, restitution: 0.35, friction: 0.4, health: 100, value: 8, color: '#3f6d4e', note: 'Rolls away downhill' },
  { id: 'tire', name: 'Tire', shape: 'circle', r: 34, density: 0.8, restitution: 0.55, friction: 0.8, health: 160, value: 6, color: '#2b2b30', note: 'Bouncy, high grip' },
  { id: 'rball', name: 'Rubber Ball', shape: 'circle', r: 24, density: 0.6, restitution: 0.85, friction: 0.3, health: 80, value: 4, color: '#e84a5f', note: 'Very bouncy' },
  { id: 'bowling', name: 'Bowling Ball', shape: 'circle', r: 30, density: 3.2, restitution: 0.1, friction: 0.3, health: 500, value: 15, color: '#22222e', note: 'Wrecking ball, pocket size' },
  { id: 'anvil', name: 'Anvil', shape: 'box', w: 64, h: 40, density: 4.0, restitution: 0.02, friction: 0.7, health: 900, value: 20, color: '#4a4a58', note: 'The final word in weight' },
  { id: 'boulder', name: 'Boulder', shape: 'circle', r: 42, density: 2.6, restitution: 0.08, friction: 0.6, health: 600, value: 14, color: '#8a7f74', note: 'Rolls, crushes, stays' },
  { id: 'domino', name: 'Domino', shape: 'box', w: 16, h: 56, density: 0.8, restitution: 0.1, friction: 0.4, health: 40, value: 2, color: '#f2ead8', note: 'Tips, taps, topples' },
  { id: 'tnt', name: 'TNT Crate', shape: 'box', w: 46, h: 46, density: 0.9, restitution: 0.1, friction: 0.6, health: 30, value: 10, color: '#c0392b', note: 'Explodes when smashed' },
  { id: 'balloon', name: 'Balloon', shape: 'circle', r: 26, density: 0.15, restitution: 0.4, friction: 0.2, health: 30, value: 5, color: '#e86a92', note: 'Floats up, lifts loads' },
  { id: 'sandbag', name: 'Sandbag', shape: 'box', w: 60, h: 30, density: 1.6, restitution: 0.02, friction: 0.9, health: 200, value: 5, color: '#b59a6a', note: 'Dead weight anchor' },
  { id: 'seesaw', name: 'Seesaw Plank', shape: 'box', w: 170, h: 14, density: 0.8, restitution: 0.15, friction: 0.5, health: 70, value: 7, color: '#e0b25f', note: 'Catapult a friend' },
];

// 8 tools. cost is the salvage price to unlock (0 = owned from the start).
export const TOOLS = [
  { id: 'grab', name: 'Grabber Hand', cost: 0, color: '#ffd27a', note: 'Drag, lift & throw anything' },
  { id: 'wreck', name: 'Wrecking Ball', cost: 0, color: '#8a7f74', note: 'Swing the crane ball' },
  { id: 'bomb', name: 'Demolition Charge', cost: 40, color: '#c0392b', note: 'Click to plant, boom' },
  { id: 'rocket', name: 'Rocket Thruster', cost: 60, color: '#e86a3a', note: 'Strap on, watch it fly' },
  { id: 'magnet', name: 'Crane Magnet', cost: 80, color: '#5a7fd6', note: 'Pulls steel to the cursor' },
  { id: 'wind', name: 'Wind Gust', cost: 30, color: '#7fd6c2', note: 'Blow the yard sideways' },
  { id: 'glue', name: 'Welding Glue', cost: 25, color: '#d6e86a', note: 'Weld two parts together' },
  { id: 'erase', name: 'Scrap Eraser', cost: 0, color: '#9a9aa8', note: 'Remove a part, refund half' },
];

export const TOOL_COUNT = TOOLS.length;
export const SPAWN_COUNT = SPAWNABLES.length;
export const CATALOG_COUNT = TOOL_COUNT + SPAWN_COUNT; // 24

export function spawnableById(id) {
  return SPAWNABLES.find((s) => s.id === id) || null;
}

export function toolById(id) {
  return TOOLS.find((t) => t.id === id) || null;
}

// Starting salvage and the unlock curve: tools open as the player earns.
export const STARTING_SALVAGE = 0;
export const UNLOCK_ORDER = ['bomb', 'wind', 'glue', 'rocket', 'magnet'];

