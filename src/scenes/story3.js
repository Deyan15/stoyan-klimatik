// Истории от третия свят: лайвовете, бягството, Дон Мустачо, предаването на Мартин и затворът.
import { VW, VH, clamp, hash2 } from '../core/gfx.js';
import { drawText } from '../core/font.js';
import { sfx, playMusic } from '../core/audio.js';
import { save, storeSave } from '../core/save.js';
import { drawBackground } from '../art/backgrounds.js';
import { drawPortrait } from '../art/portrait.js';
import { drawStoyan, stoyanFrame } from '../art/stoyan.js';
import { ART, acSprite, grannySprite } from '../art/objects.js';
import { annaSprite, annaPortrait, copSprite } from '../art/cast2.js';
import { martinSprite, martinPortrait } from '../art/martin.js';
import { golfSide } from '../art/cars.js';
import { banditSprite, donSprite, donPortrait, llamaSprite, parrotSprite, planeSide, hatSprite } from '../art/cast3.js';
import { speech } from '../game/entities.js';
import { INK, panelBox } from './scenes.js';
import { levelIndex } from '../levels/index.js';
import { Story, slab, span, caption, room, shakeAt, live } from './story.js';
import { put, face, hearts, anklet, siren } from './story2.js';

// Едър Стоян за кадър от телефона
const bigStoyan = (g, anim, t, x, foot, dir = 1, k = 3) => { const s = stoyanFrame(anim, Math.floor(t / 9) % 4, dir); g.drawImage(s, Math.round(x - (s.width * k) / 2), Math.round(foot - s.height * k), s.width * k, s.height * k); };
const say = (g, list, t, each, who) => { const [w, text] = list[Math.min(list.length - 1, Math.floor(t / each))]; const [x, y] = who[w]; speech(g, text, x, y); };
// Острието следва ръцете от анимацията
const BLADES = [[6, -34, 10, -58], [16, -20, 40, -24], [12, -12, 30, 2], [-10, -20, -34, -34]];
function blade(g, t, x, foot, k = 1) {
  const [a, b, c, d] = BLADES[Math.floor(t / 9) % 4], n = Math.round(Math.hypot(c - a, d - b));
  for (let i = 0; i <= n; i++) { const q = i / n, X = x + (a + (c - a) * q) * k, Y = foot + (b + (d - b) * q) * k; slab(g, X - 1, Y - 1, 2 + k, 2 + k, INK); }
  for (let i = 0; i <= n; i++) { const q = i / n, X = x + (a + (c - a) * q) * k, Y = foot + (b + (d - b) * q) * k; slab(g, X, Y, k, k, q < 0.22 ? '#c8302c' : i % 5 ? '#e8eef8' : '#ffffff'); }
}
const DANCE_TALK = [[30, 'баба_Пена', 'Кръшно, баба, кръшно!'], [110, 'желе_мече', 'и аз се друсам'], [190, 'полицай_Петров', 'Гривната подскача. Продължавай.'], [270, 'кокошка_91', 'Ко-ко-кючек!'], [350, 'домоуправител', 'Полилеят на долния етаж падна.'], [430, 'гълъб_паша', 'ОЩЕ! ОЩЕ!']];
const SWORD_TALK = [[20, 'баба_Пена', 'Остави ножа, ще се порежеш!'], [90, 'чихуахуа', 'Джаф?!'], [160, 'домоуправител', 'Това беше общата щора.'], [230, 'прахосмукачка', 'пак аз ли ще чистя'], [300, 'полицай_Петров', 'Това реквизит ли е?']];
const SHOUT_TALK = [[20, 'комар_XXL', 'Пуканки някой?'], [90, 'гларус_варна', 'И аз крещя така. За риба.'], [160, 'баба_Пена', 'Аз с дядо ти 50 години така.'], [230, 'симон_бизнес', 'При мен беше тихо.'], [300, 'мартин_инфо', 'Записвам си. За архива.']];

