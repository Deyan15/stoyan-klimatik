// Дон Мустачо в хасиендата: шапка, бъчви, банда и златен климатик. Четири рунда с контролни точки.
import { TILE, VW, overlap, clamp, approach } from '../core/gfx.js';
import { sfx } from '../core/audio.js';
import { drawText } from '../core/font.js';
import { ART } from '../art/objects.js';
import { donSprite } from '../art/cast3.js';
import { SPAWN, speech } from './entities.js';
import { Proj } from './foes.js';
import { Hat, Barrel } from './foes3.js';

const PATIO = 13 * TILE, BALCONY = 9 * TILE, DON_HP = [4, 4, 3, 5];
const DON_NAMES = ['С ШАПКАТА', 'С БЪЧВИТЕ', 'С БАНДАТА', 'СЪС ЗЛАТНИЯ КЛИМАТИК'];
const DON_SAYS = ['ТИ СИ ОНЗИ БЕЗ РИЗАТА!', 'КАФЕ ЗА ГОСТЕНИНА! С БЪЧВАТА!', 'МОМЧЕТА! ИЗПРАТЕТЕ ГОСПОДИНА!', 'НИКОЙ НЕ ПИПА ЗЛАТНИЯ КЛИМАТИК!'];
const GANG = ['AA', 'A7', '6A'];
const DON_SORE = ['МУСТАКЪТ МИ!', 'КОСТЮМЪТ Е НОВ!', 'АЙ, АЙ, АЙ!'];

class Don {
  constructor(w, phase) {
    Object.assign(this, { t: 0, dir: -1, flash: 0, n: 0, marks: [], sayT: 0, w: 24, h: 44 });
    this.begin(w, phase, true);
  }
  get title() { return `ДОН МУСТАЧО ${this.phase + 1}/4: ${DON_NAMES[this.phase]}`; }
  get hud() { return this.state !== 'end'; }
  get maxHp() { return DON_HP[this.phase]; }
  get mid() { return this.x + this.w / 2; }
  get open() { return this.state === 'tired'; }
  get barrels() { return this.phase === 1; }
  get floor() { return PATIO - this.h; }
  set(s) { this.state = s; this.st = 0; }
  begin(w, phase) {
    this.phase = phase;
    this.hp = DON_HP[phase];
    this.set('intro');
    this.say = DON_SAYS[phase];
    this.n = this.t = 0;
    this.dir = -1;
    this.hat = null;
    this.h = phase === 3 ? 56 : 44;
    this.x = w.pw - (phase === 0 ? 70 : 44);
    this.y = phase === 0 ? this.floor : phase === 3 ? PATIO - 108 : BALCONY - 44;
  }
  tell(w, text) {
    if (this.t - (this.tip || -99) < 80) return;
    this.tip = this.t;
    w.pop(text, clamp(this.mid, 90, w.pw - 90), Math.max(w.cam.y + 60, this.y - 12), '#bff1ff');
  }
  daze(w, wait, text) {
    this.set('tired');
    this.wait = wait;
    this.marks = [];
    w.pop(text, clamp(this.mid, 80, w.pw - 80), this.y - 12, '#ffe36b');
    w.rumble(5);
    sfx('crash');
  }
  // Ударената шапка се връща право в мустака
  catchBack(w) { if (this.phase === 0 && this.state === 'bare') this.daze(w, 160, 'ШАПКА В МУСТАКА! УДРЯЙ!'); }
  caught() { if (this.state === 'bare') this.set('idle'); }
  // Връща true, ако ударът е погълнат
  hitBy(w, how) {
    const s = this.state, beam = how === 'cold' || how === 'hot';
    if (['intro', 'trans', 'end'].includes(s) || this.flash > 0) return beam;
    if (how === 'back' && this.phase === 3) {
      if (s !== 'tired') this.daze(w, 170, 'ПАДНА! УДРЯЙ ГО!');
      return true;
    }
    const ok = this.phase === 1 ? how === 'back' : this.open && !beam;
    if (!ok) { this.tell(w, beam && this.open ? 'СЕГА С ЮМРУЦИ!' : ['УДАРИ ШАПКАТА, КОГАТО ЛЕТИ!', 'ВЪРНИ МУ ДЪРВЕНИТЕ БЪЧВИ!', 'ПЪРВО БАНДАТА!', 'ВЪРНИ МУ ЗЛАТНИТЕ ТОПКИ!'][this.phase]); return true; }
    this.hp--;
    this.flash = 36;
    w.stop = 6;
    w.rumble(6);
    sfx('punch');
    w.puff(this.mid, this.y + 14, 20, ['#fff', '#ffd23c', '#f8ecc8'], { sp: 3, life: 28 });
    this.say = DON_SORE[this.hp % 3];
    this.sayT = 70;
    if (this.hp <= 0) {
      this.marks = [];
      for (const e of w.ents) { if (e instanceof Proj || e instanceof Hat || e instanceof Barrel) e.gone = true; if (e.foe && !e.out) e.knock(w, 1); }
      this.set('trans');
      sfx('roar');
    } else if (this.phase === 0) this.hop(this.mid > w.pw / 2 ? 46 : w.pw - 70, this.floor);
    else if (this.phase === 1) { if (this.hp === 2) this.call(w, 'A'); }
    else if (this.phase === 2) this.hop(w.pw - 44, BALCONY - 44);
    else this.set('rise');
    return true;
  }
  hop(x, y) {
    this.set('hop');
    Object.assign(this, { fx: this.x, fy: this.y, tx: x, ty: y });
    sfx('jump');
  }
  fly() {
    const k = Math.min(1, this.st / 48);
    this.x = this.fx + (this.tx - this.fx) * k;
    this.y = this.fy + (this.ty - this.fy) * k - Math.sin(k * Math.PI) * 64;
    return k >= 1;
  }
  slam(w) {
    w.rumble(7);
    sfx('crash');
    for (const q of [-1, 1]) w.ents.push(new Proj(this.mid + q * 18, PATIO - 4, q * 2.1, 0, 'wave', 0));
  }
  call(w, list) {
    [...list].forEach((ch, i) => {
      const left = (w.player.cx > w.pw / 2) !== (i % 2 === 1), x = left ? 14 + i * 12 : w.pw - 34 - i * 12, e = SPAWN[ch](w, x, ch === '6' ? 88 : PATIO - TILE);
      Object.assign(e, { id: `gang${this.t}${i}`, crew: true, awake: true, alarm: 300, st: -40 * i });
      w.ents.push(e);
      w.puff(e.x + 8, e.y + 10, 14, ['#fff', '#ffe36b'], { sp: 2 });
    });
    sfx('whiff');
  }

