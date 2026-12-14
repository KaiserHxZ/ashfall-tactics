// Movement ranges, attack ranges and damage maths. Reachable tiles come from a
// Dijkstra flood that respects terrain cost and cannot pass through enemies;
// damage folds in armour, resistance, terrain cover, dodge and critical hits.

import { COLS, ROWS, terrainAt, isPassable, manhattan } from './board.js';
import { unitAt } from './units.js';

const key = (x, y) => x + ',' + y;

// Every tile `unit` can end its move on this turn, with the path to get there.
export function reachableTiles(unit, units) {
  const dist = new Map([[key(unit.x, unit.y), 0]]);
  const parent = new Map();
  const queue = [{ x: unit.x, y: unit.y, cost: 0 }];
  while (queue.length) {
    queue.sort((a, b) => a.cost - b.cost);
    const cur = queue.shift();
    if (cur.cost > dist.get(key(cur.x, cur.y))) continue;
    for (const [dx, dy] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) {
      const nx = cur.x + dx, ny = cur.y + dy;
      if (!isPassable(nx, ny)) continue;
      const blocker = unitAt(units, nx, ny);
      if (blocker && blocker.faction !== unit.faction) continue; // enemies bar the way
      const next = cur.cost + terrainAt(nx, ny).moveCost;
      if (next > unit.move) continue;
      if (next < (dist.get(key(nx, ny)) ?? Infinity)) {
        dist.set(key(nx, ny), next);
        parent.set(key(nx, ny), cur);
        queue.push({ x: nx, y: ny, cost: next });
      }
    }
  }
  const tiles = [];
  for (const [k, cost] of dist) {
    const [x, y] = k.split(',').map(Number);
    const occupant = unitAt(units, x, y);
    if (occupant && occupant !== unit) continue; // may pass allies, not stop on them
    const path = [];
    let step = { x, y };
    while (step) { path.unshift(step); step = parent.get(key(step.x, step.y)); }
    tiles.push({ x, y, cost, path });
  }
  return tiles;
}

// Tiles a unit could strike from a given square (its weapon's range band).
export function attackTilesFrom(unit, fromX, fromY) {
  const tiles = [];
  for (let y = 0; y < ROWS; y++) {
    for (let x = 0; x < COLS; x++) {
      const d = manhattan(fromX, fromY, x, y);
      if (d >= unit.minRange && d <= unit.maxRange) tiles.push({ x, y });
    }
  }
  return tiles;
}

// Union of attack tiles over every reachable square — the danger/attack overlay.
export function attackTilesAfterMove(unit, units) {
  const seen = new Set();
  const tiles = [];
  for (const spot of reachableTiles(unit, units)) {
    for (const t of attackTilesFrom(unit, spot.x, spot.y)) {
      if (!seen.has(key(t.x, t.y))) { seen.add(key(t.x, t.y)); tiles.push(t); }
    }
  }
  return tiles;
}

export function canStrike(attacker, defender, fromX = attacker.x, fromY = attacker.y) {
  const d = manhattan(fromX, fromY, defender.x, defender.y);
  return d >= attacker.minRange && d <= attacker.maxRange;
}

export function forecastDamage(attacker, defender) {
  const ground = terrainAt(defender.x, defender.y);
  const guard = attacker.magic ? defender.res : defender.def + ground.defense;
  const base = Math.max(1, attacker.atk - guard);
  const hitChance = Math.max(55, 95 - ground.avoid);
  return { base, hitChance, critChance: 10, terrainName: ground.name, terrainDefense: ground.defense };
}

// Resolves one strike. Returns an event describing what happened for the log
// and the floating combat text; mutates defender.hp.
export function resolveStrike(attacker, defender, rng = Math.random) {
  const f = forecastDamage(attacker, defender);
  if (rng() * 100 >= f.hitChance) {
    return { kind: 'miss', attacker, defender, amount: 0, text: 'MISS' };
  }
  const crit = rng() * 100 < f.critChance;
  const variance = Math.floor(rng() * 3) - 1; // -1..+1 keeps fights readable
  const amount = Math.max(1, Math.round(f.base * (crit ? 1.6 : 1)) + variance);
  defender.hp = Math.max(0, defender.hp - amount);
  defender.flash = 1;
  return {
    kind: crit ? 'crit' : 'hit', attacker, defender, amount,
    text: (crit ? 'CRIT ' : '') + '-' + amount,
    killed: defender.hp <= 0,
  };
}

export function resolveHeal(cleric, ally) {
  const amount = Math.min(cleric.healPower, ally.maxHp - ally.hp);
  ally.hp += amount;
  return { kind: 'heal', attacker: cleric, defender: ally, amount, text: '+' + amount };
}
