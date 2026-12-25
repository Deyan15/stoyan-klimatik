// Мини бос в ниво 6: Мартин, който е издал адреса на Стоян.
import { TILE, overlap, clamp } from '../core/gfx.js';
import { sfx, playMusic } from '../core/audio.js';
import { drawText } from '../core/font.js';
import { ART, mats } from '../art/objects.js';
import { martinSprite } from '../art/martin.js';
import { SPAWN, speech } from './entities.js';
import { Proj } from './foes.js';

const GROUND = 13 * TILE;
const TALK = [['m', 'КОЙ, АЗ? НИЩО НЕ ЗНАМ!'], ['s', 'ТИ КАЗА НА ФРЕОН КЪДЕ ЖИВЕЯ!'], ['m', 'АДВОКАТА МИ! ТЕЛЕФОНА МИ!']];
const CONFESS = [['m', 'СТИГА! ПРИЗНАВАМ ВСИЧКО!'], ['m', 'АЗ МУ ДАДОХ АДРЕСА!'], ['s', 'ЗА КОЛКО ПАРИ?!'], ['m', 'ЗА ДВЕ БАНИЧКИ...'], ['m', 'ТОЙ Е В ЛЕДЕНАТА КРЕПОСТ!']];
const OUCH = ['ОХ! САКОТО МИ!', 'НЕ СЪМ АЗ!', 'БРАТОВЧЕД МИ БЕШЕ!', 'ОЧИЛАТА НЕ!'];
const LINE = 120;

ART.note = () => mats('note', ['WWWWWWWW', 'WKKKKKWW', 'WWWWWWWW', 'WKKKKKKW', 'WWWWWWWW', 'WKKKWRRW', 'WWWWWRRW'], { W: '#ffffff', K: '#8a93a8', R: '#e8432f' });

// Вълна по земята след тежкото му кацане
ART.shock = (f) => mats('shock' + f, f ? ['...WW...', '..WYYW..', '.WYYYYW.', 'WYOOOOYW', 'YOOOOOOY', 'OOOOOOOO', 'OOOOOOOO'] : ['........', '...WW...', '..WYYW..', '.WYYYYW.', 'WYOOOOYW', 'YOOOOOOY', 'OOOOOOOO'], { W: '#ffffff', Y: '#ffe36b', O: '#ff8a3c' });

const RAGE = ['СТИГА ТОЛКОВА! ЯДОСАХ СЕ!', 'ЩЕ ТЕ ЗАМЕРЯМ С БАНИЧКИТЕ!'];
export class Martin {
  constructor(x, y) {
    Object.assign(this, { mini: true, x: x - 2, y: y + TILE - 40, w: 20, h: 40, t: 0, n: 0, hp: 6, maxHp: 6, mad: false, vy: 0, dashes: 0, dir: -1, flash: 0, marks: [] });
    this.x0 = x - 15 * TILE; // лявата решетка
    this.x1 = x + 4 * TILE; // дясната решетка
    this.set('sleep');
  }
  get title() { return this.mad ? 'МАРТИН Е БЕСЕН!' : 'МАРТИН ИНФОРМАТОРА'; }
  get hud() { return !['sleep', 'intro', 'confess', 'flee'].includes(this.state); }
  get lockCam() { return this.state !== 'sleep' && this.state !== 'flee'; }
  get open() { return this.state === 'dizzy' || (this.state === 'call' && this.st < (this.mad ? 95 : 130)); }
  set(s) {
    this.state = s;
    this.st = 0;
  }
  gate(w, ch) {
    for (const x of [this.x0, this.x1]) {
      for (let r = 0; r < 13; r++) w.setTile(x / TILE, r, ch);
      w.puff(x + 8, GROUND - 20, 12, ['#d8e0ec', '#7c8698'], { sp: 2, wide: 20 });
    }
    w.rumble(4);
    sfx('crash');
  }

