// feats.js — 24 feats (achievements). Each names a moment in the yard and a
// check over ctx {world, game, stats, events}. The game awards them once,
// toasts them, and counts them in the top bar.
export const FEATS = [
  { id: 'first-brick', name: 'First Brick', desc: 'Spawn your first part.', check: (c) => c.stats.spawned >= 1 },
  { id: 'builder-10', name: 'Apprentice Builder', desc: 'Spawn 10 parts in one yard.', check: (c) => c.stats.spawned >= 10 },
  { id: 'builder-50', name: 'Master Builder', desc: 'Spawn 50 parts in one yard.', check: (c) => c.stats.spawned >= 50 },
  { id: 'first-break', name: 'First Crack', desc: 'Break your first part.', check: (c) => c.stats.broken >= 1 },
  { id: 'demolition-10', name: 'Demolition Crew', desc: 'Break 10 parts in one yard.', check: (c) => c.stats.broken >= 10 },
  { id: 'demolition-25', name: 'Wrecking Legend', desc: 'Break 25 parts in one yard.', check: (c) => c.stats.broken >= 25 },
  { id: 'big-bang', name: 'Big Bang', desc: 'Detonate a charge that moves 8+ parts at once.', check: (c) => c.stats.biggestBlast >= 8 },
  { id: 'chain-5', name: 'Domino Chain', desc: 'Tip 5 dominoes in one run.', check: (c) => c.stats.dominoesTipped >= 5 },
  { id: 'sky-high', name: 'Sky High', desc: 'Get any part above y = 150.', check: (c) => c.world.bodies.some((b) => !b.isStatic && b.y < 150) },
  { id: 'stack-5', name: 'Steady Hands', desc: 'Stack 5 parts above the ground at once.', check: (c) => c.world.bodies.filter((b) => !b.isStatic && b.y < 560).length >= 5 },
  { id: 'stack-10', name: 'Tower Engineer', desc: 'Stack 10 parts above the ground at once.', check: (c) => c.world.bodies.filter((b) => !b.isStatic && b.y < 560).length >= 10 },
  { id: 'long-throw', name: 'Long Throw', desc: 'Throw a part further than 500px.', check: (c) => c.stats.longestThrow >= 500 },
  { id: 'bullseye', name: 'Bullseye', desc: 'Land a part inside a marked zone.', check: (c) => c.stats.zoneHits >= 1 },
  { id: 'salvage-100', name: 'Scrap Dealer', desc: 'Hold 100 salvage at once.', check: (c) => c.game.salvage >= 100 },
  { id: 'salvage-500', name: 'Salvage Tycoon', desc: 'Hold 500 salvage at once.', check: (c) => c.game.salvage >= 500 },
  { id: 'contract-1', name: 'First Contract', desc: 'Complete any demolition contract.', check: (c) => c.game.completedContracts.size >= 1 },
  { id: 'contract-3', name: 'Triple Threat', desc: 'Complete 3 contracts.', check: (c) => c.game.completedContracts.size >= 3 },
  { id: 'contract-5', name: 'Yard Veteran', desc: 'Complete 5 contracts.', check: (c) => c.game.completedContracts.size >= 5 },
  { id: 'contract-9', name: 'Golden Hard Hat', desc: 'Complete all 9 contracts.', check: (c) => c.game.completedContracts.size >= 9 },
  { id: 'speedy', name: 'Speedy Demolition', desc: 'Finish a contract under its par time.', check: (c) => c.stats.underPar >= 1 },
  { id: 'three-stars', name: 'Three-Star Crew', desc: 'Earn 3 stars on any contract.', check: (c) => c.stats.threeStars >= 1 },
  { id: 'glue-master', name: 'Glue Master', desc: 'Weld 5 joints in one yard.', check: (c) => c.stats.welds >= 5 },
  { id: 'rocket-rider', name: 'Rocket Rider', desc: 'Launch a part with a rocket and watch it fly 400px.', check: (c) => c.stats.rocketFlight >= 400 },
  { id: 'storm-rider', name: 'Storm Rider', desc: 'Survive a wind gust with a stack still standing.', check: (c) => c.stats.stormSurvived >= 1 },
];

export const FEAT_COUNT = FEATS.length; // 24

export function featById(id) {
  return FEATS.find((f) => f.id === id) || null;
}
