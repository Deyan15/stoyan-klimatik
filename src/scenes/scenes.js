// Екрани: заглавие, представяне на героя, ниво, пауза, резултати, край на животите.
import { VW, VH, clamp } from '../core/gfx.js';
import { drawText, wrapText, textWidth } from '../core/font.js';
import { sfx, playMusic, applyVolumes, duckMusic } from '../core/audio.js';
import { save, storeSave } from '../core/save.js';
import { input } from '../core/input.js';
import { canFull, toggleFull } from '../core/touchpad.js';
import { drawBackground } from '../art/backgrounds.js';
import { drawPortrait, MOODS, MOOD_NAMES } from '../art/portrait.js';
import { drawStoyan, ANIMS } from '../art/stoyan.js';
import { ART, acSprite } from '../art/objects.js';
import { World, drawHeatVignette } from '../game/world.js';
import { newRun } from '../game/run.js';
import { drawHud } from '../game/hud.js';
import { LEVELS, levelIndex } from '../levels/index.js';

export const INK = '#1a1020';
export const fmtTime = (f) => `${Math.floor(f / 3600)}:${String(Math.floor(f / 60) % 60).padStart(2, '0')}`;

export function panelBox(g, x, y, w, h, fill = '#2a2140') {
  g.fillStyle = INK;
  g.fillRect(x - 2, y - 2, w + 4, h + 4);
  g.fillStyle = '#ffd23c';
  g.fillRect(x - 1, y - 1, w + 2, h + 2);
  g.fillStyle = fill;
  g.fillRect(x, y, w, h);
}

// Меню: items = [{label, act}] или {label, get, set(±1)} за настройки
class Menu {
  constructor(items) {
    this.items = items;
    this.i = 0;
  }
  update(p) {
    const n = this.items.length, tap = input.tap, row = tap && this.at ? Math.floor((tap.y - this.at.y + 3) / this.at.gap) : -1;
    if (row >= 0 && row < n && Math.abs(tap.x - this.at.x) < 84) {
      this.i = row;
      sfx('ok');
      if (this.items[row].act) this.items[row].act();
      else this.items[row].set(tap.x < this.at.x ? -1 : 1);
      return;
    }
    const it = this.items[this.i];
    if (p.down) this.i = (this.i + 1) % n;
    if (p.up) this.i = (this.i + n - 1) % n;
    if (p.up || p.down) sfx('move');
    if (it.set && (p.left || p.right)) {
      it.set(p.right ? 1 : -1);
      sfx('move');
    }
    if (p.jump || p.ok || p.shoot) {
      sfx('ok');
      if (it.act) it.act();
      else if (it.set) it.set(1);
    }
  }
  draw(g, x, y, t, gap = 13) {
    this.at = { x, y, gap };
    this.items.forEach((it, i) => {
      const on = i === this.i, s = it.get ? `${it.label}: ${it.get()}` : it.label;
      drawText(g, s, x, y + i * gap, { color: on ? '#ffe36b' : '#fff', outline: INK, align: 'center' });
      if (on) drawText(g, '►', x - 74 + (t % 30 < 15 ? 0 : 1), y + i * gap, { color: '#ff7a4a', outline: INK });
    });
  }
}

const volText = (v) => (v ? v * 10 + '%' : 'НЯМА');
const settingItems = () => [
  { label: 'МУЗИКА', get: () => volText(save.settings.music), set: (d) => { save.settings.music = clamp(save.settings.music + d, 0, 10); applyVolumes(); storeSave(); } },
  { label: 'ЕФЕКТИ', get: () => volText(save.settings.sfx), set: (d) => { save.settings.sfx = clamp(save.settings.sfx + d, 0, 10); applyVolumes(); storeSave(); } },
  ...(canFull() ? [{ label: 'ЦЯЛ ЕКРАН', get: () => (document.fullscreenElement ? 'ДА' : 'НЕ'), set: () => toggleFull() }] : []),
  { label: 'ТРЕСЕНЕ', get: () => (save.settings.shake ? 'ДА' : 'НЕ'), set: () => { save.settings.shake = !save.settings.shake; storeSave(); } },
];

