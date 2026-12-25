// Мартин отново: този път в клуба, с микрофон, диско топка и двойници.
import { TILE, overlap, clamp, approach } from '../core/gfx.js';
import { sfx, playMusic } from '../core/audio.js';
import { drawText } from '../core/font.js';
import { ART } from '../art/objects.js';
import { martinSprite } from '../art/martin.js';
import { Foe, SPAWN, speech } from './entities.js';
import { Proj } from './foes.js';
import { Martin } from './martin.js';

const FLOOR_M = 13 * TILE, LINE_M = 125;
const MEET = [['m', 'СТОЯНЕ! КАКВА ИЗНЕНАДА!'], ['s', 'ПАК ЛИ ТИ, МАРТИНЕ?!'], ['m', 'СИМОН ПЛАЩА ПО-ДОБРЕ ОТ ФРЕОН!'], ['s', 'КЪДЕ Е АННА?!'], ['m', 'ПЪРВО ЩЕ ТИ ИЗПЕЯ ЕДНА ПЕСЕН!']];
const SPILL = [['m', 'СТОП! ИЗПЯВАМ ВСИЧКО!'], ['m', 'АЗ КАЗАХ НА СИМОН ЗА МАГАЗИНА!'], ['s', 'А АННА?!'], ['m', 'ТУК Е! ЗАД ТАЗИ ВРАТА!'], ['m', 'СИМОН БЯГА КЪМ МОРЕТО С КЛИМАТИЦИТЕ!'], ['s', 'ЗА КОЛКО ТЕ КУПИ?'], ['m', 'ЗА ЕДИН ДЮНЕР... БЕЗ ЛУК.']];
const SORE = ['НЕ ПО МИКРОФОНА!', 'ПАК ЛИ САКОТО?!', 'ТОВА БЕШЕ СОЛОТО МИ!'];

// Двойник: лепенка с крака. Удариш ли него, пуска вълни
class FakeMartin extends Foe {
  constructor(x, boss) {
    super(x, FLOOR_M - 40, 20, 40);
    Object.assign(this, { fly: true, boss, awake: true, id: 'fake' });
  }
  update(w) {
    this.t++;
    if (this.boss.state !== 'shuffle' && this.boss.state !== 'pick') this.fade(w);
  }
  fade(w) {
    this.gone = true;
    w.puff(this.x + 10, this.y + 20, 14, ['#fff', '#ff8af0', '#8ff0ff'], { sp: 2, wide: 18 });
  }
  shot(w) { this.knock(w); }
  knock(w) {
    if (this.boss.state !== 'pick' || this.gone) return;
    this.fade(w);
    w.pop('НЕ Е ТОЗИ!', this.x + 10, this.y - 8, '#ff7a4a');
    for (const s of [-1, 1]) w.ents.push(new Proj(this.x + 10 + s * 18, FLOOR_M - 4, s * 2, 0, 'wave', 0));
    sfx('pop');
  }
  draw(g) {
    if (this.boss.state === 'pick' || this.boss.st > 10) g.drawImage(martinSprite(0, this.boss.dir), Math.round(this.x) - 12, this.y - 5);
  }
}

