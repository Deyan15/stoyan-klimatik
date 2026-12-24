// Мартин, информаторът: къса щръкнала коса, кръгли тъмни очила, посивяла брада, черно сако.
import { Pix, hash2, clamp } from '../core/gfx.js';
import { once } from './objects.js';

const MARTIN_PAL = { H: '#7d6c5e', h: '#b9ab9c', s: '#e2a888', S: '#b87a5e', G: '#16222e', g: '#4c5648', w: '#a8b49c', B: '#6e6660', b: '#b4b0ac', M: '#4a3830', r: '#a85a50', K: '#24242e', k: '#474754', T: '#0c0c12', P: '#30303c', p: '#1c1c26', n: '#0a0a0e', W: '#ffffff', q: '#9aa2b4', C: '#59d4ff', o: '#0e0a12' };
const MARTIN_HEAD = [
  '...H..hH.hH....', '..HhHhhHhhHhH..', '..HhhHhhHhhhH..', '.HHhsshssshHH..', '.HsssssssssssH.', '.HsGGGGsGGGGss.', '.sGwggGGGwggGs.', 'sSGgggGsGgggGs.',
  'sSGgggGsGgggGs.', '.ssGGGssSGGGs..', '.bBsssMMMMMsb..', '.bBbMMMMMMMMb..', '..bBbbrrrrbbB..', '..bBbbbbbbbBb..', '...bBbbbbbBb...', '....bbbbbbb....',
];

// Кадри: 0 стои, 1 крачи, 2 говори по телефона, 3 замаян, 4 крие се зад вестник, 5 хвърля
// Ядосан: зачервено лице
const ANGRY_PAL = { ...MARTIN_PAL, s: '#f07a5a', S: '#c84a34', r: '#6a1a18' };
export function martinSprite(f, dir, mad = false) {
  return once(`martin${f}${dir}${mad}`, () => {
    const p = new Pix(44, 46), X = 13, low = f === 3 ? 3 : f === 1 ? 1 : 0, Y = 3 + low;
    const legs = f === 1 ? [[X, 0, -3], [X + 9, 3, 3]] : [[X + 1, 0, 0], [X + 9, 0, 0]];
    for (const [x, up, dx] of legs) {
      p.limb(x + 2, 33, x + 2 + dx, 41 - up, 6, 5, 'P', 'P', 'p');
      p.rect(x + dx, 42 - up, 8, 3, 'n');
    }
    // Сако и черна тениска
    p.limb(X + 7, Y + 20, X + 7, Y + 27, 17, 16, 'k', 'K', 'T');
    p.rect(X + 5, Y + 15, 7, 13, 'T').rect(X + 6, Y + 15, 4, 2, 'S');
    for (let i = 0; i < 9; i++) { p.set(X + 4 + (i >> 2), Y + 15 + i, 'k'); p.set(X + 12 - (i >> 2), Y + 15 + i, 'k'); }
    p.mat(MARTIN_HEAD, X, Y);
    const arm = (x1, y1, x2, y2) => {
      const a = new Pix(44, 46);
      a.limb(X + 1, Y + 19, x1, y1, 6, 5, 'k', 'K', 'T').limb(x1, y1, x2, y2, 5, 4, 'k', 'K', 'T').rect(x2 - 2, y2 - 1, 4, 4, 's');
      p.stamp(a, 0, 0, 'o');
    };
    if (f === 2) {
      arm(X - 5, Y + 20, X - 1, Y + 9);
      p.rect(X - 3, Y + 3, 4, 9, 'n').rect(X - 2, Y + 4, 2, 4, 'C');
    } else if (f === 5) arm(X - 5, Y + 15, X - 6, Y + 6);
    else if (f === 3) arm(X - 4, Y + 25, X - 7, Y + 31);
    else arm(X - 2, Y + 25, X + 1, Y + 30);
    if (f === 3) p.rect(X + 6, Y + 12, 4, 3, 'T');
    if (f === 4) {
      p.rect(X - 3, Y + 5, 23, 24, 'W').rect(X + 8, Y + 5, 1, 24, 'q').rect(X - 1, Y + 7, 19, 3, 'T');
      for (let y = 13; y < 27; y += 2) p.rect(X - 1, Y + y, 8, 1, 'q').rect(X + 10, Y + y, 8, 1, 'q');
      p.rect(X - 1, Y + 13, 8, 6, 'q').rect(X - 5, Y + 17, 4, 4, 's').rect(X + 18, Y + 17, 4, 4, 's');
      // Дупка за шпиониране
      p.rect(X + 2, Y + 14, 4, 3, 'G').set(X + 3, Y + 14, 'w');
    }
    return p.outline('o').canvas(mad ? ANGRY_PAL : MARTIN_PAL, dir < 0);
  });
}

