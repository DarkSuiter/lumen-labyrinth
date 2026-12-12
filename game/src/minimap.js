import { cellIndex } from './maze-generation.js';
import { exploredPercent } from './game-state.js';

export function drawParchmentMinimap(ctx, state, x, y, w, h) {
  const { maze } = state;
  ctx.fillStyle = '#e9d6a4';
  roundRect(ctx, x - 6, y - 6, w + 12, h + 12, 8); ctx.fill();
  ctx.strokeStyle = '#8a6a35'; ctx.lineWidth = 3;
  roundRect(ctx, x - 6, y - 6, w + 12, h + 12, 8); ctx.stroke();
  ctx.fillStyle = '#c9b078';
  ctx.fillRect(x, y, w, h);
  const cw = w / maze.cols, ch = h / maze.rows;
  for (let cy = 0; cy < maze.rows; cy++) for (let cx = 0; cx < maze.cols; cx++) {
    if (!state.explored.has(cellIndex(maze, cx, cy))) continue;
    ctx.fillStyle = '#fff3cf';
    ctx.fillRect(x + cx * cw, y + cy * ch, cw + 0.5, ch + 0.5);
  }
  ctx.strokeStyle = '#5d4a26'; ctx.lineWidth = 1.6;
  ctx.beginPath();
  for (let cy = 0; cy < maze.rows; cy++) for (let cx = 0; cx < maze.cols; cx++) {
    if (!state.explored.has(cellIndex(maze, cx, cy))) continue;
    const walls = maze.walls[cellIndex(maze, cx, cy)];
    const px = x + cx * cw, py = y + cy * ch;
    if (walls[0]) { ctx.moveTo(px, py); ctx.lineTo(px + cw, py); }
    if (walls[3]) { ctx.moveTo(px, py); ctx.lineTo(px, py + ch); }
    if (cy === maze.rows - 1 && walls[2]) { ctx.moveTo(px, py + ch); ctx.lineTo(px + cw, py + ch); }
    if (cx === maze.cols - 1 && walls[1]) { ctx.moveTo(px + cw, py); ctx.lineTo(px + cw, py + ch); }
  }
  ctx.stroke();
  ctx.fillStyle = '#2f7d5c';
  for (const index of state.chalkMarks) {
    const cx = index % maze.cols, cy = Math.floor(index / maze.cols);
    ctx.beginPath();
    ctx.arc(x + (cx + 0.5) * cw, y + (cy + 0.5) * ch, Math.max(2, cw * 0.22), 0, Math.PI * 2);
    ctx.fill();
  }
  if (maze.door && !maze.door.open) {
    ctx.fillStyle = '#b3541e';
    ctx.fillRect(x + maze.door.x * cw + 1, y + maze.door.y * ch + 1, cw - 2, ch - 2);
  }
  drawStar(ctx, x + (maze.exit.x + 0.5) * cw, y + (maze.exit.y + 0.5) * ch,
    Math.max(6, cw * 0.85), '#0c8a5f');
  const px = x + (state.player.px + 0.5) * cw, py = y + (state.player.py + 0.5) * ch;
  ctx.fillStyle = '#d63c2f';
  ctx.strokeStyle = '#fff3cf'; ctx.lineWidth = 2;
  ctx.beginPath(); ctx.arc(px, py, Math.max(4.5, cw * 0.42), 0, Math.PI * 2); ctx.fill(); ctx.stroke();
  ctx.fillStyle = '#e9d6a4';
  roundRect(ctx, x + w / 2 - 112, y + h + 11, 224, 27, 13); ctx.fill();
  ctx.strokeStyle = '#8a6a35'; ctx.lineWidth = 2;
  roundRect(ctx, x + w / 2 - 112, y + h + 11, 224, 27, 13); ctx.stroke();
  ctx.fillStyle = '#3d2c12';
  ctx.font = 'bold 19px Arial, sans-serif';
  ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
  ctx.fillText(`MAP ${exploredPercent(state)}% EXPLORED`, x + w / 2, y + h + 25);
}

export function drawStar(ctx, cx, cy, r, color) {
  ctx.fillStyle = color;
  ctx.beginPath();
  for (let i = 0; i < 10; i++) {
    const radius = i % 2 === 0 ? r : r * 0.45;
    const angle = -Math.PI / 2 + (i * Math.PI) / 5;
    const px = cx + Math.cos(angle) * radius, py = cy + Math.sin(angle) * radius;
    if (i === 0) ctx.moveTo(px, py); else ctx.lineTo(px, py);
  }
  ctx.closePath(); ctx.fill();
}

export function roundRect(ctx, x, y, w, h, r) {
  ctx.beginPath();
  ctx.moveTo(x + r, y);
  ctx.arcTo(x + w, y, x + w, y + h, r);
  ctx.arcTo(x + w, y + h, x, y + h, r);
  ctx.arcTo(x, y + h, x, y, r);
  ctx.arcTo(x, y, x + w, y, r);
  ctx.closePath();
}