  update(w) {
    this.t++;
    this.st++;
    if (this.flash > 0) this.flash--;
    if (this.sayT > 0) this.sayT--;
    const p = w.player, dx = p.cx - this.mid;
    if (w.state !== 'play') {
      if (this.state === 'end') { this.vy = (this.vy || 0) + 0.2; this.y = Math.min(PATIO - 44, this.y + this.vy); }
      return;
    }
    if (this.state === 'intro') { if (this.st > 110) this.set('idle'); return; }
    if (this.state === 'trans') {
      if (this.st % 9 === 0) w.puff(this.x + Math.random() * this.w, this.y + Math.random() * this.h, 9, ['#fff', '#ffd23c', '#d8302c'], { sp: 2 }), sfx('crate');
      if (this.st > 100) {
        if (this.phase < 3) {
          w.run.phase = this.phase + 1;
          w.run.check = { id: 'boss', x: 40, y: PATIO - 28 };
          p.hp = Math.max(3, p.hp);
          w.pop('КОНТРОЛНА ТОЧКА', p.cx, p.y - 14, '#bff1ff');
          sfx('check');
          this.begin(w, this.phase + 1);
        } else {
          this.set('end');
          w.win();
        }
      }
      return;
    }
    [this.hatter, this.brewer, this.boss, this.golden][this.phase].call(this, w, p, dx);
    if (this.open && !this.flash && p.vy > 0 && overlap(this, p) && p.prevB <= this.y + 14) {
      this.hitBy(w, 'stomp');
      p.y = this.y - p.h;
      p.spring(5.2);
    }
  }

