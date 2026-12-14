// All drawing: shaded terrain tiles, hand-drawn unit sprites (cloak, hood or
// helm, weapon, faction ring), range overlays, the command panel with unit
// cards and combat log, phase banners and end screens. Pure canvas, no assets.

import { COLS, ROWS, TILE, BOARD_X, BOARD_Y, terrainCodeAt, terrainAt, tileHash } from './board.js';

export const PANEL_X = 776;
export const PANEL_W = 472;

const INK = '#f3e9d2';
const GOLD = '#d9b45b';
const MUTED = '#b8a888';

function roundRect(ctx, x, y, w, h, r) {
  ctx.beginPath();
  ctx.moveTo(x + r, y);
  ctx.arcTo(x + w, y, x + w, y + h, r);
  ctx.arcTo(x + w, y + h, x, y + h, r);
  ctx.arcTo(x, y + h, x, y, r);
  ctx.arcTo(x, y, x + w, y, r);
  ctx.closePath();
}

function panelBox(ctx, x, y, w, h, fill = 'rgba(32,25,18,0.92)') {
  ctx.save();
  ctx.shadowColor = 'rgba(0,0,0,0.55)';
  ctx.shadowBlur = 14; ctx.shadowOffsetY = 4;
  roundRect(ctx, x, y, w, h, 10);
  ctx.fillStyle = fill; ctx.fill();
  ctx.shadowBlur = 0; ctx.shadowOffsetY = 0;
  ctx.strokeStyle = 'rgba(217,180,91,0.45)'; ctx.lineWidth = 1.2; ctx.stroke();
  roundRect(ctx, x + 4, y + 4, w - 8, h - 8, 7);
  ctx.strokeStyle = 'rgba(217,180,91,0.16)'; ctx.stroke();
  ctx.restore();
}

// ---------------------------------------------------------------- terrain
const TILE_COLORS = {
  '.': ['#7d8f57', '#71834d'],
  'r': ['#a98f63', '#9d8358'],
  'f': ['#4d6b3c', '#435f34'],
  'h': ['#9a8a5e', '#8d7d52'],
  'w': ['#2e6d8e', '#28637f'],
  'b': ['#8d8578', '#7f7768'],
  'u': ['#7c7a68', '#6f6d5c'],
};

function drawTile(ctx, x, y, time) {
  const code = terrainCodeAt(x, y);
  const px = BOARD_X + x * TILE, py = BOARD_Y + y * TILE;
  const [light, dark] = TILE_COLORS[code];
  const grad = ctx.createLinearGradient(px, py, px + TILE, py + TILE);
  grad.addColorStop(0, light); grad.addColorStop(1, dark);
  ctx.fillStyle = grad;
  ctx.fillRect(px, py, TILE, TILE);

  // deterministic ground texture
  for (let i = 0; i < 7; i++) {
    const sx = px + 5 + tileHash(x, y, i) * (TILE - 10);
    const sy = py + 5 + tileHash(x, y, i + 40) * (TILE - 10);
    ctx.fillStyle = tileHash(x, y, i + 80) > 0.5 ? 'rgba(255,246,214,0.10)' : 'rgba(20,26,12,0.13)';
    ctx.beginPath(); ctx.ellipse(sx, sy, 3.4, 1.8, tileHash(x, y, i + 9) * 3, 0, Math.PI * 2); ctx.fill();
  }
  // drifting ash motes over the whole field
  const ash = tileHash(x, y, 200);
  if (ash > 0.55) {
    const ax = px + ((ash * 997 + time * 0.008) % TILE);
    const ay = py + ((ash * 613 + time * 0.014) % TILE);
    ctx.fillStyle = 'rgba(240,230,210,0.35)';
    ctx.beginPath(); ctx.arc(ax, ay, 1.3, 0, Math.PI * 2); ctx.fill();
  }

  if (code === 'f') drawCinderwood(ctx, px, py, x, y);
  else if (code === 'h') drawHill(ctx, px, py);
  else if (code === 'w') drawWater(ctx, px, py, x, y, time);
  else if (code === 'b') drawBridge(ctx, px, py);
  else if (code === 'u') drawRuin(ctx, px, py, x, y);
  else if (code === 'r') drawRoad(ctx, px, py, x, y);

  ctx.strokeStyle = 'rgba(24,20,12,0.28)';
  ctx.lineWidth = 1;
  ctx.strokeRect(px + 0.5, py + 0.5, TILE - 1, TILE - 1);
}

function drawPine(ctx, cx, cy, s, tone) {
  ctx.fillStyle = '#4a3520';
  ctx.fillRect(cx - 1.6 * s, cy + 6 * s, 3.2 * s, 6 * s);
  for (let i = 0; i < 3; i++) {
    const w = (15 - i * 3.6) * s, top = cy - (16 - i * 7) * s, bot = cy + (8 - i * 7) * s;
    ctx.fillStyle = tone[i];
    ctx.beginPath();
    ctx.moveTo(cx, top); ctx.lineTo(cx + w / 2, bot); ctx.lineTo(cx - w / 2, bot);
    ctx.closePath(); ctx.fill();
  }
  ctx.fillStyle = 'rgba(255,150,70,0.5)';
  ctx.beginPath(); ctx.arc(cx, cy - 15 * s, 1.5 * s, 0, Math.PI * 2); ctx.fill();
}

