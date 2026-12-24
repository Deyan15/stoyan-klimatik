// Предмети, декори и противници като пикселни матрици.
import { Pix, cached, makeCanvas, sprite } from '../core/gfx.js';

export const once = (key, f) => cached('art|' + key, f);
export const mats = (key, rows, pal, outline) => once(key, () => sprite(rows, pal, outline).r);

const COINS = [
  ['..YYYYYY..', '.YyyyyyYO.', 'YyyWyyyyYO', 'YyWyOOyyYO', 'YyWyOyyyYO', 'YyyyOOyyYO', 'YyyyyOyyYO', 'YyyyOOyyYO', 'YyyyyyyyYO', '.YyyyyyYO.', '..YOOOOO..'],
  ['...YYYY...', '..YyyyYO..', '..yWyyYO..', '..yWyOYO..', '..yWyOYO..', '..yyyOYO..', '..yyyOYO..', '..yyyOYO..', '..yyyyYO..', '..YyyyYO..', '...YOOO...'],
  ['....YO....', '....YO....', '....WO....', '....WO....', '....WO....', '....YO....', '....YO....', '....YO....', '....YO....', '....YO....', '....YO....'],
];
const COIN_PAL = { Y: '#ffc62e', y: '#ffe36b', O: '#c47a12', W: '#ffffff' };

const PARTS = [
  // Перка
  ['.....CCCC.......', '....CccccC......', '....CcccCC......', '.....CccC...CCC.', '......CC...CccC.', '..CCC..GGG.CcccC', '.CccCCGWgGCccccC', 'CcccccGgggCcccC.', 'CccccCGggGCCCC..', '.CCCC..GGG......', '......CCcC......', '.....CccccC.....', '.....CccccC.....', '......CccC......', '.......CC.......'],
  // Компресор
  ['......KK..KK....', '......Kk..Kk....', '....GGGGGGGG....', '...GgWWggggGG...', '..GgWgggggggGG..', '..GggggggggDGG..', '..YYYYYYYYYYYY..', '..YyKyKyKyKyYY..', '..GggggggggDGG..', '..GggRRgcccDGG..', '..GggRRgcccDGG..', '..GggggggggDGG..', '...GDDDDDDDGG...', '....GGGGGGGG....', '...KK......KK...'],
  // Маркуч
  ['....OOOOOOO.....', '..OOooooooOOO...', '.OOoOOOOOOooOO..', '.OoOO....OOooO..', 'OOoO.OOOO..OoOO.', 'OoOO.OooOO.OOoO.', 'OoO.OOoOoO..OoO.', 'OoO.OoOOoO..OoO.', 'OoOO.OOoOO.OOoO.', 'OOoO...OOO.OoOO.', '.OoOO.....OOoO..', '.OOoOOOOOOOoOOKK', '..OOooooooooooKk', '....OOOOOOOOOOKK'],
];
const PART_PAL = { C: '#4bb4e8', c: '#b8ecff', G: '#8a93a8', g: '#c4ccda', W: '#ffffff', D: '#646c80', K: '#4a4f60', k: '#9aa2b4', Y: '#d8a520', y: '#ffd84a', R: '#e8432f', O: '#d86a34', o: '#ffb070' };

const FAN_BASE = ['................', '................', '................', '................', '................', '................', '................', '................', '................', '................', '................', '................', '................', '................', '......KK........', '......KK........', '......GK........', '......GK........', '......GK........', '......GK........', '......GK........', '......GK........', '......GK........', '......GK........', '...KKKKKKKK.....', '..KGGGGGGGGK....'];

function fanCanvas(f) {
  const p = new Pix(18, 30).mat(FAN_BASE, 1, 3);
  for (let y = -8; y <= 8; y++)
    for (let x = -8; x <= 8; x++) {
      const r = Math.hypot(x, y);
      if (r > 8.2) continue;
      const a = Math.atan2(y, x) + (f * Math.PI * 2) / 9 + r * 0.12;
      const blade = Math.cos(a * 3) > 0.1;
      p.set(8 + x, 10 + y, r > 7.2 ? 'K' : r < 1.8 ? 'R' : blade ? 'B' : (x + y) % 4 === 0 ? 'G' : 'b');
    }
  p.outline('o');
  return p.canvas({ K: '#e8edf4', G: '#a8b2c4', R: '#e8432f', B: '#4bb4e8', b: '#20405c', o: '#1a1020' });
}

