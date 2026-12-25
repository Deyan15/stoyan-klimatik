// Основа за рисуване: платна, пикселни матрици с палитра, помощни функции.
export const VW = 320;
export const VH = 180;
export const TILE = 16;

export const clamp = (v, a, b) => (v < a ? a : v > b ? b : v);
export const lerp = (a, b, t) => a + (b - a) * t;
export const approach = (v, to, d) => (v < to ? Math.min(v + d, to) : Math.max(v - d, to));
export const overlap = (a, b) => a.x < b.x + b.w && a.x + a.w > b.x && a.y < b.y + b.h && a.y + a.h > b.y;

// Детерминиран шум: еднакви координати дават еднаква стойност 0..1
export function hash2(x, y) {
  let h = (x * 374761393 + y * 668265263) | 0;
  h = Math.imul(h ^ (h >>> 13), 1274126177);
  return ((h ^ (h >>> 16)) >>> 0) / 4294967296;
}

export function makeCanvas(w, h) {
  const c = document.createElement('canvas');
  c.width = w;
  c.height = h;
  const g = c.getContext('2d');
  g.imageSmoothingEnabled = false;
  return [c, g];
}

export function mixHex(a, b, t) {
  const p = (s, i) => parseInt(s.substr(1 + i * 2, 2), 16);
  let out = '#';
  for (let i = 0; i < 3; i++) out += Math.round(lerp(p(a, i), p(b, i), t)).toString(16).padStart(2, '0');
  return out;
}

// Пикселен буфер: всяка клетка е ключ от палитра или null.
export class Pix {
  constructor(w, h) {
    this.w = w;
    this.h = h;
    this.d = new Array(w * h).fill(null);
  }
  get(x, y) {
    return x < 0 || y < 0 || x >= this.w || y >= this.h ? null : this.d[y * this.w + x];
  }
  set(x, y, k) {
    x = Math.round(x);
    y = Math.round(y);
    if (x >= 0 && y >= 0 && x < this.w && y < this.h) this.d[y * this.w + x] = k;
    return this;
  }
  rect(x, y, w, h, k) {
    for (let j = 0; j < h; j++) for (let i = 0; i < w; i++) this.set(x + i, y + j, k);
    return this;
  }
  // Матрица от низове; "." е прозрачно
  mat(rows, x = 0, y = 0) {
    rows.forEach((r, j) => {
      for (let i = 0; i < r.length; i++) if (r[i] !== '.' && r[i] !== ' ') this.set(x + i, y + j, r[i]);
    });
    return this;
  }
  // Дебела отсечка със светла горна и тъмна долна страна
  limb(x0, y0, x1, y1, w0, w1, light, base, dark) {
    const n = Math.max(1, Math.ceil(Math.hypot(x1 - x0, y1 - y0) * 2));
    const cells = new Map();
    for (let i = 0; i <= n; i++) {
      const t = i / n, r = lerp(w0, w1, t) / 2;
      const cx = lerp(x0, x1, t), cy = lerp(y0, y1, t);
      for (let y = Math.floor(cy - r); y <= cy + r; y++)
        for (let x = Math.floor(cx - r); x <= cx + r; x++) {
          const dx = x + 0.5 - cx, dy = y + 0.5 - cy;
          if (dx * dx + dy * dy > r * r + 0.3) continue;
          const s = (dx + dy) / r;
          const k = s < -0.55 ? light : s > 0.6 ? dark : base;
          const id = y * 1000 + x, prev = cells.get(id);
          if (!prev || k === base || (prev === dark && k === light)) cells.set(id, k);
        }
    }
    for (const [id, k] of cells) {
      const y = Math.floor(id / 1000);
      this.set(id - y * 1000, y, k);
    }
    return this;
  }
  // Полага друг буфер; line очертава частта върху вече нарисуваното
  stamp(p, ox = 0, oy = 0, line = null) {
    if (line)
      for (let y = 0; y < p.h; y++)
        for (let x = 0; x < p.w; x++) {
          if (p.get(x, y) || !this.get(x + ox, y + oy)) continue;
          if (p.get(x - 1, y) || p.get(x + 1, y) || p.get(x, y - 1) || p.get(x, y + 1)) this.set(x + ox, y + oy, line);
        }
    for (let y = 0; y < p.h; y++)
      for (let x = 0; x < p.w; x++) {
        const k = p.get(x, y);
        if (k) this.set(x + ox, y + oy, k);
      }
    return this;
  }
  outline(k) {
    const add = [];
    for (let y = 0; y < this.h; y++)
      for (let x = 0; x < this.w; x++)
        if (!this.get(x, y) && (this.get(x - 1, y) || this.get(x + 1, y) || this.get(x, y - 1) || this.get(x, y + 1))) add.push([x, y]);
    for (const [x, y] of add) this.set(x, y, k);
    return this;
  }
  upside() {
    const p = new Pix(this.w, this.h);
    for (let y = 0; y < this.h; y++) for (let x = 0; x < this.w; x++) p.d[(this.h - 1 - y) * this.w + x] = this.d[y * this.w + x];
    return p;
  }
  canvas(pal, flip = false) {
    const [c, g] = makeCanvas(this.w, this.h);
    for (let y = 0; y < this.h; y++)
      for (let x = 0; x < this.w; x++) {
        const k = this.get(x, y);
        if (!k) continue;
        g.fillStyle = k[0] === '#' ? k : pal[k] || '#ff00ff';
        g.fillRect(flip ? this.w - 1 - x : x, y, 1, 1);
      }
    return c;
  }
}

// Спрайт от матрица: връща {r: гледа надясно, l: огледален}
export function sprite(rows, pal, outline = '#1a1020') {
  const w = Math.max(...rows.map((r) => r.length));
  const p = new Pix(w + 2, rows.length + 2).mat(rows, 1, 1);
  if (outline) p.outline(outline);
  return { r: p.canvas(pal), l: p.canvas(pal, true), w: w + 2, h: rows.length + 2 };
}

const spriteCache = new Map();
// Мързеливо кеширане: рисуването става чак при първа употреба
export function cached(key, make) {
  let v = spriteCache.get(key);
  if (!v) spriteCache.set(key, (v = make()));
  return v;
}

export function ditherGradient(g, w, h, stops) {
  const bayer = [0, 8, 2, 10, 12, 4, 14, 6, 3, 11, 1, 9, 15, 7, 13, 5];
  for (let y = 0; y < h; y++) {
    const f = (y / h) * (stops.length - 1), i = Math.min(Math.floor(f), stops.length - 2);
    const q = (f - i) * 4, band = Math.floor(q), fr = q - band;
    const a = mixHex(stops[i], stops[i + 1], band / 4), b = mixHex(stops[i], stops[i + 1], (band + 1) / 4);
    g.fillStyle = a;
    g.fillRect(0, y, w, 1);
    g.fillStyle = b;
    for (let x = 0; x < w; x++) if (fr > (bayer[(y % 4) * 4 + (x % 4)] + 0.5) / 16) g.fillRect(x, y, 1, 1);
  }
}