// Помощен екран с управлението
const CONTROLS = [['← →  A D', 'ХОДИ'], ['SPACE', 'СКОК, В ПОЛЕТ С ВЕНТИЛАТОР: ЗАДРЪЖ'], ['↓  S', 'КЛЕКНИ, В ДВИЖЕНИЕ: ПЛЪЗГАНЕ'], ['↓ + SPACE', 'СЛЕЗ ПРЕЗ ТЪНКА ПЛАТФОРМА'], ['K', 'СМЯНА СТУД / ТОПЛО'], ['L', 'ДИСТАНЦИОННО'], ['J', 'УДАР ИЛИ ЧЕХЪЛ'], ['P  ESC', 'ПАУЗА']];
const TOUCH_CONTROLS = [['ДЖОЙСТИК', 'ХОДИ'], ['СКОК', 'СКОК, В ПОЛЕТ С ВЕНТИЛАТОР: ЗАДРЪЖ'], ['↓', 'КЛЕКНИ, В ДВИЖЕНИЕ: ПЛЪЗГАНЕ'], ['↓ + СКОК', 'СЛЕЗ ПРЕЗ ТЪНКА ПЛАТФОРМА'], ['СТУД', 'СМЕНЯ СТУД / ТОПЛО'], ['ОГЪН', 'ДИСТАНЦИОННО'], ['УДАР', 'УДАР ИЛИ ЧЕХЪЛ'], ['II', 'ПАУЗА']];
export function drawControls(g) {
  panelBox(g, 10, 8, 300, 164);
  drawText(g, 'УПРАВЛЕНИЕ', VW / 2, 14, { scale: 2, align: 'center', color: '#ffd23c', outline: INK });
  (input.touch ? TOUCH_CONTROLS : CONTROLS).forEach(([k, v], i) => {
    drawText(g, k, 18, 37 + i * 13, { color: '#8ff0ff' });
    drawText(g, v, 86, 37 + i * 13);
  });
  drawText(g, input.touch ? 'ДОКОСНИ: НАЗАД' : 'SPACE: НАЗАД', VW / 2, 158, { align: 'center', color: '#ffe36b' });
}
const anyKey = (p) => p.jump || p.ok || p.pause || p.shoot || p.hit || input.tap;
// Записва завършено ниво
export function recordLevel(level, run) {
  const id = LEVELS[level].id, old = save.levels[id] || { parts: [false, false, false], time: Infinity };
  save.levels[id] = { done: true, parts: old.parts.map((v, i) => v || !!run.parts[i]), time: Math.min(old.time || Infinity, run.time) };
  save.stats.time += run.time;
  save.unlocked = Math.max(save.unlocked, Math.min(id + 1, 30));
  storeSave();
}

