// Плочки 16x16. Видът зависи от откритите страни и от позицията.
import { TILE, makeCanvas, hash2, cached, mixHex } from '../core/gfx.js';

const OPEN = (ch) => !'#BJNm{}45'.includes(ch);

// Облик на земята и блоковете за всеки свят:
// g = [почва, светла, тъмна, ръб, отгоре, отгоре светло, отгоре тъмно, камък], grass = трева
// hues = [основа, тъмно, светло, фуга], cap = покрив [основа, светло, тъмно]
export const SKINS = {
  panel: { g: ['#8a5638', '#a66e48', '#6d4029', '#4d2e20', '#c9bda8', '#f2e8d2', '#978a7c', '#b8a48c'], win: true, cap: ['#7d7280', '#b9aeb8', '#3a2c34'], hues: [['#d9b48f', '#c49a74', '#f0d2ae', '#8c6a52'], ['#a9c0bd', '#8da6a4', '#cbdcd6', '#637a7a'], ['#d9c27c', '#c0a862', '#f0dea2', '#877240']] },
  village: { grass: true, g: ['#7a4c2c', '#98643c', '#5e3820', '#40261a', '#62a838', '#a4dc58', '#3f7a28', '#a89880'], brick: true, cap: ['#b8472c', '#e87a50', '#7a2a1c'], hues: [['#e8dcc4', '#ccbca0', '#faf2e0', '#a08c70'], ['#c8986a', '#a87a50', '#e4bc90', '#7c5434']] },
  market: { g: ['#7c6a60', '#94807a', '#5e5048', '#3e3430', '#b8a08c', '#e4d0b8', '#8a7464', '#a08c80'], win: true, cap: ['#c8402c', '#ff8a6a', '#7a2018'], hues: [['#e0c090', '#c4a274', '#f6dcb4', '#94744c'], ['#c89c94', '#a87c76', '#e4c0b6', '#7c5450']] },
  factory: { g: ['#8a4a78', '#a86494', '#6c345c', '#44203c', '#e8a8c8', '#ffdcec', '#b8709a', '#c890b0'], brick: true, cap: ['#7a5a90', '#b494cc', '#4a3260'], hues: [['#c87aa8', '#a85c8a', '#e8a4c8', '#7c3c64'], ['#9a7ac0', '#7c5ca0', '#bca0dc', '#5a3c7c']] },
  train: { g: ['#4a4454', '#5e586a', '#363040', '#1e1a28', '#6c6478', '#948ca4', '#464052', '#5e586a'], win: true, lit: true, cap: ['#4c5a78', '#8494b8', '#242c40'], hues: [['#a83a3c', '#842a30', '#d05c54', '#521a22'], ['#2f6a80', '#225062', '#4c92a8', '#143440']] },
  basement: { g: ['#4c4a54', '#5e5c68', '#3a3842', '#22202a', '#76747e', '#a09ea8', '#54525c', '#6c6a74'], brick: true, cap: ['#5c6468', '#8c989c', '#30363a'], hues: [['#6c5a54', '#544642', '#867068', '#3a2e2c'], ['#566068', '#424a52', '#707c84', '#2c3238']] },
  aqua: { g: ['#d8b880', '#f0d8a4', '#bc9860', '#8a6a3c', '#e8f4f8', '#ffffff', '#a0ccd8', '#f0d8a4'], poolTile: true, cap: ['#ff8a4a', '#ffc08a', '#c0501c'], hues: [['#58c4d8', '#3ca4bc', '#94e4ee', '#24788c'], ['#ffd860', '#e4b83c', '#fff0a4', '#a87c18']] },
  tower: { g: ['#6a5a5c', '#80706e', '#52444a', '#322a30', '#b8a498', '#dccabc', '#88766e', '#8c7c78'], win: true, lit: true, cap: ['#8c7c84', '#c4b4b8', '#443840'], hues: [['#b89a88', '#9a7e70', '#d4baa8', '#6e564c'], ['#8c98a4', '#707c8a', '#acb8c2', '#4c5662']] },
  store: { g: ['#4a5264', '#5c6478', '#383e50', '#20242e', '#8a94a8', '#c0c8d8', '#5e677a', '#5c6478'], hazardTop: true, brick: true, cap: ['#e0a820', '#ffdc6a', '#7a5a10'], hues: [['#5a7898', '#446080', '#7c9cba', '#2c405a'], ['#7c8494', '#626a7a', '#a0a8b6', '#424856']] },
  castle: { g: ['#5a88b8', '#74a4d0', '#446e9c', '#263e66', '#d0f0ff', '#ffffff', '#84bce4', '#8cc0e4'], brick: true, cap: ['#c4ecff', '#ffffff', '#4a80b4'], hues: [['#7ab0dc', '#5a90c0', '#a4d4f4', '#345c8c'], ['#8c9ce0', '#6c7cc4', '#b4c0f8', '#444e94']] },
};