function drawCinderwood(ctx, px, py, x, y) {
  const tones = ['#2c4a26', '#35592c', '#406b34'];
  drawPine(ctx, px + 16 + tileHash(x, y, 1) * 6, py + 30, 1.05, tones);
  drawPine(ctx, px + 42, py + 24 + tileHash(x, y, 2) * 8, 0.85, tones);
  drawPine(ctx, px + 30, py + 46, 0.7, tones);
}

function drawHill(ctx, px, py) {
  ctx.fillStyle = 'rgba(90,72,40,0.55)';
  ctx.beginPath();
  ctx.moveTo(px + 4, py + TILE - 6);
  ctx.quadraticCurveTo(px + TILE / 2, py + 2, px + TILE - 4, py + TILE - 6);
  ctx.closePath(); ctx.fill();
  ctx.strokeStyle = 'rgba(255,240,200,0.35)'; ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.moveTo(px + 14, py + TILE - 14);
  ctx.quadraticCurveTo(px + TILE / 2, py + 12, px + TILE - 16, py + TILE - 16);
  ctx.stroke();
  ctx.fillStyle = 'rgba(70,56,32,0.8)';
  ctx.beginPath(); ctx.ellipse(px + 20, py + 44, 5, 3, 0.4, 0, Math.PI * 2); ctx.fill();
  ctx.beginPath(); ctx.ellipse(px + 44, py + 40, 4, 2.6, -0.3, 0, Math.PI * 2); ctx.fill();
}

function drawWater(ctx, px, py, x, y, time) {
  const grad = ctx.createLinearGradient(px, py, px, py + TILE);
  grad.addColorStop(0, '#35809f'); grad.addColorStop(1, '#1f5570');
  ctx.fillStyle = grad; ctx.fillRect(px, py, TILE, TILE);
  ctx.strokeStyle = 'rgba(190,230,245,0.5)'; ctx.lineWidth = 1.6;
  for (let i = 0; i < 3; i++) {
    const wy = py + 14 + i * 17 + Math.sin(time * 0.002 + x * 1.7 + i * 2.1) * 2;
    ctx.beginPath();
    for (let s = 0; s <= TILE; s += 6) {
      const yy = wy + Math.sin((s + time * 0.03 + y * 40) * 0.22) * 1.8;
      s === 0 ? ctx.moveTo(px + s, yy) : ctx.lineTo(px + s, yy);
    }
    ctx.stroke();
  }
  ctx.fillStyle = 'rgba(220,245,255,0.25)';
  ctx.fillRect(px + 8 + tileHash(x, y, 5) * 30, py + 8, 12, 2);
}

function drawBridge(ctx, px, py) {
  ctx.fillStyle = '#6d5a40'; ctx.fillRect(px, py, TILE, TILE);
  for (let i = 0; i < 5; i++) {
    ctx.fillStyle = i % 2 ? '#7d6849' : '#86714f';
    ctx.fillRect(px, py + i * 12, TILE, 11);
    ctx.fillStyle = 'rgba(30,20,10,0.5)';
    ctx.fillRect(px + 4, py + i * 12 + 4, 2.4, 2.4);
    ctx.fillRect(px + TILE - 7, py + i * 12 + 4, 2.4, 2.4);
  }
  ctx.fillStyle = '#54432c';
  ctx.fillRect(px, py, TILE, 5); ctx.fillRect(px, py + TILE - 5, TILE, 5);
}

function drawRuin(ctx, px, py, x, y) {
  ctx.fillStyle = 'rgba(60,58,48,0.35)';
  ctx.beginPath(); ctx.ellipse(px + 30, py + 46, 24, 8, 0, 0, Math.PI * 2); ctx.fill();
  const blocks = [[10, 26, 15, 22], [27, 16, 13, 32], [42, 30, 12, 18]];
  for (const [bx, by, bw, bh] of blocks) {
    ctx.fillStyle = '#9b968a'; ctx.fillRect(px + bx, py + by, bw, bh);
    ctx.fillStyle = '#b3aea0'; ctx.fillRect(px + bx, py + by, bw, 4);
    ctx.fillStyle = 'rgba(40,38,30,0.45)'; ctx.fillRect(px + bx + bw - 3, py + by, 3, bh);
  }
  ctx.strokeStyle = 'rgba(50,48,40,0.6)'; ctx.lineWidth = 1;
  ctx.beginPath();
  ctx.moveTo(px + 14, py + 30); ctx.lineTo(px + 20, py + 40); ctx.lineTo(px + 16, py + 47);
  ctx.stroke();
  if (tileHash(x, y, 7) > 0.4) {
    ctx.fillStyle = 'rgba(120,160,90,0.7)';
    ctx.beginPath(); ctx.ellipse(px + 33, py + 18, 7, 3, 0.2, 0, Math.PI * 2); ctx.fill();
  }
}

function drawRoad(ctx, px, py, x, y) {
  ctx.strokeStyle = 'rgba(120,95,58,0.55)'; ctx.lineWidth = 2;
  ctx.setLineDash([7, 6]);
  ctx.beginPath(); ctx.moveTo(px, py + TILE / 2); ctx.lineTo(px + TILE, py + TILE / 2); ctx.stroke();
  ctx.setLineDash([]);
  for (let i = 0; i < 4; i++) {
    ctx.fillStyle = 'rgba(90,70,42,0.5)';
    ctx.beginPath();
    ctx.ellipse(px + 8 + tileHash(x, y, i + 30) * 44, py + 10 + tileHash(x, y, i + 60) * 40, 3, 2, 0, 0, Math.PI * 2);
    ctx.fill();
  }
}

