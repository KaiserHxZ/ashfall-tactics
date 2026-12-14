// The enemy warband's brain. Each foe scores every square it can reach: a square
// that lets it strike a vulnerable target wins; otherwise it advances on the
// nearest hero, preferring cover. Fragile casters keep their distance.

import { terrainAt, manhattan } from './board.js';
import { reachableTiles, canStrike, forecastDamage } from './combat.js';
import { livingUnits } from './units.js';

function targetValue(foe, hero) {
  const f = forecastDamage(foe, hero);
  let value = f.base * 2;
  if (f.base >= hero.hp) value += 60;          // a killing blow is priceless
  if (hero.healer) value += 14;                // cut off the party's lifeline
  if (hero.magic) value += 8;                  // mages fold under pressure
  value += (hero.maxHp - hero.hp) * 0.6;       // finish the wounded
  return value;
}

export function planEnemyAction(foe, units) {
  const heroes = livingUnits(units, 'player');
  if (!heroes.length) return null;
  const spots = reachableTiles(foe, units);
  let best = null;

  for (const spot of spots) {
    const cover = terrainAt(spot.x, spot.y).defense * 2 + terrainAt(spot.x, spot.y).avoid * 0.1;
    for (const hero of heroes) {
      if (canStrike(foe, hero, spot.x, spot.y)) {
        // Ranged foes are punished if a hero can counter from that square.
        const counterRisk = canStrike(hero, foe, hero.x, hero.y) &&
          manhattan(spot.x, spot.y, hero.x, hero.y) <= hero.maxRange ? 6 : 0;
        const score = 100 + targetValue(foe, hero) + cover - counterRisk - spot.cost * 0.2;
        if (!best || score > best.score) best = { score, spot, target: hero };
      }
    }
    // No strike from here: value closing distance, but casters hang back.
    const nearest = Math.min(...heroes.map(h => manhattan(spot.x, spot.y, h.x, h.y)));
    const idealGap = foe.maxRange >= 2 ? 3 : 1;
    const approach = -Math.abs(nearest - idealGap) * 4 + cover - spot.cost * 0.2;
    if (!best || approach > best.score) best = { score: approach, spot, target: null };
  }
  return best;
}

// Order foes so the brute leads and the hexer strikes after the line is engaged.
export function enemyTurnOrder(units) {
  const weight = { Brute: 0, Raider: 1, Wraith: 2, Slinger: 3, Hexer: 4 };
  return livingUnits(units, 'enemy')
    .sort((a, b) => (weight[a.role] ?? 2) - (weight[b.role] ?? 2));
}
