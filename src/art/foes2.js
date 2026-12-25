// Противниците от втория свят. Всички гледат надясно.
import { Pix, hash2 } from '../core/gfx.js';
import { ART, once, mats } from './objects.js';

const GUARD_HEAD = ['...ssssssss....', '..sssssssshs...', '..ssssssssss...', '.sKKKKKKKKKK...', '.ssKKKKsKKKK...', '.sssKKssNKKs...', '.ssssssNNsss...', '.sssKKKKKss....', '..ssssssss.....'];
// Кадри: 0/1 крачи, 2 напряга се, 3 замаян
export const guardSprite = (f, dir) => once(`guard${f}${dir}`, () => {
  const p = new Pix(44, 40), X = 13, Y = f === 3 ? 6 : f === 1 ? 4 : 3;
  for (const [x, dx] of f === 1 ? [[X + 1, -2], [X + 9, 2]] : [[X + 2, 0], [X + 9, 0]]) { p.limb(x + 2, 28, x + 2 + dx, 34, 6, 5, 'P', 'P', 'p'); p.rect(x + dx, 35, 7, 3, 'K'); }
  p.limb(X + 7, Y + 14, X + 7, Y + 20, 23, 17, 'b', 'B', 'k');
  p.rect(X + 4, Y + 9, 6, 9, 'W').rect(X + 6, Y + 10, 2, 8, 'R').mat(GUARD_HEAD, X, Y);
  const arm = (sx, x1, y1, x2, y2) => { const a = new Pix(44, 40); a.limb(X + sx, Y + 13, x1, y1, 8, 7, 'b', 'B', 'k').limb(x1, y1, x2, y2, 6, 5, 'b', 'B', 'k').rect(x2 - 2, y2 - 2, 5, 5, 's'); p.stamp(a, 0, 0, 'K'); };
  if (f === 2) { arm(-1, X - 7, Y + 13, X - 6, Y + 5); arm(15, X + 21, Y + 13, X + 20, Y + 5); } else { arm(-1, X - 4, Y + 19, X - 3, Y + 24); arm(15, X + 18, Y + 19, X + 18, Y + 24); }
  return p.outline('K').canvas({ B: '#2c2e3c', b: '#484c60', k: '#1a1c28', W: '#f0f0f4', R: '#c8302c', P: '#24262f', p: '#181920', s: '#dca07c', h: '#ffd8b8', N: '#b47c5c', K: '#100e16' }, dir < 0);
});
export const droneSprite = (f) => once('drone' + f, () => {
  const p = new Pix(30, 18);
  for (const x of [2, 20]) { p.rect(f ? x : x + 2, 2, f ? 9 : 5, 1, 'w').rect(x + 4, 3, 1, 4, 'G'); }
  p.rect(5, 6, 20, 2, 'G').rect(9, 5, 12, 7, 'D').rect(10, 5, 10, 2, 'd').rect(13, 9, 4, 3, 'K').rect(14, 9, 2, 2, 'R').rect(8, 12, 1, 3, 'G').rect(21, 12, 1, 3, 'G').rect(7, 15, 4, 1, 'G').rect(19, 15, 4, 1, 'G');
  return p.outline('K').canvas({ w: '#dce8f4', G: '#7c8698', D: '#3a3f52', d: '#5c6480', R: '#ff3a2c', K: '#14121e' });
});
const GULL = ['...........WWW..', '..........WWKWYY', '..........WWWWYO', 'g........WWWWW..', 'ggWWWWWWWWWWW...', '.gWWWWWWWWWW....', '...wwwwwwww.....', '......Y.Y.......'];
const GULL_WING = [['.....gg.........', '....gggg........', '....GGGGg.......', '.....GGGGG......'], ['....GGGGGG......', '...GGGGGG.......', '..gggg..........', '..KK............']];
export const gullSprite = (f, dir) => once(`gull${f}${dir}`, () => new Pix(20, 17).mat(GULL, 1, 6).mat(GULL_WING[f], 1, f ? 10 : 3).outline('o').canvas({ W: '#ffffff', w: '#ccd8e4', G: '#a4b2c4', g: '#7c8ca4', K: '#1a1020', Y: '#ffb020', O: '#e8432f', o: '#1a1020' }, dir < 0));
const DOG = ['..........T...T.', '..........TT.TT.', '..........TTTTT.', '..........TKTTKK', '...........TTTTK', 'T........RRRWW..', 'TT.TTTTTTRRR....', '.TTTTTTTTTT.....', '..TTTTTTTTT.....', '..tttTTTttT.....'];
const DOG_LEGS = [['..t.T....t.T....', '..t.T....t.T....'], ['.t...T..t...T...', 't.....T.t....T..']];
export const dogSprite = (f, dir) => once(`dog${f}${dir}`, () => new Pix(18, 15).mat(DOG, 1, 1).mat(DOG_LEGS[f], 1, 11).outline('o').canvas({ T: '#d8a468', t: '#a87840', K: '#1a1020', W: '#ffffff', R: '#e8432f', o: '#1a1020' }, dir < 0));
// Момче на тротинетка с раница за доставки
export const scooterSprite = (f, dir) => once(`scoot${f}${dir}`, () => {
  const p = new Pix(38, 40);
  p.rect(4, 32, 24, 2, 'G').rect(26, 13, 2, 20, 'G').rect(23, 13, 7, 2, 'D');
  for (const x of [3, 25]) p.rect(x, 34, 5, 5, 'K').rect(x + 1 + f, 35 + f, 2, 2, 'g');
  p.limb(14, 24, 12, 31, 5, 4, 'P', 'P', 'p').limb(16, 24, 18, 31, 5, 4, 'P', 'P', 'p').rect(10, 30, 6, 2, 'W').rect(16, 30, 6, 2, 'W');
  p.limb(14, 15, 14, 23, 9, 8, 'y', 'Y', 'O').rect(2, 11, 10, 12, 'O').rect(3, 12, 8, 3, 'Y').rect(5, 17, 4, 3, 'W');
  p.limb(16, 16, 24, 15, 4, 3, 'y', 'Y', 'O').rect(23, 13, 3, 3, 's');
  p.rect(12, 5, 9, 8, 's').rect(11, 2, 10, 5, 'Y').rect(13, 1, 7, 2, 'y').rect(18, 7, 2, 2, 'K').rect(17, 10, 3, 1, 'K');
  return p.outline('K').canvas({ G: '#8a93a8', g: '#dce2ec', D: '#3a3f52', K: '#14121e', P: '#34507c', p: '#243858', W: '#ffffff', Y: '#30b8a8', y: '#6ce4d4', O: '#1c8478', s: '#e8b48c' }, dir < 0);
});
// Кашон с климатик, който се оказва с крачета. 0 спи, 1/2 тича
export const mimicSprite = (f, dir) => once(`mimic${f}${dir}`, () => {
  const p = new Pix(24, 24), up = f ? 0 : 3;
  if (f) for (const [x, d] of f === 1 ? [[6, 0], [14, 1]] : [[6, 1], [14, 0]]) p.rect(x, 17, 3, 5 - d, 'L').rect(x, 21 - d, 5, 2, 'K');
  p.rect(2, 3 + up, 20, 15, 'C').rect(2, 3 + up, 20, 3, 'c').rect(10, 3 + up, 4, 15, 'T').rect(2, 17 + up, 20, 1, 'D');
  if (f) p.rect(5, 8, 5, 4, 'W').rect(14, 8, 5, 4, 'W').rect(8, 9, 2, 3, 'K').rect(17, 9, 2, 3, 'K').rect(7, 13, 11, 4, 'K').rect(8, 13, 2, 2, 'W').rect(12, 13, 2, 2, 'W').rect(16, 13, 1, 2, 'W');
  else p.rect(4, 13, 5, 1, 'K').rect(5, 12, 1, 3, 'K').rect(7, 12, 1, 3, 'K').rect(15, 12, 5, 4, 'B').rect(15, 14, 5, 1, 'W');
  return p.outline('o').canvas({ C: '#c0905c', c: '#dcb07c', D: '#8a6038', T: '#e8d4a8', W: '#ffffff', K: '#1a1020', L: '#d8a088', B: '#4bb4e8', o: '#1a1020' }, dir < 0);
});