  // Рунд 1: шапка бумеранг и засилка с корема
  hatter(w, p, dx) {
    const s = this.state, fast = (4 - this.hp) * 6;
    if (s === 'idle') {
      this.dir = Math.sign(dx) || 1;
      if (this.st > 40 - fast) { this.set(this.n++ % 3 === 2 ? 'aimCharge' : 'aimHat'); sfx('warn'); }
    } else if (s === 'aimHat') {
      this.dir = Math.sign(dx) || 1;
      if (this.st > 44 - fast) {
        this.hat = new Hat(this, this.mid + this.dir * 20, PATIO - 18, this.dir, 170, 2.9 + fast * 0.02);
        w.ents.push(this.hat);
        this.set('bare');
        sfx('whiff');
      }
    } else if (s === 'bare') {
      if (!this.hat || this.hat.gone || this.hat.hit) this.set('idle');
    } else if (s === 'aimCharge') {
      if (this.st < 20) this.dir = Math.sign(dx) || 1;
      if (this.st > 56) { this.set('charge'); sfx('roar'); }
    } else if (s === 'charge') {
      this.x += this.dir * (3.1 + fast * 0.03);
      if (this.st % 4 === 0) w.fx('dust', this.mid - this.dir * 12, PATIO);
      if (overlap({ x: this.x + 4, y: this.y + 8, w: 16, h: 36 }, p)) w.hurtPlayer(this.mid);
      if (this.x < 6 || this.x > w.pw - 30) { this.x = clamp(this.x, 6, w.pw - 30); this.daze(w, 110, 'БАМ! В СТЕНАТА!'); }
    } else if (s === 'hop') { if (this.fly()) { w.fx('land', this.mid, PATIO); this.set('idle'); } }
    else if (s === 'tired' && this.st > this.wait) this.set('idle');
  }

  // Рунд 2: от балкона търкаля бъчви. Дървените се връщат, железните се прескачат
  brewer(w) {
    const s = this.state, fast = (4 - this.hp) * 6;
    if (s === 'idle') {
      this.dir = -1;
      if (this.st > 62 - fast) { this.steel = this.n++ % 3 === 1; this.set('aimRoll'); sfx('grumble'); }
    } else if (s === 'aimRoll') {
      if (this.st > 34) {
        w.ents.push(new Barrel(this.mid - 22, BALCONY, -1.7 - fast * 0.02, this.steel));
        sfx('whiff');
        this.set('idle');
      }
    }
  }

  // Рунд 3: бандата първо, после Донът скача лично
  boss(w, p, dx) {
    const s = this.state, crew = w.ents.some((e) => e.crew && !e.out && !e.gone);
    if (s === 'idle') { if (this.st > 40) { this.call(w, GANG[3 - this.hp]); this.set('watch'); } }
    else if (s === 'watch') {
      this.dir = -1;
      if (!crew && this.st > 60) { this.set('aimLeap'); this.say = 'ВСИЧКО САМ ЛИ ДА ПРАВЯ?!'; this.sayT = 80; sfx('warn'); }
    } else if (s === 'aimLeap') {
      this.dir = Math.sign(dx) || 1;
      if (this.st < 30) this.marks = [clamp(p.cx, 24, w.pw - 24)];
      if (this.st > 52) this.hop(this.marks[0] - 12, this.floor);
    } else if (s === 'hop') {
      if (this.marks.length && this.st > 26 && overlap({ x: this.x + 2, y: this.y + 8, w: 20, h: 36 }, p)) w.hurtPlayer(this.mid);
      if (this.fly()) {
        if (this.marks.length) { this.slam(w); this.daze(w, 130, 'ЗАДЪХА СЕ! УДРЯЙ!'); } else this.set('idle');
      }
    } else if (s === 'tired' && this.st > this.wait) this.set('aimLeap');
  }

