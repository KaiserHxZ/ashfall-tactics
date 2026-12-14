// The battlefield of the Ashen Ford: a 12x9 grid where every tile has a terrain
// type that shapes movement cost and defensive cover. The map is hand-authored
// so the river, bridge, woods and high ground create real tactical choices.

export const COLS = 12;
export const ROWS = 9;
export const TILE = 60;
export const BOARD_X = 32;
export const BOARD_Y = 100;

// Terrain catalogue: moveCost is spent from a unit's movement points,
// defense is subtracted from incoming physical damage, avoid is a dodge bonus.
export const TERRAIN = {
  '.': { name: 'Ashen Plain', moveCost: 1, defense: 0, avoid: 0 },
  'r': { name: 'Old Road',    moveCost: 1, defense: 0, avoid: 0 },
  'f': { name: 'Cinderwood',  moveCost: 2, defense: 2, avoid: 15 },
  'h': { name: 'Ember Hill',  moveCost: 2, defense: 1, avoid: 10 },
  'w': { name: 'Greywater',   moveCost: 99, defense: 0, avoid: 0 },
  'b': { name: 'Stone Bridge', moveCost: 1, defense: 0, avoid: 0 },
  'u': { name: 'Broken Ruin', moveCost: 2, defense: 3, avoid: 10 },
};

// Rows run north (enemy side) to south (player side). The river splits the map;
// the bridge at column 5-6 and the shallow ford of ruins are the crossings.
const MAP_ROWS = [
  '..f....hh.f.',
  '.f...ww...f.',
  '....uww..h..',
  '.h..fww.f...',
  'rrrrrbb..f..',
  '..f..ww...h.',
  '.h...ww.u.f.',
  '..f..ww....f',
  '....f....h..',
];

export function terrainAt(x, y) {
  if (x < 0 || y < 0 || x >= COLS || y >= ROWS) return null;
  return TERRAIN[MAP_ROWS[y][x]];
}

export function terrainCodeAt(x, y) {
  if (x < 0 || y < 0 || x >= COLS || y >= ROWS) return null;
  return MAP_ROWS[y][x];
}

export function isPassable(x, y) {
  const t = terrainAt(x, y);
  return t !== null && t.moveCost < 99;
}

export function tileCenter(x, y) {
  return { px: BOARD_X + x * TILE + TILE / 2, py: BOARD_Y + y * TILE + TILE / 2 };
}

export function tileFromPixel(px, py) {
  const x = Math.floor((px - BOARD_X) / TILE);
  const y = Math.floor((py - BOARD_Y) / TILE);
  if (x < 0 || y < 0 || x >= COLS || y >= ROWS) return null;
  return { x, y };
}

export function manhattan(ax, ay, bx, by) {
  return Math.abs(ax - bx) + Math.abs(ay - by);
}

// Deterministic per-tile hash so decorative speckles never shimmer between frames.
export function tileHash(x, y, salt = 0) {
  let h = (x * 374761393 + y * 668265263 + salt * 2246822519) >>> 0;
  h = (h ^ (h >> 13)) >>> 0;
  h = Math.imul(h, 1274126177) >>> 0;
  return ((h ^ (h >> 16)) >>> 0) / 4294967295;
}
