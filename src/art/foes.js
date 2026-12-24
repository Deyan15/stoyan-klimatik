// Матрици на противниците, предметите и Фреон. Всички гледат надясно.
import { Pix, sprite, makeCanvas } from '../core/gfx.js';
import { ART, once, mats, grannySprite } from './objects.js';

const pair = (key, rows, pal, outline) => once(key, () => sprite(rows, pal, outline));
const facing = (key, dir, rows, pal, outline) => pair(key, rows, pal, outline)[dir > 0 ? 'r' : 'l'];
const rotate = (rows) => Array.from({ length: rows[0].length }, (_, x) => rows.map((r) => r[x]).reverse().join(''));
const turned = (rows, n) => (n ? turned(rotate(rows), n - 1) : rows);

const CHICKEN = [
  '.........RR....', '........RRRR...', '........WWWW...', '........WKWYY..', 'W.......WWWYR..', 'WW.....WWWWR...', 'WWWWWWWWWWW....',
  '.WWWwwwWWWW....', '.WWwwwwwWWW....', '..WWwwwWWW.....', '...WWWWWW......',
];
const LEGS = [['....Y..Y.......', '....Y..Y.......', '...YY.YY.......'], ['...Y....Y......', '..Y......Y.....', '.YY.....YY.....']];
const FLAP = ['...www.........', '..wwwww........', '..wwwww........'];
const BEAR = [
  '..CC......CC....', '.CccC....CccC...', '.CcCCCCCCCCcC...', '..CCcccccccCC...', '..CKKcccKKccC...', '..CcKcccKcccC...', '..CcccNNccccC...', '..CccKKKKKccC...', '...CcWWWWcCC....',
  '.CCCcCCCCCcCCC..', 'CccCccccccCccC..', 'CccCcWcccccCcC..', '.CCCccccccCCC...', '..CcccccccccC...', '..CcccCCcccC....', '.CccccC.CccccC..', '.CCCCCC.CCCCCC..',
];
const CUB = ['.CC...CC..', '.CcCCCcC..', '..CKcKcC..', '..CcccC...', '.CCWWcCC..', 'CcCcccCcC.', '.CCcccCC..', '..CcccC...', '.CcC.CcC..', '.CCC.CCC..'];
const BEAR_PALS = [{ C: '#d8283c', c: '#ff6a78' }, { C: '#2f9a3c', c: '#78dc7c' }, { C: '#e08a10', c: '#ffc85a' }].map((p) => ({ ...p, K: '#2a1016', N: '#5a1420', W: '#ffffff' }));
const PIGEON_BODY = ['..........GGG...', '.........GKKGG..', '.........GWKGOO.', '........VVGGGO..', 'g.....GGGVVGG...', 'ggGGGGGGGGGG....', '.gggGGGGGGG.....', '....GGGGGG......', '......O.O.......'];
const WING = [['...gg...........', '...gggg.........', '....gggggg......', '.....gggggg.....'], ['................', '....gggggg......', '...gggggg.......', '..gggg..........', '..gg............']];
const JAR = ['...YYYYYYYY...', '...yYyYyYyY...', '..LLLLLLLLLL..', '.LRRRRRRRRRRL.', '.LRWRRRRRRRRL.', '.LRWRRRRRRRRL.', '.LPPPPPPPPPPL.', '.LPKKPPPPKKPL.', '.LPPKPPPPKPPL.', '.LPPPPPPPPPPL.', '.LPPKWKWKWPPL.', '.LPPPPPPPPPPL.', '.LRRRRRRRRRRL.', '..LLLLLLLLLL..'];
const SLIPPER = ['..................', '.....RR...........', 'FFFFR..RFFFFFFFF..', 'FfffFRFfffffffffF.', 'FfffffffffffffffF.', '.FFFFFFFFFFFFFFF..'];
const VACUUM = ['......DDDDDDDDD.......', '....DDGGGGGGGGGDD.....', '...DGGGGGRRGGGGGGD....', '..DGGGGGGRRGGGGGGGD...', '..DGKKKGGGGGGGKKKGD...', '..DGGKRKGGGGGKRKGGD...', '.DGGGGGGGGGGGGGGGGGD..', '.DDDDDDDDDDDDDDDDDDD..', '.DWKWKWKWKWKWKWKWKWD..', '..KK...........KK.....'];
const MANAGER = [
  '....HHHHHH......', '...HHHHHHHH.....', '..HHsssssssH....', '..HssssssssH....', '..HsKKssKKss....', '..sGGGGGGGGG....', '..ssGwGsGwGs....', '..sssssNNsss....', '...sHHHHHHHs....', '...ssKWWKss.....', '....ssssss......',
  '...SSWTTWSS.....', '..SSSWTTWSSS....', '.SSSSSTTSSSSS...', '.SSSSSTTSSSSS...', '.SScSSTTSScSS...', '.SScSSTTSScSS...', '.SScSSSSSScSS...', '.sscSSSSSScss...', '...SSSSSSSS.....', '...PPPPPPPP.....', '...PPPPPPPP.....', '...PPP..PPP.....', '...PPP..PPP.....', '...PPP..PPP.....', '..KKKK..KKKK....',
];
const MOSQUITO = ['..............D.....', '......DDDD...DD.....', '.....DdddDDDDD......', '....DddWWddDDDD.....', '....DdWKWdDDdDDDD...', '....DddWWddDDdDDDDD.', '...DDddddDD.DDdDDDDD', '..D.DDDDDD...DDDD.DD', '.D...D..D..D........', 'D....D..D...D.......', '.....D..D....D......'];
const MOS_WING = [['.........aaaa.......', '........aaaaaa......', '.........aaaaa......'], ['....................', '........aaaaaaaa....', '....................']];
const CART = ['CC..............', '.C..............', '.CCCCCCCCCCCCC..', '..CgCgCgCgCgC...', '..CGGOOGRRGGC...', '..CGOOOOGRRGC...', '..CCCCCCCCCCC...', '...CgCgCgCgC....', '...CCCCCCCCC....', '....C......C....', '...KK.....KK....', '...KK.....KK....'];

