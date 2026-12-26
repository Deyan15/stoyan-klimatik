// Истории от втория свят: магазинът и отвличането, спасяването на Анна, домашният арест.
import { VW, VH, clamp, hash2 } from '../core/gfx.js';
import { drawText } from '../core/font.js';
import { sfx, playMusic } from '../core/audio.js';
import { save, storeSave } from '../core/save.js';
import { drawBackground } from '../art/backgrounds.js';
import { drawPortrait } from '../art/portrait.js';
import { drawStoyan } from '../art/stoyan.js';
import { ART, acSprite } from '../art/objects.js';
import { simonSprite, simonPortrait, annaSprite, annaPortrait, copSprite } from '../art/cast2.js';
import { golfSide, jeepSide } from '../art/cars.js';
import { speech } from '../game/entities.js';
import { INK, panelBox } from './scenes.js';
import { levelIndex } from '../levels/index.js';
import { Story, slab, span, caption, room, heart, shakeAt, live } from './story.js';

const GROUND_Y = 146;
export const put = (g, s, x, foot = GROUND_Y) => g.drawImage(s, Math.round(x - s.width / 2), Math.round(foot - s.height + 1));
export const face = (g, img, x, y, c) => { panelBox(g, x, y, 64, 64, c); g.drawImage(img, x, y); };
export const hearts = (g, t, x, y, n = 6) => { for (let i = 0; i < n; i++) { const k = (t + i * 17) % 100; g.globalAlpha = 1 - k / 100; heart(g, x + (i - n / 2) * 10 + Math.sin(k * 0.06 + i) * 6, y - k * 0.6, i % 2 ? '#ff4a7c' : '#ff9ab8', i % 3 ? 1 : 2); g.globalAlpha = 1; } };
const wheelsJig = (t) => (t % 8 < 4 ? 0 : 1);

// Магазинът: празни рафтове, каса, витрина към паркинга
function shop(g, t) {
  slab(g, 0, 0, VW, 130, '#cfe0e4');
  for (let x = 0; x < VW; x += 32) slab(g, x, 0, 1, 130, '#b8ccd2');
  slab(g, 0, 0, VW, 14, '#2f6fd8');
  slab(g, 0, 14, VW, 2, '#ffd23c');
  drawText(g, 'ТЕХНО-РАЙ', 164, 3, { align: 'center', color: '#ffffff' });
  // Рафтове: останали са само табелките с цените
  for (let r = 0; r < 3; r++) {
    slab(g, 14, 46 + r * 28, 128, 4, '#7c8698');
    slab(g, 14, 46 + r * 28, 128, 1, '#dce2ec');
    for (let i = 0; i < 3; i++) { slab(g, 26 + i * 40, 50 + r * 28, 20, 7, '#ffe36b'); slab(g, 29 + i * 40, 53 + r * 28, 13, 1, '#c8302c'); }
  }
  slab(g, 12, 26, 3, 104, '#5a6278'); slab(g, 141, 26, 3, 104, '#5a6278');
  slab(g, 98, 66, 22, 7, '#8a93a8'); // забравено ветрилце
  // Витрина
  slab(g, 266, 30, 50, 100, '#5a6278'); slab(g, 270, 34, 42, 92, '#ffe2a0'); slab(g, 270, 94, 42, 32, '#a8a0a0'); slab(g, 290, 30, 3, 96, '#5a6278');
  for (let y = 130; y < VH; y += 12) for (let x = 0; x < VW; x += 24) slab(g, x, y, 24, 12, ((x / 24 + y / 12) | 0) % 2 ? '#e8ecee' : '#d4dce0');
  return t;
}
function counter(g) {
  slab(g, 176, 116, 74, 32, INK); slab(g, 177, 117, 72, 30, '#e8a040'); slab(g, 175, 114, 76, 5, INK); slab(g, 176, 115, 74, 3, '#ffd890'); slab(g, 183, 124, 60, 16, '#c87c28');
  slab(g, 224, 101, 20, 13, INK); slab(g, 225, 102, 18, 11, '#3a3f52'); slab(g, 227, 104, 10, 5, '#8dff9a');
}
// Улица пред магазина
function lot(g, t, { sky = 0, city = 'panel' } = {}) {
  drawBackground(g, city, 40 + sky, 40, t);
  slab(g, 0, 138, VW, 44, '#5c5c68'); slab(g, 0, 138, VW, 2, '#a8a8b4');
  for (let i = -1; i < 9; i++) slab(g, i * 44 - (sky % 44), 162, 22, 3, '#f4f4f0');
}

