import { formatClock } from './game-state.js';
import { drawParchmentMinimap, drawStar, roundRect } from './minimap.js';
import { LAYOUT } from './scene-render.js';
import { levelConfig, MAX_LISTED_LEVEL } from './level-design.js';

export function drawTopHud(ctx, state) {
  ctx.fillStyle = '#0d1d24';
  ctx.fillRect(0, 0, LAYOUT.width, 58);
  ctx.fillStyle = '#ffb340';
  ctx.fillRect(0, 58, LAYOUT.width, 3);
  ctx.textBaseline = 'middle';
  ctx.textAlign = 'left';
  ctx.fillStyle = '#ffd166';
  ctx.font = 'bold 26px Georgia, serif';
  ctx.fillText(`LEVEL ${state.level}`, 18, 30);
  ctx.fillStyle = '#f5ead2';
  ctx.font = 'bold 24px Arial, sans-serif';
  ctx.fillText(`TIME ${formatClock(state.time)}`, 168, 30);
  ctx.fillText(`STEPS ${state.steps}`, 352, 30);
  ctx.fillText(`SCORE ${state.score.toLocaleString('en-US')}`, 512, 30);
  ctx.font = 'bold 18px Arial, sans-serif';
  ctx.fillStyle = '#f3d9a0';
  ctx.fillText('OIL', 736, 20);
  drawFuelBar(ctx, state, 736, 30, 206, 16);
}

export function drawFuelBar(ctx, state, x, y, w, h) {
  const frac = Math.max(0, state.fuel / state.fuelMax);
  ctx.fillStyle = '#24343c';
  roundRect(ctx, x, y, w, h, h / 2); ctx.fill();
  const grad = ctx.createLinearGradient(x, y, x + w, y);
  grad.addColorStop(0, frac < 0.25 ? '#e0483a' : '#ff8c42');
  grad.addColorStop(1, '#ffd166');
  ctx.fillStyle = grad;
  if (frac > 0.01) { roundRect(ctx, x, y, Math.max(h, w * frac), h, h / 2); ctx.fill(); }
  ctx.strokeStyle = '#8a6a35'; ctx.lineWidth = 2;
  roundRect(ctx, x, y, w, h, h / 2); ctx.stroke();
}

export function drawSidePanel(ctx, state) {
  const panel = LAYOUT.sidePanel;
  ctx.fillStyle = '#10222b';
  roundRect(ctx, panel.x, panel.y, panel.w, panel.h, 12); ctx.fill();
  ctx.strokeStyle = '#2e525c'; ctx.lineWidth = 2;
  roundRect(ctx, panel.x, panel.y, panel.w, panel.h, 12); ctx.stroke();
  ctx.fillStyle = '#ffd166';
  ctx.font = 'bold 22px Georgia, serif';
  ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
  ctx.fillText('KEEPER MAP', panel.x + panel.w / 2, panel.y + 22);
  drawParchmentMinimap(ctx, state, panel.x + 14, panel.y + 42, panel.w - 28, 162);

  const toolsY = panel.y + 262;
  ctx.fillStyle = '#ffd166';
  ctx.font = 'bold 22px Georgia, serif';
  ctx.fillText('TOOLS', panel.x + panel.w / 2, toolsY);
  const rows = [
    { label: 'Lantern oil', value: `${Math.round(state.fuel)} / ${state.fuelMax}`, bar: true },
    { label: 'Compass [C]', value: `x ${state.compassCharges}`, active: state.time < state.compassUntil },
    { label: 'Chalk [X]', value: `x ${state.chalkLeft}` },
    { label: 'Brass key', value: state.maze.door ? (state.maze.door.open ? 'DOOR OPEN' : state.hasKey ? 'CARRIED' : 'HIDDEN') : 'NO DOOR' },
  ];
  rows.forEach((row, i) => {
    const y = toolsY + 20 + i * 44;
    ctx.fillStyle = row.active ? '#3a2f14' : '#162b34';
    roundRect(ctx, panel.x + 14, y, panel.w - 28, 40, 8); ctx.fill();
    if (row.active) { ctx.strokeStyle = '#ffd166'; ctx.lineWidth = 2; roundRect(ctx, panel.x + 14, y, panel.w - 28, 40, 8); ctx.stroke(); }
    ctx.fillStyle = '#f5ead2';
    ctx.font = 'bold 19px Arial, sans-serif';
    ctx.textAlign = 'left';
    ctx.fillText(row.label, panel.x + 26, y + 21);
    ctx.textAlign = 'right';
    ctx.fillStyle = row.active ? '#ffd166' : '#a7ffd9';
    ctx.fillText(row.value, panel.x + panel.w - 26, y + 21);
    if (row.bar) drawFuelBar(ctx, state, panel.x + 26, y + 30, panel.w - 52, 7);
  });
}