function umbrellaCanvas() {
  const p = new Pix(48, 50);
  p.rect(23, 12, 2, 37, 'P').rect(24, 12, 1, 37, 'Q');
  for (let x = 0; x < 44; x++) {
    const d = (x - 21.5) / 22, top = Math.round(2 + (1 - Math.sqrt(1 - d * d)) * 13);
    const seg = Math.floor((Math.asin(d) / Math.PI + 0.5) * 6);
    for (let y = top; y < 16 + (Math.floor(x / 4) % 2); y++) p.set(x + 2, y, seg % 2 ? (y < top + 2 ? 'w' : 'W') : y < top + 2 ? 'r' : 'R');
  }
  p.rect(23, 0, 2, 3, 'Q');
  p.outline('o');
  return p.canvas({ P: '#f2e8d2', Q: '#a89c8c', R: '#e8432f', r: '#ff8a6a', W: '#f6ecd8', w: '#ffffff', o: '#1a1020' });
}

const CAR = [
  '..................OOOOOOOOOOOOOOOOOOOOOOO..................',
  '................OOYYYYYYYYYYYYYYYYYYYYYYYOO................',
  '...............OYGGGGGGGGGGYYGGGGGGGGGGGGYYO...............',
  '..............OYGLLGGGGGGGGYYGLLGGGGGGGGGGYYO..............',
  '.............OYGLLGGGGGGGGGYYGLLGGGGGGGGGGGYYO.............',
  '............OYGLLGGGGGGGGGGYYGLGGGGGGGGGGGGGYYO............',
  '...........OYGGGGGGGGGGGGGGYYGGGGGGGGGGGGGGGGYYO...........',
  '..OOOOOOOOOYYYYYYYYYYYYYYYYYYYYYYYYYYYYYYYYYYYYYYOOOOOOOO..',
  '.OYYYYYYYYYYYYYYYYYYYYYYYYYYYYYYYYYYYYYYYYYYYYYYYYYYYYYYO.',
  'OYYyyyyyyyyyyyyyyyyyyyyyyyOyyyyyyyyyyyyyyyyyOyyyyyyyyyyyWWYO',
  'ORRyyyyyyyyyyyyyyyyyyyyyyyOyyKKKyyyyyyyyyyyyOyyyyyyyyyyyWWWO',
  'ORRyyyyyyyyyyyyyyyyyyyyyyyOyyyyyyyyyyyyyyyyyOyyyyyyyyyyyWWyO',
  'OyyyyyyKKKKKyyyyyyyyyyyyyyOyyyyyyyyyyyyyyyyyOyKKKKKyyyyyyyyO',
  'OSSSSSKKKKKKKSSSSSSSSSSSSSSSSSSSSSSSSSSSSSSSSKKKKKKKSSSSSSSO',
  'OsssssKKSSSKKsssssssssssssssssssssssssssssssKKSSSKKssssssO.',
  '.OOOOKKSSWSSKKOOOOOOOOOOOOOOOOOOOOOOOOOOOOOKKSSWSSKKOOOOO..',
  '.....KKSWWWSKK.............................KKSWWWSKK.......',
  '.....KKSSWSSKK.............................KKSSWSSKK.......',
  '......KKSSSKK...............................KKSSSKK........',
  '.......KKKKK.................................KKKKK.........',
];

const GRANNY_BODY = [
  '....RRRRRR......', '..RRrrRRRRRR....', '.RRrRRRWRRRRR...', '.RRRWRHHHHRRR...', '.RRRRHssssshR...', '.RRRsKKssKKs....',
  '.RWRsGGGsGGG....', '.RRRsGwKGGwK....', '.RRRsGGGsGGGN...', '.RRRsssssssNNN..', '.RWRSssssssNN...', '..RRSsmmmmms....', '...RRSsssss.....',
  '....RRRRRR......', '...VVRRWVVV.....', '..VVVVRRVVVV....', '.VVVvVVVVVVV....', '.VVVvVVVOVVV....', '.VVVvVVVVVVV....', '.VVVvVVVOVVV....',
  '.DDDDDDDDDDD....', '.DdDDdDDdDDDD...', '.DdDDdDDdDDDD...', '.DdDDdDDdDDDD...', '.DDDDDDDDDDDD...',
];
const GRANNY_PAL = { R: '#d63a4a', r: '#ff7a80', W: '#ffe9d0', H: '#dcdce6', h: '#b0b0c0', s: '#efc09a', S: '#cf9672', K: '#2a1c22', G: '#8f9ab0', w: '#ffffff', N: '#e89a80', m: '#7a2430', V: '#8a5cc0', v: '#6a4298', O: '#ffe36b', D: '#2f6b5a', d: '#4f9a7c', c: '#8a5a2c', C: '#c98f4e', P: '#ff9ab8', o: '#1a1020' };

