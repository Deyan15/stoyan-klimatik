// Колите: отзад за гонките и отстрани за сцените, плюс всичко по пътя.
import { Pix, makeCanvas, hash2 } from '../core/gfx.js';
import { ART, once, grannySprite, mats } from './objects.js';
import { drawText } from '../core/font.js';
import './foes.js';
import './foes2.js';

const wheels = (p, w, h) => p.rect(4, h - 7, 8, 7, '#14121a').rect(w - 12, h - 7, 8, 7, '#14121a').rect(5, h - 6, 2, 4, '#34323e').rect(w - 7, h - 6, 2, 4, '#34323e');
function carPlate(c, text, x, y) {
  const g = c.getContext('2d');
  g.fillStyle = '#f4f4f0';
  g.fillRect(x - 11, y, 22, 7);
  g.fillStyle = '#2f5ad8';
  g.fillRect(x - 11, y, 3, 7);
  for (let i = 0; i < text; i++) { g.fillStyle = '#1a1020'; g.fillRect(x - 6 + i * 3, y + 2, 2, 3); }
  return c;
}
// Черният Голф 6 отзад. steer: -1, 0, 1; с Анна отдясно се вижда светлата ѝ коса
export const golfRear = (steer, brake, anna) => once(`golfR${steer}${brake}${anna}`, () => {
  const W = 56, H = 42, p = new Pix(W, H), s = steer * 2;
  wheels(p, W, H - 1);
  // Купе: покрив, стъкло, рамене
  for (let y = 3; y < 19; y++) { const k = (y - 3) / 16, x0 = 13 - k * 7 + s * (1 - k), x1 = W - 13 + k * 7 + s * (1 - k); p.rect(x0, y, x1 - x0, 1, y < 5 ? '#5a5a6c' : '#23222c'); }
  for (let y = 6; y < 16; y++) { const k = (y - 6) / 10, x0 = 15 - k * 4 + s * (1 - k * 0.6), x1 = W - 15 + k * 4 + s * (1 - k * 0.6); p.rect(x0, y, x1 - x0, 1, y < 9 ? '#6c8ca8' : '#3c5068'); }
  // Глави вътре
  p.rect(18 + s, 9, 7, 7, '#5a3a2c').rect(19 + s, 8, 5, 2, '#3a261e').rect(20 + s, 14, 3, 2, '#c08868');
  if (anna) for (let i = 0; i < 30; i++) p.rect(31 + s + hash2(i, 3) * 9, 7 + hash2(i, 4) * 8, 2, 2, i % 3 ? '#f4e0c8' : '#fff6e8');
  p.rect(5, 18, W - 10, 15, '#1c1b24').rect(4, 20, W - 8, 12, '#23222c').rect(6, 18, W - 12, 1, '#6c6c80').rect(5, 22, W - 10, 1, '#3c3b4a');
  // Кръглите светлини в стоповете
  for (const x of [5, W - 15]) p.rect(x, 20, 10, 6, '#7c1418').rect(x + 1, 21, 8, 4, brake ? '#ff5a4a' : '#c8242c').rect(x + 2, 22, 3, 2, brake ? '#ffffff' : '#ff7a6a').rect(x + 6, 22, 2, 2, brake ? '#ffd8c8' : '#ff9a8a');
  // Емблема-кръгче, броня, ауспух
  p.rect(26, 20, 4, 4, '#c4ccda').rect(27, 21, 2, 2, '#4a4f60');
  p.rect(3, 31, W - 6, 5, '#1a1922').rect(4, 31, W - 8, 1, '#4a4958').rect(9, 36, 4, 2, '#9aa2b4').rect(14, 36, 4, 2, '#9aa2b4');
  p.rect(1 + s, 15, 4, 4, '#23222c').rect(W - 5 + s, 15, 4, 4, '#23222c');
  return carPlate(p.outline('#0a0910').canvas({}), 5, 28, 27);
});
// Отстрани, за историите; с Анна на предната седалка при with = true
export const golfSide = (withAnna = false, dir = 1) => once(`golfS${withAnna}${dir}`, () => {
  const p = new Pix(74, 32);
  for (let x = 14; x < 58; x++) { const top = x < 22 ? 13 - (x - 14) * 1.25 : x < 42 ? 3 : 3 + (x - 42) * 0.66; for (let y = Math.round(top); y < 15; y++) p.set(x, y, y < top + 2 ? '#4a4958' : '#23222c'); }
  for (let x = 20; x < 54; x++) { const top = x < 24 ? 12 - (x - 20) * 1.6 : x < 42 ? 6 : 6 + (x - 42) * 0.68; if (x === 36 || x === 37) continue; for (let y = Math.round(top); y < 14; y++) p.set(x, y, x + y < 38 || (x > 40 && x + y < 54) ? '#a8c8dc' : '#5c7c94'); }
  p.rect(41, 7, 5, 7, '#c08868').rect(40, 6, 6, 3, '#3a261e').rect(44, 9, 3, 1, '#07070b');
  if (withAnna) { for (let i = 0; i < 26; i++) p.rect(27 + hash2(i, 3) * 7, 6 + hash2(i, 4) * 8, 2, 2, i % 3 ? '#f4e0c8' : '#fff6e8'); p.rect(32, 8, 3, 4, '#eebc9c'); }
  p.rect(3, 14, 67, 10, '#23222c').rect(3, 14, 66, 1, '#6c6c80').rect(2, 16, 70, 7, '#1c1b24').rect(4, 17, 64, 1, '#3c3b4a').rect(36, 15, 1, 9, '#0e0d14').rect(20, 15, 1, 9, '#0e0d14').rect(39, 17, 4, 1, '#6c6c80');
  p.rect(2, 15, 4, 4, '#c8242c').rect(66, 15, 5, 4, '#fff6c8').rect(68, 20, 4, 3, '#0e0d14').rect(1, 21, 72, 3, '#16151d');
  for (const cx of [15, 57]) for (let y = -7; y <= 7; y++) for (let x = -7; x <= 7; x++) { const r = Math.hypot(x, y); if (r <= 7.3) p.set(cx + x, 24 + y, r > 4.8 ? '#14121a' : r > 1.5 && Math.cos(Math.atan2(y, x) * 5) > 0.1 ? '#c4ccda' : '#5a6278'); }
  return p.outline('#0a0910').canvas({}, dir < 0);
});
// Джипът на Симон: отзад с наръч климатици, отстрани за сцените и битката
export const jeepRear = (f) => once('jeepR' + f, () => {
  const W = 62, H = 54, p = new Pix(W, H);
  wheels(p, W, H - 1);
  for (let k = 0; k < 2; k++) p.rect(11 + k * 21, 1, 19, 8, '#eef2f8').rect(11 + k * 21, 1, 19, 2, '#ffffff').rect(13 + k * 21, 6, 15, 2, '#4a4f60');
  p.rect(9, 9, W - 18, 2, '#c8a020').rect(8, 11, W - 16, 20, '#c8ccd8').rect(8, 11, W - 16, 2, '#ffffff').rect(12, 14, W - 24, 12, '#2c3444').rect(13, 15, 16, 4, '#5c7488');
  p.rect(22, 17, 9, 9, '#e0aa88').rect(22, 16, 9, 4, '#2c211c');
  p.rect(5, 30, W - 10, 17, '#b0b6c4').rect(5, 30, W - 10, 1, '#ffffff').rect(4, 44, W - 8, 4, '#5a6278').rect(6, 32, 6, 8, '#c8242c').rect(W - 12, 32, 6, 8, '#c8242c').rect(7, 33, 3, 3, '#ff8a7a');
  for (let y = -7; y <= 7; y++) for (let x = -7; x <= 7; x++) if (x * x + y * y < 52) p.set(31 + x, 37 + y, x * x + y * y > 30 ? '#14121a' : '#6c7488');
  // Ръката му през прозореца
  if (f) p.limb(8, 24, 2, 14, 5, 4, '#e0aa88', '#e0aa88', '#b87e60').rect(0, 10, 5, 5, '#e0aa88');
  return carPlate(p.outline('#14121a').canvas({}), 5, 48, 40);
});
export const jeepSide = (dir = 1, mad = false) => once(`jeepS${dir}${mad}`, () => {
  const p = new Pix(84, 44), B = mad ? '#d87060' : '#c8ccd8';
  for (let k = 0; k < 2; k++) p.rect(14 + k * 20, 2, 18, 7, '#eef2f8').rect(16 + k * 20, 6, 14, 2, '#4a4f60');
  p.rect(12, 9, 44, 2, '#c8a020').rect(10, 11, 48, 15, B).rect(10, 11, 48, 2, '#ffffff').rect(14, 14, 16, 10, '#5c7488').rect(34, 14, 20, 10, '#5c7488').rect(15, 14, 6, 9, '#a8c8dc');
  p.rect(41, 15, 7, 9, '#e0aa88').rect(40, 14, 8, 4, '#2c211c').rect(46, 18, 2, 1, '#1a1020');
  p.rect(6, 25, 72, 11, B).rect(6, 25, 72, 1, '#ffffff').rect(58, 22, 18, 4, B).rect(32, 13, 1, 22, '#7c8496').rect(56, 13, 1, 22, '#7c8496').rect(4, 34, 77, 4, '#5a6278').rect(75, 26, 4, 6, '#fff6c8').rect(5, 26, 3, 6, '#c8242c').rect(1, 21, 5, 13, '#2a2836');
  for (const cx of [20, 64]) for (let y = -8; y <= 8; y++) for (let x = -8; x <= 8; x++) { const r = Math.hypot(x, y); if (r <= 8.3) p.set(cx + x, 35 + y, r > 5 ? '#14121a' : r > 2 ? '#a0a8bc' : '#3a3f52'); }
  return p.outline('#14121a').canvas({}, dir < 0);
});
// Камионът с климатиците от магистралата: колкото по-ударен, толкова по-отворен
export const truckRear = (hurt, f) => once(`truckR${hurt}${f}`, () => {
  const W = 78, H = 80, p = new Pix(W, H);
  p.rect(6, H - 10, 14, 10, '#14121a').rect(W - 20, H - 10, 14, 10, '#14121a');
  p.rect(3, 2, W - 6, 66, '#e8ecf4').rect(3, 2, W - 6, 3, '#ffffff').rect(3, 60, W - 6, 8, '#8a93a8').rect(7, 8, W - 14, 50, '#1c2434');
  for (let r = 0; r < 5; r++) for (let c = 0; c < 3; c++) { if (r * 3 + c < hurt * 2) continue; p.rect(9 + c * 20, 9 + r * 10, 19, 8, '#dce2ec').rect(9 + c * 20, 9 + r * 10, 19, 2, '#ffffff').rect(11 + c * 20, 14 + r * 10, 15, 2, '#4a4f60'); }
  // Симон стои отзад и мята
  if (hurt >= 1) p.rect(33, 40, 12, 18, '#1c1c26').rect(34, 30, 10, 10, '#e0aa88').rect(33, 28, 12, 5, '#2c211c').rect(36, 35, 2, 2, '#1a1020').rect(41, 35, 2, 2, '#1a1020').rect(f ? 27 : 28, f ? 28 : 41, 5, 14, '#e0aa88').rect(f ? 46 : 45, f ? 28 : 41, 5, 14, '#e0aa88');
  p.rect(1, 62, W - 2, 4, '#c8242c').rect(4, 62, 10, 4, '#ffb020').rect(W - 14, 62, 10, 4, '#ffb020').rect(8, 68, W - 16, 4, '#5a6278');
  return p.outline('#14121a').canvas({});
});
const CAR_COLS = [['#e8b040', '#ffd878', '#a87420'], ['#4a8ac8', '#84bcec', '#2c5c90'], ['#c84a3c', '#f0887c', '#8a2c24'], ['#6cac5c', '#a4d890', '#447838'], ['#d8dce8', '#ffffff', '#9098a8']];
export const trafficRear = (n, front = false) => once(`traf${n}${front}`, () => {
  const [b, hi, dk] = CAR_COLS[n % 5], W = 50, H = 38, p = new Pix(W, H);
  wheels(p, W, H - 1);
  for (let y = 2; y < 16; y++) { const k = (y - 2) / 14; p.rect(12 - k * 5, y, W - 24 + k * 10, 1, y < 4 ? hi : b); }
  p.rect(12, 5, W - 24, 9, '#4c6880').rect(12, 5, W - 24, 3, '#8cb0c8').rect(4, 15, W - 8, 14, b).rect(5, 15, W - 10, 1, hi).rect(3, 27, W - 6, 5, dk);
  for (const x of [5, W - 12]) p.rect(x, 18, 7, 6, front ? '#fff6c0' : '#c8242c').rect(x + 1, 19, 3, 3, front ? '#ffffff' : '#ff8a7a');
  if (front) p.rect(15, 19, W - 30, 5, '#2a2836'); else if (n % 5 === 1) for (let k = 0; k < 3; k++) p.rect(14 + k * 8, -1, 7, 4, ['#e8432f', '#6cb04a', '#ffd23c'][k]);
  return carPlate(p.outline('#14121a').canvas({}), 5, 25, front ? 27 : 20);
});
// Черната кола на охраната
export const thugRear = (f) => once('thug' + f, () => {
  const W = 56, H = 40, p = new Pix(W, H);
  wheels(p, W, H - 1);
  for (let y = 3; y < 17; y++) { const k = (y - 3) / 14; p.rect(13 - k * 6, y, W - 26 + k * 12, 1, y < 5 ? '#4a4c60' : '#16161e'); }
  p.rect(13, 6, W - 26, 9, '#2c3040').rect(18, 7, 7, 8, '#dca07c').rect(31, 7, 7, 8, '#dca07c').rect(17, 9, 9, 2, '#0a0a10').rect(30, 9, 9, 2, '#0a0a10');
  p.rect(3, 16, W - 6, 15, '#1c1c26').rect(4, 16, W - 8, 1, '#5c6078').rect(5, 20, 16, 3, f ? '#ff4a3c' : '#8a1c20').rect(W - 21, 20, 16, 3, f ? '#ff4a3c' : '#8a1c20').rect(3, 30, W - 6, 4, '#0e0e14');
  return carPlate(p.outline('#0a0910').canvas({}), 5, 28, 24);
});
export const tramRear = () => once('tram', () => {
  const W = 66, H = 88, p = new Pix(W, H).rect(28, 0, 10, 4, '#5a6278').rect(4, 4, W - 8, 74, '#e8a828').rect(4, 4, W - 8, 4, '#ffd878').rect(4, 46, W - 8, 32, '#c8402c').rect(4, 46, W - 8, 2, '#ffe8c8').rect(10, 14, W - 20, 26, '#4c6880').rect(10, 14, W - 20, 8, '#8cb0c8').rect(8, 60, 9, 7, '#ff8a7a').rect(W - 17, 60, 9, 7, '#ff8a7a').rect(6, 78, W - 12, 7, '#2a2836');
  const c = p.outline('#14121a').canvas({});
  drawText(c.getContext('2d'), '7', W / 2, 50, { align: 'center', scale: 1, color: '#fff' });
  return c;
});

