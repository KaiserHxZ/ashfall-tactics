// Ashfall Tactics — game state and turn orchestration. The player commands five
// heroes against a six-strong warband at a river ford: select a hero, move on
// the blue tiles, strike a foe in the gold brackets, then weather the enemy
// phase. A ?scene= query stages screenshot tableaux (cover / select / enemy /
// victory) inside the shipped game; normal play never uses it.

import { tileCenter } from './board.js';
import { createPlayerParty, createEnemyWarband, livingUnits, unitAt } from './units.js';
import { reachableTiles, attackTilesAfterMove, attackTilesFrom, canStrike, resolveStrike, resolveHeal } from './combat.js';
import { planEnemyAction, enemyTurnOrder } from './ai.js';
import { drawGame } from './render.js';
import { attachInput } from './input.js';

const canvas = document.getElementById('game');
const ctx = canvas.getContext('2d');

const game = {
  units: [],
  phase: 'player',          // 'player' | 'enemy'
  stage: 'select',          // 'select' | 'move' | 'act' within the player phase
  turn: 1,
  selected: null,
  inspected: null,
  moveTiles: [],
  attackTiles: [],
  targets: [],
  healTargets: [],
  cursor: { x: 4, y: 7 },
  buttons: [],
  log: [],
  floaters: [],
  banner: null,
  busy: false,
  over: false,
  won: false,
  kills: 0,
  staged: false,
};

function log(text, color) {
  game.log.push({ text, color });
  if (game.log.length > 40) game.log.shift();
}

function addFloater(unit, text, color, big = false, life = 1.25) {
  game.floaters.push({ px: unit.px, py: unit.py - 44, text, color, big, life, maxLife: life });
}

function showBanner(text, sub, color) {
  game.banner = { text, sub, color, since: performance.now() };
}

function resetBattle() {
  game.units = [...createPlayerParty(), ...createEnemyWarband()];
  game.phase = 'player'; game.stage = 'select'; game.turn = 1;
  game.selected = null; game.inspected = null;
  game.moveTiles = []; game.attackTiles = []; game.targets = []; game.healTargets = [];
  game.floaters = []; game.busy = false; game.over = false; game.won = false; game.kills = 0;
  game.log = [];
  log('Turn 1 — the warband holds the far bank.', '#d9b45b');
  log('Cross at the bridge, or lure them over it.', '#b8a888');
  log('Select a hero to begin.', '#f3e9d2');
  showBanner('PLAYER PHASE', 'Turn 1 — command your heroes', '#7db8ff');
}

function clearSelection() {
  game.selected = null;
  game.stage = 'select';
  game.moveTiles = []; game.attackTiles = []; game.targets = []; game.healTargets = [];
}

function selectHero(hero) {
  game.selected = hero;
  game.inspected = hero;
  game.stage = 'move';
  game.moveTiles = reachableTiles(hero, game.units);
  const moveKeys = new Set(game.moveTiles.map(t => t.x + ',' + t.y));
  game.attackTiles = attackTilesAfterMove(hero, game.units)
    .filter(t => !moveKeys.has(t.x + ',' + t.y));
  game.targets = [];
  game.healTargets = [];
  game.cursor = { x: hero.x, y: hero.y };
}

// After moving (or choosing to stay), work out who this hero can now strike
// or mend from the square they stand on.
function beginActStage(hero) {
  game.stage = 'act';
  game.moveTiles = [];
  game.attackTiles = attackTilesFrom(hero, hero.x, hero.y);
  game.targets = livingUnits(game.units, 'enemy').filter(foe => canStrike(hero, foe));
  game.healTargets = hero.healer
    ? livingUnits(game.units, 'player').filter(ally => ally !== hero && ally.hp < ally.maxHp && canStrike(hero, ally))
    : [];
  if (!game.targets.length && !game.healTargets.length) finishHero(hero);
  else log(hero.name + ': choose a target, or Wait.', '#b8a888');
}

