// Симон на терасата: четири рунда, всеки с контролна точка и с различен начин за победа.
import { TILE, VW, overlap, clamp, approach } from '../core/gfx.js';
import { sfx } from '../core/audio.js';
import { drawText } from '../core/font.js';
import { ART } from '../art/objects.js';
import { simonSprite } from '../art/cast2.js';
import { jeepSide } from '../art/cars.js';
import { SPAWN, speech } from './entities.js';
import { Proj } from './foes.js';

const YARD = 13 * TILE, SIMON_HP = [4, 6, 3, 5], GAPS = [4, 5, 9, 10, 14, 15];
const ISLES = [[0, 4], [6, 9], [11, 14], [16, 20]]; // здравите места в последния рунд, в плочки
const NAMES = ['С ЮМРУЦИ', 'СЪС СТУД', 'С ДЖИПА', 'С ЯРОСТ'];
const SAYS = ['ТИ ЛИ СИ ГОЛИЯТ ОТ КЛИПКЛОП?', 'ИЗКУПИХ ГИ ВСИЧКИТЕ! ЗАМРЪЗВАЙ!', 'ЩЕ ТЕ СГАЗЯ КАТО ФАС!', 'СТИГА! ТЕРАСАТА ДА ПАДА!'];

class Simon {
  constructor(w, phase) {
    Object.assign(this, { t: 0, dir: -1, flash: 0, n: 0, marks: [], units: [], sayT: 0, beam: null });
    this.begin(w, phase, true);
  }
  get title() { return `СИМОН ${this.phase + 1}/4: ${NAMES[this.phase]}`; }
  get hud() { return this.state !== 'end'; }
  get maxHp() { return SIMON_HP[this.phase]; }
  get mid() { return this.x + this.w / 2; }
  get open() { return this.state === 'tired' || this.state === 'stall' || (this.phase === 1 && !['intro', 'trans', 'end'].includes(this.state)); }
  // Щитът сменя цвета си; иска обратния режим
  get shield() { return Math.floor(this.t / 230) % 2 ? 'hot' : 'cold'; }
  set(s) {
    this.state = s;
    this.st = 0;
  }
  begin(w, phase, fresh) {
    this.phase = phase;
    this.hp = SIMON_HP[phase];
    this.set('intro');
    this.say = SAYS[phase];
    this.n = 0;
    this.dir = -1;
    this.t = 0;
    const right = w.pw - 60;
    if (phase === 0 || phase === 3) Object.assign(this, { w: 22, h: 42, x: right, y: YARD - 42 });
    if (phase === 1) Object.assign(this, { w: 56, h: 40, x: w.pw - 100, y: YARD - 82 });
    if (phase === 2) Object.assign(this, { w: 78, h: 38, x: w.pw - 84, y: YARD - 38, side: 1, passes: 0 });
    if (phase === 3) {
      this.isle = 3;
      if (fresh) for (const c of GAPS) for (let r = 13; r < w.th; r++) w.setTile(c, r, '.');
      else this.crumble = 0;
    }
  }
  tell(w, text) {
    if (this.t - (this.tip || -99) < 80) return;
    this.tip = this.t;
    w.pop(text, clamp(this.mid, 80, w.pw - 80), this.y - 12, '#bff1ff');
  }
  // Връща true, ако ударът е погълнат
  hitBy(w, how) {
    const s = this.state, beamShot = how === 'cold' || how === 'hot';
    if (['intro', 'trans', 'end'].includes(s) || this.flash > 0) return beamShot;
    if (this.phase === 3 && how === 'back') {
      this.y = YARD - 42;
      this.set('tired');
      this.wait = 190;
      w.pop('ПО ГЛАВАТА! УДРЯЙ ГО!', this.mid, this.y - 12, '#ffe36b');
      w.rumble(5);
      sfx('crash');
      return true;
    }
    let ok = false;
    if (this.phase === 1) {
      ok = how === 'back' || (beamShot && how !== this.shield);
      if (!ok) this.tell(w, beamShot ? (this.shield === 'cold' ? 'СИН ЩИТ: ТРЯБВА ТОПЛО!' : 'ЧЕРВЕН ЩИТ: ТРЯБВА СТУД!') : 'СТРЕЛЯЙ С ДИСТАНЦИОННОТО!');
    } else {
      ok = this.open && !beamShot;
      if (!ok) this.tell(w, beamShot ? 'ТОЙ ОБИЧА СТУДА. УДРЯЙ!' : ['БЛОКИРА! ИЗЧАКАЙ ДА СЕ УМОРИ!', '', 'НЕ СПИРАЙ ДЖИП С РЪЦЕ!', 'ВЪРНИ МУ КЛИМАТИКА!'][this.phase]);
    }
    if (!ok) return true;
    this.hp--;
    this.flash = this.phase === 1 ? 50 : 36;
    w.stop = 6;
    w.rumble(6);
    sfx('punch');
    w.puff(this.mid, this.y + 14, 20, ['#fff', '#ffe36b', '#8ff0ff'], { sp: 3, life: 28 });
    if (this.hp <= 0) {
      this.marks = [];
      this.units = [];
      this.beam = null;
      for (const e of w.ents) { if (e instanceof Proj) e.gone = true; if (e.foe && !e.out) e.knock(w, 1); }
      this.set('trans');
      sfx('roar');
    } else if (this.phase === 0) { this.say = ['ТЕНИСКАТА!', 'ТОВА СЕ БРОИ ЗА КАРДИО!', 'ОХ!'][this.hp % 3]; this.sayT = 70; this.hop(w, this.mid > w.pw / 2 ? 50 : w.pw - 72); }
    else if (this.phase === 2) { this.set('leave'); this.say = 'ЛАКЪТ ПО БОЯТА?!'; this.sayT = 70; }
    else if (this.phase === 3) this.jumpAway(w);
    return true;
  }
  hop(w, to) {
    this.set('hop');
    this.from = this.x;
    this.to = to;
    this.high = 78;
    sfx('jump');
  }
  jumpAway(w) {
    const p = w.player, mine = ISLES.findIndex(([a, b]) => p.cx >= a * TILE - 14 && p.cx < b * TILE + 14);
    const free = [0, 1, 2, 3].filter((i) => i !== mine && i !== this.isle);
    this.isle = free.sort((a, b) => Math.abs(ISLES[b][0] * TILE - p.x) - Math.abs(ISLES[a][0] * TILE - p.x))[this.n % 2 && free.length > 1 ? 1 : 0];
    const [a, b] = ISLES[this.isle];
    this.hop(w, ((a + b) / 2) * TILE - 11);
  }

