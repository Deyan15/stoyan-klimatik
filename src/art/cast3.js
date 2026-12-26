// Героите от третия свят: Дон Мустачо, хората му и животните на Колумбия. Всички гледат надясно.
import { Pix, hash2, clamp } from '../core/gfx.js';
import { ART, once, mats } from './objects.js';

const BANDIT_HEAD = ['...sssssssss...', '..ssssssssss...', '..sKKKKKKKKK...', '..sKKKKsKKKK...', '.ssKKKssKKKs...', '.sssssssNNss...', '..sKKKKKKKKs...', '..KKsKKKKsKK...', '..ssssrrsss....', '...ssssssss....'];
const HAT = ['.....WWWWWWW.....', '....WWWWWWWWW....', '....WKWKWKWKW....', '....KKKKKKKKK....', 'WWWWWWWWWWWWWWWWW', '.wwwwwwwwwwwwwww.'];
const HAT_PAL = { W: '#f8ecc8', w: '#cdb88a', K: '#3a2418', o: '#1a1020' };
export const hatSprite = (f) => once('hat' + f, () => { const p = new Pix(19, 9); f ? p.mat(['....WWWWWWWWW....', '..WWWWKKKKKWWWW..', 'WWWWKKwwwwwKKWWWW', '..WWWWKKKKKWWWW..', '....WWWWWWWWW....'], 1, 2) : p.mat(HAT, 1, 1); return p.outline('o').canvas(HAT_PAL); });
// Кадри: 0/1 крачи, 2 замахва с шапката, 3 замаян, 4 без шапка
const SHIRTS = [['#e8583c', '#ffa07c', '#a83420'], ['#2f9a8c', '#74d4c4', '#1c6458'], ['#8a4ab0', '#c08ae0', '#5c2c7c']];
export const banditSprite = (f, dir, kind = 0) => once(`bandit${f}${dir}${kind}`, () => {
  const p = new Pix(44, 46), X = 14, Y = f === 3 ? 10 : f === 1 ? 8 : 7;
  for (const [x, dx] of f === 1 ? [[X + 1, -3], [X + 8, 3]] : [[X + 2, 0], [X + 8, 0]]) { p.limb(x + 2, 32, x + 2 + dx, 40, 5, 4, 'P', 'P', 'p'); p.rect(x + dx, 41, 7, 3, 'K'); }
  p.limb(X + 7, Y + 14, X + 7, Y + 22, 14, 14, 'b', 'B', 'k');
  for (let i = 0; i < 16; i++) { const x = X + 1 + hash2(i, 2) * 12, y = Y + 11 + hash2(i, 5) * 13; if (p.get(Math.round(x), Math.round(y))) p.set(x, y, 'F').set(x + 1, y, 'Y'); }
  p.rect(X + 5, Y + 9, 5, 4, 's').rect(X + 6, Y + 11, 3, 1, 'Y').mat(BANDIT_HEAD, X, Y);
  if (f < 3) p.mat(HAT, X - 1, Y - 5);
  else for (let i = 0; i < 11; i++) p.rect(X + 2 + i, Y - 1 + (i % 3 === 0 ? 1 : 0), 1, 3, 'K');
  const arm = (sx, x1, y1, x2, y2) => { const a = new Pix(44, 46); a.limb(X + sx, Y + 13, x1, y1, 5, 5, 'b', 'B', 'k').limb(x1, y1, x2, y2, 4, 3, 's', 's', 'S').rect(x2 - 1, y2 - 1, 4, 4, 's'); p.stamp(a, 0, 0, 'K'); };
  if (f === 2) { arm(0, X - 6, Y + 11, X - 7, Y + 3); arm(13, X + 18, Y + 15, X + 22, Y + 11); }
  else { arm(0, X - 3, Y + 18, X - 2, Y + 23); arm(13, X + 16, Y + 18, X + 17, Y + 23); }
  const [B, b, k] = SHIRTS[kind % 3];
  return p.outline('K').canvas({ ...HAT_PAL, B, b, k, F: '#fff2b0', Y: '#ffd23c', P: '#e8dcc4', p: '#b8a888', s: '#b87850', S: '#8a5434', N: '#8a5434', r: '#7a2c24', K: '#1a1020' }, dir < 0);
});

