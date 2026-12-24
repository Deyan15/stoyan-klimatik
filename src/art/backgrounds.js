// Паралакс фонове. Всяка тема описва слоеве, които се повтарят хоризонтално.
import { VW, VH, makeCanvas, hash2, cached, ditherGradient } from '../core/gfx.js';

const LAYER_W = 512;
const painter = (h) => {
  const [c, g] = makeCanvas(LAYER_W, h);
  return [c, (x, y, w, hh, col) => { g.fillStyle = col; g.fillRect(x, y, w, hh); }];
};

function hotSky() {
  const [c, g] = makeCanvas(VW, VH);
  ditherGradient(g, VW, VH, ['#2f8fd6', '#63b8e6', '#a8dcec', '#fdeebc', '#ffcf86']);
  return c;
}
function sunSprite() {
  const [c, g] = makeCanvas(56, 56);
  for (let y = 0; y < 56; y++)
    for (let x = 0; x < 56; x++) {
      const dx = x - 27.5, dy = y - 27.5, r = Math.hypot(dx, dy), a = Math.atan2(dy, dx);
      let col = null;
      if (r < 15) col = dx + dy < -8 ? '#ffffff' : '#fff7c8';
      else if (r < 17.5) col = '#ffe36b';
      else if (r < 27 && Math.cos(a * 12) > 0.45 + (r - 17) * 0.05) col = '#ffe36b';
      if (col) { g.fillStyle = col; g.fillRect(x, y, 1, 1); }
    }
  // Слънцето също е сърдито
  g.fillStyle = '#e08a20';
  for (const [x, y, w, h] of [[20, 22, 3, 1], [22, 23, 3, 1], [33, 22, 3, 1], [31, 23, 3, 1], [22, 26, 2, 3], [32, 26, 2, 3], [23, 34, 10, 1], [22, 35, 1, 1], [33, 35, 1, 1]]) g.fillRect(x, y, w, h);
  return c;
}
function mountains() {
  const [c, px] = painter(90);
  for (let x = 0; x < LAYER_W; x++) {
    const t = (x / LAYER_W) * Math.PI * 2;
    const h = 34 + Math.sin(t) * 14 + Math.sin(t * 2 + 1) * 9 + Math.sin(t * 5) * 4 + Math.sin(t * 13) * 1.6;
    px(x, 90 - h, 1, h, '#8fb6cf');
    px(x, 90 - h, 1, 2, '#b4d2de');
    const h2 = 20 + Math.sin(t * 2) * 8 + Math.sin(t * 3 + 2) * 6 + Math.sin(t * 17) * 1.4;
    px(x, 90 - h2, 1, h2, '#a5c4b8');
  }
  return c;
}
function farBlocks() {
  const [c, px] = painter(120);
  let x = 0, n = 0;
  while (x < LAYER_W) {
    const w = Math.min(LAYER_W - x, 28 + Math.floor(hash2(n, 3) * 40)), h = 38 + Math.floor(hash2(n, 7) * 52), y = 120 - h;
    const [a, b, d] = [['#c3b8c4', '#aca0b2', '#d6ccd2'], ['#cdbdae', '#b5a49a', '#e0d3c2'], ['#b4bfc8', '#9ca8b6', '#ccd6da']][n % 3];
    px(x, y, w - 3, h, a);
    px(x, y, w - 3, 2, d);
    px(x + w - 6, y, 3, h, b);
    for (let j = y + 6; j < 118; j += 8) for (let i = x + 3; i < x + w - 9; i += 6) px(i, j, 3, 4, hash2(i, j) > 0.8 ? '#f3e2b4' : b);
    if (n % 2) { px(x + 6, y - 9, 1, 9, b); px(x + 3, y - 8, 7, 1, b); px(x + 4, y - 5, 5, 1, b); }
    else px(x + 5, y - 5, 9, 5, b);
    x += w;
    n++;
  }
  return c;
}
function nearBlocks() {
  const [c, px] = painter(150);
  let x = 6, n = 0;
  while (x < LAYER_W - 60) {
    const w = 76 + Math.floor(hash2(n, 13) * 36), h = 72 + Math.floor(hash2(n, 17) * 56), y = 150 - h;
    const [a, b, d, e] = [['#c08f84', '#a2746e', '#d8aa9a', '#855a5c'], ['#8fa3a4', '#748a90', '#abbcb8', '#5b7078'], ['#c2a878', '#a48c62', '#d8c194', '#84704e']][n % 3];
    px(x, y, w, h, a);
    px(x, y, w, 3, d);
    px(x + w - 5, y, 5, h, b);
    for (let j = y + 18; j < 150; j += 18) px(x, j - 3, w, 1, b);
    for (let i = x + 18; i < x + w - 5; i += 22) px(i + 2, y + 3, 1, h, b);
    let k = 0;
    for (let j = y + 6; j < 146; j += 18)
      for (let i = x + 4; i < x + w - 16; i += 22, k++) {
        px(i, j, 12, 8, e);
        px(i + 1, j + 1, 4, 6, '#5f8ba8');
        px(i + 7, j + 1, 4, 6, '#5f8ba8');
        px(i + 1, j + 1, 4, 2, '#9cc4d4');
        const q = hash2(k, n + 40);
        if (q > 0.62) { px(i - 2, j + 5, 16, 6, d); px(i - 2, j + 10, 16, 1, e); for (let s = 0; s < 14; s += 2) px(i - 1 + s, j + 6, 1, 4, b); }
        else if (q > 0.45) { const L = ['#f4efe6', '#e88a8a', '#8ab4e0', '#f0d47a']; for (let s = 0; s < 4; s++) px(i + s * 3, j + 9, 2, 4 + (s % 2), L[(s + k) % 4]); px(i - 1, j + 8, 14, 1, e); }
        else if (q < 0.1) { px(i + 12, j + 3, 7, 5, '#dcd8d4'); px(i + 13, j + 4, 3, 3, '#7c8090'); px(i + 14, j + 5, 1, 1, '#dcd8d4'); }
      }
    px(x + 12, y - 8, 14, 8, b);
    px(x + 12, y - 8, 14, 1, d);
    px(x + w - 22, y - 14, 1, 14, e);
    px(x + w - 27, y - 13, 11, 1, e);
    px(x + w - 25, y - 9, 7, 1, e);
    x += w + 14 + Math.floor(hash2(n, 23) * 26);
    n++;
  }
  // Прашни дървета
  for (let i = 0; i < 16; i++) {
    const tx = Math.floor(hash2(i, 51) * (LAYER_W - 40)) + 18, r = 10 + Math.floor(hash2(i, 53) * 8);
    px(tx - 1, 132, 3, 18, '#7a5a48');
    for (let yy = -r; yy <= r; yy++) {
      const ww = Math.floor(Math.sqrt(r * r - yy * yy) * (1 + (hash2(i, yy + 70) - 0.5) * 0.3));
      px(tx - ww, 130 + yy, ww * 2, 1, yy < -r * 0.35 ? '#a3bb6a' : yy > r * 0.4 ? '#62834e' : '#7f9c58');
    }
  }
  return c;
}