  update(w) {
    this.t++;
    this.st++;
    if (this.flash > 0) this.flash--;
    if (this.sayT > 0) this.sayT--;
    const p = w.player, dx = p.cx - this.mid;
    if (w.state !== 'play') {
      if (this.state === 'end') { this.vy = (this.vy || 0) + 0.2; this.y = Math.min(YARD - 42, this.y + this.vy); }
      return;
    }
    if (this.crumble !== undefined && this.crumble < GAPS.length * 14) this.collapse(w);
    if (this.state === 'intro') {
      if (this.st > 110) this.set(this.phase === 2 ? 'leave' : 'idle');
      return;
    }
    if (this.state === 'trans') {
      if (this.st % 9 === 0) w.puff(this.x + Math.random() * this.w, this.y + Math.random() * this.h, 9, ['#fff', '#ffd23c', '#8fdcff'], { sp: 2 }), sfx('crate');
      if (this.st > 100) {
        if (this.phase < 3) {
          w.run.phase = this.phase + 1;
          w.run.check = { id: 'boss', x: 40, y: YARD - 28 };
          p.hp = Math.max(3, p.hp);
          w.pop('КОНТРОЛНА ТОЧКА', p.cx, p.y - 14, '#bff1ff');
          sfx('check');
          this.begin(w, this.phase + 1, false);
        } else {
          this.set('end');
          w.win();
        }
      }
      return;
    }
    [this.fists, this.frost, this.jeep, this.rage][this.phase].call(this, w, p, dx);
    // Скок отгоре, докато е уморен
    if (this.phase !== 1 && this.open && !this.flash && p.vy > 0 && overlap(this, p) && p.prevB <= this.y + 14) {
      this.hitBy(w, 'stomp');
      p.y = this.y - p.h;
      p.spring(5.2);
    }
  }

