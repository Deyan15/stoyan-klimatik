// Обекти и противници. Всеки има update(world), draw(g, world) и правоъгълник x,y,w,h.
import { TILE, overlap, approach } from '../core/gfx.js';
import { drawText, textWidth } from '../core/font.js';
import { sfx } from '../core/audio.js';
import { input } from '../core/input.js';
import { PHYS } from './player.js';
import { moveX, moveY } from './physics.js';
import { ART, grannySprite, drawLaundry } from '../art/objects.js';
import { WATER } from './physics.js';

export class Thing {
  constructor(x, y, w, h) {
    Object.assign(this, { x, y, w, h, rx: 0, ry: 0, vx: 0, vy: 0, t: Math.abs(Math.floor(x * 7)) % 60 });
  }
  update() {
    this.t++;
  }
}

export class Pickup extends Thing {
  update(w) {
    this.t++;
    if (w.state === 'play' && overlap(this, w.player)) {
      this.gone = true;
      if (!this.again) w.run.taken.add(this.id);
      this.take(w);
    }
  }
}
export class Coin extends Pickup {
  constructor(x, y) {
    super(x + 3, y + 2, 10, 12);
  }
  take(w) {
    w.puff(this.x + 5, this.y + 6, 5, ['#ffe36b', '#fff'], { sp: 1, g: 0, life: 14 });
    w.addCoins(1, this.x + 5, this.y);
  }
  draw(g) {
    g.drawImage(ART.coin(Math.floor(this.t / 7) % 4), this.x - 1, this.y);
  }
}
class Ayran extends Pickup {
  constructor(x, y) {
    super(x + 2, y, 12, 16);
    this.again = true; // след загуба пак е на мястото си
  }
  take(w) {
    w.player.heat = Math.max(0, w.player.heat - 45);
    w.pop('АЙРАН! ААА...', this.x + 6, this.y - 6, '#bff1ff');
    w.puff(this.x + 6, this.y + 6, 14, ['#fff', '#bff1ff', '#7fd0f5'], { sp: 1.6, g: 0.02 });
    sfx('gulp');
  }
  draw(g) {
    g.drawImage(ART.ayran(), this.x - 1, this.y - 1 + Math.round(Math.sin(this.t * 0.08)));
  }
}
export const PART_NAMES = ['ПЕРКАТА', 'КОМПРЕСОРЪТ', 'МАРКУЧЪТ'];
class Part extends Pickup {
  constructor(x, y, n) {
    super(x, y, 16, 16);
    this.n = n;
  }
  take(w) {
    w.run.parts[this.n] = true;
    w.pop(PART_NAMES[this.n] + '!', this.x + 8, this.y - 10, '#8ff0ff');
    w.puff(this.x + 8, this.y + 8, 20, ['#fff', '#8ff0ff', '#ffe36b'], { sp: 2, g: 0, life: 34 });
    sfx('part');
  }
  draw(g) {
    const y = this.y + Math.round(Math.sin(this.t * 0.07) * 2);
    if (this.t % 50 < 12) g.drawImage(ART.spark(), this.x + ((this.t / 50) | 0) % 2 * 10, y - 2);
    g.drawImage(ART.part(this.n), this.x - 1, y - 1);
  }
}

class Checkpoint extends Thing {
  constructor(x, y) {
    super(x, y - 16, 16, 32);
    this.k = 0;
    this.layer = 0;
  }
  update(w) {
    this.t++;
    const c = w.run.check;
    this.on = !!c && c.id === this.id;
    if (!this.on && w.state === 'play' && overlap(this, w.player)) {
      w.run.check = { id: this.id, x: this.x + 2, y: this.y + 4 };
      w.pop('ПРОХЛАДА! ЗАПАЗЕНО', this.x + 8, this.y - 12, '#bff1ff');
      w.puff(this.x + 8, this.y, 16, ['#fff', '#8ff0ff'], { sp: 1.6, g: 0.02 });
      w.player.heat = Math.max(0, w.player.heat - 20);
      sfx('check');
    }
    this.k = approach(this.k, this.on ? 1 : 0, 0.05);
  }
  draw(g) {
    g.drawImage(ART.pole(), this.x, this.y - 8);
    g.drawImage(ART.flag(this.on, Math.floor(this.t / 9) % 3), this.x + 5, this.y - 6 + Math.round((1 - this.k) * 18));
  }
}