// Табели край пътя с надписи
const SIGNS = ['ДУПКИ 5 КМ', 'КЪРПИ И ЧЕХЛИ', 'БАНИЦА НА 100 М', 'ГУМИ, ГУМИ, ГУМИ', 'НЯМА КЛИМАТИЦИ', 'ЛЮТЕНИЦА ОТ БАБА', 'РЕМОНТ ДО 2094'];
export const billboard = (n) => once('bill' + n, () => {
  const [c, g] = makeCanvas(116, 60), r = (x, y, w, h, k) => { g.fillStyle = k; g.fillRect(x, y, w, h); };
  r(24, 30, 5, 30, '#3a3444'); r(87, 30, 5, 30, '#3a3444');
  r(0, 0, 116, 34, '#1a1020'); r(2, 2, 112, 30, ['#c8402c', '#2f6fd8', '#3f9a4a', '#d8a020'][n % 4]); r(4, 4, 108, 2, '#ffffff60');
  drawText(g, SIGNS[n % SIGNS.length], 58, 13, { align: 'center', outline: '#1a1020' });
  return c;
});
export const roadBlock = (n) => once('rblock' + n, () => {
  const W = 72, H = 128 + (n % 3) * 34, [c, g] = makeCanvas(W, H), r = (x, y, w, h, k) => { g.fillStyle = k; g.fillRect(x, y, w, h); }, col = [['#d9b48f', '#b88c68'], ['#a9c0bd', '#7c9694'], ['#d9c27c', '#b09450']][n % 3];
  r(0, 0, W, H, '#3a2c34'); r(1, 2, W - 2, H - 2, col[0]); r(W - 12, 2, 11, H - 2, col[1]); r(0, 0, W, 4, '#6c5c64');
  for (let y = 10; y < H - 12; y += 17) for (let x = 5; x < W - 14; x += 14) { r(x, y, 10, 10, '#f0e8d8'); r(x + 1, y + 1, 8, 8, hash2(x + n, y) > 0.8 ? '#ffd878' : '#4c7490'); if (hash2(x, y + n) > 0.6) r(x, y + 7, 10, 4, '#b5542e'); }
  return c;
});
export const roadTree = (n) => once('rtree' + n, () => { const p = new Pix(44, 60).rect(19, 34, 6, 26, '#7a5230').rect(19, 34, 2, 26, '#a07848'); for (let i = 0; i < 150; i++) { const a = hash2(i, n) * 6.3, r = Math.sqrt(hash2(i, n + 9)) * 17; p.rect(20 + Math.cos(a) * r, 19 + Math.sin(a) * r, 4, 4, ['#4f8f34', '#6cb04a', '#3a7028'][i % 3]); } return p.outline('#1a2a18').canvas({}); });
export const roadLamp = (on) => once('rlamp' + on, () => { const p = new Pix(30, 110).rect(4, 4, 3, 106, '#5a6278').rect(4, 4, 20, 3, '#5a6278').rect(18, 6, 9, 3, on ? '#fff6c0' : '#c4ccda'); return p.outline('#14121a').canvas({}); });
export const roadPine = (n) => once('rpine' + n, () => { const p = new Pix(40, 78).rect(18, 66, 4, 12, '#3a2c24'); for (let i = 0; i < 66; i++) { const w = 1 + (i % 16) * 0.55 + i * 0.16; p.rect(20 - w, i + 1, w * 2, 1, '#1c3040').rect(20, i + 1, w, 1, '#14222e'); } return p.outline('#0a1018').canvas({}); });

