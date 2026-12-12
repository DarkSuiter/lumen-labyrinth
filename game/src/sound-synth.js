export function createSoundSynth(state) {
  let ctx = null;
  const ensure = () => {
    if (!ctx) { try { ctx = new (window.AudioContext || window.webkitAudioContext)(); } catch { ctx = null; } }
    if (ctx && ctx.state === 'suspended') ctx.resume();
    return ctx;
  };
  const tone = (freq, dur, type = 'sine', gain = 0.08, slide = 0, delay = 0) => {
    if (state.muted) return;
    const audio = ensure(); if (!audio) return;
    const t = audio.currentTime + delay;
    const osc = audio.createOscillator(), amp = audio.createGain();
    osc.type = type; osc.frequency.setValueAtTime(freq, t);
    if (slide) osc.frequency.exponentialRampToValueAtTime(Math.max(30, freq + slide), t + dur);
    amp.gain.setValueAtTime(gain, t);
    amp.gain.exponentialRampToValueAtTime(0.0001, t + dur);
    osc.connect(amp).connect(audio.destination);
    osc.start(t); osc.stop(t + dur + 0.02);
  };
  return {
    unlock: ensure,
    step: () => tone(180 + Math.random() * 40, 0.07, 'triangle', 0.035, -60),
    bump: () => tone(90, 0.12, 'square', 0.05, -30),
    pickup: () => { tone(660, 0.1, 'sine', 0.07); tone(990, 0.14, 'sine', 0.07, 0, 0.07); },
    key: () => { tone(880, 0.1, 'triangle', 0.08); tone(1320, 0.18, 'triangle', 0.08, 0, 0.09); },
    door: () => tone(140, 0.35, 'sawtooth', 0.05, 120),
    chalk: () => tone(1200, 0.05, 'square', 0.02, -500),
    compass: () => tone(520, 0.2, 'sine', 0.06, 260),
    win: () => [523, 659, 784, 1046].forEach((f, i) => tone(f, 0.28, 'triangle', 0.09, 0, i * 0.12)),
  };
}