Object.assign(SKINS, {
  jam: { g: ['#5c5a64', '#6e6c78', '#4a4852', '#2e2c36', '#74727e', '#9c9aa8', '#56545e', '#86848e'], win: true, cap: ['#7d7280', '#b9aeb8', '#3a2c34'], hues: [['#c8a890', '#a88870', '#e4c8b0', '#785c4c'], ['#98b0b8', '#7c949c', '#bcd0d4', '#546a74']] },
  mall: { g: ['#a88cac', '#bca0c0', '#8c7090', '#5c4464', '#f4ecf4', '#ffffff', '#c8b0cc', '#bca0c0'], poolTile: true, cap: ['#d85a88', '#ff9ac0', '#8c2c54'], hues: [['#e4d4e4', '#c8b4c8', '#fff4ff', '#947c98'], ['#c4d8e4', '#a4bccc', '#e8f4fc', '#6c8898']] },
  gym: { g: ['#3a3640', '#4a4652', '#2c2832', '#18161e', '#c8402c', '#ff7a5a', '#8a2418', '#54505c'], brick: true, cap: ['#d8a020', '#ffd86a', '#7a5a10'], hues: [['#6c5c64', '#584a52', '#887680', '#3a3038'], ['#5c6478', '#4a5264', '#78829a', '#30364a']] },
  site: { g: ['#a88460', '#c09c74', '#8c6c4c', '#5c4430', '#d8c0a0', '#f0dcc0', '#a88c6c', '#b0a498'], brick: true, cap: ['#e0a030', '#ffd070', '#8a5c14'], hues: [['#c86c50', '#a85440', '#e48c70', '#74382a'], ['#a8a098', '#8c847c', '#c4bcb4', '#605a54']] },
  club: { g: ['#2c2048', '#3c2c60', '#201636', '#100a1e', '#ff5ac8', '#ffa8e8', '#9c2c80', '#4a3870'], win: true, lit: true, cap: ['#5ac8e8', '#b0f0ff', '#1c5c74'], hues: [['#4a3474', '#38265c', '#64489a', '#22163c'], ['#6c2c5c', '#541f48', '#8c3c78', '#341030']] },
  beach: { g: ['#e0c080', '#f4d8a0', '#c8a464', '#946c3c', '#f8e4b0', '#fff8dc', '#d8b878', '#c8a878'], cap: ['#a8744c', '#d8a47c', '#6c4428'], brick: true, hues: [['#c8986c', '#a87c54', '#e4b88c', '#7c5434'], ['#58b4c8', '#4098ac', '#88d4e0', '#287084']] },
  port: { g: ['#6c7074', '#7c8084', '#585c60', '#383c40', '#8c9094', '#b4b8bc', '#6c7074', '#7c8084'], hazardTop: true, cap: ['#3c4450', '#6c7888', '#20242c'], brick: true, hues: [['#c8643c', '#a84c2c', '#e88860', '#74301a'], ['#3c84a8', '#2c6c8c', '#60a8c8', '#1a4860'], ['#c8a03c', '#a8842c', '#e8c464', '#74581a']] },
  villa: { grass: true, g: ['#8c6844', '#a47c54', '#745434', '#4c3420', '#5cac48', '#a0e078', '#3c7c30', '#b0a498'], brick: false, win: true, cap: ['#c86c50', '#f09c7c', '#80382a'], hues: [['#f4e8d4', '#d8c8ac', '#fffaf0', '#a8947c'], ['#e4d0c8', '#c8b0a8', '#f8e8e0', '#94807a']] },
});

