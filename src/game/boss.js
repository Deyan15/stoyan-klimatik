// Финалният бой с Фреон: три фази, всяка атака има предупреждение.
import { TILE, VW, VH, overlap, clamp, approach } from '../core/gfx.js';
import { sfx } from '../core/audio.js';
import { drawText } from '../core/font.js';
import { ART, acSprite } from '../art/objects.js';
import { freonSprite, drawScarf } from '../art/foes.js';
import { SPAWN, speech } from './entities.js';
import { Proj } from './foes.js';

const FLOOR = 13 * TILE;
const PHASE_HP = [3, 5, 4];
// Колони, които пропадат в третата фаза
const HOLES = [4, 5, 9, 10, 14, 15];

class Freon {
  constructor(w, phase) {
    this.phase = phase;
    this.t = 0;
    this.dir = -1;
    this.flash = 0;
    this.spikes = [];
    this.n = 0;
    this.begin(w, phase, true);
  }
  get title() { return `ФРЕОН ${this.phase + 1}/3`; }
  get hud() { return this.state !== 'end'; }
  get maxHp() { return PHASE_HP[this.phase]; }

  begin(w, phase, fresh) {
    this.phase = phase;
    this.hp = PHASE_HP[phase];
    this.set('intro');
    w.gust = 0;
    if (phase === 0) Object.assign(this, { w: 20, h: 30, x: w.pw - 90, y: FLOOR - 30 });
    if (phase === 1) Object.assign(this, { w: 58, h: 64, x: w.pw - 76, y: FLOOR - 64 });
    if (phase === 2) {
      Object.assign(this, { w: 40, h: 34, x: w.pw - 120, y: 116 });
      if (fresh) for (const c of HOLES) for (let r = 13; r < w.th; r++) w.setTile(c, r, '.');
      else this.crumble = 0;
    }
    // Ледени шипове отляво, докато роботът духа
    for (const c of [0, 1]) w.setTile(c, 12, phase === 1 ? '*' : '.');
    if (phase === 1 && w.player && w.player.x < 40) w.player.x = 44;
    const SAY = ['МОЙ Е! ТОПЛИ МЕ!', 'РОБОТ „КЛИМАТРОН“, ДУХАЙ!', 'СТИГА! ГАСЯ ЛАМПИТЕ!'];
    this.say = SAY[phase];
  }
  set(s) {
    this.state = s;
    this.st = 0;
  }
  get open() {
    return this.phase === 0 ? this.state === 'stuck' : this.phase === 1 ? this.state === 'open' : true;
  }

  // Връща true, ако ударът е погълнат от боса
  hitBy(w, how) {
    if (this.state === 'intro' || this.state === 'end' || this.state === 'trans' || this.flash > 0) return how !== 'cold';
    const ok = this.phase === 0 ? this.open && how !== 'cold' && how !== 'hot' : this.phase === 1 ? this.open && how === 'hot' : how === 'back';
    if (!ok) {
      if (this.t - (this.lastTip || -99) > 70) {
        this.lastTip = this.t;
        w.pop(['ПЪРВО ДА СЕ ЗАКЛЕЩИ!', this.open ? 'ЯДРОТО ИСКА ТОПЛО!' : 'ЯДРОТО Е ЗАТВОРЕНО!', 'ВЪРНИ МУ ТОПКИТЕ!'][this.phase], this.x + this.w / 2, this.y - 14, '#bff1ff');
      }
      return this.phase !== 2;
    }
    this.hp--;
    this.flash = this.phase === 1 ? 22 : 40;
    w.stop = 6;
    w.rumble(5);
    sfx('meow');
    w.puff(this.x + this.w / 2, this.y + this.h / 2, 22, ['#fff', '#ffe36b', '#ff8a5a'], { sp: 3, life: 30 });
    if (this.hp <= 0) {
      this.set('trans');
      w.gust = 0;
      this.spikes = [];
      for (const e of w.ents) if (e instanceof Proj) e.gone = true;
      sfx('roar');
    } else if (this.phase === 0) this.hop(w);
    return true;
  }
  hop(w) {
    this.set('hop');
    this.from = this.x;
    this.to = this.x + this.w / 2 > w.pw / 2 ? 40 + Math.random() * 40 : w.pw - 90 + Math.random() * 30;
  }

