// Stoppuhr und Pausen-Timer für v2. Die Uhr-Mechanik kommt aus dem Calisthenics-Runner von
// 6pack-dev (Git-Submodule `upstream/6pack-dev`, gepinnt, nie kopiert, nie dort editiert):
// Wanduhr-Anker (läuft auch bei gedrosseltem Tab weiter), Hold-Stoppuhr zählt hoch, Pause
// zählt runter und läuft dann in Überzeit, einmaliges Pausen-Ende-Signal.
// Das Skill-Modell (skill/stage/progressions/RPE) brauchen wir nicht: die Engine bekommt einen
// Platzhalter-Skill und genau einen Block. `signals.js` des Upstreams hängt an Capacitor
// (`nativeReminders.js`) und fehlt hier; das Signal ist darum ein kleiner eigener Piepton.
import { createRunner } from '@vos-6pack/skills/runner/engine.js';

const SKILL = { id: 'training-clock', progressions: [{ id: 'free' }] };
const clockOpts = (o = {}) => ({
  onUpdate: o.onUpdate, onRestEnd: o.onRestEnd,
  ...(o.now ? { now: o.now } : {}),
  ...(o.setInterval ? { setInterval: o.setInterval, clearInterval: o.clearInterval } : {}),
});
const make = (block, o) => createRunner({ skill: SKILL, stage: 0, blocks: [block], ...clockOpts(o) });

// Läuft ab Aufruf. `seconds()` = bisher gezählte Sekunden, `stop()` = Sekunden (abgerundet) und Ende.
export function createStopwatch(o = {}) {
  const r = make({ name: 'Satz', type: 'hold', sets: 1, seconds: 1, restSeconds: 0 }, o);
  r.start();
  r.skip(); // prep → work: die Stoppuhr läuft
  return {
    ms: () => { r.tick(); return r.workMs; },
    seconds: () => Math.floor((r.tick(), r.workMs) / 1000),
    stop() {
      r.finishSet();
      const seconds = r.log[0][0] ?? 0;
      r.detach();
      return seconds;
    },
    cancel: () => r.detach(),
  };
}

// Pause: zählt von `seconds` herunter, danach Überzeit; `onEnd` genau einmal bei null.
export function createRestTimer(seconds, o = {}) {
  const r = make({ name: 'Pause', type: 'reps', sets: 1, reps: 1, restSeconds: seconds }, o);
  r.start();
  r.skip(); r.finishSet(); // prep → work → rest: der Countdown läuft
  return {
    state() {
      r.tick();
      const left = r.left, over = Math.max(0, r.workMs - r.total);
      return { left, over, total: r.total, ended: left <= 0 };
    },
    add(ms = 30000) { r.addRest(ms); },
    stop: () => r.detach(),
  };
}

export function formatClock(ms) {
  const s = Math.max(0, Math.ceil(ms / 1000));
  return `${Math.floor(s / 60)}:${String(s % 60).padStart(2, '0')}`;
}
export const formatElapsed = (ms) => {
  const s = Math.max(0, Math.floor(ms / 1000));
  return `${Math.floor(s / 60)}:${String(s % 60).padStart(2, '0')}`;
};

// ── Signal ──
let ctx = null;
// Beim ersten Tipp aufrufen (Browser erlauben Ton erst nach einer Geste).
export function primeAudio() {
  try {
    const A = globalThis.AudioContext || globalThis.webkitAudioContext;
    if (!ctx && A) ctx = new A();
    ctx?.resume?.().catch(() => {});
  } catch { /* ohne Ton weiter */ }
}
export function signal() {
  try { globalThis.navigator?.vibrate?.([200, 100, 200]); } catch { /* egal */ }
  try {
    if (!ctx || ctx.state !== 'running') return;
    const o = ctx.createOscillator(), g = ctx.createGain(), t = ctx.currentTime;
    o.frequency.value = 880;
    g.gain.setValueAtTime(0.0001, t);
    g.gain.linearRampToValueAtTime(0.22, t + 0.01);
    g.gain.linearRampToValueAtTime(0.0001, t + 0.35);
    o.connect(g); g.connect(ctx.destination);
    o.start(t); o.stop(t + 0.36);
  } catch { /* Ton darf die Uhr nie stoppen */ }
}
