// Карта на света и финални надписи.
import { VW, VH, hash2, makeCanvas, cached, mixHex } from '../core/gfx.js';
import { drawText } from '../core/font.js';
import { sfx, playMusic } from '../core/audio.js';
import { save } from '../core/save.js';
import { input } from '../core/input.js';
import { drawBackground } from '../art/backgrounds.js';
import { drawStoyan } from '../art/stoyan.js';
import { ART, acSprite, grannySprite } from '../art/objects.js';
import { freonSprite, chickenSprite, bearSprite, pigeonSprite, jarSprite, vacuumSprite, managerSprite, mosquitoSprite, cartGrannySprite } from '../art/foes.js';
import { martinSprite } from '../art/martin.js';
import { LEVELS } from '../levels/index.js';
import { INK, fmtTime } from './scenes.js';

const NODES = [[30, 112], [70, 84], [40, 50], [92, 36], [138, 60], [126, 104], [178, 116], [222, 88], [206, 46], [274, 40]];
const LANDS = ['#c9a878', '#6cb04a', '#e0b070', '#e89cc0', '#4a4a7c', '#6c6a74', '#54bcd4', '#b08878', '#7c8aa8', '#c8e8f8'];

function mapCanvas() {
  const [c, g] = makeCanvas(VW, 136);
  for (let y = 0; y < 136; y += 2)
    for (let x = 0; x < VW; x += 2) {
      const n = hash2(x, y), wob = Math.sin(x * 0.06) * 5 + Math.sin(y * 0.09 + x * 0.02) * 5;
      const edge = Math.min(x - 6, VW - 6 - x, y - 18, 134 - y) + wob;
      if (edge < 0) { g.fillStyle = edge > -3 ? '#d6f6ff' : n > 0.96 ? '#7cc8e8' : '#3c94c8'; g.fillRect(x, y, 2, 2); continue; }
      let best = 0, d0 = 1e9;
      NODES.forEach(([a, b], i) => { const d = Math.hypot(x - a, (y - b) * 1.2) + n * 9 + wob; if (d < d0) { d0 = d; best = i; } });
      g.fillStyle = edge < 4 ? '#f0dca4' : n > 0.9 ? mixHex(LANDS[best], '#ffffff', 0.25) : n < 0.1 ? mixHex(LANDS[best], '#1a1020', 0.18) : LANDS[best];
      g.fillRect(x, y, 2, 2);
    }
  for (let i = 0; i < 9; i++) {
    const [a, b] = NODES[i], [p, q] = NODES[i + 1], n = Math.round(Math.hypot(p - a, q - b) / 7);
    for (let k = 1; k < n; k++) { const x = Math.round(a + ((p - a) * k) / n), y = Math.round(b + ((q - b) * k) / n + Math.sin((k / n) * Math.PI) * 5); g.fillStyle = INK; g.fillRect(x - 2, y - 2, 5, 5); g.fillStyle = '#fff6d8'; g.fillRect(x - 1, y - 1, 3, 3); }
  }
  return c;
}
const ICONS = [() => grannySprite(0, 1), () => chickenSprite(0, 1, false), () => jarSprite(0), () => bearSprite(false, 0, 1), () => pigeonSprite(0, 1), () => martinSprite(2, 1), () => ART.umbrella(), () => managerSprite(0, 1), () => acSprite(), () => freonSprite(0, 1)];