// ---------------------------------------------------------------- units
function drawWeapon(ctx, unit, cx, cy, bob) {
  const hand = { x: cx + 13, y: cy + 2 + bob };
  ctx.lineCap = 'round';
  switch (unit.role) {
    case 'Knight': case 'Raider': case 'Wraith': {
      ctx.strokeStyle = '#dfe6ec'; ctx.lineWidth = 3;
      ctx.beginPath(); ctx.moveTo(hand.x, hand.y); ctx.lineTo(hand.x + 9, hand.y - 17); ctx.stroke();
      ctx.strokeStyle = '#8a6a34'; ctx.lineWidth = 2.4;
      ctx.beginPath(); ctx.moveTo(hand.x - 4, hand.y - 3); ctx.lineTo(hand.x + 4, hand.y + 3); ctx.stroke();
      break;
    }
    case 'Lancer': {
      ctx.strokeStyle = '#7a5a34'; ctx.lineWidth = 2.6;
      ctx.beginPath(); ctx.moveTo(hand.x - 3, hand.y + 14); ctx.lineTo(hand.x + 8, hand.y - 22); ctx.stroke();
      ctx.fillStyle = '#e8eef4';
      ctx.beginPath(); ctx.moveTo(hand.x + 8, hand.y - 27); ctx.lineTo(hand.x + 12, hand.y - 18); ctx.lineTo(hand.x + 4, hand.y - 19);
      ctx.closePath(); ctx.fill();
      break;
    }
    case 'Archer': case 'Slinger': {
      ctx.strokeStyle = '#6d4a26'; ctx.lineWidth = 2.6;
      ctx.beginPath(); ctx.arc(hand.x + 4, hand.y - 6, 13, -1.25, 1.25); ctx.stroke();
      ctx.strokeStyle = 'rgba(240,235,220,0.85)'; ctx.lineWidth = 1;
      ctx.beginPath();
      ctx.moveTo(hand.x + 4 + 13 * Math.cos(-1.25), hand.y - 6 + 13 * Math.sin(-1.25));
      ctx.lineTo(hand.x + 4 + 13 * Math.cos(1.25), hand.y - 6 + 13 * Math.sin(1.25));
      ctx.stroke();
      break;
    }
    case 'Pyromancer': case 'Hexer': {
      ctx.strokeStyle = '#4a3220'; ctx.lineWidth = 2.6;
      ctx.beginPath(); ctx.moveTo(hand.x, hand.y + 12); ctx.lineTo(hand.x + 5, hand.y - 18); ctx.stroke();
      const glow = ctx.createRadialGradient(hand.x + 6, hand.y - 21, 1, hand.x + 6, hand.y - 21, 10);
      const core = unit.role === 'Pyromancer' ? '255,170,70' : '190,140,255';
      glow.addColorStop(0, `rgba(${core},0.95)`); glow.addColorStop(1, `rgba(${core},0)`);
      ctx.fillStyle = glow;
      ctx.beginPath(); ctx.arc(hand.x + 6, hand.y - 21, 10, 0, Math.PI * 2); ctx.fill();
      ctx.fillStyle = '#fff3d6';
      ctx.beginPath(); ctx.arc(hand.x + 6, hand.y - 21, 3, 0, Math.PI * 2); ctx.fill();
      break;
    }
    case 'Cleric': {
      ctx.strokeStyle = '#7a5a34'; ctx.lineWidth = 2.6;
      ctx.beginPath(); ctx.moveTo(hand.x, hand.y + 10); ctx.lineTo(hand.x + 5, hand.y - 12); ctx.stroke();
      ctx.fillStyle = GOLD;
      ctx.beginPath(); ctx.arc(hand.x + 6, hand.y - 16, 5.5, 0, Math.PI * 2); ctx.fill();
      ctx.fillStyle = '#fff6da';
      ctx.fillRect(hand.x + 4.8, hand.y - 20, 2.4, 8); ctx.fillRect(hand.x + 2, hand.y - 17.2, 8, 2.4);
      break;
    }
    case 'Brute': {
      ctx.strokeStyle = '#5a4028'; ctx.lineWidth = 3.4;
      ctx.beginPath(); ctx.moveTo(hand.x, hand.y + 8); ctx.lineTo(hand.x + 8, hand.y - 14); ctx.stroke();
      ctx.fillStyle = '#4c4c52';
      roundRect(ctx, hand.x + 1, hand.y - 24, 15, 11, 3); ctx.fill();
      ctx.fillStyle = '#6a6a72'; ctx.fillRect(hand.x + 1, hand.y - 24, 15, 3);
      break;
    }
  }
}

