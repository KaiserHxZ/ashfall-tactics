// The two warbands. Every unit has a distinct battlefield role: frontline steel,
// ranged pressure, magic that ignores armour, and a cleric who keeps the line
// alive. Stats are tuned so positioning and terrain matter more than raw numbers.

import { tileCenter } from './board.js';

let nextId = 1;

function makeUnit(def) {
  const c = tileCenter(def.x, def.y);
  return {
    id: nextId++,
    name: def.name,
    role: def.role,
    faction: def.faction,           // 'player' | 'enemy'
    x: def.x, y: def.y,
    px: c.px, py: c.py,             // animated pixel position
    hp: def.hp, maxHp: def.hp,
    atk: def.atk, def: def.def, res: def.res,
    move: def.move,
    minRange: def.minRange, maxRange: def.maxRange,
    weapon: def.weapon,
    magic: !!def.magic,
    healer: !!def.healer,
    healPower: def.healPower || 0,
    cloak: def.cloak, trim: def.trim, skin: def.skin || '#e8b98d',
    blurb: def.blurb,
    acted: false,
    flash: 0,                        // hit-flash timer for rendering
  };
}

export function createPlayerParty() {
  nextId = 1;
  return [
    makeUnit({ name: 'Ser Aldric', role: 'Knight', faction: 'player', x: 4, y: 7,
      hp: 34, atk: 11, def: 7, res: 2, move: 4, minRange: 1, maxRange: 1,
      weapon: 'Oathblade', cloak: '#2e5aa8', trim: '#d9b45b',
      blurb: 'Armoured anchor of the line. Shrugs off blades, fears hexes.' }),
    makeUnit({ name: 'Wren', role: 'Archer', faction: 'player', x: 2, y: 8,
      hp: 22, atk: 10, def: 3, res: 3, move: 5, minRange: 2, maxRange: 3,
      weapon: 'Yew Longbow', cloak: '#2f7d4f', trim: '#e6d29a',
      blurb: 'Looses arrows over the river. Cannot shoot point-blank.' }),
    makeUnit({ name: 'Maelis', role: 'Pyromancer', faction: 'player', x: 6, y: 8,
      hp: 20, atk: 12, def: 2, res: 6, move: 4, minRange: 1, maxRange: 2,
      weapon: 'Cinder Tome', magic: true, cloak: '#8e2f5c', trim: '#ffb35c',
      blurb: 'Fire that melts armour. Keep her behind the shield wall.' }),
    makeUnit({ name: 'Brother Fen', role: 'Cleric', faction: 'player', x: 5, y: 8,
      hp: 23, atk: 6, def: 3, res: 7, move: 4, minRange: 1, maxRange: 2,
      weapon: 'Dawn Mace', healer: true, healPower: 12, cloak: '#e8e0cc', trim: '#c9a227',
      blurb: 'Mends wounds from two tiles away. The party breathes through him.' }),
    makeUnit({ name: 'Kaia', role: 'Lancer', faction: 'player', x: 7, y: 7,
      hp: 27, atk: 10, def: 4, res: 3, move: 6, minRange: 1, maxRange: 1,
      weapon: 'Ashwood Lance', cloak: '#1f7a7d', trim: '#f2e3b3',
      blurb: 'Fastest feet on the field. Flanks, finishes, falls back.' }),
  ];
}

export function createEnemyWarband() {
  return [
    makeUnit({ name: 'Ghorza', role: 'Brute', faction: 'enemy', x: 7, y: 1,
      hp: 38, atk: 12, def: 5, res: 1, move: 4, minRange: 1, maxRange: 1,
      weapon: 'Riveted Maul', cloak: '#7a2e22', trim: '#3a3a3a', skin: '#c98a5e',
      blurb: 'A wall of scarred muscle holding the far bank.' }),
    makeUnit({ name: 'Skrit', role: 'Raider', faction: 'enemy', x: 3, y: 2,
      hp: 24, atk: 9, def: 3, res: 2, move: 6, minRange: 1, maxRange: 1,
      weapon: 'Notched Axe', cloak: '#5c4a2a', trim: '#b08948', skin: '#d9a06b',
      blurb: 'Quick and cruel; hunts whoever strays from the pack.' }),
    makeUnit({ name: 'Vex', role: 'Raider', faction: 'enemy', x: 9, y: 2,
      hp: 24, atk: 9, def: 3, res: 2, move: 6, minRange: 1, maxRange: 1,
      weapon: 'Hooked Blade', cloak: '#4a3a5c', trim: '#9a7fc0', skin: '#e0b48c',
      blurb: 'Circles through the cinderwood looking for a soft target.' }),
    makeUnit({ name: 'Mother Sable', role: 'Hexer', faction: 'enemy', x: 7, y: 0,
      hp: 20, atk: 11, def: 2, res: 6, move: 4, minRange: 1, maxRange: 2,
      weapon: 'Grave Hex', magic: true, cloak: '#2b2340', trim: '#b48ce0', skin: '#d8c8b0',
      blurb: 'Her curses ignore armour. Silence her early.' }),
    makeUnit({ name: 'Pell', role: 'Slinger', faction: 'enemy', x: 4, y: 1,
      hp: 21, atk: 8, def: 2, res: 3, move: 5, minRange: 2, maxRange: 3,
      weapon: 'Lead Sling', cloak: '#6b5a33', trim: '#d6c27a', skin: '#c98a5e',
      blurb: 'Hurls lead shot from behind the brute.' }),
    makeUnit({ name: 'The Pale Hound', role: 'Wraith', faction: 'enemy', x: 10, y: 0,
      hp: 26, atk: 10, def: 4, res: 5, move: 5, minRange: 1, maxRange: 1,
      weapon: 'Grave Claws', cloak: '#39424e', trim: '#a8c8d8', skin: '#cfd8dc',
      blurb: 'It does not bleed. It does not tire. It hunts.' }),
  ];
}

export function livingUnits(units, faction) {
  return units.filter(u => u.hp > 0 && (!faction || u.faction === faction));
}

export function unitAt(units, x, y) {
  return units.find(u => u.hp > 0 && u.x === x && u.y === y) || null;
}