const skyOf = (...stops) => () => {
  const [c, g] = makeCanvas(VW, VH);
  ditherGradient(g, VW, VH, stops);
  return c;
};
function starSky(...stops) {
  return () => {
    const [c, g] = makeCanvas(VW, VH);
    ditherGradient(g, VW, VH, stops);
    for (let i = 0; i < 90; i++) {
      g.fillStyle = i % 5 ? '#8c94c8' : '#ffffff';
      g.fillRect(Math.floor(hash2(i, 1) * VW), Math.floor(hash2(i, 2) * 120), 1, 1);
    }
    return c;
  };
}
function moonSprite() {
  const [c, g] = makeCanvas(44, 44);
  for (let y = 0; y < 44; y++) for (let x = 0; x < 44; x++) {
    const r = Math.hypot(x - 21.5, y - 21.5);
    if (r > 20) continue;
    g.fillStyle = r > 18.5 ? '#c8c4a8' : Math.hypot(x - 14, y - 15) < 4 || Math.hypot(x - 28, y - 27) < 5 || Math.hypot(x - 27, y - 12) < 2.5 ? '#dcd6b4' : '#f6f2d4';
    g.fillRect(x, y, 1, 1);
  }
  return c;
}
// Хълмове от събрани синуси: seed мести фазите
const hills = (h, base, amp, seed, col, hi, extra) => () => {
  const [c, px] = painter(h);
  for (let x = 0; x < LAYER_W; x++) {
    const t = (x / LAYER_W) * Math.PI * 2, y = Math.round(h - base - (Math.sin(t + seed) + Math.sin(t * 2 + seed * 2) * 0.6 + Math.sin(t * 5 + seed) * 0.25) * amp);
    px(x, y, 1, h - y, col);
    px(x, y, 1, 2, hi);
  }
  if (extra) extra(px, h);
  return c;
};
const pine = (px, x, y, h, c, d) => {
  for (let i = 0; i < h; i++) { const w = 1 + Math.floor((i % 9) * 0.6 + i * 0.18); px(x - w, y + i, w * 2, 1, c); px(x, y + i, w, 1, d); }
};
function villageNear(px, h) {
  for (let i = 0; i < 7; i++) {
    const x = 20 + i * 72, y = h - 46 - Math.floor(hash2(i, 9) * 12);
    if (i % 3 === 1) {
      // Копа сено
      for (let j = 0; j < 22; j++) { const w = 3 + Math.floor(j * 0.6); px(x + 18 - w, y + 18 + j, w * 2, 1, j % 5 === 4 ? '#c09a3c' : '#e0bc58'); }
      continue;
    }
    px(x, y + 14, 38, 30, '#e4d8c0');
    px(x + 32, y + 14, 6, 30, '#c4b498');
    for (let j = 0; j < 14; j++) px(x + 5 - Math.floor(j * 0.7), y + j, 28 + Math.floor(j * 1.4), 1, j % 4 === 3 ? '#a4482c' : '#cc6440');
    px(x + 6, y + 21, 8, 8, '#5f8ba8'); px(x + 20, y + 24, 8, 20, '#8a5a34'); px(x + 28, y - 6, 5, 10, '#b88a70');
  }
  for (let x = 0; x < LAYER_W; x += 9) { px(x, h - 14, 2, 14, '#a88458'); px(x, h - 10, 9, 2, '#c49c6c'); }
  for (let i = 0; i < 26; i++) { const x = Math.floor(hash2(i, 33) * LAYER_W), y = h - 26 - Math.floor(hash2(i, 34) * 8); px(x + 1, y, 1, 14, '#4f7a30'); px(x - 1, y - 3, 5, 5, '#ffd23c'); px(x, y - 2, 3, 3, '#7a4a20'); }
}
function marketNear() {
  const [c, px] = painter(110);
  for (let i = 0; i < 8; i++) {
    const x = i * 64, cols = [['#c8584a', '#f0dcc8'], ['#4a8ab0', '#e8ecec'], ['#6a9a54', '#f0ecd0'], ['#c89a3c', '#f6ecd4']][i % 4], y = 34 + (i % 2) * 6;
    px(x + 4, y, 3, 76, '#8a6a54'); px(x + 52, y, 3, 76, '#8a6a54');
    for (let s = 0; s < 7; s++) { px(x + s * 8, y - 8, 8, 12, cols[s % 2]); px(x + 1 + s * 8, y + 4, 6, 3, cols[s % 2]); }
    px(x + 2, y + 34, 54, 5, '#a88058'); px(x + 2, y + 39, 54, 26, '#8a6646');
    for (let k = 0; k < 9; k++) px(x + 5 + k * 5.5, y + 29 - (k % 2), 5, 5, ['#d85a48', '#8ab85a', '#e0b848', '#9a6ab0'][(k + i) % 4]);
    px(x + 24, y + 12, 8, 9, '#d0a488'); px(x + 22, y + 20, 12, 14, cols[0]); px(x + 23, y + 9, 10, 5, '#b05a5a');
  }
  for (let x = 0; x < LAYER_W; x++) { const y = 10 + Math.round(Math.sin((x / 128) * Math.PI) ** 2 * 10); px(x, y, 1, 1, '#8a6a54'); if (x % 12 < 6) px(x, y + 1, 1, 6 - Math.abs((x % 12) - 3), ['#d85a48', '#e8c04a', '#5a9ac0', '#7aa85a'][Math.floor(x / 12) % 4]); }
  return c;
}
function factoryBack() {
  const [c, px] = painter(256);
  px(0, 0, LAYER_W, 256, '#d490b4');
  for (let y = 0; y < 256; y += 32) for (let x = 0; x < LAYER_W; x += 32) { px(x, y, 32, 1, '#c07ca2'); px(x, y, 1, 32, '#c07ca2'); px(x + 2, y + 2, 2, 2, '#ecb4d0'); }
  for (let i = 0; i < 6; i++) { const y = 20 + i * 42; px(0, y, LAYER_W, 8, '#a87ab8'); px(0, y, LAYER_W, 2, '#cca4d8'); px(0, y + 7, LAYER_W, 1, '#7c5490'); for (let x = 30 + i * 17; x < LAYER_W; x += 90) px(x, y - 2, 6, 12, '#8c62a0'); }
  return c;
}
function factoryVats() {
  const [c, px] = painter(150);
  for (let i = 0; i < 6; i++) {
    const x = 14 + i * 86, col = [['#f07a94', '#ffb4c0'], ['#7cc87c', '#b8ecb0'], ['#f0b45c', '#ffdca0']][i % 3], h = 60 + (i % 2) * 22, y = 150 - h;
    px(x, y, 48, h, '#b0a4c8'); px(x + 3, y + 8, 42, h - 16, col[0]); px(x + 6, y + 10, 5, h - 22, col[1]);
    for (let b = 0; b < 8; b++) px(x + 14 + (b * 13) % 28, y + 16 + (b * 19) % (h - 30), 3, 3, col[1]);
    px(x - 2, y, 52, 6, '#8c80a8'); px(x - 2, y, 52, 2, '#d4cce4'); px(x + 20, 0, 8, y, '#9c90b8'); px(x + 20, 0, 2, y, '#d4cce4');
    px(x + 50, 118, 34, 8, '#8c80a8'); for (let k = 0; k < 3; k++) { px(x + 54 + k * 10, 110, 6, 8, ['#e85a6c', '#5cb464', '#e89c30'][k]); px(x + 54 + k * 10, 108, 2, 2, '#e85a6c'); }
  }
  return c;
}
function trainTrees() {
  const [c, px] = painter(120);
  for (let i = 0; i < 30; i++) pine(px, Math.floor(hash2(i, 61) * (LAYER_W - 30)) + 15, 30 + Math.floor(hash2(i, 62) * 30), 90, '#141a34', '#0e1228');
  px(0, 100, LAYER_W, 20, '#0e1228');
  return c;
}
function trainRails() {
  const [c, px] = painter(60);
  px(0, 20, LAYER_W, 40, '#1c1826');
  for (let x = 0; x < LAYER_W; x += 16) { px(x, 26, 9, 4, '#4a3a34'); px(x + 3, 40, 4, 2, '#2c2634'); }
  px(0, 22, LAYER_W, 2, '#8a90a8');
  for (let x = 0; x < LAYER_W; x += 128) { px(x, 0, 3, 26, '#2a2438'); px(x - 8, 2, 20, 2, '#2a2438'); }
  return c;
}
function basementBack() {
  const [c, px] = painter(256);
  px(0, 0, LAYER_W, 256, '#2a2834');
  for (let y = 0; y < 256; y += 10) for (let x = (y / 10) % 2 ? 0 : 12; x < LAYER_W; x += 24) { px(x, y, 22, 8, hash2(x, y) > 0.7 ? '#363440' : '#302e3a'); }
  for (let i = 0; i < 5; i++) { const y = 12 + i * 52; px(0, y, LAYER_W, 7, '#5a4a40'); px(0, y, LAYER_W, 2, '#7c685a'); for (let x = 40 + i * 31; x < LAYER_W; x += 110) { px(x, y - 2, 7, 11, '#6c584c'); px(x + 3, y + 9, 1, 6, '#6ab0d0'); } }
  for (let i = 0; i < 4; i++) { const x = 60 + i * 128; for (let r = 26; r > 0; r -= 4) { px(x - r, 80 + 26 - r, r * 2, 6, r > 18 ? '#38343c' : r > 10 ? '#4c4440' : '#6c5c48'); } px(x - 3, 70, 6, 8, '#ffe8a0'); px(x, 58, 1, 12, '#1a1820'); }
  return c;
}
function aquaFar() {
  const [c, px] = painter(100);
  px(0, 50, LAYER_W, 50, '#4cb4d8');
  for (let i = 0; i < 90; i++) px(Math.floor(hash2(i, 71) * LAYER_W), 52 + Math.floor(hash2(i, 72) * 44), 8, 1, '#8cdcf0');
  for (let i = 0; i < 4; i++) { const x = 30 + i * 128; px(x + 8, 34, 1, 14, '#f4f4f4'); for (let k = 0; k < 12; k++) px(x + 10, 34 + k, k, 1, '#ffffff'); px(x, 48, 24, 4, ['#e87a5a', '#f0c860'][i % 2]); }
  return c;
}
function aquaNear() {
  const [c, px] = painter(150);
  for (let i = 0; i < 4; i++) {
    const x0 = i * 128, col = [['#f08a5a', '#ffc49c'], ['#e8c040', '#fff09c'], ['#e07aa8', '#ffc0d8'], ['#7ac878', '#c4f0b8']][i];
    px(x0 + 18, 20, 5, 130, '#c8d4dc'); px(x0 + 40, 20, 5, 130, '#c8d4dc'); px(x0 + 12, 16, 38, 6, '#e4ecf0');
    for (let k = 0; k < 6; k++) px(x0 + 6, 2 + k * 2, 50, 2, k % 2 ? col[0] : col[1]);
    for (let s = 0; s < 200; s++) { const a = s * 0.075, x = x0 + 72 + Math.sin(a) * 30, y = 22 + s * 0.58; px(x, y, 12, 6, col[0]); px(x + 2, y, 6, 2, col[1]); }
  }
  for (let i = 0; i < 6; i++) { const x = 58 + i * 84, y = 78 + (i % 3) * 9; px(x, y, 4, 80, '#a88058'); for (let k = 0; k < 18; k++) { px(x - k, y - 6 + Math.floor((k * k) / 26), 2, 3, '#5aa858'); px(x + k, y - 6 + Math.floor((k * k) / 26), 2, 3, '#78c06a'); px(x - (k >> 1), y - 4 + k * 0.8, 2, 3, '#4a9048'); px(x + (k >> 1), y - 10 - Math.floor(k * 0.3), 2, 3, '#8cd078'); } }
  return c;
}
function towerWall() {
  const [c, px] = painter(256);
  px(0, 0, LAYER_W, 256, '#a88474');
  for (let y = 0; y < 256; y += 64) {
    px(0, y, LAYER_W, 4, '#7c5c54'); px(0, y + 4, LAYER_W, 2, '#c8a490'); px(0, y + 40, LAYER_W, 24, '#8c6c68'); px(0, y + 40, LAYER_W, 1, '#c8a490');
    for (let x = 20; x < LAYER_W; x += 128) {
      px(x, y + 12, 40, 26, '#5c4440'); px(x + 2, y + 14, 36, 22, '#ffb070'); px(x + 2, y + 14, 36, 8, '#f07a6a'); px(x + 2, y + 30, 36, 6, '#ffe09a'); px(x + 19, y + 14, 2, 22, '#5c4440');
      px(x + 72, y + 16, 22, 46, '#6c4a3c'); px(x + 74, y + 18, 18, 44, '#84604c'); px(x + 88, y + 40, 2, 3, '#ffe36b'); px(x + 80, y + 22, 6, 4, '#e8dcc8');
      px(x + 102, y + 20, 14, 12, '#d8ccb8'); px(x + 104, y + 23, 10, 1, '#8c7c70'); px(x + 104, y + 26, 8, 1, '#8c7c70');
    }
  }
  return c;
}
function storeBack() {
  const [c, px] = painter(256);
  px(0, 0, LAYER_W, 256, '#343e56');
  for (let x = 0; x < LAYER_W; x += 64) { px(x, 0, 3, 256, '#4a5674'); for (let y = 0; y < 256; y += 128) { px(x + 14, y + 6, 36, 4, '#e8f4ff'); px(x + 10, y + 10, 44, 2, '#6c80a4'); } }
  return c;
}
function storeShelves() {
  const [c, px] = painter(256);
  for (let x = 0; x < LAYER_W; x += 128) {
    px(x + 4, 0, 5, 256, '#c07830'); px(x + 100, 0, 5, 256, '#c07830');
    for (let y = 30; y < 256; y += 44) {
      px(x + 4, y, 100, 5, '#e09848');
      for (let k = 0; k < 3; k++) {
        const bx = x + 12 + k * 29, q = hash2(x + k, y);
        if (q < 0.25) continue;
        if (q < 0.6) { px(bx, y - 15, 26, 15, '#b8c0d0'); px(bx, y - 15, 26, 3, '#dce2ec'); px(bx + 3, y - 5, 20, 3, '#6c7488'); px(bx + 20, y - 10, 3, 2, '#5affc0'); }
        else { px(bx, y - 20, 25, 20, '#a8825c'); px(bx + 11, y - 20, 4, 20, '#c8a47c'); px(bx + 3, y - 8, 6, 5, '#7c5c3c'); }
      }
    }
  }
  return c;
}
const iceTowers = (h, col, hi, dk, seed) => () => {
  const [c, px] = painter(h);
  for (let i = 0; i < 9; i++) {
    const x = i * 57 + Math.floor(hash2(i, seed) * 14), w = 20 + Math.floor(hash2(i, seed + 1) * 18), t = 36 + Math.floor(hash2(i, seed + 2) * 50);
    for (let k = 0; k < 30; k++) { const q = Math.floor((k / 30) * w * 0.5); px(x + w / 2 - q, t - 30 + k, q * 2, 1, hi); }
    px(x, t, w, h - t, col); px(x, t, 3, h - t, hi); px(x + w - 4, t, 4, h - t, dk);
    for (let y = t + 10; y < h; y += 20) { px(x + w / 2 - 2, y, 4, 8, dk); if (hash2(i, y) > 0.6) px(x + w / 2 - 1, y + 1, 2, 6, '#fff0b0'); }
  }
  return c;
};
function auroraSky() {
  const c = starSky('#101438', '#1c2c60', '#2c5088', '#5c94b8')(), g = c.getContext('2d');
  for (let x = 0; x < VW; x++) {
    const y = 34 + Math.sin(x * 0.025) * 16 + Math.sin(x * 0.07) * 5;
    for (let k = 0; k < 40; k++) if ((x + k * 3) % 4 < (k < 14 ? 3 : 1)) { g.fillStyle = k < 12 ? '#58e0a860' : k < 26 ? '#4cb4d040' : '#8c6ce030'; g.fillRect(x, Math.round(y + k), 1, 1); }
  }
  return c;
}