export class TitleScene {
  constructor(game) {
    this.game = game;
    this.t = 0;
    playMusic('title');
    this.main = new Menu([
      { label: 'ИГРАЙ', act: () => game.go(save.seenIntro ? 'map' : 'intro') },
      { label: 'ИСТОРИЯТА', act: () => game.go('intro', { back: 'title' }) },
      { label: 'ЗАПОЗНАЙ СЕ СЪС СТОЯН', act: () => game.go('hero') },
      { label: 'НАСТРОЙКИ', act: () => (this.menu = this.opts) },
      ...(game.debug ? [{ label: 'DEBUG', act: () => game.go('debug') }] : []),
    ]);
    this.opts = new Menu([{ label: 'УПРАВЛЕНИЕ', act: () => (this.help = true) }, ...settingItems(), { label: 'НАЗАД', act: () => (this.menu = this.main) }]);
    this.menu = this.main;
  }
  update() {
    this.t++;
    if (this.help) {
      if (anyKey(input.pressed)) this.help = false;
      return;
    }
    if (input.pressed.pause) this.menu = this.main;
    this.menu.update(input.pressed);
  }
  draw(g) {
    const t = this.t;
    drawBackground(g, 'panel', t * 0.4, 70, t);
    // Климатикът лети, теглен от шал; Стоян е бесен
    const ax = 226 + Math.sin(t * 0.02) * 10, ay = 74 + Math.sin(t * 0.05) * 4;
    for (let i = 0; i < 26; i++) {
      g.fillStyle = i % 6 < 3 ? '#e8432f' : '#ffe9d0';
      g.fillRect(Math.round(ax + 60 + i * 3), Math.round(ay + 4 + Math.sin(i * 0.4 - t * 0.12) * 4 - i * 0.7), 3, 5);
    }
    g.drawImage(acSprite(), Math.round(ax), Math.round(ay));
    for (let i = 0; i < 5; i++) {
      const k = (t + i * 13) % 60;
      g.globalAlpha = 1 - k / 60;
      g.fillStyle = '#e8fbff';
      g.fillRect(Math.round(ax + 8 + i * 11 - k * 0.2), Math.round(ay + 24 + k * 0.5), 2, 2);
      g.globalAlpha = 1;
    }
    drawPortrait(g, t % 260 > 150 ? 'furious' : 'angry', 10, 62, { t, scale: 1 });
    drawText(g, 'СТОЯН', VW / 2, 10 + Math.round(Math.sin(t * 0.04) * 1.5), { scale: 3, align: 'center', color: '#ffd23c', outline: INK });
    drawText(g, 'И ОТКРАДНАТИЯТ КЛИМАТИК', VW / 2, 40, { scale: 1, align: 'center', color: '#fff', outline: INK });
    g.fillStyle = '#1a1020b0';
    g.fillRect(78, 100, 164, this.menu.items.length * 12 + 7);
    this.menu.draw(g, VW / 2, 105, t, 12);
    drawText(g, input.touch ? 'ДОКОСНИ МЕНЮТО' : '↑ ↓  ИЗБОР   SPACE  ДА', VW / 2, 170, { color: '#fff', outline: INK, align: 'center' });
    if (this.help) drawControls(g);
  }
}

