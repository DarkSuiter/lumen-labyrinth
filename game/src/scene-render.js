import { cellIndex } from './maze-generation.js';
import { roundRect } from './minimap.js';

export const LAYOUT = {
  width: 960, height: 600,
  mazePanel: { x: 14, y: 66, w: 648, h: 466 },
  mazeArea: { x: 26, y: 80, w: 625, h: 425 },
  sidePanel: { x: 674, y: 66, w: 272, h: 466 },
};

export function mazeGeometry(state) {
  const { maze } = state, area = LAYOUT.mazeArea;
  const cell = Math.floor(Math.min(area.w / maze.cols, area.h / maze.rows));
  return { cell,
    ox: area.x + Math.floor((area.w - cell * maze.cols) / 2),
    oy: area.y + Math.floor((area.h - cell * maze.rows) / 2) };
}

export function drawMazeScene(ctx, state, now) {
  const { maze } = state;
  const { cell, ox, oy } = mazeGeometry(state);
  const panel = LAYOUT.mazePanel;
  ctx.fillStyle = '#fdf6dd';
  roundRect(ctx, panel.x, panel.y, panel.w, panel.h, 12); ctx.fill();
  ctx.strokeStyle = '#2e7d4f'; ctx.lineWidth = 3;
  roundRect(ctx, panel.x, panel.y, panel.w, panel.h, 12); ctx.stroke();

  for (let y = 0; y < maze.rows; y++) for (let x = 0; x < maze.cols; x++) {
    const explored = state.explored.has(cellIndex(maze, x, y));
    const d = state.decor[(y * maze.cols + x) * 3];
    ctx.fillStyle = explored
      ? `rgb(${248 + d * 6},${232 + d * 10 + ((x + y) % 2) * 6},${186 + d * 22})`
      : `rgb(${164 + d * 22},${196 + d * 18},${146 + d * 16})`;
    ctx.fillRect(ox + x * cell, oy + y * cell, cell + 0.5, cell + 0.5);
    if (explored && d > 0.55) {
      ctx.fillStyle = 'rgba(46,125,79,0.4)';
      ctx.fillRect(ox + x * cell + cell * (0.2 + d * 0.5), oy + y * cell + cell * 0.65, 3, 2);
    }
  }

  drawChalkTrail(ctx, state, cell, ox, oy);
  drawWalls(ctx, state, cell, ox, oy);
  for (const pickup of maze.pickups) if (!pickup.taken) drawPickup(ctx, pickup, cell, ox, oy, now);
  if (maze.key && !maze.key.taken) drawBrassKey(ctx, maze.key.x, maze.key.y, cell, ox, oy, now);
  if (maze.door) drawLockedDoor(ctx, maze.door, cell, ox, oy);
  drawStartMarker(ctx, maze.start, cell, ox, oy);
  drawDaylight(ctx, state, cell, ox, oy, now);
  drawExitPortal(ctx, state, cell, ox, oy, now);
  if (state.time < state.compassUntil) drawCompassArrow(ctx, state, cell, ox, oy, now);
  drawParticles(ctx, state, cell, ox, oy);
  drawGardener(ctx, state, cell, ox, oy, now);

  ctx.fillStyle = '#14532d';
  ctx.font = 'bold 20px Arial, sans-serif';
  ctx.textAlign = 'left'; ctx.textBaseline = 'middle';
  const objective = state.fuel <= 0
    ? 'SHADE CLOSED IN - move slowly, find a sun flask!'
    : 'WRONG TURNS BURN SUNLIGHT - DEAD ENDS HIDE TOOLS';
  ctx.fillText(objective, panel.x + 16, panel.y + panel.h - 17);
}