  fly() {
    const k = Math.min(1, this.st / 46);
    this.x = this.from + (this.to - this.from) * k;
    this.y = YARD - 42 - Math.sin(k * Math.PI) * this.high;
    return k >= 1;
  }

  // Рунд 1: серия юмруци, банкноти и скок
  fists(w, p, dx) {
    const s = this.state, quick = (4 - this.hp) * 5;
    if (s === 'idle') {
      this.dir = Math.sign(dx) || 1;
      if (this.st > 44 - quick) { this.set(['aimCombo', 'aimBills', 'aimLeap'][this.n++ % 3]); this.combo = 0; sfx('warn'); }
    } else if (s === 'aimCombo') {
      if (this.st < 14) this.dir = Math.sign(dx) || 1;
      if (this.st > (this.combo ? 30 : 42)) { this.set('punch'); sfx('whiff'); }
    } else if (s === 'punch') {
      if (this.st < 17) this.x = clamp(this.x + this.dir * 4, 6, w.pw - 28);
      if (this.st < 19 && overlap({ x: this.dir > 0 ? this.x : this.x - 14, y: this.y + 8, w: 36, h: 32 }, p)) w.hurtPlayer(this.mid);
      if (this.st > 24) {
        if (++this.combo < 3) this.set('aimCombo');
        else { this.set('tired'); this.wait = 120; w.pop('ЗАДЪХА СЕ! УДРЯЙ!', clamp(this.mid, 70, w.pw - 70), this.y - 12, '#ffe36b'); }
      }
    } else if (s === 'aimBills') {
      this.dir = Math.sign(dx) || 1;
      if (this.st > 36) this.set('bills');
    } else if (s === 'bills') {
      if (this.st % 30 === 1 && this.st < 80) {
        const odd = Math.floor(this.st / 30) % 2;
        for (let i = 0; i < 3 + odd; i++) w.ents.push(new Proj(this.mid + this.dir * 14, this.y + 10, this.dir * (1.1 + i * 0.85 + odd * 0.3), -3.4 + i * 0.3, 'bill', 0.1));
        sfx('whiff');
      }
      if (this.st > 112) this.set('idle');
    } else if (s === 'aimLeap') {
      if (this.st < 28) this.marks = [clamp(p.cx, 24, w.pw - 24)];
      if (this.st > 46) this.hop(w, this.marks[0] - 11);
    } else if (s === 'hop') {
      const slam = this.marks.length;
      if (slam && this.st > 26 && overlap({ x: this.x + 2, y: this.y + 8, w: 18, h: 34 }, p)) w.hurtPlayer(this.mid);
      if (this.fly()) {
        this.marks = [];
        w.fx('land', this.mid, YARD);
        if (slam) {
          w.rumble(6);
          sfx('crash');
          for (const q of [-1, 1]) w.ents.push(new Proj(this.mid + q * 16, YARD - 4, q * 2.2, 0, 'wave', 0));
          this.set('tired');
          this.wait = 75;
        } else this.set('idle');
      }
    } else if (s === 'tired' && this.st > this.wait) this.set('idle');
  }