export function drawBottomBar(ctx, state) {
  ctx.fillStyle = '#0d1d24';
  roundRect(ctx, 14, 542, 932, 46, 10); ctx.fill();
  ctx.strokeStyle = '#2e525c'; ctx.lineWidth = 2;
  roundRect(ctx, 14, 542, 932, 46, 10); ctx.stroke();
  ctx.textBaseline = 'middle';
  if (state.time < state.messageUntil && state.message) {
    ctx.fillStyle = '#ffd166';
    ctx.font = 'bold 21px Arial, sans-serif';
    ctx.textAlign = 'center';
    ctx.fillText(state.message, 480, 566);
  } else {
    ctx.fillStyle = '#cfe3da';
    ctx.font = 'bold 19px Arial, sans-serif';
    ctx.textAlign = 'center';
    ctx.fillText('Move WASD / Arrows / Click    C Compass    X Chalk    P Pause    R Restart    M Mute', 480, 566);
  }
}

export function drawTitleScreen(ctx, state, now) {
  ctx.fillStyle = 'rgba(5,13,18,0.91)';
  ctx.fillRect(0, 0, 960, 600);
  ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
  ctx.fillStyle = '#ffd166';
  ctx.font = 'bold 64px Georgia, serif';
  ctx.fillText('LUMEN LABYRINTH', 480, 78);
  ctx.fillStyle = '#a7ffd9';
  ctx.font = 'bold 23px Arial, sans-serif';
  ctx.fillText('Carry the lantern. Map the dark. Find the EXIT before the oil runs out.', 480, 126);
  for (let level = 1; level <= MAX_LISTED_LEVEL; level++) {
    const col = (level - 1) % 3, row = Math.floor((level - 1) / 3);
    const x = 130 + col * 250, y = 162 + row * 128, w = 220, h = 112;
    const cfg = levelConfig(level);
    const best = state.best[level];
    ctx.fillStyle = level === state.level ? '#274b52' : '#12262f';
    roundRect(ctx, x, y, w, h, 12); ctx.fill();
    ctx.strokeStyle = level === state.level ? '#ffd166' : '#2e525c';
    ctx.lineWidth = level === state.level ? 3.5 : 2;
    roundRect(ctx, x, y, w, h, 12); ctx.stroke();
    ctx.fillStyle = '#ffd166';
    ctx.font = 'bold 30px Georgia, serif';
    ctx.fillText(`LEVEL ${level}`, x + w / 2, y + 28);
    ctx.fillStyle = '#f5ead2';
    ctx.font = 'bold 19px Arial, sans-serif';
    ctx.fillText(cfg.name, x + w / 2, y + 54);
    ctx.fillStyle = '#8fb3ab';
    ctx.font = 'bold 16px Arial, sans-serif';
    ctx.fillText(`${cfg.cols}x${cfg.rows}${cfg.door ? ' + locked door' : ''}`, x + w / 2, y + 74);
    if (best) {
      for (let s = 0; s < 3; s++) {
        drawStar(ctx, x + 42 + s * 30, y + 96, 12, s < best.stars ? '#ffd166' : '#3c525c');
      }
      ctx.fillStyle = '#a7ffd9';
      ctx.font = 'bold 17px Arial, sans-serif';
      ctx.fillText(`BEST ${formatClock(best.time)}`, x + w - 52, y + 97);
    } else {
      ctx.fillStyle = '#8fb3ab';
      ctx.font = 'bold 17px Arial, sans-serif';
      ctx.fillText('NOT CLEARED YET', x + w / 2, y + 96);
    }
  }
  ctx.fillStyle = '#f5ead2';
  ctx.font = 'bold 21px Arial, sans-serif';
  ctx.fillText('Click a level or press 1-6, then ENTER.  WASD / arrows move, C compass, X chalk.', 480, 448);
  ctx.fillStyle = '#ffb340';
  ctx.font = 'bold 20px Arial, sans-serif';
  ctx.fillText('Wrong turns burn lantern oil. Dead ends hide oil, chalk and compass charges.', 480, 484);
  const pulse = 0.75 + Math.sin(now * 3) * 0.25;
  ctx.globalAlpha = pulse;
  ctx.fillStyle = '#a7ffd9';
  ctx.font = 'bold 26px Georgia, serif';
  ctx.fillText('PRESS ENTER TO ENTER THE MAZE', 480, 540);
  ctx.globalAlpha = 1;
}