const THEMES = {
  panel: { sky: hotSky, sun: [244, 16], ground: '#c9a878', layers: [
    { make: mountains, fx: 0.08, fy: 0.05, y: 66, shimmer: true },
    { make: farBlocks, fx: 0.2, fy: 0.12, y: 56, shimmer: true },
    { make: nearBlocks, fx: 0.42, fy: 0.3, y: 64 }] },
  village: { sky: skyOf('#3c9ce0', '#7cc8ec', '#c8ecf0', '#fff4c8'), sun: [40, 14], ground: '#7ab048', layers: [
    { make: mountains, fx: 0.06, fy: 0.05, y: 60 },
    { make: hills(100, 44, 12, 1, '#8cc080', '#b0dc98'), fx: 0.16, fy: 0.12, y: 72, shimmer: true },
    { make: hills(110, 30, 7, 3, '#7ab058', '#a4d470', villageNear), fx: 0.38, fy: 0.3, y: 92 }] },
  market: { sky: skyOf('#58a8d8', '#98d0e0', '#f8e8b8', '#ffc88a'), sun: [140, 10], ground: '#b89878', layers: [
    { make: farBlocks, fx: 0.14, fy: 0.1, y: 40, shimmer: true },
    { make: marketNear, fx: 0.36, fy: 0.3, y: 86 }] },
  factory: { sky: skyOf('#d490b4', '#d490b4'), ground: '#a86c94', layers: [
    { make: factoryBack, fx: 0.15, fy: 0.15, y: -30, repY: true },
    { make: factoryVats, fx: 0.4, fy: 0.3, y: 60 }] },
  train: { sky: starSky('#0c0c28', '#1c1c4c', '#3c3470', '#6c4c84'), moon: [230, 18], ground: '#1c1826', layers: [
    { make: hills(90, 34, 12, 2, '#28285a', '#3c3c74'), fx: 0.1, fy: 0.04, y: 80, auto: 0.3 },
    { make: trainTrees, fx: 0.3, fy: 0.1, y: 62, auto: 1.6 },
    { make: trainRails, fx: 1, fy: 0.6, y: 128, auto: 5 }] },
  basement: { sky: skyOf('#2a2834', '#2a2834'), ground: '#24222c', layers: [{ make: basementBack, fx: 0.4, fy: 0.4, y: -20, repY: true }] },
  aqua: { sky: skyOf('#1c84d8', '#58bcec', '#a8e8f0', '#fff8c8'), sun: [30, 8], ground: '#e8cc90', layers: [
    { make: aquaFar, fx: 0.1, fy: 0.08, y: 76, shimmer: true },
    { make: aquaNear, fx: 0.36, fy: 0.3, y: 50 }] },
  tower: { sky: skyOf('#a88474', '#a88474'), ground: '#8c6c68', layers: [{ make: towerWall, fx: 0.5, fy: 0.5, y: 0, repY: true }] },
  store: { sky: skyOf('#343e56', '#343e56'), ground: '#343e56', layers: [
    { make: storeBack, fx: 0.15, fy: 0.15, y: 0, repY: true }, { make: storeShelves, fx: 0.4, fy: 0.4, y: -10, repY: true }] },
  castle: { sky: auroraSky, ground: '#7cacd4', layers: [
    { make: iceTowers(130, '#3c5c98', '#5c80b8', '#2c4478', 81), fx: 0.12, fy: 0.08, y: 66 },
    { make: iceTowers(150, '#5c88c0', '#90bce4', '#446ca4', 91), fx: 0.34, fy: 0.3, y: 72 }] },
};

