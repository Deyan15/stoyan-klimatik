// Истории: начална сцена и финал. Всяка е поредица от моменти {n: кадри, rate, start, step, draw}.
// rate(t) е скоростта на времето в момента: под 1, докато има текст за четене.
import { VW, VH, clamp, hash2 } from '../core/gfx.js';
import { drawText, wrapText } from '../core/font.js';
import { sfx, playMusic } from '../core/audio.js';
import { save, storeSave } from '../core/save.js';
import { input } from '../core/input.js';
import { drawBackground } from '../art/backgrounds.js';
import { drawPortrait } from '../art/portrait.js';
import { drawStoyan } from '../art/stoyan.js';
import { ART, acSprite, grannySprite } from '../art/objects.js';
import { freonSprite, drawScarf, chickenSprite, bearSprite, pigeonSprite, jarSprite, vacuumSprite, managerSprite, mosquitoSprite } from '../art/foes.js';
import { martinSprite, martinPortrait } from '../art/martin.js';
import { simonSprite, copSprite } from '../art/cast2.js';
import { dogSprite, gullSprite } from '../art/foes2.js';
import { speech } from '../game/entities.js';
import { INK, panelBox } from './scenes.js';

const FEET_Y = 146;
const AC_X = 62, AC_Y = 34;
export const slab = (g, x, y, w, h, c) => { g.fillStyle = c; g.fillRect(Math.round(x), Math.round(y), Math.round(w), Math.round(h)); };
export const ease = (k) => { k = clamp(k, 0, 1); return k * k * (3 - 2 * k); };
export const span = (t, a, b) => ease((t - a) / (b - a));