export function drawFinishScreen(ctx, state, now) {
  ctx.fillStyle = 'rgba(5,13,18,0.78)';
  ctx.fillRect(0, 0, 960, 600);
  const x = 240, y = 62, w = 480, h = 476;
  ctx.fillStyle = '#e9d6a4';
  roundRect(ctx, x, y, w, h, 16); ctx.fill();
  ctx.strokeStyle = '#8a6a35'; ctx.lineWidth = 4;
  roundRect(ctx, x, y, w, h, 16); ctx.stroke();
  ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
  ctx.fillStyle = '#14532d';
  ctx.font = 'bold 44px Georgia, serif';
  ctx.fillText('EXIT FOUND!', 480, y + 48);
  ctx.fillStyle = '#5d4a26';
  ctx.font = 'bold 21px Arial, sans-serif';
  ctx.fillText(`Level ${state.level} - ${state.config.name} cleared`, 480, y + 88);
  const finish = state.finish;
  for (let s = 0; s < 3; s++) {
    const pop = 1 + Math.max(0, Math.sin(now * 3 + s)) * 0.06;
    drawStar(ctx, 480 - 78 + s * 78, y + 140, 34 * pop, s < finish.stars ? '#e8a812' : '#b8a678');
  }
  const lines = [
    ['TIME', `${formatClock(state.time)}  (par ${formatClock(finish.parSeconds)})`],
    ['STEPS', `${state.steps}  (par ${finish.parSteps})`],
    ['OIL LEFT', `${Math.round(state.fuel)}  (+${finish.fuelBonus})`],
    ['TIME BONUS', `+${finish.timeBonus}`],
    ['ROUTE BONUS', `+${finish.stepBonus}`],
    ['PICKUPS', `${state.pickupsTaken}  (+${state.pickupsTaken * 150})`],
  ];
  lines.forEach(([label, value], i) => {
    const ly = y + 196 + i * 36;
    ctx.fillStyle = '#5d4a26';
    ctx.font = 'bold 20px Arial, sans-serif';
    ctx.textAlign = 'left'; ctx.fillText(label, x + 56, ly);
    ctx.fillStyle = '#24343c';
    ctx.textAlign = 'right'; ctx.fillText(value, x + w - 56, ly);
  });
  ctx.strokeStyle = '#8a6a35'; ctx.lineWidth = 2;
  ctx.beginPath(); ctx.moveTo(x + 48, y + 414); ctx.lineTo(x + w - 48, y + 414); ctx.stroke();
  ctx.fillStyle = '#14532d';
  ctx.font = 'bold 30px Georgia, serif';
  ctx.textAlign = 'center';
  ctx.fillText(`SCORE ${state.score.toLocaleString('en-US')}`, 480, y + 436);
  if (finish.isBest) {
    ctx.fillStyle = '#b3541e';
    ctx.font = 'bold 19px Arial, sans-serif';
    ctx.fillText('NEW BEST TIME!', 480, y + 462);
  }
  ctx.fillStyle = '#14532d';
  roundRect(ctx, 360, 552, 240, 40, 10); ctx.fill();
  ctx.fillStyle = '#fff3cf';
  ctx.font = 'bold 21px Arial, sans-serif';
  ctx.fillText('ENTER: NEXT LEVEL', 480, 573);
}

export function drawPauseOverlay(ctx) {
  ctx.fillStyle = 'rgba(5,13,18,0.68)';
  ctx.fillRect(0, 0, 960, 600);
  ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
  ctx.fillStyle = '#ffd166';
  ctx.font = 'bold 52px Georgia, serif';
  ctx.fillText('PAUSED', 480, 262);
  ctx.fillStyle = '#f5ead2';
  ctx.font = 'bold 22px Arial, sans-serif';
  ctx.fillText('P resume    R restart level    T title', 480, 322);
}