function finishHero(hero) {
  hero.acted = true;
  clearSelection();
  checkBattleEnd();
  if (!game.over && livingUnits(game.units, 'player').every(u => u.acted)) {
    log('Every hero has acted — enemy phase.', '#ff9a8a');
    setTimeout(startEnemyPhase, 450);
  }
}

function checkBattleEnd() {
  if (game.over) return true;
  if (!livingUnits(game.units, 'enemy').length) {
    game.over = true; game.won = true;
    log('The warband is routed. Victory!', '#d9b45b');
    return true;
  }
  if (!livingUnits(game.units, 'player').length) {
    game.over = true; game.won = false;
    log('The last hero falls...', '#e06a55');
    return true;
  }
  return false;
}

// One strike plus a possible counterattack, with log lines and floating text.
function exchange(attacker, defender) {
  const event = resolveStrike(attacker, defender);
  if (event.kind === 'miss') {
    addFloater(defender, 'MISS', '#cfd8dc');
    log(`${attacker.name} swings at ${defender.name} — missed!`, '#b8a888');
  } else {
    addFloater(defender, event.text, event.kind === 'crit' ? '#ffd23e' : '#ff7a5c', event.kind === 'crit');
    log(`${attacker.name} hits ${defender.name} for ${event.amount}${event.kind === 'crit' ? ' (critical!)' : ''}.`,
      attacker.faction === 'player' ? '#a8d8a8' : '#ff9a8a');
  }
  if (event.killed) {
    log(`${defender.name} falls!`, '#ffd23e');
    if (defender.faction === 'enemy') game.kills++;
    return;
  }
  if (canStrike(defender, attacker)) {
    const counter = resolveStrike(defender, attacker);
    if (counter.kind === 'miss') {
      addFloater(attacker, 'MISS', '#cfd8dc');
      log(`${defender.name} counters — missed!`, '#b8a888');
    } else {
      addFloater(attacker, counter.text, '#ffb35c', counter.kind === 'crit');
      log(`${defender.name} counters ${attacker.name} for ${counter.amount}.`, '#e8d9b8');
      if (counter.killed) {
        log(`${attacker.name} falls!`, '#ffd23e');
        if (attacker.faction === 'enemy') game.kills++;
      }
    }
  }
}

function heroAttacks(hero, foe) {
  game.busy = true;
  exchange(hero, foe);
  clearSelection();
  setTimeout(() => { game.busy = false; finishHero(hero); }, 650);
}

function heroHeals(cleric, ally) {
  const event = resolveHeal(cleric, ally);
  addFloater(ally, event.text, '#7ed67e');
  log(`${cleric.name} mends ${ally.name} for ${event.amount} HP.`, '#a8d8a8');
  clearSelection();
  finishHero(cleric);
}

// Smoothly walk a unit along its path, then run the callback.
function animateMove(unit, path, done) {
  if (!path || path.length <= 1) { done(); return; }
  game.busy = true;
  let step = 1;
  const advance = () => {
    if (step >= path.length) { game.busy = false; done(); return; }
    const target = tileCenter(path[step].x, path[step].y);
    const fromX = unit.px, fromY = unit.py;
    const started = performance.now();
    const glide = (now) => {
      const t = Math.min(1, (now - started) / 130);
      unit.px = fromX + (target.px - fromX) * t;
      unit.py = fromY + (target.py - fromY) * t;
      if (t < 1) requestAnimationFrame(glide);
      else { unit.x = path[step].x; unit.y = path[step].y; step++; advance(); }
    };
    requestAnimationFrame(glide);
  };
  advance();
}

