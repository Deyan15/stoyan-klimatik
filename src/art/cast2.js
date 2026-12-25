// Героите от втория свят: Симон, Анна и полицаят.
import { Pix, hash2, clamp } from '../core/gfx.js';
import { once } from './objects.js';

const SIMON_PAL = { H: '#2c211c', h: '#463630', s: '#e0aa88', S: '#b87e60', D: '#2a1c18', W: '#ffffff', K: '#3c4a3c', N: '#c48c6c', b: '#8a6a58', M: '#6c5044', r: '#b0685c', T: '#1c1c26', t: '#34343f', P: '#2c3a54', p: '#1c263a', n: '#f0f0f4', q: '#a8a8b4', C: '#4a4f60', o: '#0c0a10', G: '#ffd23c' };
const SIMON_HEAD = [
  '....HHHHHHH....', '...HhHhHhHHH...', '..HhHhHhHhHHH..', '..HhhssssssHH..', '..HhsssssssssH.', '..HsssssssssssH', '..HssDDDDsDDDs.', '.SSsssssssssss.',
  '.SssssWWKsWWKs.', '.SSsssssssNsss.', '..sssssssNNNs..', '..sbssssssssb..', '..bbbMMMMMMbb..', '..bbbssrrrrbb..', '...bbbbbbbbb...', '....bbbbbbb....',
];
// Кадри: 0 стои, 1 крачи, 2 замахва, 3 замаян, 4 удар, 5 хвърля отгоре, 6 със скръстени ръце, 7 смее се
export function simonSprite(f, dir, mad = false) {
  return once(`simon${f}${dir}${mad}`, () => {
    const p = new Pix(56, 48), X = 19, low = f === 3 ? 3 : f === 1 || f === 2 ? 1 : 0, Y = 3 + low, lean = f === 4 ? 3 : f === 2 ? -2 : 0;
    const legs = f === 1 ? [[X, 0, -3], [X + 9, 3, 3]] : f === 4 ? [[X - 1, 0, -3], [X + 10, 0, 3]] : [[X + 1, 0, 0], [X + 9, 0, 0]];
    for (const [x, up, dx] of legs) {
      p.limb(x + 2, 33, x + 2 + dx, 42 - up, 7, 5, 'P', 'P', 'p');
      p.rect(x + dx, 43 - up, 8, 3, 'n').rect(x + dx, 45 - up, 8, 1, 'q');
    }
    // Широки рамене и черна тениска
    p.limb(X + 7 + lean, Y + 20, X + 7, Y + 28, 19, 15, 't', 'T', 'o');
    p.rect(X - 1 + lean, Y + 16, 17, 6, 'T').rect(X + lean, Y + 16, 15, 1, 't');
    p.rect(X + 4 + lean, Y + 15, 7, 2, 'S');
    p.mat(SIMON_HEAD, X + lean, Y);
    if (f === 7 || f === 2) p.rect(X + 7 + lean, Y + 12, 5, 3, 'o').rect(X + 7 + lean, Y + 12, 5, 1, 'W');
    if (f === 3) p.rect(X + 6, Y + 13, 5, 2, 'o');
    const arm = (sx, x1, y1, x2, y2) => {
      const a = new Pix(56, 48);
      a.limb(X + sx + lean, Y + 19, x1, y1, 7, 5, 't', 'T', 'o').limb(x1, y1, x2, y2, 5, 4, 's', 's', 'S').rect(x2 - 2, y2 - 2, 5, 5, 's');
      p.stamp(a, 0, 0, 'o');
    };
    if (f === 4) { arm(0, X - 4, Y + 24, X - 6, Y + 28); arm(13, X + 22, Y + 18, X + 32, Y + 18); }
    else if (f === 2) { arm(0, X - 8, Y + 17, X - 13, Y + 10); arm(13, X + 15, Y + 25, X + 19, Y + 21); }
    else if (f === 5) { arm(0, X - 6, Y + 12, X - 3, Y + 3); arm(13, X + 19, Y + 12, X + 16, Y + 3); }
    else if (f === 3) { arm(0, X - 4, Y + 25, X - 6, Y + 32); arm(13, X + 17, Y + 25, X + 19, Y + 32); }
    else if (f === 6 || f === 7) { arm(0, X - 1, Y + 25, X + 9, Y + 23); arm(13, X + 15, Y + 26, X + 5, Y + 25); }
    else { arm(0, X - 4, Y + 25, X - 3, Y + 31); arm(13, X + 17, Y + 25, X + 17, Y + 31); }
    return p.outline('o').canvas(mad ? { ...SIMON_PAL, s: '#f0785a', S: '#c44a34', N: '#d85c40' } : SIMON_PAL, dir < 0);
  });
}