// Златен бутон на самия екран: връща дали е докоснат
export const tapIn = (x, y, w, h) => !!input.tap && input.tap.x >= x && input.tap.x < x + w && input.tap.y >= y && input.tap.y < y + h;
export function drawBack(g, label = 'НАЗАД') {
  panelBox(g, 5, 4, 50, 14, '#c8402c');
  drawText(g, label, 30, 8, { align: 'center', outline: INK });
}
export const backTapped = () => tapIn(0, 0, 62, 26);
const ANIM_NAMES = { idle: 'СТОИ', wipe: 'БЪРШЕ ПОТ', walk: 'ХОДИ', run: 'ТИЧА', jump: 'СКАЧА', fall: 'ПАДА', wall: 'НА СТЕНА', punch: 'УДРЯ', shoot: 'ДИСТАНЦИОННО', slide: 'ПЛЪЗГА СЕ', crouch: 'КЛЯКА', crawl: 'ПЪЛЗИ', swim: 'ПЛУВА', hurt: 'ОХ', rage: 'ЯРОСТ', win: 'ПОБЕДА', sit: 'СЕДИ', hug: 'ПРЕГРЪЩА', dance: 'ТАНЦУВА', katana: 'КАТАНА' };
export class HeroScene {
  constructor(game) {
    this.game = game;
    this.t = 0;
    this.a = 0;
    this.m = 1;
    this.dir = 1;
    this.heat = 0;
  }
  update() {
    this.t++;
    const p = { ...input.pressed }, names = Object.keys(ANIMS);
    // Докосване: лявата картина сменя движението, дясната настроението, а Стоян се обръща
    if (tapIn(0, 30, 78, 126)) p.left = true;
    else if (tapIn(78, 30, 72, 126)) p.right = true;
    else if (tapIn(170, 30, 150, 62)) p.up = true;
    else if (tapIn(170, 92, 150, 60)) p.down = true;
    else if (tapIn(0, 156, 160, 24)) p.mode = true;
    else if (tapIn(160, 156, 160, 24)) p.shoot = true;
    if (p.right) this.a = (this.a + 1) % names.length;
    if (p.left) this.a = (this.a + names.length - 1) % names.length;
    if (p.down) this.m = (this.m + 1) % MOODS.length;
    if (p.up) this.m = (this.m + MOODS.length - 1) % MOODS.length;
    if (p.mode) this.dir *= -1;
    if (p.shoot) this.heat = (this.heat + 1) % 5;
    if (p.left || p.right) this.t = 0;
    if (p.left || p.right || p.up || p.down || p.mode || p.shoot) sfx('move');
    if (p.pause || p.jump || p.ok || backTapped()) this.game.go('title');
  }
  draw(g) {
    drawBackground(g, 'panel', 200, 70, this.t);
    g.fillStyle = '#1a1020a0';
    g.fillRect(0, 0, VW, VH);
    const a = Object.keys(ANIMS)[this.a], mood = MOODS[this.m];
    const loopT = ANIMS[a].loop ? this.t : this.t % (ANIMS[a].f.length * ANIMS[a].t + 24);
    drawBack(g);
    drawText(g, 'СТОЯН КОЛЕВ', VW / 2 + 16, 8, { scale: 2, align: 'center', color: '#ffd23c', outline: INK });
    panelBox(g, 14, 36, 128, 96, '#6f9fb8');
    drawStoyan(g, a, loopT, 78, 126, { dir: this.dir, heat: this.heat, sx: 2, sy: 2 });
    drawText(g, '← ' + ANIM_NAMES[a] + ' →', 78, 138, { align: 'center', outline: INK });
    panelBox(g, 178, 36, 128, 96, '#4a6f8c');
    g.drawImage(acSprite(), 210, 40);
    drawPortrait(g, mood, 210, 68, { t: this.t });
    drawText(g, '↑ ' + MOOD_NAMES[mood] + ' ↓', 242, 138, { align: 'center', outline: INK });
    panelBox(g, 40, 158, 76, 14, '#1c4f86');
    drawText(g, input.touch ? 'ОБЪРНИ ГО' : 'K: ОБЪРНИ', 78, 162, { align: 'center', outline: INK });
    panelBox(g, 204, 158, 76, 14, '#8f2c1c');
    drawText(g, input.touch ? 'ЗАГРЕЙ ГО' : 'L: ЗАГРЕЙ', 242, 162, { align: 'center', outline: INK });
  }
}