// Дон Мустачо: бял костюм, шапка колкото сателитна чиния и мустак, който влиза пръв.
// 0 стои, 1 крачи, 2 замахва, 3 замаян, 4 хвърлил шапката, 5 вдигнал ръце, 6 смее се
const DON_HEAD = ['...ssssssssss...', '..sssssssssssS..', '..sDDDssssDDDs..', '..ssssssssssss..', '..sWKssssWKsss..', '.SssssssNNssss..', '.SsssssNNNNsss..', 'MM.MMMMMMMMM.MMM', '.MMMMMMMMMMMMMM.', '..MMMssssssMMM..', '...sssrrrrsss...', '...ssssssssss...', '....SSSSSSSS....'];
const DON_PAL = { s: '#c88a5c', S: '#94603c', D: '#2a1814', W: '#ffffff', K: '#1a1020', N: '#e0a070', M: '#2a1c18', r: '#7a2c24', J: '#f4f0e4', j: '#ffffff', q: '#c4bca8', G: '#ffd23c', g: '#c08a18', R: '#d8302c', H: '#f8ecc8', h: '#cdb88a', o: '#120c10' };
export function donSprite(f, dir, mad = false) {
  return once(`don${f}${dir}${mad}`, () => {
    const p = new Pix(64, 56), X = 23, low = f === 3 ? 3 : f === 1 ? 1 : 0, Y = 10 + low;
    for (const [x, dx] of f === 1 ? [[X, -3], [X + 10, 3]] : [[X + 1, 0], [X + 10, 0]]) { p.limb(x + 2, 42, x + 2 + dx, 50, 7, 6, 'J', 'J', 'q'); p.rect(x + dx - 1, 51, 9, 3, 'K').rect(x + dx, 51, 4, 1, 'W'); }
    p.limb(X + 8, Y + 19, X + 8, Y + 28, 21, 23, 'j', 'J', 'q');
    p.rect(X + 5, Y + 12, 7, 15, 'R').rect(X + 5, Y + 27, 7, 2, 'G');
    for (let i = 0; i < 6; i++) p.set(X + 4 + i, Y + 14 + Math.round(Math.sin((i / 5) * Math.PI) * 4), 'G').set(X + 12 - i, Y + 15 + Math.round(Math.sin((i / 5) * Math.PI) * 4), 'g');
    p.mat(DON_HEAD, X, Y);
    if (f === 6 || f === 5) p.rect(X + 5, Y + 9, 6, 3, 'K').rect(X + 5, Y + 9, 6, 1, 'W');
    if (f !== 4) { p.rect(X - 7, Y - 1, 31, 2, 'H').rect(X - 5, Y + 1, 27, 1, 'h').rect(X, Y - 8, 16, 7, 'H').rect(X + 2, Y - 9, 12, 1, 'H').rect(X, Y - 3, 16, 2, 'R').rect(X + 12, Y - 8, 4, 5, 'h'); for (const s of [X - 7, X + 22]) p.rect(s, Y - 3, 2, 2, 'H'); }
    else p.rect(X + 3, Y - 1, 10, 1, 'D').rect(X + 1, Y, 2, 5, 'D');
    const arm = (sx, x1, y1, x2, y2) => { const a = new Pix(64, 56); a.limb(X + sx, Y + 17, x1, y1, 7, 6, 'j', 'J', 'q').limb(x1, y1, x2, y2, 6, 5, 'j', 'J', 'q').rect(x2 - 2, y2 - 2, 5, 5, 's').rect(x2 - 1, y2 - 2, 2, 1, 'G'); p.stamp(a, 0, 0, 'o'); };
    if (f === 2) { arm(-1, X - 8, Y + 14, X - 10, Y + 5); arm(17, X + 22, Y + 22, X + 26, Y + 18); }
    else if (f === 4) { arm(-1, X - 6, Y + 23, X - 5, Y + 28); arm(17, X + 25, Y + 16, X + 32, Y + 15); }
    else if (f === 5) { arm(-1, X - 9, Y + 11, X - 7, Y + 2); arm(17, X + 25, Y + 11, X + 23, Y + 2); }
    else if (f === 3) { arm(-1, X - 5, Y + 25, X - 7, Y + 31); arm(17, X + 21, Y + 25, X + 23, Y + 31); }
    else { arm(-1, X - 5, Y + 23, X + 1, Y + 27); arm(17, X + 21, Y + 23, X + 20, Y + 29); }
    return p.outline('o').canvas(mad ? { ...DON_PAL, s: '#e8683c', S: '#a83c20', N: '#ff9468' } : DON_PAL, dir < 0);
  });
}
const D_SKIN = ['#6c3c24', '#945c38', '#bc7c50', '#d89c6c', '#f0bc8c'], D_MAD = ['#7a1c14', '#a83420', '#dc5834', '#f47c50', '#ffa47c'];
const D_DITH = [0, 8, 2, 10, 12, 4, 14, 6, 3, 11, 1, 9, 15, 7, 13, 5];
// 'smug', 'mad', 'beaten'
export function donPortrait(mood) {
  return once('donP' + mood, () => {
    const p = new Pix(64, 64), ramp = mood === 'mad' ? D_MAD : D_SKIN;
    const tone = (v, x, y) => ramp[clamp(Math.floor(v * 4 + (D_DITH[(y & 3) * 4 + (x & 3)] + 0.5) / 16), 0, 4)];
    for (let y = 48; y < 64; y++) for (let x = 0; x < 64; x++) { const dx = Math.abs(x - 31.5); if (y < 50 + Math.pow(dx / 31, 2) * 7) continue; p.set(x, y, dx < 7 ? '#d8302c' : dx < 10 ? '#c4bca8' : (x * 5 + y * 3) % 23 === 0 ? '#e0d8c4' : '#f8f4e8'); }
    for (let y = 12; y < 58; y++) for (let x = 8; x < 57; x++) {
      const dx = x - 31.5, a = Math.abs(dx);
      if (Math.pow(a / 21, 2.6) + Math.pow(Math.abs(y - 34) / 23, 2.6) > 1) continue;
      let v = 0.74 - dx * 0.013 - Math.pow(a / 21, 4) * 0.35;
      if (y > 28 && y < 42) { const w = 2.5 + (y - 28) * 0.32; if (a < w) v = dx < 0 ? 0.95 : 0.7; else if (dx > 0 && a < w + 2) v = 0.35; }
      if (y > 50) v -= 0.2;
      p.set(x, y, tone(v, x, y));
    }
    for (const s of [-1, 1]) {
      for (let i = 4; i < 16; i++) p.rect(31.5 + s * i, 23 + (mood === 'mad' ? (14 - i) * 0.35 : mood === 'beaten' ? (i - 6) * 0.3 : s > 0 ? -2 : 0), 1, 3, '#2a1814');
      const x0 = s < 0 ? 18 : 37;
      p.rect(x0, 29, 9, mood === 'beaten' ? 2 : 4, '#fffaf0').rect(x0 + 4, 29, 3, mood === 'beaten' ? 2 : 4, '#3a2418').rect(x0 - 1, 28, 11, 1, '#3a2418');
      // Мустакът: дебел в средата, завит нагоре в края
      for (let i = 0; i < 25; i++) { const k = i / 24, y = 43 + Math.sin(k * 2.6) * 4 - (k > 0.62 ? Math.pow((k - 0.62) * 5.2, 2.2) * (mood === 'beaten' ? -1.6 : 2.6) : 0), h = 7 * (1 - k * 0.72); for (let j = 0; j < h; j++) p.set(31.5 + s * i, y + j - 1, j < 1 ? '#5c4438' : hash2(i, j) > 0.75 ? '#4a342a' : '#241612'); }
    }
    if (mood === 'mad') p.rect(24, 51, 15, 5, '#3a0d14').rect(25, 51, 13, 2, '#fffdf4').rect(34, 51, 3, 2, '#ffd23c');
    else if (mood === 'smug') p.rect(26, 51, 12, 2, '#fffdf4').rect(33, 51, 3, 2, '#ffd23c').rect(25, 50, 14, 1, '#7a2c24');
    else p.rect(27, 53, 9, 1, '#7a2c24');
    if (mood !== 'beaten') { p.rect(1, 13, 62, 4, '#f8ecc8').rect(3, 17, 58, 1, '#cdb88a').rect(14, 0, 36, 13, '#f8ecc8').rect(14, 8, 36, 5, '#d8302c').rect(44, 0, 6, 8, '#cdb88a').rect(1, 11, 4, 3, '#f8ecc8').rect(59, 11, 4, 3, '#f8ecc8'); }
    else { for (let x = 15; x < 49; x++) p.rect(x, 12 - Math.sin(((x - 15) / 34) * Math.PI) * 3, 1, 4 + hash2(x, 3) * 3, '#2a1814'); p.rect(37, 14, 12, 4, '#f4e8d4').rect(41, 11, 4, 10, '#f4e8d4'); }
    return p.outline('#120c10').canvas({});
  });
}