// Блокът отвън: прозорецът на Стоян е на третия етаж
function block(g, t, broken) {
  drawBackground(g, 'panel', 30, 40, t);
  slab(g, 78, -4, 164, 152, '#b8a894'); slab(g, 78, -4, 4, 152, '#d0c0ac');
  for (let r = 0; r < 4; r++) {
    slab(g, 78, 32 + r * 36, 164, 2, '#8c7c6c');
    for (let c = 0; c < 4; c++) { const x = 90 + c * 38, y = 4 + r * 36, mine = r === 1 && c === 1; slab(g, x, y, 24, 20, INK); slab(g, x + 2, y + 2, 20, 16, mine ? (broken ? '#241c30' : '#ffe08a') : (r + c) % 3 ? '#6c8498' : '#88a0b4'); if (mine && broken) for (let i = 0; i < 5; i++) slab(g, x + 2 + i * 4, y + (i % 2 ? 2 : 13), 3, 5, '#d8f4ff'); }
  }
  for (const [r, s] of [[0, '4'], [1, '3'], [2, '2'], [3, '1']]) drawText(g, s, 83, 11 + r * 36, { color: '#5c4c3c' });
  slab(g, 0, 146, VW, 40, '#7c7c84'); slab(g, 0, 146, VW, 3, '#b0b0b8');
  // Сергията на баба Пена под прозореца
  slab(g, 196, 116, 3, 32, '#7a4c26'); slab(g, 236, 116, 3, 32, '#7a4c26');
  for (let i = 0; i < 6; i++) slab(g, 192 + i * 8, 110, 8, 8, i % 2 ? '#ffffff' : '#e8432f');
}
const INTRO3 = [
  { n: 520, clean: true, rate: () => 0.6, start() { playMusic('chalga'); }, step(t) { if (t % 34 === 0) sfx('coin'); }, draw(g, t) {
    live(g, t, 1200 + t * 9, 'happy', { comments: DANCE_TALK, guest: () => {
      for (let i = 0; i < 3; i++) { g.globalAlpha = 0.18; slab(g, 14 + i * 56, 38, 46, 114, ['#ff4a7c', '#ffd23c', '#4bb4e8'][(i + Math.floor(t / 18)) % 3]); g.globalAlpha = 1; }
      bigStoyan(g, 'dance', t, 94, 152 - (Math.floor(t / 9) % 2) * 2, Math.floor(t / 72) % 2 ? -1 : 1, 2.5);
      anklet(g, 74, 150, t);
      for (let i = 0; i < 4; i++) g.drawImage(ART.note(), 20 + i * 44, 44 + Math.round(Math.sin(t * 0.08 + i * 2) * 7));
    } });
    drawText(g, 'ЛАЙВ 1: КЮЧЕК', 12, 39, { color: '#ffe36b', outline: INK });
  } },
  { n: 300, rate: () => 0.42, start() { playMusic('home'); }, draw(g, t) {
    room(g, t, { ac: true, temp: 18 });
    drawStoyan(g, 'sit', t, 62, 138, {});
    put(g, annaSprite(t > 150 ? 0 : 3, -1), 128, 146);
    slab(g, 150, 98, 2, 44, INK); slab(g, 145, 84, 12, 18, INK); slab(g, 146, 86, 10, 13, '#59d4ff'); // телефон на стойка
    speech(g, t < 150 ? 'АЗ ВЕЧЕ СЪМ ИНФЛУЕНСЪР!' : 'ТИ СИ АРЕСТУВАН, СТОЯНЕ.', t < 150 ? 84 : 128, 90);
    caption(g, t < 150 ? 'ДВА МЕСЕЦА ДОМАШЕН АРЕСТ. ВРЕМЕ Е ЗА КАРИЕРА.' : 'ЛАЙВ СУТРИН. ЛАЙВ НА ОБЯД. ЛАЙВ ДОКАТО СПИ.');
  } },
  { n: 420, clean: true, rate: () => 0.6, start() { playMusic('boss2'); }, step(t) { if (t % 36 === 9) sfx('whiff'); if (t % 108 === 60) sfx('crash'); }, draw(g, t) {
    live(g, t, 4800 + t * 7, 'furious', { comments: SWORD_TALK, guest: () => {
      const hit = Math.min(3, Math.floor((t + 48) / 108));
      for (let i = 0; i < 3; i++) { const cut = i < hit; slab(g, 14 + i * 56, 38, 40, cut ? 40 + (i % 2) * 9 : 100, '#4a8c9c'); slab(g, 14 + i * 56, 38, 3, cut ? 40 : 100, '#6cb4c4'); if (cut) slab(g, 10 + i * 56, 146, 46, 6, '#3c7484'); }
      bigStoyan(g, 'katana', t, 94, 152, 1, 2.5);
      blade(g, t, 94, 152, 2);
    } });
    drawText(g, 'ЛАЙВ 2: КАТАНА', 12, 39, { color: '#ffe36b', outline: INK });
  } },
  { n: 420, clean: true, rate: () => 0.6, start() { playMusic('market'); }, step(t) { if (t % 70 === 10) sfx('yap'); if (t % 70 === 45) sfx('roar'); }, draw(g, t) {
    live(g, t, 7700 + t * 5, 'furious', { comments: SHOUT_TALK, guest: () => {
      const a = Math.floor(t / 70) % 2, j = t % 4 < 2 ? 1 : 0, L = ['КОЙ СРЯЗА ЩОРИТЕ?!', 'ИЗКУСТВО Е, БЕ!', 'А АЙРЯНА КОЙ ГО ИЗПИ?!', 'ЖЕГАТА!', 'МЕ-СЕЦИ! ЧАКАМ! ПИЦА!', 'НЕ МОГА ДО ВРАТАТА!'][Math.min(5, Math.floor(t / 70))];
      drawPortrait(g, a ? 'furious' : 'angry', 14 + a * j, 68, { t });
      g.drawImage(annaPortrait('shock'), 106 + (1 - a) * j, 68);
      speech(g, L, 94, 62);
      for (let i = 0; i < 5; i++) slab(g, 82 + hash2(i, t >> 3) * 20, 74 + i * 11, 7, 3, a ? '#ff4a3c' : '#ffd23c');
    } });
    drawText(g, 'ЛАЙВ 3: СЕМЕЕН', 12, 39, { color: '#ffe36b', outline: INK });
  } },
  // Омръзна му
  { n: 330, rate: () => 0.45, start() { playMusic('home'); }, step(t) { if (t % 60 === 0) sfx('warn'); if (t === 230) sfx('roar'); }, draw(g, t) {
    room(g, t, { ac: true, temp: 18 });
    drawStoyan(g, t < 220 ? 'sit' : 'rage', t, t < 220 ? 62 : 120, t < 220 ? 138 : 146, { heat: t > 220 ? 4 : 1 });
    if (t > 220) anklet(g, 117, 144, t * 3);
    if (t < 220) { panelBox(g, 214, 40, 84, 60, '#4a5a6c'); drawText(g, 'ДЕН 64', 256, 46, { align: 'center', color: '#ffe36b' }); for (let i = 0; i < 32; i++) slab(g, 221 + (i % 16) * 4 + (i % 16 > 7 ? 4 : 0), 60 + (i >> 4) * 16, 2, 11, '#ffffff'); }
    speech(g, t < 110 ? 'ВЧЕРА ГЛЕДАХ ПЕРАЛНЯТА.' : t < 220 ? 'ТЯ ПОНЕ СЕ ВЪРТИ.' : 'СТИГА! ИЗЛИЗАМ!', t < 220 ? 92 : 124, t < 220 ? 94 : 100);
    caption(g, t < 220 ? 'ЕДИН ДЕН ДОРИ КЛИПКЛОП СВЪРШИ.' : 'И ТОГАВА МУ ОМРЪЗНА.');
  } },
  // Гривната
  { n: 260, rate: () => 0.5, start() { playMusic('boss'); }, step(t) { if (t === 60 || t === 110) sfx('zap'); if (t === 160) sfx('crash'); }, draw(g, t) {
    shakeAt(g, t > 160 && t < 190 ? 5 : 0, () => {
      slab(g, -8, -8, VW + 16, VH + 16, '#6c4a34'); for (let y = 0; y < VH; y += 22) slab(g, 0, y, VW, 2, '#5a3a28');
      slab(g, 134, -8, 54, 118, INK); slab(g, 137, -8, 48, 118, '#d8946c'); slab(g, 141, -8, 9, 118, '#f0b48c');
      slab(g, 128, 106, 92, 32, INK); slab(g, 131, 106, 86, 28, '#d8946c'); slab(g, 128, 128, 96, 10, '#c8402c'); slab(g, 160, 108, 12, 22, '#e8604c');
      const cut = t > 160, k = Math.max(0, t - 160);
      for (const s of cut ? [-1, 1] : [0]) { const X = 128 + s * k * 1.6, Y = 60 - (s ? k * 1.4 - k * k * 0.05 : 0); slab(g, X, Y, s ? 34 : 66, 24, INK); slab(g, X + 2, Y + 2, s ? 30 : 62, 20, '#4a4f60'); if (s <= 0) { slab(g, X + 22, Y - 3, 20, 29, '#8a93a8'); slab(g, X + 28, Y + 7, 8, 8, cut ? '#3a1c18' : t % 20 < 10 ? '#ff3a2c' : '#5a1c18'); } }
      if (!cut) { const a = t % 50 < 25 ? 5 : 0; slab(g, 194 - a, 58 - a, 70, 6, '#c8ccd8'); slab(g, 194 - a, 78 + a, 70, 6, '#a0a8b8'); slab(g, 262 - a, 54 - a, 60, 12, '#e8432f'); slab(g, 262 - a, 76 + a, 60, 12, '#e8432f'); }
      if (cut && t < 215) drawText(g, 'ЩРАК!', 90, 30, { scale: 4, align: 'center', color: '#ffe36b', outline: INK });
    });
    caption(g, t < 160 ? 'НОЖИЦАТА ЗА ЛАМАРИНА НА ДЯДО МУ. НАЙ-СЕТНЕ.' : 'ГРИВНАТА СПРЯ ДА МИГА. ПОЛИЦИЯТА ЗАПОЧНА.');
  } },
  // Скокът от третия етаж
  { n: 280, rate: (t) => (t > 60 && t < 150 ? 0.7 : 0.5), step(t) { if (t === 60) sfx('crash'); if (t === 70) sfx('jump'); if (t === 122) { sfx('crate'); } if (t === 142) sfx('stomp'); if (t === 200) sfx('honk'); }, draw(g, t) {
    shakeAt(g, t > 121 && t < 160 ? 5 : 0, () => {
      block(g, t, t > 60);
      const k = t - 62;
      if (k > 0 && k < 62) { const x = 142 + k * 1.2, y = 62 - k * 1.5 + k * k * 0.045; drawStoyan(g, k < 26 ? 'jump' : 'fall', t, x, Math.min(y, 146), {}); if (k < 46) speech(g, 'АЙДЕЕЕ!', x, y - 34); }
      for (let i = 0; i < 9; i++) if (k > 0 && k < 70) slab(g, 142 + (hash2(i, 1) - 0.2) * k * 1.8, 48 + (hash2(i, 2) - 0.7) * k + k * k * 0.03, 3, 3, '#d8f4ff');
      if (t < 124) put(g, grannySprite(0, -1), 262, 147);
      else { put(g, grannySprite((t >> 3) % 2, -1), 262, 147); for (let i = 0; i < 14; i++) { const q = t - 124; slab(g, 216 + (hash2(i, 4) - 0.5) * Math.min(q, 40) * 2, Math.min(144, 120 - hash2(i, 5) * q * 1.4 + q * q * 0.05), 4, 4, i % 2 ? '#e8432f' : '#8dd66a'); } drawStoyan(g, 'hurt', t, 218, 147, {}); }
      if (t > 160) speech(g, 'ДОМАТИТЕ МИ!', 262, 96);
    });
    caption(g, t < 62 ? 'ТРЕТИ ЕТАЖ. ТОЙ БЕШЕ СИГУРЕН, ЧЕ Е ПЪРВИ.' : t < 160 ? 'БЪЛГАРСКИЯТ СУПЕРГЕРОЙ НЕ НОСИ ПЕЛЕРИНА.' : 'ПРИЗЕМЯВАНЕТО БЕШЕ МЕКО. ЗА ДОМАТИТЕ НЕ.');
  } },
  // Един аспирин
  { n: 420, rate: () => 0.45, start() { playMusic('basement'); }, step(t) { if (t % 70 === 1) sfx('honk'); if (t === 230) sfx('gulp'); if (t === 290) sfx('power'); }, draw(g, t) {
    block(g, t, true);
    siren(g, t);
    const go = Math.max(0, t - 330);
    drawStoyan(g, t < 230 ? 'hurt' : t < 290 ? 'wipe' : t < 330 ? 'win' : 'run', t, 150 + go * 2.4, 148, {});
    if (t < 230) for (let i = 0; i < 3; i++) g.drawImage(ART.star(), Math.round(146 + Math.cos(t * 0.15 + i * 2.1) * 14), Math.round(104 + Math.sin(t * 0.15 + i * 2.1) * 3));
    if (t > 120 && t < 255) { panelBox(g, 18, 40, 76, 62, '#e8f4fc'); slab(g, 42, 58, 28, 28, INK); slab(g, 44, 60, 24, 24, '#ffffff'); slab(g, 46, 71, 20, 2, '#b8c4d0'); drawText(g, 'АСПИРИН', 56, 46, { align: 'center', color: '#c8302c' }); drawText(g, '1 БР.', 56, 91, { align: 'center', color: INK }); }
    if (t < 330) speech(g, t < 110 ? 'СЧУПИХ СИ ВСИЧКО. И ОЧИЛАТА.' : t < 230 ? 'НЯМА НУЖДА ОТ ЛЕКАР.' : 'КАТО НОВ!', 160, 104);
    if (t > 200) put(g, copSprite((t >> 3) % 2, 1), Math.min(100, -30 + (t - 200) * 0.8), 148);
    if (t > 260) speech(g, 'СТОЙ! ПОЛИЦИЯ!', clamp(-30 + (t - 200) * 0.8, 50, 100), 96);
    caption(g, t < 230 ? 'ДВЕ РЕБРА, ЕДИН ГЛЕЗЕН И ЧЕСТТА МУ.' : 'ЕДИН АСПИРИН ОПРАВЯ ВСИЧКО. ТАКА Е ОТ КАЗАРМАТА.');
  } },
  // Самолетът
  { n: 400, rate: () => 0.45, start() { playMusic('chase'); sfx('buzz'); }, step(t) { if (t === 200) sfx('bell'); }, draw(g, t) {
    if (t < 170) {
      drawBackground(g, 'night', t * 3, 20, t);
      const x = 60 + t * 0.7, y = 76 + Math.sin(t * 0.05) * 6;
      for (let i = 0; i < 12; i++) slab(g, x - i * 11 - (t % 11), y + 24, 6, 1, '#8890b8');
      g.drawImage(planeSide(1), Math.round(x), Math.round(y));
    } else {
      slab(g, 0, 0, VW, VH, '#d8e0e8'); for (let i = 0; i < 4; i++) { slab(g, 20 + i * 80, 26, 40, 48, '#a8b4c4'); slab(g, 24 + i * 80, 30, 32, 40, '#1c2450'); slab(g, 30 + i * 80, 40 + (i * 7) % 20, 1, 1, '#ffffff'); }
      slab(g, 0, 12, VW, 6, '#b0bcc8');
      for (const x of [46, 126, 206]) { slab(g, x, 84, 30, 62, INK); slab(g, x + 1, 85, 28, 60, '#3c5cac'); slab(g, x + 4, 86, 22, 12, '#e8eef8'); slab(g, x + 20, 118, 34, 28, '#2c4484'); }
      slab(g, 0, 146, VW, 40, '#5c6478');
      drawStoyan(g, 'sit', t, 148, 142, {});
      put(g, llamaSprite(0, -1), 236, 128);
      g.drawImage(ART.banichka(), 172, 112);
      say(g, [['s', 'ИМА ЛИ ВТОРА ПОРЦИЯ?'], ['s', 'А, АЗ СИ НОСЯ БАНИЧКИ.'], ['s', 'И ЕДНА ЛЮТЕНИЦА. ЗА ДОМАКИНИТЕ.']], t - 170, 76, { s: [160, 100] });
    }
    caption(g, t < 170 ? 'ПЪРВИЯТ ПОЛЕТ НАВЪН. ПОСОКА: КЪДЕТО ИМА БИЛЕТИ.' : 'БОГОТА, КОЛУМБИЯ. ЕДНА ПОСОКА, РЪЧЕН БАГАЖ: ЧОРАП.');
  } },
  { n: 260, rate: () => 0.5, start() { playMusic('bogota'); }, step(t) { if (t === 40) sfx('life'); }, draw(g, t) {
    drawBackground(g, 'bogota', t * 0.3, 30, t);
    slab(g, 0, 146, VW, 40, '#a08a7c'); slab(g, 0, 146, VW, 2, '#dccaba');
    drawStoyan(g, t < 90 ? 'walk' : 'win', t, Math.min(150, 10 + t * 1.6), 148, {});
    put(g, llamaSprite((t >> 4) % 2, -1), 250, 147);
    g.drawImage(parrotSprite((t >> 2) % 2, -1), 214, 60 + Math.round(Math.sin(t * 0.07) * 6));
    drawText(g, 'СВЯТ 3: СТОЯН В КОЛУМБИЯ', VW / 2, 26, { scale: 2, align: 'center', color: '#ffe36b', outline: INK });
    if (t > 100) speech(g, 'ДОБЪР ДЕН! ОТ БЪЛГАРИЯ СЪМ!', 158, 108);
    caption(g, 'НИКОЙ НЕ ГО ПОЗНАВА. ТОВА ЩЕ СЕ ПРОМЕНИ ДО ОБЯД.');
  } },
];
export class Intro3Scene extends Story {
  constructor(game, { part = 0 } = {}) {
    super(game, INTRO3, part);
    this.canSkip = true;
  }
  finish() {
    save.seenIntro3 = true;
    storeSave();
    this.game.go('play', { level: levelIndex(21) });
  }
}