export class PlayScene {
  constructor(game, { level, run = newRun() }) {
    this.game = game;
    this.level = level;
    this.def = LEVELS[level];
    this.run = run;
    this.world = this.makeWorld(this.def, run);
    this.world.god = game.god;
    this.world.boxes = game.boxes;
    this.t = 0;
    const again = this.def.boss ? run.phase !== undefined : run.check || run.time;
    if (this.def.boss) run.phase ??= 0;
    this.card = again ? 0 : 260;
    this.paused = false;
    playMusic(this.def.music);
    duckMusic(false);
    this.menu = new Menu([
      { label: 'ПРОДЪЛЖИ', act: () => this.setPause(false) },
      { label: 'УПРАВЛЕНИЕ', act: () => (this.help = true) },
      ...settingItems(),
      { label: 'ОТНАЧАЛО', act: () => game.go('play', this.def.boss ? { level, run: this.bossRun(false) } : { level }) },
      { label: 'КАРТА', act: () => game.go('map', { at: this.def.id - 1 }) },
    ]);
  }
  makeWorld(def, run) {
    return new World(def, run);
  }
  hud(g, w) {
    drawHeatVignette(g, (w.player.heat - 65) / 35 * (0.75 + Math.sin(w.t * 0.15) * 0.25));
    drawHud(g, w);
  }
  // Битката пази частите от ниво 10 и достигнатата фаза
  bossRun(keep) {
    const r = this.run;
    return { ...newRun(), parts: r.parts, time: r.time, deaths: r.deaths, phase: keep ? r.phase : 0, check: keep ? r.check : null };
  }
  setPause(on) {
    this.help = false;
    this.paused = on;
    this.menu.i = 0;
    duckMusic(on);
  }
  update() {
    const p = input.pressed, w = this.world;
    this.t++;
    if (this.card > 0) {
      this.card--;
      if (this.card < 240 && anyKey(p)) this.card = Math.min(this.card, 12);
      if (this.card === 0) w.pop(this.def.cry || 'КЛИМАТИКЪТ МИ!!!', w.player.cx + 16, w.player.y - 8, '#ff7a4a');
      return;
    }
    if (this.help) {
      if (anyKey(p)) this.help = false;
      return;
    }
    if (p.pause && w.state === 'play') {
      this.setPause(!this.paused);
      sfx('ok');
      return;
    }
    if (this.paused) {
      this.menu.update(p);
      return;
    }
    w.update(input);
    if (w.state === 'lost' && w.stateT === (w.why === 'heat' ? 200 : 90)) {
      if (this.run.lives > 0) this.game.go('play', { level: this.level, run: this.run });
      else this.game.go('over', { level: this.level, run: this.def.boss ? this.bossRun(true) : undefined });
    }
    if (w.state === 'won') {
      if (w.stateT === 1) playMusic('win');
      if (w.stateT === 130) {
        if (this.def.boss) {
          recordLevel(this.level, this.run);
          this.game.go(this.def.ending || 'ending');
        } else if (this.def.then) this.game.go(this.def.then, { level: this.level, run: this.run });
        else if (this.def.arena) {
          Object.assign(this.run, { check: null, taken: new Set(), phase: undefined });
          this.game.go('play', { level: this.level + 1, run: this.run });
        } else this.game.go('result', { level: this.level, run: this.run });
      }
    }
  }
  draw(g) {
    const w = this.world;
    w.render(g);
    this.hud(g, w);
    if (w.state === 'lost') drawText(g, { heat: 'ПРЕГРЯ!', gap: 'ИЗБЯГА ТИ!', crash: 'СТИГА ТОЛКОВА!' }[w.why] || 'ОХ!', VW / 2, 66, { scale: 3, align: 'center', color: '#ff7a4a', outline: INK });
    if (w.state === 'lost' && w.why === 'heat') {
      drawText(g, 'СКАЛАТА „ЖЕГА“ СЕ НАПЪЛНИ: -1 ЖИВОТ', VW / 2, 100, { align: 'center', color: '#fff', outline: INK });
      drawText(g, 'ПОЧИВАЙ НА СЯНКА И ПИЙ АЙРЯН', VW / 2, 112, { align: 'center', color: '#8ff0ff', outline: INK });
    }
    if (w.state === 'won') drawText(g, this.def.outro, VW / 2, 56, { scale: textWidth(this.def.outro) > 150 ? 1 : 2, align: 'center', color: '#ffe36b', outline: INK });
    if (this.card > 0) this.drawCard(g);
    if (this.paused) {
      g.fillStyle = '#1a1020a0';
      g.fillRect(0, 0, VW, VH);
      panelBox(g, 76, 26, 168, 126);
      drawText(g, 'ПАУЗА', VW / 2, 34, { scale: 2, align: 'center', color: '#ffd23c', outline: INK });
      this.menu.draw(g, VW / 2, 60, this.t);
      if (this.help) this.controls(g);
    }
  }
  controls(g) {
    drawControls(g);
  }
  drawCard(g) {
    const k = this.card > 248 ? (260 - this.card) / 12 : this.card < 12 ? this.card / 12 : 1, h = Math.round(84 * k);
    g.fillStyle = INK;
    g.fillRect(0, 90 - h / 2 - 3, VW, h + 6);
    g.fillStyle = '#c8402c';
    g.fillRect(0, 90 - h / 2, VW, h);
    if (k < 1) return;
    drawPortrait(g, 'angry', 26, 68, { t: this.t });
    drawText(g, this.def.boss ? 'ПОСЛЕДНА БИТКА' : (this.def.id > 10 ? `СВЯТ ${Math.ceil(this.def.id / 10)}, НИВО ${((this.def.id - 1) % 10) + 1}` : 'НИВО ' + this.def.id), 108, 60, { color: '#ffe36b', outline: INK });
    wrapText(this.def.name, 96).forEach((l, i) => drawText(g, l, 108, 74 + i * 17, { scale: 2, outline: INK }));
    drawText(g, this.def.intro, 108, 116, { color: '#ffe9d0', outline: INK });
  }
}