export function caption(g, text) {
  slab(g, 0, 158, VW, 22, INK);
  slab(g, 0, 157, VW, 1, '#ffd23c');
  const lines = wrapText(text, 300);
  lines.forEach((l, i) => drawText(g, l, VW / 2, (lines.length > 1 ? 160 : 165) + i * 10, { align: 'center', color: '#ffe9d0' }));
}
export function thermometer(g, x, y, temp) {
  slab(g, x - 2, y - 2, 46, 14, INK);
  slab(g, x - 1, y - 1, 44, 12, '#ffffff');
  const k = clamp((temp - 10) / 35, 0, 1);
  slab(g, x + 1, y + 1, 5, 8, '#c4ccda');
  slab(g, x + 1, y + 9 - Math.round(k * 8), 5, Math.round(k * 8), temp > 30 ? '#e8432f' : '#4bb4e8');
  drawText(g, Math.round(temp) + '°C', x + 10, y + 1, { color: temp > 30 ? '#c8281c' : '#1c4f86' });
}
// Всекидневната на Стоян
export function room(g, t, { ac = true, hole = false, door = true, sofa = true, temp = 18 } = {}) {
  slab(g, 0, 0, VW, 130, '#d8b88c');
  for (let x = 0; x < VW; x += 16) { slab(g, x, 0, 8, 130, '#e0c49a'); for (let y = 8; y < 126; y += 18) slab(g, x + 3, y + ((x >> 4) % 2) * 9, 3, 3, '#cfa878'); }
  slab(g, 0, 124, VW, 6, '#8a5a34');
  for (let y = 130; y < VH; y += 8) { slab(g, 0, y, VW, 8, '#b07844'); slab(g, 0, y, VW, 1, '#8f5a2c'); for (let x = (y % 16) * 3; x < VW; x += 58) slab(g, x, y, 1, 8, '#8f5a2c'); }
  // Прозорец
  slab(g, 196, 26, 66, 70, '#6a4a34');
  slab(g, 200, 30, 58, 62, '#ffd890');
  slab(g, 200, 30, 58, 24, '#ffb868');
  slab(g, 236, 36, 14, 14, '#fff6c8');
  for (let i = 0; i < 4; i++) { slab(g, 202 + i * 14, 66 + (i % 2) * 7, 11, 26, '#c09a88'); for (let k = 0; k < 3; k++) slab(g, 204 + i * 14, 76 + k * 5, 2, 2, '#7a5a5c'); }
  slab(g, 228, 30, 2, 62, '#6a4a34');
  slab(g, 192, 94, 74, 4, '#8a6448');
  slab(g, 190, 20, 12, 78, '#c85a4a');
  slab(g, 256, 20, 12, 78, '#c85a4a');
  slab(g, 186, 18, 86, 4, '#6a4a34');
  // Врата
  if (door) {
    slab(g, 280, 74, 32, 56, '#5a3820');
    slab(g, 283, 77, 26, 53, '#8a5a34');
    slab(g, 286, 81, 20, 18, '#74482a');
    slab(g, 286, 104, 20, 20, '#74482a');
    slab(g, 304, 102, 3, 3, '#ffd23c');
  } else {
    slab(g, 280, 74, 32, 56, '#3a2a2c');
    slab(g, 284, 78, 28, 52, '#ffd890');
    for (let i = 0; i < 6; i++) slab(g, 279 + (i % 2) * 3, 74 + i * 9, 5, 5, '#5a3820');
  }
  // Климатикът или празното му място
  if (ac || hole) slab(g, AC_X - 3, AC_Y - 2, 70, 30, '#f0dcb8');
  if (ac) {
    g.drawImage(acSprite(), AC_X, AC_Y);
    for (let i = 0; i < 9; i++) {
      const k = (t + i * 11) % 90;
      g.globalAlpha = 1 - k / 90;
      slab(g, AC_X + 6 + i * 6 + Math.sin(k * 0.1 + i) * 4, AC_Y + 25 + k * 0.7, 2, 2, i % 3 ? '#e8fbff' : '#ffffff');
      g.globalAlpha = 1;
    }
  } else if (hole) {
    slab(g, AC_X + 8, AC_Y + 4, 2, 2, '#4a3a34');
    slab(g, AC_X + 54, AC_Y + 4, 2, 2, '#4a3a34');
    for (let i = 0; i < 12; i++) { slab(g, AC_X + 30 + Math.sin(i * 0.5 + t * 0.08), AC_Y + 10 + i, 1, 1, '#c8281c'); slab(g, AC_X + 34 + Math.sin(i * 0.4 + t * 0.1), AC_Y + 10 + i, 1, 1, '#1c4f86'); }
  }
  thermometer(g, 144, 40, temp);
  if (sofa) {
    slab(g, 32, 100, 78, 44, INK);
    slab(g, 34, 102, 74, 24, '#3f7a6c');
    slab(g, 34, 102, 74, 3, '#62a894');
    slab(g, 34, 124, 74, 15, '#4f9080');
    for (const x of [30, 100]) { slab(g, x, 112, 12, 30, INK); slab(g, x + 1, 113, 10, 27, '#356a5e'); slab(g, x + 1, 113, 10, 3, '#62a894'); }
  }
}
export function heart(g, x, y, c = '#ff4a7c', s = 1) {
  slab(g, x, y, 2 * s, 2 * s, c); slab(g, x + 3 * s, y, 2 * s, 2 * s, c); slab(g, x, y + s, 5 * s, 2 * s, c); slab(g, x + s, y + 3 * s, 3 * s, s, c); slab(g, x + 2 * s, y + 4 * s, s, s, c);
}

export class Story {
  constructor(game, beats, at = 0) {
    this.game = game;
    this.beats = beats;
    this.i = at - 1;
    this.total = 0;
    this.next();
  }
  next() {
    this.i++;
    this.t = 0;
    this.part = 0;
    this.shown = 0;
    if (this.i >= this.beats.length) {
      this.i = this.beats.length - 1;
      this.t = this.beats[this.i].n;
      this.over = true;
      this.finish();
    } else if (this.beats[this.i].start) this.beats[this.i].start.call(this);
  }
  update() {
    this.total++;
    if (this.over) return;
    const p = input.pressed, b = this.beats[this.i];
    this.shown++;
    if (this.canSkip && this.total > 20) {
      const tap = input.tap;
      if (p.pause || (tap && tap.x > 230 && tap.y < 28)) {
        sfx('ok');
        this.over = true;
        this.finish();
        return;
      }
      if (this.shown > 15 && (p.jump || p.ok || p.shoot || tap)) {
        sfx('move');
        this.next();
        return;
      }
    }
    this.part += b.rate ? b.rate(this.t) : 1;
    if (this.part < 1) return;
    this.part -= 1;
    this.t++;
    if (b.step) b.step.call(this, this.t);
    if (this.t >= b.n) this.next();
  }
  draw(g) {
    this.beats[this.i].draw.call(this, g, this.t);
    if (!this.canSkip || this.beats[this.i].clean) return;
    drawText(g, input.touch ? 'ДОКОСНИ: НАПРЕД' : 'SPACE: НАПРЕД', 6, 5, { color: '#ffffff', outline: INK });
    panelBox(g, 238, 4, 78, 15);
    drawText(g, input.touch ? 'ПРОПУСНИ' : 'P: ПРОПУСНИ', 277, 7, { align: 'center', color: '#ffe36b' });
  }
}

