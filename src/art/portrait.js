// Голям портрет 64x64 с пет изражения. Рисува се пиксел по пиксел от форми.
import { Pix, hash2, mixHex, cached, clamp } from '../core/gfx.js';

export const MOODS = ['calm', 'angry', 'furious', 'happy', 'shocked'];
export const MOOD_NAMES = { calm: 'СПОКОЕН', angry: 'ЯДОСАН', furious: 'БЕСЕН', happy: 'ЩАСТЛИВ', shocked: 'ШОКИРАН' };

const SKIN = ['#6f3b27', '#96583a', '#bb7649', '#d6935f', '#ecb487'];
const SKIN_RED = ['#6b1216', '#a02420', '#d43c2c', '#f0604a', '#ff947a'];
const BAYER4 = [0, 8, 2, 10, 12, 4, 14, 6, 3, 11, 1, 9, 15, 7, 13, 5];

function buildPortrait(mood, frame, red) {
  const p = new Pix(64, 64);
  const skin = SKIN.map((c, i) => mixHex(c, SKIN_RED[i], red));
  // v от 0 до 1 -> тон с подредено размиване
  const tone = (v, x, y) => skin[clamp(Math.floor(v * 4 + (BAYER4[(y & 3) * 4 + (x & 3)] + 0.5) / 16), 0, 4)];
  const jaw = mood === 'shocked' ? 3 : mood === 'furious' ? 1 : 0;
  const shake = mood === 'furious' ? (frame % 2 ? 1 : 0) : 0;
  const cx = 32 + shake;

  // Рамене и гърди
  for (let y = 46; y < 64; y++)
    for (let x = 0; x < 64; x++) {
      const dx = Math.abs(x - 31.5);
      const top = dx < 12 ? 44 : dx < 20 ? 47 + (dx - 12) * 0.55 : 51.5 + Math.pow((dx - 20) / 11.5, 2.4) * 8;
      if (y < top) continue;
      let v = 0.62 - (x - 20) * 0.006 - (y - top) * 0.012;
      if (dx < 13 && y < 54 + jaw) v = 0.12; // сянка под брадата
      if (y - top < 1.5 && dx > 13) v += 0.18;
      const col = 57 + Math.abs(dx - 9) * -0.25;
      if (dx > 3 && dx < 17 && Math.abs(y - col) < 0.7) v -= 0.25;
      if (dx < 1 && y > 57) v -= 0.25;
      p.set(x, y, tone(v, x, y));
      // Татуировка на лявата му ръка (вдясно за зрителя)
      if (x > 50 && y > top + 1) {
        const w = Math.sin(x * 0.9 + y * 0.55) + Math.sin(y * 1.1 - x * 0.35);
        if (w > 0.25) p.set(x, y, w > 1.1 ? '#20243a' : '#3c4058');
      }
    }
  // Уши
  for (const s of [-1, 1])
    for (let y = -6; y <= 6; y++)
      for (let x = -4; x <= 4; x++)
        if ((x * x) / 13 + (y * y) / 34 <= 1) {
          const X = cx + s * 20.5 + x, Y = 29 + y;
          p.set(X, Y, tone(Math.abs(x) < 2 && Math.abs(y) < 4 ? 0.25 : s < 0 ? 0.6 : 0.42, X | 0, Y));
        }

  // Глава
  const inHead = (x, y) => {
    const j = y > 34 ? jaw * ((y - 34) / 18) : 0;
    const dy = (y - j - 27.5) / 25.5, dx = (x - cx + 0.5) / (y > 38 ? 20 - (y - j - 38) * 0.28 : 20);
    return Math.pow(Math.abs(dx), 2.7) + Math.pow(Math.abs(dy), 2.7) <= 1;
  };
  for (let y = 1; y < 60; y++)
    for (let x = 8; x < 58; x++) {
      if (!inHead(x, y)) continue;
      const dx = x - cx + 0.5, a = Math.abs(dx);
      let v = 0.66 - dx * 0.013 - Math.pow(a / 20, 4) * 0.35;
      if (y < 18) v += 0.14 - Math.hypot(dx + 6, y - 13) * 0.012;
      if (y >= 33 && y < 38 && a > 8 && a < 14) v += 0.1; // скули
      // Нос
      if (y > 25 && y < 38) {
        const w = 2.2 + (y - 25) * 0.2;
        if (a < w) v = dx < 0 ? 0.92 : 0.66;
        else if (dx > 0 && a < w + 2) v = 0.3;
        if (y === 37 && a < 5) v = a > 1.5 && a < 3.6 ? 0 : 0.35;
      }
      // Бръчки
      if (mood === 'angry' || mood === 'furious') {
        if (y > 12 && y < 20 && Math.abs(a - 2.5) < 0.6) v = 0.18;
        if ((y === 11 || y === 14) && a < 11 && a > 3) v -= 0.25;
      }
      if (mood === 'shocked' && (y === 10 || y === 13) && a < 10) v -= 0.28;
      if (mood !== 'happy' && y > 35 && y < 40 && Math.abs(a - 7.5 - (y - 35) * 0.5) < 0.6) v = 0.2;
      p.set(x, y, tone(v, x, y));

      // Почти обръсната коса с отдръпната линия
      const line = 10.5 - Math.cos(a * 0.32) * 1.6 + (a > 14 ? (a - 14) * 3.2 : 0);
      const n = hash2(x, y);
      if (y < line || (a > 17.6 && y < 27)) {
        const edge = y > line - 2;
        if (!edge || n > 0.4) p.set(x, y, n > 0.82 ? '#7a5640' : n > 0.4 ? '#4c3225' : '#38241b');
      }
      // Брада: от ушите надолу, около устата, със сиви косми
      const cheek = a > 17 ? 28 : a > 10 ? 40 - (a - 10) * 1.2 : 39;
      if (y > cheek && !(y < 40 && a < 6 && y < 39)) {
        const soft = y < cheek + 2;
        if (!soft || n > 0.35) p.set(x, y, n > 0.95 ? '#c9c2ba' : n > 0.88 ? '#8d8580' : n > 0.55 ? '#4a342a' : n > 0.25 ? '#33221b' : '#231612');
      }
    }

  // Уста
  const row = (y, a, b, f) => {
    for (let x = a; x <= b; x++) p.set(cx + x, y, typeof f === 'function' ? f(x) : f);
  };
  const lip = mixHex('#a85a4c', '#c23a34', red), teeth = '#fffdf4', gap = '#a9a2ac', dark = '#3a0d14';
  const toothRow = (y, h, a, b) => {
    for (let k = 0; k < h; k++) row(y + k, a, b, (x) => (((x + 40) % 4) === 0 ? gap : k === h - 1 && h > 2 ? '#e6e0dc' : teeth));
  };
  if (mood === 'calm') {
    row(42, -7, 6, lip);
    toothRow(43, 2, -7, 6);
    row(45, -6, 5, lip);
  } else if (mood === 'angry') {
    row(40, -8, 7, lip);
    toothRow(41, 3, -9, 8);
    row(44, -9, 8, dark);
    toothRow(45, 3, -8, 7);
    row(48, -6, 5, lip);
  } else if (mood === 'furious') {
    row(39, -10, 9, lip);
    toothRow(40, 4, -11, 10);
    row(44, -11, 10, dark);
    toothRow(45, 4, -10, 9);
    row(49, -8, 7, lip);
  } else if (mood === 'happy') {
    for (let x = -11; x <= 10; x++) {
      const c = Math.round(Math.pow(Math.abs(x + 0.5) / 11, 2) * 4);
      p.set(cx + x, 41 - c + 2, lip);
      for (let k = 0; k < 5 - Math.floor(c / 1.5); k++) p.set(cx + x, 44 - c + k, (x + 40) % 4 === 0 ? gap : teeth);
      p.set(cx + x, 49 - c - Math.floor(c / 1.5), lip);
    }
  } else {
    for (let y = -6; y <= 6; y++)
      for (let x = -7; x <= 7; x++) {
        const r = (x * x) / 49 + (y * y) / 38;
        if (r <= 1) p.set(cx + x, 47 + y, r > 0.72 ? lip : y < -2 ? ((x + 40) % 4 === 0 ? gap : teeth) : dark);
      }
  }

  // Вежди
  const up = mood === 'shocked' ? -4 : mood === 'happy' ? -2 : 0;
  const slope = mood === 'angry' ? 0.35 : mood === 'furious' ? 0.5 : mood === 'calm' ? 0.12 : -0.1;
  for (const s of [-1, 1])
    for (let i = 4; i < 17; i++) {
      const y = 18.5 + up - (i - 4) * slope;
      p.set(cx + s * i - (s > 0 ? 1 : 0), y, '#33221b');
      if (i < 14) p.set(cx + s * i - (s > 0 ? 1 : 0), y + 1, '#4a342a');
    }

  // Очила: винаги черни, правоъгълни и на място
  const G = '#07070b';
  p.rect(cx - 20, 21, 40, 3, G);
  p.rect(cx - 22, 22, 3, 3, G).rect(cx + 19, 22, 3, 3, G);
  for (const x0 of [cx - 18, cx + 3]) {
    for (let y = 0; y < 13; y++) {
      const inset = y > 10 ? y - 10 : 0;
      p.rect(x0 + inset, 21 + y, 15 - inset * 2, 1, G);
    }
    for (let y = 2; y < 11; y++)
      for (let x = 2; x < 13; x++) p.set(x0 + x, 21 + y, y < 5 ? '#1c1d2b' : y < 8 ? '#26283a' : '#33364a');
    for (let k = 0; k < 6; k++) {
      p.set(x0 + 8 - k, 24 + k, '#8a93b0');
      p.set(x0 + 9 - k, 24 + k, '#c9d3ea');
      if (k < 5) p.set(x0 + 12 - k, 24 + k + 1, '#6a7290');
    }
  }
  // Пот и изпъкнала вена
  if (mood === 'furious') {
    for (const [x, y] of [[-13, 9], [-12, 10], [-12, 11], [-11, 12], [-13, 11], [-14, 12]]) p.set(cx + x, y, skin[0]);
  }
  if (mood === 'angry' || mood === 'shocked')
    for (const [x, y] of [[15, 12], [15, 13], [14, 14], [15, 14], [16, 14], [15, 15]]) p.set(cx + x, y + (frame % 2), y < 14 ? '#d8f4ff' : '#7fd0f5');
  p.outline('#1b0f14');
  // Пара от ушите върху всичко останало
  if (mood === 'furious')
    for (const s of [-1, 1])
      for (let i = 0; i < 4; i++) {
        const k = (i + frame * 0.5) % 4, r = 1.6 + k * 0.7;
        const X = 32 + s * (24 + k * 1.8), Y = 27 - k * 6;
        for (let y = -4; y <= 4; y++) for (let x = -4; x <= 4; x++) if (x * x + y * y <= r * r) p.set(X + x, Y + y, x + y > r * 0.7 ? '#cfd6e4' : '#ffffff');
      }
  return p.canvas({});
}

export function drawPortrait(g, mood, x, y, { t = 0, red = mood === 'furious' ? 1 : 0, scale = 1 } = {}) {
  const frame = Math.floor(t / 7) % 8;
  const f = mood === 'furious' ? frame : mood === 'angry' || mood === 'shocked' ? Math.floor(t / 20) % 2 : 0;
  const r = Math.round(red * 4) / 4;
  const c = cached(`por|${mood}|${f}|${r}`, () => buildPortrait(mood, f, r));
  g.drawImage(c, Math.round(x), Math.round(y), 64 * scale, 64 * scale);
}