export class ResultScene {
  constructor(game, { level, run }) {
    this.game = game;
    this.t = 0;
    this.run = run;
    this.level = level;
    recordLevel(level, run);
    this.menu = new Menu([
      { label: 'НАПРЕД', act: () => game.go('play', { level: level + 1 }) },
      { label: 'ОЩЕ ВЕДНЪЖ', act: () => game.go('play', { level }) },
      { label: 'КАРТА', act: () => game.go('map', { at: LEVELS[level].id }) },
    ]);
  }
  update() {
    this.t++;
    if (this.t > 30) this.menu.update(input.pressed);
    if ([20, 40, 60].includes(this.t) && this.run.parts[this.t / 20 - 1]) sfx('part');
  }
  draw(g) {
    const r = this.run, t = this.t;
    drawBackground(g, 'panel', t * 0.5, 70, t);
    panelBox(g, 40, 14, 240, 104);
    drawText(g, LEVELS[this.level].name, VW / 2, 20, { align: 'center', color: '#ffe9d0', outline: INK });
    drawText(g, 'МИНАТО!', VW / 2, 32, { align: 'center', scale: 2, color: '#ffd23c', outline: INK });
    drawPortrait(g, r.parts.every(Boolean) ? 'happy' : 'calm', 46, 54, { t });
    drawText(g, 'ВРЕМЕ', 122, 58, { outline: INK });
    drawText(g, fmtTime(r.time), 270, 58, { align: 'right', outline: INK, color: '#ffe36b' });
    drawText(g, 'СТОТИНКИ', 122, 71, { outline: INK });
    drawText(g, r.coins, 270, 71, { align: 'right', outline: INK, color: '#ffe36b' });
    drawText(g, 'ПРЕГРЯВАНИЯ И ПАДАНИЯ', 122, 84, { outline: INK });
    drawText(g, r.deaths, 270, 84, { align: 'right', outline: INK, color: '#ffe36b' });
    drawText(g, 'ЧАСТИ', 122, 101, { outline: INK });
    for (let i = 0; i < 3; i++) {
      g.globalAlpha = r.parts[i] && t > 20 + i * 20 ? 1 : 0.2;
      g.drawImage(ART.part(i), 212 + i * 20, 96);
      g.globalAlpha = 1;
    }
    this.menu.draw(g, VW / 2, 132, t);
  }
}

export class OverScene {
  constructor(game, { level, run }) {
    this.t = 0;
    playMusic('');
    this.menu = new Menu([
      { label: 'ОЩЕ ВЕДНЪЖ', act: () => game.go('play', { level, run }) },
      { label: 'КАРТА', act: () => game.go('map', { at: LEVELS[level].id - 1 }) },
    ]);
  }
  update() {
    this.t++;
    if (this.t > 20) this.menu.update(input.pressed);
  }
  draw(g) {
    g.fillStyle = '#2a1420';
    g.fillRect(0, 0, VW, VH);
    drawPortrait(g, 'furious', VW / 2 - 32, 44, { t: this.t });
    drawText(g, 'РАЗТОПИ СЕ', VW / 2, 14, { scale: 2, align: 'center', color: '#ff7a4a', outline: INK });
    drawText(g, '„Аз ли?! Няма да стане!“', VW / 2, 116, { align: 'center' });
    this.menu.draw(g, VW / 2, 138, this.t);
  }
}