class Exit extends Thing {
  constructor(x, y) {
    super(x + 8, y - 24, 24, 40);
    this.layer = 0;
  }
  update(w) {
    if (w.state === 'play' && overlap(this, w.player) && w.player.ground) w.win();
  }
  draw(g) {
    g.drawImage(ART.busStop(), this.x - 26, this.y - 14);
  }
}

// Табелка с клавиши: [SPACE] е клавиш, {snow}/{fire} е икона
class Sign extends Thing {
  constructor(x, y, text) {
    super(x, y, 16, 16);
    this.text = text;
    this.k = 0;
    this.layer = 0;
  }
  update(w) {
    this.t++;
    this.k = approach(this.k, Math.abs(w.player.cx - this.x - 8) < 62 && Math.abs(w.player.y - this.y) < 80 ? 1 : 0, 0.12);
  }
  draw(g) {
    g.drawImage(ART.sign(), this.x, this.y);
  }
  drawTop(g) {
    if (this.k <= 0) return;
    const TOUCH = { SPACE: 'СКОК', L: 'ОГЪН', K: 'СТУД', J: 'УДАР' };
    const parts = this.text.match(/\[[^\]]+\]|\{[^}]+\}|[^[{]+/g).map((s) => {
      if (s[0] === '[') {
        const t = s.slice(1, -1), label = input.touch ? TOUCH[t] || t : t;
        return { key: label, w: textWidth(label) + 9 };
      }
      if (s[0] === '{') return { icon: s.slice(1, -1), w: 11 };
      return { txt: s, w: textWidth(s) + 1 };
    });
    const w = parts.reduce((a, b) => a + b.w + 2, 0) + 8, h = 21;
    const X = Math.round(this.x + 8 - w / 2), Y = Math.round(this.y - 34 - this.k * 6);
    g.globalAlpha = this.k;
    g.fillStyle = '#1a1020';
    g.fillRect(X - 1, Y - 1, w + 2, h + 2);
    g.fillStyle = '#fff6df';
    g.fillRect(X, Y, w, h);
    g.fillRect(this.x + 6, Y + h, 4, 3);
    let x = X + 5;
    const press = this.t % 50 < 12 ? 1 : 0;
    for (const q of parts) {
      if (q.key) {
        g.fillStyle = '#4a4358';
        g.fillRect(x, Y + 5, q.w, 13);
        g.fillStyle = '#ffffff';
        g.fillRect(x + 1, Y + 4 + press, q.w - 2, 11);
        drawText(g, q.key, x + 5, Y + 6 + press, { color: '#1a1020' });
      } else if (q.icon) g.drawImage(ART.modeIcon(q.icon === 'fire'), x, Y + 5);
      else drawText(g, q.txt, x + 1, Y + 7, { color: '#4a4358' });
      x += q.w + 2;
    }
    g.globalAlpha = 1;
  }
}

class Umbrella extends Thing {
  constructor(x, y) {
    super(x - 14, y - 32, 44, 48);
    this.layer = 0;
  }
  cools(p) {
    return overlap(this, p) && p.y > this.y + 4 ? 0.25 : 0;
  }
  draw(g) {
    g.fillStyle = '#1a102030';
    g.fillRect(this.x + 2, this.y + 45, this.w - 4, 3);
    g.drawImage(ART.umbrella(), this.x - 2, this.y - 2);
  }
}