function groundTile(up, left, right, below1, v, skin) {
  const [soil, hi, lo, edge, top, topHi, topLo, stone] = skin.g;
  const [c, g] = makeCanvas(TILE, TILE);
  const px = (x, y, w, h, col) => { g.fillStyle = col; g.fillRect(x, y, w, h); };
  px(0, 0, 16, 16, soil);
  for (let y = 0; y < 16; y++)
    for (let x = 0; x < 16; x++) {
      const n = hash2(x + v * 31, y + v * 17);
      if (n > 0.93) px(x, y, 2, 1, hi);
      else if (n < 0.06) px(x, y, 2, 1, lo);
    }
  if (v % 3 === 0) { px(4, 8, 5, 3, stone); px(4, 11, 5, 1, lo); px(5, 7, 3, 1, stone); }
  if (below1) { px(0, 0, 16, 3, lo); for (let x = v % 3; x < 16; x += 4) px(x, 3, 2, 1, lo); }
  if (up && skin.grass) {
    px(0, 0, 16, 6, top);
    px(0, 0, 16, 2, topHi);
    for (let x = 0; x < 16; x += 2) { const h = Math.floor(hash2(x, v) * 4); px(x, 6, 2, h, top); px(x, 5 + h, 2, 1, topLo); }
    if (v % 5 === 1) { px(4, 2, 2, 2, '#ffffff'); px(12, 3, 2, 2, '#ffe36b'); }
  } else if (up) {
    px(0, 0, 16, 9, top);
    px(0, 0, 16, 2, topHi);
    px(0, 7, 16, 2, topLo);
    px(0, 9, 16, 1, edge);
    px(v % 2 ? 0 : 8, 2, 1, 6, topLo);
    if (skin.hazardTop) for (let x = 0; x < 16; x += 8) { px(x, 2, 4, 2, '#ffd23c'); px(x + 4, 2, 4, 2, '#2a2430'); }
    if (skin.poolTile) for (let x = 0; x < 16; x += 4) px(x, 3, 1, 4, topLo);
    if (v % 5 === 1) { px(4, 3, 1, 3, topLo); px(5, 5, 2, 1, topLo); }
    if (skin === SKINS.panel && v % 7 === 2) { px(10, 7, 1, 2, '#6fae3e'); px(12, 6, 1, 3, '#8ccb4e'); px(13, 7, 1, 2, '#4f8a30'); }
  }
  if (left) px(0, up ? 1 : 0, 1, 16, edge);
  if (right) px(15, up ? 1 : 0, 1, 16, edge);
  return c;
}

function panelTile(hue, up, left, right, down, kind, v, skin) {
  const [c, g] = makeCanvas(TILE, TILE);
  const px = (x, y, w, h, col) => { g.fillStyle = col; g.fillRect(x, y, w, h); };
  const [base, dark, light, line] = skin.hues[hue];
  px(0, 0, 16, 16, base);
  for (let i = 0; i < 9; i++) px(Math.floor(hash2(i, v) * 16), Math.floor(hash2(v, i + 9) * 16), 1, 1, i % 2 ? dark : light);
  if (skin.brick) {
    for (const y of [0, 4, 8, 12]) { px(0, y, 16, 1, line); px(0, y + 1, 16, 1, light); for (let x = (y / 4) % 2 ? 3 : 11; x < 16; x += 8) px(x, y, 1, 4, line); }
  } else if (kind.seamX) { px(0, 0, 1, 16, line); px(1, 0, 1, 16, light); }
  if (!skin.brick && kind.seamY) { px(0, 0, 16, 1, line); px(0, 1, 16, 1, light); }
  if (kind.win && skin.win) {
    px(2, 3, 13, 12, line);
    px(3, 4, 11, 10, '#f6f1e4');
    px(4, 5, 4, 8, '#3d6d96');
    px(9, 5, 4, 8, '#3d6d96');
    px(4, 5, 4, 3, '#6fa9cc');
    px(9, 5, 4, 3, '#6fa9cc');
    if (v % 4 === 0) { px(9, 5, 2, 8, '#f2d6d0'); px(4, 5, 1, 8, '#f2d6d0'); }
    if (v % 4 === 1) { px(3, 12, 11, 3, '#b5542e'); px(4, 9, 3, 3, '#4f9a3c'); px(8, 10, 3, 2, '#6cc04e'); px(5, 9, 1, 1, '#ff5a6a'); px(9, 9, 1, 1, '#ffe36b'); }
    if (v % 4 === 2) { px(4, 9, 9, 1, '#f6f1e4'); px(4, 11, 9, 1, '#f6f1e4'); }
    if (skin.lit) for (const x of [4, 9]) { px(x, 5, 4, 8, v % 3 ? '#ffdf7a' : '#3a4258'); px(x, 5, 4, 2, v % 3 ? '#fff4c0' : '#4c566e'); }
    px(2, 15, 13, 1, light);
  }
  // Празна скоба от откраднат климатик
  if (kind.bracket && skin.win && !skin.lit) { px(3, 9, 10, 2, '#5a5560'); px(4, 11, 1, 3, '#5a5560'); px(11, 11, 1, 3, '#5a5560'); px(7, 3, 1, 6, '#2b2630'); px(8, 6, 1, 1, '#e8432f'); px(6, 4, 1, 2, '#3f8ad8'); }
  if (left) { px(0, 0, 1, 16, '#3a2c34'); px(1, 0, 1, 16, light); }
  if (right) { px(15, 0, 1, 16, '#3a2c34'); px(14, 0, 1, 16, dark); }
  if (down) { px(0, 14, 16, 1, dark); px(0, 15, 16, 1, '#3a2c34'); }
  if (up) {
    px(0, 0, 16, 7, skin.cap[0]);
    px(0, 0, 16, 2, skin.cap[1]);
    px(0, 6, 16, 1, skin.cap[2]);
    px((v * 5) % 12, 3, 3, 1, skin.cap[2]);
    if (left) px(0, 0, 1, 7, '#3a2c34');
    if (right) px(15, 0, 1, 7, '#3a2c34');
  }
  return c;
}