const INTRO2 = [
  { n: 300, rate: () => 0.42, start() { playMusic('home'); }, step(t) { if (t === 150) sfx('grumble'); }, draw(g, t) {
    room(g, t, { ac: false, hole: true, temp: 43 });
    drawStoyan(g, 'sit', t, 72, 138, { heat: 4 });
    for (let i = 0; i < 6; i++) slab(g, 62 + i * 4, 104 + ((t + i * 13) % 30), 1, 2, '#7fd0f5');
    if (t > 100) speech(g, t < 200 ? 'САМ СИ ГО СЧУПИХ. НА ЖИВО.' : 'ТРЯБВА МИ НОВ КЛИМАТИК!', 104, 92);
    caption(g, t < 150 ? 'ТРИ ДНИ СЛЕД ФИНАЛА. 43 ГРАДУСА В СЯНКА. СЯНКА НЯМА.' : 'ЕДИН ЛАЙК НЕ ОХЛАЖДА. ДЕСЕТ ХИЛЯДИ СЪЩО.');
  } },
  { n: 200, rate: () => 0.62, start() { playMusic('panel'); sfx('honk'); }, step(t) { if (t === 150) sfx('slide'); }, draw(g, t) {
    lot(g, t, { sky: t * 2.4 });
    g.drawImage(golfSide(), Math.round(40 + t * 0.7), 126 + wheelsJig(t));
    for (let i = 0; i < 4; i++) slab(g, 32 + t * 0.7 - i * 9 - (t % 5), 148 - (i % 2) * 3, 5 - i, 4 - (i >> 1), '#c4ccda');
    caption(g, 'ЧЕРЕН ГОЛФ 6. КЛИМАТИКЪТ МУ Е СМЪКНАТ ПРОЗОРЕЦ.');
  } },
  // Среща с Анна
  { n: 360, rate: () => 0.42, start() { playMusic('mall'); }, step(t) { if (t === 90) { sfx('life'); playMusic('love'); } }, draw(g, t) {
    shop(g, t);
    put(g, annaSprite(t > 240 && t % 60 < 30 ? 2 : 0, -1), 212, 138);
    counter(g);
    const x = Math.min(142, 10 + t * 1.7);
    drawStoyan(g, t < 78 ? 'walk' : t < 200 ? 'idle' : 'hug', t, x, GROUND_Y + 4, { heat: t < 90 ? 3 : 1 });
    if (t > 90) { hearts(g, t, 146, 112, 7); if (t < 230) { face(g, annaPortrait('smile'), 160, 24, '#f4a8b8'); drawText(g, 'АННА', 236, 74, { color: '#fff', outline: INK }); } }
    if (t > 230) speech(g, t < 290 ? 'ЗДРАВЕЙ! С ТЕНИСКА ИЛИ БЕЗ?' : 'АЗ СЪМ АННА.', 206, 88);
    caption(g, t < 90 ? 'МАГАЗИН „ТЕХНО-РАЙ“. ВЪТРЕ Е ХЛАДНО. И ПРАЗНО.' : t < 230 ? 'СЪРЦЕТО МУ ПРЕГРЯ. ЗА ПЪРВИ ПЪТ НЕ ОТ ЖЕГАТА.' : 'КАСИЕРКАТА ГО ГЛЕДА В ОЧИЛАТА. ТОЙ НЕ ДИША.');
  } },
  { n: 420, rate: () => 0.4, step(t) { if (t === 240) { playMusic(''); sfx('warn'); } }, draw(g, t) {
    shop(g, t);
    put(g, annaSprite(t > 90 ? 3 : 0, -1), 212, 138);
    counter(g);
    drawStoyan(g, 'idle', t, 142, GROUND_Y + 4, { heat: t > 240 ? 3 : 1 });
    face(g, annaPortrait('sad'), 12, 22, '#8ab0c4');
    const L = [['s', 'ЕДИН КЛИМАТИК, МОЛЯ.'], ['a', 'НЯМА. НИТО ЕДИН.'], ['a', 'СИМОН ГИ ИЗКУПИ. ВСИЧКИТЕ.'], ['a', 'КАЗА: „НА СТОЯН ДА МУ Е ТОПЛО“.']][Math.min(3, Math.floor(t / 105))];
    speech(g, L[1], L[0] === 's' ? 142 : 204, L[0] === 's' ? 108 : 86);
    caption(g, t < 210 ? 'ЕДНА ПРОСТА ПОРЪЧКА.' : 'СИМОН: НАЙ-ОМРАЗНИЯТ ЧОВЕК НА СТОЯН. ЧУЛ Е ЗА ПОДВИЗИТЕ МУ.');
  } },
  { n: 240, rate: (t) => (t < 70 ? 0.5 : 0.75), step(t) { if (t === 70) sfx('roar'); }, draw(g, t) {
    const red = clamp(t / 70, 0, 1);
    shakeAt(g, t > 70 ? 7 : red * 2, () => {
      slab(g, -8, -8, VW + 16, VH + 16, t > 70 ? (t % 8 < 4 ? '#c8402c' : '#e86a30') : '#cfe0e4');
      drawPortrait(g, t > 70 ? 'furious' : 'angry', 64, -6, { t, red, scale: 3 });
    });
    if (t > 70) drawText(g, 'СИМОООН!!!', VW / 2, 140, { scale: 3, align: 'center', color: '#ffe36b', outline: INK });
  } },
  // Поканата
  { n: 420, rate: () => 0.42, start() { playMusic('love'); }, step(t) { if (t === 210) sfx('life'); }, draw(g, t) {
    shop(g, t);
    put(g, annaSprite(t > 210 ? 3 : 0, -1), 212, 138);
    counter(g);
    drawStoyan(g, t < 200 ? 'idle' : 'win', t, 142, GROUND_Y + 4, { heat: 1 });
    if (t > 210) { face(g, annaPortrait('love'), 12, 22, '#f4a8b8'); hearts(g, t, 178, 104, 8); }
    const L = [['s', 'АННА... ТАКОВА...'], ['s', 'ИСКАШ ЛИ ДА ПИЕМ ПО АЙРЯН?'], ['a', 'С ТЕБ? ДОРИ НА СЛЪНЦЕ!'], ['s', 'ЩЕ ДОНЕСА И КЛИМАТИК!']][Math.min(3, Math.floor(t / 105))];
    speech(g, L[1], L[0] === 's' ? 142 : 206, L[0] === 's' ? 108 : 86);
    caption(g, t < 210 ? 'ВЪПРЕКИ ВСИЧКО СЪБРА СМЕЛОСТ.' : 'НАЙ-ДОБРИЯТ ДЕН ОТ ЦЯЛОТО ЛЯТО.');
  } },
  // Симон гледа отстрани
  { n: 300, rate: () => 0.42, start() { playMusic('basement'); }, draw(g, t) {
    shop(g, t);
    slab(g, 0, 0, VW, VH, '#1a102080');
    for (let i = 0; i < 4; i++) { slab(g, 196 + (i % 2) * 34, 92 + (i >> 1) * 27, 33, 26, INK); slab(g, 197 + (i % 2) * 34, 93 + (i >> 1) * 27, 31, 24, '#c0905c'); slab(g, 210 + (i % 2) * 34, 93 + (i >> 1) * 27, 6, 24, '#e8d4a8'); }
    put(g, simonSprite(t > 160 ? 7 : 6, -1), 176);
    face(g, simonPortrait(t > 200 ? 'smug' : 'mad'), 40, 40, '#5a4a6c');
    drawText(g, 'СИМОН', 72, 108, { align: 'center', color: '#ffe36b', outline: INK });
    speech(g, t < 100 ? 'АЙРЯН?! С НЕГО?!' : t < 200 ? 'КЛИМАТИЦИТЕ НЕ СТИГАТ, ЗНАЧИ.' : 'ЩЕ ВЗЕМА И АННА.', 190, 84);
    caption(g, 'НЯКОЙ ГЛЕДА ИЗ ЗАД КАШОНИТЕ.');
  } },
  // Отвличането
  { n: 330, rate: (t) => (t < 200 ? 0.5 : 0.7), start() { playMusic('boss'); }, step(t) { if (t === 60) sfx('cluck'); if (t === 120) sfx('crash'); if (t === 190) sfx('honk'); }, draw(g, t) {
    lot(g, t);
    const go = Math.max(0, t - 190), jx = 150 + go * go * 0.03, run = t < 120;
    g.drawImage(golfSide(), 6, 120);
    if (jx < 400) g.drawImage(jeepSide(1), Math.round(jx), 108 + (t > 120 ? wheelsJig(t) : 0));
    if (run) { const x = 90 + t * 0.75; put(g, annaSprite(4, 1), x + 14 + (t % 6 < 3 ? 1 : 0), 140); put(g, simonSprite((t >> 3) % 2, 1), x - 6); speech(g, 'ПУСНИ МЕ, БЕ!', x + 20, 90); }
    else if (jx < 330) { g.drawImage(annaSprite(4, -1), 0, 0, 44, 22, Math.round(jx + 14), 104, 44, 22); speech(g, t < 200 ? 'СТОЯНЕЕЕ!' : 'ПОМОООЩ!', jx + 40, 98); }
    if (t > 210) for (let i = 0; i < 10; i++) slab(g, jx - 10 - i * 7 + hash2(i, t >> 2) * 6, 140 - hash2(i, 5) * 9, 5, 4, '#c4ccda');
    if (t > 230) { drawStoyan(g, 'run', t, Math.min(60, -10 + (t - 230) * 1.6), 150, { heat: 4 }); speech(g, 'АННААА!!!', 72, 112); }
    caption(g, t < 120 ? 'СИМОН НЕ ПИТА. СИМОН ВЗЕМА.' : t < 230 ? 'И КЛИМАТИЦИТЕ. И АННА.' : 'ТОВА ВЕЧЕ НЕ Е ЗА КЛИМАТИК.');
  } },
  { n: 230, rate: (t) => (t < 120 ? 0.5 : 0.75), start() { playMusic('chase'); }, step(t) { if (t === 20) sfx('crate'); if (t === 70) sfx('grumble'); if (t === 130) { sfx('roar'); sfx('slide'); } }, draw(g, t) {
    shakeAt(g, t > 120 ? 5 : 0, () => {
      lot(g, t, { sky: Math.max(0, t - 130) * 5 });
      const x = t < 130 ? 120 : 120 + (t - 130) * 2.6;
      g.drawImage(golfSide(), Math.round(x), 122 + (t > 60 ? wheelsJig(t) : 0));
      if (t > 110) for (let i = 0; i < 16; i++) slab(g, x - i * 7 - hash2(i, t >> 1) * 8, 150 - hash2(i, t >> 2) * 14, 7 - (i >> 2), 6 - (i >> 2), i % 2 ? '#ffffff' : '#c4ccda');
      if (t < 120) { panelBox(g, 12, 26, 64, 64, '#c8402c'); drawPortrait(g, 'furious', 12, 26, { t }); }
      if (t > 130) drawText(g, 'ДРЪЖ СЕ, АННА!', VW / 2, 60, { scale: 2, align: 'center', color: '#ffe36b', outline: INK });
    });
    caption(g, '140 КОНЯ, ЕДИН ГОЛФ И НУЛА ТЪРПЕНИЕ.');
  } },
];
export class Intro2Scene extends Story {
  constructor(game, { part = 0 } = {}) {
    super(game, INTRO2, part);
    this.canSkip = true;
  }
  finish() {
    save.seenIntro2 = true;
    storeSave();
    this.game.go('play', { level: levelIndex(11) });
  }
}