function drawUnit(ctx, unit, time, game) {
  const cx = unit.px, groundY = unit.py + 19;
  const bob = Math.sin(time * 0.003 + unit.id * 1.7) * 1.4;
  const dead = unit.hp <= 0;
  ctx.save();
  if (dead) ctx.globalAlpha = 0.35;

  // faction ring + shadow
  ctx.fillStyle = 'rgba(15,18,10,0.4)';
  ctx.beginPath(); ctx.ellipse(cx, groundY + 3, 17, 6, 0, 0, Math.PI * 2); ctx.fill();
  const ring = unit.faction === 'player' ? '#4da3ff' : '#ff5a4d';
  ctx.strokeStyle = ring; ctx.lineWidth = 2.6;
  ctx.beginPath(); ctx.ellipse(cx, groundY + 2, 16, 5.6, 0, 0, Math.PI * 2); ctx.stroke();
  ctx.fillStyle = unit.faction === 'player' ? 'rgba(60,140,255,0.20)' : 'rgba(255,80,60,0.20)';
  ctx.beginPath(); ctx.ellipse(cx, groundY + 2, 16, 5.6, 0, 0, Math.PI * 2); ctx.fill();

  if (game.selected === unit && game.phase === 'player') {
    const pulse = 19 + Math.sin(time * 0.008) * 2.5;
    ctx.strokeStyle = 'rgba(255,220,120,0.95)'; ctx.lineWidth = 2.4;
    ctx.beginPath(); ctx.ellipse(cx, groundY + 2, pulse, pulse * 0.36, 0, 0, Math.PI * 2); ctx.stroke();
  }

  const bodyTop = unit.py - 12 + bob;
  // cloak
  const cloakGrad = ctx.createLinearGradient(cx - 14, bodyTop, cx + 14, groundY);
  cloakGrad.addColorStop(0, unit.cloak); cloakGrad.addColorStop(1, shade(unit.cloak, -42));
  ctx.fillStyle = cloakGrad;
  ctx.beginPath();
  ctx.moveTo(cx - 8, bodyTop);
  ctx.quadraticCurveTo(cx - 16, bodyTop + 16, cx - 13, groundY);
  ctx.lineTo(cx + 13, groundY);
  ctx.quadraticCurveTo(cx + 16, bodyTop + 16, cx + 8, bodyTop);
  ctx.quadraticCurveTo(cx, bodyTop - 5, cx - 8, bodyTop);
  ctx.closePath(); ctx.fill();
  // trim sash
  ctx.strokeStyle = unit.trim; ctx.lineWidth = 2.6;
  ctx.beginPath(); ctx.moveTo(cx - 8, bodyTop + 13); ctx.lineTo(cx + 9, bodyTop + 22); ctx.stroke();
  ctx.beginPath(); ctx.moveTo(cx - 12, groundY - 2); ctx.lineTo(cx + 12, groundY - 2); ctx.stroke();

  // shield for the knight and brute
  if (unit.role === 'Knight' || unit.role === 'Brute') {
    ctx.fillStyle = unit.role === 'Knight' ? '#39598c' : '#5c3a2a';
    ctx.beginPath();
    ctx.moveTo(cx - 17, bodyTop + 6); ctx.lineTo(cx - 6, bodyTop + 4);
    ctx.lineTo(cx - 6, bodyTop + 20); ctx.quadraticCurveTo(cx - 11, bodyTop + 27, cx - 17, bodyTop + 20);
    ctx.closePath(); ctx.fill();
    ctx.strokeStyle = unit.trim; ctx.lineWidth = 1.6; ctx.stroke();
    ctx.fillStyle = unit.trim;
    ctx.beginPath(); ctx.arc(cx - 11.5, bodyTop + 13, 2.6, 0, Math.PI * 2); ctx.fill();
  }

  drawWeapon(ctx, unit, cx, unit.py - 4, bob);

  // head + helm or hood
  const headY = unit.py - 19 + bob;
  ctx.fillStyle = unit.skin;
  ctx.beginPath(); ctx.arc(cx, headY, 7.6, 0, Math.PI * 2); ctx.fill();
  if (unit.role === 'Knight' || unit.role === 'Brute' || unit.role === 'Lancer') {
    ctx.fillStyle = unit.role === 'Brute' ? '#4c4c52' : '#aeb9c4';
    ctx.beginPath(); ctx.arc(cx, headY - 1, 8.4, Math.PI, Math.PI * 2); ctx.fill();
    ctx.fillRect(cx - 8.4, headY - 2, 16.8, 3);
    ctx.fillStyle = unit.trim;
    ctx.fillRect(cx - 1.4, headY - 13, 2.8, 6); // crest
  } else {
    ctx.fillStyle = shade(unit.cloak, -18);
    ctx.beginPath();
    ctx.moveTo(cx - 9, headY + 5);
    ctx.quadraticCurveTo(cx - 9, headY - 11, cx, headY - 12);
    ctx.quadraticCurveTo(cx + 9, headY - 11, cx + 9, headY + 5);
    ctx.quadraticCurveTo(cx + 4, headY - 3, cx, headY - 3);
    ctx.quadraticCurveTo(cx - 4, headY - 3, cx - 9, headY + 5);
    ctx.closePath(); ctx.fill();
  }
  // eyes
  ctx.fillStyle = '#26201a';
  ctx.beginPath(); ctx.arc(cx - 2.6, headY + 1, 1.1, 0, Math.PI * 2); ctx.fill();
  ctx.beginPath(); ctx.arc(cx + 2.6, headY + 1, 1.1, 0, Math.PI * 2); ctx.fill();

  if (unit.flash > 0) {
    ctx.globalAlpha = Math.min(0.75, unit.flash) * (dead ? 0.4 : 1);
    ctx.fillStyle = '#fff2e0';
    ctx.beginPath(); ctx.ellipse(cx, unit.py - 4, 17, 24, 0, 0, Math.PI * 2); ctx.fill();
    ctx.globalAlpha = dead ? 0.35 : 1;
  }
  if (unit.acted && unit.faction === 'player' && game.phase === 'player' && !dead) {
    ctx.fillStyle = 'rgba(20,20,24,0.38)';
    ctx.beginPath(); ctx.ellipse(cx, unit.py - 4, 16, 23, 0, 0, Math.PI * 2); ctx.fill();
  }

  // HP bar
  if (!dead) {
    const bw = 38, bx = cx - bw / 2, by = unit.py - 38 + bob * 0.4;
    ctx.fillStyle = 'rgba(12,10,8,0.78)';
    roundRect(ctx, bx - 1, by - 1, bw + 2, 8, 3); ctx.fill();
    const frac = unit.hp / unit.maxHp;
    ctx.fillStyle = frac > 0.5 ? '#5ec95e' : frac > 0.25 ? '#e8b93e' : '#e04a3a';
    if (frac > 0) { roundRect(ctx, bx, by, bw * frac, 6, 3); ctx.fill(); }
    ctx.fillStyle = '#fff';
    ctx.font = 'bold 9px Georgia, serif'; ctx.textAlign = 'center';
    ctx.fillText(String(unit.hp), cx, by + 6.5);
  }
  ctx.restore();
}