// Кадри: 0/1 ходене, 2 замах, 3 удар, 4 замаяна
export function grannySprite(f, dir) {
  return once(`granny${f}${dir}`, () => {
    const p = new Pix(54, 46), X = 18, Y = 18;
    const bob = f === 1 ? 1 : 0;
    const feet = f === 1 ? [[3, 0], [8, 1]] : f === 0 ? [[2, 1], [9, 0]] : [[2, 0], [8, 0]];
    for (const [x, up] of feet) p.rect(X + x, Y + 25 - up, 5, 2, 'P').rect(X + x, Y + 26 - up, 5, 1, 'R');
    p.mat(GRANNY_BODY, X, Y - bob);
    if (f === 4) {
      p.rect(X + 5, Y + 6, 3, 3, 'w').rect(X + 9, Y + 6, 3, 3, 'w');
      p.set(X + 6, Y + 7, 'K'); p.set(X + 10, Y + 7, 'K');
      p.rect(X + 7, Y + 11, 3, 2, 'm');
    }
    const q = new Pix(54, 46), sx = X + 7, sy = Y + 16 - bob;
    const cane = (x0, y0, x1, y1, hx, hy) => {
      q.limb(x0, y0, x1, y1, 2, 2, 'C', 'c', 'c');
      q.rect(hx, hy, 3, 2, 'c');
    };
    if (f === 2) {
      cane(sx - 4, sy - 8, sx - 13, sy - 16, sx - 15, sy - 16);
      q.limb(sx, sy, sx - 4, sy - 7, 4, 3, 'V', 'V', 'v').rect(sx - 6, sy - 9, 3, 3, 's');
    } else if (f === 3) {
      cane(sx + 8, sy + 1, sx + 25, sy + 4, sx + 25, sy + 1);
      q.limb(sx, sy, sx + 7, sy + 1, 4, 3, 'V', 'V', 'v').rect(sx + 7, sy, 3, 3, 's');
    } else {
      cane(sx + 7, sy + 2, sx + 8, sy + 10, sx + 4, sy);
      q.limb(sx, sy, sx + 5, sy + 2, 4, 3, 'V', 'V', 'v').rect(sx + 5, sy + 1, 3, 3, 's');
    }
    p.stamp(q, 0, 0, 'v');
    return p.outline('o').canvas(GRANNY_PAL, dir < 0);
  });
}

