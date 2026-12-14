// Mouse and keyboard controls. Clicks are translated from CSS pixels into the
// canvas's 1280x720 space, then routed to the game actions; the keyboard moves
// a tile cursor so the whole battle can be commanded without a mouse.

import { tileFromPixel, COLS, ROWS } from './board.js';

export function attachInput(canvas, game, actions) {
  function toCanvas(event) {
    const rect = canvas.getBoundingClientRect();
    return {
      px: (event.clientX - rect.left) * (canvas.width / rect.width),
      py: (event.clientY - rect.top) * (canvas.height / rect.height),
    };
  }

  canvas.addEventListener('mousemove', (event) => {
    const { px, py } = toCanvas(event);
    const tile = tileFromPixel(px, py);
    if (tile) {
      game.cursor = tile;
      actions.hoverTile(tile);
    }
  });

  canvas.addEventListener('click', (event) => {
    const { px, py } = toCanvas(event);
    for (const button of game.buttons) {
      if (px >= button.x && px <= button.x + button.w && py >= button.y && py <= button.y + button.h) {
        actions.pressButton(button.id);
        return;
      }
    }
    const tile = tileFromPixel(px, py);
    if (tile) {
      game.cursor = tile;
      actions.clickTile(tile);
    }
  });

  window.addEventListener('keydown', (event) => {
    const key = event.key.toLowerCase();
    const cursor = game.cursor || { x: 4, y: 7 };
    if (key === 'arrowleft') { game.cursor = { x: Math.max(0, cursor.x - 1), y: cursor.y }; actions.hoverTile(game.cursor); event.preventDefault(); }
    else if (key === 'arrowright') { game.cursor = { x: Math.min(COLS - 1, cursor.x + 1), y: cursor.y }; actions.hoverTile(game.cursor); event.preventDefault(); }
    else if (key === 'arrowup') { game.cursor = { x: cursor.x, y: Math.max(0, cursor.y - 1) }; actions.hoverTile(game.cursor); event.preventDefault(); }
    else if (key === 'arrowdown') { game.cursor = { x: cursor.x, y: Math.min(ROWS - 1, cursor.y + 1) }; actions.hoverTile(game.cursor); event.preventDefault(); }
    else if (key === 'enter' || key === ' ') { actions.clickTile(game.cursor); event.preventDefault(); }
    else if (key === 'escape') actions.pressButton('cancel');
    else if (key === 'e') actions.pressButton('endturn');
    else if (key === 'w') actions.pressButton('wait');
    else if (key === 'r') actions.pressButton('restart');
    else if (key === 'tab') { actions.cycleHero(); event.preventDefault(); }
  });
}