function drawWalls(ctx, state, cell, ox, oy) {
  const { maze } = state;
  const thick = Math.max(5, cell * 0.36);
  for (const pass of [0, 1]) {
    ctx.lineCap = 'round';
    for (let y = 0; y < maze.rows; y++) for (let x = 0; x < maze.cols; x++) {
      const explored = state.explored.has(cellIndex(maze, x, y));
      const walls = maze.walls[cellIndex(maze, x, y)];
      const px = ox + x * cell, py = oy + y * cell;
      const segments = [];
      if (walls[0]) segments.push([px, py, px + cell, py]);
      if (walls[3]) segments.push([px, py, px, py + cell]);
      if (y === maze.rows - 1 && walls[2]) segments.push([px, py + cell, px + cell, py + cell]);
      if (x === maze.cols - 1 && walls[1]) segments.push([px + cell, py, px + cell, py + cell]);
      for (const [x1, y1, x2, y2] of segments) {
        if (pass === 0) {
          ctx.strokeStyle = explored ? '#1e5c3a' : '#527f5e';
          ctx.lineWidth = thick;
          ctx.beginPath(); ctx.moveTo(x1, y1); ctx.lineTo(x2, y2); ctx.stroke();
        } else if (explored) {
          ctx.strokeStyle = 'rgba(190,242,170,0.95)';
          ctx.lineWidth = 2.5;
          ctx.beginPath(); ctx.moveTo(x1, y1 - thick / 2 + 1); ctx.lineTo(x2, y2 - thick / 2 + 1); ctx.stroke();
        }
      }
    }
  }
}

function drawDaylight(ctx, state, cell, ox, oy, now) {
  const px = ox + (state.player.px + 0.5) * cell;
  const py = oy + (state.player.py + 0.5) * cell;
  const flicker = 1 + Math.sin(now * 9) * 0.03 + Math.sin(now * 23) * 0.015;
  const radius = (state.fuel > 0 ? state.config.daylight : 1.5) * cell * flicker;
  const glow = ctx.createRadialGradient(px, py, cell * 0.3, px, py, radius);
  glow.addColorStop(0, 'rgba(255,214,90,0.5)');
  glow.addColorStop(0.55, 'rgba(255,190,70,0.2)');
  glow.addColorStop(1, 'rgba(255,190,70,0)');
  ctx.fillStyle = glow;
  ctx.fillRect(ox, oy, state.maze.cols * cell, state.maze.rows * cell);
  const dark = ctx.createRadialGradient(px, py, radius * 0.55, px, py, radius * 2.6);
  dark.addColorStop(0, 'rgba(24,64,44,0)');
  dark.addColorStop(1, 'rgba(24,64,44,0.34)');
  ctx.fillStyle = dark;
  ctx.fillRect(ox, oy, state.maze.cols * cell, state.maze.rows * cell);
}

function drawGardener(ctx, state, cell, ox, oy, now) {
  const p = state.player;
  let px = ox + (p.px + 0.5) * cell;
  let py = oy + (p.py + 0.5) * cell;
  if (p.bump > 0 && p.bumpDir) {
    const k = Math.sin((p.bump / 0.18) * Math.PI) * cell * 0.16;
    px += p.bumpDir.dx * k; py += p.bumpDir.dy * k;
  }
  const bob = p.tween < 1 ? Math.abs(Math.sin(now * 18)) * cell * 0.06 : Math.sin(now * 2.4) * 1;
  const s = cell / 16.5;
  ctx.fillStyle = 'rgba(0,0,0,0.4)';
  ctx.beginPath(); ctx.ellipse(px, py + 10 * s, 9 * s, 3.5 * s, 0, 0, Math.PI * 2); ctx.fill();
  ctx.strokeStyle = '#ff5a3c'; ctx.lineWidth = 3;
  ctx.beginPath(); ctx.arc(px, py, 13.5 * s, 0, Math.PI * 2); ctx.stroke();
  // Coral gardener shirt
  ctx.fillStyle = '#ff5a3c';
  ctx.beginPath();
  ctx.moveTo(px, py - 11 * s - bob);
  ctx.quadraticCurveTo(px + 9 * s, py - 2 * s, px + 8 * s, py + 11 * s);
  ctx.lineTo(px - 8 * s, py + 11 * s);
  ctx.quadraticCurveTo(px - 9 * s, py - 2 * s, px, py - 11 * s - bob);
  ctx.fill();
  ctx.strokeStyle = '#14532d'; ctx.lineWidth = 2 * s;
  ctx.beginPath(); ctx.moveTo(px - 8 * s, py + 11 * s); ctx.lineTo(px + 8 * s, py + 11 * s); ctx.stroke();
  // Straw hat and face
  ctx.fillStyle = '#f2c94c';
  ctx.beginPath(); ctx.arc(px, py - 7 * s - bob, 6.5 * s, 0, Math.PI * 2); ctx.fill();
  ctx.fillStyle = '#f2c894';
  ctx.beginPath(); ctx.arc(px, py - 6 * s - bob, 4 * s, 0, Math.PI * 2); ctx.fill();
  ctx.fillStyle = '#20303a';
  ctx.beginPath();
  ctx.arc(px - 1.6 * s, py - 6.5 * s - bob, 0.8 * s, 0, Math.PI * 2);
  ctx.arc(px + 1.6 * s, py - 6.5 * s - bob, 0.8 * s, 0, Math.PI * 2);
  ctx.fill();
  // Sunlight in hand
  const lx = px + p.facing * 10 * s, ly = py + 3 * s - bob;
  const halo = ctx.createRadialGradient(lx, ly, 1, lx, ly, 13 * s);
  halo.addColorStop(0, 'rgba(255,224,120,0.95)');
  halo.addColorStop(1, 'rgba(255,190,70,0)');
  ctx.fillStyle = halo;
  ctx.beginPath(); ctx.arc(lx, ly, 13 * s, 0, Math.PI * 2); ctx.fill();
  ctx.fillStyle = '#8a5a12';
  ctx.fillRect(lx - 3.2 * s, ly - 4.5 * s, 6.4 * s, 9 * s);
  ctx.fillStyle = state.fuel > 0 ? '#ffe066' : '#9a8a6a';
  ctx.fillRect(lx - 2 * s, ly - 3 * s, 4 * s, 6 * s);
}