  // Рунд 4: лети върху златния климатик, мята топки и се забива отгоре
  golden(w, p, dx) {
    const s = this.state, fast = (5 - this.hp) * 4;
    if (s === 'idle' || s === 'aimBalls' || s === 'aimBills') {
      this.x = approach(this.x, clamp(w.pw / 2 - 12 + Math.sin(this.t * 0.016) * 112, 8, w.pw - 32), 1.8);
      this.y = approach(this.y, PATIO - 108 + Math.sin(this.t * 0.05) * 8, 2);
      this.dir = Math.sign(dx) || 1;
    }
    if (s === 'idle') { if (this.st > 56 - fast) { this.set(['aimBalls', 'aimBills', 'aimBalls', 'aimDrop'][this.n++ % 4]); sfx('warn'); if (this.state === 'aimBills') this.marks = [p.cx - 64, p.cx, p.cx + 64].filter((x) => x > 10 && x < w.pw - 10); } }
    else if (s === 'aimBalls') {
      if (this.st === 34 || this.st === 62 - fast) {
        const sy = this.y + 52, tx = p.cx - this.mid, ty = p.y + 14 - sy, d = Math.hypot(tx, ty) || 1, v = 2 + fast * 0.02;
        w.ents.push(new Proj(this.mid, sy, (tx / d) * v, (ty / d) * v, 'goldBall', 0));
        sfx('cold');
      }
      if (this.st > 84) this.set('idle');
    } else if (s === 'aimBills') {
      if (this.st === 50) { for (const x of this.marks) w.ents.push(new Proj(x, w.cam.y - 4, 0, 2, 'goldUnit', 0.12)); this.marks = []; sfx('whiff'); }
      if (this.st > 90) this.set('idle');
    } else if (s === 'aimDrop') {
      if (this.st < 40) this.marks = [clamp(p.cx, 24, w.pw - 24)];
      this.x = approach(this.x, this.marks[0] - 12, 4.5);
      if (this.st > 64) { this.vy = 1; this.set('drop'); }
    } else if (s === 'drop') {
      this.vy += 0.35;
      this.y += this.vy;
      if (overlap({ x: this.x - 2, y: this.y + 10, w: 28, h: 46 }, p)) w.hurtPlayer(this.mid);
      if (this.y >= this.floor) { this.y = this.floor; this.slam(w); this.daze(w, 80, 'ЗАСЕДНА! УДРЯЙ!'); }
    } else if (s === 'tired') {
      this.vy = Math.min(5, (this.vy || 0) + 0.3);
      this.y = Math.min(this.floor, this.y + this.vy);
      if (this.st > this.wait) this.set('rise');
    } else if (s === 'rise') { this.vy = 0; this.y -= 2.4; if (this.y < PATIO - 104) this.set('idle'); }
  }

  draw(g, w) {
    const s = this.state, x = Math.round(this.x), y = Math.round(this.y), mid = Math.round(this.mid), foot = y + this.h;
    const warn = (a, b) => { if (this.t % 10 < 6) { g.fillStyle = '#ff4a5c'; g.fillRect(Math.round(a), PATIO - 3, Math.round(b - a), 3); } };
    for (const m of this.marks) if (s !== 'hop' || this.st < 40) { warn(m - 14, m + 14); drawText(g, '!', m - 2, PATIO - 17, { color: '#ff4a3c', outline: '#fff' }); }
    if (s === 'aimCharge') warn(this.dir > 0 ? mid : 0, this.dir > 0 ? w.pw : mid);
    if (this.phase === 1 && s !== 'end') for (const [a, b] of [[16, 0], [6, -17]]) g.drawImage(ART.barrel(0), w.pw - 32 + a, BALCONY - 21 + b);
    if (this.flash % 6 < 3) {
      const gold = this.phase === 3, on = gold && s !== 'end', over = s === 'trans' || s === 'tired';
      if (on) {
        g.drawImage(ART.goldAc(this.t % 60 > 40), mid - 16, foot - 15);
        if (!over) for (let i = 0; i < 4; i++) { g.fillStyle = '#fff0a0'; g.fillRect(mid - 12 + i * 8, foot + ((this.t * 2 + i * 5) % 12), 2, 3); }
      }
      const f = s === 'end' ? 5 : over ? 3 : s === 'bare' ? 4 : s === 'watch' || s === 'intro' ? 6 : s === 'aimHat' || s === 'aimRoll' || s === 'aimBalls' || s === 'aimBills' ? 2 : s === 'charge' ? (this.t >> 2) % 2 : s === 'aimLeap' || s === 'hop' ? 1 : 0;
      g.drawImage(donSprite(f, this.dir, gold && !over && s !== 'end'), mid - 32 + (s.startsWith('aim') && this.t % 4 < 2 ? 1 : 0), foot - 54 - (on ? 12 : 0));
      if (s === 'aimRoll') g.drawImage(this.steel ? ART.steelBarrel(0) : ART.barrel(0), mid - 34, foot - 21);
      if (over) for (let i = 0; i < 3; i++) g.drawImage(ART.star(), Math.round(mid - 4 + Math.cos(this.t * 0.2 + i * 2.1) * 18), Math.round(foot - 60 - (on ? 12 : 0) + Math.sin(this.t * 0.2 + i * 2.1) * 3));
    }
    if (s.startsWith('aim')) drawText(g, '!', mid + 20, Math.max(w.cam.y + 34, y - 6), { color: '#ff4a3c', outline: '#fff', scale: 2 });
    if (s === 'intro' || this.sayT > 0) speech(g, this.say, clamp(mid, 108, VW - 108), Math.max(w.cam.y + 46, y - 16));
  }
  drawOver() {}
}
SPAWN.don = (w, phase) => new Don(w, phase);