function startEnemyPhase() {
  if (game.over) return;
  clearSelection();
  game.phase = 'enemy';
  game.busy = true;
  showBanner('ENEMY PHASE', 'The warband advances...', '#ff9a8a');
  log(`— Enemy phase, turn ${game.turn} —`, '#ff9a8a');
  const queue = enemyTurnOrder(game.units);
  const actNext = () => {
    if (checkBattleEnd()) { game.busy = false; return; }
    const foe = queue.shift();
    if (!foe) { startPlayerPhase(); return; }
    if (foe.hp <= 0) { actNext(); return; }
    game.inspected = foe;
    const plan = planEnemyAction(foe, game.units);
    if (!plan) { actNext(); return; }
    animateMove(foe, plan.spot.path, () => {
      if (plan.target && plan.target.hp > 0 && canStrike(foe, plan.target)) {
        exchange(foe, plan.target);
        setTimeout(actNext, 780);
      } else {
        setTimeout(actNext, 240);
      }
    });
  };
  setTimeout(actNext, 950);
}

function startPlayerPhase() {
  game.turn++;
  game.phase = 'player';
  game.busy = false;
  for (const hero of livingUnits(game.units, 'player')) hero.acted = false;
  showBanner('PLAYER PHASE', 'Turn ' + game.turn + ' — command your heroes', '#7db8ff');
  log(`— Player phase, turn ${game.turn} —`, '#7db8ff');
  checkBattleEnd();
}

// ------------------------------------------------------------------ actions
const actions = {
  hoverTile(tile) {
    if (game.busy || game.over) return;
    const unit = unitAt(game.units, tile.x, tile.y);
    if (unit) game.inspected = unit;
    else if (!game.selected) game.inspected = null;
  },

  clickTile(tile) {
    if (game.busy || game.over || game.phase !== 'player') return;
    const unit = unitAt(game.units, tile.x, tile.y);

    if (game.stage === 'act' && game.selected) {
      const hero = game.selected;
      if (unit && game.targets.includes(unit)) { heroAttacks(hero, unit); return; }
      if (unit && game.healTargets.includes(unit)) { heroHeals(hero, unit); return; }
      if (unit === hero) { finishHero(hero); return; }
      return; // must act or Wait once committed to a square
    }

    if (game.stage === 'move' && game.selected) {
      const hero = game.selected;
      const spot = game.moveTiles.find(t => t.x === tile.x && t.y === tile.y);
      if (spot) {
        game.moveTiles = []; game.attackTiles = [];
        animateMove(hero, spot.path, () => beginActStage(hero));
        return;
      }
      if (unit === hero) { beginActStage(hero); return; }
      if (unit && unit.faction === 'player' && !unit.acted) { selectHero(unit); return; }
      clearSelection();
      if (unit) game.inspected = unit;
      return;
    }

    if (unit && unit.faction === 'player' && !unit.acted) selectHero(unit);
    else if (unit) game.inspected = unit;
    else game.inspected = null;
  },

  pressButton(id) {
    if (id === 'restart') { game.staged = false; resetBattle(); return; }
    if (game.busy || game.over || game.phase !== 'player') return;
    if (id === 'cancel' && game.stage === 'move') clearSelection();
    else if (id === 'wait' && game.selected && game.stage === 'act') {
      log(game.selected.name + ' holds position.', '#b8a888');
      finishHero(game.selected);
    } else if (id === 'endturn') {
      clearSelection();
      startEnemyPhase();
    }
  },

  cycleHero() {
    if (game.busy || game.over || game.phase !== 'player') return;
    const ready = livingUnits(game.units, 'player').filter(u => !u.acted);
    if (!ready.length) return;
    const index = ready.indexOf(game.selected);
    selectHero(ready[(index + 1) % ready.length]);
  },
};

attachInput(canvas, game, actions);

// ------------------------------------------------------- screenshot staging
// Harmless tableaux for the entry screenshots; ?scene= never appears in play.
function place(unit, x, y, hp) {
  const c = tileCenter(x, y);
  unit.x = x; unit.y = y; unit.px = c.px; unit.py = c.py;
  if (hp !== undefined) unit.hp = hp;
}