// --- Грешната маса
function cafe(g, t) {
  drawBackground(g, 'plaza', 60, 30, t);
  slab(g, 0, 138, VW, 44, '#b48460'); slab(g, 0, 138, VW, 2, '#fadcb0');
  slab(g, 176, 22, 134, 6, '#6c3c24'); for (let i = 0; i < 9; i++) slab(g, 176 + i * 15, 28, 15, 9, i % 2 ? '#fff4dc' : '#2f8a5c');
}
const goldenTable = (g, food) => { slab(g, 196, 116, 60, 5, INK); slab(g, 197, 117, 58, 3, '#d8a048'); slab(g, 224, 121, 5, 26, '#7a4c26'); if (food) for (let i = 0; i < 3; i++) { slab(g, 204 + i * 15, 111, 11, 5, INK); slab(g, 205 + i * 15, 112, 9, 3, '#ffd870'); } };
const GANG_WHO = { s: [150, 100], d: [212, 82], b: [70, 92] };
const GANG_STORY = [
  { n: 420, rate: () => 0.42, start() { playMusic('bogota'); }, step(t) { if (t === 120 || t === 170) sfx('gulp'); }, draw(g, t) {
    cafe(g, t);
    put(g, donSprite(t > 315 ? 2 : 0, -1), 278);
    goldenTable(g, t < 170);
    drawStoyan(g, 'idle', t, Math.min(172, 40 + t * 1.6), 148, {});
    say(g, [['s', 'СВОБОДНО ЛИ Е? БЛАГОДАРЯ!'], ['s', 'КАКВИ СА ТИЯ ПИТКИ? БЕЗ СИРЕНЕ?'], ['s', 'ЕТО ВИ ИСТИНСКА БАНИЧКА. ОТ ВЧЕРА Е.'], ['d', 'ТОВА... Е МОЯТА... МАСА!']], t, 105, { s: [150, 100], d: [220, 78] });
    caption(g, t < 210 ? 'СТОЯН СЯДА НА ПЪРВАТА СВОБОДНА МАСА.' : 'МАСАТА НЕ Е СВОБОДНА. НИКОГА НЕ Е БИЛА.');
  } },
  { n: 420, rate: () => 0.42, start() { playMusic('basement'); }, draw(g, t) {
    cafe(g, t);
    slab(g, 0, 0, VW, VH, '#1a102060');
    face(g, donPortrait(t > 210 ? 'mad' : 'smug'), 236, 30, '#c8402c');
    drawText(g, 'ДОН МУСТАЧО', 268, 98, { align: 'center', color: '#ffe36b', outline: INK });
    panelBox(g, 20, 30, 64, 64, '#3f7a6c'); drawPortrait(g, t > 315 ? 'shocked' : 'calm', 20, 30, { t });
    speech(g, ['ТИ СИ ГОЛИЯТ ОТ ИНТЕРНЕТ! С КАТАНАТА!', 'ТИ ЛИ ПРАЩАШ КОНКУРЕНЦИЯТА?', 'ДА! ПОЧТИ ЧЕТИРИНАЙСЕТ ХИЛЯДИ ЛАЙКА!', 'ЗНАЧИ ИСКАШ МОЯ ЗЛАТЕН КЛИМАТИК!'][Math.min(3, Math.floor(t / 105))], Math.floor(t / 105) === 2 ? 126 : 194, Math.floor(t / 105) === 2 ? 126 : 122);
    if (t > 315) { panelBox(g, 124, 40, 72, 44, '#ffe9a0'); g.drawImage(ART.goldAc(false), 128, 46, 64, 32); }
    caption(g, t < 210 ? 'ДОНЪТ ДЪРЖИ ВСИЧКИЯ СТУД В БОГОТА.' : 'СТОЯН ЧУ САМО ЕДНА ДУМА: „КЛИМАТИК“.');
  } },
  { n: 300, rate: (t) => (t < 100 ? 0.45 : 0.6), start() { playMusic('boss3'); }, step(t) { if (t === 90) sfx('punch'); if (t === 100) sfx('crash'); if (t === 200) sfx('roar'); }, draw(g, t) {
    shakeAt(g, t > 88 && t < 130 ? 6 : 0, () => {
      cafe(g, t);
      const k = Math.max(0, t - 90);
      put(g, donSprite(t > 90 ? 6 : 0, -1, t > 90), 284);
      if (t < 90) goldenTable(g, false); else for (let i = 0; i < 10; i++) slab(g, 224 + (hash2(i, 1) - 0.5) * Math.min(k, 60) * 2, Math.min(143, 118 - hash2(i, 2) * k * 1.6 + k * k * 0.05), 8, 4, '#d8a048');
      for (const [i, x] of [[0, 40], [1, 82], [2, 236]]) { const hit = i === 1 && k > 0; if (hit) { if (k < 90) g.drawImage(banditSprite(3, 1, i), Math.round(62 - k * 1.6), Math.round(100 - k * 1.5 + k * k * 0.04)); } else put(g, banditSprite(t > 60 ? 2 : (t >> 4) % 2, x < 150 ? 1 : -1, i), x); }
      drawStoyan(g, t < 70 ? 'idle' : t < 110 ? 'punch' : 'rage', t < 110 ? t - 70 : t, 138, 148, { dir: t < 130 ? -1 : 1, heat: 3 });
      if (k > 10 && k < 90) { const q = hatSprite((t >> 2) % 2); g.drawImage(q, Math.round(90 - k), Math.round(80 - k)); }
      if (k > 0 && k < 40) drawText(g, 'ФРАС!', 100, 50, { scale: 3, align: 'center', color: '#ffe36b', outline: INK });
      if (t < 70) speech(g, 'РИЗАТА! КЪДЕ ТИ Е РИЗАТА, ГРИНГО?', 110, 90);
      if (t > 200) speech(g, 'ХВАНЕТЕ ГООО!', 262, 84);
    });
    caption(g, t < 90 ? 'ИМА ВЪПРОСИ, КОИТО НЕ СЕ ЗАДАВАТ.' : t < 200 ? 'ЕДНА РИЗА ПО-КЪСНО.' : 'ВЕЧЕ ГО ПОЗНАВА ЦЯЛА БОГОТА.');
  } },
  { n: 210, rate: () => 0.55, start() { playMusic('chase'); }, draw(g, t) {
    drawBackground(g, 'plaza', t * 4, 30, t);
    slab(g, 0, 138, VW, 44, '#b48460'); slab(g, 0, 138, VW, 2, '#fadcb0');
    drawStoyan(g, 'run', t, 200, 148, {});
    for (let i = 0; i < 3; i++) put(g, banditSprite((t + i * 4 >> 3) % 2, 1, i), 26 + i * 40 + Math.sin(t * 0.05 + i) * 6);
    speech(g, 'А СМЕТКАТА КОЙ ЩЕ Я ПЛАТИ?!', 210, 108);
    caption(g, 'ЦЕЛТА: ЗЛАТНИЯТ КЛИМАТИК. ПРОБЛЕМЪТ: ВСИЧКИ ОСТАНАЛИ.');
  } },
];
export class GangScene extends Story {
  constructor(game, args = {}) {
    super(game, GANG_STORY, args.part || 0);
    this.canSkip = true;
    this.args = args;
  }
  finish() {
    if (this.args.run) this.game.go('result', { level: this.args.level, run: this.args.run });
    else this.game.go('map');
  }
}