export function shade(hex, amt) {
  const n = parseInt(hex.slice(1), 16);
  const r = Math.max(0, Math.min(255, (n >> 16) + amt));
  const g = Math.max(0, Math.min(255, ((n >> 8) & 0xff) + amt));
  const b = Math.max(0, Math.min(255, (n & 0xff) + amt));
  return `rgb(${r},${g},${b})`;
}

// ---------------------------------------------------------------- overlays
function drawHighlights(ctx, game, time) {
  const pulse = 0.72 + Math.sin(time * 0.006) * 0.14;
  for (const t of game.attackTiles) {
    ctx.fillStyle = `rgba(224,64,48,${0.30 * pulse + 0.12})`;
    ctx.fillRect(BOARD_X + t.x * TILE + 1, BOARD_Y + t.y * TILE + 1, TILE - 2, TILE - 2);
  }
  for (const t of game.moveTiles) {
    ctx.fillStyle = `rgba(64,150,255,${0.34 * pulse + 0.12})`;
    ctx.fillRect(BOARD_X + t.x * TILE + 1, BOARD_Y + t.y * TILE + 1, TILE - 2, TILE - 2);
    ctx.strokeStyle = 'rgba(170,215,255,0.75)'; ctx.lineWidth = 1.4;
    ctx.strokeRect(BOARD_X + t.x * TILE + 2.5, BOARD_Y + t.y * TILE + 2.5, TILE - 5, TILE - 5);
  }
  // strikeable enemies get a target reticle
  for (const u of game.targets) {
    const cx = u.px, cy = u.py - 4;
    ctx.strokeStyle = '#ffd23e'; ctx.lineWidth = 2.4;
    const r = 24 + Math.sin(time * 0.01) * 2;
    for (const [sx, sy] of [[-1, -1], [1, -1], [-1, 1], [1, 1]]) {
      ctx.beginPath();
      ctx.moveTo(cx + sx * r, cy + sy * (r - 9));
      ctx.lineTo(cx + sx * r, cy + sy * r);
      ctx.lineTo(cx + sx * (r - 9), cy + sy * r);
      ctx.stroke();
    }
  }
  // keyboard / hover cursor
  const cur = game.cursor;
  if (cur && game.phase === 'player' && !game.busy) {
    ctx.strokeStyle = 'rgba(255,236,170,0.95)'; ctx.lineWidth = 2.4;
    const px = BOARD_X + cur.x * TILE, py = BOARD_Y + cur.y * TILE;
    ctx.strokeRect(px + 2, py + 2, TILE - 4, TILE - 4);
  }
}

function drawFloaters(ctx, game) {
  ctx.textAlign = 'center';
  for (const f of game.floaters) {
    const a = Math.max(0, Math.min(1, f.life / 0.45));
    ctx.save();
    ctx.globalAlpha = a;
    ctx.font = `bold ${f.big ? 30 : 23}px Georgia, serif`;
    ctx.lineWidth = 5; ctx.strokeStyle = 'rgba(20,12,6,0.85)';
    ctx.strokeText(f.text, f.px, f.py);
    ctx.fillStyle = f.color;
    ctx.fillText(f.text, f.px, f.py);
    ctx.restore();
  }
}

// ---------------------------------------------------------------- chrome
function drawHeader(ctx, game) {
  panelBox(ctx, 24, 16, 1232, 68);
  ctx.textAlign = 'left';
  ctx.fillStyle = GOLD;
  ctx.font = 'bold 30px Georgia, serif';
  ctx.fillText('ASHFALL TACTICS', 48, 52);
  ctx.fillStyle = MUTED;
  ctx.font = 'italic 15px Georgia, serif';
  ctx.fillText('The Battle of the Ashen Ford', 48, 74);

  ctx.textAlign = 'center';
  ctx.fillStyle = INK;
  ctx.font = 'bold 19px Georgia, serif';
  ctx.fillText('Objective: rout the warband — defeat every foe', 640, 48);
  ctx.fillStyle = MUTED;
  ctx.font = '14px Georgia, serif';
  const foes = game.units.filter(u => u.faction === 'enemy' && u.hp > 0).length;
  const heroes = game.units.filter(u => u.faction === 'player' && u.hp > 0).length;
  ctx.fillText(`Heroes standing: ${heroes}      Foes remaining: ${foes}`, 640, 72);

  // phase pill
  const enemy = game.phase === 'enemy';
  const label = game.over ? (game.won ? 'VICTORY' : 'DEFEAT') : enemy ? 'ENEMY PHASE' : 'PLAYER PHASE';
  const pillX = 1012, pillY = 28, pillW = 216, pillH = 44;
  const grad = ctx.createLinearGradient(pillX, pillY, pillX, pillY + pillH);
  if (enemy) { grad.addColorStop(0, '#8e2f24'); grad.addColorStop(1, '#5f1d15'); }
  else { grad.addColorStop(0, '#2e5aa8'); grad.addColorStop(1, '#1d3d73'); }
  roundRect(ctx, pillX, pillY, pillW, pillH, 22);
  ctx.fillStyle = grad; ctx.fill();
  ctx.strokeStyle = 'rgba(255,230,170,0.6)'; ctx.lineWidth = 1.4; ctx.stroke();
  ctx.fillStyle = '#fff6e0';
  ctx.font = 'bold 19px Georgia, serif';
  ctx.fillText(label, pillX + pillW / 2, pillY + 21);
  ctx.font = '13px Georgia, serif';
  ctx.fillStyle = 'rgba(255,240,210,0.85)';
  ctx.fillText('Turn ' + game.turn, pillX + pillW / 2, pillY + 38);
}