function drawExitPortal(ctx, state, cell, ox, oy, now) {
  const { exit } = state.maze;
  const px = ox + (exit.x + 0.5) * cell, py = oy + (exit.y + 0.5) * cell;
  const pulse = 1 + Math.sin(now * 3.2) * 0.12;
  const halo = ctx.createRadialGradient(px, py, 2, px, py, cell * 2.5 * pulse);
  halo.addColorStop(0, 'rgba(255,90,60,0.9)');
  halo.addColorStop(0.5, 'rgba(255,190,60,0.45)');
  halo.addColorStop(1, 'rgba(255,190,60,0)');
  ctx.fillStyle = halo;
  ctx.beginPath(); ctx.arc(px, py, cell * 2.5 * pulse, 0, Math.PI * 2); ctx.fill();
  ctx.strokeStyle = 'rgba(255,90,60,0.8)'; ctx.lineWidth = 4;
  for (let i = 0; i < 4; i++) {
    const a = now * 0.7 + (i * Math.PI) / 2;
    ctx.beginPath();
    ctx.moveTo(px + Math.cos(a) * cell * 0.72, py + Math.sin(a) * cell * 0.72);
    ctx.lineTo(px + Math.cos(a) * cell * 1.15, py + Math.sin(a) * cell * 1.15);
    ctx.stroke();
  }
  ctx.strokeStyle = '#ffffff'; ctx.lineWidth = 4;
  ctx.beginPath(); ctx.arc(px, py, cell * 0.68, 0, Math.PI * 2); ctx.stroke();
  // Arch doorway
  ctx.fillStyle = '#ff5a3c';
  ctx.beginPath();
  ctx.moveTo(px - cell * 0.5, py + cell * 0.52);
  ctx.lineTo(px - cell * 0.5, py - cell * 0.12);
  ctx.arc(px, py - cell * 0.12, cell * 0.5, Math.PI, 0);
  ctx.lineTo(px + cell * 0.5, py + cell * 0.52);
  ctx.closePath(); ctx.fill();
  ctx.fillStyle = '#fff3b0';
  ctx.beginPath();
  ctx.moveTo(px - cell * 0.32, py + cell * 0.52);
  ctx.lineTo(px - cell * 0.32, py - cell * 0.1);
  ctx.arc(px, py - cell * 0.1, cell * 0.32, Math.PI, 0);
  ctx.lineTo(px + cell * 0.32, py + cell * 0.52);
  ctx.closePath(); ctx.fill();
  // EXIT label pill (kept inside the maze, left of the corner portal)
  const labelW = 92;
  const labelX = Math.max(ox + 3, Math.min(px - labelW - cell * 0.35, ox + state.maze.cols * cell - labelW - 3));
  const labelY = exit.y === 0 ? py + cell * 0.72 : py - cell * 1.5;
  ctx.fillStyle = '#ff5a3c';
  roundRect(ctx, labelX, labelY, labelW, 34, 16); ctx.fill();
  ctx.strokeStyle = '#ffffff'; ctx.lineWidth = 3;
  roundRect(ctx, labelX, labelY, labelW, 34, 16); ctx.stroke();
  ctx.fillStyle = '#ffffff';
  ctx.font = 'bold 24px Arial, sans-serif';
  ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
  ctx.fillText('EXIT', labelX + labelW / 2, labelY + 18);
}