const DEBUG_SCENES = [['НАЧАЛО', 'intro'], ['МАРТИН ЗВЪНИ', 'intro', { part: 2 }], ['КРАЖБАТА', 'intro', { part: 3 }], ['ЯРОСТ', 'intro', { part: 5 }], ['КАРТА', 'map'], ['ПРЕГРЪДКА', 'ending'], ['У ДОМА', 'ending', { part: 2 }], ['НА ЖИВО', 'ending', { part: 3 }], ['КИРКАТА', 'ending', { part: 5 }], ['ТИШИНА', 'ending', { part: 6 }], ['НАДПИСИ', 'credits'], ['СВЯТ 2', 'intro2'], ['МАГАЗИНЪТ', 'intro2', { part: 3 }], ['СПАСЯВАНЕ', 'rescue'], ['ФИНАЛ 2', 'ending2'], ['НАДПИСИ 2', 'credits', { two: true }], ['СВЯТ 3', 'intro3'], ['СКОКЪТ', 'intro3', { part: 6 }], ['ГАНГСТЕРИТЕ', 'gang'], ['ГОВОРИ МАРТИН', 'show3'], ['ФИНАЛ 3', 'ending3'], ['ЗАТВОРЪТ', 'ending3', { part: 3 }], ['НАДПИСИ 3', 'credits', { three: true }], ['ГЕРОЙ', 'hero']];
export class DebugScene {
  constructor(game) {
    this.t = 0;
    this.lv = this.ph = this.sc = 0;
    this.menu = new Menu([
      { label: 'НИВО', get: () => `← ${this.lv + 1} →`, set: (d) => (this.lv = (this.lv + d + 30) % 30), act: () => game.go('play', { level: levelIndex(this.lv + 1) }) },
      { label: 'БОС ФАЗА', get: () => `← ${this.ph + 1} →`, set: (d) => (this.ph = (this.ph + d + 11) % 11), act: () => game.go('play', { level: this.ph < 3 ? 10 : this.ph < 7 ? 21 : 32, run: { ...newRun(), phase: this.ph < 3 ? this.ph : (this.ph - 3) % 4 } }) },
      { label: 'СЦЕНА', get: () => `← ${DEBUG_SCENES[this.sc][0]} →`, set: (d) => (this.sc = (this.sc + d + DEBUG_SCENES.length) % DEBUG_SCENES.length), act: () => game.go(DEBUG_SCENES[this.sc][1], DEBUG_SCENES[this.sc][2]) },
      { label: 'ОТКЛЮЧИ КАРТАТА', act: () => { save.unlocked = 30; } },
      { label: 'НЕУЯЗВИМ', get: () => (game.god ? 'ДА' : 'НЕ'), set: () => (game.god = !game.god) },
      { label: 'КУТИИ', get: () => (game.boxes ? 'ДА' : 'НЕ'), set: () => (game.boxes = !game.boxes) },
      { label: 'НАЗАД', act: () => game.go('title') },
    ]);
  }
  update() {
    this.t++;
    this.menu.update(input.pressed);
  }
  draw(g) {
    g.fillStyle = '#20304a';
    g.fillRect(0, 0, VW, VH);
    drawText(g, 'DEBUG', VW / 2, 10, { scale: 2, align: 'center', color: '#8dff9a', outline: INK });
    this.menu.draw(g, VW / 2, 44, this.t);
    drawText(g, 'В ниво: клавиши 1-9 водят до контролните точки', VW / 2, 164, { align: 'center' });
  }
}