function statCell(ctx, x, y, label, value) {
  ctx.textAlign = 'left';
  ctx.fillStyle = MUTED; ctx.font = '12px Georgia, serif';
  ctx.fillText(label, x, y);
  ctx.fillStyle = INK; ctx.font = 'bold 17px Georgia, serif';
  ctx.fillText(String(value), x, y + 19);
}

function drawUnitCard(ctx, game) {
  const x = PANEL_X, y = 100;
  panelBox(ctx, x, y, PANEL_W, 196);
  const u = game.inspected;
  ctx.textAlign = 'left';
  if (!u) {
    ctx.fillStyle = GOLD; ctx.font = 'bold 20px Georgia, serif';
    ctx.fillText('Command', x + 22, y + 36);
    ctx.fillStyle = INK; ctx.font = '16px Georgia, serif';
    const lines = [
      'Click a hero to see where they can move',
      '(blue) and strike (red). Click a blue tile',
      'to advance, then a foe in the gold brackets',
      'to attack. Woods, hills and ruins grant cover;',
      'the river can only be crossed at the bridge.',
      '',
      'Keys: arrows + Enter, Tab cycles heroes,',
      'E ends the turn, Esc cancels.',
    ];
    lines.forEach((line, i) => ctx.fillText(line, x + 22, y + 68 + i * 21));
    return;
  }
  // portrait medallion
  const mx = x + 52, my = y + 58;
  const grad = ctx.createRadialGradient(mx - 8, my - 10, 6, mx, my, 40);
  grad.addColorStop(0, shade(u.cloak, 34)); grad.addColorStop(1, shade(u.cloak, -34));
  ctx.fillStyle = grad;
  ctx.beginPath(); ctx.arc(mx, my, 38, 0, Math.PI * 2); ctx.fill();
  ctx.strokeStyle = u.trim; ctx.lineWidth = 2.4; ctx.stroke();
  ctx.fillStyle = '#fff6e0';
  ctx.font = 'bold 30px Georgia, serif'; ctx.textAlign = 'center';
  ctx.fillText(u.role[0], mx, my + 11);

  ctx.textAlign = 'left';
  ctx.fillStyle = INK; ctx.font = 'bold 24px Georgia, serif';
  ctx.fillText(u.name, x + 108, y + 42);
  ctx.fillStyle = u.faction === 'player' ? '#7db8ff' : '#ff9a8a';
  ctx.font = 'bold 15px Georgia, serif';
  ctx.fillText(u.role + (u.faction === 'player' ? '  ·  Your hero' : '  ·  Enemy'), x + 108, y + 64);
  ctx.fillStyle = MUTED; ctx.font = 'italic 14px Georgia, serif';
  ctx.fillText(u.weapon, x + 108, y + 84);

  // HP bar
  const bx = x + 22, by = y + 112, bw = PANEL_W - 44;
  ctx.fillStyle = 'rgba(0,0,0,0.55)';
  roundRect(ctx, bx, by, bw, 16, 5); ctx.fill();
  const frac = Math.max(0, u.hp / u.maxHp);
  const hpGrad = ctx.createLinearGradient(bx, by, bx + bw, by);
  hpGrad.addColorStop(0, frac > 0.5 ? '#4da34d' : frac > 0.25 ? '#d9a72e' : '#c93a2a');
  hpGrad.addColorStop(1, frac > 0.5 ? '#7ed67e' : frac > 0.25 ? '#f2c94c' : '#e86a55');
  ctx.fillStyle = hpGrad;
  if (frac > 0) { roundRect(ctx, bx, by, bw * frac, 16, 5); ctx.fill(); }
  ctx.fillStyle = '#fff'; ctx.font = 'bold 13px Georgia, serif'; ctx.textAlign = 'center';
  ctx.fillText(`HP  ${u.hp} / ${u.maxHp}`, x + PANEL_W / 2, by + 12.5);

  const ground = terrainAt(u.x, u.y);
  statCell(ctx, x + 24, y + 152, 'ATK', u.atk);
  statCell(ctx, x + 92, y + 152, 'DEF', u.def);
  statCell(ctx, x + 160, y + 152, 'RES', u.res);
  statCell(ctx, x + 228, y + 152, 'MOVE', u.move);
  statCell(ctx, x + 306, y + 152, 'RANGE', u.minRange === u.maxRange ? u.minRange : u.minRange + '–' + u.maxRange);
  ctx.textAlign = 'left';
  ctx.fillStyle = MUTED; ctx.font = '12px Georgia, serif';
  ctx.fillText('GROUND', x + 384, y + 152);
  ctx.fillStyle = INK; ctx.font = 'bold 14px Georgia, serif';
  ctx.fillText(ground.name, x + 384, y + 171);
  ctx.fillStyle = MUTED; ctx.font = 'italic 13.5px Georgia, serif';
  ctx.fillText(u.blurb, x + 22, y + 190);
}