function drawStartMarker(ctx, start, cell, ox, oy) {
  const px = ox + (start.x + 0.5) * cell, py = oy + (start.y + 0.5) * cell;
  ctx.strokeStyle = 'rgba(20,83,45,0.9)'; ctx.lineWidth = 2;
  ctx.beginPath(); ctx.arc(px, py, cell * 0.3, 0, Math.PI * 2); ctx.stroke();
  ctx.fillStyle = 'rgba(20,83,45,0.95)';
  ctx.font = `bold ${Math.max(10, cell * 0.42)}px Arial, sans-serif`;
  ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
  ctx.fillText('S', px, py + 1);
}

function drawChalkTrail(ctx, state, cell, ox, oy) {
  ctx.strokeStyle = '#ff7ab6'; ctx.lineWidth = Math.max(3, cell * 0.14); ctx.lineCap = 'round';
  for (const index of state.chalkMarks) {
    const cx = index % state.maze.cols, cy = Math.floor(index / state.maze.cols);
    const px = ox + (cx + 0.5) * cell, py = oy + (cy + 0.5) * cell, r = cell * 0.2;
    ctx.beginPath();
    ctx.moveTo(px - r, py - r); ctx.lineTo(px + r, py + r);
    ctx.moveTo(px + r, py - r); ctx.lineTo(px - r, py + r);
    ctx.stroke();
  }
}

function drawPickup(ctx, pickup, cell, ox, oy, now) {
  const px = ox + (pickup.x + 0.5) * cell;
  const py = oy + (pickup.y + 0.5) * cell + Math.sin(now * 3 + pickup.x) * 1.5;
  const s = cell / 25;
  const halo = ctx.createRadialGradient(px, py, 1, px, py, cell * 0.62);
  halo.addColorStop(0, 'rgba(255,210,80,0.65)');
  halo.addColorStop(1, 'rgba(255,190,60,0)');
  ctx.fillStyle = halo;
  ctx.beginPath(); ctx.arc(px, py, cell * 0.62, 0, Math.PI * 2); ctx.fill();
  if (pickup.kind === 'sun') {
    ctx.fillStyle = '#c77414';
    roundRect(ctx, px - 5 * s, py - 4 * s, 10 * s, 13 * s, 4 * s); ctx.fill();
    ctx.fillStyle = '#ffd94d';
    roundRect(ctx, px - 3.6 * s, py - 1 * s, 7.2 * s, 8.6 * s, 3 * s); ctx.fill();
    ctx.fillStyle = '#8a5a12';
    ctx.fillRect(px - 2.4 * s, py - 8 * s, 4.8 * s, 4.5 * s);
    ctx.fillStyle = '#fff3cf';
    ctx.beginPath(); ctx.arc(px, py + 3.4 * s, 2 * s, 0, Math.PI * 2); ctx.fill();
  } else if (pickup.kind === 'compass') {
    ctx.fillStyle = '#fff8e6';
    ctx.beginPath(); ctx.arc(px, py, 8 * s, 0, Math.PI * 2); ctx.fill();
    ctx.strokeStyle = '#1e5c3a'; ctx.lineWidth = 2.4 * s; ctx.stroke();
    ctx.fillStyle = '#e0483a';
    ctx.beginPath();
    ctx.moveTo(px, py - 6 * s); ctx.lineTo(px + 2.4 * s, py); ctx.lineTo(px - 2.4 * s, py);
    ctx.closePath(); ctx.fill();
  } else {
    ctx.fillStyle = '#ff7ab6';
    ctx.save(); ctx.translate(px, py); ctx.rotate(-0.6);
    roundRect(ctx, -8 * s, -2.6 * s, 16 * s, 5.2 * s, 2.4 * s); ctx.fill();
    ctx.restore();
  }
}