// --- „Говори Мартин“: на живо от верандата на хотела
function studio(g, t) {
  slab(g, 0, 0, 118, VH, '#3c2458'); for (let i = 0; i < 6; i++) slab(g, i * 22, 0, 9, 132, '#4a2e6c');
  slab(g, 8, 22, 102, 26, INK); slab(g, 9, 23, 100, 24, '#c8302c'); drawText(g, 'ГОВОРИ МАРТИН', 59, 27, { align: 'center', color: '#ffe36b' }); drawText(g, 'ТОЙ ПИТА, ТИ ПЕЕШ', 59, 38, { align: 'center', color: '#ffffff' });
  put(g, martinSprite(t % 240 > 170 ? 4 : 0, 1), 56, 130);
  slab(g, 14, 112, 92, 34, INK); slab(g, 15, 113, 90, 32, '#e8a040'); slab(g, 12, 110, 96, 5, INK); slab(g, 13, 111, 94, 3, '#ffd890');
  slab(g, 80, 98, 2, 12, INK); slab(g, 78, 92, 6, 7, '#8a93a8');
  g.drawImage(ART.banichka(), 24, 101);
}
function veranda(g, t) {
  drawBackground(g, 'hotel', 90, 10, t);
  slab(g, 118, 0, 202, 10, '#e86a8c'); for (let i = 0; i < 13; i++) slab(g, 120 + i * 16, 10, 9, 6, '#ffaac0');
  slab(g, 118, 140, 202, 44, '#dcb494'); slab(g, 118, 140, 202, 2, '#ffffff');
  for (let x = 124; x < 320; x += 11) slab(g, x, 112, 4, 28, '#fff4e4');
  slab(g, 118, 108, 202, 5, '#ffffff'); slab(g, 118, 112, 202, 1, '#d0a088');
  slab(g, 266, 128, 32, 3, '#7a4c26'); slab(g, 280, 131, 4, 16, '#7a4c26'); g.drawImage(ART.umbrella(), 262, 66);
  slab(g, 270, 120, 5, 8, '#ffb04a'); slab(g, 271, 117, 1, 4, '#ff4a7c');
  slab(g, 284, 124, 10, 4, INK); slab(g, 285, 125, 8, 2, '#8a93a8');
}
// Цигара и дим; димът се издига и се разсейва
function smoke(g, t, x, y) {
  slab(g, x, y, 8, 3, INK); slab(g, x + 1, y + 1, 5, 1, '#ffffff'); slab(g, x + 6, y + 1, 2, 1, t % 60 < 34 ? '#ff8a3c' : '#c8402c');
  for (let i = 0; i < 9; i++) { const k = (t + i * 13) % 117; g.globalAlpha = 0.5 * (1 - k / 117); const s = 2 + Math.floor(k / 26); slab(g, x + 8 + Math.sin(k * 0.06 + i) * (3 + k * 0.05), y - 2 - k * 0.55, s, s, '#ffffff'); g.globalAlpha = 1; }
}
function onAir(g, t, q, a, moodS, { smokeOn = true } = {}) {
  veranda(g, t);
  drawStoyan(g, 'sit', t, 206, 142, {});
  if (smokeOn) smoke(g, t, 214, 121);
  panelBox(g, 124, 22, 64, 64, '#3f7a6c'); drawPortrait(g, moodS, 124, 22, { t });
  if (smokeOn) smoke(g, t + 40, 164, 72);
  studio(g, t);
  slab(g, 117, 0, 3, VH, INK);
  slab(g, 252, 22, 60, 12, '#e8222c'); drawText(g, 'НА ЖИВО', 282, 24, { align: 'center', color: '#ffffff' });
  drawText(g, 'БОГОТА', 282, 37, { align: 'center', color: '#ffffff', outline: INK });
  if (q) speech(g, q, 92, 86);
  if (a) speech(g, a, 216, 106);
}
const pickLine = (t, each, list) => list[Math.min(list.length - 1, Math.floor(t / each))];
const SHOW3 = [
  { n: 260, rate: () => 0.45, start() { playMusic('show'); }, step(t) { if (t === 30 || t === 60) sfx('warn'); if (t === 130) sfx('ok'); }, draw(g, t) {
    drawBackground(g, 'hotel', 90, 10, t);
    veranda(g, t);
    drawStoyan(g, t < 130 ? 'idle' : 'sit', t, 206, 142, {});
    if (t > 130) smoke(g, t, 214, 121);
    speech(g, t < 130 ? 'МАРТИН?! ТОЗИ НОМЕР ОТКЪДЕ ГО ИМАШ?' : 'НА ЖИВО ЛИ? АМИ ДОБРЕ. МАЛКО.', 200, 98);
    panelBox(g, 16, 30, 84, 70, '#4a5a6c'); g.drawImage(martinPortrait('sly'), 26 + (t < 130 && t % 6 < 3 ? 1 : 0), 34);
    caption(g, t < 130 ? 'СТАЯ 305. СТОЯН ТЪКМО ЩЕШЕ ДА СЕДНЕ.' : 'НЕ МОЖЕ ДА ОТКАЖЕ НА КАМЕРА. ТОВА Е БОЛЕСТ.');
  } },
  { n: 460, rate: () => 0.4, draw(g, t) {
    const [q, a] = pickLine(t, 115, [['СТОЯНЕ, КАК СИ?', ''], ['', 'ЧУДЕСНО! 24 ГРАДУСА И НИКАКЪВ ЗАКОН!'], ['А ЗА СИМОН КАКВО ЩЕ КАЖЕШ?', ''], ['', 'СИМОН?! ДЪРЖИ МЕ ДА НЕ СТАНА!']]);
    onAir(g, t, q, a, t > 345 ? 'angry' : 'happy');
    caption(g, t < 230 ? 'ЗРИТЕЛИТЕ: 312. ОТ ТЯХ ПОЛИЦАИ: 280.' : 'МАРТИН ЗНАЕ КЪДЕ ДА НАТИСНЕ.');
  } },
  { n: 575, rate: () => 0.4, step(t) { if (t === 345) sfx('roar'); }, draw(g, t) {
    const a = pickLine(t, 115, ['ИЗКУПИ ВСИЧКИ КЛИМАТИЦИ!', 'ОТКРАДНА АННА! И НЕ Я ВЪРНА ИЗМИТА!', 'И КОЙ Е С ГРИВНА? АЗ!', 'ТОЙ ОЩЕ СИ ХОДИ С ТЕНИСКА!!!', 'ЩЕ МУ ПУСНА ПАРНОТО. ПРЕЗ ЮЛИ.']);
    shakeAt(g, t > 345 && t < 400 ? 3 : 0, () => onAir(g, t, '', a, t > 230 ? 'furious' : 'angry'));
    caption(g, t < 345 ? 'ОПЛАКВАНЕТО ПРОДЪЛЖИ ДВЕ ЦИГАРИ И ПОЛОВИНА.' : 'МАРТИН КИМА И ЗАПИСВА.');
  } },
  { n: 575, rate: () => 0.4, step(t) { if (t === 460) sfx('ok'); }, draw(g, t) {
    const [q, a] = pickLine(t, 115, [['А ПОЛИЦИЯТА?', ''], ['', 'ПОЛИЦИЯТА? ТУК НЕ МОЖЕ ДА МЕ ХВАНЕ!'], ['', 'ДО БОГОТА НЯМА АВТОБУС. ПРОВЕРИХ.'], ['ХУБАВА ВЕРАНДА. КОЙ ХОТЕЛ Е?', ''], ['', '„ПАРАИСО“! ТРЕТИ ЕТАЖ! ПРЕПОРЪЧВАМ!']]);
    onAir(g, t, q, a, 'happy');
    if (t > 230 && t < 460) { drawText(g, 'ПИТА ПРОСТО ТАКА', 59, 54, { align: 'center', color: '#ffe36b' }); }
    caption(g, t < 345 ? 'СТОЯН ОБЯСНЯВА ГЕОГРАФИЯТА.' : 'ТРИ ЕТАЖА. ПАК ТРИ. НЕ СИ ВЗЕ ПОУКА.');
  } },
  { n: 240, rate: () => 0.45, start() { playMusic('basement'); }, step(t) { if (t === 60) sfx('crate'); }, draw(g, t) {
    veranda(g, t);
    drawStoyan(g, t < 60 ? 'sit' : 'idle', t, 206, 142, {});
    for (let i = 0; i < 2; i++) if (t > 40) put(g, banditSprite(t > 150 ? 2 : (t >> 3) % 2, -1, i), Math.max(262 + i * 30, 350 - t + i * 30), 146);
    if (t > 60) speech(g, t < 150 ? 'ОТ РУМСЪРВИСА ЛИ СТЕ?' : 'ДОНЪТ СЪЩО ГЛЕДА ПРЕДАВАНЕТО!', t < 150 ? 200 : 230, 98);
    caption(g, t < 60 ? 'КРАЙ НА ПРЕДАВАНЕТО.' : 'ОКАЗА СЕ, ЧЕ ИМА ЗРИТЕЛИ И В КОЛУМБИЯ.');
  } },
];
export class Show3Scene extends Story {
  constructor(game, args = {}) {
    super(game, SHOW3, args.part || 0);
    this.canSkip = true;
    this.args = args;
  }
  finish() {
    if (this.args.run) this.game.go('result', { level: this.args.level, run: this.args.run });
    else this.game.go('map');
  }
}