export class MapScene {
  constructor(game, { at } = {}) {
    this.game = game;
    this.t = 0;
    this.i = Math.min(at ?? save.unlocked - 1, save.unlocked - 1);
    [this.x, this.y] = NODES[this.i];
    playMusic('title');
  }
  update() {
    this.t++;
    const p = input.pressed, [nx, ny] = NODES[this.i];
    this.x += (nx - this.x) * 0.2;
    this.y += (ny - this.y) * 0.2;
    const d = p.right || p.up ? 1 : p.left || p.down ? -1 : 0;
    if (d) {
      const to = this.i + d;
      if (to < 0 || to >= 10) return;
      if (to >= save.unlocked) return sfx('whiff');
      this.i = to;
      this.dir = NODES[to][0] < nx ? -1 : 1;
      sfx('move');
    }
    const tap = input.tap && (input.tap.y > 134 ? this.i : NODES.findIndex(([x, y]) => Math.abs(input.tap.x - x) < 14 && Math.abs(input.tap.y - y) < 13));
    if (tap >= 0 && tap !== null && tap !== this.i) {
      if (tap >= save.unlocked) return sfx('whiff');
      this.dir = NODES[tap][0] < nx ? -1 : 1;
      this.i = tap;
      return sfx('move');
    }
    if (p.jump || p.ok || p.shoot || tap === this.i) {
      sfx('ok');
      this.game.go('play', { level: this.i });
    } else if (p.pause) this.game.go('title');
  }
  draw(g) {
    const t = this.t;
    g.drawImage(cached('map', mapCanvas), 0, 0);
    g.fillStyle = INK;
    g.fillRect(0, 0, VW, 15);
    drawText(g, 'КЪМ КЛИМАТИКА', VW / 2, 4, { align: 'center', color: '#ffd23c' });
    NODES.forEach(([x, y], i) => {
      const open = i < save.unlocked, L = save.levels[i + 1], all = L && L.parts.every(Boolean);
      g.fillStyle = INK;
      g.fillRect(x - 9, y - 7, 18, 14);
      g.fillStyle = !open ? '#6a6474' : all ? '#ffd23c' : L ? '#4fae5a' : t % 30 < 15 ? '#ff7a4a' : '#e8432f';
      g.fillRect(x - 8, y - 6, 16, 12);
      drawText(g, open ? i + 1 : '?', x, y - 4, { align: 'center', color: '#fff', outline: INK });
    });
    drawStoyan(g, Math.abs(NODES[this.i][0] - this.x) > 3 ? 'run' : 'idle', t, Math.round(this.x), Math.round(this.y) - 8, { dir: this.dir || 1 });
    const D = LEVELS[this.i], L = save.levels[this.i + 1];
    g.fillStyle = INK;
    g.fillRect(0, 134, VW, 46);
    g.fillStyle = '#ffd23c';
    g.fillRect(0, 134, VW, 1);
    const ic = ICONS[this.i](), h = Math.min(38, ic.height), w = Math.round((ic.width * h) / ic.height);
    g.drawImage(ic, 32 - Math.round(w / 2), 176 - h, w, h);
    drawText(g, `${this.i + 1}. ${D.name}`, 70, 139, { color: '#ffe36b' });
    drawText(g, L ? 'НАЙ-ДОБРО ВРЕМЕ ' + fmtTime(L.time) : D.intro, 70, 152, { color: '#ffe9d0' });
    drawText(g, input.touch ? 'ДОКОСНИ ТУК ЗА ИГРА' : '←→ ИЗБОР  SPACE ИГРАЙ  P НАЗАД', 70, 166, { color: '#9a90b0' });
    if (L) for (let i = 0; i < 3; i++) { g.globalAlpha = L.parts[i] ? 1 : 0.2; g.drawImage(ART.part(i), 254 + i * 21, 147); g.globalAlpha = 1; }
  }
}

function plugSprite() {
  return cached('plug', () => {
    const [c, g] = makeCanvas(20, 34), r = (x, y, w, h, k) => { g.fillStyle = k; g.fillRect(x, y, w, h); };
    for (let i = 0; i < 24; i++) { const x = 7 + Math.round(Math.sin(i * 0.4) * 3); r(x, 10 + i, 6, 1, INK); r(x + 1, 10 + i, 4, 1, i % 6 < 2 ? '#ffd23c' : '#4a4358'); }
    r(3, 3, 13, 9, INK); r(4, 4, 11, 7, '#5a5468'); r(6, 6, 2, 2, '#ff4a3c'); r(11, 6, 2, 2, '#ff4a3c'); r(6, 0, 2, 4, '#d6dbe6'); r(11, 0, 2, 4, '#d6dbe6');
    return c;
  });
}
const PARADE = [
  ['БАБА С БАСТУН', (t) => grannySprite((t >> 4) % 2, -1)], ['БАБА С КОЛИЧКА', (t) => cartGrannySprite((t >> 4) % 2, -1, false)], ['КОКОШКА', (t) => chickenSprite((t >> 3) % 2, -1, false)],
  ['ЖЕЛИРАНО МЕЧЕ', () => bearSprite(false, 1, -1), 1], ['АГРЕСИВЕН ГЪЛЪБ', (t) => pigeonSprite((t >> 3) % 2, -1), 2], ['ЛЮТЕНИЦА', (t) => jarSprite(3 - ((t >> 3) % 4))],
  ['ЛЕТЯЩ ЧЕХЪЛ', (t) => ART.foeSlipper((t >> 2) % 4), 2], ['ЛУДА ПРАХОСМУКАЧКА', () => vacuumSprite(-1)], ['ДОМОУПРАВИТЕЛ', (t) => managerSprite((t >> 5) % 3, -1)], ['КАБЕЛ ЗМИЯ', () => plugSprite()],
  ['КОМАР', (t) => mosquitoSprite((t >> 1) % 2, -1), 2], ['МАРТИН ИНФОРМАТОРА', (t) => martinSprite(t % 160 < 80 ? 2 : 1, -1)], ['ФРЕОН', () => freonSprite(5, -1)], ['КЛИМАТИКЪТ', () => acSprite()],
];
const GAP = 124;