// Нещата по самия път
export const roadThing = (kind, t = 0) => {
  const f = (t >> 3) % 2, P = (key, w, h, make, line = '#1a1020') => once('road' + key, () => { const p = new Pix(w, h); make(p); return p.outline(line).canvas({}); });
  if (kind === 'hole') return P('hole', 44, 12, (p) => { for (let y = 0; y < 10; y++) { const w = Math.sin(((y + 0.8) / 10.6) * Math.PI) * 20; p.rect(22 - w, y + 1, w * 2, 1, y < 3 ? '#54505c' : y < 5 ? '#2a2630' : '#14121a'); } p.rect(10, 5, 12, 2, '#3c5c78'); }, '#6a6674');
  if (kind === 'slick') return P('slick', 50, 12, (p) => { for (let y = 0; y < 10; y++) { const w = Math.sin(((y + 0.8) / 10.6) * Math.PI) * 23; p.rect(25 - w, y + 1, w * 2, 1, y < 3 ? '#ff8a5a' : '#d8321c'); } p.rect(14, 3, 8, 1, '#ffd0b0'); }, '#8a1c10');
  if (kind === 'cone') return P('cone', 16, 22, (p) => { for (let y = 1; y < 18; y++) p.rect(8 - 1 - y * 0.27, y, 2 + y * 0.54, 1, y % 7 > 3 ? '#ffffff' : '#ff7a2c'); p.rect(1, 18, 14, 3, '#d85a14'); });
  if (kind === 'works') return P('works', 64, 34, (p) => { p.rect(6, 6, 4, 27, '#8a93a8').rect(54, 6, 4, 27, '#8a93a8'); for (const y of [6, 18]) for (let i = 0; i < 62; i++) for (let k = 0; k < 8; k++) p.set(1 + i, y + k, (i + k) % 14 < 7 ? '#e8432f' : '#ffffff'); p.rect(28, 0, 7, 6, f ? '#ffe36b' : '#ff9d3c'); });
  if (kind === 'box') return ART.dropBox();
  if (kind === 'ac') return ART.smallAc(false);
  if (kind === 'tire') return P('tire' + f, 20, 20, (p) => { for (let y = -9; y <= 9; y++) for (let x = -9; x <= 9; x++) { const r = Math.hypot(x, y); if (r < 9.3 && r > 3.6) p.set(10 + x, 10 + y, Math.floor(Math.atan2(y, x) * 2 + f) % 2 ? '#2a2836' : '#4a4858'); } });
  if (kind === 'papers') return P('papers' + f, 22, 16, (p) => { for (let i = 0; i < 6; i++) p.rect(1 + ((i * 7 + f * 3) % 14), 1 + ((i * 5) % 9), 7, 5, i % 2 ? '#ffffff' : '#e4e0d4').rect(2 + ((i * 7 + f * 3) % 14), 3 + ((i * 5) % 9), 5, 1, '#8a93a8'); });
  if (kind === 'nitro') return P('nitro', 18, 26, (p) => { p.rect(6, 0, 6, 4, '#c4ccda').rect(3, 4, 12, 21, '#2f6fd8').rect(4, 5, 3, 18, '#8cc0ff').rect(3, 12, 12, 6, '#ffffff').rect(8, 13, 3, 4, '#ff7a2c'); });
  if (kind === 'wrench') return P('wrench', 20, 20, (p) => { p.limb(5, 15, 14, 6, 4, 4, '#dce2ec', '#a0a8bc', '#6c7488').rect(12, 1, 3, 5, '#a0a8bc').rect(16, 5, 4, 3, '#a0a8bc').rect(2, 14, 4, 4, '#a0a8bc'); });
  if (kind === 'coin') return ART.coin((t >> 3) % 4);
  if (kind === 'ramp') return P('ramp', 76, 26, (p) => { for (let y = 0; y < 24; y++) p.rect(8 - y * 0.3, y + 1, 60 + y * 0.6, 1, y % 8 < 4 ? '#ffd23c' : '#3a3444'); for (let k = 0; k < 3; k++) for (let i = 0; i < 6; i++) p.rect(38 - i * 3, 4 + k * 7 + i * 0.6, i * 6 + 2, 1, '#ff7a2c'); });
  if (kind === 'radar') return P('radar' + f, 34, 70, (p) => { p.rect(15, 22, 4, 48, '#8a93a8').rect(5, 2, 24, 20, '#e8ecf4').rect(8, 5, 18, 10, '#2a2836').rect(12, 6, 9, 8, f ? '#8ff0ff' : '#3c5c78').rect(8, 17, 18, 3, '#2f5aa0'); });
  if (kind === 'zebra') return ART.sign();
  if (kind === 'slipper') return ART.foeSlipper((t >> 2) % 4);
  if (kind.startsWith('part')) return ART.part(+kind[4]);
  if (kind === 'granny') return grannySprite((t >> 3) % 2, t % 200 < 100 ? 1 : -1);
  return mats('q', ['RR', 'RR'], { R: '#ff00ff' });
};