class FloorFan extends Thing {
  constructor(x, y) {
    super(x, y - 12, 16, 28);
    this.layer = 0;
  }
  cools(p) {
    return p.x < this.x + 74 && p.x + p.w > this.x - 4 && p.y < this.y + 28 && p.y + p.h > this.y ? 0.5 : 0;
  }
  update(w) {
    this.t++;
    if (this.t % 5 === 0 && Math.abs(w.player.x - this.x) < 220) w.parts.push({ x: this.x + 14, y: this.y + 2 + Math.random() * 12, vx: 2 + Math.random(), vy: 0, g: 0, life: 26, size: 1, c: '#e8fbff' });
  }
  draw(g) {
    g.drawImage(ART.fan(Math.floor(this.t / 2) % 3), this.x - 1, this.y - 1);
  }
}

class Car extends Thing {
  constructor(x, y) {
    super(x + 14, y - 11, 34, 27);
    this.platform = true;
    this.layer = 0;
    this.px = x;
    this.py = y;
  }
  draw(g) {
    g.drawImage(ART.car(), this.px - 2, this.py - 13);
  }
}

class Trampoline extends Thing {
  constructor(x, y, n) {
    super(x, y, n * TILE, 6);
    this.sag = 0;
    this.sv = 0;
    this.hitX = this.w / 2;
    this.layer = 0;
  }
  update(w) {
    this.t++;
    const p = w.player;
    if (w.state !== 'lost' && p.vy >= 0 && p.prevB <= this.y + 1 && p.bottom >= this.y && p.x < this.x + this.w && p.x + p.w > this.x) {
      if (p.low) p.setLow(w, false);
      p.y = this.y - p.h;
      const high = w.held || p.buffer > 0;
      p.spring(high ? PHYS.bounceHigh : PHYS.bounce);
      this.sv = high ? 4 : 2.6;
      this.hitX = p.cx - this.x;
      w.puff(p.cx, this.y, 6, ['#fff', '#ffd23c', '#7fd0f5'], { sp: 1.6, up: 0.6 });
      sfx('boing');
    }
    this.sv += -this.sag * 0.22;
    this.sv *= 0.88;
    this.sag += this.sv;
  }
  draw(g, w) {
    let gy = this.y;
    while (gy < w.ph && !w.solidAt(this.x + 2, gy)) gy += TILE;
    drawLaundry(g, this, gy - (gy % TILE));
  }
}