export class CreditsScene {
  constructor(game) {
    this.game = game;
    this.t = 0;
    playMusic('title');
    const st = save.stats, parts = Object.values(save.levels).reduce((n, l) => n + l.parts.filter(Boolean).length, 0);
    this.lines = [
      ['СТОЯН И ОТКРАДНАТИЯТ КЛИМАТИК', '#ffd23c'], [''], ['В ГЛАВНАТА РОЛЯ', '#9ad8ff'], ['СТОЯН КОЛЕВ'], [''], ['В РОЛЯТА НА ЗЛОДЕЯ', '#9ad8ff'], ['ФРЕОН (БЕШЕ МУ СТУДЕНО)'], [''],
      ['ИЗДАДЕ АДРЕСА', '#9ad8ff'], ['МАРТИН, ЗА ДВЕ БАНИЧКИ'], [''], ['ПОЧИНА НА СНИМКИТЕ', '#9ad8ff'], ['ЕДИН КЛИМАТИК'], [''], ['ТВОЯТ РЕЗУЛТАТ', '#9ad8ff'],
      ['ВРЕМЕ  ' + fmtTime(st.time)], ['ПАДАНИЯ И ПРЕГРЯВАНИЯ  ' + st.deaths], ['НАМЕРЕНИ ЧАСТИ  ' + parts + ' ОТ 30'], [parts === 30 ? 'ОТ ЧАСТИТЕ СТАВА НОВ КЛИМАТИК!' : 'С 30 ЧАСТИ СТАВА НОВ КЛИМАТИК...', '#8dff9a'],
      [''], ['НИТО ЕДНА БАБА НЕ Е ПОСТРАДАЛА'], ['ПРИ СЪЗДАВАНЕТО НА ТАЗИ ИГРА.'],
    ];
    this.len = Math.max(this.lines.length * 14 + 130, 0) / 0.2;
    this.end = Math.max(this.len, (PARADE.length * GAP + 380) / 0.9);
  }
  update() {
    const p = input.pressed;
    this.t += input.down.jump || input.down.right ? 4 : 1;
    if (this.t > this.end + 60 && (p.jump || p.ok || p.pause || p.shoot || input.tap)) this.game.go('title');
  }
  draw(g) {
    const t = this.t;
    drawBackground(g, 'panel', t * 0.5, 60, t);
    g.fillStyle = '#1a1020a8';
    g.fillRect(0, 0, VW, VH);
    if (t > this.end) {
      drawText(g, 'КРАЙ', VW / 2, 34, { scale: 5, align: 'center', color: '#ffd23c', outline: INK });
      drawStoyan(g, 'win', t, 160, 142, {});
      g.drawImage(freonSprite(5, -1), 196, 104);
      g.drawImage(martinSprite(3, 1), 88, 98);
      drawText(g, '„...А сега вентилатор ли да си взема?“', VW / 2, 156, { align: 'center', outline: INK });
      return;
    }
    this.lines.forEach(([s, c], i) => {
      const y = Math.round(112 + i * 14 - t * 0.2);
      if (s && y > -12 && y < 104) drawText(g, s, VW / 2, y, { align: 'center', color: c || '#ffffff', outline: INK });
    });
    g.fillStyle = INK;
    g.fillRect(0, 112, VW, 68);
    g.fillStyle = '#c9bda8';
    g.fillRect(0, 160, VW, 3);
    PARADE.forEach(([name, make, fly], i) => {
      const x = Math.round(VW + 60 + i * GAP - t * 0.9);
      if (x < -70 || x > VW + 70) return;
      const s = make(t);
      g.drawImage(s, x - (s.width >> 1), 161 - s.height - (fly === 2 ? 14 + Math.round(Math.sin(t * 0.1 + i) * 4) : fly ? Math.round(Math.abs(Math.sin(t * 0.09)) * 12) : 0));
      drawText(g, name, x, 167, { align: 'center', color: '#ffe36b' });
    });
  }
}
