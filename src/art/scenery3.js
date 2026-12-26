// Фонове и плочки за третия свят: Колумбия от летището до хасиендата.
import { hash2 } from '../core/gfx.js';
import { THEMES, LAYER_W, painter, skyOf, starSky, hotSky, hills } from './backgrounds.js';
import { SKINS, PITS, BACKS, BOUNCE } from './tiles.js';

Object.assign(SKINS, {
  aero: { g: ['#7c8898', '#909cac', '#687484', '#3c4454', '#d8e0ea', '#ffffff', '#a8b4c4', '#909cac'], poolTile: true, cap: ['#ffd23c', '#fff0a0', '#a87c18'], hues: [['#c4d0dc', '#a4b4c4', '#e4ecf4', '#6c7c90'], ['#88a8c8', '#6c8cac', '#acc8e0', '#446080']] },
  bogota: { g: ['#8a7468', '#a08a7c', '#705c52', '#463830', '#bca898', '#dccaba', '#948072', '#a89488'], win: true, cap: ['#b8502c', '#f0885a', '#78301a'], hues: [['#3c9cc0', '#2c80a4', '#74c4dc', '#1c5874'], ['#e8b030', '#cc9420', '#ffd870', '#8c6410'], ['#d85c74', '#b8445c', '#f48ca0', '#7c2838'], ['#5cac70', '#449058', '#8cd09c', '#2c6440']] },
  plaza: { g: ['#9c6c4c', '#b48460', '#80543a', '#503222', '#e0b888', '#fadcb0', '#b48c60', '#c09c7c'], win: true, cap: ['#2f8a5c', '#6cc894', '#1c5838'], hues: [['#f0c878', '#d8ac5c', '#ffe4a8', '#94703c'], ['#e88858', '#cc6c40', '#ffb08c', '#8c4424']] },
  avenida: { g: ['#50505c', '#62626e', '#404049', '#26262e', '#686874', '#92929e', '#4c4c58', '#7c7c88'], hazardTop: true, brick: true, cap: ['#c8302c', '#ff7a6a', '#7a1814'], hues: [['#b86c50', '#9c543c', '#d48c70', '#6c3424'], ['#8c5444', '#744234', '#a87060', '#482418']] },
  hotel: { g: ['#c89c7c', '#dcb494', '#ac8064', '#6c4c38', '#fff0dc', '#ffffff', '#e0c0a0', '#dcb494'], poolTile: true, win: true, cap: ['#e86a8c', '#ffaac0', '#983450'], hues: [['#ffd0b0', '#f0b490', '#fff0dc', '#b07c5c'], ['#a8dcd0', '#88c0b4', '#d0f4ec', '#548c80']] },
  andes: { grass: true, g: ['#6c6058', '#80746c', '#564c46', '#362e2a', '#6c9c58', '#a4cc84', '#487440', '#94908c'], win: true, cap: ['#f0ece4', '#ffffff', '#a8a49c'], hues: [['#e8e0d4', '#ccc4b8', '#fffaf0', '#8c8478'], ['#98a4a8', '#7c888c', '#bcc4c8', '#545c60']] },
  coffee: { grass: true, g: ['#7c3c24', '#985034', '#602c18', '#3c180c', '#4c9c3c', '#8cd468', '#306c28', '#a87058'], brick: true, cap: ['#d8a048', '#f8d080', '#8c6020'], hues: [['#c88c54', '#a87040', '#e4b080', '#704420'], ['#f0e0c0', '#d4c0a0', '#fff8e4', '#988060']] },
  jungle: { grass: true, g: ['#54402c', '#6c543a', '#40301f', '#241a10', '#2c8444', '#64c06c', '#18542c', '#6c7c5c'], brick: true, cap: ['#5c8c4c', '#94c47c', '#30542c'], hues: [['#8c8c74', '#707058', '#acac94', '#484834'], ['#74886c', '#5c7054', '#98ac8c', '#38482f']] },
  mine: { g: ['#4c4450', '#605864', '#3a343e', '#201c24', '#7c6c5c', '#a89480', '#564a40', '#34a070'], brick: true, cap: ['#8c6440', '#bc9068', '#4c3420'], hues: [['#6c5c54', '#584a44', '#887870', '#302824'], ['#4c6860', '#3c544e', '#688880', '#20342e']] },
  hacienda: { grass: true, g: ['#a4643c', '#bc7c50', '#884e2c', '#542c18', '#7cac3c', '#bce074', '#548028', '#c0a080'], win: true, cap: ['#c0482c', '#f48460', '#742414'], hues: [['#fff4e0', '#e4d4bc', '#ffffff', '#b09c80'], ['#f8d490', '#e0b870', '#fff0c4', '#a0804c']] },
});
Object.assign(PITS, { aero: '#5c6878', bogota: '#5c4a40', plaza: '#6c4830', avenida: '#3a3a44', hotel: '#a07858', andes: '#544a44', coffee: '#582a18', jungle: '#382a1c', mine: '#2c2630', hacienda: '#744428' });
Object.assign(BACKS, { aero: ['#64748c', '#54647c', '#788ca4'], bogota: ['#6c5044', '#5c4238', '#806054'], plaza: ['#8c5c40', '#7c4c34', '#a07050'], avenida: ['#403c48', '#34303c', '#504c5a'], hotel: ['#c49078', '#b48068', '#d8a88c'], andes: ['#6c6864', '#5c5854', '#807c78'], coffee: ['#6c4028', '#5a321e', '#805038'], jungle: ['#2c4430', '#223626', '#3a563e'], mine: ['#2c2630', '#221c26', '#3a323e'], hacienda: ['#b08464', '#9c7254', '#c49a78'] });
Object.assign(BOUNCE, { coffee: ['#8c3c24', '#d8785c', '#5a2010'], jungle: ['#e8484c', '#ffc8b8', '#94242c'], hotel: ['#4bb4e8', '#c8f2ff', '#1c6c9c'] });