  update(w) {
    this.t++;
    this.st++;
    if (this.flash > 0) this.flash--;
    const p = w.player, dx = p.cx - this.x - this.w / 2;
    if (w.state !== 'play') {
      w.gust = 0;
      if (this.state === 'end') this.fall();
      return;
    }
    if (this.crumble !== undefined && this.crumble < HOLES.length * 14) this.collapse(w);
    if (this.state === 'intro') {
      if (this.st > 100) this.set('idle');
      return;
    }
    if (this.state === 'trans') {
      if (this.st % 9 === 0) w.puff(this.x + Math.random() * this.w, this.y + Math.random() * this.h, 9, ['#fff', '#ffd23c', '#8fdcff'], { sp: 2 }), sfx('crate');
      if (this.st > 110) {
        if (this.phase < 2) {
          w.run.phase = this.phase + 1;
          w.run.check = { id: 'boss', x: 40, y: FLOOR - 28 };
          p.hp = Math.max(3, p.hp);
          w.pop('КОНТРОЛНА ТОЧКА', p.cx, p.y - 14, '#bff1ff');
          sfx('check');
          this.begin(w, this.phase + 1, false);
        } else {
          this.set('end');
          this.vy = -3;
          w.ents.forEach((e) => { if (e.foe && !e.out) e.knock(w, 1); });
          w.win();
        }
      }
      return;
    }
    [this.phase1, this.phase2, this.phase3][this.phase].call(this, w, p, dx);

    // Допир
    if (this.phase < 2 && overlap(this, p) && !this.flash) {
      if (this.phase === 0 && p.vy > 0 && p.prevB <= this.y + 12) {
        const hit = this.open;
        this.hitBy(w, 'stomp');
        p.y = this.y - p.h;
        p.spring(hit ? 5.4 : 4.2);
      } else if (!(this.phase === 0 && (this.open || this.state === 'hop'))) w.hurtPlayer(this.x + this.w / 2);
    }
  }
  fall() {
    this.vy += 0.12;
    this.y = Math.min(FLOOR - 30, this.y + this.vy);
  }

  // --- Фаза 1: топки и шал
  phase1(w, p, dx) {
    const quick = (3 - this.hp) * 8;
    if (this.state === 'idle') {
      this.dir = Math.sign(dx) || 1;
      if (this.st > 60 - quick) {
        this.n++;
        this.set(this.n % 2 ? 'aimBall' : 'aimWhip');
        sfx('warn');
      }
    } else if (this.state === 'aimBall') {
      this.dir = Math.sign(dx) || 1;
      if (this.st > 44) this.set('balls');
    } else if (this.state === 'balls') {
      if (this.st % 20 === 1 && this.st < 50 + quick) {
        const T = 48;
        w.ents.push(new Proj(this.x + 10, this.y + 4, clamp((p.cx - this.x - 10) / T, -3.4, 3.4), -2.9, 'ice', 0.12));
        sfx('cold');
      }
      if (this.st > 84) {
        if (Math.abs(dx) > 150) this.hop(w);
        else this.set('idle');
      }
    } else if (this.state === 'aimWhip') {
      if (this.st < 20) this.dir = Math.sign(dx) || 1;
      if (this.st > 52) {
        this.set('whip');
        sfx('whiff');
      }
    } else if (this.state === 'whip') {
      this.reach = Math.min(160, this.st * 15);
      const box = { x: this.dir > 0 ? this.x + 14 : this.x + 6 - this.reach, y: FLOOR - 17, w: this.reach, h: 13 };
      if (overlap(box, p)) w.hurtPlayer(this.x + 10);
      if (this.st > 15) {
        this.set('stuck');
        w.pop('ЗАКЛЕЩИ СЕ!', this.x + 10, this.y - 12, '#ffe36b');
        sfx('land');
        w.rumble(2);
      }
    } else if (this.state === 'stuck') {
      if (this.st > 150 - quick) this.set('idle');
    } else if (this.state === 'hop') {
      const k = this.st / 44;
      this.x = this.from + (this.to - this.from) * k;
      this.y = FLOOR - 30 - Math.sin(k * Math.PI) * 70;
      if (k >= 1) {
        this.y = FLOOR - 30;
        this.set('idle');
        w.fx('land', this.x + 10, FLOOR);
      }
    }
  }