  hitBy(w, how) {
    if (!this.hud || this.flash > 0) return false;
    if (!this.open) {
      if (this.t - (this.tip || -99) > 70) {
        this.tip = this.t;
        w.pop(this.mad ? 'ИЗЧАКАЙ ДА СЕ ЗАМАЕ!' : this.state === 'dash' ? 'ТВЪРДЕ БЪРЗ Е!' : 'СКРИТ Е ЗАД ВЕСТНИКА!', this.x + 10, this.y - 8, '#bff1ff');
      }
      return true;
    }
    this.hp--;
    this.flash = 40;
    this.marks = [];
    w.stop = 6;
    w.rumble(5);
    sfx('punch');
    w.puff(this.x + 10, this.y + 14, 18, ['#fff', '#ffe36b', '#ffb35c'], { sp: 2.6, life: 26 });
    if (this.hp > 0 && this.hp <= this.maxHp / 2 && !this.mad) {
      // На половин живот се ядосва и сменя атаките
      this.mad = true;
      this.n = 0;
      for (const e of w.ents) if (e instanceof Proj) e.gone = true;
      this.set('rage');
      sfx('roar');
    } else if (this.hp > 0) {
      this.say = OUCH[this.hp % OUCH.length];
      this.sayT = 70;
      this.set('idle');
    } else {
      for (const e of w.ents) if (e instanceof Proj) e.gone = true;
      sfx('die');
      playMusic('');
      this.set('confess');
    }
    return true;
  }