const ANNA_PAL = { H: '#f0dcc4', h: '#fff4e4', g: '#cdb092', s: '#eebc9c', S: '#c88c70', D: '#7a5a48', K: '#2a1c20', W: '#ffffff', E: '#4a6c84', L: '#d05a78', B: '#1c1a24', b: '#3a3648', T: '#6a6470', o: '#1a1020', P: '#f0b0b0' };
const ANNA_FACE = ['..ssssss..', '.ssssssss.', '.sDDssDDs.', '.sKKssKKs.', '.sWEssWEs.', 'ssssssssss', '.sssssNss.', '.sPssssPs.', '.sssLLLss.', '..ssLLLs..', '...ssss...'];
// Кадри: 0 стои, 1 люлее се или крачи, 2 маха с ръка, 3 ръце на сърцето, 4 вика
export function annaSprite(f, dir) {
  return once(`anna${f}${dir}`, () => {
    const p = new Pix(44, 48), X = 14, Y = 5 + (f === 1 ? 1 : 0), cx = X + 7;
    // Голямата светла къдрава коса е зад всичко
    for (let i = 0; i < 95; i++) {
      const k = i / 95, y = Y + 1 + k * 25, half = 9 + Math.sin(k * 3.1) * 2.4, x = cx - 1 + (hash2(i, 4) - 0.5) * half * 2;
      p.rect(x - 1, y, 3, 3, hash2(i, 5) > 0.62 ? 'h' : hash2(i, 6) > 0.68 ? 'g' : 'H');
    }
    for (const [x, dx] of f === 1 ? [[X + 3, -2], [X + 9, 2]] : [[X + 3, 0], [X + 9, 0]]) {
      p.limb(x + 1, 34, x + 1 + dx, 40, 4, 4, 's', 's', 'S');
      p.rect(x - 1 + dx, 40, 6, 6, 'B').rect(x - 1 + dx, 40, 6, 1, 'b');
    }
    p.limb(cx, Y + 18, cx, Y + 24, 11, 9, 'b', 'B', 'B');
    for (let j = 0; j < 8; j++) p.rect(cx - 5 - (j >> 1), Y + 24 + j, 11 + (j >> 1) * 2, 1, j % 3 === 1 ? 'b' : 'B');
    p.rect(cx - 3, Y + 14, 7, 3, 's').rect(cx - 2, Y + 13, 5, 1, 'B');
    p.mat(ANNA_FACE, X + 2, Y + 3);
    if (f === 4) p.rect(X + 7, Y + 11, 3, 3, 'K');
    // Бретон
    for (let i = 0; i < 26; i++) p.rect(X + 1 + hash2(i, 9) * 11, Y - 1 + hash2(i, 8) * 4, 3, 2, i % 3 ? 'H' : 'h');
    for (let i = 0; i < 14; i++) { p.set(X + 1 + (i % 2), Y + 4 + i, i % 3 ? 'H' : 'g'); p.set(X + 12 + (i % 2), Y + 4 + i, i % 4 ? 'H' : 'h'); }
    // Татуирана ръка
    const arm = (sx, x1, y1, x2, y2) => {
      const a = new Pix(44, 48);
      a.limb(cx + sx, Y + 17, x1, y1, 4, 4, 's', 's', 'S').limb(x1, y1, x2, y2, 4, 3, 's', 's', 'S');
      for (let y = 0; y < 48; y++) for (let x = 0; x < 44; x++) if (a.get(x, y) && sx > 0 && hash2(x, y) > 0.55) a.set(x, y, 'T');
      p.stamp(a, 0, 0, 'S');
    };
    if (f === 2 || f === 4) arm(5, cx + 11, Y + 13, cx + 12, Y + 4);
    else if (f === 3) arm(5, cx + 6, Y + 23, cx + 1, Y + 19);
    else arm(5, cx + 8, Y + 22, cx + 7, Y + 28);
    if (f === 4) arm(-5, cx - 11, Y + 13, cx - 12, Y + 4);
    else if (f === 3) arm(-5, cx - 6, Y + 23, cx, Y + 19);
    else arm(-5, cx - 8, Y + 22, cx - 7, Y + 28);
    return p.outline('o').canvas(ANNA_PAL, dir < 0);
  });
}