function crateTile() {
  const [c, g] = makeCanvas(TILE, TILE);
  const px = (x, y, w, h, col) => { g.fillStyle = col; g.fillRect(x, y, w, h); };
  px(0, 0, 16, 16, '#4a2c18');
  px(1, 1, 14, 14, '#c98f4e');
  for (const y of [5, 10]) px(1, y, 14, 1, '#7a4c26');
  for (const y of [1, 6, 11]) px(1, y, 14, 1, '#ebbd7c');
  px(1, 1, 3, 14, '#a86f38');
  px(12, 1, 3, 14, '#a86f38');
  px(1, 1, 3, 1, '#dca662');
  px(12, 1, 3, 1, '#dca662');
  for (const y of [2, 7, 12]) { px(2, y, 1, 1, '#4a2c18'); px(13, y, 1, 1, '#4a2c18'); }
  return c;
}
function iceTile(v) {
  const [c, g] = makeCanvas(TILE, TILE);
  const px = (x, y, w, h, col) => { g.fillStyle = col; g.fillRect(x, y, w, h); };
  px(0, 0, 16, 16, '#3c90c8');
  px(1, 1, 14, 14, '#8fd8f8');
  px(1, 1, 14, 2, '#f2fdff');
  px(1, 1, 2, 14, '#d2f4ff');
  px(13, 3, 2, 12, '#62b4e4');
  px(3, 13, 12, 2, '#62b4e4');
  for (let i = 0; i < 6; i++) px(4 + ((i + v) % 6), 11 - i, 2, 1, '#e6fbff');
  px(10, 5, 2, 1, '#ffffff');
  px(9, 9, 1, 3, '#c4eeff');
  return c;
}
function frozenTile() {
  const [c, g] = makeCanvas(TILE, TILE);
  const px = (x, y, w, h, col) => { g.fillStyle = col; g.fillRect(x, y, w, h); };
  px(0, 0, 16, 16, '#3d9ad4b0');
  px(0, 0, 16, 7, '#a8e6ff');
  px(0, 0, 16, 2, '#ffffff');
  px(0, 6, 16, 1, '#4aa4d8');
  px(3, 3, 5, 1, '#ffffff');
  px(11, 4, 3, 1, '#e8fbff');
  for (const [x, h] of [[2, 4], [6, 2], [10, 5], [13, 3]]) px(x, 7, 2, h, '#a8e6ff');
  return c;
}
function balconyTile(left, right) {
  const [c, g] = makeCanvas(TILE, TILE);
  const px = (x, y, w, h, col) => { g.fillStyle = col; g.fillRect(x, y, w, h); };
  px(0, 0, 16, 5, '#a89c96');
  px(0, 0, 16, 2, '#efe6da');
  px(0, 4, 16, 1, '#3a2c34');
  px(0, 5, 16, 5, '#4f94a8');
  for (let x = 1; x < 16; x += 3) px(x, 5, 1, 5, '#79c0cc');
  px(0, 10, 16, 1, '#2f5a6a');
  if (left) { px(0, 0, 1, 11, '#3a2c34'); }
  if (right) { px(15, 0, 1, 11, '#3a2c34'); }
  return c;
}
// Задна стена на изкопи и басейни
export const PITS = { panel: '#6b4636', village: '#6b4636', market: '#5c4c44', factory: '#5e2e50', train: '#1c1826', basement: '#36343e', aqua: '#4c9cb4', tower: '#4c3c40', store: '#30384a', castle: '#3c6494', jam: '#4a4450', mall: '#6c5474', gym: '#4c3c44', site: '#7c5c40', club: '#3a2058', beach: '#a88050', port: '#44505c', villa: '#6c5038' };
function pitTile(depth, v, theme) {
  const [c, g] = makeCanvas(TILE, TILE);
  const px = (x, y, w, h, col) => { g.fillStyle = col; g.fillRect(x, y, w, h); };
  const [base, dot] = [0, 0.12].map((k) => mixHex(mixHex(PITS[theme], '#ffffff', k), '#140e1a', Math.min(depth, 4) * (theme === 'aqua' ? 0.16 : 0.22)));
  px(0, 0, 16, 16, base);
  for (let i = 0; i < 7; i++) px(Math.floor(hash2(i, v + 3) * 15), Math.floor(hash2(v, i) * 16), 2, 1, dot);
  if (depth === 0) px(0, 0, 16, 2, mixHex(PITS[theme], '#ffffff', 0.2));
  return c;
}
// Лепкава стена от желе, пружиниращ под, метал и шипове
function jellyTile(l, r_, v) {
  const [c, g] = makeCanvas(TILE, TILE);
  const px = (x, y, w, h, col) => { g.fillStyle = col; g.fillRect(x, y, w, h); };
  px(0, 0, 16, 16, '#4cc060');
  for (let i = 0; i < 5; i++) { const x = Math.floor(hash2(i, v) * 13), y = Math.floor(hash2(v, i) * 13); px(x, y, 3, 3, '#84e88c'); px(x, y, 1, 1, '#ffffff'); }
  px(0, 0, 16, 1, '#6cd878');
  for (const [on, x, d] of [[l, 0, 1], [r_, 15, -1]]) if (on) { px(x, 0, 1, 16, '#1c6a30'); for (let y = 0; y < 16; y += 1) px(x + d, y, d > 0 ? 1 + ((y + v) % 5 > 2) : 1, 1, '#c8ffc8'); }
  return c;
}
export const BOUNCE = { village: ['#e8b838', '#ffe07a', '#a87818'], factory: ['#ff5a8a', '#ffb0c8', '#b82858'], aqua: ['#ff8a4a', '#ffd0a4', '#c04c18'] };
function bounceTile(theme, up, l, r_, v) {
  const [c, g] = makeCanvas(TILE, TILE), [base, hi, lo] = BOUNCE[theme] || BOUNCE.factory;
  const px = (x, y, w, h, col) => { g.fillStyle = col; g.fillRect(x, y, w, h); };
  px(0, 0, 16, 16, base);
  if (theme === 'village') {
    for (let i = 0; i < 16; i++) px(Math.floor(hash2(i, v) * 14), Math.floor(hash2(v, i) * 16), 3, 1, i % 2 ? hi : lo);
    px(0, 8, 16, 1, '#8a4a2c');
  } else {
    px(3, 5, 4, 3, hi);
    px(4, 5, 1, 1, '#fff');
    px(10, 10, 3, 3, hi);
    px(0, 13, 16, 3, lo);
  }
  if (up) { px(0, 0, 16, 3, hi); px(0, 3, 16, 1, '#ffffff'); px(0, 0, 16, 1, '#3a1c24'); }
  if (l) px(0, 0, 1, 16, '#3a1c24');
  if (r_) px(15, 0, 1, 16, '#3a1c24');
  return c;
}
function metalTile(v) {
  const [c, g] = makeCanvas(TILE, TILE);
  const px = (x, y, w, h, col) => { g.fillStyle = col; g.fillRect(x, y, w, h); };
  px(0, 0, 16, 16, '#7c8698');
  px(0, 0, 16, 2, '#d8e0ec');
  px(0, 14, 16, 2, '#4a5264');
  for (let i = 0; i < 4; i++) { px(2 + i * 4, 5, 2, 1, '#aab4c6'); px(i * 4, 9, 2, 1, '#aab4c6'); }
  px(0, 0, 1, 16, v % 2 ? '#4a5264' : '#7c8698');
  px(2, 3, 1, 1, '#2a2e3c');
  px(13, 3, 1, 1, '#2a2e3c');
  return c;
}
function spikeTile(theme) {
  const [c, g] = makeCanvas(TILE, TILE);
  const cold = theme === 'castle' || theme === 'store';
  const [a, b, d] = cold ? ['#ffffff', '#8fdcff', '#2a6fb0'] : theme === 'village' ? ['#c4e88a', '#4f9a3c', '#1f4a20'] : ['#ffffff', '#a8b0c0', '#3a3444'];
  for (let i = 0; i < 3; i++)
    for (let y = 0; y < 12; y++) {
      const w = 1 + Math.floor(y / 3.2), x = 2 + i * 5 + (i > 0);
      g.fillStyle = d; g.fillRect(x - (w >> 1) - 1, 4 + y, w + 2, 1);
      g.fillStyle = b; g.fillRect(x - (w >> 1), 4 + y, w, 1);
      g.fillStyle = a; g.fillRect(x - (w >> 1), 4 + y, 1, 1);
    }
  return c;
}
export const BACKS = { train: ['#1e1a2c', '#14101e', '#2a2438'], factory: ['#6c3c64', '#583050', '#7c4a74'], basement: ['#2c2a34', '#201e28', '#38363f'], store: ['#2c3448', '#222838', '#363f56'], castle: ['#3c5c94', '#30497a', '#4a6ca8'], tower: ['#54444c', '#443640', '#604e56'], aqua: ['#2a7c94', '#206478', '#3a90a8'], village: ['#5c4030', '#4a3224', '#6c4c3a'] };
function backTile(v, up, theme) {
  const [c, g] = makeCanvas(TILE, TILE);
  const px = (x, y, w, h, col) => { g.fillStyle = col; g.fillRect(x, y, w, h); };
  const [m, lo, hi] = BACKS[theme] || ['#4a3f58', '#3c3249', '#574b67'];
  px(0, 0, 16, 16, m);
  px(0, 0, 16, 1, lo);
  px(v % 2 ? 4 : 12, 0, 1, 8, lo);
  px(0, 8, 16, 1, lo);
  px(v % 2 ? 12 : 4, 8, 1, 8, lo);
  px(1, 2, 3, 1, hi);
  px(8, 10, 3, 1, hi);
  if (up) { px(0, 0, 16, 3, '#1c1626'); px(0, 3, 16, 2, lo); }
  return c;
}