export const ART = {
  coin: (f) => mats('coin' + f, COINS[[0, 1, 2, 1][f]], COIN_PAL),
  ayran: () => mats('ayran', ['.......RR...', '......RR....', '..WWWWRWWW..', '.WWWWWRWWWW.', '.bBBBBBBBBb.', '..WWWWWWWw..', '..WBWBWBWw..', '..WWBWBWWw..', '..BBBBBBBb..', '..BWWWWWBb..', '..BBBBBBBb..', '..WWWWWWWw..', '...WWWWWw...', '...WWWWWw...'], { W: '#ffffff', w: '#c4d2e4', B: '#3f8ad8', b: '#2a5fa0', R: '#e8432f' }),
  part: (n) => mats('part' + n, PARTS[n], PART_PAL),
  spark: () => mats('spark', ['..W..', '..W..', 'WWWWW', '..W..', '..W..'], { W: '#ffffff' }, null),
  star: () => mats('star', ['...Y...', '..YYY..', 'YYYYYYY', '.YYYYY.', '.YY.YY.'], { Y: '#ffe36b' }, '#8a5a10'),
  pole: () => mats('pole', ['.YY.', '.YY.', ...Array(35).fill('.Gg.'), 'KKKK', 'KKKK'], { Y: '#ffd23c', G: '#e4e9f2', g: '#8a93a8', K: '#4a4f60' }),
  flag: (on, f) => once(`flag${on}${f}`, () => {
    const p = new Pix(20, 18);
    for (let x = 0; x < 17; x++) {
      const w = on ? Math.round(Math.sin(x * 0.5 - f * 2.1) * 1.2) : 0;
      for (let y = 0; y < 12; y++) p.set(1 + x, 3 + y + w, on ? 'B' : 'G');
    }
    // Снежинка
    for (const [x, y] of [[8, 5], [8, 6], [8, 7], [8, 8], [8, 9], [8, 10], [8, 11], [5, 8], [6, 8], [7, 8], [9, 8], [10, 8], [11, 8], [6, 6], [10, 6], [6, 10], [10, 10]]) p.set(x + 1, y + 1, 'W');
    return p.outline('o').canvas({ B: '#3fa4ec', G: '#a89c9c', W: on ? '#ffffff' : '#c8bebe', o: '#1a1020' });
  }),
  sign: () => mats('sign', ['cCCCCCCCCCCCCc', 'CccccccccccccC', 'CcccccKKcccccC', 'CcccccKKcccccC', 'CcccccKKcccccC', 'CccccccccccccC', 'CcccccKKcccccC', 'cCCCCCCCCCCCCc', '.....DddD.....', '.....DddD.....', '.....DddD.....', '.....DddD.....', '.....DddD.....', '.....DddD.....'], { C: '#a86f38', c: '#e0ac68', K: '#5a3418', D: '#7a4c26', d: '#a86f38' }),
  umbrella: () => once('umbrella', umbrellaCanvas),
  fan: (f) => once('fan' + f, () => fanCanvas(f)),
  car: () => mats('car', CAR, { O: '#5a1f14', Y: '#ff8a4a', y: '#e86a30', G: '#2f5a78', L: '#a8dcf0', W: '#fff2b0', R: '#c02828', K: '#26222e', S: '#b4b8c4', s: '#7c8090' }),
  busStop: () => once('bus', () => {
    const p = new Pix(74, 56);
    p.rect(2, 8, 48, 5, 'B').rect(2, 8, 48, 1, 'b').rect(4, 13, 2, 41, 'g').rect(46, 13, 2, 41, 'g');
    p.rect(7, 16, 38, 26, 'w').rect(7, 16, 38, 1, 'W');
    for (let i = 0; i < 12; i++) { p.set(14 + i, 36 - i, 'W'); p.set(17 + i, 36 - i, 'W'); }
    p.rect(8, 42, 36, 3, 'C').rect(8, 42, 36, 1, 'c').rect(11, 45, 2, 9, 'g').rect(39, 45, 2, 9, 'g');
    p.rect(62, 12, 2, 42, 'g').rect(55, 4, 16, 13, 'Y').rect(56, 5, 14, 11, 'y');
    p.rect(58, 7, 10, 6, 'K').rect(59, 8, 2, 2, 'W').rect(62, 8, 2, 2, 'W').rect(65, 8, 2, 2, 'W').rect(59, 13, 2, 1, 'K').rect(65, 13, 2, 1, 'K');
    return p.outline('o').canvas({ B: '#2f7a5a', b: '#5ab888', g: '#7c8090', w: '#9fd4e8a0', W: '#ffffff', C: '#a86f38', c: '#e0ac68', Y: '#d8a520', y: '#ffd84a', K: '#26222e', o: '#1a1020' });
  }),
  shot: (hot, f, dir) => once(`shot${hot}${f}${dir}`, () => {
    const rows = hot
      ? (f ? ['..RRR...', '.ROOORR.', 'ROYYOOR.', 'ROYWYOOR', 'ROYYOOR.', '.ROOORR.', '..RRR...'] : ['...RRR..', 'RROOOR..', '.ROYYOR.', 'ROYWWYOR', '.ROYYOR.', 'RROOOR..', '...RRR..'])
      : (f ? ['B..W..B.', '.B.W.B..', '..BWB...', 'WWWWWWW.', '..BWB...', '.B.W.B..', 'B..W..B.'] : ['..B.B...', '...W....', 'B..W..B.', '.WWWWW..', 'B..W..B.', '...W....', '..B.B...']);
    const s = sprite(rows, { R: '#e8432f', O: '#ff9d3c', Y: '#ffe36b', W: '#ffffff', B: '#8fe4ff' }, hot ? null : '#2a6fb0');
    return dir > 0 ? s.r : s.l;
  }),
  modeIcon: (hot) => mats('mode' + hot, hot
    ? ['....R....', '...RR.R..', '..ROR.RR.', '.RROORRR.', '.ROOYOOR.', 'RROYYYOR.', 'ROYYWYOR.', 'RROYWYRR.', '.RRRRRR..']
    : ['....B....', '.B..B..B.', '..B.B.B..', '...BBB...', 'BBBBWBBBB', '...BBB...', '..B.B.B..', '.B..B..B.', '....B....'],
  { R: '#e8432f', O: '#ff9d3c', Y: '#ffe36b', W: '#ffffff', B: '#4bb4e8' }, null),
};