// --- противници
export class Foe extends Thing {
  constructor(x, y, w, h) {
    super(x, y, w, h);
    this.foe = true;
    this.dir = -1;
    this.ice = 0;
    this.stun = 0;
  }
  // Замаян излиза смешно от екрана
  knock(w, dir) {
    if (this.out) return;
    this.out = true;
    this.platform = false;
    this.ice = 0;
    this.vx = dir * 1.7;
    this.vy = -4.4;
    this.t = 0;
    w.run.taken.add(this.id);
    w.addCoins(3, this.x + this.w / 2, this.y - 6);
    w.puff(this.x + this.w / 2, this.y + 8, 10, ['#fff', '#ffe36b'], { sp: 2, life: 20 });
  }
  shot(w, hot) {
    if (this.out) return;
    if (!hot) {
      this.ice = 330;
      this.stun = 0;
      this.platform = true;
      this.state = 'walk';
      w.puff(this.x + this.w / 2, this.y + 10, 14, ['#fff', '#c8f2ff'], { sp: 1.6, wide: 16 });
      sfx('freeze');
    } else if (this.ice) {
      this.thaw(w);
      sfx('melt');
    } else {
      this.stun = 110;
      this.state = 'walk';
      w.pop('УФ, ЖЕГА!', this.x + this.w / 2, this.y - 8, '#ffb35c');
    }
  }
  thaw(w) {
    this.ice = 0;
    this.platform = false;
    w.puff(this.x + this.w / 2, this.y + 10, 14, ['#fff', '#c8f2ff', '#7fd0f5'], { sp: 1.6, up: 0.6, g: 0.1, wide: 18 });
  }
  update(w) {
    this.t++;
    if (this.out) {
      this.vy += 0.17;
      this.x += this.vx;
      this.y += this.vy;
      if (this.y > w.ph + 60 || this.t > 240) this.gone = true;
      return;
    }
    if (!this.fly || (this.stun && !this.ice)) {
      this.vy = Math.min(this.vy + 0.3, 5);
      const v = this.vy;
      this.landed = moveY(w, this, this.vy) && v > 0;
      if (this.landed || (v < 0 && w.solidRect(this.x, this.y - 1, this.w, 1))) this.vy = 0;
    }
    if (this.y > w.ph + 40) this.gone = true;
    if (this.ice > 0) {
      if (--this.ice === 0) this.thaw(w);
      return;
    }
    if (!this.awake) {
      if (Math.abs(this.x - w.cam.x - 160) > 260) return;
      this.awake = true;
    }
    if (this.stun > 0) {
      this.stun--;
      if (this.t % 12 === 0) w.puff(this.x + this.w / 2, this.y, 1, ['#7fd0f5'], { sp: 0.8, up: 0.8 });
    } else this.think(w);
    const p = w.player;
    if (w.state !== 'play' || p.ride || this.gone || !overlap(this, p)) return;
    if (p.star > 0) {
      this.knock(w, p.dir);
      sfx('stomp');
    } else if (p.vy > 0 && p.prevB <= this.y + 9) {
      const top = this.y;
      this.stomped = true;
      this.knock(w, p.dir);
      this.stomped = false;
      p.y = top - p.h;
      p.spring((w.held ? 5.3 : 3.6) + (this.springy || 0));
      w.stop = 4;
      w.rumble(2);
      sfx('stomp');
    } else if (p.sliding) {
      this.knock(w, p.dir);
      w.stop = 3;
      sfx('stomp');
    } else if (!this.stun) this.touch(w);
  }
  touch(w) {
    w.hurtPlayer(this.x + this.w / 2);
  }
  canStep(w) {
    const fx = this.dir > 0 ? this.x + this.w + 1 : this.x - 2;
    const probe = { x: fx, y: this.y, w: 1, h: this.h };
    return !w.solidRect(fx, this.y, 1, this.h - 1) && w.floorUnder(probe);
  }
  drawIce(g) {
    if (!this.ice) return;
    const wob = this.ice < 90 && this.ice % 8 < 4 ? 1 : 0, x = this.x - 3 + wob, y = this.y - 1, w = this.w + 6, h = this.h + 1;
    g.fillStyle = '#8fdcff90';
    g.fillRect(x, y, w, h);
    g.fillStyle = '#eafcff';
    g.fillRect(x, y, w, 2);
    g.fillRect(x, y, 1, h);
    g.fillRect(x + 4, y + 5, 2, 7);
    g.fillRect(x + 7, y + 5, 1, 4);
    g.fillStyle = '#4aa4d8';
    g.fillRect(x + w - 1, y + 2, 1, h - 2);
    g.fillRect(x, y + h - 1, w, 1);
  }
  drawStars(g) {
    for (let i = 0; i < 3; i++) {
      const a = this.t * 0.22 + (i * Math.PI * 2) / 3;
      g.drawImage(ART.star(), Math.round(this.x + this.w / 2 + Math.cos(a) * 11 - 3), Math.round(this.y - 6 + Math.sin(a) * 3));
    }
  }
}

