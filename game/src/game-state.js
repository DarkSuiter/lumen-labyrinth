import { generateSolvableMaze, cellIndex } from './maze-generation.js';
import { levelConfig } from './level-design.js';
import { hashCell } from './seeded-random.js';

export function createGameState() {
  return {
    screen: 'title', level: 3, seed: 7, config: null, maze: null,
    player: { x: 0, y: 0, px: 0, py: 0, fromX: 0, fromY: 0, tween: 1, facing: 1, bump: 0, bumpDir: null },
    explored: new Set(), visited: new Set(), chalkMarks: new Set(), particles: [],
    time: 0, steps: 0, score: 0, scoreAtLevelStart: 0, pickupsTaken: 0,
    fuel: 100, fuelMax: 100, compassCharges: 3, compassUntil: -1, chalkLeft: 10,
    hasKey: false, message: '', messageUntil: 0, frozenTime: null,
    best: loadBest(), muted: false, finish: null, titleMaze: null,
  };
}

export function startLevel(state, level, seed) {
  state.level = level;
  state.seed = seed;
  state.config = levelConfig(level);
  state.maze = generateSolvableMaze(state.config, seed * 1000 + level * 131);
  const { start } = state.maze;
  Object.assign(state.player, { x: start.x, y: start.y, px: start.x, py: start.y,
    fromX: start.x, fromY: start.y, tween: 1, facing: 1, bump: 0 });
  state.explored = new Set();
  state.visited = new Set([cellIndex(state.maze, start.x, start.y)]);
  state.gutterWarned = false;
  state.chalkMarks = new Set();
  state.particles = [];
  state.time = 0; state.steps = 0; state.pickupsTaken = 0;
  state.scoreAtLevelStart = state.score;
  state.fuelMax = state.config.fuel;
  state.fuel = state.config.fuel;
  state.compassCharges = state.config.compass;
  state.compassUntil = -1;
  state.chalkLeft = state.config.chalk;
  state.hasKey = false;
  state.finish = null;
  state.message = state.config.door
    ? 'Find the brass key, open the locked gate, reach the EXIT. Retracing burns triple sunlight.'
    : 'Reach the glowing EXIT gate before the shade closes. Retracing burns triple sunlight.';
  state.messageUntil = 6;
  state.decor = buildCellDecor(state.maze);
  revealAroundPlayer(state);
  state.screen = 'play';
}

function buildCellDecor(maze) {
  const decor = new Float32Array(maze.cols * maze.rows * 3);
  for (let y = 0; y < maze.rows; y++) for (let x = 0; x < maze.cols; x++) {
    const i = (y * maze.cols + x) * 3;
    decor[i] = hashCell(x, y, maze.seed);
    decor[i + 1] = hashCell(y, x, maze.seed ^ 0x9e37);
    decor[i + 2] = hashCell(x + 40, y + 9, maze.seed ^ 0x51f7);
  }
  return decor;
}

export function revealAroundPlayer(state) {
  const { maze, player } = state;
  const radius = state.fuel > 0 ? 2.3 : 1.2;
  for (let y = Math.max(0, player.y - 3); y <= Math.min(maze.rows - 1, player.y + 3); y++) {
    for (let x = Math.max(0, player.x - 3); x <= Math.min(maze.cols - 1, player.x + 3); x++) {
      if (Math.hypot(x - player.x, y - player.y) <= radius) {
        state.explored.add(cellIndex(maze, x, y));
      }
    }
  }
}

export function exploredPercent(state) {
  return Math.round((state.explored.size / (state.maze.cols * state.maze.rows)) * 100);
}

export function formatClock(seconds) {
  const s = Math.max(0, Math.floor(seconds));
  return `${String(Math.floor(s / 60)).padStart(2, '0')}:${String(s % 60).padStart(2, '0')}`;
}

export function finishLevel(state) {
  const { maze } = state;
  const timeBonus = Math.max(0, Math.round((maze.parSeconds * 2 - state.time) * 8));
  const stepBonus = Math.max(0, Math.round((maze.parSteps * 1.6 - state.steps) * 6));
  const fuelBonus = Math.round(state.fuel * 4);
  const levelScore = 1000 + timeBonus + stepBonus + fuelBonus + state.pickupsTaken * 150;
  state.score = state.scoreAtLevelStart + levelScore;
  const stars = state.time <= maze.parSeconds && state.steps <= maze.parSteps ? 3
    : state.time <= maze.parSeconds * 1.7 ? 2 : 1;
  const prev = state.best[state.level];
  const isBest = !prev || state.time < prev.time;
  if (isBest || !prev || stars > prev.stars) {
    state.best[state.level] = { time: isBest ? Math.round(state.time) : prev.time,
      stars: Math.max(stars, prev ? prev.stars : 0) };
    saveBest(state.best);
  }
  state.finish = { timeBonus, stepBonus, fuelBonus, levelScore, stars, isBest,
    parSeconds: maze.parSeconds, parSteps: maze.parSteps };
  state.screen = 'finish';
}

function loadBest() {
  try { return JSON.parse(localStorage.getItem('glasshouse-dawn-best') || '{}'); }
  catch { return {}; }
}

function saveBest(best) {
  try { localStorage.setItem('glasshouse-dawn-best', JSON.stringify(best)); } catch { /* private mode */ }
}