Object.assign(ART, {
  dropBox: () => once('dropBox', () => { const p = new Pix(16, 14).rect(1, 1, 14, 12, 'C').rect(1, 1, 14, 3, 'c').rect(6, 1, 4, 12, 'T').rect(10, 8, 4, 3, 'B'); return p.outline('o').canvas({ C: '#c0905c', c: '#dcb07c', T: '#e8d4a8', B: '#4bb4e8', o: '#1a1020' }); }),
  smallAc: (back) => once('smallAc' + back, () => { const p = new Pix(20, 12).rect(1, 1, 18, 9, back ? '#ffb070' : '#eef2f8').rect(1, 1, 18, 2, '#ffffff').rect(3, 7, 14, 2, back ? '#c8402c' : '#4a4f60').rect(15, 4, 2, 1, back ? '#ffe36b' : '#4be0a0'); return p.outline('#1a1020').canvas({}); }),
  bill: (f) => mats('bill' + f, f ? ['GGGGGGGG', 'GgWWWWgG', 'GWGggGWG', 'GgWWWWgG', 'GGGGGGGG'] : ['.GGGGGG.', '.GgWWgG.', '.GWggWG.', '.GgWWgG.', '.GGGGGG.'], { G: '#3f9a5a', g: '#8cd89c', W: '#e4ffe4' }),
  weight: (f) => mats('weight' + f, f ? ['..KK..', '.KkkK.', 'KkWWkK', 'KkWWkK', '.KkkK.', '..KK..'] : ['KK..KK', 'KkKKkK', 'KkWWkK', 'KkWWkK', 'KkKKkK', 'KK..KK'], { K: '#3a3f52', k: '#7c8698', W: '#c4ccda' }),
  ring: (f) => mats('sring' + f, f ? ['...PPP..', '..P..PP.', '.P....PP', '.P....PP', '.P....PP', '.P....PP', '..P..PP.', '...PPP..'] : ['...PP...', '..P.PP..', '..P..P..', '..P..PP.', '..P..PP.', '..P..P..', '..P.PP..', '...PP...'], { P: '#ff8af0' }),
  disco: (f) => once('discoBall' + f, () => { const p = new Pix(26, 26); for (let y = -11; y <= 11; y++) for (let x = -11; x <= 11; x++) if (x * x + y * y <= 124) { const q = hash2(((x + 12 + f * 2) >> 2) + f, (y + 12) >> 2); p.set(13 + x, 13 + y, (x + 12 + f) % 4 === 0 || (y + 12) % 4 === 0 ? '#5a5a7c' : q > 0.75 ? '#ffffff' : q > 0.5 ? '#ff9ae0' : q > 0.25 ? '#8ff0ff' : '#b0b4d0'); } return p.outline('#1a1020').canvas({}); }),
  wreck: () => once('wreckBall', () => { const p = new Pix(28, 28); for (let y = -12; y <= 12; y++) for (let x = -12; x <= 12; x++) if (x * x + y * y <= 148) p.set(14 + x, 14 + y, x + y < -9 ? '#a0a8bc' : x + y < 4 ? '#5c6478' : '#3a3f52'); p.rect(12, 0, 4, 3, '#8a93a8'); return p.outline('#14121e').canvas({}); }),
});