  // Рунд 2: летящ климатик със сменящ се щит
  frost(w, p, dx) {
    const s = this.state, hold = s === 'aimBeam' || s === 'beam';
    if (!hold) {
      const want = clamp(w.pw / 2 - 28 + Math.sin(this.t * 0.014) * 116, 6, w.pw - 62);
      this.x = approach(this.x, want, 1.9);
      this.y = YARD - 84 + Math.sin(this.t * 0.045) * 9;
      this.dir = Math.sign(dx) || 1;
    }
    for (const u of this.units) if (--u.t === 0) { w.ents.push(new Proj(u.x, w.cam.y - 4, 0, 2, 'unit', 0.12)); sfx('cold'); }
    this.units = this.units.filter((u) => u.t > -40);
    if (s === 'idle') {
      if (this.st > 74) {
        const k = ['units', 'aimBeam', 'aim'][this.n++ % 3];
        this.set(k);
        sfx('warn');
        if (k === 'units') this.units = [p.cx, p.cx - 58, p.cx + 58, p.cx + (this.n % 2 ? 116 : -116)].filter((x) => x > 8 && x < w.pw - 8).map((x, i) => ({ x, t: 48 + i * 9 }));
        // Лъчът мете две трети от терасата и започва от страната на Симон
        if (k === 'aimBeam') { const r = this.mid > w.pw / 2; this.beam = { x: r ? w.pw - 20 : 20, v: r ? -1.9 : 1.9, end: r ? w.pw * 0.36 : w.pw * 0.64 }; }
      }
    } else if (s === 'units') { if (this.st > 110) this.set('idle'); }
    else if (s === 'aim') {
      if (this.st === 30 || this.st === 52 || this.st === 74) {
        const sy = this.y + 36, tx = p.cx - this.mid, ty = p.y + 14 - sy, d = Math.hypot(tx, ty) || 1;
        w.ents.push(new Proj(this.mid, sy, (tx / d) * 2.1, (ty / d) * 2.1, 'ice', 0));
        sfx('cold');
      }
      if (this.st > 90) this.set('idle');
    } else if (s === 'aimBeam') {
      this.x = approach(this.x, clamp(this.beam.x - 28, 4, w.pw - 60), 4);
      this.y = approach(this.y, YARD - 96, 2);
      if (this.st > 62) this.set('beam');
    } else if (s === 'beam') {
      const b = this.beam;
      b.x += b.v;
      this.x = clamp(b.x - 28, 4, w.pw - 60);
      if (this.st % 16 === 1) sfx('suck');
      w.puff(b.x, YARD - 4, 2, ['#fff', '#8fdcff'], { sp: 1.6, up: 1, wide: 16 });
      if (overlap({ x: b.x - 8, y: this.y + 38, w: 16, h: YARD - this.y - 38 }, p)) w.hurtPlayer(b.x);
      if ((b.end - b.x) * b.v <= 0) { this.beam = null; this.set('idle'); }
    }
  }

  // Рунд 3: джипът минава през терасата, накрая се забива в саксия
  jeep(w, p) {
    const s = this.state, out = 96;
    if (s === 'leave') {
      this.x += this.side * 3.4;
      if (this.x > w.pw + 20 || this.x < -this.w - 20) { this.set('away'); this.passes = 0; }
    } else if (s === 'away') {
      this.x = this.side > 0 ? w.pw + 20 : -this.w - 20;
      if (this.st === 30) {
        const alive = w.ents.some((e) => e.foe && !e.out);
        if (this.hp < 3 && !alive && !this.passes) {
          const e = SPAWN.K(w, Math.round(clamp(w.pw - p.x, 40, w.pw - 40)), YARD - 60);
          e.id = 'dog' + this.t;
          e.awake = true;
          w.ents.push(e);
        } else {
          const k = this.side > 0 ? w.pw - 6 : 6;
          for (const v of [1.5, 2.6]) w.ents.push(new Proj(k, YARD - 90, -this.side * v, -1.5, 'box', 0.08));
        }
      }
      if (this.st === 60) { this.set('aimRam'); this.dir = -this.side; sfx('honk'); }
    } else if (s === 'aimRam') {
      if (this.st % 18 === 0) sfx('honk');
      if (this.st > 54) this.set('ram');
    } else if (s === 'ram') {
      const v = 4.4 + (3 - this.hp) * 0.5;
      this.x += this.dir * v;
      if (this.t % 3 === 0) w.fx('dust', this.mid - this.dir * 34, YARD);
      if (overlap({ x: this.x + 4, y: this.y + 8, w: this.w - 8, h: this.h - 8 }, p)) w.hurtPlayer(this.mid);
      const last = this.passes >= (this.hp === 2 ? 2 : 1), wall = this.dir > 0 ? w.pw - this.w - 2 : 2;
      if (last && (this.x - wall) * this.dir >= 0) {
        this.x = wall;
        this.set('stall');
        this.side = this.dir;
        w.rumble(9);
        sfx('crash');
        w.pop('ЗАБИ СЕ! УДРЯЙ!', clamp(this.mid, 70, w.pw - 70), this.y - 14, '#ffe36b');
        w.puff(this.mid + this.dir * 34, this.y + 20, 26, ['#fff', '#c98f4e', '#6cac4c'], { sp: 3, up: 1 });
      } else if (this.x > w.pw + 20 || this.x < -this.w - 20) { this.passes++; this.side = this.dir; this.set('away'); }
    } else if (s === 'stall') {
      if (this.t % 6 === 0) w.puff(this.mid + this.dir * 28, this.y + 12, 2, ['#fff', '#9aa2b4'], { sp: 0.6, up: 1, g: -0.02 });
      if (this.st > 170) this.set('leave');
    }
  }