// --- Финалът: арестът, самолетът обратно, килията
function patio(g, t) {
  drawBackground(g, 'hacienda', 60, 40, t);
  slab(g, 0, 140, VW, 42, '#bc7c50'); slab(g, 0, 140, VW, 2, '#bce074');
}
function cell(g, t) {
  slab(g, 0, 0, VW, VH, '#6c7078');
  for (let y = 0; y < 132; y += 12) for (let x = (y / 12) % 2 ? -12 : 0; x < VW; x += 24) { slab(g, x, y, 23, 11, '#7c8088'); slab(g, x, y, 23, 1, '#8c9098'); }
  slab(g, 0, 132, VW, 50, '#4c5058'); slab(g, 0, 132, VW, 2, '#3a3e46');
  // Прозорче с решетка
  slab(g, 214, 22, 56, 38, INK); slab(g, 217, 25, 50, 32, '#ffd890'); for (let i = 0; i < 4; i++) slab(g, 224 + i * 12, 22, 3, 38, INK);
  g.globalAlpha = 0.14; for (let i = 0; i < 60; i++) slab(g, 208 - i * 1.6, 60 + i * 1.3, 60, 2, '#ffe8a0'); g.globalAlpha = 1;
  // Нар и чертички
  slab(g, 20, 112, 92, 6, INK); slab(g, 21, 113, 90, 4, '#8a93a8'); slab(g, 22, 107, 88, 6, '#9c8468'); slab(g, 22, 118, 3, 26, INK); slab(g, 106, 118, 3, 26, INK);
  for (let i = 0; i < 9; i++) slab(g, 128 + i * 5, 44, 2, 9, '#d8dce4');
  return t;
}
const cellBars = (g) => { for (let x = 6; x < VW; x += 30) { slab(g, x, 0, 6, VH, INK); slab(g, x + 1, 0, 3, VH, '#5a6278'); slab(g, x + 1, 0, 1, VH, '#8a93a8'); } };
const ENDING3 = [
  { n: 360, rate: () => 0.45, start() { playMusic('love'); }, step(t) { if (t === 230) { playMusic(''); sfx('honk'); } }, draw(g, t) {
    patio(g, t);
    put(g, donSprite(3, -1), 262, 148);
    for (let i = 0; i < 3; i++) g.drawImage(ART.star(), Math.round(258 + Math.cos(t * 0.15 + i * 2.1) * 16), Math.round(88 + Math.sin(t * 0.15 + i * 2.1) * 3));
    drawStoyan(g, t < 230 ? 'win' : 'idle', t, 120, 148, {});
    g.drawImage(ART.goldAc(false), 88, 86 + Math.round(Math.sin(t * 0.1) * 2), 64, 32);
    say(g, [['d', 'ТИ МИ СЧУПИ... МУСТАКА...'], ['s', 'ЗЛАТЕН Е! И ИМА РЕЖИМ „НОЩ“!'], ['s', 'КОЙ ЗВЪНИ ПО ТОВА ВРЕМЕ?']], t, 115, { s: [128, 84], d: [230, 86] });
    if (t > 230) siren(g, t);
    caption(g, t < 230 ? 'ДОНЪТ Е ПОБЕДЕН. КЛИМАТИКЪТ Е НА СТОЯН. ЗА ОСЕМ СЕКУНДИ.' : 'ТАЗИ СИРЕНА Я ЗНАЕ. ТЯ Е ОТ СОФИЯ.');
  } },
  { n: 460, rate: () => 0.42, start() { playMusic('basement'); }, step(t) { if (t % 80 === 1) sfx('honk'); if (t === 350) sfx('crate'); }, draw(g, t) {
    patio(g, t);
    siren(g, t);
    put(g, donSprite(5, -1), 286, 148);
    const p = Math.min(74, -20 + t * 1.6);
    put(g, copSprite(t < 60 ? (t >> 3) % 2 : 2, 1), p, 148);
    put(g, copSprite((t >> 4) % 2, -1), Math.max(188, 340 - t * 1.8), 148);
    drawStoyan(g, t < 60 ? 'idle' : 'hurt', t, 130, 148, { heat: 2 });
    say(g, [['p', 'ДОБЪР ДЕН, СТОЯНЕ. ПОЛИЦАЙ ПЕТРОВ.'], ['s', 'НО ДО ТУК НЯМА АВТОБУС!'], ['p', 'ИМА САМОЛЕТ. КОМАНДИРОВЪЧНИ СЪЩО.'], ['p', 'ГРИВНАТА СТРУВАШЕ 340 ЛЕВА!']], t, 115, { p: [116, 96], s: [148, 110] });
    caption(g, t < 345 ? 'ПОЛИЦИЯТА ПАК ПРИСТИГА ТОЧНО НАКРАЯ.' : 'ЗЛАТНИЯТ КЛИМАТИК ОСТАВА В КОЛУМБИЯ. БОЛИ.');
  } },
  { n: 330, rate: () => 0.45, start() { playMusic('home'); sfx('buzz'); }, draw(g, t) {
    if (t < 140) { drawBackground(g, 'night', 500 - t * 3, 20, t); g.drawImage(planeSide(-1), Math.round(210 - t * 0.8), Math.round(74 + Math.sin(t * 0.05) * 6)); }
    else {
      slab(g, 0, 0, VW, VH, '#d8e0e8'); for (let i = 0; i < 4; i++) { slab(g, 20 + i * 80, 26, 40, 48, '#a8b4c4'); slab(g, 24 + i * 80, 30, 32, 40, '#1c2450'); }
      slab(g, 0, 146, VW, 40, '#5c6478');
      for (const x of [66, 126, 186]) { slab(g, x, 84, 30, 62, INK); slab(g, x + 1, 85, 28, 60, '#3c5cac'); slab(g, x + 4, 86, 22, 12, '#e8eef8'); }
      put(g, copSprite(0, 1), 96, 144); put(g, copSprite(0, -1), 216, 144);
      drawStoyan(g, 'sit', t, 154, 142, {});
      speech(g, t < 235 ? 'ПОНЕ ДО ПРОЗОРЕЦА ДА БЯХ.' : 'КОЙ МЕ ИЗДАДЕ? САМО 312 ДУШИ ЗНАЕХА!', 160, 100);
    }
    caption(g, t < 140 ? 'СЪЩИЯТ САМОЛЕТ. ОБРАТНАТА ПОСОКА.' : 'МЯСТО 14Б. ПО СРЕДАТА. ТОВА ВЕЧЕ Е НАКАЗАНИЕ.');
  } },
  { n: 460, rate: () => 0.42, start() { playMusic('prison'); sfx('land'); }, step(t) { if (t === 230) sfx('grumble'); }, draw(g, t) {
    cell(g, t);
    drawStoyan(g, 'sit', t, 66, 116, { heat: 2 });
    put(g, grannySprite(0, -1), 176, 148);
    cellBars(g);
    say(g, [['s', 'А КЛИМАТИКЪТ КЪДЕ Е?'], ['b', 'НЯМА, БАБА. ИМА ПРОЗОРЧЕ.'], ['s', 'А ВИЕ ЗАЩО СТЕ ТУК?'], ['b', 'БАСТУН. ДЪЛГА ИСТОРИЯ.']], t, 115, { s: [90, 76], b: [190, 98] });
    caption(g, t < 230 ? 'СОФИЯ. ЗАТВОРЪТ. 36 ГРАДУСА В КИЛИЯТА.' : 'СТОЯН Е В ЗАТВОРА. ТОЗИ ПЪТ БЕЗ ЛАЙВ.');
  } },
  // Кой изпя всичко
  { n: 575, rate: () => 0.42, start() { playMusic('show'); }, step(t) { if (t === 230) sfx('warn'); }, draw(g, t) {
    slab(g, 0, 0, VW, VH, '#4a5a6c'); for (let i = 0; i < 9; i++) slab(g, i * 38, 0, 18, 134, '#52647a');
    slab(g, 0, 134, VW, 48, '#3a3f52');
    drawText(g, 'РАЙОННО. ТРИ ДНИ ПО-РАНО.', VW / 2, 22, { align: 'center', color: '#ffe36b', outline: INK });
    put(g, martinSprite(t > 345 ? 5 : 0, 1), 110, 142);
    put(g, copSprite(0, -1), 214, 142);
    slab(g, 134, 114, 58, 32, INK); slab(g, 135, 115, 56, 30, '#a86f38'); slab(g, 132, 112, 62, 4, '#e8b878');
    for (let i = 0; i < (t < 345 ? 2 : 4); i++) g.drawImage(ART.banichka(), 138 + i * 12, 103);
    if (t > 230) face(g, martinPortrait('sly'), 14, 36, '#c8a0d8');
    say(g, [['p', 'И ТАКА, КЪДЕ Е ТОЙ?'], ['m', 'АЗ? НИЩО НЯМА ДА КАЖА!'], ['m', 'ХОТЕЛ „ПАРАИСО“, СТАЯ 305, ВЕРАНДАТА.'], ['p', 'ДВЕ БАНИЧКИ, КАКТО ВИНАГИ?'], ['m', 'ЧЕТИРИ. ИНФЛАЦИЯ.']], t, 115, { p: [214, 86], m: [142, 86] });
    caption(g, t < 230 ? 'НЯКОЙ Е ИЗПЯЛ ВСИЧКО НА ПОЛИЦИЯТА.' : 'МАРТИН. РАЗБИРА СЕ, ЧЕ Е МАРТИН.');
  } },
  { n: 250, rate: (t) => (t < 90 ? 0.45 : 0.7), start() { playMusic(''); }, step(t) { if (t === 90) sfx('roar'); if (t === 180) sfx('crash'); }, draw(g, t) {
    if (t < 90) { cell(g, t); drawStoyan(g, 'sit', t, 66, 116, { heat: 3 }); cellBars(g); g.drawImage(parrotSprite((t >> 3) % 2, -1), 236, 40); speech(g, 'МАРТИН! МАРТИН! ЧЕТИРИ БАНИЧКИ!', 206, 38); return caption(g, 'ПАПАГАЛЪТ БЕШЕ ДОЛЕТЯЛ ЧАК ОТ БОГОТА.'); }
    shakeAt(g, 7, () => { slab(g, -8, -8, VW + 16, VH + 16, t % 8 < 4 ? '#c8402c' : '#e86a30'); drawPortrait(g, 'furious', 64, -6, { t, red: 1, scale: 3 }); });
    cellBars(g);
    drawText(g, 'МАРТИИИН!!!', VW / 2, 140, { scale: 3, align: 'center', color: '#ffe36b', outline: INK });
  } },
  // Намек за четвъртия свят
  { n: 460, rate: () => 0.42, start() { playMusic('prison'); }, step(t) { if (t > 60 && t < 230 && t % 26 === 0) sfx('crate'); if (t === 250) sfx('honk'); if (t === 330) sfx('power'); }, draw(g, t) {
    if (t < 230) {
      cell(g, t);
      slab(g, 0, 0, VW, VH, '#14183c70');
      drawStoyan(g, 'crouch', t, 150, 148, {});
      slab(g, 164, 138 + (t % 26 < 13 ? 2 : 0), 10, 2, '#e8eef8'); slab(g, 173, 136 + (t % 26 < 13 ? 2 : 0), 5, 5, '#c4ccda');
      for (let i = 0; i < 7; i++) slab(g, 178 + hash2(i, t >> 3) * 22, 144 - hash2(i, 3) * 8, 4, 3, '#8c9098');
      slab(g, 176, 145, 24, 5, INK);
      speech(g, 'С ЛЪЖИЦА. КАТО ПО ФИЛМИТЕ.', 158, 106);
      return caption(g, 'НОЩ ПЪРВА. ОСТАВАТ ЧЕТИРИНАЙСЕТ МЕТРА.');
    }
    drawBackground(g, 'night', 40, 30, t);
    slab(g, 0, 140, VW, 42, '#3a3e4c'); slab(g, 20, 48, 118, 94, '#5c6070'); for (let i = 0; i < 6; i++) slab(g, 28 + i * 18, 62, 10, 12, i === 3 && t % 40 < 20 ? '#ffe08a' : '#20243c');
    slab(g, 16, 42, 126, 7, '#4a4e5e');
    g.drawImage(golfSide(), 196, 120); slab(g, 214, 124, 18, 9, '#141828'); slab(g, 235, 124, 22, 9, '#141828'); put(g, annaSprite(t % 60 < 30 ? 2 : 0, -1), 186, 146); if (t % 50 < 26) { g.globalAlpha = 0.25; for (let i = 0; i < 26; i++) slab(g, 268 + i * 2, 130 - i * 0.4, 2, 4 + i * 0.8, '#ffe8a0'); g.globalAlpha = 1; }
    speech(g, 'СТОЯНЕ, НОСЯ АЙРЯН И ВЪЖЕ!', 196, 98);
    if (t > 330) drawText(g, 'СВЯТ 4: СКОРО', VW / 2, 24, { scale: 3, align: 'center', color: '#ffe36b', outline: INK });
    caption(g, 'НЯКОЙ ЧАКА ОТВЪН СЪС ЗАПАЛЕН ГОЛФ.');
  } },
];
export class Ending3Scene extends Story {
  constructor(game, { part = 0 } = {}) {
    super(game, ENDING3, part);
    this.canSkip = true;
  }
  finish() {
    save.finished3 = true;
    storeSave();
    this.game.go('credits', { three: true });
  }
}