function drawButtons(ctx, game) {
  game.buttons = [];
  const defs = [];
  if (!game.over && game.phase === 'player' && !game.busy) {
    if (game.selected && game.stage === 'act') defs.push({ id: 'wait', label: 'Wait', hint: 'W' });
    if (game.selected) defs.push({ id: 'cancel', label: 'Cancel', hint: 'Esc' });
    defs.push({ id: 'endturn', label: 'End Turn', hint: 'E', primary: true });
  }
  defs.push({ id: 'restart', label: 'Restart Battle', hint: 'R' });
  const y = 308, h = 46;
  let x = PANEL_X;
  const totalW = PANEL_W;
  const w = (totalW - (defs.length - 1) * 10) / defs.length;
  for (const d of defs) {
    const grad = ctx.createLinearGradient(x, y, x, y + h);
    if (d.primary) { grad.addColorStop(0, '#b8862e'); grad.addColorStop(1, '#8a5f1c'); }
    else { grad.addColorStop(0, '#453826'); grad.addColorStop(1, '#2e2417'); }
    roundRect(ctx, x, y, w, h, 9);
    ctx.fillStyle = grad; ctx.fill();
    ctx.strokeStyle = 'rgba(255,226,160,0.55)'; ctx.lineWidth = 1.3; ctx.stroke();
    ctx.fillStyle = '#fff6e0'; ctx.textAlign = 'center';
    ctx.font = 'bold 17px Georgia, serif';
    ctx.fillText(d.label, x + w / 2, y + 22);
    ctx.font = '11.5px Georgia, serif'; ctx.fillStyle = 'rgba(255,240,210,0.75)';
    ctx.fillText('key: ' + d.hint, x + w / 2, y + 38);
    game.buttons.push({ ...d, x, y, w, h });
    x += w + 10;
  }
}

function drawLog(ctx, game) {
  const x = PANEL_X, y = 368, h = 196;
  panelBox(ctx, x, y, PANEL_W, h);
  ctx.textAlign = 'left';
  ctx.fillStyle = GOLD; ctx.font = 'bold 16px Georgia, serif';
  ctx.fillText('Battle Log', x + 20, y + 28);
  ctx.strokeStyle = 'rgba(217,180,91,0.35)';
  ctx.beginPath(); ctx.moveTo(x + 20, y + 38); ctx.lineTo(x + PANEL_W - 20, y + 38); ctx.stroke();
  ctx.font = '14.5px Georgia, serif';
  const lines = game.log.slice(-7);
  lines.forEach((entry, i) => {
    ctx.fillStyle = entry.color || INK;
    ctx.globalAlpha = 0.55 + 0.45 * ((i + 1) / lines.length);
    ctx.fillText(entry.text, x + 20, y + 62 + i * 20);
  });
  ctx.globalAlpha = 1;
}

function drawLegend(ctx, game) {
  const x = PANEL_X, y = 576, h = 84;
  panelBox(ctx, x, y, PANEL_W, h);
  ctx.textAlign = 'left';
  ctx.fillStyle = GOLD; ctx.font = 'bold 14px Georgia, serif';
  ctx.fillText('Terrain cover', x + 20, y + 24);
  const items = [
    ['#4d6b3c', 'Cinderwood  +2 DEF'],
    ['#9a8a5e', 'Ember Hill  +1 DEF'],
    ['#7c7a68', 'Broken Ruin  +3 DEF'],
    ['#2e6d8e', 'Greywater  impassable'],
  ];
  ctx.font = '13.5px Georgia, serif';
  items.forEach(([color, label], i) => {
    const ix = x + 20 + (i % 2) * 232, iy = y + 38 + Math.floor(i / 2) * 24;
    ctx.fillStyle = color;
    roundRect(ctx, ix, iy - 11, 16, 14, 3); ctx.fill();
    ctx.strokeStyle = 'rgba(255,240,200,0.4)'; ctx.stroke();
    ctx.fillStyle = INK;
    ctx.fillText(label, ix + 24, iy);
  });
}

function drawPhaseBanner(ctx, game, time) {
  if (!game.banner) return;
  const age = (time - game.banner.since) / 1000;
  if (age > 1.6) return;
  const alpha = age < 0.25 ? age / 0.25 : age > 1.25 ? (1.6 - age) / 0.35 : 1;
  ctx.save();
  ctx.globalAlpha = Math.max(0, alpha);
  const cx = BOARD_X + (COLS * TILE) / 2, cy = BOARD_Y + (ROWS * TILE) / 2;
  const grad = ctx.createLinearGradient(cx - 300, cy, cx + 300, cy);
  grad.addColorStop(0, 'rgba(20,14,8,0)');
  grad.addColorStop(0.5, 'rgba(20,14,8,0.88)');
  grad.addColorStop(1, 'rgba(20,14,8,0)');
  ctx.fillStyle = grad;
  ctx.fillRect(cx - 320, cy - 46, 640, 92);
  ctx.strokeStyle = game.banner.color; ctx.lineWidth = 2;
  ctx.beginPath(); ctx.moveTo(cx - 260, cy - 46); ctx.lineTo(cx + 260, cy - 46); ctx.stroke();
  ctx.beginPath(); ctx.moveTo(cx - 260, cy + 46); ctx.lineTo(cx + 260, cy + 46); ctx.stroke();
  ctx.textAlign = 'center';
  ctx.fillStyle = game.banner.color;
  ctx.font = 'bold 44px Georgia, serif';
  ctx.fillText(game.banner.text, cx, cy + 4);
  ctx.fillStyle = INK; ctx.font = 'italic 17px Georgia, serif';
  ctx.fillText(game.banner.sub, cx, cy + 30);
  ctx.restore();
}

