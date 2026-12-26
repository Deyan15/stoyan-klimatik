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
import { annaSprite, simonSprite, copSprite } from '../art/cast2.js';
import { banditSprite, donSprite, llamaSprite, parrotSprite, kickerSprite, frogSprite, caimanSprite, planeSide } from '../art/cast3.js';
import { golfSide } from '../art/cars.js';
import { guardSprite, droneSprite, gullSprite, dogSprite, scooterSprite, mimicSprite } from '../art/foes2.js';
import { LEVELS, levelIndex } from '../levels/index.js';
import { INK, fmtTime, panelBox, tapIn, drawBack, backTapped } from './scenes.js';

// Трите свята на картата: 30 нива, по 10 на страница
const NODES = [[30, 112], [70, 84], [40, 62], [92, 36], [138, 60], [126, 104], [178, 116], [222, 88], [206, 46], [280, 62],
  [28, 62], [76, 34], [120, 56], [84, 82], [34, 104], [96, 116], [150, 104], [200, 110], [252, 90], [286, 62],
  [32, 38], [80, 46], [48, 78], [30, 110], [88, 112], [120, 82], [140, 44], [186, 68], [226, 106], [282, 74]];
const LANDS = ['#c9a878', '#6cb04a', '#e0b070', '#e89cc0', '#4a4a7c', '#6c6a74', '#54bcd4', '#b08878', '#7c8aa8', '#c8e8f8',
  '#8c8a94', '#a8a49c', '#d8b8d0', '#c86c50', '#c8a468', '#7c4c9c', '#f0d890', '#5c6a5c', '#6c8ca0', '#8cc070',
  '#a8b8c8', '#d88c74', '#e8b45c', '#7c7884', '#f0b4a0', '#a8bcc4', '#4c9c48', '#24744c', '#5c5468', '#c87c4c'];
const HEADS = ['КЪМ КЛИМАТИКА', 'КЪМ СИМОН', 'КЪМ ДОНА'], MAP_SONGS = ['title', 'chase', 'bogota'];

function mapCanvas(world) {
  const [c, g] = makeCanvas(VW, 136), P = NODES.slice(world * 10, world * 10 + 10);
  for (let y = 0; y < 136; y += 2)
    for (let x = 0; x < VW; x += 2) {
      const X = x + world * 500, n = hash2(X, y), wob = Math.sin(X * 0.06) * 5 + Math.sin(y * 0.09 + X * 0.02) * 5;
      const edge = Math.min(x - 6, VW - 6 - x, y - 18, 134 - y) + wob;
      if (edge < 0) { g.fillStyle = edge > -3 ? '#d6f6ff' : n > 0.96 ? '#7cc8e8' : '#3c94c8'; g.fillRect(x, y, 2, 2); continue; }
      let best = 0, d0 = 1e9;
      P.forEach(([a, b], i) => { const d = Math.hypot(x - a, (y - b) * 1.2) + n * 9 + wob; if (d < d0) { d0 = d; best = i + world * 10; } });
      g.fillStyle = edge < 4 ? '#f0dca4' : n > 0.9 ? mixHex(LANDS[best], '#ffffff', 0.25) : n < 0.1 ? mixHex(LANDS[best], '#1a1020', 0.18) : LANDS[best];
      g.fillRect(x, y, 2, 2);
    }
  for (let i = 0; i < 9; i++) {
    const [a, b] = P[i], [p, q] = P[i + 1], n = Math.round(Math.hypot(p - a, q - b) / 7);
    for (let k = 1; k < n; k++) { const x = Math.round(a + ((p - a) * k) / n), y = Math.round(b + ((q - b) * k) / n + Math.sin((k / n) * Math.PI) * 5); g.fillStyle = INK; g.fillRect(x - 2, y - 2, 5, 5); g.fillStyle = '#fff6d8'; g.fillRect(x - 1, y - 1, 3, 3); }
  }
  return c;
}
const ICONS = [() => grannySprite(0, 1), () => chickenSprite(0, 1, false), () => jarSprite(0), () => bearSprite(false, 0, 1), () => pigeonSprite(0, 1), () => martinSprite(2, 1), () => ART.umbrella(), () => managerSprite(0, 1), () => acSprite(), () => freonSprite(0, 1),
  () => golfSide(), () => scooterSprite(0, 1), () => mimicSprite(1, 1), () => guardSprite(0, 1), () => dogSprite(0, 1), () => annaSprite(0, 1), () => gullSprite(1, 1), () => golfSide(true), () => droneSprite(0), () => simonSprite(0, 1),
  () => planeSide(1), () => llamaSprite(0, 1), () => banditSprite(0, 1), () => kickerSprite(2, 1), () => ART.umbrella(), () => parrotSprite(0, 1), () => ART.barrel(0), () => frogSprite(0, 1), () => banditSprite(2, 1, 1), () => donSprite(0, 1)];