// --- Начало
export const shakeAt = (g, v, f) => {
  g.save();
  if (save.settings.shake) g.translate(Math.round((Math.random() - 0.5) * v), Math.round((Math.random() - 0.5) * v));
  f();
  g.restore();
};
const INTRO = [
  { n: 150, rate: () => 0.42, start() { playMusic('home'); }, draw(g, t) {
    drawBackground(g, 'panel', t * 0.5, 60, t);
    panelBox(g, 92, 40, 136, 46, '#c8402c');
    drawText(g, Math.min(42, 20 + (t >> 1)) + '°C', VW / 2, 50, { scale: 3, align: 'center', color: '#ffe36b', outline: INK });
    caption(g, 'ЛЯТО В ПАНЕЛНИЯ КВАРТАЛ. НЯМА КЪДЕ ДА СЕ СКРИЕШ.');
  } },
  { n: 210, rate: () => 0.6, draw(g, t) {
    room(g, t);
    drawStoyan(g, 'sit', t, 72, 138, {});
    for (let i = 0; i < 3; i++) { const k = (t + i * 40) % 120; if (t > 40) heart(g, 80 + i * 6 + Math.sin(k * 0.08) * 4, 94 - k * 0.4); }
    panelBox(g, 122, 62, 64, 64, '#6fb0cc');
    drawPortrait(g, 'happy', 122, 62, { t });
    caption(g, 'СТОЯН КОЛЕВ И НЕГОВИЯТ КЛИМАТИК. ЛЮБОВ.');
  } },
  { n: 330, rate: () => 0.27, start() { playMusic('basement'); }, step(t) { if (t % 110 === 20) sfx('move'); }, draw(g, t) {
    drawBackground(g, 'tower', 40, 20, t);
    slab(g, 0, 0, VW, VH, '#1a102070');
    slab(g, 0, 146, VW, 40, '#54424a');
    g.drawImage(martinSprite(2, 1), 60, 101 + (t % 40 < 20 ? 0 : 1));
    panelBox(g, 214, 60, 64, 64, '#4a5a6c');
    g.drawImage(martinPortrait('sly'), 214, 60);
    const L = ['АЛО, ФРЕОН? МАРТИН СЪМ.', 'ИМА ЕДИН С ЧЕРНИ ОЧИЛА...', 'БЛОК 42, ПЕТИЯ ЕТАЖ!'];
    speech(g, L[Math.min(2, Math.floor(t / 110))], 96, 92);
    caption(g, t < 110 ? 'В СЪЩОТО ВРЕМЕ, ДВА ЕТАЖА ПО-ДОЛУ...' : t < 220 ? 'МАРТИН ИНФОРМАТОРА. ЗНАЕ ВСИЧКО ЗА ВСИЧКИ.' : 'И КАЗВА ВСИЧКО НА ВСИЧКИ. ЗА ДВЕ БАНИЧКИ.');
  } },
  { n: 300, rate: (t) => (t < 80 ? 0.6 : t < 135 ? 0.28 : t < 210 ? 0.4 : 0.6), start() { playMusic('store'); }, step(t) { if (t === 130) sfx('crate'); if (t === 170) sfx('meow'); }, draw(g, t) {
    const down = span(t, 10, 80), over = span(t, 80, 125), back = span(t, 165, 220), up = span(t, 220, 285), got = t > 135;
    room(g, t, { ac: !got, hole: got, temp: got ? 18 + (t - 135) * 0.06 : 18 });
    drawStoyan(g, 'sit', 0, 72, 138, {});
    for (let i = 0; i < 3; i++) drawText(g, 'Z', 84 + i * 7, 92 - i * 7 - ((t >> 3) % 3), { color: '#ffffff', outline: INK });
    const x = 228 - over * 96 + back * 96, y = -30 + down * 82 - up * 120;
    drawScarf(g, x, y + 4, x + (228 - x) * 0.6, -14, t, 2);
    if (got) g.drawImage(acSprite(), Math.round(x - 54), Math.round(y + 14));
    g.drawImage(freonSprite(got ? 5 : 2, got && t > 165 ? 1 : -1), Math.round(x - 22), Math.round(y));
    if (t > 80 && t < 210) speech(g, got ? 'И ТОПЛИ! МОЙ Е!' : 'БРРР... СТУДЕНО МИ Е...', 200, 116);
    caption(g, 'ФРЕОН. ЕДИНСТВЕНИЯТ КОТАРАК, НА КОГОТО ПРЕЗ АВГУСТ МУ Е СТУДЕНО.');
  } },
  { n: 190, rate: () => 0.42, start() { playMusic('train'); }, step(t) { if (t % 34 === 1) sfx('jump'); }, draw(g, t) {
    drawBackground(g, 'panel', t * 2.4, 40, t);
    for (let i = 0; i < 6; i++) { const x = i * 90 - ((t * 3) % 90); slab(g, x, 122, 74, 60, INK); slab(g, x + 1, 123, 72, 60, '#b89a88'); slab(g, x + 1, 123, 72, 4, '#7d7280'); for (let k = 0; k < 4; k++) slab(g, x + 8 + k * 16, 136, 9, 11, '#5a86a8'); }
    const x = 40 + t * 1.1, y = 84 - Math.abs(Math.sin(t * 0.09)) * 26;
    drawScarf(g, x + 10, y + 20, x - 40, y + 12, t);
    g.drawImage(freonSprite((t >> 2) % 2, 1), Math.round(x), Math.round(y));
    g.drawImage(acSprite(), Math.round(x - 14), Math.round(y - 20));
    caption(g, 'ТАКА ИЗЧЕЗНА ЕДИН КЛИМАТИК. ЗАЕДНО С НЕГО ИЗЧЕЗНА И ТЪРПЕНИЕТО.');
  } },
  { n: 330, rate: (t) => (t < 100 ? 0.45 : 0.8), start() { playMusic(''); }, step(t) { if (t === 90 || t === 150) sfx('grumble'); if (t === 200) sfx('roar'); }, draw(g, t) {
    const mood = t < 90 ? 'calm' : t < 200 ? 'angry' : 'furious', red = clamp((t - 60) / 140, 0, 1);
    shakeAt(g, t > 200 ? 7 : red * 3, () => {
      slab(g, -8, -8, VW + 16, VH + 16, t > 200 ? (t % 8 < 4 ? '#c8402c' : '#e86a30') : '#d8b88c');
      const X = 64, Y = -6;
      drawPortrait(g, mood, X, Y, { t, red, scale: 3 });
      // Празната стена се отразява в очилата
      if (mood !== 'furious') for (const lx of [16, 37]) {
        const x = X + lx * 3, y = Y + 23 * 3;
        slab(g, x, y, 33, 27, '#8a7458');
        slab(g, x + 5, y + 5, 23, 10, '#d8c49c');
        slab(g, x + 15, y + 8, 1, 10 + Math.sin(t * 0.1) * 2, '#c8281c');
        slab(g, x + 18, y + 8, 1, 8, '#1c4f86');
        slab(g, x, y + 24, 33, 3, '#5a4a3c');
      }
    });
    if (t > 200) drawText(g, 'КЛИМАТИКЪТ МИ!!!', VW / 2, 142, { scale: 2, align: 'center', color: '#ffe36b', outline: INK });
    else caption(g, t < 100 ? 'ТИШИНА. НИЩО НЕ ДУХА.' : '...');
  } },
  { n: 230, rate: (t) => (t < 55 ? 0.7 : t < 140 ? 0.34 : 0.6), start() { playMusic('panel'); }, step(t) { if (t === 60) sfx('mode'); if (t === 150) { sfx('crash'); sfx('punch'); } }, draw(g, t) {
    const out = t >= 150;
    shakeAt(g, out ? Math.max(0, 9 - (t - 150) * 0.2) : 0, () => {
      room(g, t, { ac: false, hole: true, door: !out, temp: 26 + t * 0.07 });
      slab(g, 146, 130, 30, 3, '#6a4a34'); slab(g, 150, 133, 3, 12, '#6a4a34'); slab(g, 169, 133, 3, 12, '#6a4a34');
      if (t < 56) { slab(g, 157, 122, 5, 8, INK); slab(g, 158, 123, 3, 2, '#59d4ff'); }
      const x = t < 45 ? 86 + t * 1.2 : t < 100 ? 140 : 140 + (t - 100) * 3.2;
      if (x < 340) drawStoyan(g, t < 45 ? 'run' : t < 60 ? 'punch' : t < 100 ? 'shoot' : 'run', t, x, FEET_Y, { heat: 3, hot: t > 75 });
      if (out) for (let i = 0; i < 16; i++) { const k = t - 150; slab(g, 292 + (hash2(i, 1) - 0.6) * k * 3.4, 100 + (hash2(i, 2) - 0.7) * k * 3 + k * k * 0.035, 6, 4 + (i % 3) * 3, i % 2 ? '#8a5a34' : '#74482a'); }
    });
    if (t > 55 && t < 140) speech(g, 'ДИСТАНЦИОННОТО Е У МЕН!', 146, 104);
    caption(g, 'ЩЕ СИ ГО ВЪРНЕ. А КОЙТО Е ИЗДАЛ АДРЕСА, ДА МУ МИСЛИ.');
  } },
];