  // --- Фаза 2: робот от климатици
  phase2(w, p) {
    this.dir = -1;
    w.gust = 0;
    if (this.state === 'idle') {
      if (this.st > 36) {
        this.n++;
        this.set(this.n % 2 ? 'aimBlow' : 'aimSpikes');
        sfx('warn');
        if (this.state === 'aimSpikes') {
          this.spikes = [p.cx, p.cx - 62, p.cx + 62, 60 + Math.random() * 180].map((x) => clamp(x - 8, 36, w.pw - 96));
        }
      }
    } else if (this.state === 'aimBlow') {
      if (this.st > 56) this.set('blow');
    } else if (this.state === 'blow') {
      w.gust = -1.15;
      if (this.st % 40 === 10) sfx('suck');
      if (this.t % 2) w.parts.push({ x: this.x + Math.random() * 10, y: this.y + 10 + Math.random() * 50, vx: -4 - Math.random() * 2, vy: 0, g: 0, life: 60, size: 2, c: '#eafcff' });
      if (this.st % 48 === 20) w.ents.push(new Proj(this.x - 4, FLOOR - ((this.st / 48) | 0) % 2 * 30 - 12, -2.4, 0, 'ice', 0));
      if (this.st > 150) this.set('open');
    } else if (this.state === 'aimSpikes') {
      if (this.st > 58) {
        this.set('spikes');
        w.rumble(3);
        sfx('freeze');
      }
    } else if (this.state === 'spikes') {
      if (this.st < 46) for (const x of this.spikes) if (overlap({ x: x + 2, y: FLOOR - 14, w: 12, h: 14 }, p)) w.hurtPlayer(x + 8);
      if (this.st > 56) {
        this.spikes = [];
        this.set('open');
      }
    } else if (this.state === 'open') {
      if (this.st === 1) w.pop('ЯДРОТО! ТОПЛО!', this.x + 20, this.y - 10, '#ffb35c');
      if (this.st > 170) this.set('idle');
    }
  }

  // --- Фаза 3: рухнал под, тъмнина и подкрепления
  phase3(w, p, dx) {
    this.x = clamp(w.pw / 2 - 20 + Math.sin(this.t * 0.012) * 120, 8, w.pw - 48);
    this.y = 116 + Math.sin(this.t * 0.04) * 10;
    this.dir = Math.sign(dx) || 1;
    if (this.state === 'idle' && this.st > 78) {
      this.n++;
      const alive = w.ents.filter((e) => e.foe && !e.out).length;
      this.set(this.n % 3 === 0 && alive < 2 ? 'call' : 'aimBall');
      sfx('warn');
    } else if (this.state === 'aimBall' && this.st > 46) {
      const sx = this.x + 20, sy = this.y + 26, tx = p.cx - sx, ty = p.y + 14 - sy, d = Math.hypot(tx, ty) || 1;
      w.ents.push(new Proj(sx, sy, (tx / d) * 1.9, (ty / d) * 1.9, 'ice', 0));
      sfx('cold');
      this.set('idle');
    } else if (this.state === 'call' && this.st > 50) {
      const e = SPAWN['kj'[(this.n / 3) % 2 | 0]](w, Math.round(this.x + 8), Math.round(this.y + 30));
      e.id = 'boss' + this.n;
      e.awake = true;
      w.ents.push(e);
      sfx('pop');
      this.set('idle');
    }
  }
  collapse(w) {
    if (this.crumble % 14 === 0) {
      const c = HOLES[this.crumble / 14];
      for (let r = 13; r < w.th; r++) w.setTile(c, r, '.');
      w.puff(c * TILE + 8, FLOOR + 4, 14, ['#d0f0ff', '#8fdcff', '#5a88b8'], { sp: 2, up: 1.5, g: 0.18, wide: 16, life: 40 });
      w.rumble(4);
      sfx('crash');
    }
    this.crumble++;
  }
  // 0 = светло, 1 = тъмно; преди мрака лампата примигва
  darkness() {
    if (this.phase !== 2 || this.state === 'intro' || this.state === 'end' || this.state === 'trans') return 0;
    const c = this.t % 720;
    if (c > 330 && c <= 390) return c % 12 < 5 ? 1 : 0;
    return c > 390 && c < 640 ? 1 : 0;
  }