// Лама: 0/1 крачи, 2 се цели, 3 скача
const LLAMA = ['...................E.E....', '...................EWE....', '...................WWWWW..', '...................WKWWWK.', '...................WWWWWW.', '...................WWWWW..', '...................wWW....', '...................wWW....', '...................wWW....', '..................wwWW....', '.TWWWRRYRRYRRWWWWWWWW.....', 'TWWWWRBBRBBRBWWWWWWWW.....', 'TWWWWRRYRRYRRWWWWWWWW.....', '.WWWWYRRYRRYRWWWWWWW......', '.WWWWWWWWWWWWWWWWWWw......', '..wWWWWWWWWWWWWWWWw.......', '..wwwwwwwwwwwwwwwww.......'];
const LLAMA_LEGS = [[[4, 0], [8, 0], [14, 0], [17, 0]], [[3, 0], [9, 1], [13, 1], [18, 0]], [[4, 0], [8, 0], [14, 0], [17, 0]], [[1, 2], [4, 3], [17, 3], [20, 2]]];
export const llamaSprite = (f, dir) => once(`llama${f}${dir}`, () => {
  const p = new Pix(30, 28).mat(LLAMA, 2, 1);
  for (const [x, up] of LLAMA_LEGS[f]) p.rect(x + 1, 18, 3, 8 - up, 'W').rect(x + 1, 25 - up, 3, 1, 'K').rect(x + 1, 18, 1, 7 - up, 'w');
  if (f === 2) p.rect(24, 5, 4, 2, 'K').rect(25, 6, 2, 1, 'P');
  return p.outline('o').canvas({ W: '#f6ead4', w: '#d0bc98', E: '#c09a78', T: '#fff8ea', K: '#1a1020', R: '#d8302c', B: '#2f6fd8', Y: '#ffd23c', P: '#ff8ab4', o: '#1a1020' }, dir < 0);
});
const PARROT = ['..........RRRR..', '.........RRRKRY.', '.........RRRRYYY', '........RRRRR.Y.', '...RRRRRRRRR....', '..RRRRRRRRR.....', 'BBRRRRRRRR......', 'BB..RRRR........', 'Y....K.K........'];
const PARROT_WING = [['....BB..........', '....BYB.........', '....BYYB........', '.....BYRR.......'], ['................', '....RRYB........', '...BYYBB........', '...BBB..........']];
export const parrotSprite = (f, dir) => once(`parrot${f}${dir}`, () => new Pix(18, 17).mat(PARROT, 1, 6).mat(PARROT_WING[f], 1, f ? 9 : 3).outline('o').canvas({ R: '#e8322c', B: '#2f6fd8', Y: '#ffd23c', K: '#1a1020', o: '#1a1020' }, dir < 0));
// Хлапе с жълта фланелка: 0/1 тича, 2 рита
export const kickerSprite = (f, dir) => once(`kicker${f}${dir}`, () => {
  const p = new Pix(30, 32), X = 9;
  if (f === 2) { p.limb(X + 4, 21, X + 3, 27, 4, 3, 's', 's', 'S').rect(X + 1, 28, 6, 2, 'K'); p.limb(X + 7, 21, X + 14, 22, 4, 3, 's', 's', 'S').rect(X + 14, 20, 3, 4, 'K'); }
  else for (const [x, d] of f ? [[X + 2, -2], [X + 7, 2]] : [[X + 3, 0], [X + 7, 0]]) { p.limb(x + 1, 21, x + 1 + d, 27, 4, 3, 's', 's', 'S').rect(x - 1 + d, 28, 6, 2, 'K'); }
  p.rect(X + 1, 18, 10, 5, 'B').rect(X + 1, 11, 10, 8, 'Y').rect(X + 1, 11, 10, 1, 'y').rect(X + 5, 13, 1, 4, 'R').rect(X + 7, 13, 2, 4, 'R');
  p.limb(X, 13, X - 3, 17, 3, 3, 'Y', 'Y', 'Y').limb(X + 11, 13, X + 14, 16, 3, 3, 'Y', 'Y', 'Y').rect(X - 4, 17, 3, 3, 's').rect(X + 13, 16, 3, 3, 's');
  p.rect(X + 2, 4, 9, 7, 's').rect(X + 1, 1, 10, 4, 'K').rect(X + 1, 4, 2, 3, 'K').rect(X + 8, 6, 1, 2, 'K').rect(X + 7, 9, 3, 1, 'W');
  return p.outline('K').canvas({ s: '#a86c44', S: '#7c4c2c', Y: '#ffd23c', y: '#fff0a0', B: '#2f5ad8', R: '#d8302c', W: '#ffffff', K: '#1a1020' }, dir < 0);
});
// Отровна жабка: 0 клечи, 1 скача
export const frogSprite = (f, dir) => once(`frog${f}${dir}`, () => new Pix(20, 16).mat(f ? ['.........YY..YY.', '.........YKYYKY.', '........YYYYYYY.', '.....YKYYYYYYY..', '...YYYYYKYYYY...', '..YYKYYYYYY.B...', 'BB.YYYYYY...BB..', 'B..BB........B..', '....BBB.........'] : ['.........YY..YY.', '.........YKYYKY.', '.....YYYYYYYYYY.', '...YYKYYYYYYYYY.', '..YYYYYYKYYYYY..', '.YYYKYYYYYKYYB..', '.BBYYYYYYYYY.B..', 'BBBB.BB....BBBB.'], 2, f ? 2 : 6).outline('o').canvas({ Y: '#ffd820', K: '#1a1020', B: '#2f8ad8', o: '#1a1020' }, dir < 0));
// Кайман: 0 затворена уста, 1 отворена
export const caimanSprite = (f, dir) => once(`caiman${f}${dir}`, () => {
  const p = new Pix(62, 24);
  p.limb(4, 15, 18, 13, 3, 8, 'g', 'G', 'D').rect(14, 9, 26, 9, 'G').rect(14, 16, 26, 3, 'L').rect(38, 9, 8, 8, 'G').rect(41, 6, 4, 4, 'g').rect(43, 7, 1, 2, 'K').rect(42, 6, 2, 1, 'Y');
  for (let x = 8; x < 39; x += 4) p.rect(x, 7 + (x < 14 ? 4 : 0), 2, 2, 'D');
  if (f) { p.limb(45, 10, 58, 3, 5, 3, 'g', 'G', 'D').limb(45, 17, 59, 18, 4, 3, 'G', 'G', 'D').rect(46, 12, 8, 4, 'R'); for (let i = 0; i < 4; i++) p.rect(48 + i * 3, 9 - i, 1, 3, 'W').rect(48 + i * 3, 14, 1, 3, 'W'); }
  else { p.rect(45, 11, 15, 5, 'G').rect(45, 11, 15, 1, 'g').rect(45, 16, 14, 1, 'L'); for (let i = 0; i < 5; i++) p.rect(47 + i * 3, 14, 1, 2, 'W'); p.rect(58, 10, 2, 1, 'D'); }
  return p.outline('o').canvas({ G: '#5c8a3c', g: '#8cbc5c', D: '#3a5c28', L: '#d0d08c', K: '#1a1020', Y: '#ffe36b', R: '#c84a4a', W: '#ffffff', o: '#14200e' }, dir < 0);
});
// Самолет отстрани
export const planeSide = (dir = 1) => once('planeS' + dir, () => {
  const p = new Pix(124, 44);
  p.limb(16, 22, 98, 22, 12, 18, 'W', 'W', 'q').limb(98, 22, 112, 24, 18, 9, 'W', 'W', 'q');
  for (let i = 0; i < 22; i++) p.rect(6 + i * 0.55, 2 + i, 12 - i * 0.2, 1, i < 7 ? 'Y' : i < 14 ? 'B' : 'R');
  p.rect(14, 21, 88, 3, 'Y').rect(14, 24, 88, 2, 'B').rect(14, 26, 88, 1, 'R');
  for (let x = 28; x < 98; x += 7) p.rect(x, 16, 4, 4, 'b');
  p.rect(102, 17, 8, 4, 'b').limb(62, 27, 42, 40, 8, 4, 'q', 'g', 'g').limb(22, 24, 12, 29, 4, 3, 'q', 'g', 'g').rect(52, 33, 13, 6, 'g').rect(63, 34, 3, 4, 'K');
  return p.outline('o').canvas({ W: '#ffffff', q: '#c4ccda', g: '#8a93a8', Y: '#ffd23c', B: '#2f5ad8', R: '#d8302c', b: '#4a6c94', K: '#1a1020', o: '#1a1020' }, dir < 0);
});