const FREON_HEAD = [
  '.....UUUUUUUUUU.....', '....UuuuuuuuuuuU....', '...UuuUUUUUUUuuuU...', '..UuuUFFFFFFFUuuuU..', '..UuUFffffffffUuuU..', '.UuuUffffffffffUuuU.', '.UuUYYYYYYYYYYYYUuU.', '.UuYBBBBBYYBBBBBYUU.',
  '.UuYBwBBBYYBwBBBYU..', '.UuYBBBBBYYBBBBBYU..', '.UuUYYYYYfNYYYYYUU..', '.UuUffffffNffffffU..', '..UUfWfKKKKKKfWfU...', '...UffffffffffffU...', '....FfffffffffFF....',
];
const FREON_BODY = ['....ffffffffff......', '...FffffFffffff.....', '...FfffFffffffF.....', '...FffffFfffffF.....', '...FfffffffffffF....', '....FffffffffFFF....', '....FfffFFfffFFFF...'];
const FREON_PAL = { U: '#6b4326', u: '#a87444', F: '#c08e96', f: '#e6bcbe', Y: '#ff9d2c', B: '#2456a8', w: '#c8ecff', N: '#8a4858', W: '#ffffff', K: '#5a2834', R: '#e8432f', o: '#1a1020' };

// Кадри на Фреон: 0 стои, 1 крачи, 2 замахва, 3 заклещен, 4 седи увит, 5 доволен
export function freonSprite(f, dir) {
  return once(`freon${f}${dir}`, () => {
    const p = new Pix(44, 40), X = 10, Y = 4 + (f === 1 ? 1 : 0) + (f === 3 ? 3 : 0);
    // Опашка
    p.limb(X + 4, 32, X - 5, 26 - (f === 1 ? 3 : 0), 3, 2, 'f', 'F', 'F').limb(X - 5, 26, X - 6, 19, 2, 2, 'f', 'F', 'F');
    const legs = f === 1 ? [[X + 4, 3], [X + 11, 0]] : f === 3 ? [[X + 2, 0], [X + 13, 0]] : [[X + 4, 0], [X + 11, 0]];
    for (const [x, up] of legs) p.rect(x, 31 - up, 4, 6, 'f').rect(x, 31 - up, 1, 6, 'F').rect(x - 1, 36 - up, 6, 2, 'F');
    p.mat(FREON_BODY, X, Y + 21);
    const arm = new Pix(44, 40);
    if (f === 2) arm.limb(X + 5, 25, X - 2, 14, 4, 3, 'f', 'f', 'F');
    else if (f === 3) arm.limb(X + 10, 27, X + 22, 33, 4, 3, 'f', 'f', 'F');
    else if (f === 5) arm.limb(X + 6, 26, X + 13, 25, 4, 3, 'f', 'f', 'F');
    else arm.limb(X + 6, 26, X + 8, 32, 4, 3, 'f', 'f', 'F');
    p.stamp(arm, 0, 0, 'F');
    p.mat(FREON_HEAD, X - 1, Y);
    if (f === 3) p.rect(X + 6, Y + 12, 6, 3, 'K').rect(X + 7, Y + 12, 4, 1, 'W');
    if (f === 5) p.rect(X + 5, Y + 12, 8, 1, 'f').set(X + 5, Y + 12, 'K'), p.set(X + 12, Y + 12, 'K'), p.rect(X + 6, Y + 13, 6, 1, 'K');
    // Шал около врата
    p.rect(X + 2, Y + 15, 14, 4, 'R');
    for (let i = 0; i < 14; i += 4) p.rect(X + 2 + i, Y + 15, 2, 4, 'W');
    return p.outline('o').canvas(FREON_PAL, dir < 0);
  });
}
// Летящият край на шала: верига от раирани парчета
export function drawScarf(g, x0, y0, x1, y1, t, wave = 3) {
  const n = Math.max(2, Math.ceil(Math.hypot(x1 - x0, y1 - y0) / 3));
  for (const pass of [0, 1])
    for (let i = 0; i <= n; i++) {
      const k = i / n, x = Math.round(x0 + (x1 - x0) * k), y = Math.round(y0 + (y1 - y0) * k + Math.sin(k * 8 - t * 0.25) * wave * k);
      g.fillStyle = pass ? (i % 4 < 2 ? '#e8432f' : '#ffe9d0') : '#1a1020';
      if (pass) g.fillRect(x - 2, y - 2, 4, 5);
      else g.fillRect(x - 3, y - 3, 6, 7);
    }
}