  // Рунд 4: скача по здравите острови и мята климатици, които се връщат с дистанционното
  rage(w, p, dx) {
    const s = this.state, fast = (5 - this.hp) * 5;
    if (s === 'idle') {
      this.dir = Math.sign(dx) || 1;
      if (this.st > 34 - fast) {
        const k = ['aimThrow', 'aimThrow', 'aimLeap', 'aimBills'][this.n++ % 4];
        this.set(k);
        this.shots = 0;
        sfx('warn');
      }
    } else if (s === 'aimThrow') {
      this.dir = Math.sign(dx) || 1;
      if (this.st > 40 - fast) {
        const sy = this.y + 4, tx = p.cx - this.mid, ty = p.y + 12 - sy, d = Math.hypot(tx, ty) || 1, v = 2.3 + (5 - this.hp) * 0.15;
        w.ents.push(new Proj(this.mid + this.dir * 12, sy, (tx / d) * v, (ty / d) * v, 'acbox', 0));
        sfx('whiff');
        if (++this.shots >= 2) this.jumpAway(w);
        else this.set('aimThrow');
      }
    } else if (s === 'aimBills') {
      this.dir = Math.sign(dx) || 1;
      if (this.st === 40) { for (let i = 0; i < 5; i++) w.ents.push(new Proj(this.mid + this.dir * 12, this.y + 8, this.dir * (0.9 + i * 0.7), -3.6 + i * 0.25, 'bill', 0.1)); sfx('whiff'); }
      if (this.st > 70) this.jumpAway(w);
    } else if (s === 'aimLeap') {
      // Скача на острова на Стоян и разлюлява пода
      if (this.st < 26) { this.isle = ISLES.reduce((m, [a, b], i) => (Math.abs(((a + b) / 2) * TILE - p.cx) < Math.abs(((ISLES[m][0] + ISLES[m][1]) / 2) * TILE - p.cx) ? i : m), 0); const [a, b] = ISLES[this.isle]; this.marks = [((a + b) / 2) * TILE]; }
      if (this.st > 54) this.hop(w, this.marks[0] - 11);
    } else if (s === 'hop') {
      const slam = this.marks.length;
      if (slam && this.st > 26 && overlap({ x: this.x + 2, y: this.y + 8, w: 18, h: 34 }, p)) w.hurtPlayer(this.mid);
      if (this.fly()) {
        this.marks = [];
        w.fx('land', this.mid, YARD);
        if (slam) { w.rumble(7); sfx('crash'); for (const q of [-1, 1]) w.ents.push(new Proj(this.mid + q * 14, YARD - 4, q * 2, 0, 'wave', 0)); this.set('tired'); this.wait = 60; }
        else this.set('idle');
      }
    } else if (s === 'tired' && this.st > this.wait) this.jumpAway(w);
  }
  collapse(w) {
    if (this.crumble % 14 === 0) {
      const c = GAPS[this.crumble / 14];
      for (let r = 13; r < w.th; r++) w.setTile(c, r, '.');
      w.puff(c * TILE + 8, YARD + 4, 14, ['#6cac4c', '#8c6844', '#d8c0a0'], { sp: 2, up: 1.5, g: 0.18, wide: 16, life: 40 });
      w.rumble(4);
      sfx('crash');
    }
    this.crumble++;
  }