const MSKIN = ['#7e4634', '#ad6c50', '#d39474', '#ecb394', '#facdb0'];
// Портрет 64x64: 'sly' (доволен) или 'scared' (хванат)
export function martinPortrait(mood) {
  return once('martinP' + mood, () => {
    const p = new Pix(64, 64), D = [0, 8, 2, 10, 12, 4, 14, 6, 3, 11, 1, 9, 15, 7, 13, 5];
    const tone = (v, x, y) => MSKIN[clamp(Math.floor(v * 4 + (D[(y & 3) * 4 + (x & 3)] + 0.5) / 16), 0, 4)];
    for (let y = 44; y < 64; y++)
      for (let x = 0; x < 64; x++) {
        const dx = Math.abs(x - 31.5);
        if (y < (dx < 12 ? 46 : 47 + Math.pow((dx - 12) / 20, 2) * 11)) continue;
        const lapel = 12 - (y - 46) * 0.32;
        p.set(x, y, dx < lapel - 2 ? (y < 51 ? MSKIN[1] : '#0c0c12') : dx < lapel ? '#5a5a68' : (x + y * 2) % 23 === 0 ? '#3c3c48' : '#24242e');
      }
    for (let y = 5; y < 62; y++)
      for (let x = 8; x < 57; x++) {
        const dx = x - 31.5, a = Math.abs(dx), dy = (y - 31) / 27, n = hash2(x + 9, y + 4);
        if (Math.pow(a / 20.5, 2.6) + Math.pow(Math.abs(dy), 2.6) > 1) continue;
        let v = 0.72 - dx * 0.013 - Math.pow(a / 20, 4) * 0.3;
        if (y > 28 && y < 41) { const w = 2 + (y - 28) * 0.22; if (a < w) v = dx < 0 ? 0.95 : 0.66; else if (dx > 0 && a < w + 2) v = 0.35; if (y === 40 && a > 1.5 && a < 4) v = 0.05; }
        if ((y === 15 || y === 18) && a < 12) v -= 0.18;
        p.set(x, y, tone(v, x, y));
        const cheek = a > 16 ? 31 : a > 9 ? 44 - (a - 9) * 1.4 : 42;
        if (y > cheek && (y > cheek + 2 || n > 0.35)) p.set(x, y, y < 47 && a < 11 ? (n > 0.6 ? '#7c685c' : n > 0.25 ? '#54423a' : '#3a2c28') : n > 0.62 ? '#d0ccc8' : n > 0.35 ? '#a8a29c' : n > 0.14 ? '#7c746e' : '#5a524e');
      }
    // Щръкнала прошарена коса
    for (let x = 12; x < 52; x++) {
      const a = Math.abs(x - 31.5), top = 5 + a * a * 0.018 - hash2(x, 3) * 5, low = 13 + (a > 14 ? (a - 14) * 3.4 : Math.sin(x * 0.9) * 1.2);
      for (let y = Math.max(1, Math.round(top)); y < low; y++) { const n = hash2(x, y >> 2); p.set(x, y, n > 0.66 ? '#c2b4a4' : n > 0.35 ? '#94826f' : '#64544a'); }
    }
    for (const s of [-1, 1]) for (let i = 4; i < 15; i++) p.rect(31.5 + s * i, (mood === 'scared' ? 18 : 21) + (i > 10 ? 1 : 0), 1, 2, '#54443a');
    for (const s of [-1, 1]) {
      const cx = 31.5 + s * 9.5;
      for (let y = -8; y <= 8; y++)
        for (let x = -8; x <= 8; x++) {
          const r = Math.hypot(x, y);
          if (r < 8.2) p.set(cx + x, 29 + y, r > 6.3 ? '#141e2a' : x + y < -5 ? '#98a48c' : x + y < 1 ? '#5c6654' : '#3e463c');
        }
      p.rect(s < 0 ? 11 : 49, 27, 4, 2, '#141e2a');
    }
    p.rect(30, 27, 4, 2, '#141e2a');
    if (mood === 'scared') {
      p.rect(27, 48, 10, 7, '#3a0d14').rect(28, 48, 8, 2, '#fffdf4');
      for (const [x, y] of [[14, 14], [50, 18], [48, 11]]) p.rect(x, y, 2, 4, '#7fd0f5').set(x, y, '#ffffff');
    } else {
      p.rect(25, 48, 12, 1, '#b0685c').rect(27, 49, 11, 2, '#fffdf4').rect(28, 51, 10, 1, '#8c4a42').rect(37, 47, 2, 2, '#b0685c');
    }
    return p.outline('#120c10').canvas({});
  });
}