export const chickenSprite = (f, dir, mad) => {
  const pal = { W: mad ? '#ff9a8a' : '#ffffff', w: mad ? '#e8604a' : '#d8d2dc', R: '#e8221c', K: mad ? '#ff0000' : '#1a1020', Y: '#ffb020' };
  return once(`hen${f}${dir}${mad}`, () => {
    const p = new Pix(17, 18).mat(CHICKEN, 1, 1 + (f === 2 ? 0 : 1)).mat(LEGS[f === 1 ? 1 : 0], 1, 12);
    if (f === 2) p.mat(FLAP, 1, 1);
    return p.outline('o').canvas({ ...pal, o: '#1a1020' }, dir < 0);
  });
};
export const bearSprite = (small, hue, dir) => facing(`bear${small}${hue}`, dir, small ? CUB : BEAR, BEAR_PALS[hue]);
export const pigeonSprite = (f, dir) => once(`dove${f}${dir}`, () => new Pix(20, 18).mat(PIGEON_BODY, 1, 6).mat(WING[f], 1, f ? 9 : 3).outline('o').canvas({ G: '#8a92a8', g: '#646c86', K: '#1a1020', W: '#ff5a4a', V: '#5aa88a', O: '#ff9d3c', o: '#1a1020' }, dir < 0));
export const jarSprite = (n) => mats('jar' + n, turned(JAR, n), { Y: '#ffd23c', y: '#c89a18', L: '#ffc0a8', R: '#d8321c', W: '#ffffff', P: '#fff0d0', K: '#3a1410' });
export const vacuumSprite = (dir) => facing('vac', dir, VACUUM, { D: '#2a2e3c', G: '#5a6278', R: '#ff3a2c', K: '#14161e', W: '#c4ccda' });
export const managerSprite = (f, dir) => once(`mgr${f}${dir}`, () => {
  const p = new Pix(30, 34).mat(MANAGER, 4, 5 + (f === 1 ? 1 : 0));
  // Касовата бележка
  if (f === 2) {
    p.rect(17, 12, 3, 8, 'S').rect(17, 9, 3, 3, 's').rect(19, 1, 7, 12, 'W');
    for (let i = 3; i < 11; i += 2) p.rect(20, i, 5, 1, 'g');
  } else {
    p.rect(17, 20, 6, 9, 'W');
    for (let i = 22; i < 28; i += 2) p.rect(18, i, 4, 1, 'g');
  }
  return p.outline('o').canvas({ H: '#4a3a34', s: '#e8b48c', K: '#2a1c22', G: '#2a2e3c', w: '#d8f0ff', N: '#c88464', W: '#ffffff', S: '#5a6a8c', c: '#3e4a68', T: '#c0283c', P: '#3a3444', g: '#9aa2b4', o: '#1a1020' }, dir < 0);
});
export const mosquitoSprite = (f, dir) => once(`mos${f}${dir}`, () => new Pix(24, 18).mat(MOSQUITO, 1, 5).mat(MOS_WING[f], 1, f ? 3 : 2).outline('o').canvas({ D: '#5a4a5a', d: '#8a7080', W: '#ffffff', K: '#d8221c', a: '#d8f0ffb0', o: '#1a1020' }, dir > 0));
export const cartGrannySprite = (f, dir, charge) => once(`cartg${f}${dir}${charge}`, () => {
  const [c, g] = makeCanvas(70, 46), gr = grannySprite(charge ? 2 : f, 1);
  g.drawImage(gr, 0, 0);
  const cart = sprite(CART, { C: '#c4ccda', G: '#4f9a3c', g: '#8a93a8', O: '#ff9d3c', R: '#e8432f', K: '#26222e' }).r;
  g.drawImage(cart, 34, 32 - (charge && f ? 1 : 0));
  if (dir > 0) return c;
  const [m, q] = makeCanvas(70, 46);
  for (let x = 0; x < 70; x++) q.drawImage(c, x, 0, 1, 46, 69 - x, 0, 1, 46);
  return m;
});

