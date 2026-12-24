// Минимално платно за Node: стига, за да се оглежда играта без браузър.
import zlib from 'node:zlib';
import fs from 'node:fs';

const colors = new Map();
function rgba(c) {
  let v = colors.get(c);
  if (v) return v;
  if (c[0] === '#') {
    let h = c.slice(1);
    if (h.length < 5) h = [...h].map((x) => x + x).join('');
    v = [0, 2, 4, 6].map((i) => (i < h.length ? parseInt(h.substr(i, 2), 16) : 255));
  } else throw new Error('цвят: ' + c);
  colors.set(c, v);
  return v;
}
class Ctx {
  constructor(c) { this.canvas = c; this.fillStyle = '#000'; this.globalAlpha = 1; this.tx = 0; this.ty = 0; this.st = []; }
  save() { this.st.push([this.tx, this.ty, this.globalAlpha, this.fillStyle]); }
  restore() { [this.tx, this.ty, this.globalAlpha, this.fillStyle] = this.st.pop(); }
  translate(x, y) { this.tx += x; this.ty += y; }
  px(x, y, r, g, b, a) {
    const c = this.canvas;
    if (x < 0 || y < 0 || x >= c.width || y >= c.height || a <= 0) return;
    const i = (y * c.width + x) * 4, d = c.data, A = a / 255, B = (d[i + 3] / 255) * (1 - A), o = A + B;
    d[i] = (r * A + d[i] * B) / o; d[i + 1] = (g * A + d[i + 1] * B) / o; d[i + 2] = (b * A + d[i + 2] * B) / o; d[i + 3] = o * 255;
  }
  fillRect(x, y, w, h) {
    const [r, g, b, a] = rgba(this.fillStyle);
    const x0 = Math.round(x + this.tx), y0 = Math.round(y + this.ty), x1 = Math.round(x + this.tx + w), y1 = Math.round(y + this.ty + h);
    for (let j = Math.max(0, y0); j < Math.min(y1, this.canvas.height); j++) for (let i = Math.max(0, x0); i < Math.min(x1, this.canvas.width); i++) this.px(i, j, r, g, b, a * this.globalAlpha);
  }
  clearRect(x, y, w, h) { for (let j = y; j < y + h; j++) for (let i = x; i < x + w; i++) this.canvas.data.fill(0, (j * this.canvas.width + i) * 4, (j * this.canvas.width + i) * 4 + 4); }
  drawImage(im, ...a) {
    let [sx, sy, sw, sh, dx, dy, dw, dh] = a.length === 8 ? a : a.length === 4 ? [0, 0, im.width, im.height, ...a] : [0, 0, im.width, im.height, a[0], a[1], im.width, im.height];
    dx = Math.round(dx + this.tx); dy = Math.round(dy + this.ty);
    for (let j = Math.max(0, -dy); j < dh && dy + j < this.canvas.height; j++) for (let i = Math.max(0, -dx); i < dw && dx + i < this.canvas.width; i++) {
      const X = Math.floor(sx + ((i + 0.5) * sw) / dw), Y = Math.floor(sy + ((j + 0.5) * sh) / dh);
      if (X < 0 || Y < 0 || X >= im.width || Y >= im.height) continue;
      const k = (Y * im.width + X) * 4, d = im.data;
      if (d[k + 3]) this.px(dx + i, dy + j, d[k], d[k + 1], d[k + 2], d[k + 3] * this.globalAlpha);
    }
  }
}
export function canvas(w = 0, h = 0) {
  const c = { _w: w, _h: h, data: new Uint8ClampedArray(w * h * 4), style: {} };
  const re = () => (c.data = new Uint8ClampedArray(c._w * c._h * 4));
  Object.defineProperty(c, 'width', { get: () => c._w, set: (v) => { c._w = v; re(); } });
  Object.defineProperty(c, 'height', { get: () => c._h, set: (v) => { c._h = v; re(); } });
  const ctx = new Ctx(c);
  c.getContext = () => ctx;
  return c;
}
globalThis.document ??= { createElement: () => canvas() };

export function savePng(c, file, scale = 1) {
  const w = c.width * scale, h = c.height * scale, raw = Buffer.alloc((w * 4 + 1) * h);
  for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) {
    const s = (Math.floor(y / scale) * c.width + Math.floor(x / scale)) * 4;
    for (let k = 0; k < 4; k++) raw[y * (w * 4 + 1) + 1 + x * 4 + k] = c.data[s + k];
  }
  const chunk = (t, d) => { const b = Buffer.alloc(12 + d.length); b.writeUInt32BE(d.length); b.write(t, 4, 'latin1'); d.copy(b, 8); b.writeUInt32BE(zlib.crc32(b.subarray(4, 8 + d.length)), 8 + d.length); return b; };
  const ih = Buffer.alloc(13); ih.writeUInt32BE(w); ih.writeUInt32BE(h, 4); ih[8] = 8; ih[9] = 6;
  fs.writeFileSync(file, Buffer.concat([Buffer.from([137, 80, 78, 71, 13, 10, 26, 10]), chunk('IHDR', ih), chunk('IDAT', zlib.deflateSync(raw)), chunk('IEND', Buffer.alloc(0))]));
}