class Martin2 extends Martin {
  constructor(x, y) {
    super(x, y);
    this.hp = this.maxHp = 6;
    this.fakes = [];
  }
  get title() { return this.mad ? 'МАРТИН НА БИС!' : 'МАРТИН КАРАОКЕ'; }
  get open() { return this.state === 'dizzy' || this.state === 'pick'; }
  get hidden() { return this.state === 'smoke'; }
  hitBy(w, how) {
    if (!this.hud || this.flash > 0) return false;
    if (this.hidden) return false;
    if (how === 'cold' || how === 'hot') {
      if (this.state === 'pick') return false;
      if (this.t - (this.tip || -99) > 70) { this.tip = this.t; w.pop('САМО С ЮМРУК ИЛИ СКОК!', this.x + 10, this.y - 8, '#bff1ff'); }
      return true;
    }
    if (!this.open) {
      if (this.t - (this.tip || -99) > 70) { this.tip = this.t; w.pop(this.state === 'song' ? 'ЧАКАЙ ДА СЕ ЗАДЪХА!' : 'ИЗЧАКАЙ ДА СЕ ЗАМАЕ!', this.x + 10, this.y - 8, '#bff1ff'); }
      return true;
    }
    this.hp--;
    this.flash = 40;
    this.marks = [];
    w.stop = 6;
    w.rumble(5);
    sfx('punch');
    w.puff(this.x + 10, this.y + 14, 18, ['#fff', '#ffe36b', '#ff8af0'], { sp: 2.6, life: 26 });
    if (this.hp <= 0) {
      for (const e of w.ents) if (e instanceof Proj || e.boss === this) e.gone = true;
      this.disco = null;
      this.y = FLOOR_M - 40;
      sfx('die');
      playMusic('');
      this.set('confess');
    } else if (this.hp === 3) {
      this.mad = true;
      this.n = 0;
      this.set('rage');
      sfx('roar');
    } else {
      this.say = SORE[this.hp % 3];
      this.sayT = 70;
      this.set('idle');
    }
    return true;
  }

