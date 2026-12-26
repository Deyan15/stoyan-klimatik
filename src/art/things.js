// Рисуване на подвижните части.
import { mats, once } from './objects.js';
import { makeCanvas } from '../core/gfx.js';

const INKY = '#1a1020';
const box = (g, x, y, w, h, c) => { g.fillStyle = c; g.fillRect(Math.round(x), Math.round(y), w, h); };

const TRACTOR = [
  '......................KK......', '......................KK......', '....DDDDDDDDDDD.......KK......', '....DGGGGGGGGGD.......KK......', '....DGGGGGGGGGD.......KK......', '....DGGGGGGGGGDRRRRRRRRRRRRR..', '....DGGGGGGGGGDRrrrrrrrrrrrRW.', '..KKKKKKRRRRRRRRRRRRRRRRRRRRW.',
  '.KKKKKKKKRRRRRRRRRDDDDDDDDRRR.', 'KKKYYYYKKKRRRRRRRRRRRRRRRRRR..', 'KKYYYYYYKKRRRRRRRRRRRKKKKKR...', 'KKYYKKYYKKRRRRRRRRRRKKYYYKK...', 'KKYYKKYYKK.........KKYYKYYKK..', 'KKYYYYYYKK.........KKYKKKYKK..', 'KKKYYYYKKK.........KKYYKYYKK..', '.KKKKKKKK...........KKYYYKK...', '..KKKKKK.............KKKKK....',
];
export function drawMover(g, m) {
  const { x, y, w } = m;
  if (m.style === 'tractor') {
    // Ремарке, на което се стои, теглено от трактор
    const s = mats('tractor', TRACTOR, { D: '#8f1f1c', G: '#a8dcf0', R: '#e8432f', r: '#ff8a6a', K: '#26222e', Y: '#ffd23c', W: '#fff2b0' });
    const right = m.dir > 0;
    box(g, right ? x + w : x - 6, y + 12, 7, 2, '#26222e');
    if (right) g.drawImage(s, Math.round(x + w + 2), Math.round(y - 2));
    else g.drawImage(once('tractorL', () => { const [c, q] = makeCanvas(s.width, s.height); for (let i = 0; i < s.width; i++) q.drawImage(s, i, 0, 1, s.height, s.width - 1 - i, 0, 1, s.height); return c; }), Math.round(x - s.width - 2), Math.round(y - 2));
    box(g, x - 1, y - 1, w + 2, 12, INKY);
    box(g, x, y, w, 3, '#ffd84a');
    for (let i = 0; i < w; i += 6) box(g, x + i, y, 3, 3, '#d8a520');
    box(g, x, y + 3, w, 7, '#a86f38');
    box(g, x, y + 6, w, 1, '#7a4c26');
    for (const q of [6, w - 14]) {
      box(g, x + q, y + 9, 9, 8, INKY);
      box(g, x + q + 2, y + 11, 5, 4, '#ffd23c');
    }
    return;
  }
  const c = { lift: ['#8a93a8', '#c4ccda', '#4a4f60'], crate: ['#c98f4e', '#ebbd7c', '#7a4c26'], ring: ['#ff6a78', '#ffffff', '#c0283c'], ice: ['#8fdcff', '#ffffff', '#4aa4d8'], ac: ['#dce2ec', '#ffffff', '#8a93a8'], bag: ['#c8402c', '#ff8a6a', '#7a2018'], gondola: ['#e8432f', '#ffffff', '#8f1f1c'], log: ['#8a5c34', '#c08c58', '#54341c'], cart: ['#6c7488', '#a8b0c0', '#3a3f52'], chiva: ['#ffd23c', '#fff0a0', '#d8302c'] }[m.style];
  box(g, x - 1, y - 1, w + 2, 12, INKY);
  box(g, x, y, w, 10, c[0]);
  box(g, x, y, w, 2, c[1]);
  box(g, x, y + 8, w, 2, c[2]);
  if (m.style === 'bag') { box(g, x + w / 2 - 7, y - 4, 14, 3, INKY); for (const q of [6, w - 10]) box(g, x + q, y + 1, 4, 8, '#ffd23c'); }
  else if (m.style === 'gondola') { box(g, x + w / 2 - 1, y - 70, 2, 70, INKY); box(g, x - 6, y - 70, w + 12, 1, INKY); for (let i = 5; i < w - 6; i += 12) box(g, x + i, y + 3, 8, 4, '#a8dcf0'); }
  else if (m.style === 'log') { for (let i = 2; i < w - 6; i += 9) box(g, x + i, y + 4 + (i % 2) * 2, 6, 1, c[2]); box(g, x + w - 5, y + 2, 3, 6, '#e0b880'); }
  else if (m.style === 'cart') { for (let i = 3; i < w - 4; i += 7) { box(g, x + i, y - 3, 5, 3, '#1c8c5c'); box(g, x + i + 1, y - 3, 2, 1, '#8cffc8'); } for (const q of [5, w - 12]) { box(g, x + q, y + 9, 7, 6, INKY); box(g, x + q + 2, y + 11, 3, 2, '#a8b0c0'); } }
  else if (m.style === 'chiva') { for (let i = 0; i < w; i += 8) box(g, x + i, y + 4, 4, 3, i % 16 ? '#2f8a5c' : '#2f5ad8'); box(g, x + 1, y + 10, w - 2, 17, INKY); box(g, x + 2, y + 10, w - 4, 15, '#2f5ad8'); for (let i = 5; i < w - 8; i += 11) box(g, x + i, y + 12, 8, 6, '#ffe8b0'); box(g, x + 2, y + 20, w - 4, 2, '#ffd23c'); for (const q of [6, w - 14]) { box(g, x + q, y + 23, 9, 8, INKY); box(g, x + q + 2, y + 25, 5, 4, '#a8b0c0'); } }
  else if (m.style === 'ring') for (let i = 4; i < w - 4; i += 12) box(g, x + i, y, 6, 10, '#ffffff');
  else if (m.style === 'ac') { for (let i = 4; i < w - 4; i += 4) box(g, x + i, y + 5, 2, 3, '#4a4f60'); }
  else for (let i = 5; i < w - 4; i += 9) box(g, x + i, y + 4, 4, 2, c[2]);
  if (m.style === 'lift' || m.style === 'crate') {
    box(g, x + 3, y - 1, 1, 1, c[2]);
    box(g, x + w / 2 - 1, y + 10, 3, 4, INKY);
  }
}