export class IntroScene extends Story {
  constructor(game, { back, part = 0 } = {}) {
    super(game, INTRO, part);
    this.canSkip = true;
    this.back = back;
  }
  finish() {
    save.seenIntro = true;
    storeSave();
    this.game.go(this.back || 'play', this.back ? {} : { level: 0 });
  }
}

// --- Финал
const LIKES_AT = 900;
const likesAt = (t) => Math.min(10000, Math.floor(10000 * Math.pow(clamp(t / LIKES_AT, 0, 1), 2.6)));
const COMMENTS = [
  [40, 'баба_Пена', 'Облечи се, ще настинеш!'], [110, 'кокошка_91', 'Ко. Ко-ко. Ко!'], [180, 'домоуправител', 'Дължиш 14 лв. за асансьор.'],
  [250, 'желе_мече', 'аз съм се разделил на две от вълнение'], [330, 'мартин_инфо', 'Аз нищо не съм казал!'], [400, 'гълъб_паша', 'Утре минавам над колата ти.'],
  [470, 'Лютеница', 'Люта съм, но справедлива'], [540, 'прахосмукачка', 'всмуках един лайк'], [610, 'комар_XXL', 'Вкусен си. Лайк!'], [680, 'фреон_истински', 'Мърр. Топло ми е. Обичам те.'],
  [760, 'кокошка_91', '10 000 ЛАЙКА И ГО ЧУПИШ!'], [810, 'баба_Пена', 'Чупи, баба!'], [850, 'мартин_инфо', 'Знам кой ще го счупи...'],
];
function faceOf(name) {
  const m = { 'баба_Пена': () => grannySprite(0, 1), 'кокошка_91': () => chickenSprite(0, 1, false), 'домоуправител': () => managerSprite(0, 1), 'желе_мече': () => bearSprite(true, 0, 1), 'мартин_инфо': () => martinSprite(0, 1), 'гълъб_паша': () => pigeonSprite(1, 1), 'Лютеница': () => jarSprite(0), 'прахосмукачка': () => vacuumSprite(1), 'комар_XXL': () => mosquitoSprite(1, 1), 'фреон_истински': () => freonSprite(5, 1), 'симон_бизнес': () => simonSprite(3, 1), 'полицай_Петров': () => copSprite(0, 1), 'чихуахуа': () => dogSprite(0, 1), 'гларус_варна': () => gullSprite(0, 1) };
  return m[name]();
}
export function live(g, t, likes, mood, { comments = COMMENTS, guest } = {}) {
  slab(g, 0, 0, VW, VH, '#17132a');
  slab(g, 6, 6, 176, 168, '#d8b88c');
  for (let x = 6; x < 182; x += 22) slab(g, x, 6, 11, 168, '#e0c49a');
  g.drawImage(acSprite(), 62, 12);
  if (guest) guest();
  else drawPortrait(g, mood, 30, 46, { t, scale: 2 });
  slab(g, 10, 10, 46, 12, '#e8222c');
  drawText(g, 'НА ЖИВО', 13, 12, { color: '#ffffff' });
  const n = likes >= 10000 ? 0 : 14;
  for (let i = 0; i < n; i++) { const k = (t * 1.6 + i * 23) % 130; g.globalAlpha = 1 - k / 130; heart(g, 162 + Math.sin(k * 0.07 + i) * 10, 168 - k, ['#ff4a7c', '#ffd23c', '#4bb4e8', '#8dff9a'][i % 4], 1 + (i % 3 === 0 ? 1 : 0)); g.globalAlpha = 1; }
  slab(g, 6, 152, 176, 22, '#17132ac0');
  heart(g, 12, 158, '#ff4a7c', 2);
  drawText(g, String(likes).replace(/(\d)(\d{3})$/, '$1 $2'), 28, 156, { scale: 2, color: '#ffffff', outline: INK });
  drawText(g, 'КЛИПКЛОП', 252, 8, { align: 'center', color: '#8dff9a' });
  drawText(g, 'стоян_без_тениска', 252, 20, { align: 'center', color: '#b8b0d0' });
  let y = 172;
  for (const [at, who, text] of [...comments].reverse()) {
    if (at > t) continue;
    const lines = wrapText(text, 104), h = 12 + lines.length * 10;
    y -= h + 3;
    if (y < 30) break;
    const big = text.startsWith('10 000');
    slab(g, 188, y, 128, h, big ? '#c8402c' : '#2c2648');
    const s = faceOf(who), k = Math.min(1, 16 / Math.max(s.width, s.height));
    g.drawImage(s, 190, y + 2, Math.round(s.width * k), Math.round(s.height * k));
    drawText(g, who, 208, y + 2, { color: '#ffd23c' });
    lines.forEach((l, i) => drawText(g, l, 208, y + 12 + i * 10, { color: '#ffffff' }));
  }
}
function pickaxe(g, x, y, down) {
  const bar = (a, b, w, h, c) => { slab(g, a - 1, b - 1, w + 2, h + 2, INK); slab(g, a, b, w, h, c); };
  if (down) { bar(x, y, 26, 3, '#a86f38'); bar(x + 23, y - 9, 4, 22, '#8a93a8'); } else { bar(x, y - 26, 3, 26, '#a86f38'); bar(x - 10, y - 29, 23, 4, '#8a93a8'); }
}
function brokenAc(g, x, y, hits) {
  g.drawImage(acSprite(), x, y);
  for (let i = 0; i < hits * 5; i++) {
    let cx = x + 6 + hash2(i, 7) * 52, cy = y + 3 + hash2(i, 8) * 16;
    for (let k = 0; k < 4 + hits; k++) { slab(g, cx, cy, 2, 1, k % 2 ? '#1a1020' : '#4a4f60'); cx = clamp(cx + hash2(i, k + 20) * 4 - 1, x + 2, x + 60); cy = clamp(cy + hash2(k, i + 30) * 4 - 2, y + 2, y + 20); }
  }
}
const FINALE = [
  { n: 280, rate: () => 0.6, start() { playMusic('love'); }, draw(g, t) {
    drawBackground(g, 'castle', 60, 70, t);
    slab(g, 0, 146, VW, 40, '#5a88b8'); slab(g, 0, 146, VW, 3, '#ffffff');
    const x = Math.min(118, 20 + t * 1.6), near = x >= 118;
    drawStoyan(g, near ? 'hug' : 'run', t, x, FEET_Y, {});
    g.drawImage(acSprite(), 122, 120);
    if (near) for (let i = 0; i < 8; i++) { const k = (t + i * 17) % 110; g.globalAlpha = 1 - k / 110; heart(g, 100 + i * 11 + Math.sin(k * 0.06 + i) * 6, 112 - k * 0.7, i % 2 ? '#ff4a7c' : '#ff9ab8', 1 + (i % 3 === 0 ? 1 : 0)); g.globalAlpha = 1; }
    g.drawImage(freonSprite(0, -1), 246 + (t % 4 < 2 ? 1 : 0), 108);
    if (near) speech(g, 'МИЛИЧЪК! ДОБРЕ ЛИ СИ?', 118, 104);
    caption(g, 'СЛЕД ДЕСЕТ СВЯТА И ЕДИН ИНФОРМАТОР.');
  } },
  { n: 340, rate: () => 0.42, step(t) { if (t === 90) sfx('ok'); if (t === 170) sfx('ok'); if (t === 220) sfx('meow'); }, draw(g, t) {
    drawBackground(g, 'castle', 60, 70, t);
    slab(g, 0, 146, VW, 40, '#5a88b8'); slab(g, 0, 146, VW, 3, '#ffffff');
    g.drawImage(acSprite(), 40, 120);
    const x = Math.min(214, 118 + t * 1.6), warm = t > 90;
    g.drawImage(freonSprite(warm ? 5 : 0, -1), 246 + (warm ? 0 : t % 4 < 2 ? 1 : 0), 108);
    if (warm) for (let i = 0; i < 5; i++) for (let j = 0; j < 4; j++) slab(g, 255 + i * 5, 129 + j * 5, 5, 5, (i + j) % 2 ? '#c8402c' : '#ffe9d0');
    if (t > 170) { slab(g, 252, 134, 10, 13, INK); slab(g, 253, 135, 8, 11, '#ff6a3c'); slab(g, 256, 132, 3, 3, '#8f2c1c'); }
    drawStoyan(g, t < 60 ? 'walk' : t < 180 ? 'hug' : 'idle', t, x, FEET_Y, {});
    speech(g, t < 100 ? 'ЕТО ТИ ОДЕЯЛО.' : t < 200 ? 'И ТЕРМОФОР.' : 'МЪРРР... ТОПЛО МИ Е!', t < 200 ? 200 : 236, 104);
    if (t > 200) for (let i = 0; i < 3; i++) { const k = (t + i * 30) % 90; heart(g, 262 + i * 8, 100 - k * 0.4); }
    caption(g, 'НЕ БИЛ ЛОШ. ПРОСТО МУ БИЛО СТУДЕНО.');
  } },
  { n: 300, rate: () => 0.5, start() { playMusic('home'); }, step(t) { if ([70, 95, 120].includes(t)) sfx('punch'); if (t === 130) sfx('power'); }, draw(g, t) {
    const up = span(t, 10, 60), on = t > 125;
    room(g, t, { ac: on, hole: true, temp: on ? Math.max(18, 40 - (t - 125) * 0.3) : 40 });
    if (!on) g.drawImage(acSprite(), AC_X, Math.round(120 - up * (120 - AC_Y) + ([70, 95, 120].some((k) => t >= k && t < k + 4) ? 2 : 0)));
    if (t < 150) { slab(g, 88, 136, 24, 10, '#6a4a34'); drawStoyan(g, t > 66 && t < 125 ? 'punch' : 'win', t > 66 ? (t - 70) % 25 : t, 100, 136 - Math.round(up * 6), {}); } else drawStoyan(g, 'sit', t, 72, 138, {});
    caption(g, on ? 'ВСИЧКО СИ Е НА МЯСТОТО. ВРЕМЕ Е ДА СЕ ПОХВАЛИ ПРЕД ХОРАТА.' : 'ВКЪЩИ. ТРИ УДАРА И Е ГОТОВО.');
  } },
  { n: LIKES_AT, rate: () => 0.55, step(t) { if (t % 26 === 0) sfx('coin'); if (t === 760) sfx('warn'); }, draw(g, t) { live(g, t, likesAt(t), t > 780 ? 'shocked' : t % 200 < 150 ? 'happy' : 'calm'); } },
  { n: 330, rate: () => 0.75, start() { playMusic(''); sfx('life'); }, step(t) { if ([120, 180, 240].includes(t)) sfx('move'); }, draw(g, t) {
    live(g, LIKES_AT + 1, 10000, t < 150 ? 'shocked' : t < 260 ? 'calm' : 'angry');
    if (t > 60) { panelBox(g, 40, 70, 108, 26, '#c8402c'); drawText(g, '10 000', 94, 76, { scale: 2, align: 'center', color: '#ffe36b', outline: INK }); }
    if (t > 170) drawText(g, 'ДАДЕНА ДУМА...', 94, 104, { align: 'center', color: '#fff', outline: INK });
  } },
  { n: 1e9, start() { this.hits = 0; this.swing = 0; this.bits = null; }, step() {
    const p = input.pressed;
    if (this.swing > 0) this.swing--;
    if (this.bits) {
      this.boom++;
      for (const b of this.bits) { b.x += b.vx; b.y += b.vy; b.vy += 0.16; if (b.y > 140) { b.y = 140; b.vy *= -0.3; b.vx *= 0.7; } }
      if (this.boom > 150) this.t = 1e9;
    } else if (this.t > 40 && !this.swing && (p.hit || p.jump || p.shoot || p.ok || input.tap)) {
      this.hits++;
      this.swing = 24;
      sfx('punch');
      sfx(this.hits === 5 ? 'crash' : 'crate');
      if (this.hits === 5) {
        this.boom = 0;
        this.bits = [];
        for (let y = 0; y < 24; y += 3) for (let x = 0; x < 64; x += 4) this.bits.push({ sx: x, sy: y, x: 178 + x, y: 106 + y, vx: (Math.random() - 0.4) * 5, vy: -Math.random() * 4.5 });
      }
    }
  }, draw(g, t) {
    shakeAt(g, this.swing > 14 ? 6 + (this.hits || 0) : 0, () => {
      room(g, t, { ac: false, hole: true, temp: 18 });
      slab(g, 172, 130, 76, 4, '#6a4a34'); slab(g, 178, 134, 4, 13, '#6a4a34'); slab(g, 238, 134, 4, 13, '#6a4a34');
      if (!this.bits) brokenAc(g, 178, 106, this.hits);
      else for (const b of this.bits) g.drawImage(acSprite(), b.sx, b.sy, 4, 3, Math.round(b.x), Math.round(b.y), 4, 3);
      const s = this.swing > 8;
      drawStoyan(g, s ? 'punch' : 'idle', s ? 24 - this.swing : t, 150, FEET_Y, { heat: this.bits ? 0 : 1 });
      pickaxe(g, s ? 160 : 157, s ? 124 : 128, s);
    });
    if (!this.bits) {
      panelBox(g, 90, 8, 140, 34, '#c8402c');
      drawText(g, (input.touch ? 'ДОКОСНИ' : 'J') + ' = УДРЯЙ!', VW / 2, 13, { align: 'center', color: t % 30 < 15 ? '#ffe36b' : '#ffffff', outline: INK });
      for (let i = 0; i < 5; i++) slab(g, 122 + i * 16, 28, 12, 7, i < this.hits ? '#ffe36b' : '#5a2018');
    }
  } },
  { n: 560, start() { playMusic(''); }, step(t) { if (t > 60 && t < 260 && t % 25 === 0) sfx('move'); if (t === 300) sfx('grumble'); }, draw(g, t) {
    const temp = 18 + 24 * clamp((t - 50) / 220, 0, 1);
    if (t < 290) {
      room(g, t, { ac: false, hole: true, temp });
      for (let i = 0; i < 40; i++) slab(g, 150 + hash2(i, 3) * 110, 138 + hash2(i, 4) * 9, 3 + (i % 3), 3, ['#eef2f8', '#c4ccda', '#4a4f60'][i % 3]);
      drawStoyan(g, 'idle', 0, 130, FEET_Y, { heat: clamp(Math.floor((temp - 20) / 5), 0, 4) });
      thermometer(g, 144, 40, temp);
    } else {
      slab(g, 0, 0, VW, VH, '#e8a868');
      drawPortrait(g, 'shocked', 96, 6, { t, scale: 2, red: clamp((t - 300) / 200, 0, 0.75) });
      thermometer(g, 270, 10, 42);
      if (t > 340) drawText(g, '...Какво направих?', VW / 2, 146, { scale: 2, align: 'center', color: '#ffffff', outline: INK });
    }
  } },
];

export class EndingScene extends Story {
  constructor(game, { part = 0 } = {}) {
    super(game, FINALE, part);
  }
  finish() {
    save.finished = true;
    storeSave();
    this.game.go('credits');
  }
}