function aeroBack() {
  const [c, px] = painter(256);
  px(0, 0, LAYER_W, 256, '#b8ccdc');
  for (let i = 0; i < 4; i++) {
    const x = i * 128;
    px(x + 6, 24, 116, 96, '#6c8098'); px(x + 9, 27, 110, 90, '#8cc4e8'); px(x + 9, 84, 110, 33, '#8c98a4'); px(x + 9, 74, 110, 10, '#7ca880');
    for (let k = 1; k < 4; k++) px(x + 9 + k * 27, 27, 2, 90, '#6c8098');
    if (i % 2) { px(x + 24, 78, 70, 11, '#f4f8fc'); px(x + 24, 84, 70, 2, '#ffd23c'); px(x + 24, 86, 70, 1, '#2f5ad8'); for (let k = 0; k < 12; k++) px(x + 22 + k, 62 + k * 1.4, 10 - k * 0.5, 2, '#d8302c'); for (let k = 0; k < 8; k++) px(x + 38 + k * 6, 80, 3, 3, '#4a6c94'); }
    px(x + 24, 138, 80, 40, '#1c2430'); for (let r = 0; r < 4; r++) { px(x + 28, 143 + r * 9, 34, 4, '#ffc62e'); px(x + 70, 143 + r * 9, 12, 4, '#ffc62e'); px(x + 88, 143 + r * 9, 12, 4, r === i ? '#ff5a4a' : '#5adc8c'); }
    px(x, 196, 128, 4, '#8ca4b8'); px(x + 60, 200, 6, 56, '#a0b4c8');
  }
  return c;
}
// Планината над града, с бялата църква на върха
function cityMountains() {
  const [c, px] = painter(110);
  for (let x = 0; x < LAYER_W; x++) { const t = (x / LAYER_W) * Math.PI * 2, h = 62 + Math.sin(t + 1) * 20 + Math.sin(t * 3) * 9 + Math.sin(t * 7) * 3; px(x, 110 - h, 1, h, '#5c8c6c'); px(x, 110 - h, 1, 2, '#88b48c'); for (let k = 0; k < 6; k++) if (hash2(x, k) > 0.7) px(x, 110 - h + 6 + k * 8, 2, 2, '#4c785c'); }
  px(18, 14, 16, 14, '#f8f4ec'); px(22, 4, 7, 10, '#f8f4ec'); px(24, 0, 3, 5, '#d8d0c4'); px(24, 18, 4, 10, '#8c7c74');
  return c;
}
function andeanTown(seed, tall) {
  return () => {
    const [c, px] = painter(120);
    const cols = [['#d8887c', '#b86c64'], ['#e0bc6c', '#c09c50'], ['#7cb0c4', '#6090a4'], ['#98bc88', '#7c9c70'], ['#e0d4c4', '#c0b4a4']];
    let x = 0, n = 0;
    while (x < LAYER_W) {
      const w = Math.min(LAYER_W - x, 40 + Math.floor(hash2(n, seed) * 26)), h = (tall ? 58 : 44) + Math.floor(hash2(n, seed + 1) * 24), y = 120 - h, [a, b] = cols[Math.floor(hash2(n, seed + 2) * 5)];
      px(x, y, w, h, a); px(x + w - 3, y, 3, h, b);
      px(x - 2, y - 5, w + 3, 6, '#b8603c'); for (let k = x - 2; k < x + w; k += 4) px(k, y - 5, 2, 5, '#d8845c');
      for (let k = x + 6; k < x + w - 9; k += 15) { px(k, y + 10, 8, 13, '#6c4030'); px(k + 1, y + 11, 6, 11, '#4a6478'); px(k - 2, y + 20, 12, 1, '#4a3024'); px(k - 2, y + 24, 12, 2, '#7c5038'); for (let s = 0; s < 12; s += 2) px(k - 2 + s, y + 20, 1, 5, '#4a3024'); if (hash2(k, n) > 0.5) { px(k - 1, y + 18, 3, 3, '#e84a5c'); px(k + 4, y + 18, 3, 3, '#ffd23c'); } }
      px(x + w / 2 - 5, 96, 10, 24, '#5c3c2c');
      x += w; n++;
    }
    return c;
  };
}
function fruitStalls() {
  const [c, px] = painter(110);
  for (let i = 0; i < 8; i++) {
    const x = i * 64, q = [['#2f9a5c', '#f8f0d8'], ['#e8a020', '#fff4d0'], ['#d8405c', '#ffe4dc'], ['#2f7ac0', '#e8f4fc']][i % 4], y = 32 + (i % 2) * 5;
    px(x + 4, y, 3, 78, '#8a5c3c'); px(x + 54, y, 3, 78, '#8a5c3c');
    for (let s = 0; s < 8; s++) { px(x + s * 7.5, y - 8, 7, 12, q[s % 2]); px(x + 1 + s * 7.5, y + 4, 5, 2, q[s % 2]); }
    px(x + 2, y + 36, 58, 30, '#a87044'); px(x + 2, y + 36, 58, 3, '#c89060');
    for (let r = 0; r < 3; r++) for (let k = 0; k < 9 - r; k++) px(x + 5 + r * 3 + k * 6, y + 31 - r * 5, 5, 5, [['#ff9a3c', '#ffc86c'], ['#ffe04a', '#fff4a0'], ['#e8402c', '#ff8a7a'], ['#8cc84a', '#c8f08c']][(i + r) % 4][k % 2]);
    for (let k = 0; k < 4; k++) px(x + 12 + k * 11, y + 6, 4, 8, '#ffe04a');
  }
  return c;
}
function avenidaNear() {
  const [c, px] = painter(130);
  for (let i = 0; i < 5; i++) { const x = i * 102 + 4, h = 80 + (i * 37) % 40, y = 130 - h; px(x, y, 74, h, i % 2 ? '#b8705c' : '#a05c4c'); px(x, y, 74, 3, '#d89480'); for (let j = y + 10; j < 124; j += 13) for (let k = 0; k < 5; k++) px(x + 6 + k * 13, j, 9, 7, hash2(j, k + i) > 0.7 ? '#ffe4a0' : '#6c8498'); px(x + 86, 40, 3, 90, '#5c5c68'); px(x + 78, 38, 16, 3, '#5c5c68'); }
  // Автобусна спирка
  for (const x of [190, 440]) { px(x, 88, 60, 5, '#c8302c'); px(x + 4, 93, 3, 37, '#8a93a8'); px(x + 52, 93, 3, 37, '#8a93a8'); px(x + 9, 98, 41, 24, '#a8c8d8'); }
  return c;
}
const palmTree = (px, x, y, h, leaf, hi) => {
  for (let i = 0; i < h; i++) px(x + Math.sin(i * 0.05) * 3, y + i, 3, 1, i % 5 ? '#a07c54' : '#7c5c3c');
  for (let k = 0; k < 7; k++) { const a = Math.PI + (k / 6) * Math.PI; for (let r = 0; r < 19; r++) px(x + 1 + Math.cos(a) * r, y + Math.sin(a) * r * 0.55 + r * r * 0.035, 3, 2, r % 4 ? leaf : hi); }
};
function hotelNear() {
  const [c, px] = painter(130);
  for (let i = 0; i < 2; i++) {
    const x = 20 + i * 256;
    px(x, 14, 130, 116, '#f8c8a8'); px(x - 4, 10, 138, 6, '#e86a8c');
    for (let r = 0; r < 4; r++) for (let k = 0; k < 4; k++) { px(x + 8 + k * 31, 24 + r * 27, 20, 18, '#7cb4c8'); px(x + 8 + k * 31, 24 + r * 27, 20, 3, '#fff4e4'); px(x + 5 + k * 31, 38 + r * 27, 26, 7, '#ffffff'); for (let s = 0; s < 26; s += 3) px(x + 5 + k * 31 + s, 39 + r * 27, 1, 5, '#d0a088'); }
    palmTree(px, x + 168, 46, 84, '#3c9450', '#6cc474'); palmTree(px, x + 214, 60, 70, '#348848', '#60b868');
  }
  return c;
}
function cablePeaks() {
  const [c, px] = painter(130);
  for (let x = 0; x < LAYER_W; x++) { const t = (x / LAYER_W) * Math.PI * 2, h = 70 + Math.abs(Math.sin(t * 2)) * 44 + Math.sin(t * 9) * 4, y = 130 - h; px(x, y, 1, h, '#5c7480'); px(x, y, 1, 10 + hash2(x, 1) * 7 * (h > 98 ? 1 : 0), h > 98 ? '#f4f8fc' : '#7c949c'); }
  for (let x = 0; x < LAYER_W; x += 128) px(x + 60, 70, 3, 60, '#3c4850');
  for (let x = 0; x < LAYER_W; x++) px(x, 72 + Math.sin(((x % 128) / 128) * Math.PI + Math.PI) * -7, 1, 1, '#2c343c');
  return c;
}
const cloudBand = () => { const [c, px] = painter(70); for (let i = 0; i < 16; i++) { const x = hash2(i, 61) * LAYER_W, y = 16 + hash2(i, 62) * 34, r = 14 + hash2(i, 63) * 18; for (let k = 0; k < 9; k++) { const w = r * (1.6 - Math.abs(k - 5) * 0.2); px(Math.max(0, x - w), y + k, Math.min(LAYER_W - Math.max(0, x - w), w * 2), 1, k < 3 ? '#ffffff' : '#dce8f0'); } } return c; };
function coffeeRows(px, h) {
  for (let r = 0; r < 5; r++) for (let x = (r % 2) * 9; x < LAYER_W; x += 18) { const y = h - 42 + r * 9; px(x, y, 12, 6, '#2c6c34'); px(x + 2, y - 2, 8, 3, '#4c9448'); if (hash2(x, r) > 0.4) px(x + 3 + (r % 3) * 2, y + 1, 2, 2, '#e8302c'); }
  for (const x of [70, 330]) { px(x, h - 84, 46, 28, '#fff4dc'); px(x - 4, h - 92, 54, 9, '#c0502c'); px(x + 8, h - 74, 9, 18, '#2f8a5c'); px(x + 26, h - 74, 10, 9, '#2f8a5c'); }
}
function jungleWall(seed, a, b, d) {
  return () => {
    const [c, px] = painter(190);
    for (let i = 0; i < 13; i++) { const x = i * 40 + hash2(i, seed) * 16, w = 7 + hash2(i, seed + 1) * 8; px(x, 0, w, 190, d); px(x + 1, 0, 2, 190, a); }
    for (let i = 0; i < 90; i++) { const x = hash2(i, seed + 3) * (LAYER_W - 30), y = i < 48 ? hash2(i, seed + 4) * 44 : 140 + hash2(i, seed + 4) * 34, r = 9 + hash2(i, seed + 5) * 12; for (let k = -5; k < 6; k++) { const w = r * (1 - Math.abs(k) / 7); px(Math.max(0, x + 14 - w), y + k, w * 2, 1, k < -1 ? b : a); } }
    for (let i = 0; i < 14; i++) { const x = 10 + i * 36, n = 40 + hash2(i, seed + 7) * 60; for (let k = 0; k < n; k++) px(x + Math.sin(k * 0.12 + i) * 3, 30 + k, 1, 1, b); }
    return c;
  };
}
function mineBack() {
  const [c, px] = painter(256);
  px(0, 0, LAYER_W, 256, '#28222c');
  for (let i = 0; i < 260; i++) px(hash2(i, 71) * (LAYER_W - 12), hash2(i, 72) * 252, 4 + hash2(i, 73) * 9, 3, i % 2 ? '#322a36' : '#201a24');
  for (let i = 0; i < 4; i++) { const x = i * 128 + 8; px(x, 0, 9, 256, '#5c4028'); px(x + 2, 0, 2, 256, '#7c5838'); px(x, 40, 128, 9, '#5c4028'); px(x, 40, 128, 2, '#7c5838'); px(x, 168, 128, 9, '#5c4028'); px(x + 60, 49, 1, 12, '#8a93a8'); px(x + 56, 61, 9, 9, '#ffe08a'); px(x + 58, 63, 5, 5, '#ffffff'); }
  for (let i = 0; i < 26; i++) { const x = hash2(i, 81) * 500, y = hash2(i, 82) * 240; px(x, y, 5, 8, '#1c8c5c'); px(x + 1, y - 2, 3, 3, '#5ce0a0'); px(x + 1, y + 1, 1, 4, '#a8ffd4'); }
  return c;
}
function haciendaNear() {
  const [c, px] = painter(130);
  for (let i = 0; i < 2; i++) {
    const x = 26 + i * 256;
    px(x, 46, 170, 84, '#fff4e0'); px(x - 6, 36, 182, 12, '#c0482c'); for (let k = x - 6; k < x + 176; k += 5) px(k, 36, 3, 11, '#e4704c');
    for (let k = 0; k < 5; k++) { const a = x + 8 + k * 33; px(a, 66, 24, 64, '#8c5c40'); for (let q = 0; q < 12; q++) px(a + 12 - q, 54 + q, q * 2, 1, '#8c5c40'); px(a + 5, 82, 14, 48, '#5c3424'); }
    px(x + 62, 8, 40, 30, '#fff4e0'); px(x + 58, 4, 48, 6, '#c0482c'); px(x + 74, 14, 16, 18, '#ffd23c'); px(x + 77, 17, 10, 4, '#c08a18');
    palmTree(px, x + 200, 40, 90, '#4c9c3c', '#84cc60');
  }
  return c;
}
Object.assign(THEMES, {
  aero: { sky: skyOf('#b8ccdc', '#b8ccdc'), ground: '#8ca4b8', layers: [{ make: aeroBack, fx: 0.4, fy: 0.4, y: 0, repY: true }] },
  bogota: { sky: skyOf('#5c94c4', '#98c0d8', '#d8e0dc', '#f4e4c8'), sun: [260, 10], ground: '#94786c', layers: [{ make: cityMountains, fx: 0.06, fy: 0.05, y: 24 }, { make: andeanTown(11, true), fx: 0.34, fy: 0.3, y: 66 }] },
  plaza: { sky: hotSky, sun: [60, 10], ground: '#c09468', layers: [{ make: cityMountains, fx: 0.06, fy: 0.05, y: 20 }, { make: andeanTown(23, false), fx: 0.18, fy: 0.15, y: 30 }, { make: fruitStalls, fx: 0.38, fy: 0.3, y: 84 }] },
  avenida: { sky: skyOf('#4c6ca8', '#a88cb0', '#f0a888', '#ffd498'), sun: [150, 34], ground: '#605c68', layers: [{ make: cityMountains, fx: 0.06, fy: 0.05, y: 22 }, { make: avenidaNear, fx: 0.36, fy: 0.3, y: 60 }] },
  hotel: { sky: skyOf('#2c94d4', '#7cccec', '#d0f0f0', '#fff0c8'), sun: [240, 12], ground: '#f0d0ac', layers: [{ make: hills(100, 44, 12, 4, '#6ca88c', '#98ccaa'), fx: 0.08, fy: 0.08, y: 50, shimmer: true }, { make: hotelNear, fx: 0.32, fy: 0.3, y: 62 }] },
  andes: { sky: skyOf('#3c78b4', '#7cb0d4', '#c0dce8', '#f0f4f4'), sun: [40, 12], ground: '#c8d8e0', layers: [{ make: cablePeaks, fx: 0.1, fy: 0.1, y: 40 }, { make: cloudBand, fx: 0.3, fy: 0.3, y: 104, auto: 0.35 }] },
  coffee: { sky: skyOf('#48a0dc', '#90d0ec', '#e0f0dc', '#fff0b8'), sun: [220, 12], ground: '#3c8c3c', layers: [{ make: hills(110, 60, 16, 1, '#78b080', '#a0d0a0'), fx: 0.08, fy: 0.08, y: 40, shimmer: true }, { make: hills(130, 74, 10, 5, '#54984c', '#84c06c', coffeeRows), fx: 0.32, fy: 0.3, y: 66 }] },
  jungle: { sky: skyOf('#2c6c54', '#4c9468', '#8cc484', '#d0e8a4'), ground: '#1c4c30', layers: [{ make: jungleWall(31, '#3c8058', '#5ca470', '#346c4c'), fx: 0.14, fy: 0.12, y: 0 }, { make: jungleWall(47, '#24603c', '#3c8450', '#1c4830'), fx: 0.38, fy: 0.3, y: 4 }] },
  mine: { sky: skyOf('#28222c', '#28222c'), ground: '#28222c', layers: [{ make: mineBack, fx: 0.4, fy: 0.4, y: 0, repY: true }] },
  hacienda: { sky: skyOf('#38387c', '#a05c8c', '#f08c6c', '#ffd080'), sun: [130, 40], ground: '#7cac3c', layers: [{ make: hills(100, 46, 14, 3, '#7c5c80', '#a47c94'), fx: 0.08, fy: 0.08, y: 60 }, { make: haciendaNear, fx: 0.32, fy: 0.3, y: 62 }] },
  night: { sky: starSky('#080818', '#14183c', '#28305c', '#48507c'), moon: [246, 14], ground: '#20243c', layers: [{ make: cloudBand, fx: 0.4, fy: 0.3, y: 120, auto: 2.4 }] },
});