// --- Спасяването
function vip(g, t) {
  drawBackground(g, 'club', 30, 0, t);
  slab(g, 0, 138, VW, 44, '#2c2048');
  for (let i = 0; i < 20; i++) slab(g, i * 16, 138, 15, 6, ['#ff5ac8', '#4bd4e8', '#ffe36b'][(i + (t >> 4)) % 3]);
}
const RESCUE = [
  { n: 260, rate: () => 0.5, start() { playMusic('love'); }, step(t) { if (t === 60) sfx('crash'); }, draw(g, t) {
    vip(g, t);
    slab(g, 226, 70, 50, 68, INK); slab(g, 228, 72, 46, 66, '#4a2a5c'); drawText(g, 'VIP', 251, 58, { align: 'center', color: '#ffe36b', outline: INK });
    if (t > 60) for (let i = 0; i < 9; i++) { const k = t - 60; slab(g, 236 + (hash2(i, 1) - 0.6) * k * 2, 90 + (hash2(i, 2) - 0.6) * k * 2 + k * k * 0.03, 6, 8, '#8c4aa0'); } else slab(g, 230, 74, 42, 64, '#8c4aa0');
    if (t > 80) put(g, annaSprite(t % 40 < 20 ? 2 : 4, -1), 250, 138);
    const x = Math.min(170, 30 + t * 2);
    drawStoyan(g, t < 60 ? 'run' : t < 80 ? 'punch' : 'idle', t < 80 ? t - (t < 60 ? 0 : 60) : t, x, 139, {});
    if (t > 100) speech(g, 'СТОЯНЕ! ЗНАЕХ СИ!', 240, 84);
    caption(g, 'ВРАТАТА НЕ СЕ ПРЕДАДЕ ЛЕСНО. ОКОЛО ЕДНА СЕКУНДА.');
  } },
  { n: 420, rate: () => 0.42, step(t) { if (t === 110) sfx('life'); }, draw(g, t) {
    vip(g, t);
    drawStoyan(g, t < 220 ? 'hug' : 'idle', t, 148, 139, {});
    put(g, annaSprite(t < 220 ? 3 : 0, -1), 172, 138);
    hearts(g, t, 160, 100, 9);
    face(g, annaPortrait(t < 105 ? 'love' : t < 210 ? 'smile' : 'shock'), 20, 24, '#f4a8b8');
    speech(g, ['ДЪЛЖИШ МИ ЕДИН АЙРЯН!', 'А КЛИМАТИКЪТ?', 'СИМОН ГИ ТОВАРИ НА ПЛАЖА!', 'ИДВАМ С ТЕБ. ИМАМ ДВА ЧЕХЪЛА!'][Math.min(3, Math.floor(t / 105))], 190, 86);
    caption(g, t < 210 ? 'АННА Е СПАСЕНА. АЙРЯНЪТ Е ПОД ВЪПРОС.' : 'ЕДИН КЛИМАТИК ЗА ДВАМА. ТОВА Е ПЛАНЪТ.');
  } },
  { n: 220, rate: () => 0.55, start() { playMusic('chase'); sfx('honk'); }, draw(g, t) {
    lot(g, t, { sky: t * 4, city: 'train' });
    g.drawImage(golfSide(true), Math.round(70 + t * 0.5), 124 + wheelsJig(t));
    if (t > 60) speech(g, 'ДАЙ ГАЗ, СТОЯНЕ!', 110 + t * 0.5, 118);
    caption(g, 'ГОЛФЪТ ВЕЧЕ Е С ДВАМА ДУШИ И ВСЕ ТАКА БЕЗ КЛИМАТИК.');
  } },
];
export class RescueScene extends Story {
  constructor(game, args = {}) {
    super(game, RESCUE, args.part || 0);
    this.canSkip = true;
    this.args = args;
  }
  finish() {
    if (this.args.run) this.game.go('result', { level: this.args.level, run: this.args.run });
    else this.game.go('map');
  }
}