function drawEndScreen(ctx, game) {
  if (!game.over) return;
  ctx.fillStyle = 'rgba(10,8,6,0.62)';
  ctx.fillRect(0, 0, 1280, 720);
  const cx = 640, cy = 330;
  panelBox(ctx, cx - 330, cy - 170, 660, 340, 'rgba(30,23,16,0.97)');
  ctx.textAlign = 'center';
  // laurel-ish flourishes
  ctx.strokeStyle = GOLD; ctx.lineWidth = 2.4;
  for (const s of [-1, 1]) {
    ctx.beginPath();
    ctx.arc(cx + s * 250, cy - 96, 34, s > 0 ? 2.4 : -0.6, s > 0 ? 4.4 : 1.4);
    ctx.stroke();
  }
  ctx.fillStyle = game.won ? GOLD : '#e06a55';
  ctx.font = 'bold 64px Georgia, serif';
  ctx.fillText(game.won ? 'VICTORY' : 'DEFEAT', cx, cy - 62);
  ctx.fillStyle = INK; ctx.font = 'italic 19px Georgia, serif';
  ctx.fillText(game.won
    ? 'The ford is held. Ash settles on a quiet field, and the road south is safe again.'
    : 'The warband overruns the ford. The ash takes another road, another village.', cx, cy - 22);
  const heroes = game.units.filter(u => u.faction === 'player' && u.hp > 0).length;
  ctx.font = '17px Georgia, serif'; ctx.fillStyle = MUTED;
  ctx.fillText(`Battle decided on turn ${game.turn}  ·  Heroes standing: ${heroes} of 5  ·  Foes felled: ${game.kills} of 6`, cx, cy + 22);
  if (game.won) {
    const rank = game.turn <= 5 ? 'S — Flawless command' : game.turn <= 8 ? 'A — Masterful' : game.turn <= 12 ? 'B — Hard-won' : 'C — By a thread';
    ctx.fillStyle = GOLD; ctx.font = 'bold 22px Georgia, serif';
    ctx.fillText('Commander rank: ' + rank, cx, cy + 60);
  }
  const bx = cx - 130, by = cy + 92, bw = 260, bh = 52;
  const grad = ctx.createLinearGradient(bx, by, bx, by + bh);
  grad.addColorStop(0, '#b8862e'); grad.addColorStop(1, '#8a5f1c');
  roundRect(ctx, bx, by, bw, bh, 10);
  ctx.fillStyle = grad; ctx.fill();
  ctx.strokeStyle = 'rgba(255,226,160,0.7)'; ctx.lineWidth = 1.4; ctx.stroke();
  ctx.fillStyle = '#fff6e0'; ctx.font = 'bold 20px Georgia, serif';
  ctx.fillText('Fight Again  (R)', cx, by + 34);
  game.buttons.push({ id: 'restart', x: bx, y: by, w: bw, h: bh });
}

export function drawGame(ctx, game, time) {
  // backdrop
  const bg = ctx.createLinearGradient(0, 0, 1280, 720);
  bg.addColorStop(0, '#241b12'); bg.addColorStop(0.55, '#1a140e'); bg.addColorStop(1, '#120e0a');
  ctx.fillStyle = bg; ctx.fillRect(0, 0, 1280, 720);
  // ember glow behind the board
  const glow = ctx.createRadialGradient(390, 380, 60, 390, 380, 560);
  glow.addColorStop(0, 'rgba(214,120,50,0.16)'); glow.addColorStop(1, 'rgba(214,120,50,0)');
  ctx.fillStyle = glow; ctx.fillRect(0, 0, 800, 720);

  drawHeader(ctx, game);

  // board frame
  ctx.save();
  ctx.shadowColor = 'rgba(0,0,0,0.65)'; ctx.shadowBlur = 22; ctx.shadowOffsetY = 8;
  roundRect(ctx, BOARD_X - 8, BOARD_Y - 8, COLS * TILE + 16, ROWS * TILE + 16, 10);
  ctx.fillStyle = '#3a2c1c'; ctx.fill();
  ctx.restore();
  ctx.strokeStyle = 'rgba(217,180,91,0.5)'; ctx.lineWidth = 1.6;
  roundRect(ctx, BOARD_X - 8, BOARD_Y - 8, COLS * TILE + 16, ROWS * TILE + 16, 10); ctx.stroke();

  for (let y = 0; y < ROWS; y++) for (let x = 0; x < COLS; x++) drawTile(ctx, x, y, time);
  drawHighlights(ctx, game, time);

  const sorted = [...game.units].sort((a, b) => a.py - b.py);
  for (const u of sorted) drawUnit(ctx, u, time, game);
  drawFloaters(ctx, game);

  drawUnitCard(ctx, game);
  drawButtons(ctx, game);
  drawLog(ctx, game);
  drawLegend(ctx, game);
  drawPhaseBanner(ctx, game, time);
  drawEndScreen(ctx, game);
}