export function drawBackground(g, theme, cx, cy, t) {
  const T = THEMES[theme];
  g.drawImage(cached('sky' + theme, T.sky), 0, 0);
  if (T.sun) g.drawImage(cached('sun', sunSprite), T.sun[0], T.sun[1] + Math.round(Math.sin(t * 0.02) * 1.5));
  if (T.moon) g.drawImage(cached('moon', moonSprite), T.moon[0], T.moon[1]);
  T.layers.forEach((L, i) => {
    const c = cached(`bg${theme}${i}`, L.make);
    const off = ((Math.round(cx * L.fx + t * (L.auto || 0)) % LAYER_W) + LAYER_W) % LAYER_W;
    let y = Math.round(L.y - (cy - 60) * L.fy);
    if (L.repY) {
      y = (((y % c.height) + c.height) % c.height) - c.height;
      for (; y < VH; y += c.height) for (let x = -off; x < VW; x += LAYER_W) g.drawImage(c, x, y);
      return;
    }
    const blit = (sy, h, dx) => {
      for (let x = -off + dx; x < VW; x += LAYER_W) g.drawImage(c, 0, sy, LAYER_W, h, x, y + sy, LAYER_W, h);
    };
    // Мараня: редовете трептят леко
    if (L.shimmer) for (let s = 0; s < c.height; s += 3) blit(s, 3, Math.round(Math.sin(s * 0.23 + t * 0.07) * 0.9));
    else blit(0, c.height, 0);
    const bottom = y + c.height;
    if (bottom < VH) {
      g.fillStyle = T.ground;
      g.fillRect(0, bottom, VW, VH - bottom);
    }
  });
}
