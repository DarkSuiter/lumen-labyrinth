import { createGameState, startLevel } from './game-state.js';
import { moveGardener, useCompass, dropChalkMark, spawnParticles } from './gardener-tools.js';
import { attachGardenerControls } from './player-controls.js';
import { drawMazeScene } from './scene-render.js';
import { drawTopHud, drawSidePanel, drawBottomBar, drawTitleScreen, drawFinishScreen, drawPauseOverlay } from './hud-render.js';
import { createSoundSynth } from './sound-synth.js';
import { applyShotScene } from './shot-scenes.js';
import { DIRS } from './maze-generation.js';

export function bootGlasshouseDawn(canvas) {
  const ctx = canvas.getContext('2d');
  const state = createGameState();
  const sound = createSoundSynth(state);
  const burst = (x, y, color, count) => spawnParticles(state, x, y, color, count);
  const params = new URLSearchParams(location.search);
  const shot = params.get('shot');
  const seed = Number(params.get('seed') || 22);
  if (shot) applyShotScene(state, shot, seed);
  else startLevel(state, 3, seed), state.screen = 'title';

  const controls = attachGardenerControls(canvas, state, {
    unlockAudio: () => sound.unlock(),
    compass: () => { if (state.screen === 'play') useCompass(state, sound); },
    chalk: () => { if (state.screen === 'play') dropChalkMark(state, sound, burst); },
    pause: () => {
      if (state.screen === 'play') state.screen = 'pause';
      else if (state.screen === 'pause') state.screen = 'play';
    },
    restart: () => { if (state.screen !== 'title') startLevel(state, state.level, seed + state.steps); },
    mute: () => { state.muted = !state.muted; },
    title: () => { state.screen = 'title'; },
    selectLevel: (level) => { if (state.screen === 'title') state.level = level; },
    confirm: () => {
      if (state.screen === 'title') startLevel(state, state.level, seed + state.level * 17);
      else if (state.screen === 'finish') startLevel(state, state.level + 1, seed + state.level * 31);
    },
    click: (mx, my) => {
      if (state.screen === 'title') {
        for (let level = 1; level <= 6; level++) {
          const col = (level - 1) % 3, row = Math.floor((level - 1) / 3);
          const x = 130 + col * 250, y = 162 + row * 128;
          if (mx >= x && mx <= x + 220 && my >= y && my <= y + 112) {
            state.level = level;
            startLevel(state, level, seed + level * 17);
            return;
          }
        }
        return;
      }
      if (state.screen === 'finish') { startLevel(state, state.level + 1, seed + state.level * 31); return; }
      if (state.screen !== 'play') return;
      const cell = controls.cellAt(mx, my);
      const dx = cell.x - state.player.x, dy = cell.y - state.player.y;
      const dir = DIRS.find((d) => d.dx === dx && d.dy === dy);
      if (dir) moveGardener(state, dir, sound, burst);
    },
  });

  let last = performance.now();
  const frame = (nowMs) => {
    const dt = Math.min(0.05, (nowMs - last) / 1000);
    last = nowMs;
    const now = state.frozenTime !== null ? state.frozenTime : nowMs / 1000;
    if (state.screen === 'play' && state.frozenTime === null) updatePlay(state, dt, controls, sound, burst);
    render(ctx, state, now);
    requestAnimationFrame(frame);
  };
  requestAnimationFrame(frame);
  return state;
}

function updatePlay(state, dt, controls, sound, burst) {
  state.time += dt;
  state.fuel = Math.max(0, state.fuel - dt * 0.22);
  const p = state.player;
  if (p.bump > 0) p.bump = Math.max(0, p.bump - dt);
  if (p.tween < 1) {
    p.tween = Math.min(1, p.tween + dt / (state.fuel > 0 ? 0.14 : 0.3));
    const t = p.tween, ease = 1 - (1 - t) * (1 - t);
    p.px = p.fromX + (p.x - p.fromX) * ease;
    p.py = p.fromY + (p.y - p.fromY) * ease;
  } else {
    p.px = p.x; p.py = p.y;
    const dir = controls.heldDirection();
    if (dir) moveGardener(state, dir, sound, burst);
  }
  for (const particle of state.particles) {
    particle.x += particle.vx * dt;
    particle.y += particle.vy * dt;
    particle.vy += 1.4 * dt;
    particle.life -= dt;
  }
  state.particles = state.particles.filter((particle) => particle.life > 0);
}

function render(ctx, state, now) {
  ctx.fillStyle = '#dcebc4';
  ctx.fillRect(0, 0, 960, 600);
  drawMazeScene(ctx, state, now);
  if (state.screen !== 'title' && state.screen !== 'finish') {
    drawTopHud(ctx, state);
    drawSidePanel(ctx, state);
    drawBottomBar(ctx, state);
  }
  if (state.screen === 'title') drawTitleScreen(ctx, state, now);
  else if (state.screen === 'finish') drawFinishScreen(ctx, state, now);
  else if (state.screen === 'pause') drawPauseOverlay(ctx);
}

bootGlasshouseDawn(document.getElementById('game'));
