// Чиптюн синтезатор: секвенсор за музика и кратки ефекти.
import { save } from './save.js';
import { SONGS } from './songs.js';

let ac = null, musicBus, sfxBus, noiseBuf, waves;
let song = null, songName = '', nextT = 0, stepIdx = 0, duck = 1;

const SEMI = { C: 0, D: 2, E: 4, F: 5, G: 7, A: 9, B: 11 };
export function noteFreq(n) {
  const m = /^([A-G])([#b]?)(\d)$/.exec(n);
  if (!m) throw new Error('Невалидна нота: ' + n);
  const s = SEMI[m[1]] + (m[2] === '#' ? 1 : m[2] === 'b' ? -1 : 0) + (+m[3] - 4) * 12 - 9;
  return 440 * Math.pow(2, s / 12);
}

// "D5:2 -:1" -> масив от събития по стъпки
export function parseTrack(str) {
  const out = [];
  let at = 0;
  for (const tok of str.replace(/\|/g, ' ').trim().split(/\s+/)) {
    const [n, l] = tok.split(':');
    const len = +(l || 1);
    if (n !== '-') out.push({ at, n, len });
    at += len;
  }
  return { len: at, ev: out };
}

function pulseWave(duty) {
  const N = 32, re = new Float32Array(N), im = new Float32Array(N);
  for (let i = 1; i < N; i++) re[i] = (2 / (i * Math.PI)) * Math.sin(i * Math.PI * duty);
  return ac.createPeriodicWave(re, im);
}

export function initAudio() {
  if (ac) {
    if (ac.state !== 'running') ac.resume();
    return;
  }
  const AC = window.AudioContext || window.webkitAudioContext;
  if (!AC) return;
  try {
    ac = new AC();
  } catch (e) {
    return;
  }
  const comp = ac.createDynamicsCompressor();
  comp.connect(ac.destination);
  musicBus = ac.createGain();
  sfxBus = ac.createGain();
  musicBus.connect(comp);
  sfxBus.connect(comp);
  noiseBuf = ac.createBuffer(1, ac.sampleRate, ac.sampleRate);
  const d = noiseBuf.getChannelData(0);
  for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1;
  waves = { p12: pulseWave(0.125), p25: pulseWave(0.25), p50: pulseWave(0.5) };
  applyVolumes();
  setInterval(schedule, 40);
  if (songName) startSong();
}

// Скрит раздел или заключен телефон: тишина
export function sleepAudio(on) {
  if (!ac) return;
  if (on) ac.suspend();
  else ac.resume();
}

export function applyVolumes() {
  if (!ac) return;
  musicBus.gain.value = Math.pow(save.settings.music / 10, 1.6) * 0.55 * duck;
  sfxBus.gain.value = Math.pow(save.settings.sfx / 10, 1.6) * 0.8;
}
export function duckMusic(on) {
  duck = on ? 0.35 : 1;
  applyVolumes();
}

function voice(bus, wave, f0, f1, t, dur, vol, atk = 0.004) {
  const o = ac.createOscillator(), g = ac.createGain();
  if (waves[wave]) o.setPeriodicWave(waves[wave]);
  else o.type = wave;
  o.frequency.setValueAtTime(f0, t);
  if (f1 !== f0) o.frequency.exponentialRampToValueAtTime(Math.max(20, f1), t + dur);
  g.gain.setValueAtTime(0, t);
  g.gain.linearRampToValueAtTime(vol, t + atk);
  g.gain.setValueAtTime(vol, t + dur * 0.5);
  g.gain.linearRampToValueAtTime(0.0001, t + dur);
  o.connect(g).connect(bus);
  o.start(t);
  o.stop(t + dur + 0.02);
}
function noise(bus, t, dur, vol, freq, type = 'highpass', f1 = freq) {
  const s = ac.createBufferSource(), g = ac.createGain(), f = ac.createBiquadFilter();
  s.buffer = noiseBuf;
  s.loop = true;
  f.type = type;
  f.frequency.setValueAtTime(freq, t);
  f.frequency.exponentialRampToValueAtTime(Math.max(30, f1), t + dur);
  g.gain.setValueAtTime(vol, t);
  g.gain.exponentialRampToValueAtTime(0.001, t + dur);
  s.connect(f).connect(g).connect(bus);
  s.start(t, Math.random() * 0.5);
  s.stop(t + dur + 0.02);
}

const DRUMS = {
  k: (t) => voice(musicBus, 'sine', 150, 45, t, 0.12, 0.7),
  s: (t) => noise(musicBus, t, 0.1, 0.3, 1800),
  h: (t) => noise(musicBus, t, 0.03, 0.13, 7000),
};

function startSong() {
  const def = SONGS[songName];
  song = {
    step: def.step,
    loop: def.loop !== false,
    tracks: def.tracks.map((tr) => {
      const p = parseTrack(tr.n), by = new Map();
      for (const e of p.ev) by.set(e.at, e);
      return { ...tr, len: p.len, by };
    }),
  };
  song.len = Math.max(...song.tracks.map((t) => t.len));
  stepIdx = 0;
  nextT = ac.currentTime + 0.06;
}

export function playMusic(name) {
  if (name === songName) return;
  songName = name;
  song = null;
  if (ac && name) startSong();
}

function schedule() {
  if (!song || ac.state !== 'running') return;
  if (nextT < ac.currentTime - 0.3) nextT = ac.currentTime + 0.05; // след пауза на раздела
  while (nextT < ac.currentTime + 0.14) {
    if (!song.loop && stepIdx >= song.len) {
      song = null;
      return;
    }
    for (const tr of song.tracks) {
      const e = tr.by.get(stepIdx % tr.len);
      if (!e) continue;
      if (tr.w === 'drum') DRUMS[e.n](nextT);
      else {
        const f = noteFreq(e.n), d = e.len * song.step * (tr.gate || 0.85);
        voice(musicBus, tr.w, f, f, nextT, d, tr.v);
      }
    }
    stepIdx++;
    nextT += song.step;
  }
}

// Ефекти: [вълна, f0, f1, продължителност, сила, закъснение]
const SFX = {
  jump: [['p25', 220, 520, 0.14, 0.22]],
  walljump: [['p25', 300, 700, 0.12, 0.22], ['noise', 900, 400, 0.08, 0.2]],
  land: [['noise', 500, 120, 0.07, 0.25]],
  coin: [['p50', 988, 988, 0.06, 0.18], ['p50', 1319, 1319, 0.18, 0.18, 0.06]],
  stomp: [['p50', 420, 90, 0.16, 0.3], ['noise', 700, 200, 0.08, 0.3]],
  boing: [['p25', 160, 760, 0.24, 0.26], ['triangle', 320, 900, 0.2, 0.3, 0.03]],
  punch: [['noise', 1200, 200, 0.1, 0.5], ['p50', 170, 60, 0.12, 0.3]],
  whiff: [['noise', 2400, 900, 0.09, 0.15]],
  cold: [['p12', 1500, 700, 0.16, 0.16], ['p12', 2100, 1400, 0.12, 0.1, 0.04]],
  hot: [['sawtooth', 160, 420, 0.18, 0.14], ['noise', 500, 1500, 0.16, 0.12]],
  freeze: [['p12', 1200, 2400, 0.1, 0.16], ['p12', 1800, 3000, 0.14, 0.13, 0.07]],
  melt: [['noise', 3000, 500, 0.4, 0.2], ['triangle', 700, 200, 0.3, 0.2]],
  crate: [['noise', 900, 150, 0.18, 0.5], ['p50', 200, 70, 0.1, 0.25]],
  hurt: [['sawtooth', 330, 110, 0.26, 0.24], ['p50', 160, 80, 0.2, 0.2, 0.05]],
  die: [['p50', 520, 130, 0.5, 0.25], ['p25', 260, 60, 0.7, 0.25, 0.2]],
  gulp: [['triangle', 240, 420, 0.09, 0.45], ['triangle', 260, 460, 0.09, 0.45, 0.12], ['triangle', 280, 520, 0.12, 0.45, 0.24]],
  part: [['p25', 523, 523, 0.09, 0.2], ['p25', 659, 659, 0.09, 0.2, 0.09], ['p25', 784, 784, 0.09, 0.2, 0.18], ['p25', 1047, 1047, 0.3, 0.2, 0.27]],
  check: [['p25', 587, 587, 0.1, 0.2], ['p25', 880, 880, 0.25, 0.2, 0.1]],
  life: [['p50', 659, 659, 0.1, 0.18], ['p50', 784, 784, 0.1, 0.18, 0.1], ['p50', 1319, 1319, 0.1, 0.18, 0.2], ['p50', 1047, 1047, 0.1, 0.18, 0.3], ['p50', 1568, 1568, 0.25, 0.18, 0.4]],
  mode: [['p50', 700, 700, 0.04, 0.16], ['p50', 1050, 1050, 0.06, 0.16, 0.05]],
  move: [['p50', 440, 440, 0.04, 0.14]],
  ok: [['p50', 520, 1040, 0.12, 0.18]],
  slide: [['noise', 1500, 500, 0.25, 0.16]],
  splash: [['noise', 1200, 300, 0.3, 0.35]],
  swim: [['triangle', 180, 320, 0.12, 0.3]],
  grumble: [['sawtooth', 130, 100, 0.08, 0.14], ['sawtooth', 150, 110, 0.08, 0.14, 0.1], ['sawtooth', 120, 90, 0.12, 0.14, 0.2]],
  zap: [['sawtooth', 90, 1200, 0.08, 0.2], ['sawtooth', 1400, 80, 0.12, 0.2, 0.06], ['noise', 4000, 900, 0.18, 0.25]],
  cluck: [['p25', 700, 1100, 0.05, 0.14], ['p25', 900, 600, 0.07, 0.14, 0.06]],
  coo: [['p12', 1300, 700, 0.16, 0.14]],
  honk: [['p25', 330, 330, 0.12, 0.2], ['p25', 415, 415, 0.12, 0.2]],
  crash: [['noise', 1500, 90, 0.4, 0.6], ['p50', 120, 40, 0.3, 0.3]],
  suck: [['sawtooth', 120, 260, 0.3, 0.1], ['noise', 700, 1800, 0.3, 0.12]],
  buzz: [['sawtooth', 420, 520, 0.12, 0.07]],
  roar: [['sawtooth', 200, 60, 0.6, 0.3], ['noise', 900, 100, 0.6, 0.35]],
  meow: [['p25', 500, 900, 0.14, 0.2], ['p25', 900, 420, 0.3, 0.2, 0.14]],
  laser: [['p12', 1800, 900, 0.1, 0.07]],
  pop: [['p50', 300, 900, 0.07, 0.25]],
  power: [['p25', 392, 392, 0.07, 0.2], ['p25', 523, 523, 0.07, 0.2, 0.07], ['p25', 659, 659, 0.07, 0.2, 0.14], ['p25', 784, 1047, 0.2, 0.2, 0.21]],
  yap: [['p25', 700, 1300, 0.05, 0.2], ['p25', 800, 500, 0.06, 0.2, 0.05]],
  bell: [['p12', 2100, 2100, 0.06, 0.12], ['p12', 2100, 2100, 0.1, 0.12, 0.1]],
  warn: [['p12', 880, 880, 0.07, 0.12], ['p12', 880, 880, 0.07, 0.12, 0.12]],
};

export function sfx(name) {
  if (!ac || ac.state !== 'running') return;
  const t = ac.currentTime;
  for (const [w, f0, f1, d, v, del = 0] of SFX[name]) {
    if (w === 'noise') noise(sfxBus, t + del, d, v, f0, 'lowpass', f1);
    else voice(sfxBus, w, f0, f1, t + del, d, v);
  }
}