// --- Финалът: арест, апартамент, на живо
const GOAL = 20000, SHOW = 820;
const TALKS = [
  [30, 'баба_Пена', 'Най-после си намери момиче!'], [100, 'полицай_Петров', 'Гледаме те. Буквално.'], [170, 'мартин_инфо', 'Аз ги запознах!'], [240, 'чихуахуа', 'Джаф!'],
  [310, 'симон_бизнес', 'Това е МОЯТ климатик!'], [380, 'фреон_истински', 'Мърр. Поздрави на Анна.'], [450, 'гларус_варна', 'Дължа ти 15 стотинки.'], [530, 'домоуправител', 'Асансьорът вече е 18 лв.'],
  [610, 'полицай_Петров', 'Гривната да се зарежда!'], [690, 'баба_Пена', 'Кога е сватбата?'],
];
// Гривната на глезена мига
export function anklet(g, x, y, t) {
  slab(g, x - 4, y - 5, 9, 6, INK); slab(g, x - 3, y - 4, 7, 4, '#4a4f60'); slab(g, x - 1, y - 4, 3, 4, '#8a93a8'); slab(g, x, y - 3, 1, 2, t % 40 < 20 ? '#ff3a2c' : '#5a1c18');
}
export const siren = (g, t) => { g.globalAlpha = 0.16; slab(g, 0, 0, VW, VH, t % 20 < 10 ? '#ff3a2c' : '#2f6fff'); g.globalAlpha = 1; };
const ENDING2 = [
  { n: 300, rate: () => 0.5, start() { playMusic('love'); }, step(t) { if (t === 190) sfx('warn'); }, draw(g, t) {
    drawBackground(g, 'villa', 60, 50, t);
    slab(g, 0, 140, VW, 42, '#d8c0a0'); slab(g, 0, 140, VW, 2, '#fff6e4');
    put(g, simonSprite(3, -1), 250, 146);
    for (let i = 0; i < 3; i++) g.drawImage(ART.star(), Math.round(247 + Math.cos(t * 0.15 + i * 2.1) * 14), Math.round(98 + Math.sin(t * 0.15 + i * 2.1) * 3));
    g.drawImage(acSprite(), 120, 118);
    drawStoyan(g, 'win', t, 100, 146, {});
    put(g, annaSprite(t % 40 < 20 ? 2 : 3, -1), 74, 146);
    hearts(g, t, 90, 100, 6);
    speech(g, t < 110 ? 'ВЗЕМИ СИ ГО... САМО НЕ МЕ БИЙ...' : t < 200 ? 'ЕДИН СТИГА. НИЕ СМЕ СКРОМНИ.' : 'СТОЯНЕ... ЧУВАШ ЛИ СИРЕНИ?', t < 110 ? 216 : 108, t < 110 ? 96 : 100);
    if (t > 190) siren(g, t);
    caption(g, 'СИМОН Е ПОБЕДЕН. КЛИМАТИКЪТ Е ТЕХЕН. ПОЧТИ.');
  } },
  { n: 420, rate: () => 0.42, start() { playMusic('basement'); }, step(t) { if (t % 60 === 1) sfx('honk'); if (t === 300) sfx('crate'); }, draw(g, t) {
    drawBackground(g, 'villa', 60, 50, t);
    slab(g, 0, 140, VW, 42, '#d8c0a0'); slab(g, 0, 140, VW, 2, '#fff6e4');
    siren(g, t);
    put(g, simonSprite(7, -1), 284, 146);
    put(g, copSprite(2, 1), 60, 146);
    put(g, copSprite((t >> 4) % 2, -1), 214, 146);
    drawStoyan(g, 'hurt', t, 110, 146, { heat: 2 });
    put(g, annaSprite(4, -1), 160, 146);
    const L = [['p', 'СТОЯН КОЛЕВ? ВИЕ СТЕ АРЕСТУВАН.'], ['s', 'АЗ?! ТОЙ ОТКРАДНА ЦЯЛОТО ЛЯТО!'], ['p', 'ПЕТ ЗАКОНА, ШЕСТ РАДАРА И ЕДНА ТЕРАСА.'], ['p', 'ДОМАШЕН АРЕСТ!']][Math.min(3, Math.floor(t / 105))];
    speech(g, L[1], L[0] === 'p' ? 112 : 140, L[0] === 'p' ? 98 : 112);
    caption(g, t < 300 ? 'ПОЛИЦИЯТА ПРИСТИГА ТОЧНО КОГАТО ВСИЧКО СВЪРШИ.' : 'КЛИМАТИКЪТ ТРЪГВА С НЕГО. КАТО ВЕЩЕСТВЕНО ДОКАЗАТЕЛСТВО.');
  } },
  { n: 330, rate: () => 0.45, start() { playMusic('home'); }, step(t) { if (t === 60) sfx('mode'); if (t === 120) sfx('power'); }, draw(g, t) {
    const on = t > 110;
    room(g, t, { ac: true, temp: on ? Math.max(18, 40 - (t - 110) * 0.2) : 40 });
    drawStoyan(g, 'sit', t, 62, 138, {});
    put(g, annaSprite(on ? 3 : 0, -1), 128, 146);
    if (t > 190) {
      panelBox(g, 176, 66, 118, 66, '#4a5a6c');
      slab(g, 222, 70, 24, 40, '#e0a080'); slab(g, 214, 110, 44, 12, '#e0a080'); slab(g, 214, 119, 46, 4, '#c8402c');
      slab(g, 217, 88, 34, 14, INK); slab(g, 218, 89, 32, 12, '#4a4f60'); slab(g, 228, 87, 12, 16, '#8a93a8'); slab(g, 232, 92, 4, 4, t % 40 < 20 ? '#ff3a2c' : '#5a1c18');
      if (t % 40 < 20) drawText(g, 'БИП', 268, 74, { color: '#ff7a4a', outline: INK });
    } else hearts(g, t, 98, 92, 5);
    caption(g, t < 190 ? 'ПАНЕЛКАТА. АННА. КЛИМАТИК. 18 ГРАДУСА.' : 'И ЕДНА МАЛКА ПОДРОБНОСТ НА ГЛЕЗЕНА.');
  } },
  { n: SHOW, clean: true, rate: () => 0.55, start() { playMusic('title'); }, step(t) { if (t % 26 === 0) sfx('coin'); if (t === 640) sfx('warn'); }, draw(g, t) {
    live(g, t, Math.min(GOAL, Math.floor(GOAL * Math.pow(t / SHOW, 1.8))), 'happy', { comments: TALKS, guest: () => {
      drawPortrait(g, t > 640 && t < 720 ? 'shocked' : 'happy', 14, 56, { t, scale: 1 });
      g.drawImage(annaPortrait(t > 640 && t < 720 ? 'shock' : t % 160 < 100 ? 'smile' : 'love'), 98, 56);
      hearts(g, t, 92, 78, 5);
      if (t > 400) { slab(g, 60, 124, 72, 22, INK); slab(g, 61, 125, 70, 20, '#e0a080'); slab(g, 61, 141, 70, 4, '#c8402c'); slab(g, 84, 122, 22, 24, INK); slab(g, 85, 123, 20, 22, '#4a4f60'); slab(g, 92, 130, 6, 6, t % 30 < 15 ? '#ff3a2c' : '#5a1c18'); }
    } });
  } },
  { n: 420, rate: () => 0.5, start() { playMusic('love'); }, step(t) { if (t > 60 && t < 230 && t % 20 === 0) sfx('move'); if (t === 170) sfx('laser'); if (t === 230) sfx('ok'); }, draw(g, t) {
    // Гривната пищи, щом излезе до вратата за пицата
    const out = span(t, 40, 160), back = span(t, 200, 260), x = 86 + (out - back) * 184, bad = t > 160 && t < 236;
    room(g, t, { ac: true, temp: 18, door: true });
    put(g, annaSprite(t > 260 ? 3 : bad ? 4 : 0, x > 130 ? 1 : -1), 128, 146);
    drawStoyan(g, t < 40 || t > 260 ? 'hug' : bad ? 'idle' : 'walk', t, x, 146, { dir: t > 200 && t < 262 ? -1 : 1 });
    anklet(g, x - 3, 144, bad ? t * 4 : t);
    if (bad) { siren(g, t); drawText(g, 'БИИИП! БИИИП!', VW / 2, 60, { scale: 2, align: 'center', color: '#ff5a4a', outline: INK }); speech(g, 'САМО ДО АСАНСЬОРА, БЕ!', 226, 104); }
    if (t > 262) { hearts(g, t, 108, 96, 10); speech(g, t < 340 ? 'НИЩО. ВЪТРЕ Е ПО-ХЛАДНО.' : 'АЙРЯН?', 128, 92); }
    caption(g, t < 262 ? 'ДО ВРАТАТА: ШЕСТ МЕТРА. ПОЗВОЛЕНИ: ПЕТ.' : 'ВСИЧКО Е НАРЕД. ПРОСТО НЕ МОЖЕ ДА ИЗЛЕЗЕ.');
  } },
];
export class Ending2Scene extends Story {
  constructor(game, { part = 0 } = {}) {
    super(game, ENDING2, part);
    this.canSkip = true;
  }
  finish() {
    save.finished2 = true;
    storeSave();
    this.game.go('credits', { two: true });
  }
}