const COP_HEAD = ['...BBBBBBBB....', '..BBBBYYBBBBB..', '..BBBBYYBBBBB..', '.KKKKKKKKKKKKK.', '..HssssssssH...', '..sssKKssKKs...', '..sssssssNss...', '..ssKKKKKKKs...', '..sssKKKKKss...', '...sssssssss...', '....sssssss....'];
export function copSprite(f, dir) {
  return once(`cop${f}${dir}`, () => {
    const p = new Pix(44, 46), X = 13, Y = 4;
    for (const [x, dx] of f ? [[X, -2], [X + 9, 2]] : [[X + 1, 0], [X + 8, 0]]) { p.limb(x + 2, 32, x + 2 + dx, 40, 6, 5, 'P', 'P', 'p'); p.rect(x + dx, 41, 7, 3, 'K'); }
    p.limb(X + 7, Y + 18, X + 7, Y + 26, 19, 18, 'b', 'B', 'P').rect(X - 1, Y + 27, 17, 2, 'K').rect(X + 6, Y + 27, 3, 2, 'Y');
    p.rect(X + 2, Y + 15, 11, 3, 'Y').rect(X + 3, Y + 20, 3, 3, 'Y').mat(COP_HEAD, X, Y);
    const a = new Pix(44, 46);
    if (f === 2) a.limb(X + 13, Y + 17, X + 21, Y + 16, 5, 4, 'b', 'B', 'P').rect(X + 21, Y + 14, 4, 4, 's').rect(X + 24, Y + 15, 5, 2, 'W');
    else a.limb(X, Y + 17, X - 3, Y + 27, 5, 4, 'b', 'B', 'P').rect(X - 5, Y + 27, 4, 4, 's');
    p.stamp(a, 0, 0, 'K');
    return p.outline('K').canvas({ B: '#2f5aa0', b: '#4c7cc4', P: '#1c2c50', p: '#141f3a', Y: '#ffd23c', K: '#14121e', H: '#4a3428', s: '#e8b48c', N: '#c08060', W: '#d8e0ec' }, dir < 0);
  });
}

// --- портрети 64x64
const DITH = [0, 8, 2, 10, 12, 4, 14, 6, 3, 11, 1, 9, 15, 7, 13, 5];
const shadeOf = (ramp, v, x, y) => ramp[clamp(Math.floor(v * (ramp.length - 1) + (DITH[(y & 3) * 4 + (x & 3)] + 0.5) / 16), 0, ramp.length - 1)];
const S_SKIN = ['#7c4c38', '#a86c50', '#d09470', '#e8b490', '#f8d0b0'], A_SKIN = ['#a8685a', '#d0907a', '#eeb498', '#facab0', '#ffe2cc'];