Object.assign(ART, {
  slipper: (n) => mats('slip' + n, turned(SLIPPER, n), { R: '#ffe36b', F: '#1f4aa0', f: '#4b8ae8' }),
  foeSlipper: (n) => mats('fslip' + n, turned(SLIPPER, n), { R: '#ff9ab8', F: '#8f1f4c', f: '#e8508a' }),
  egg: () => mats('egg', ['..WW..', '.WWWW.', 'WWWWWw', 'WWWWWw', '.WWWw.', '..ww..'], { W: '#fffdf0', w: '#d8ccb0' }),
  iceBall: () => mats('iceball', ['..BBBB..', '.BWWbbB.', 'BWWbbbbB', 'BWbbbbbB', 'BbbbbbsB', 'BbbbbssB', '.BbbssB.', '..BBBB..'], { B: '#2a6fb0', b: '#8fdcff', W: '#ffffff', s: '#5ab4e8' }, null),
  fireBall: () => mats('fireball', ['..RRRR..', '.ROOYOR.', 'ROYYYYOR', 'ROYWWYOR', 'RYYWWYOR', 'ROYYYOOR', '.ROOOOR.', '..RRRR..'], { R: '#c8281c', O: '#ff9d3c', Y: '#ffe36b', W: '#ffffff' }, null),
  spike: () => mats('icespike', ['......WW......', '......WW......', '.....WWb......', '.....WWb......', '.....WWbb.....', '....WWWbb..W..', '....WWbbb..W..', '.W..WWbbb.WWb.', '.W.WWWbbbbWWb.', '.WbWWWbbbbWbb.', 'WWbWWbbbbbWbbb', 'WWbWWbbbbbWbbb', 'WbbWWbbbbWWbbb', 'WbbWWbbbbWWbbb'], { W: '#eafcff', b: '#7fd0f5' }, '#2a6fb0'),
  banichka: () => mats('banichka', ['.....YYYY.....', '...YYyyyyYY...', '..YyyOOOyyyY..', '.YyOOyyyOOyyY.', '.YyOyyOyyOyyO.', '.YyOyOOyyOyyO.', '.YyyOyyyOOyyO.', '.OYyyOOOyyyYO.', '..OYyyyyyyYO..', '...OOOOOOOO...'], { Y: '#ffd87a', y: '#f0b048', O: '#b8742a' }),
  handFan: () => mats('handfan', ['....BBBB....', '..BBbBBbBB..', '.BbbBWWBbbB.', '.BBBWRRWBBB.', '.BbbBWWBbbB.', '..BBbBBbBB..', '....BBBB....', '.....WW.....', '....KWWK....', '....WWWW....', '....WRWW....', '....WWWW....'], { B: '#4bb4e8', b: '#b8ecff', W: '#ffffff', R: '#e8432f', K: '#c4ccda' }),
  popsicle: () => mats('popsicle', ['...PPPP...', '..PWPPPP..', '..PWPPPP..', '..PWPPPP..', '..YYYYYY..', '..YWYYYY..', '..YYYYYY..', '..GWGGGG..', '..GGGGGG..', '...GGGG...', '....SS....', '....SS....', '....SS....'], { P: '#ff6aa8', W: '#ffffff', Y: '#ffe36b', G: '#6ad8a0', S: '#e0ac68' }),
});