const GRANNY_SAYS = ['ОБЛЕЧИ СЕ, БЕ!', 'ЩЕ НАСТИНЕШ!', 'ТЕЧЕНИЕ СТАВА!', 'СРАМОТА!', 'ОБУЙ СЕ!'];
export class Granny extends Foe {
  constructor(x, y) {
    super(x, y - 10, 14, 26);
    this.state = 'walk';
    this.st = 0;
    this.say = GRANNY_SAYS[Math.floor(x / 16) % GRANNY_SAYS.length];
    this.sayT = 0;
  }
  think(w) {
    const p = w.player, dx = p.cx - (this.x + 7), near = Math.abs(p.bottom - (this.y + this.h)) < 26;
    this.st++;
    if (this.sayT > 0) this.sayT--;
    if (this.state === 'walk') {
      if (!this.said && near && Math.abs(dx) < 96) {
        this.said = true;
        this.sayT = 110;
        sfx('grumble');
      }
      if (near && Math.abs(dx) < 34 && Math.sign(dx) === this.dir && !p.inv && w.state === 'play') {
        this.state = 'aim';
        this.st = 0;
        sfx('warn');
        return;
      }
      if (!this.canStep(w)) this.dir *= -1;
      else moveX(w, this, this.dir * 0.45);
    } else if (this.state === 'aim') {
      if (this.st > 26) {
        this.state = 'swing';
        this.st = 0;
        sfx('whiff');
      }
    } else if (this.state === 'swing') {
      const box = { x: this.dir > 0 ? this.x + this.w : this.x - 20, y: this.y + 2, w: 20, h: this.h - 2 };
      if (this.st < 9 && overlap(box, p) && !p.sliding) w.hurtPlayer(this.x + 7);
      if (this.st > 44) {
        this.state = 'walk';
        this.st = 0;
      }
    }
  }
  draw(g) {
    let f = Math.floor(this.t / 9) % 2, dir = this.dir;
    if (this.ice) f = 0;
    else if (this.out) {
      f = 4;
      dir = Math.floor(this.t / 5) % 2 ? 1 : -1;
    } else if (this.stun) f = 4;
    else if (this.state === 'aim') f = 2;
    else if (this.state === 'swing') f = this.st < 26 ? 3 : 0;
    const s = grannySprite(f, dir), jit = this.state === 'aim' && !this.ice ? (this.t % 4 < 2 ? 1 : 0) : 0;
    g.drawImage(s, Math.round(this.x + 7 - s.width / 2 + jit), Math.round(this.y + this.h - s.height + 1));
    this.drawIce(g);
    if (this.out || this.stun) this.drawStars(g);
  }
  drawTop(g) {
    if (this.out || this.ice) return;
    if (this.state === 'aim') drawText(g, '!', this.x + 6, this.y - 14, { color: '#ff4a3c', outline: '#fff', scale: 1 });
    else if (this.sayT > 0) speech(g, this.say, this.x + 7, this.y - 8);
  }
}

export function speech(g, text, x, y) {
  const w = textWidth(text) + 8, X = Math.round(x - w / 2), Y = Math.round(y - 15);
  g.fillStyle = '#1a1020';
  g.fillRect(X - 1, Y, w + 2, 13);
  g.fillRect(X, Y - 1, w, 15);
  g.fillStyle = '#ffffff';
  g.fillRect(X, Y, w, 13);
  g.fillRect(Math.round(x) - 2, Y + 13, 4, 2);
  drawText(g, text, X + 4, Y + 3, { color: '#1a1020' });
}

// Лъч от дистанционното
export class Shot extends Thing {
  constructor(x, y, dir, hot) {
    super(x - 5, y - 4, 10, 8);
    this.vx = dir * 4.6;
    this.dir = dir;
    this.hot = hot;
    this.life = 30;
  }
  update(w) {
    this.t++;
    for (let k = 0; k < 2 && !this.gone; k++) {
      this.x += this.vx / 2;
      // Лъчът лети на височината на гърдите, затова хваща и ниските неща под себе си: балони, кранове, дребни врагове
      const low = { x: this.x, y: this.y, w: this.w, h: this.h + 13 };
      const foe = w.ents.find((e) => e.foe && !e.out && overlap(low, e)), other = w.ents.find((e) => e.onShot && overlap(e.kind ? this : low, e));
      if (other) {
        other.onShot(w, this.hot, this.dir);
        this.gone = true;
      } else if (w.boss && overlap(this, w.boss) && w.boss.hitBy(w, this.hot ? 'hot' : 'cold')) this.gone = true;
      else if (foe) {
        foe.shot(w, this.hot);
        this.gone = true;
      } else if (w.solidRect(Math.round(this.x), Math.round(this.y), this.w, this.h)) {
        if (this.hot)
          for (const x of [this.x, this.x + this.w])
            for (const y of [this.y, this.y + this.h]) {
              const tx = Math.floor(x / TILE), ty = Math.floor(y / TILE);
              if (w.tile(tx, ty) === 'I') {
                w.meltIce(tx, ty);
                sfx('melt');
              }
            }
        this.gone = true;
      }
    }
    // Студът пада надолу и заледява водата под лъча
    if (!this.hot) {
      const tx = Math.floor((this.x + 5) / TILE), ty0 = Math.floor(this.y / TILE);
      for (let ty = ty0; ty < ty0 + 6; ty++) {
        const ch = w.tile(tx, ty);
        if (WATER.has(ch) || ch === 'F') {
          w.freezeWater(tx, ty);
          break;
        }
        if (ch !== '.') break;
      }
      if (this.t % 2) w.puff(this.x + 5, this.y + 6, 1, ['#fff', '#c8f2ff'], { sp: 0.3, g: 0.08, life: 20 });
    } else if (this.t % 2) w.puff(this.x + 5, this.y + 4, 1, ['#ff9d3c', '#ffd23c'], { sp: 0.3, g: -0.04, life: 14 });
    if (--this.life <= 0) this.gone = true;
    if (this.gone) w.puff(this.x + 5, this.y + 4, 6, this.hot ? ['#ff9d3c', '#ffe36b'] : ['#fff', '#8ff0ff'], { sp: 1.2, g: 0, life: 14 });
  }
  draw(g) {
    g.drawImage(ART.shot(this.hot, Math.floor(this.t / 3) % 2, this.dir), Math.round(this.x), Math.round(this.y));
  }
}

