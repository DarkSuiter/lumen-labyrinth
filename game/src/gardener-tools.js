import { cellIndex, distanceField } from './maze-generation.js';
import { revealAroundPlayer, finishLevel } from './game-state.js';

export function moveGardener(state, dir, sound, burst) {
  const { maze, player } = state;
  if (player.tween < 1) return false;
  const nx = player.x + dir.dx, ny = player.y + dir.dy;
  player.facing = dir.dx !== 0 ? dir.dx : player.facing;
  const blockedByWall = maze.walls[cellIndex(maze, player.x, player.y)][dir.wall];
  if (blockedByWall || nx < 0 || ny < 0 || nx >= maze.cols || ny >= maze.rows) {
    player.bump = 0.18; player.bumpDir = dir;
    sound.bump();
    return false;
  }
  if (maze.door && !maze.door.open && maze.door.x === nx && maze.door.y === ny) {
    if (!state.hasKey) {
      player.bump = 0.18; player.bumpDir = dir;
      state.message = 'Locked door. The brass key is hidden in a dead end.';
      state.messageUntil = state.time + 3;
      sound.bump();
      return false;
    }
    maze.door.open = true;
    state.message = 'The brass key turns. The door swings open.';
    state.messageUntil = state.time + 3;
    sound.door();
    burst(nx, ny, '#ffd166', 16);
  }
  const revisiting = state.visited.has(cellIndex(maze, nx, ny));
  player.fromX = player.x; player.fromY = player.y;
  player.x = nx; player.y = ny; player.tween = 0;
  state.steps++;
  // Old ground falls into shade: retracing explored cells burns triple
  // sunlight, so a dead-end detour for the key or a flask must be weighed against
  // the cost of walking back, and a fresh loop can be the cheaper route.
  state.fuel = Math.max(0, state.fuel - (revisiting ? 1.65 : 0.55));
  if (revisiting && !state.gutterWarned) {
    state.gutterWarned = true;
    state.message = 'Old ground falls into shade: retracing burns triple sunlight.';
    state.messageUntil = state.time + 3.5;
  }
  sound.step();
  state.visited.add(cellIndex(maze, nx, ny));
  revealAroundPlayer(state);
  collectAtGardener(state, sound, burst);
  if (nx === maze.exit.x && ny === maze.exit.y) {
    burst(nx, ny, '#ff5a3c', 42);
    sound.win();
    finishLevel(state);
  }
  return true;
}

function collectAtGardener(state, sound, burst) {
  const { maze, player } = state;
  if (maze.key && !maze.key.taken && maze.key.x === player.x && maze.key.y === player.y) {
    maze.key.taken = true;
    state.hasKey = true;
    state.message = 'Brass key found. Now find the locked door.';
    state.messageUntil = state.time + 3.5;
    sound.key();
    burst(player.x, player.y, '#ffd166', 18);
  }
  for (const pickup of maze.pickups) {
    if (pickup.taken || pickup.x !== player.x || pickup.y !== player.y) continue;
    pickup.taken = true;
    state.pickupsTaken++;
    if (pickup.kind === 'sun') {
      state.fuel = Math.min(state.fuelMax, state.fuel + 34);
      state.message = 'Sun flask: daylight refilled +34.';
    } else if (pickup.kind === 'compass') {
      state.compassCharges++;
      state.message = 'Compass charge +1. Press C to point at the EXIT.';
    } else {
      state.chalkLeft += 4;
      state.message = 'Chalk +4. Press X to mark a corridor.';
    }
    state.messageUntil = state.time + 3;
    sound.pickup();
    burst(player.x, player.y, '#ffb340', 14);
  }
}

export function useCompass(state, sound) {
  if (state.compassCharges <= 0) {
    state.message = 'No compass charges left. Dead ends may hide more.';
    state.messageUntil = state.time + 3;
    return;
  }
  state.compassCharges--;
  state.compassUntil = state.time + 5;
  const dist = distanceField(state.maze, state.player,
    state.maze.door && !state.maze.door.open
      ? cellIndex(state.maze, state.maze.door.x, state.maze.door.y) : -1);
  const steps = dist[cellIndex(state.maze, state.maze.exit.x, state.maze.exit.y)];
  state.message = steps >= 0
    ? `Compass: EXIT is ${steps} steps away. Follow the gold arrow.`
    : 'Compass spins: the locked door blocks the way. Find the key.';
  state.messageUntil = state.time + 5;
  sound.compass();
}

export function dropChalkMark(state, sound, burst) {
  const index = cellIndex(state.maze, state.player.x, state.player.y);
  if (state.chalkMarks.has(index)) return;
  if (state.chalkLeft <= 0) {
    state.message = 'Out of chalk. Marked corridors stay on your map.';
    state.messageUntil = state.time + 3;
    return;
  }
  state.chalkLeft--;
  state.chalkMarks.add(index);
  sound.chalk();
  burst(state.player.x, state.player.y, '#f5f0dc', 8);
}

export function spawnParticles(state, cellX, cellY, color, count) {
  for (let i = 0; i < count; i++) {
    const angle = (i / count) * Math.PI * 2 + (i % 5) * 0.37;
    const speed = 0.6 + (i % 7) * 0.22;
    state.particles.push({ x: cellX, y: cellY, vx: Math.cos(angle) * speed,
      vy: Math.sin(angle) * speed - 0.5, life: 0.9, color });
  }
}