function drawBrassKey(ctx, x, y, cell, ox, oy, now) {
  const px = ox + (x + 0.5) * cell, py = oy + (y + 0.5) * cell + Math.sin(now * 3.4) * 1.5;
  const s = cell / 25;
  const halo = ctx.createRadialGradient(px, py, 1, px, py, cell * 0.7);
  halo.addColorStop(0, 'rgba(255,209,102,0.7)');
  halo.addColorStop(1, 'rgba(255,209,102,0)');
  ctx.fillStyle = halo;
  ctx.beginPath(); ctx.arc(px, py, cell * 0.7, 0, Math.PI * 2); ctx.fill();
  ctx.strokeStyle = '#d9940d'; ctx.lineWidth = 3.8 * s; ctx.lineCap = 'round';
  ctx.beginPath(); ctx.arc(px - 5 * s, py, 4.6 * s, 0, Math.PI * 2); ctx.stroke();
  ctx.beginPath();
  ctx.moveTo(px - 1 * s, py); ctx.lineTo(px + 9 * s, py);
  ctx.moveTo(px + 6 * s, py); ctx.lineTo(px + 6 * s, py + 5 * s);
  ctx.moveTo(px + 9 * s, py); ctx.lineTo(px + 9 * s, py + 6.5 * s);
  ctx.stroke();
}

function drawLockedDoor(ctx, door, cell, ox, oy) {
  const px = ox + door.x * cell, py = oy + door.y * cell;
  if (door.open) {
    ctx.fillStyle = 'rgba(46,125,79,0.55)';
    ctx.fillRect(px + 2, py + 2, cell * 0.3, cell - 4);
    return;
  }
  ctx.fillStyle = '#1e5c3a';
  ctx.fillRect(px + 3, py + 3, cell - 6, cell - 6);
  ctx.strokeStyle = '#123d26'; ctx.lineWidth = 2;
  for (let i = 1; i < 3; i++) {
    ctx.beginPath();
    ctx.moveTo(px + 3 + ((cell - 6) / 3) * i, py + 3);
    ctx.lineTo(px + 3 + ((cell - 6) / 3) * i, py + cell - 3);
    ctx.stroke();
  }
  ctx.strokeStyle = '#f2c94c'; ctx.lineWidth = 3.5;
  ctx.strokeRect(px + 3, py + 3, cell - 6, cell - 6);
  const cx = px + cell / 2, cy = py + cell / 2, s = cell / 25;
  ctx.fillStyle = '#ff5a3c';
  roundRect(ctx, cx - 5 * s, cy - 1 * s, 10 * s, 8.5 * s, 2 * s); ctx.fill();
  ctx.strokeStyle = '#ff5a3c'; ctx.lineWidth = 2.8 * s;
  ctx.beginPath(); ctx.arc(cx, cy - 1 * s, 4 * s, Math.PI, 0); ctx.stroke();
  ctx.fillStyle = '#ffffff';
  ctx.beginPath(); ctx.arc(cx, cy + 3 * s, 1.8 * s, 0, Math.PI * 2); ctx.fill();
}

function drawCompassArrow(ctx, state, cell, ox, oy, now) {
  const px = ox + (state.player.px + 0.5) * cell, py = oy + (state.player.py + 0.5) * cell;
  const ex = ox + (state.maze.exit.x + 0.5) * cell, ey = oy + (state.maze.exit.y + 0.5) * cell;
  const angle = Math.atan2(ey - py, ex - px);
  ctx.strokeStyle = 'rgba(255,90,60,0.95)'; ctx.lineWidth = 5;
  ctx.setLineDash([8, 7]); ctx.lineDashOffset = -now * 40;
  ctx.beginPath(); ctx.moveTo(px, py);
  ctx.lineTo(px + Math.cos(angle) * cell * 4.4, py + Math.sin(angle) * cell * 4.4);
  ctx.stroke(); ctx.setLineDash([]);
  const tipX = px + Math.cos(angle) * cell * 2.0, tipY = py + Math.sin(angle) * cell * 2.0;
  ctx.fillStyle = '#ff5a3c';
  ctx.save(); ctx.translate(tipX, tipY); ctx.rotate(angle);
  ctx.beginPath();
  ctx.moveTo(22, 0); ctx.lineTo(-11, -12); ctx.lineTo(-4, 0); ctx.lineTo(-11, 12);
  ctx.closePath(); ctx.fill();
  ctx.restore();
}

function drawParticles(ctx, state, cell, ox, oy) {
  for (const p of state.particles) {
    ctx.globalAlpha = Math.max(0, Math.min(1, p.life));
    ctx.fillStyle = p.color;
    ctx.beginPath();
    ctx.arc(ox + (p.x + 0.5) * cell, oy + (p.y + 0.5) * cell, 3.2, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.globalAlpha = 1;
}