Object.assign(BACKS, { jam: ['#4a4858', '#3c3a48', '#585668'], mall: ['#9c84a4', '#8c7494', '#ac94b4'], gym: ['#3a3038', '#2e262c', '#463a44'], site: ['#7c6858', '#6c5848', '#8c7868'], club: ['#201438', '#180e2a', '#2c1c4a'], beach: ['#8c6c50', '#7c5c40', '#9c7c60'], port: ['#48525c', '#3c464e', '#54606c'], villa: ['#a08c78', '#907c68', '#b09c88'] });
// Лента: ескалатор или пътека за бягане, стрелките текат по посоката
function beltTile(f, dir, up) {
  const [c, g] = makeCanvas(TILE, TILE), px = (x, y, w, h, k) => { g.fillStyle = k; g.fillRect(x, y, w, h); };
  px(0, 0, 16, 16, '#3a3f52'); px(0, 8, 16, 8, '#4a5068'); px(0, 13, 16, 1, '#2a2e3c'); px(6, 9, 4, 3, '#8a93a8');
  if (up) {
    px(0, 0, 16, 7, '#1e2230'); px(0, 0, 16, 1, '#8a93a8'); px(0, 7, 16, 1, '#ffd23c');
    for (let i = 0; i < 5; i++) { const x = (((dir > 0 ? f : 15 - f) + (dir > 0 ? i : 4 - i)) % 16 + 16) % 16; px(x, 1 + (i < 3 ? i : 4 - i), 2, 1, '#ffe36b'); px((x + 8) % 16, 1 + (i < 3 ? i : 4 - i), 2, 1, '#ffe36b'); }
    for (let x = f % 4; x < 16; x += 4) px(x, 6, 1, 1, '#5a6278');
  }
  return c;
}
// Дансинг: мига преди да изгасне, а изгасналата плочка личи като контур
export function drawDisco(g, w, ch, tx, ty, on, beat) {
  const X = tx * TILE, Y = ty * TILE, left = beat - (w.t % beat), cols = ch === '4' ? ['#ff5ac8', '#ffb0e8', '#9c2c80'] : ['#4bd4e8', '#b8f8ff', '#1c7c94'], put = (x, y, a, b, k) => { g.fillStyle = k; g.fillRect(X + x, Y + y, a, b); };
  if (!on) {
    const soon = left < 34 && left % 10 < 5;
    if (soon) put(1, 1, 14, 14, cols[0] + '60');
    put(0, 0, 16, 1, cols[2]); put(0, 15, 16, 1, cols[2]); put(0, 0, 1, 16, cols[2]); put(15, 0, 1, 16, cols[2]);
    return;
  }
  const blink = left < 34 && left % 10 < 5;
  put(0, 0, 16, 16, '#14121e'); put(1, 1, 14, 14, blink ? '#ffffff' : cols[0]); put(1, 1, 14, 3, cols[1]); put(1, 12, 14, 3, cols[2]); put(5, 6, 6, 4, cols[1]);
}