export function drawStall(g, s, w) {
  const j = s.load > 8 && !s.down ? (s.t % 4 < 2 ? 1 : -1) : 0, x = s.x + j, y = s.y;
  if (!s.down) {
    let gy = s.y + 16;
    while (gy < w.ph && !w.solidAt(s.x + 4, gy)) gy += 16;
    gy -= gy % 16;
    const h = Math.min(gy - y, 64);
    for (const q of [2, s.w - 5]) {
      box(g, x + q - 1, y + 8, 5, h - 8, INKY);
      box(g, x + q, y + 8, 3, h - 8, '#a86f38');
    }
    if (h > 26) {
      box(g, x - 1, y + h - 15, s.w + 2, 9, INKY);
      box(g, x, y + h - 14, s.w, 7, '#c98f4e');
      for (let i = 0; i * 7 + 8 < s.w; i++) {
        box(g, x + 3 + i * 7, y + h - 19, 6, 5, INKY);
        box(g, x + 4 + i * 7, y + h - 18, 4, 4, ['#e8432f', '#8dd66a', '#ffd23c', '#8a5cc0'][(i + (s.x >> 4)) % 4]);
      }
    }
  }
  box(g, x - 3, y - 1, s.w + 6, 13, INKY);
  for (let i = -2; i < s.w + 2; i += 8) {
    const c = ((i + 2) / 8) % 2, ww = Math.min(8, s.w + 2 - i);
    box(g, x + i, y, ww, 9, c ? '#ffffff' : '#e8432f');
    box(g, x + i, y, ww, 2, c ? '#ffffff' : '#ff8a6a');
    box(g, x + i + 1, y + 9, Math.max(1, ww - 2), 2, c ? '#d8d2dc' : '#b82c1c');
  }
}

export function drawPress(g, p) {
  const j = p.shake ? (p.t % 4 < 2 ? 1 : -1) : 0, x = p.x + j;
  box(g, x + 9, p.top - 2, 12, p.y - p.top + 4, INKY);
  box(g, x + 10, p.top - 2, 10, p.y - p.top + 4, '#8a93a8');
  box(g, x + 11, p.top - 2, 2, p.y - p.top + 4, '#dce2ec');
  box(g, x - 1, p.y - 1, 32, 22, INKY);
  box(g, x, p.y, 30, 20, p.shake ? '#ff9a4a' : '#ffb82c');
  box(g, x, p.y, 30, 3, '#ffe08a');
  for (let i = -8; i < 30; i += 10) for (let k = 0; k < 9; k++) { const xx = i + k; if (xx >= 0 && xx < 26) box(g, x + xx, p.y + 13 - k, 5 > 30 - xx ? 30 - xx : 5, 1, '#3a2c34'); }
  box(g, x, p.y + 15, 30, 5, '#646c80');
  for (let i = 0; i < 30; i += 6) box(g, x + i, p.y + 17, 3, 3, '#c4ccda');
}