  draw(g, w) {
    const s = this.state, x = Math.round(this.x), y = Math.round(this.y), mid = Math.round(this.mid), blink = this.flash % 6 > 2, over = s === 'end' || s === 'trans';
    const warn = (a, b) => { if (this.t % 10 < 6) { g.fillStyle = '#ff4a5c'; g.fillRect(Math.round(a), YARD - 3, Math.round(b - a), 3); } };
    for (const m of this.marks) { warn(m - 14, m + 14); drawText(g, '!', m - 2, YARD - 17, { color: '#ff4a3c', outline: '#fff' }); }
    for (const u of this.units) if (u.t > -20) warn(u.x - 9, u.x + 9);
    if (this.beam) {
      const b = this.beam;
      if (s === 'aimBeam') warn(Math.min(b.x, b.end) - 8, Math.max(b.x, b.end) + 8);
      else { g.fillStyle = '#8fdcffa0'; g.fillRect(Math.round(b.x) - 9, y + 38, 18, YARD - y - 38); g.fillStyle = '#ffffff'; g.fillRect(Math.round(b.x) - 4 + (this.t % 3), y + 38, 7, YARD - y - 38); }
    }
    if (s === 'aimCombo' && this.st % 8 < 5) warn(this.dir > 0 ? mid : mid - 92, this.dir > 0 ? mid + 92 : mid);
    if (s === 'aimRam') { warn(0, w.pw); drawText(g, '!!', this.dir > 0 ? 8 : w.pw - 20, YARD - 50, { color: '#ff4a3c', outline: '#fff', scale: 2 }); }
    if (!blink) {
      if (this.phase === 1 && s !== 'end') {
        // Наръч климатици, върху който Симон лети
        for (const k of [0, 1, 2]) g.drawImage(ART.smallAc(false), mid - 30 + k * 20, y + 28 + (k === 1 ? 2 : 0));
        for (let i = 0; i < 5; i++) { g.fillStyle = '#c8f2ff'; g.fillRect(mid - 26 + i * 12, y + 42 + ((this.t * 2 + i * 7) % 14), 2, 4); }
        g.drawImage(simonSprite(s === 'trans' ? 3 : s === 'aim' || s === 'aimBeam' || s === 'units' ? 5 : 6, this.dir), mid - 28, y - 15);
        if (s !== 'trans') {
          const soon = this.t % 230 > 190 && this.t % 8 < 4, c = soon ? '#ffffff' : this.shield === 'cold' ? '#4bb4e8' : '#ff6a3c';
          for (let i = 0; i < 26; i++) { const a = (i / 26) * Math.PI * 2 + this.t * 0.03; g.fillStyle = i % 3 ? c : '#ffffff'; g.fillRect(Math.round(mid + Math.cos(a) * 37) - 1, Math.round(y + 14 + Math.sin(a) * 34) - 1, 3, 3); }
          g.drawImage(ART.modeIcon(this.shield === 'cold'), mid - 6, y - 38);
        }
      } else if (this.phase === 2 && s !== 'end') {
        g.drawImage(jeepSide(s === 'leave' ? (this.side > 0 ? 1 : -1) : this.dir || -1, false), x - 3, y - 6 + (s === 'ram' && this.t % 4 < 2 ? 1 : 0));
        if (s === 'stall' || s === 'trans') for (let i = 0; i < 3; i++) g.drawImage(ART.star(), Math.round(mid - 4 + Math.cos(this.t * 0.2 + i * 2.1) * 20), Math.round(y - 10 + Math.sin(this.t * 0.2 + i * 2.1) * 3));
      } else {
        const f = over || s === 'tired' ? 3 : s === 'punch' ? 4 : s === 'aimCombo' ? 2 : s === 'aimThrow' || s === 'aimLeap' || s === 'aimBills' || s === 'bills' ? 5 : s === 'hop' ? 1 : s === 'intro' ? 7 : 0;
        g.drawImage(simonSprite(f, this.dir, this.phase === 3 && f !== 3), mid - 28 + (s.startsWith('aim') && this.t % 4 < 2 ? 1 : 0), y - 4);
        if (s === 'aimThrow') g.drawImage(ART.smallAc(false), mid - 10, y - 14);
        if (f === 3) for (let i = 0; i < 3; i++) g.drawImage(ART.star(), Math.round(mid - 4 + Math.cos(this.t * 0.2 + i * 2.1) * 14), Math.round(y - 5 + Math.sin(this.t * 0.2 + i * 2.1) * 3));
      }
    }
    if (s.startsWith('aim') && s !== 'aimRam') drawText(g, '!', mid - 2, y - (this.phase === 1 ? 54 : 26), { color: '#ff4a3c', outline: '#fff', scale: 2 });
    if (s === 'intro' || this.sayT > 0) speech(g, this.say, clamp(mid, 104, VW - 104), Math.max(w.cam.y + 46, y - (this.phase === 1 ? 24 : 14)));
  }
  drawOver() {}
}
SPAWN.simon = (w, phase) => new Simon(w, phase);