  update(w) {
    const p = w.player, dx = p.cx - this.x - 10, s = this.state;
    this.t++;
    this.st++;
    if (this.flash > 0) this.flash--;
    if (this.sayT > 0) this.sayT--;
    if (w.state !== 'play') return;
    if (s === 'sleep') {
      if (p.x > this.x0 + 40 && p.ground && !p.low) {
        this.gate(w, 'm');
        playMusic('boss');
        w.freezeInput = true;
        this.set('intro');
      }
    } else if (s === 'intro') {
      if (this.st >= MEET.length * LINE_M || (w.held && this.st > 30)) { w.freezeInput = false; this.set('idle'); }
    } else if (s === 'idle') {
      this.dir = Math.sign(dx) || 1;
      if (this.st > (this.mad ? 30 : 46)) {
        const plan = this.mad ? ['clones', 'aimBall', 'smoke', 'aimSong'] : ['aimSong', 'aimBall', 'smoke'];
        this.set(plan[this.n++ % plan.length]);
        sfx('warn');
        if (this.state === 'clones') this.split(w);
      }
    } else if (s === 'rage') {
      this.dir = Math.sign(dx) || 1;
      if (this.st % 12 === 0) w.rumble(3);
      if (this.st > 110) this.set('idle');
    } else if (s === 'aimSong') {
      this.dir = Math.sign(dx) || 1;
      if (this.st > 44) this.set('song');
    } else if (s === 'song') {
      // Караоке: ниските вълни се прескачат, под високите се стои
      const gap = this.mad ? 30 : 38, count = this.mad ? 6 : 4;
      if (this.st % gap === 1 && this.st < gap * count) {
        const k = Math.floor(this.st / gap), high = [0, 1, 0, 0, 1, 0][k];
        w.ents.push(new Proj(this.x + 10 + this.dir * 14, FLOOR_M - (high ? 35 : 8), this.dir * (this.mad ? 2.7 : 2.4), 0, 'ring', 0));
        sfx('coo');
      }
      if (this.st > gap * count + 30) { this.stun = 130; this.set('dizzy'); w.pop('ОСТАНА БЕЗ ДЪХ! УДРЯЙ!', this.x + 10, this.y - 10, '#ffe36b'); }
    } else if (s === 'aimBall') {
      this.dir = Math.sign(dx) || 1;
      if (this.st > 50) { this.disco = { x: this.x + 10 + this.dir * 22, v: this.dir * (this.mad ? 3 : 2.5), hits: 0 }; this.set('ball'); sfx('whiff'); }
    } else if (s === 'ball') this.roll(w, p);
    else if (s === 'smoke') {
      // Изчезва в дим, сянката му дебне отгоре
      if (this.st === 1) w.puff(this.x + 10, this.y + 20, 26, ['#fff', '#c4b8d8', '#8a7ca8'], { sp: 2.2, wide: 24, g: -0.01, life: 40 });
      if (this.st < 58) this.target = clamp(p.cx - 10, this.x0 + 22, this.x1 - 30);
      this.marks = [this.target + 10];
      if (this.st > 88) { Object.assign(this, { x: this.target, y: w.cam.y - 44, vy: 3 }); this.set('drop'); sfx('jump'); }
    } else if (s === 'drop') {
      this.vy += 0.3;
      this.y += this.vy;
      if (overlap({ x: this.x + 2, y: this.y + 6, w: 16, h: 34 }, p)) w.hurtPlayer(this.x + 10);
      if (this.y >= FLOOR_M - 40) {
        this.y = FLOOR_M - 40;
        this.marks = [];
        w.rumble(7);
        sfx('crash');
        for (const q of [-1, 1]) w.ents.push(new Proj(this.x + 10 + q * 16, FLOOR_M - 4, q * 2, 0, 'wave', 0));
        this.stun = 105;
        this.set('dizzy');
      }
    } else if (s === 'clones') {
      if (this.st > 60) this.set('shuffle');
    } else if (s === 'shuffle') {
      const T = 26, n = Math.floor(this.st / T);
      if (this.st % T === 1 && n < 6) {
        const a = (n * 2 + this.hp) % 3, b = (a + 1 + (n % 2)) % 3, all = [this, ...this.fakes], A = all.find((e) => e.slot === a), B = all.find((e) => e.slot === b);
        A.slot = b;
        B.slot = a;
        sfx('whiff');
      }
      for (const e of [this, ...this.fakes]) e.x = approach(e.x, this.slotX(e.slot), 7);
      if (n >= 7) { this.set('pick'); w.pop('КОЙ Е ИСТИНСКИЯТ?', (this.x0 + this.x1) / 2 + 8, FLOOR_M - 70, '#ffe36b'); }
    } else if (s === 'pick') {
      if (this.st > 330) this.set('idle');
    } else if (s === 'dizzy') {
      if (this.st > this.stun) this.set('idle');
    } else if (s === 'confess') {
      this.dir = Math.sign(dx) || 1;
      if (this.st === 40) w.freezeInput = true;
      if (this.st >= 40 + SPILL.length * LINE_M || (this.st > 90 && w.held && this.st % LINE_M > 30 && (this.st += LINE_M - (this.st % LINE_M)) >= 40 + SPILL.length * LINE_M)) {
        w.freezeInput = false;
        w.run.taken.add(this.id);
        this.gate(w, '.');
        w.addCoins(20, p.cx, p.y);
        playMusic(w.def.music);
        this.set('flee');
      }
    } else if (s === 'flee') {
      this.dir = -1;
      this.x -= 3.4;
      if (this.st > 110) w.boss = null;
      return;
    }
    if (this.open && !this.flash && p.vy > 0 && overlap(this, p) && p.prevB <= this.y + 14) {
      this.hitBy(w, 'stomp');
      p.y = this.y - p.h;
      p.spring(5);
    }
  }
  slotX(i) { return this.x0 + 70 + i * 82; }
  split(w) {
    this.fakes = [];
    const mine = this.hp % 3;
    [0, 1, 2].forEach((i) => {
      if (i === mine) { this.slot = i; this.x = this.slotX(i); }
      else { const f = new FakeMartin(this.slotX(i), this); f.slot = i; this.fakes.push(f); w.ents.push(f); }
      w.puff(this.slotX(i) + 10, FLOOR_M - 20, 14, ['#fff', '#ff8af0', '#8ff0ff'], { sp: 2, wide: 20 });
    });
    this.dir = -1;
  }
  // Топката отскача от решетката и на връщане удря самия Мартин
  roll(w, p) {
    const b = this.disco;
    b.x += b.v;
    if (this.t % 6 === 0) w.fx('dust', b.x, FLOOR_M);
    if (overlap({ x: b.x - 9, y: FLOOR_M - 21, w: 18, h: 21 }, p)) w.hurtPlayer(b.x);
    if (b.x < this.x0 + 30 || b.x > this.x1 - 14) {
      b.x = clamp(b.x, this.x0 + 30, this.x1 - 14);
      b.v *= -1;
      b.hits++;
      w.rumble(3);
      sfx('land');
    }
    if (b.hits && Math.abs(b.x - this.x - 10) < 18) {
      this.disco = null;
      this.stun = 140;
      this.set('dizzy');
      w.pop('БАМ! СОБСТВЕНАТА МУ ТОПКА!', this.x + 10, this.y - 10, '#ffe36b');
      w.puff(b.x, FLOOR_M - 12, 24, ['#fff', '#ff9ae0', '#8ff0ff'], { sp: 3 });
      w.rumble(5);
      sfx('crash');
    }
  }
  lines(g, w, list, st) {
    const L = list[Math.floor(st / LINE_M)];
    if (L) speech(g, L[1], clamp(L[0] === 'm' ? this.x + 10 : w.player.cx, w.cam.x + 104, w.cam.x + 216), (L[0] === 'm' ? this.y : w.player.y) - 7);
  }
  draw(g, w) {
    const s = this.state, x = Math.round(this.x), y = Math.round(this.y), down = s === 'dizzy' || s === 'confess';
    for (const m of this.marks) if (this.st % 10 < 6 || this.st > 58) {
      g.fillStyle = s === 'smoke' && this.st < 58 ? '#1a102080' : '#ff4a5c';
      g.fillRect(Math.round(m) - 11, FLOOR_M - 3, 22, 3);
      drawText(g, '!', m - 2, FLOOR_M - 16, { color: '#ff4a3c', outline: '#fff' });
    }
    if (this.disco) g.drawImage(ART.disco(Math.floor(this.disco.x / 7) % 4), Math.round(this.disco.x - 13), FLOOR_M - 25);
    if (!this.hidden && this.flash % 6 < 3) {
      const f = s === 'aimSong' || s === 'song' || s === 'aimBall' || s === 'rage' ? 5 : s === 'drop' ? 1 : down ? 3 : s === 'flee' ? (this.t >> 2) % 2 : 0;
      g.drawImage(martinSprite(f, this.dir, this.mad && !down && s !== 'pick' && s !== 'shuffle' && s !== 'clones'), x - 12, y - 5);
      if ((s === 'aimSong' || s === 'song') && !this.hidden) { const mx = x + 10 + this.dir * 15; g.fillStyle = '#1a1020'; g.fillRect(mx - 3, y + 8, 6, 6); g.fillStyle = '#c4ccda'; g.fillRect(mx - 2, y + 9, 4, 4); }
      // Само истинският се поти
      if ((s === 'pick' || s === 'clones') && this.t % 34 < 20) { g.fillStyle = '#7fd0f5'; g.fillRect(x + 18, y + 2 + ((this.t % 34) >> 1), 2, 4); g.fillRect(x, y + 6 + ((this.t % 34) >> 1), 2, 4); }
      if (down) for (let i = 0; i < 3; i++) g.drawImage(ART.star(), Math.round(x + 7 + Math.cos(this.t * 0.2 + i * 2.1) * 13), Math.round(y - 4 + Math.sin(this.t * 0.2 + i * 2.1) * 3));
    }
    if (s === 'aimSong' || s === 'aimBall') drawText(g, '!', x + 6, y - 20, { color: '#ff4a3c', outline: '#fff', scale: 2 });
    if (s === 'intro') this.lines(g, w, MEET, this.st);
    else if (s === 'confess') this.lines(g, w, SPILL, this.st - 40);
    else if (s === 'rage') speech(g, 'А СЕГА НА БИС!', clamp(x + 10, w.cam.x + 80, w.cam.x + 240), y - 6);
    else if (s === 'song') speech(g, ['ААА-АЙДЕ БЕЕЕ!', 'КЛИМАТИК МО-О-ОЙ!'][this.n % 2], clamp(x + 10, w.cam.x + 80, w.cam.x + 240), y - 6);
    else if (this.sayT > 0) speech(g, this.say, clamp(x + 10, w.cam.x + 80, w.cam.x + 240), y - 6);
  }
}
SPAWN.t = (w, x, y) => new Martin2(x, y);