// Чехълът на Стоян: отлита, удря и се връща в ръката
export class Boomerang extends Thing {
  constructor(p) {
    super(p.x + p.dir * 10, p.y + 6, 12, 10);
    this.dir = p.dir;
    this.v = 5;
  }
  update(w) {
    this.t++;
    const p = w.player;
    this.v -= 0.16;
    if (this.v > 0) this.x += this.dir * this.v;
    else {
      const dx = p.cx - this.x - 6, dy = p.y + 10 - this.y, d = Math.hypot(dx, dy) || 1, s = Math.min(6, -this.v + 1);
      this.x += (dx / d) * s;
      this.y += (dy / d) * s;
      if (d < 14) this.gone = true;
    }
    for (const e of w.ents) {
      if (e.foe && !e.out && overlap(this, e)) {
        e.knock(w, Math.sign(e.x - p.x) || 1);
        this.v = Math.min(this.v, 0);
        sfx('stomp');
      } else if (e instanceof Pickup && overlap(this, e)) {
        e.x = p.x;
        e.y = p.y;
      } else if (e.onShot && this.v > 0 && overlap(this, e)) {
        e.onShot(w, true, this.dir);
        this.v = 0;
      }
    }
    if (this.v > 0 && w.boss && overlap(this, w.boss) && w.boss.hitBy(w, 'punch')) this.v = 0;
    if (this.v > 0 && w.solidRect(Math.round(this.x), Math.round(this.y), this.w, this.h)) {
      this.v = 0;
      const ty = Math.floor((this.y + this.h / 2) / TILE);
      for (const x of [this.x, this.x + this.w]) if (w.tile(Math.floor(x / TILE), ty) === 'X') w.breakCrate(Math.floor(x / TILE), ty);
    }
    if (this.t > 200) this.gone = true;
  }
  draw(g) {
    g.drawImage(ART.slipper(Math.floor(this.t / 3) % 4), Math.round(this.x - 3), Math.round(this.y - 3));
  }
}

// Символи в картите на нивата
export const SPAWN = {
  o: (w, x, y) => new Coin(x, y),
  a: (w, x, y) => new Ayran(x, y),
  1: (w, x, y) => new Part(x, y, 0),
  2: (w, x, y) => new Part(x, y, 1),
  3: (w, x, y) => new Part(x, y, 2),
  C: (w, x, y) => new Checkpoint(x, y),
  E: (w, x, y) => new Exit(x, y),
  i: (w, x, y, text) => new Sign(x, y, text),
  u: (w, x, y) => new Umbrella(x, y),
  f: (w, x, y) => new FloorFan(x, y),
  v: (w, x, y) => new Car(x, y),
  T: (w, x, y, n) => new Trampoline(x, y, n),
  b: (w, x, y) => new Granny(x, y),
};