export class MapScene {
  constructor(game, { at, expand } = {}) {
    this.game = game;
    this.t = 0;
    // expand: номерът на новия свят, който се отваря след финала
    this.i = expand ? expand * 10 : Math.min(at ?? save.unlocked - 1, save.unlocked - 1);
    // Коя страница се вижда: 0 до 2, плъзга се плавно
    this.pan = expand ? expand - 1 : this.page;
    this.wait = expand ? 200 : 0;
    [this.x, this.y] = NODES[this.i];
    playMusic(MAP_SONGS[this.page]);
  }
  get page() { return Math.floor(this.i / 10); }
  start() {
    sfx('ok');
    if (this.i === 10 && !save.seenIntro2) this.game.go('intro2');
    else if (this.i === 20 && !save.seenIntro3) this.game.go('intro3');
    else this.game.go('play', { level: levelIndex(this.i + 1) });
  }
  pick(to) {
    const was = this.page;
    this.dir = NODES[to][0] < NODES[this.i][0] ? -1 : 1;
    this.i = to;
    if (this.page !== was) {
      [this.x, this.y] = NODES[to];
      playMusic(MAP_SONGS[this.page]);
    }
  }
  // Жълтите надписи горе: предишен и следващ свят
  flip(d) {
    const to = (this.page + d) * 10 + (d < 0 ? 9 : 0);
    if (to < 0 || to >= 30) return;
    if (to >= save.unlocked) return sfx('whiff');
    sfx('move');
    this.pick(to);
  }
  update() {
    this.t++;
    if (this.wait > 0) {
      if (--this.wait === 120) sfx('power');
      if (this.wait < 120) this.pan += (this.page - this.pan) * 0.05;
      return;
    }
    const p = input.pressed, [nx, ny] = NODES[this.i];
    this.pan += (this.page - this.pan) * 0.16;
    this.x += (nx - this.x) * 0.2;
    this.y += (ny - this.y) * 0.2;
    const d = p.right || p.up ? 1 : p.left || p.down ? -1 : 0;
    if (d) {
      const to = this.i + d;
      if (to < 0 || to >= 30) return;
      if (to >= save.unlocked) return sfx('whiff');
      this.pick(to);
      sfx('move');
    }
    if (p.jump || p.ok || p.shoot) return this.start();
    if (p.pause || backTapped()) return this.game.go('title');
    if (!input.tap) return;
    // Докосване: ниво се пуска направо, надписите горе сменят света
    if (tapIn(258, 0, 62, 26)) return this.flip(1);
    if (tapIn(194, 0, 62, 26)) return this.flip(-1);
    if (input.tap.y > 134) return this.start();
    let to = -1, near = 18;
    for (let i = this.page * 10; i < this.page * 10 + 10; i++) { const r = Math.hypot(input.tap.x - NODES[i][0], input.tap.y - NODES[i][1]); if (r < near) { near = r; to = i; } }
    if (to < 0) return;
    if (to >= save.unlocked) return sfx('whiff');
    this.pick(to);
    this.start();
  }
  draw(g) {
    const t = this.t;
    for (const w of [0, 1, 2]) {
      const ox = Math.round((w - this.pan) * VW);
      if (Math.abs(ox) >= VW) continue;
      g.drawImage(cached('map' + w, () => mapCanvas(w)), ox, 0);
      for (let i = w * 10; i < w * 10 + 10; i++) {
        const [nx, y] = NODES[i], x = nx + ox, open = i < save.unlocked, L = save.levels[i + 1], all = L && L.parts.every(Boolean);
        g.fillStyle = INK;
        g.fillRect(x - 9, y - 7, 18, 14);
        g.fillStyle = !open ? '#6a6474' : all ? '#ffd23c' : L ? '#4fae5a' : t % 30 < 15 ? '#ff7a4a' : '#e8432f';
        g.fillRect(x - 8, y - 6, 16, 12);
        drawText(g, open ? (i % 10) + 1 : '?', x, y - 4, { align: 'center', color: '#fff', outline: INK });
      }
    }
    g.fillStyle = INK;
    g.fillRect(0, 0, VW, 21);
    if (!this.wait) drawStoyan(g, Math.abs(NODES[this.i][0] - this.x) > 3 ? 'run' : 'idle', t, Math.round(this.x + (this.page - this.pan) * VW), Math.round(this.y) - 8, { dir: this.dir || 1 });
    drawText(g, HEADS[this.page], 134, 7, { align: 'center', color: '#ffd23c' });
    drawBack(g);
    if (save.unlocked > 10) {
      if (this.page > 0) { panelBox(g, 197, 4, 56, 14, '#3f7a6c'); drawText(g, '← СВЯТ ' + this.page, 225, 8, { align: 'center', outline: INK }); }
      if ((this.page + 1) * 10 < Math.min(30, save.unlocked)) { panelBox(g, 260, 4, 56, 14, '#3f7a6c'); drawText(g, `СВЯТ ${this.page + 2} →`, 288, 8, { align: 'center', outline: INK }); }
    }
    const D = LEVELS[levelIndex(this.i + 1)], L = save.levels[this.i + 1];
    g.fillStyle = INK;
    g.fillRect(0, 134, VW, 46);
    g.fillStyle = '#ffd23c';
    g.fillRect(0, 134, VW, 1);
    if (this.wait) return drawText(g, 'КАРТАТА СЕ РАЗШИРЯВА!', VW / 2, 148, { scale: 2, align: 'center', color: t % 20 < 10 ? '#ffe36b' : '#ff9d3c' });
    const ic = ICONS[this.i](), k = Math.min(1, 38 / ic.height, 62 / ic.width), h = Math.round(ic.height * k), w = Math.round(ic.width * k);
    g.drawImage(ic, 34 - Math.round(w / 2), 176 - h, w, h);
    drawText(g, `${(this.i % 10) + 1}. ${D.name}`, 70, 139, { color: '#ffe36b' });
    drawText(g, L ? 'НАЙ-ДОБРО ВРЕМЕ ' + fmtTime(L.time) : D.intro, 70, 152, { color: '#ffe9d0' });
    drawText(g, input.touch ? 'ДОКОСНИ НИВО, ЗА ДА ГО ПУСНЕШ' : '←→ ИЗБОР  SPACE ИГРАЙ  P НАЗАД', 70, 166, { color: '#9a90b0' });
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
const PARADE2 = [
  ['БАБА С БАСТУН', (t) => grannySprite((t >> 4) % 2, -1)], ['ОХРАНИТЕЛ', (t) => guardSprite((t >> 4) % 2, -1)], ['ТРОТИНЕТКАР', (t) => scooterSprite((t >> 3) % 2, -1)],
  ['ЧИХУАХУА', (t) => dogSprite((t >> 3) % 2, -1)], ['КАШОН С КРАЧЕТА', (t) => mimicSprite(1 + ((t >> 3) % 2), -1)], ['ДРОН', (t) => droneSprite((t >> 1) % 2), 2], ['КРАДЛИВА ЧАЙКА', (t) => gullSprite((t >> 3) % 2, -1), 2],
  ['МАРТИН (ПАК ОТ НЕГО)', (t) => martinSprite(t % 160 < 80 ? 2 : 1, -1)], ['ГОЛФ 6', () => golfSide()], ['ПОЛИЦАЙ', () => copSprite(0, -1)], ['СИМОН', () => simonSprite(3, -1)], ['АННА', (t) => annaSprite((t >> 4) % 2, -1)], ['НОВИЯТ КЛИМАТИК', () => acSprite()],
];
const PARADE3 = [
  ['БАНДИТ С ШАПКА', (t) => banditSprite((t >> 4) % 2, -1)], ['ЛАМА', (t) => llamaSprite((t >> 3) % 2, -1)], ['ПАПАГАЛ ДОНОСНИК', (t) => parrotSprite((t >> 2) % 2, -1), 2], ['ХЛАПЕ С ТОПКА', (t) => kickerSprite((t >> 3) % 3, -1)],
  ['ЖАБКА', (t) => frogSprite((t >> 4) % 2, -1), 1], ['КАЙМАН', (t) => caimanSprite((t >> 5) % 2, -1)], ['БЪЧВА КАФЕ', (t) => ART.barrel((t >> 2) % 8)], ['МАРТИН (СТАВА НАВИК)', (t) => martinSprite(t % 160 < 80 ? 4 : 1, -1)],
  ['ДОН МУСТАЧО', (t) => donSprite(t % 160 < 80 ? 3 : 5, -1)], ['ПОЛИЦАЙ ПЕТРОВ', () => copSprite(0, -1)], ['САМОЛЕТЪТ', () => planeSide(-1), 2], ['ЗЛАТНИЯТ КЛИМАТИК', () => ART.goldAc(false)],
];
const GAP = 124;

export class CreditsScene {
  constructor(game, { two = false, three = false } = {}) {
    this.game = game;
    this.t = 0;
    this.two = two;
    this.three = three;
    this.parade = three ? PARADE3 : two ? PARADE2 : PARADE;
    playMusic(three ? 'bogota' : two ? 'chase' : 'title');
    const st = save.stats, parts = Object.entries(save.levels).reduce((n, [id, l]) => n + (Math.ceil(id / 10) === (three ? 3 : two ? 2 : 1) ? l.parts.filter(Boolean).length : 0), 0);
    this.lines = three ? [
      ['СВЯТ 3: СТОЯН В КОЛУМБИЯ', '#ffd23c'], [''], ['В ГЛАВНАТА РОЛЯ', '#9ad8ff'], ['СТОЯН КОЛЕВ, ТУРИСТ'], [''], ['В РОЛЯТА НА МУСТАКА', '#9ad8ff'], ['ДОН МУСТАЧО'], [''],
      ['ИЗПЯ ВСИЧКО НА ПОЛИЦИЯТА', '#9ad8ff'], ['МАРТИН, ЗА ЧЕТИРИ БАНИЧКИ'], [''], ['МЕДИЦИНСКИ ЕКИП', '#9ad8ff'], ['ЕДИН АСПИРИН'], [''], ['ТВОЯТ РЕЗУЛТАТ', '#9ad8ff'],
      ['ВРЕМЕ  ' + fmtTime(st.time)], ['ПАДАНИЯ И ПРЕГРЯВАНИЯ  ' + st.deaths], ['НАМЕРЕНИ ЧАСТИ  ' + parts + ' ОТ 30'], [parts === 30 ? 'СТИГАТ И ЗА КЛИМАТИК В КИЛИЯТА!' : 'ОСТАНАЛИТЕ ЧАСТИ СА В КОЛУМБИЯ...', '#8dff9a'],
      [''], ['НИТО ЕДНА ЛАМА НЕ Е ОБИДЕНА.'], ['ДОМАТИТЕ НА БАБА ПЕНА: ДА.'],
    ] : two ? [
      ['СВЯТ 2: ЛЮБОВ И ФРЕОН', '#ffd23c'], [''], ['В ГЛАВНИТЕ РОЛИ', '#9ad8ff'], ['СТОЯН КОЛЕВ'], ['АННА ОТ КАСАТА'], [''], ['ИЗКУПИ ВСИЧКО', '#9ad8ff'], ['СИМОН'], [''],
      ['ПАК ИЗДАДЕ ВСИЧКО', '#9ad8ff'], ['МАРТИН. ТОЗИ ПЪТ БЕЗ БАНИЧКИ.'], [''], ['КАСКАДЬОР', '#9ad8ff'], ['ЕДИН ЧЕРЕН ГОЛФ 6'], [''], ['ТВОЯТ РЕЗУЛТАТ', '#9ad8ff'],
      ['ВРЕМЕ  ' + fmtTime(st.time)], ['ПАДАНИЯ И ПРЕГРЯВАНИЯ  ' + st.deaths], ['НАМЕРЕНИ ЧАСТИ  ' + parts + ' ОТ 30'], [parts === 30 ? 'ИМА ГИ И ЗА РЕЗЕРВЕН КЛИМАТИК!' : 'ОСТАНАЛИТЕ ЧАСТИ ТЕ ЧАКАТ...', '#8dff9a'],
      [''], ['БАБИТЕ ПРЕСИЧАХА САМИ.'], ['НА СТОЯН МУ ОСТАВАТ ШЕСТ МЕСЕЦА'], ['ВКЪЩИ, НА ПРОХЛАДНО.'],
    ] : [
      ['СТОЯН И ОТКРАДНАТИЯТ КЛИМАТИК', '#ffd23c'], [''], ['В ГЛАВНАТА РОЛЯ', '#9ad8ff'], ['СТОЯН КОЛЕВ'], [''], ['В РОЛЯТА НА ЗЛОДЕЯ', '#9ad8ff'], ['ФРЕОН (БЕШЕ МУ СТУДЕНО)'], [''],
      ['ИЗДАДЕ АДРЕСА', '#9ad8ff'], ['МАРТИН, ЗА ДВЕ БАНИЧКИ'], [''], ['ПОЧИНА НА СНИМКИТЕ', '#9ad8ff'], ['ЕДИН КЛИМАТИК'], [''], ['ТВОЯТ РЕЗУЛТАТ', '#9ad8ff'],
      ['ВРЕМЕ  ' + fmtTime(st.time)], ['ПАДАНИЯ И ПРЕГРЯВАНИЯ  ' + st.deaths], ['НАМЕРЕНИ ЧАСТИ  ' + parts + ' ОТ 30'], [parts === 30 ? 'ОТ ЧАСТИТЕ СТАВА НОВ КЛИМАТИК!' : 'С 30 ЧАСТИ СТАВА НОВ КЛИМАТИК...', '#8dff9a'],
      [''], ['НИТО ЕДНА БАБА НЕ Е ПОСТРАДАЛА'], ['ПРИ СЪЗДАВАНЕТО НА ТАЗИ ИГРА.'],
    ];
    this.len = Math.max(this.lines.length * 14 + 130, 0) / 0.2;
    this.end = Math.max(this.len, (this.parade.length * GAP + 380) / 0.9);
  }
  update() {
    const p = input.pressed;
    if (input.tap) this.fast = !this.fast;
    this.t += input.down.jump || input.down.right || (input.touch && this.fast) ? 4 : 1;
    if (this.t > this.end + 60 && (p.jump || p.ok || p.pause || p.shoot || input.tap)) this.game.go(this.three ? 'title' : 'map', this.three ? {} : { expand: this.two ? 2 : 1 });
  }
  draw(g) {
    const t = this.t;
    drawBackground(g, 'panel', t * 0.5, 60, t);
    g.fillStyle = '#1a1020a8';
    g.fillRect(0, 0, VW, VH);
    if (t > this.end) {
      drawText(g, 'КРАЙ', VW / 2, 34, { scale: 5, align: 'center', color: '#ffd23c', outline: INK });
      if (this.three) {
        drawStoyan(g, 'sit', t, 150, 136, { heat: 2 });
        for (let x = 104; x < 204; x += 14) { g.fillStyle = INK; g.fillRect(x, 84, 5, 60); g.fillStyle = '#8a93a8'; g.fillRect(x + 1, 84, 2, 60); }
        g.drawImage(martinSprite(4, -1), 228, 92);
        g.drawImage(llamaSprite((t >> 4) % 2, 1), 48, 116);
        return drawText(g, '„Мартине, като изляза... Скоро. С лъжица.“', VW / 2, 158, { align: 'center', outline: INK });
      }
      if (this.two) {
        drawStoyan(g, 'win', t, 140, 142, {});
        g.drawImage(annaSprite((t >> 4) % 2, -1), 160, 97);
        g.drawImage(golfSide(), 222, 116);
        g.drawImage(acSprite(), 34, 118);
        return drawText(g, '„Шест месеца вкъщи? С климатик? Дайте дванайсет!“', VW / 2, 158, { align: 'center', outline: INK });
      }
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
    this.parade.forEach(([name, make, fly], i) => {
      const x = Math.round(VW + 60 + i * GAP - t * 0.9);
      if (x < -70 || x > VW + 70) return;
      const s = make(t);
      g.drawImage(s, x - (s.width >> 1), 161 - s.height - (fly === 2 ? 14 + Math.round(Math.sin(t * 0.1 + i) * 4) : fly ? Math.round(Math.abs(Math.sin(t * 0.09)) * 12) : 0));
      drawText(g, name, x, 167, { align: 'center', color: '#ffe36b' });
    });
  }
}
