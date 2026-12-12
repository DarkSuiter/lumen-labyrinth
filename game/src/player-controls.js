import { DIRS } from './maze-generation.js';
import { mazeGeometry } from './scene-render.js';

export function attachGardenerControls(canvas, state, actions) {
  const held = new Set();
  const keyDirs = {
    arrowup: DIRS[0], w: DIRS[0], arrowright: DIRS[1], d: DIRS[1],
    arrowdown: DIRS[2], s: DIRS[2], arrowleft: DIRS[3], a: DIRS[3],
  };
  window.addEventListener('keydown', (event) => {
    const key = event.key.toLowerCase();
    actions.unlockAudio();
    if (keyDirs[key]) { held.add(key); event.preventDefault(); return; }
    if (key === 'c') actions.compass();
    else if (key === 'x' || key === ' ') { actions.chalk(); event.preventDefault(); }
    else if (key === 'p' || key === 'escape') actions.pause();
    else if (key === 'r') actions.restart();
    else if (key === 'm') actions.mute();
    else if (key === 't') actions.title();
    else if (key === 'enter') actions.confirm();
    else if (/^[1-6]$/.test(key)) actions.selectLevel(Number(key));
  });
  window.addEventListener('keyup', (event) => held.delete(event.key.toLowerCase()));
  canvas.addEventListener('pointerdown', (event) => {
    actions.unlockAudio();
    const rect = canvas.getBoundingClientRect();
    const mx = ((event.clientX - rect.left) / rect.width) * 960;
    const my = ((event.clientY - rect.top) / rect.height) * 600;
    actions.click(mx, my);
  });
  return {
    heldDirection() {
      for (const key of held) if (keyDirs[key]) return keyDirs[key];
      return null;
    },
    cellAt(mx, my) {
      const { cell, ox, oy } = mazeGeometry(state);
      return { x: Math.floor((mx - ox) / cell), y: Math.floor((my - oy) / cell) };
    },
  };
}