// 'smug' доволен, 'mad' бесен, 'beaten' победен
export function simonPortrait(mood) {
  return once('simonP' + mood, () => {
    const p = new Pix(64, 64), red = mood === 'mad' ? ['#7c3028', '#b04838', '#dc6c50', '#f08c6c', '#ffb090'] : S_SKIN;
    for (let y = 46; y < 64; y++) for (let x = 0; x < 64; x++) {
      const dx = Math.abs(x - 31.5);
      if (y < (dx < 11 ? 46 : 49 + Math.pow((dx - 11) / 21, 2) * 8)) continue;
      p.set(x, y, dx < 9 && y < 54 - dx * 0.4 ? shadeOf(red, 0.45, x, y) : (x * 3 + y) % 19 === 0 ? '#343440' : y < 52 ? '#2a2a36' : '#1c1c26');
    }
    for (let y = 4; y < 57; y++) for (let x = 9; x < 56; x++) {
      const dx = x - 31.5, a = Math.abs(dx), dy = (y - 29) / 26, n = hash2(x + 3, y + 8);
      if (Math.pow(a / 18.5, 2.8) + Math.pow(Math.abs(dy), 2.5) > 1) continue;
      let v = 0.7 - dx * 0.014 - Math.pow(a / 18, 4) * 0.3;
      if (y > 27 && y < 41) { const w = 1.6 + (y - 27) * 0.2; if (a < w) v = dx < 0 ? 0.92 : 0.64; else if (dx > 0 && a < w + 2) v = 0.36; if (y === 40 && a > 1 && a < 4) v = 0.04; }
      if (y > 20 && y < 25 && a > 3 && a < 15) v -= 0.14;
      p.set(x, y, shadeOf(red, v, x, y));
      // Набола брада
      const jaw = a > 14 ? 33 : a > 8 ? 42 : 42;
      if (y > jaw && n > 0.42) p.set(x, y, n > 0.75 ? '#6c4c3c' : '#94705a');
      // Ниско подстригана коса
      const line = 13 + (a > 13 ? (a - 13) * 3.2 : -Math.cos(dx * 0.12) * 1.5);
      if (y < line) p.set(x, y, n > 0.72 ? '#5a463c' : n > 0.35 ? '#3c2c26' : '#2a1e1a');
    }
    for (const s of [-1, 1]) for (let i = 3; i < 14; i++) { const y = 21 + (mood === 'mad' ? (13 - i) * 0.32 : mood === 'smug' && s > 0 ? -1.5 : 0); p.rect(31.5 + s * i, y, 1, 2, '#2a1c18'); }
    for (const x0 of [19, 36]) {
      p.rect(x0, 26, 9, 1, '#4a2c22').rect(x0, 27, 9, mood === 'beaten' ? 1 : 3, '#fffaf2').rect(x0 + 4, 27, 3, mood === 'beaten' ? 1 : 3, '#4a5c4c').rect(x0 + 5, 27, 1, 2, '#141014');
      if (mood === 'smug') p.rect(x0, 26, 9, 2, '#a86c50');
    }
    if (mood === 'smug') { p.rect(25, 46, 12, 1, '#7c3c34'); for (let i = 0; i < 6; i++) p.set(36 + i, 46 - (i >> 1), '#7c3c34'); p.rect(27, 48, 9, 1, '#c88470'); }
    else if (mood === 'mad') { p.rect(23, 44, 17, 7, '#3a0d14').rect(24, 44, 15, 2, '#fffdf4').rect(25, 49, 13, 1, '#e8dccc'); }
    else { p.rect(26, 47, 11, 2, '#7c3c34').set(25, 48, '#7c3c34').set(37, 48, '#7c3c34'); for (let k = 0; k < 5; k++) p.rect(39 + k, 31 + (k % 3), 3, 4, '#8c5a78'); p.rect(14, 12, 10, 4, '#f4e8d4').rect(17, 10, 4, 8, '#f4e8d4'); }
    return p.outline('#120c10').canvas({});
  });
}