export function drawTile(g, w, ch, tx, ty) {
  const X = tx * TILE, Y = ty * TILE;
  const v = Math.floor(hash2(tx, ty) * 24), theme = w.def.theme, skin = SKINS[theme];
  if (ch === '{' || ch === '}') {
    const f = (w.t >> 1) % 16, up = OPEN(w.tile(tx, ty - 1));
    g.drawImage(cached(`belt${ch}${f}${+up}`, () => beltTile(f, ch === '}' ? 1 : -1, up)), X, Y);
  } else if (ch === '#') {
    const up = OPEN(w.tile(tx, ty - 1)), l = OPEN(w.tile(tx - 1, ty)), r = OPEN(w.tile(tx + 1, ty));
    const b1 = !up && OPEN(w.tile(tx, ty - 2)) && w.tile(tx, ty - 1) === '#';
    g.drawImage(cached(`g${theme}${+up}${+l}${+r}${+b1}${v}`, () => groundTile(up, l, r, b1, v, skin)), X, Y);
  } else if (ch === 'B') {
    const o = (a, b) => OPEN(w.tile(a, b));
    const up = o(tx, ty - 1), l = o(tx - 1, ty), r = o(tx + 1, ty), dn = o(tx, ty + 1);
    let x0 = tx, top = ty;
    while (w.tile(tx, top - 1) === 'B') top--;
    while (x0 > 0 && w.tile(x0 - 1, top) === 'B') x0--; // началото на покрива определя цвета на блока
    const k = tx - x0, hue = Math.floor(x0 * 0.37) % skin.hues.length;
    const inner = !up && !l && !r && !dn;
    const kind = { seamX: k % 3 === 0 && !l, seamY: ty % 2 === 0 && !up, win: inner && k % 3 === 1 && ty % 2 === 1, bracket: inner && k % 3 === 2 && ty % 2 === 1 && v % 4 === 0 };
    const id = `b${theme}${hue}${+up}${+l}${+r}${+dn}${+kind.seamX}${+kind.seamY}${+kind.win}${+kind.bracket}${v}`;
    g.drawImage(cached(id, () => panelTile(hue, up, l, r, dn, kind, v, skin)), X, Y);
  } else if (ch === 'X') g.drawImage(cached('crate', crateTile), X, Y);
  else if (ch === 'I') g.drawImage(cached('ice' + (v % 3), () => iceTile(v % 3)), X, Y);
  else if (ch === 'F') g.drawImage(cached('frozen', frozenTile), X, Y);
  else if (ch === '=') {
    const l = w.tile(tx - 1, ty) !== '=', r = w.tile(tx + 1, ty) !== '=';
    g.drawImage(cached(`bal${+l}${+r}`, () => balconyTile(l, r)), X, Y);
  } else if (ch === 'pit') {
    g.drawImage(cached(`pit${theme}${ty - w.gr}${v % 6}`, () => pitTile(ty - w.gr, v % 6, theme)), X, Y);
  } else if (ch === ':') {
    const up = w.tile(tx, ty - 1) === 'B';
    g.drawImage(cached(`bk${theme}${v % 2}${+up}`, () => backTile(v % 2, up, theme)), X, Y);
  } else if (ch === 'J') {
    const l = OPEN(w.tile(tx - 1, ty)), r = OPEN(w.tile(tx + 1, ty));
    g.drawImage(cached(`jel${+l}${+r}${v % 6}`, () => jellyTile(l, r, v % 6)), X, Y);
  } else if (ch === 'N') {
    const up = OPEN(w.tile(tx, ty - 1)), l = w.tile(tx - 1, ty) !== 'N', r = w.tile(tx + 1, ty) !== 'N';
    g.drawImage(cached(`bnc${theme}${+up}${+l}${+r}${v % 6}`, () => bounceTile(theme, up, l, r, v % 6)), X, Y);
  } else if (ch === 'm') {
    g.drawImage(cached('met' + (v % 2), () => metalTile(v)), X, Y);
    if (w.live.has(ty * w.tw + tx)) {
      g.fillStyle = w.t % 6 < 3 ? '#8ff0ff' : '#ffffff';
      for (let i = 0; i < 16; i += 2) g.fillRect(X + i, Y - 2 + ((w.t * 7 + i * 5 + tx * 3) % 5), 2, 1);
      g.fillRect(X, Y, 16, 1);
    }
  } else if (ch === '*') g.drawImage(cached('spk' + theme, () => spikeTile(theme)), X, Y);
  else if (ch === 'w' || ch === 'W' || ch === '<' || ch === '>' || ch === '^') {
    const top = w.tile(tx, ty - 1);
    g.fillStyle = '#2f8fd060';
    g.fillRect(X, Y, TILE, TILE);
    if (ch === 'W' && (v + (w.t >> 2)) % 7 === 0) {
      g.fillStyle = w.t % 4 < 2 ? '#ffe36b' : '#ffffff';
      const k = w.t % 11;
      for (const [a, b] of [[2, 6], [4, 4], [6, 7], [8, 5], [10, 8], [12, 6]]) g.fillRect(X + a, Y + ((b + k) % 14), 2, 2);
    }
    if ('<>^'.includes(ch)) {
      const k = (w.t * 2 + v * 5) % 16;
      g.fillStyle = '#d6f6ffa0';
      if (ch === '^') g.fillRect(X + (v % 12), Y + 15 - k, 2, 4);
      else g.fillRect(ch === '>' ? X + k - 3 : X + 13 - k, Y + 3 + (v % 9), 6, 1);
    }
    if (!'wW<>^'.includes(top) && !SOLID_TOP.includes(top)) {
      for (let i = 0; i < 16; i += 4) {
        const h = Math.round(Math.sin((X + i) * 0.12 + w.t * 0.09) * 1.2);
        g.fillStyle = '#d6f6ff';
        g.fillRect(X + i, Y + 1 + h, 4, 1);
        g.fillStyle = '#7fd0f5a0';
        g.fillRect(X + i, Y + 2 + h, 4, 2);
      }
    } else if ((v + (w.t >> 4)) % 13 === 0) {
      g.fillStyle = '#a8e4ff90';
      g.fillRect(X + (v % 10), Y + 6, 4, 1);
    }
  }
}
const SOLID_TOP = '#BFmNJ{}45';

