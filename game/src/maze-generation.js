import { createSeededRandom } from './seeded-random.js';

export function generateSolvableMaze(config, seed) {
  for (let attempt = 0; attempt < 200; attempt++) {
    const maze = carveMaze(config, seed + attempt * 7919);
    if (placeDoorKeyAndPickups(maze, config, seed + attempt * 104729)) return maze;
  }
  throw new Error('maze generation failed');
}

export const DIRS = [
  { dx: 0, dy: -1, wall: 0, opposite: 2, name: 'north' },
  { dx: 1, dy: 0, wall: 1, opposite: 3, name: 'east' },
  { dx: 0, dy: 1, wall: 2, opposite: 0, name: 'south' },
  { dx: -1, dy: 0, wall: 3, opposite: 1, name: 'west' },
];

export function cellIndex(maze, x, y) { return y * maze.cols + x; }

function carveMaze(config, seed) {
  const { cols, rows } = config;
  const rng = createSeededRandom(seed);
  const walls = Array.from({ length: cols * rows }, () => [true, true, true, true]);
  const visited = new Uint8Array(cols * rows);
  const stack = [{ x: 0, y: rows - 1 }];
  visited[cellIndex({ cols }, 0, rows - 1)] = 1;
  while (stack.length) {
    const cur = stack[stack.length - 1];
    const options = DIRS.filter((d) => {
      const nx = cur.x + d.dx, ny = cur.y + d.dy;
      return nx >= 0 && ny >= 0 && nx < cols && ny < rows && !visited[ny * cols + nx];
    });
    if (!options.length) { stack.pop(); continue; }
    const d = rng.pick(options);
    const nx = cur.x + d.dx, ny = cur.y + d.dy;
    walls[cur.y * cols + cur.x][d.wall] = false;
    walls[ny * cols + nx][d.opposite] = false;
    visited[ny * cols + nx] = 1;
    stack.push({ x: nx, y: ny });
  }
  // Extra loops: wrong turns can circle back instead of always dead-ending.
  let opened = 0, guard = 0;
  while (opened < config.loops && guard++ < 4000) {
    const x = rng.int(cols), y = rng.int(rows), d = DIRS[rng.int(4)];
    const nx = x + d.dx, ny = y + d.dy;
    if (nx < 0 || ny < 0 || nx >= cols || ny >= rows) continue;
    if (!walls[y * cols + x][d.wall]) continue;
    walls[y * cols + x][d.wall] = false;
    walls[ny * cols + nx][d.opposite] = false;
    opened++;
  }
  return { cols, rows, walls, seed,
    start: { x: 0, y: rows - 1 }, exit: { x: cols - 1, y: 0 },
    door: null, key: null, pickups: [] };
}

export function findPath(maze, from, to, blockedIndex = -1) {
  const prev = new Int32Array(maze.cols * maze.rows).fill(-2);
  const queue = [cellIndex(maze, from.x, from.y)];
  prev[queue[0]] = -1;
  for (let head = 0; head < queue.length; head++) {
    const cur = queue[head], cx = cur % maze.cols, cy = Math.floor(cur / maze.cols);
    if (cx === to.x && cy === to.y) break;
    for (const d of DIRS) {
      if (maze.walls[cur][d.wall]) continue;
      const nx = cx + d.dx, ny = cy + d.dy;
      if (nx < 0 || ny < 0 || nx >= maze.cols || ny >= maze.rows) continue;
      const ni = ny * maze.cols + nx;
      if (ni === blockedIndex || prev[ni] !== -2) continue;
      prev[ni] = cur; queue.push(ni);
    }
  }
  const target = cellIndex(maze, to.x, to.y);
  if (prev[target] === -2) return null;
  const path = [];
  for (let cur = target; cur !== -1; cur = prev[cur]) {
    path.push({ x: cur % maze.cols, y: Math.floor(cur / maze.cols) });
  }
  return path.reverse();
}

export function distanceField(maze, from, blockedIndex = -1) {
  const dist = new Int32Array(maze.cols * maze.rows).fill(-1);
  const queue = [cellIndex(maze, from.x, from.y)];
  dist[queue[0]] = 0;
  for (let head = 0; head < queue.length; head++) {
    const cur = queue[head], cx = cur % maze.cols, cy = Math.floor(cur / maze.cols);
    for (const d of DIRS) {
      if (maze.walls[cur][d.wall]) continue;
      const nx = cx + d.dx, ny = cy + d.dy;
      if (nx < 0 || ny < 0 || nx >= maze.cols || ny >= maze.rows) continue;
      const ni = ny * maze.cols + nx;
      if (ni === blockedIndex || dist[ni] !== -1) continue;
      dist[ni] = dist[cur] + 1; queue.push(ni);
    }
  }
  return dist;
}

function degree(maze, x, y) {
  return maze.walls[y * maze.cols + x].filter((w) => !w).length;
}

function placeDoorKeyAndPickups(maze, config, seed) {
  const rng = createSeededRandom(seed);
  const solution = findPath(maze, maze.start, maze.exit);
  if (!solution) return false;
  maze.solution = solution;
  maze.parSteps = Math.round(solution.length * 1.35);
  maze.parSeconds = Math.round(solution.length * 1.15);
  const reserved = new Set([cellIndex(maze, maze.start.x, maze.start.y),
    cellIndex(maze, maze.exit.x, maze.exit.y)]);
  if (config.door) {
    const doorAt = solution[Math.floor(solution.length * 0.72)];
    const doorIndex = cellIndex(maze, doorAt.x, doorAt.y);
    const reach = distanceField(maze, maze.start, doorIndex);
    if (reach[cellIndex(maze, maze.exit.x, maze.exit.y)] !== -1) return false;
    const keySpots = [];
    for (let y = 0; y < maze.rows; y++) for (let x = 0; x < maze.cols; x++) {
      const i = y * maze.cols + x;
      if (reach[i] > solution.length * 0.25 && degree(maze, x, y) === 1 && !reserved.has(i)) {
        keySpots.push({ x, y, dist: reach[i] });
      }
    }
    if (!keySpots.length) return false;
    keySpots.sort((a, b) => b.dist - a.dist);
    const key = keySpots[rng.int(Math.min(5, keySpots.length))];
    maze.door = { x: doorAt.x, y: doorAt.y, open: false };
    maze.key = { x: key.x, y: key.y, taken: false };
    reserved.add(doorIndex); reserved.add(cellIndex(maze, key.x, key.y));
  }
  const deadEnds = [];
  for (let y = 0; y < maze.rows; y++) for (let x = 0; x < maze.cols; x++) {
    const i = y * maze.cols + x;
    if (degree(maze, x, y) === 1 && !reserved.has(i)) deadEnds.push({ x, y });
  }
  rng.shuffle(deadEnds);
  const kinds = ['oil', 'oil', 'oil', 'oil', 'compass', 'chalk', 'oil'];
  maze.pickups = deadEnds.slice(0, Math.min(kinds.length, deadEnds.length))
    .map((spot, i) => ({ ...spot, kind: kinds[i], taken: false }));
  return true;
}