  update(w) {
    const p = w.player, dx = p.cx - this.x - 10;
    this.t++;
    this.st++;
    if (this.mad && this.hud && this.t % 14 === 0) w.puff(this.x + 10, this.y + 2, 2, ['#fff', '#dfe6f2'], { sp: 0.5, up: 1, g: -0.02, size: 2, life: 24 });
    if (this.flash > 0) this.flash--;
    if (this.sayT > 0) this.sayT--;
    if (w.state !== 'play') return;
    if (this.state === 'sleep') {
      if (p.x > this.x0 + 40 && p.ground && !p.low) {
        this.gate(w, 'm');
        playMusic('boss');
        w.freezeInput = true;
        this.set('intro');
      }
    } else if (this.state === 'intro') {
      if (this.st >= TALK.length * LINE || (w.held && this.st > 30)) {
        w.freezeInput = false;
        this.set('idle');
      }
    } else if (this.state === 'idle') {
      this.dir = Math.sign(dx) || 1;
      if (this.st > (this.mad ? 34 : 50 + this.hp * 4)) {
        const plan = this.mad ? ['crouch', 'aimThrow', 'aimDash', 'call'] : ['call', 'aimNotes', 'aimDash'];
        this.dashes = 0;
        this.set(plan[this.n++ % plan.length]);
        sfx('warn');
      }
    } else if (this.state === 'rage') {
      this.dir = Math.sign(dx) || 1;
      if (this.st % 12 === 0) w.rumble(3);
      if (this.st > 130) this.set('idle');
    } else if (this.state === 'crouch') {
      // Прицелва се, скача върху мястото на Стоян и пуска две вълни по земята
      if (this.st < 30) this.target = clamp(p.cx - 10, this.x0 + 22, this.x1 - 30);
      this.marks = [this.target + 10];
      this.dir = Math.sign(this.target - this.x) || this.dir;
      if (this.st > 46) {
        this.vy = -7;
        this.vx = (this.target - this.x) / 56;
        this.set('leap');
        sfx('jump');
      }
    } else if (this.state === 'leap') {
      this.vy += 0.25;
      this.x += this.vx;
      this.y += this.vy;
      if (this.vy > 0 && overlap({ x: this.x + 2, y: this.y + 6, w: 16, h: 34 }, p)) w.hurtPlayer(this.x + 10);
      if (this.y >= GROUND - 40) {
        this.y = GROUND - 40;
        this.marks = [];
        w.rumble(7);
        sfx('crash');
        w.fx('dust', this.x, GROUND);
        w.fx('dust', this.x + 20, GROUND);
        for (const s of [-1, 1]) w.ents.push(new Proj(this.x + 10 + s * 16, GROUND - 4, s * 2, 0, 'wave', 0));
        this.stun = 95;
        this.set('dizzy');
      }
    } else if (this.state === 'aimThrow') {
      this.dir = Math.sign(dx) || 1;
      if (this.st > 36) this.set('throw');
    } else if (this.state === 'throw') {
      // Банички по дъга: близо, на Стоян и зад него
      this.dir = Math.sign(dx) || 1;
      if (this.st % 26 === 1 && this.st < 100) {
        const k = Math.floor(this.st / 26), aim = dx + [0, -44, 44, 0][k];
        w.ents.push(new Proj(this.x + 10, this.y + 8, clamp(aim / 52, -4, 4), -4.2, 'pastry', 0.2));
        sfx('whiff');
      }
      if (this.st > 150) this.set('idle');
    } else if (this.state === 'call') this.call(w, p);
    else if (this.state === 'aimNotes') {
      this.dir = Math.sign(dx) || 1;
      if (this.st > 42) this.set('notes');
    } else if (this.state === 'notes') {
      if (this.st % 34 === 1) {
        const high = Math.floor(this.st / 34) % 2;
        w.ents.push(new Proj(this.x + 10 + this.dir * 14, GROUND - (high ? 34 : 9), this.dir * 2.3, 0, 'note', 0));
        sfx('whiff');
      }
      if (this.st > (this.hp < 3 ? 130 : 96)) this.set('idle');
    } else if (this.state === 'aimDash') {
      if (this.st < 20) this.dir = Math.sign(dx) || 1;
      if (this.st > (this.dashes ? 26 : this.mad ? 44 : 54)) this.set('dash');
    } else if (this.state === 'dash') {
      this.x += this.dir * (this.mad ? 4.2 : 3.8);
      if (this.st % 4 === 0) w.fx('dust', this.x + 10, GROUND);
      if (overlap({ x: this.x + 2, y: this.y + 8, w: 16, h: 32 }, p)) w.hurtPlayer(this.x + 10);
      if (this.x < this.x0 + 18 || this.x > this.x1 - 22) {
        this.x = clamp(this.x, this.x0 + 18, this.x1 - 22);
        w.rumble(5);
        sfx('crash');
        // Бесен се засилва втори път, преди да се замае
        if (this.mad && this.dashes++ === 0) {
          this.set('aimDash');
          return;
        }
        this.stun = 150;
        this.set('dizzy');
        w.pop('БАМ! УДРЯЙ!', this.x + 10, this.y - 10, '#ffe36b');
      }
    } else if (this.state === 'dizzy') {
      if (this.st > this.stun) this.set('idle');
    } else if (this.state === 'confess') {
      this.dir = Math.sign(dx) || 1;
      if (this.st === 40) w.freezeInput = true;
      if (this.st >= 40 + CONFESS.length * LINE) {
        w.freezeInput = false;
        w.run.taken.add(this.id);
        this.gate(w, '.');
        w.addCoins(20, p.cx, p.y);
        playMusic(w.def.music);
        this.set('flee');
      }
    } else if (this.state === 'flee') {
      this.dir = 1;
      this.x += 3.4;
      if (this.st > 110) w.boss = null;
      return;
    }
    // Скок върху главата
    if (this.open && !this.flash && p.vy > 0 && overlap(this, p) && p.prevB <= this.y + 14) {
      this.hitBy(w, 'stomp');
      p.y = this.y - p.h;
      p.spring(5);
    }
  }
  // Обажда се на Фреон, а той праща лед отгоре
  call(w, p) {
    const at = this.mad ? 95 : 130;
    if (this.st === at) {
      this.marks = [p.cx, p.cx - 48, p.cx + 48, ...(this.mad ? [p.cx + 96] : [])].filter((x) => x > this.x0 + 24 && x < this.x1 - 8);
      sfx('warn');
    }
    if (this.st === at + 55) {
      for (const x of this.marks) w.ents.push(new Proj(x, w.cam.y - 6, 0, 1.5, 'ice', 0.09));
      sfx('cold');
    }
    if (this.st > at + 110) {
      this.marks = [];
      this.set('idle');
    }
  }