// Наводнена зона: вода до ниво f.y върху всички празни клетки
export function drawFlood(g, w, f, cx, cy) {
  const x0 = Math.max(Math.floor(f.x0 / TILE), Math.floor(cx / TILE)), x1 = Math.min(f.x1 / TILE, Math.floor(cx / TILE) + 22);
  for (let tx = x0; tx < x1; tx++)
    for (let ty = Math.floor(f.y / TILE); ty <= Math.min(w.th - 1, Math.floor(cy / TILE) + 12); ty++) {
      if (!OPEN(w.tile(tx, ty)) || w.tile(tx, ty) === 'I') continue;
      const y = Math.max(ty * TILE, Math.round(f.y));
      g.fillStyle = '#2f8fd060';
      g.fillRect(tx * TILE, y, TILE, (ty + 1) * TILE - y);
      if (y > ty * TILE || Math.round(f.y) === ty * TILE)
        for (let i = 0; i < 16; i += 4) {
          g.fillStyle = '#d6f6ff';
          g.fillRect(tx * TILE + i, y + Math.round(Math.sin((tx * 16 + i) * 0.12 + w.t * 0.09) * 1.2), 4, 1);
        }
    }
}
// Покачващата се лютеница
export function drawSauce(g, w, cx, cy) {
  const y = Math.round(w.lava);
  if (y > cy + 184) return;
  for (let x = cx - (cx % 4); x < cx + 324; x += 4) {
    const h = Math.round(Math.sin(x * 0.07 + w.t * 0.06) * 2 + Math.sin(x * 0.19 - w.t * 0.04));
    g.fillStyle = '#ffb08a';
    g.fillRect(x, y + h - 1, 4, 2);
    g.fillStyle = '#e8432f';
    g.fillRect(x, y + h + 1, 4, 5);
    g.fillStyle = '#b8241a';
    g.fillRect(x, y + h + 6, 4, 200);
  }
  for (let i = 0; i < 14; i++) {
    const k = (w.t + i * 37) % 90, x = Math.floor(hash2(i, 5) * w.pw);
    g.fillStyle = '#ff7a4a';
    const s = k < 70 ? 2 + (k >> 5) : 6;
    if (k < 80) g.fillRect(x, y + 50 - k * 0.5, s, s);
  }
}