// 'smile', 'sad' (няма климатици), 'love', 'shock'
export function annaPortrait(mood) {
  return once('annaP' + mood, () => {
    const p = new Pix(64, 64);
    // Къдрици: стотици малки дъги около лицето
    const curls = (n, seed, inside) => {
      for (let i = 0; i < n; i++) {
        const a = hash2(i, seed) * Math.PI * 2, r = 17 + hash2(i, seed + 1) * 10, x = 31 + Math.cos(a) * r, y = 25 + Math.sin(a) * (r + 3) + (Math.abs(Math.cos(a)) > 0.5 ? 8 : 0);
        if (inside && !(y < 13 || Math.abs(x - 31) > 16)) continue;
        const c = ['#fff6e8', '#f4e0c8', '#e4c8aa', '#c8a888'][Math.floor(hash2(i, seed + 2) * 4)];
        for (let k = 0; k < 6; k++) p.rect(x + Math.cos(k * 0.9 + i) * 2.6, y + k * 0.9 - 2, 2, 2, c);
      }
    };
    curls(330, 21, false);
    for (let y = 47; y < 64; y++) for (let x = 6; x < 58; x++) {
      const dx = Math.abs(x - 31.5);
      if (y < (dx < 8 ? 46 : 51 + Math.pow((dx - 8) / 18, 2) * 9) || dx > 25) continue;
      const strap = dx > 11 && dx < 14, top = y > 59 && dx < 17, ink = x > 44 && hash2(x >> 1, y >> 1) > 0.45;
      p.set(x, y, strap || top ? '#1c1a24' : ink ? '#6c6470' : shadeOf(A_SKIN, 0.62 - (x - 31) * 0.01, x, y));
    }
    for (let y = 6; y < 53; y++) for (let x = 12; x < 52; x++) {
      const dx = x - 31.5, a = Math.abs(dx), dy = (y - 28) / 23.5;
      if (Math.pow(a / (16 - Math.max(0, y - 34) * 0.22), 2.3) + Math.pow(Math.abs(dy), 2.4) > 1) continue;
      let v = 0.8 - dx * 0.01 - Math.pow(a / 16, 4) * 0.35;
      if (y > 28 && y < 38) { if (a < 1.6) v = 0.96; else if (dx > 0 && a < 3.2) v = 0.6; if (y === 37 && a > 1 && a < 3) v = 0.1; }
      p.set(x, y, shadeOf(A_SKIN, v, x, y));
      if (y > 32 && y < 39 && a > 8 && a < 14 && (x + y) % 2) p.set(x, y, '#f4a49c');
    }
    p.rect(25, 51, 14, 2, '#1c1a24').rect(31, 53, 2, 2, '#ffd23c');
    const lift = mood === 'shock' ? -3 : mood === 'sad' ? 0 : -1;
    for (const s of [-1, 1]) {
      for (let i = 4; i < 13; i++) p.set(31.5 + s * i, 19.5 + lift + (mood === 'sad' ? (i - 4) * 0.28 : -Math.sin((i - 4) * 0.35) * 1.6), '#8a6450');
      const x0 = s < 0 ? 19 : 36, tall = mood === 'shock' ? 6 : 4;
      if (mood === 'love') { for (let k = 0; k < 8; k++) p.rect(x0 + k, 27 - Math.round(Math.sin((k / 7) * Math.PI) * 3), 1, 2, '#221418'); }
      else p.rect(x0, 25, 8, tall, '#ffffff').rect(x0 + 2 + (s < 0 ? 1 : 0), 25, 4, tall, '#5a86a0').rect(x0 + 3 + (s < 0 ? 1 : 0), 26, 2, 2, '#141a24').set(x0 + 3, 25, '#ffffff').rect(x0 - 1, 23, 10, 2, '#221418');
      // Мигли
      if (mood !== 'love') for (const k of [0, 2, 4]) p.set(s < 0 ? x0 - 1 - (k ? 0 : 1) + k : x0 + 8 + (k ? 0 : 1) - k, 22, '#221418');
    }
    if (mood === 'shock') p.rect(27, 41, 9, 7, '#c04a68').rect(29, 43, 5, 4, '#3a0d14');
    else if (mood === 'sad') p.rect(27, 43, 10, 2, '#c04a68').rect(28, 45, 8, 1, '#e07a90').set(26, 44, '#c04a68').set(37, 44, '#c04a68');
    else { p.rect(25, 41, 13, 5, '#c04a68').rect(27, 42, 9, 2, '#fffdf8').rect(27, 45, 9, 2, '#e07a90').set(24, 40, '#c04a68').set(38, 40, '#c04a68'); }
    curls(150, 51, true);
    return p.outline('#1a1020').canvas({});
  });
}