  draw(g, w) {
    const x = Math.round(this.x), y = Math.round(this.y), blink = this.flash % 6 > 2, mid = x + this.w / 2;
    for (const sx of this.spikes) {
      if (this.state === 'aimSpikes') {
        if (this.st % 10 < 6) {
          g.fillStyle = '#ff4a5c';
          g.fillRect(sx, FLOOR - 3, 16, 3);
          drawText(g, '!', sx + 7, FLOOR - 16, { color: '#ff4a3c', outline: '#fff' });
        }
      } else {
        const h = Math.min(16, this.st * 3, Math.max(0, (56 - this.st) * 2));
        if (h > 0) g.drawImage(ART.spike(), 0, 0, 16, h, sx, FLOOR - h, 16, h);
      }
    }
    if (this.phase === 1 && this.state !== 'end') this.drawRobot(g, x, y, blink);
    else if (!blink) {
      const st = this.state, over = st === 'end' || (this.phase === 2 && st === 'trans');
      if (this.phase === 2 && !over) {
        // Летящият климатик на Фреон
        g.drawImage(acSprite(), mid - 32, y + 22);
        for (let i = 0; i < 4; i++) {
          g.fillStyle = '#c8f2ff';
          g.fillRect(mid - 24 + i * 14, y + 50 + ((this.t * 2 + i * 7) % 16), 2, 4);
        }
        g.drawImage(freonSprite(st === 'aimBall' || st === 'call' ? 2 : 0, this.dir), mid - 22, y - 16);
        drawScarf(g, mid - this.dir * 4, y + 6, mid - this.dir * 44, y + 2, this.t);
      } else {
        const aim = st === 'aimBall' || st === 'balls' || st === 'aimWhip', f = st === 'stuck' || st === 'end' ? 3 : aim ? 2 : st === 'hop' ? 1 : 0;
        const nx = mid + this.dir * 2, ny = y + 20;
        if (st === 'whip' || st === 'stuck') drawScarf(g, nx, ny, mid + this.dir * (st === 'whip' ? this.reach : 160), FLOOR - 6, this.t, st === 'stuck' ? 1 : 3);
        else if (st === 'aimWhip') drawScarf(g, nx, ny, mid - this.dir * 46, y - 12, this.t * 3);
        else drawScarf(g, nx, ny, mid - this.dir * 26, y + 26, this.t);
        g.drawImage(freonSprite(f, this.dir), mid - 22, y + this.h - 39 + (st === 'aimWhip' && this.st % 4 < 2 ? 1 : 0));
        if (st === 'aimWhip' && this.st > 18 && this.st % 8 < 5) {
          g.fillStyle = '#ff4a5c';
          g.fillRect(this.dir > 0 ? mid : mid - 160, FLOOR - 2, 160, 2);
        }
        if (st === 'stuck' || st === 'end')
          for (let i = 0; i < 3; i++) g.drawImage(ART.star(), Math.round(mid - 4 + Math.cos(this.t * 0.2 + i * 2.1) * 14), Math.round(y - 8 + Math.sin(this.t * 0.2 + i * 2.1) * 3));
      }
    }
    if (this.state.startsWith('aim') || this.state === 'call') drawText(g, '!', mid - 2, y - 24, { color: '#ff4a3c', outline: '#fff', scale: 2 });
    if (this.state === 'intro') speech(g, this.say, clamp(mid, 90, w.pw - 90), Math.max(24, y - 14));
  }
  drawRobot(g, x, y, blink) {
    const px = (a, b, c, d, col) => { g.fillStyle = col; g.fillRect(x + a, y + b, c, d); };
    const j = this.state === 'blow' || this.state === 'aimBlow' ? this.t % 4 < 2 ? 1 : 0 : 0;
    // Крака, тяло от климатици, ръце
    for (const a of [8, 38]) { px(a - 1, 48, 14, 16, '#1a1020'); px(a, 48, 12, 15, '#6c7488'); px(a, 58, 12, 5, '#4a5264'); }
    for (const [a, b] of [[-3, 30], [-3, 12]]) g.drawImage(acSprite(), x + a + j, y + b);
    px(17, 15, 24, 30, '#1a1020');
    px(18, 16, 22, 28, blink ? '#ffffff' : '#4a5264');
    if (this.open) {
      const c = this.t % 10 < 5 ? '#ffe36b' : '#ff9d3c';
      px(21, 20, 16, 20, '#8f2c1c');
      px(23, 22, 12, 16, '#e8432f');
      px(25, 25, 8, 10, c);
      px(27, 28, 4, 4, '#ffffff');
    } else for (let i = 0; i < 5; i++) px(20, 19 + i * 5, 18, 3, '#8a93a8');
    px(-14 + j, 22, 14, 14, '#1a1020');
    px(-13 + j, 23, 12, 12, '#8a93a8');
    for (let i = 0; i < 3; i++) px(-12 + j, 25 + i * 3, 9, 1, this.state === 'aimBlow' || this.state === 'blow' ? '#8ff0ff' : '#4a5264');
    g.drawImage(freonSprite(this.state === 'aimBlow' || this.state === 'aimSpikes' ? 2 : this.open ? 3 : 0, -1), x + 7, y - 24);
    drawScarf(g, x + 32, y - 5, x + 64, y - 14, this.t);
  }
  drawOver(g, w, cx, cy) {
    if (!this.darkness()) return;
    const p = w.player, lights = [[p.cx - cx, p.y + 14 - cy, 40]];
    for (const e of w.ents) if (e instanceof Proj) lights.push([e.x + 4 - cx, e.y + 4 - cy, 16]);
    // Мракът се рисува на редове с изрязани кръгове светлина
    for (let y = 0; y < VH; y += 3) {
      const spans = lights.map(([lx, ly, r]) => { const h = r * r - (y - ly) ** 2; return h > 0 ? [lx - Math.sqrt(h), lx + Math.sqrt(h)] : null; }).filter(Boolean).sort((a, b) => a[0] - b[0]);
      let x = 0;
      g.fillStyle = '#05050ef0';
      for (const [a, b] of spans) {
        if (a > x) g.fillRect(Math.round(x), y, Math.round(a) - Math.round(x), 3);
        x = Math.max(x, b);
      }
      if (x < VW) g.fillRect(Math.round(x), y, VW - Math.round(x), 3);
    }
    // Очилата на Фреон светят
    const ex = Math.round(this.x + 20 - cx), ey = Math.round(this.y - cy);
    g.fillStyle = '#6cc4ff';
    g.fillRect(ex - 7, ey - 3, 5, 3);
    g.fillRect(ex + 2, ey - 3, 5, 3);
  }
}

SPAWN.boss = (w, phase) => new Freon(w, phase);