function stageScene(scene) {
  resetBattle();
  game.staged = true;
  game.banner = null;
  const [aldric, wren, maelis, fen, kaia] = game.units.filter(u => u.faction === 'player');
  const [ghorza, skrit, vex, sable, pell, hound] = game.units.filter(u => u.faction === 'enemy');
  // A mid-battle clash at the bridge, both lines bloodied.
  game.turn = 4;
  place(aldric, 4, 5, 24); place(wren, 3, 6, 22); place(maelis, 7, 6, 15);
  place(fen, 4, 7, 23); place(kaia, 7, 5, 19);
  place(ghorza, 7, 3, 27); place(skrit, 4, 4, 16); place(vex, 9, 4, 24);
  place(sable, 7, 2, 20); place(pell, 4, 2, 13); place(hound, 9, 3, 26);
  game.log = [];
  log('— Player phase, turn 4 —', '#7db8ff');
  log('Kaia hits Skrit for 7.', '#a8d8a8');
  log('Pell counters Kaia for 4.', '#e8d9b8');
  log('Maelis hits Ghorza for 11 (fire ignores armour).', '#a8d8a8');
  log('Brother Fen mends Ser Aldric for 9 HP.', '#a8d8a8');
  log('The bridge is ours — press the far bank!', '#d9b45b');
  game.inspected = aldric;
  game.cursor = { x: 4, y: 5 };

  if (scene === 'select') {
    selectHero(wren);
    game.inspected = wren;
    log('Wren: blue tiles to move, red tiles in bowshot.', '#b8a888');
  } else if (scene === 'enemy') {
    game.phase = 'enemy';
    game.inspected = ghorza;
    place(ghorza, 5, 4, 27); place(aldric, 6, 4, 24);
    ghorza.flash = 0.6; aldric.flash = 0.9;
    addFloater(aldric, 'CRIT -13', '#ffd23e', true, 999);
    addFloater(ghorza, '-6', '#ffb35c', false, 999);
    for (const f of game.floaters) f.py -= 52; // clear of the phase banner
    game.floaters[1].px -= 64; game.floaters[1].py -= 20; // keep the two numbers apart
    log('— Enemy phase, turn 4 —', '#ff9a8a');
    log('Ghorza hits Ser Aldric for 13 (critical!).', '#ff9a8a');
    log('Ser Aldric counters Ghorza for 6.', '#e8d9b8');
    showBanner('ENEMY PHASE', 'The warband advances...', '#ff9a8a');
    game.banner.since = performance.now() - 500; // hold mid-banner for the shot
  } else if (scene === 'victory') {
    for (const foe of [ghorza, skrit, vex, sable, pell, hound]) foe.hp = 0;
    place(aldric, 6, 4, 18); place(kaia, 7, 4, 12); place(wren, 4, 5, 22);
    place(maelis, 7, 6, 9); place(fen, 4, 6, 23);
    game.kills = 6;
    game.over = true; game.won = true;
    log('Maelis hits Mother Sable for 12. Mother Sable falls!', '#ffd23e');
    log('The warband is routed. Victory!', '#d9b45b');
  }
}

const scene = new URLSearchParams(location.search).get('scene');
if (scene) stageScene(scene);
else resetBattle();

// -------------------------------------------------------------------- loop
let lastTime = performance.now();
function frame(now) {
  const dt = Math.min(0.05, (now - lastTime) / 1000);
  lastTime = now;
  for (const unit of game.units) if (unit.flash > 0 && !game.staged) unit.flash = Math.max(0, unit.flash - dt * 2.2);
  if (game.staged && game.banner) game.banner.since = now - 500; // hold the tableau still
  for (const f of game.floaters) { if (!game.staged) { f.py -= dt * 34; f.life -= dt; } }
  game.floaters = game.floaters.filter(f => f.life > 0);
  drawGame(ctx, game, now);
  requestAnimationFrame(frame);
}
requestAnimationFrame(frame);