  talk(g, w, lines, st) {
    const L = lines[Math.floor(st / LINE)];
    if (!L) return;
    const p = w.player, x = L[0] === 'm' ? this.x + 10 : p.cx, y = L[0] === 'm' ? this.y - 6 : p.y - 8;
    speech(g, L[1], clamp(x, w.cam.x + 100, w.cam.x + 220), y);
  }
  draw(g, w) {
    const s = this.state, x = Math.round(this.x), y = Math.round(this.y);
    if (s === 'aimDash' && this.st % 8 < 5) {
      g.fillStyle = '#ff4a5c';
      const a = this.dir > 0 ? x + 10 : this.x0 + 16, b = this.dir > 0 ? this.x1 : x + 10;
      g.fillRect(a, GROUND - 2, b - a, 2);
    }
    for (const m of this.marks)
      if ((s !== 'call' || this.st < (this.mad ? 150 : 185)) && this.st % 10 < 6) {
        g.fillStyle = '#ff4a5c';
        g.fillRect(Math.round(m) - 8, GROUND - 3, 16, 3);
        drawText(g, '!', m - 2, GROUND - 16, { color: '#ff4a3c', outline: '#fff' });
      }
    if (this.flash % 6 < 3) {
      const down = s === 'dizzy' || s === 'confess';
      const f = s === 'rage' || s === 'crouch' ? 0 : s === 'leap' ? 1 : s === 'aimThrow' || s === 'throw' ? 5 : down ? 3 : s === 'call' ? 2 : s === 'aimNotes' || s === 'notes' ? 5 : s === 'dash' || s === 'flee' ? (this.t >> 2) % 2 : s === 'aimDash' ? 0 : s === 'intro' ? 0 : 4;
      const jit = ((s === 'aimDash' || s === 'rage' || s === 'crouch') && this.t % 4 < 2) || (s === 'sleep' && this.t % 90 < 4) ? 1 : 0;
      g.drawImage(martinSprite(f, this.dir, this.mad && !down), x - 12 + jit, y - 5);
      if (down) for (let i = 0; i < 3; i++) g.drawImage(ART.star(), Math.round(x + 7 + Math.cos(this.t * 0.2 + i * 2.1) * 13), Math.round(y - 4 + Math.sin(this.t * 0.2 + i * 2.1) * 3));
    }
    if (['aimNotes', 'aimDash', 'aimThrow', 'crouch'].includes(s)) drawText(g, '!', x + 6, y - 20, { color: '#ff4a3c', outline: '#fff', scale: 2 });
    if (s === 'intro') this.talk(g, w, TALK, this.st);
    else if (s === 'confess') this.talk(g, w, CONFESS, this.st - 40);
    else if (s === 'rage') speech(g, RAGE[this.st < 65 ? 0 : 1], clamp(x + 10, w.cam.x + 90, w.cam.x + 230), y - 6);
    else if (s === 'call') speech(g, this.st < (this.mad ? 95 : 130) ? 'АЛО, ФРЕОН? ТУК Е!' : 'ПУСКАЙ ЛЕДА!', clamp(x + 10, w.cam.x + 80, w.cam.x + 240), y - 6);
    else if (this.sayT > 0) speech(g, this.say, clamp(x + 10, w.cam.x + 80, w.cam.x + 240), y - 6);
  }
  drawOver() {}
}

SPAWN.q = (w, x, y) => new Martin(x, y);
