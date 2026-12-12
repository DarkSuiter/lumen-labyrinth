import { startLevel, finishLevel, revealAroundPlayer } from './game-state.js';
import { cellIndex, distanceField } from './maze-generation.js';
import { spawnParticles } from './gardener-tools.js';

export function applyShotScene(state, name, seed) {
  state.frozenTime = 1.35;
  if (name === 'title') {
    startLevel(state, 3, seed);
    state.best = { 1: { time: 74, stars: 3 }, 2: { time: 118, stars: 2 } };
    state.level = 3;
    state.screen = 'title';
    return;
  }
  if (name === 'finish') {
    startLevel(state, 3, seed);
    walkSolution(state, 1);
    state.time = 96; state.steps = 121; state.fuel = 41; state.pickupsTaken = 3;
    state.score = 3100; state.scoreAtLevelStart = 3100;
    finishLevel(state);
    spawnParticles(state, state.maze.exit.x, state.maze.exit.y, '#ff5a3c', 26);
    return;
  }
  startLevel(state, 3, seed);
  if (name === 'tools') {
    walkSolution(state, 0.66);
    state.hasKey = true;
    if (state.maze.key) state.maze.key.taken = true;
    state.time = 128; state.steps = 164; state.score = 3980;
    state.fuel = 52; state.compassCharges = 2; state.chalkLeft = 6;
    state.compassUntil = state.time + 5;
    state.message = 'COMPASS LIT - PETALS MARK YOUR ROUTE - BRASS KEY CARRIED';
    state.messageUntil = state.time + 5;
    spawnParticles(state, state.player.x, state.player.y, '#ff7ab6', 12);
    return;
  }
  // cover: mid-run, map about three-fifths filled
  walkSolution(state, 0.58);
  state.time = 107; state.steps = 128; state.score = 4250;
  state.fuel = 58; state.compassCharges = 3; state.chalkLeft = 7;
  state.message = 'RETRACING BURNS TRIPLE SUNLIGHT - A FRESH LOOP MAY BE CHEAPER';
  state.messageUntil = state.time + 5;
  spawnParticles(state, state.maze.exit.x, state.maze.exit.y, '#ff5a3c', 18);
  spawnParticles(state, state.player.x, state.player.y, '#ffd94d', 10);
}

function walkSolution(state, fraction) {
  const { maze } = state;
  const solution = maze.solution;
  const stop = Math.min(solution.length - 1, Math.floor(solution.length * fraction));
  // Explored region: everything reachable within the distance the gardener has
  // effectively covered, which fills the map the way real exploration does.
  const dist = distanceField(maze, maze.start);
  const covered = dist[cellIndex(maze, solution[stop].x, solution[stop].y)];
  const target = Math.round(maze.cols * maze.rows * (fraction === 1 ? 0.97 : 0.62));
  let threshold = covered;
  const byDistance = [...dist].filter((d) => d >= 0).sort((a, b) => a - b);
  if (byDistance.length) threshold = byDistance[Math.min(target, byDistance.length - 1)];
  state.explored = new Set();
  for (let i = 0; i < dist.length; i++) if (dist[i] >= 0 && dist[i] <= threshold) state.explored.add(i);
  for (let i = 0; i <= stop; i += 9) {
    state.chalkMarks.add(cellIndex(maze, solution[i].x, solution[i].y));
  }
  const spot = solution[stop];
  Object.assign(state.player, { x: spot.x, y: spot.y, px: spot.x, py: spot.y,
    fromX: spot.x, fromY: spot.y, tween: 1, facing: 1 });
  for (const pickup of maze.pickups) {
    const d = dist[cellIndex(maze, pickup.x, pickup.y)];
    if (d >= 0 && d < threshold * 0.45) pickup.taken = true;
  }
  revealAroundPlayer(state);
}