export function drawValve(g, v) {
  const s = mats('valve', ['.....RRRRRR.....', '...RRrRRRRRRR...', '..RR...RR...RR..', '..R....RR....R..', '.RR....RR....RR.', '.RRRRRRYYRRRRRR.', '.RRRRRRYYRRRRRR.', '.RR....RR....RR.', '..R....RR....R..', '..RR...RR...RR..', '...RRRRRRRRRR...', '.....RRRRRR.....'], { R: '#e8432f', r: '#ff9a80', Y: '#ffe36b' });
  box(g, v.x + 5, v.y + 8, 6, 9, INKY);
  box(g, v.x + 6, v.y + 8, 4, 9, '#8a93a8');
  const k = v.on && v.spin < 60 ? Math.abs(Math.cos(v.spin * 0.3)) : 1, w = Math.max(3, Math.round(18 * k));
  g.drawImage(s, Math.round(v.x + 8 - w / 2), v.y - 2, w, 14);
  if (!v.on && v.t % 40 < 20) box(g, v.x + 7, v.y - 7, 3, 3, '#ffe36b');
}

export function drawBalloon(g, b) {
  const { x, y } = b;
  if (!b.state) {
    box(g, x + 3, y, 26, 6, INKY);
    box(g, x + 4, y + 2, 24, 3, '#c0407a');
    box(g, x + 7, y + 1, 8, 1, '#ff8ab4');
    if (b.t % 50 < 25) box(g, x + 15, y - 7, 3, 3, '#ff9d3c');
    return;
  }
  const r = Math.min(17, 8 + b.up * 0.4);
  for (const pass of [0, 1])
    for (let j = 0; j <= r * 1.5; j++) {
      const k = 1 - Math.pow((j - r * 0.55) / (r * 0.98), 2);
      if (k <= 0 && j > 3) continue;
      const w = j < 4 ? 14 : Math.max(5, Math.round(r * Math.sqrt(Math.max(0, k))));
      if (!pass) box(g, x + 16 - w - 1, y + j - 1, w * 2 + 2, 3, INKY);
      else {
        box(g, x + 16 - w, y + j, w * 2, 1, j < r ? '#ff6aa0' : '#c0407a');
        if (j > 3 && j < r * 0.7) box(g, x + 16 - w + 3, y + j, 4, 1, '#ffd0e4');
      }
    }
  box(g, x + 1, y, 30, 1, '#ffd0e4');
}

export function drawLaser(g, l) {
  const x = Math.round(l.x), y = Math.round(l.y);
  box(g, x - 5, y - 6, 16, 9, INKY);
  box(g, x - 4, y - 6, 14, 8, '#5a6278');
  box(g, x, y - 1, 6, 3, l.on ? '#ffffff' : l.warn && l.t % 8 < 4 ? '#ff6a5a' : '#8f2020');
  if (l.warn) for (let i = 4; i < l.h; i += 8) box(g, x + 3, y + i + (l.t % 8), 1, 3, '#ff5a4a');
  if (l.on) {
    const j = l.t % 4 < 2 ? 1 : 0;
    g.globalAlpha = 0.45;
    box(g, x - 2 - j, y + 2, 10 + j * 2, l.h - 2, '#ff3a2c');
    g.globalAlpha = 1;
    box(g, x + 1, y + 2, 4, l.h - 2, '#ff8a7a');
    box(g, x + 2, y + 2, 2, l.h - 2, '#ffffff');
    box(g, x - 3, y + l.h - 2, 12, 2, '#ffb0a0');
  }
}

export function drawChute(g, c) {
  const total = c.len[c.len.length - 1];
  for (const [off, h, col] of [[-3, 14, INKY], [-2, 12, '#ffd23c'], [1, 6, '#3fa4ec'], [1, 2, '#c8f2ff']])
    for (let s = 0; s <= total; s += 3) {
      const [x, y] = c.at(s);
      box(g, x - 3, y + off, 6, h, col);
    }
  for (let s = (c.t * 3) % 24; s < total; s += 24) {
    const [x, y] = c.at(s);
    box(g, x - 2, y + 3, 5, 2, '#ffffff');
  }
  // Подпори и вход
  for (let s = 40; s < total - 20; s += 90) {
    const [x, y] = c.at(s);
    box(g, x - 1, y + 11, 3, 40, '#c8901c');
  }
  const [x0, y0] = c.pts[0];
  box(g, x0 - 11, y0 - 34, 3, 40, '#e8432f');
  box(g, x0 + 8, y0 - 34, 3, 40, '#e8432f');
  box(g, x0 - 12, y0 - 40, 24, 8, INKY);
  box(g, x0 - 11, y0 - 39, 22, 6, '#ffe36b');
  for (let i = 0; i < 3; i++) box(g, x0 - 7 + i * 6, y0 - 37, 2, 3, '#e8432f');
}