Object.assign(ART, {
  spit: () => mats('spit', ['.GGG.', 'GgWgG', 'GgggG', '.GGG.'], { G: '#8cb84c', g: '#c8e88c', W: '#ffffff' }),
  football: (f) => once('football' + f, () => { const p = new Pix(13, 13); for (let y = -5; y <= 5; y++) for (let x = -5; x <= 5; x++) if (x * x + y * y <= 28) p.set(6 + x, 6 + y, Math.cos(Math.atan2(y, x) * 3 + f * 0.8) > 0.6 && Math.hypot(x, y) > 2.4 || Math.hypot(x, y) < 1.6 ? '#1a1020' : '#ffffff'); return p.outline('#1a1020').canvas({}); }),
  barrel: (f) => once('barrel' + f, () => { const p = new Pix(22, 22), a = f * 0.785; for (let y = -9; y <= 9; y++) for (let x = -9; x <= 9; x++) { const r = Math.hypot(x, y); if (r > 9.4) continue; const u = Math.abs(x * Math.cos(a) + y * Math.sin(a)); p.set(11 + x, 11 + y, r > 7.6 ? '#5a6278' : r > 6.6 ? '#7a4c26' : u < 1 || Math.abs(u - 4) < 0.6 ? '#7a4c26' : '#c98f4e'); } return p.outline('#1a1020').canvas({}); }),
  steelBarrel: (f) => once('steelBarrel' + f, () => { const p = new Pix(22, 22), a = f * 0.785; for (let y = -9; y <= 9; y++) for (let x = -9; x <= 9; x++) { const r = Math.hypot(x, y); if (r > 9.4) continue; const q = Math.abs(x * Math.cos(a) + y * Math.sin(a)); p.set(11 + x, 11 + y, r > 7.4 ? '#4a4f60' : q < 1.2 ? '#d8302c' : x + y < -4 ? '#e8eef8' : '#a8b0c0'); } return p.outline('#1a1020').canvas({}); }),
  mango: () => mats('mango', ['....KG..', '..YYKGG.', '.YYOORR.', 'YWYOORRR', 'YYOOORRR', 'YOOOORR.', '.OOOOR..', '..OOO...'], { K: '#4a3018', G: '#4f9a3c', Y: '#ffd23c', O: '#ff9a3c', R: '#e8502c', W: '#ffffff' }),
  goldAc: (hot) => once('goldAc' + hot, () => new Pix(32, 16).rect(1, 1, 30, 13, hot ? '#ff6a3c' : '#ffc62e').rect(1, 1, 30, 3, hot ? '#ffc08a' : '#fff0a0').rect(3, 10, 26, 3, '#8a5c14').rect(4, 11, 24, 1, hot ? '#ffe36b' : '#59d4ff').rect(25, 5, 3, 2, hot ? '#ff2a1c' : '#4be0a0').rect(4, 6, 9, 1, '#c08a18').outline('#1a1020').canvas({})),
  goldBall: (f) => mats('goldBall' + f, ['..CCCC..', '.CWWccC.', 'CWWcccYC', 'CWccccYC', 'CccccYYC', 'CcccYYYC', '.CYYYYC.', '..CCCC..'], { C: '#c08a18', W: '#ffffff', c: f ? '#8fdcff' : '#c8f2ff', Y: '#ffd23c' }),
  muskal: () => mats('muskal', ['..KK..', '..RR..', '.KRRK.', '.WPPK.', '.WPPK.', '.WPPK.', '.WPPK.', '.WPPK.', '.WPPK.', '..KK..'], { K: '#1a1020', R: '#d8302c', W: '#ffffff', P: '#ff9ac0' }),
});