// Пране: дрехите висят от въжето и се опъват при скок
const LAUNDRY = [
  ['AAA..AAA', 'AAAAAAAA', 'AAAAAAAA', '.AAAAAA.', '.AaaaaA.', '.AAAAAA.', '.AaaaaA.', '.AAAAAA.', '.AAAAAA.'],
  ['BBBBBBB.', 'BBBBBBB.', 'BBBBBBB.', 'BBB.BBB.', 'BBB.BBB.', 'BB...BB.', 'BB...BB.', 'BB...BB.', 'BB...BB.'],
  ['CCCCCCCC', 'CcCcCcCC', 'CCCCCCCC', '.CCCCCC.', '..CCCC..', '...CC...'],
  ['DD...EE.', 'DD...EE.', 'dd...ee.', 'DD...EE.', 'DDD..EEE', '.DD...EE'],
];
const LAUNDRY_PAL = { A: '#ffffff', a: '#4bb4e8', B: '#3f6fc4', C: '#ff8ab4', c: '#ffffff', D: '#8dd66a', d: '#ffffff', E: '#ffd23c', e: '#e8432f' };
export function drawLaundry(g, tr, gy) {
  const ropeY = (x) => tr.y + Math.round(tr.sag * (1 - Math.min(1, Math.abs(x - tr.hitX) / (tr.w * 0.6))));
  for (const x of [tr.x - 1, tr.x + tr.w - 2]) {
    g.fillStyle = '#1a1020';
    g.fillRect(x - 1, tr.y - 3, 5, gy - tr.y + 3);
    g.fillStyle = '#d6dbe6';
    g.fillRect(x, tr.y - 2, 2, gy - tr.y + 2);
    g.fillStyle = '#8a93a8';
    g.fillRect(x + 2, tr.y - 2, 1, gy - tr.y + 2);
  }
  for (let i = 0; i * 12 + 12 <= tr.w; i++) {
    const s = mats('wash' + (i % 4), LAUNDRY[i % 4], LAUNDRY_PAL), x = 3 + i * 12;
    g.drawImage(s, tr.x + x, ropeY(x + 4) + 1 + Math.round(Math.sin(tr.t * 0.05 + i) * 0.6));
  }
  for (let x = 0; x < tr.w; x += 2) {
    const y = ropeY(x);
    g.fillStyle = '#1a1020';
    g.fillRect(tr.x + x, y - 1, 2, 4);
    g.fillStyle = (x >> 2) % 2 ? '#ff5a4a' : '#ffffff';
    g.fillRect(tr.x + x, y, 2, 2);
  }
}

// Климатикът за заглавния екран
export function acSprite() {
  return once('ac', () => {
    const [c, g] = makeCanvas(64, 28);
    const px = (x, y, w, h, col) => { g.fillStyle = col; g.fillRect(x, y, w, h); };
    px(1, 0, 62, 24, '#1a1020');
    px(0, 1, 64, 22, '#1a1020');
    px(1, 1, 62, 22, '#eef2f8');
    px(1, 1, 62, 3, '#ffffff');
    px(1, 14, 62, 9, '#c4ccda');
    px(4, 16, 56, 5, '#4a4f60');
    for (let x = 6; x < 60; x += 5) px(x, 16, 1, 5, '#8a93a8');
    px(48, 7, 10, 5, '#20304a');
    px(50, 8, 2, 3, '#5affc0');
    px(54, 8, 2, 3, '#5affc0');
    px(5, 7, 14, 1, '#b0bacb');
    px(5, 9, 9, 1, '#b0bacb');
    return c;
  });
}
