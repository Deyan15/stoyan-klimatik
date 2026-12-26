// Противниците. Всеки има собствено поведение в think().
import { overlap, approach, clamp } from '../core/gfx.js';
import { sfx } from '../core/audio.js';
import { drawText } from '../core/font.js';
import { ART } from '../art/objects.js';
import { chickenSprite, bearSprite, pigeonSprite, jarSprite, vacuumSprite, managerSprite, mosquitoSprite, cartGrannySprite } from '../art/foes.js';
import { Foe, Thing, Coin, SPAWN, speech } from './entities.js';
import { moveX } from './physics.js';

export const midX = (e) => e.x + e.w / 2;
export const sameHeight = (e, p, tol = 26) => Math.abs(p.y + p.h - e.y - e.h) < tol;
export function blit(g, s, e, dy = 1) {
  g.drawImage(s, Math.round(midX(e) - s.width / 2), Math.round(e.y + e.h - s.height + dy));
}
export const outDir = (e) => (e.out || e.stun ? (Math.floor(e.t / 5) % 2 ? 1 : -1) : e.dir);

// Рисунки на снарядите от втория свят
export const PROJ_ART = {};
// Летящ снаряд: яйце, ледена топка
export class Proj extends Thing {
  constructor(x, y, vx, vy, kind, g = 0.12) {
    super(x - 4, y - 4, 8, 8);
    Object.assign(this, { vx, vy, kind, g, t: 0 });
  }
  update(w) {
    this.t++;
    this.vy += this.g;
    this.x += this.vx;
    this.y += this.vy;
    if (this.back) {
      const b = w.boss;
      if (b) {
        const tx = midX(b) - this.x - 4, ty = b.y + b.h / 2 - this.y - 4, d = Math.hypot(tx, ty) || 1;
        this.vx = (tx / d) * 4.4;
        this.vy = (ty / d) * 4.4;
      }
      if (w.boss && overlap(this, w.boss)) {
        w.boss.hitBy(w, 'back');
        this.gone = true;
      }
    } else if (overlap(this, w.player) && !w.player.star) {
      if (w.hurtPlayer(midX(this))) this.gone = true;
    }
    if (w.solidRect(Math.round(this.x) + 2, Math.round(this.y) + 2, 4, 4) || this.t > 400 || this.y > w.ph + 30) this.gone = true;
    if (this.gone) w.puff(midX(this), this.y + 4, 7, this.kind === 'egg' ? ['#fffdf0', '#ffc62e'] : ['#fff', '#8fdcff'], { sp: 1.4, g: 0.1, life: 18 });
  }
  // Дистанционното връща атаката на Фреон
  onShot(w, hot, dir) {
    if (['note', 'pastry', 'bill', 'box', 'weight', 'spit', 'mango'].includes(this.kind)) this.gone = true;
    if (this.back || (this.kind !== 'ice' && this.kind !== 'acbox' && this.kind !== 'goldBall')) return;
    this.back = true;
    this.g = 0;
    const b = w.boss, tx = b ? midX(b) - this.x : dir * 100, ty = b ? b.y + b.h / 2 - this.y : 0, d = Math.hypot(tx, ty) || 1;
    this.vx = (tx / d) * 4.4;
    this.vy = (ty / d) * 4.4;
    this.t = 0;
    w.pop('ВРЪЩАМ!', this.x, this.y - 8, '#ffe36b');
    sfx('boing');
  }
  draw(g) {
    if (PROJ_ART[this.kind]) {
      const s = PROJ_ART[this.kind](this.t);
      g.drawImage(s, Math.round(this.x + 4 - s.width / 2), Math.round(this.y + 4 - s.height / 2));
      return;
    }
    g.drawImage(this.kind === 'egg' ? ART.egg() : this.kind === 'note' ? ART.note() : this.kind === 'pastry' ? ART.banichka() : this.kind === 'wave' ? ART.shock((this.t >> 2) % 2) : this.back ? ART.fireBall() : ART.iceBall(), Math.round(this.x - 1), Math.round(this.y - 1));
  }
}

// Баба с количка: засилва се, щом види Стоян
class CartGranny extends Foe {
  constructor(x, y) {
    super(x - 4, y - 10, 24, 26);
    this.state = 'walk';
    this.st = 0;
    this.v = 0;
  }
  think(w) {
    const p = w.player, dx = p.cx - midX(this);
    this.st++;
    if (this.state === 'walk') {
      this.dir = Math.sign(dx) || 1;
      if (this.st > 20 && Math.abs(dx) < 130 && sameHeight(this, p) && w.state === 'play') {
        this.state = 'rev';
        this.st = 0;
        sfx('honk');
      }
    } else if (this.state === 'rev') {
      if (this.st % 5 === 0) w.fx('dust', midX(this) - this.dir * 12, this.y + this.h);
      if (this.st > 32) {
        this.state = 'go';
        this.st = 0;
      }
    } else {
      this.v = Math.min(2.5, this.v + 0.12);
      if (this.st % 4 === 0) w.fx('dust', midX(this) - this.dir * 12, this.y + this.h);
      if (!this.canStep(w) || this.st > 110) {
        if (this.st < 110) {
          this.stun = 70;
          w.rumble(2);
          sfx('land');
        }
        this.v = 0;
        this.st = 0;
        this.state = 'walk';
      } else moveX(w, this, this.dir * this.v);
    }
  }
  draw(g) {
    const moving = this.state !== 'walk';
    blit(g, cartGrannySprite(Math.floor(this.t / (moving ? 4 : 18)) % 2, outDir(this), this.state === 'go'), this);
    this.drawIce(g);
    if (this.out || this.stun) this.drawStars(g);
  }
  drawTop(g) {
    if (!this.out && !this.ice && this.state === 'rev') speech(g, 'ПАЗИ СЕЕЕ!', midX(this), this.y - 8);
  }
}

// Кокошка: пърха и хвърля яйца; обидиш ли една, другите побесняват
class Chicken extends Foe {
  constructor(x, y) {
    super(x + 1, y + 2, 14, 14);
    this.lay = 60 + (x % 50);
  }
  knock(w, dir) {
    if (!this.out && w.ents.some((e) => e instanceof Chicken && !e.out && e !== this && Math.abs(e.x - this.x) < 320)) {
      w.angry = 420;
      w.pop('КО-КО-КООО!!!', midX(this), this.y - 14, '#ff5a4a');
    }
    sfx('cluck');
    super.knock(w, dir);
  }
  think(w) {
    const p = w.player, dx = p.cx - midX(this), mad = w.angry > 0;
    if (mad) {
      this.dir = Math.sign(dx) || 1;
      if (this.canStep(w)) moveX(w, this, this.dir * 1.25);
      else if (this.landed) this.vy = -4;
      if (this.landed && this.t % 34 === 0) this.vy = -3.4;
      return;
    }
    if (this.landed && this.t % 90 === 0) {
      this.vy = -3.2;
      sfx('cluck');
    }
    if (this.vy > 0.8) this.vy = 0.8; // пърхане
    if (!this.canStep(w)) this.dir *= -1;
    else moveX(w, this, this.dir * 0.4);
    if (--this.lay <= 0 && Math.abs(dx) < 130 && w.state === 'play') {
      this.lay = 130;
      this.dir = Math.sign(dx) || 1;
      w.ents.push(new Proj(midX(this), this.y, clamp(dx / 45, -2, 2), -3, 'egg'));
      sfx('pop');
    }
  }
  draw(g, w) {
    blit(g, chickenSprite(this.vy && !this.ice ? 2 : Math.floor(this.t / 7) % 2, outDir(this), w.angry > 0 && !this.ice), this);
    this.drawIce(g);
    if (this.out || this.stun) this.drawStars(g);
  }
}

// Желирано мече: подскача, служи за трамплин и се дели на две
class Bear extends Foe {
  constructor(x, y, small = false, hue = Math.floor(x / 16) % 3) {
    super(x + (small ? 0 : 1), y + (small ? 6 : -1), small ? 9 : 14, small ? 10 : 17);
    this.small = small;
    this.hue = hue;
    this.springy = small ? 0.8 : 3;
    this.wait = 30 + (Math.floor(x) % 40);
    this.squash = 0;
  }
  knock(w, dir) {
    if (this.out) return;
    if (!this.small) {
      this.gone = true;
      w.run.taken.add(this.id);
      w.addCoins(2, midX(this), this.y);
      for (const s of [-1, 1]) {
        const b = new Bear(midX(this) - 4 + s * 7, this.y + 1, true, this.hue);
        b.dir = s;
        b.vy = -3;
        b.stun = 26;
        b.id = this.id + s;
        w.ents.push(b);
      }
      w.puff(midX(this), this.y + 8, 14, ['#ff6a78', '#78dc7c', '#ffc85a'], { sp: 2, up: 1, g: 0.1 });
      sfx('boing');
    } else super.knock(w, dir);
  }
  think(w) {
    if (this.landed) {
      this.squash = Math.max(0, this.squash - 1);
      if (--this.wait <= 0) {
        this.wait = this.small ? 18 : 44;
        this.vy = this.small ? -3.2 : -4.4;
        const dx = w.player.cx - midX(this);
        if (Math.abs(dx) < 120) this.dir = Math.sign(dx) || 1;
        this.landed = false;
        this.squash = 8;
      }
    } else if (this.vy !== 0 && !this.fell) {
      const v = this.dir * (this.small ? 1 : 0.8);
      if (moveX(w, this, v)) this.dir *= -1;
    }
  }
  draw(g) {
    const s = bearSprite(this.small, this.hue, outDir(this)), k = this.ice || this.out ? 0 : this.vy ? -2 : this.wait < 12 ? 3 : 0;
    g.drawImage(s, Math.round(midX(this) - (s.width + k) / 2), Math.round(this.y + this.h - s.height + 1 + k), s.width + k, s.height - k);
    this.drawIce(g);
    if (this.out || this.stun) this.drawStars(g);
  }
}

// Агресивен гълъб: кръжи и пикира отгоре
class Pigeon extends Foe {
  constructor(x, y) {
    super(x, y, 16, 12);
    this.fly = true;
    this.homeY = y;
    this.homeX = x;
    this.state = 'walk';
    this.st = 0;
  }
  think(w) {
    const p = w.player, dx = p.cx - midX(this);
    this.st++;
    if (this.state === 'walk') {
      this.x += this.dir * 0.8;
      if (Math.abs(this.x - this.homeX) > 56) this.dir = Math.sign(this.homeX - this.x);
      this.y = approach(this.y, this.homeY + Math.sin(this.t * 0.07) * 4, 1);
      if (this.st > 50 && Math.abs(dx) < 70 && p.y > this.y + 10 && p.y - this.y < 150 && w.state === 'play') {
        this.state = 'aim';
        this.st = 0;
        this.dir = Math.sign(dx) || 1;
        sfx('coo');
      }
    } else if (this.state === 'aim') {
      if (this.st > 26) {
        const dy = p.y + 8 - this.y, d = Math.hypot(dx, dy) || 1;
        this.vx = (dx / d) * 3;
        this.vyy = (dy / d) * 3;
        this.state = 'dive';
        this.st = 0;
        sfx('whiff');
      }
    } else if (this.state === 'dive') {
      this.x += this.vx;
      this.y += this.vyy;
      if (this.st > 60 || w.solidRect(Math.round(this.x), Math.round(this.y), this.w, this.h)) this.state = 'back';
    } else {
      this.y = approach(this.y, this.homeY, 1.1);
      this.x = approach(this.x, this.homeX, 0.8);
      if (Math.abs(this.y - this.homeY) < 2) {
        this.state = 'walk';
        this.st = 0;
      }
    }
    this.x = Math.round(this.x * 4) / 4;
    this.y = Math.round(this.y);
  }
  draw(g) {
    const f = this.ice ? 1 : this.state === 'dive' ? 0 : Math.floor(this.t / 6) % 2;
    blit(g, pigeonSprite(f, outDir(this)), this, 3);
    this.drawIce(g);
    if (this.out || this.stun) this.drawStars(g);
  }
  drawTop(g) {
    if (this.state === 'aim' && !this.ice && !this.out) drawText(g, '!', this.x + 7, this.y - 12, { color: '#ff4a3c', outline: '#fff' });
  }
}

// Буркан с лютеница: търкаля се и маже пода
class Jar extends Foe {
  constructor(x, y) {
    super(x + 1, y + 2, 14, 14);
    this.state = 'walk';
    this.roll = 0;
  }
  knock(w, dir) {
    if (this.out) return;
    this.splat(w, 44);
    super.knock(w, dir);
    sfx('crash');
  }
  splat(w, width) {
    w.slicks.push({ x: Math.round(midX(this) - width / 2), y: this.y + this.h, w: width, t: 420 });
    w.puff(midX(this), this.y + 10, 8, ['#d8321c', '#ff8a5a'], { sp: 1.4, up: 0.8, g: 0.12 });
  }
  think(w) {
    const dx = w.player.cx - midX(this);
    if (this.state === 'walk') {
      if (Math.abs(dx) < 140 && sameHeight(this, w.player, 60)) {
        this.state = 'roll';
        this.dir = Math.sign(dx) || 1;
        sfx('warn');
      }
      return;
    }
    if (moveX(w, this, this.dir * 1.5)) this.dir *= -1;
    this.roll += 0.12;
    if (this.t % 70 === 0 && this.landed) this.splat(w, 26);
  }
  draw(g) {
    const n = Math.floor(this.roll) % 4;
    blit(g, jarSprite(this.dir > 0 ? n : (4 - n) % 4), this);
    this.drawIce(g);
    if (this.out || this.stun) this.drawStars(g);
  }
}

// Летящ чехъл: невидима ръка го мята, а той се връща
class FlyingSlipper extends Foe {
  constructor(x, y) {
    super(x, y + 2, 14, 10);
    this.fly = true;
    this.hx = x;
    this.hy = y + 2;
    this.state = 'walk';
    this.st = 30;
  }
  think(w) {
    const p = w.player;
    this.st++;
    if (this.state === 'walk') {
      this.x = approach(this.x, this.hx, 2);
      this.y = approach(this.y, this.hy + Math.round(Math.sin(this.t * 0.1) * 2), 2);
      if (this.st > 70 && Math.abs(p.cx - this.x) < 150 && w.state === 'play') {
        this.state = 'go';
        this.st = 0;
        this.dir = Math.sign(p.cx - this.x) || 1;
        this.dy = clamp((p.y + 10 - this.y) / 46, -1.2, 1.2);
        sfx('whiff');
      }
    } else {
      const v = 3.4 - this.st * 0.075;
      this.x += this.dir * v;
      this.y += v > 0 ? this.dy : -this.dy;
      if (this.st % 8 === 0) sfx('whiff');
      if (v < 0 && (this.x - this.hx) * this.dir <= 2) {
        this.state = 'walk';
        this.st = 0;
        this.x = this.hx;
      }
    }
    this.y = Math.round(this.y);
  }
  draw(g) {
    const s = ART.foeSlipper(this.state === 'go' && !this.ice ? Math.floor(this.t / 3) % 4 : 0);
    g.drawImage(s, Math.round(midX(this) - s.width / 2), Math.round(this.y + this.h / 2 - s.height / 2));
    this.drawIce(g);
    if (this.out || this.stun) this.drawStars(g);
  }
}

// Побеснял робот прахосмукачка: засмуква Стоян и стотинките
class Vacuum extends Foe {
  constructor(x, y) {
    super(x - 2, y + 5, 20, 11);
    this.state = 'walk';
    this.st = 0;
    this.bag = 0;
  }
  knock(w, dir) {
    if (this.out) return;
    super.knock(w, dir);
    if (this.bag) w.addCoins(this.bag, midX(this), this.y - 20);
  }
  think(w) {
    const p = w.player, dx = p.cx - midX(this);
    this.st++;
    if (this.state === 'walk') {
      if (!this.canStep(w)) this.dir *= -1;
      else moveX(w, this, this.dir * 0.7);
      if (this.st > 70 && Math.abs(dx) < 100 && sameHeight(this, p, 34)) {
        this.state = 'suck';
        this.st = 0;
        this.dir = Math.sign(dx) || 1;
        sfx('suck');
      }
      return;
    }
    if (this.st % 24 === 0) sfx('suck');
    if (dx * this.dir > 0 && Math.abs(dx) < 110 && sameHeight(this, p, 40) && !p.ride) moveX(w, p, -this.dir * (p.ground ? 0.95 : 0.6));
    for (const e of w.ents)
      if (e instanceof Coin && Math.hypot(e.x - this.x, e.y - this.y) < 90) {
        e.x = approach(e.x, midX(this), 1.6);
        e.y = approach(e.y, this.y, 1.6);
        if (overlap(e, this)) {
          e.gone = true;
          this.bag++;
        }
      }
    if (this.t % 3 === 0) w.parts.push({ x: midX(this) + this.dir * (40 + Math.random() * 50), y: this.y - 8 + Math.random() * 18, vx: -this.dir * 2.6, vy: 0, g: 0, life: 18, size: 1, c: '#fff' });
    if (this.st > 90) {
      this.state = 'walk';
      this.st = 0;
    }
  }
  draw(g) {
    const s = vacuumSprite(outDir(this)), j = this.state === 'suck' && !this.ice ? (this.t % 4 < 2 ? 1 : 0) : 0;
    g.drawImage(s, Math.round(midX(this) - s.width / 2 + j), Math.round(this.y + this.h - s.height + 1));
    this.drawIce(g);
    if (this.out || this.stun) this.drawStars(g);
  }
}

// Домоуправител: вика подкрепление, докато не го спреш (два удара)
const CALLS = ['ВХОДНА ТАКСА!', 'КАСОВА БЕЛЕЖКА!', 'ОБЩО СЪБРАНИЕ!', 'ЧИЙ Е ТОЗИ КЛИМАТИК?!'];
class Manager extends Foe {
  constructor(x, y) {
    super(x, y - 11, 15, 27);
    this.state = 'walk';
    this.st = 60;
    this.hp = 2;
    this.kids = [];
    this.n = Math.floor(x / 16);
  }
  knock(w, dir) {
    if (this.out) return;
    if (--this.hp > 0) {
      this.stun = 70;
      this.ice = 0;
      this.platform = false;
      w.pop('ЩЕ ПИША ЖАЛБА!', midX(this), this.y - 10, '#ffb35c');
      sfx('stomp');
    } else super.knock(w, dir);
  }
  think(w) {
    const p = w.player, dx = p.cx - midX(this);
    this.st++;
    this.kids = this.kids.filter((k) => !k.out && !k.gone);
    if (this.state === 'walk') {
      this.dir = Math.sign(dx) || 1;
      if (this.st > 130 && Math.abs(dx) < 170 && Math.abs(p.y - this.y) < 90 && this.kids.length < 2 && w.state === 'play') {
        this.state = 'call';
        this.st = 0;
        this.n++;
        sfx('warn');
      }
    } else if (this.st > 54) {
      const kind = 'kjr'[this.n % 3], kid = SPAWN[kind](w, Math.round(this.x + this.dir * 4), Math.round(this.y - 4));
      kid.id = `${this.id}-${this.n}`;
      kid.dir = this.dir;
      kid.vy = -4;
      this.kids.push(kid);
      w.ents.push(kid);
      w.puff(midX(kid), kid.y + 6, 12, ['#fff', '#c4ccda'], { sp: 1.6 });
      sfx('pop');
      this.state = 'walk';
      this.st = 0;
    }
  }
  draw(g) {
    blit(g, managerSprite(this.state === 'call' && !this.ice ? 2 : Math.floor(this.t / 20) % 2, outDir(this)), this);
    this.drawIce(g);
    if (this.out || this.stun) this.drawStars(g);
  }
  drawTop(g) {
    if (this.state === 'call' && !this.out && !this.ice) speech(g, CALLS[this.n % CALLS.length], midX(this), this.y - 12);
  }
}

// Кабел змия: излиза от контакт и пуска ток по метала наоколо
class Snake extends Foe {
  constructor(x, y) {
    super(x + 3, y + 12, 10, 4);
    this.base = y + 16;
    this.fly = true;
    this.state = 'walk';
    this.st = x % 60;
    this.up = 0;
  }
  think(w) {
    this.st++;
    const near = Math.abs(w.player.cx - midX(this)) < 200;
    if (this.state === 'walk') {
      this.up = approach(this.up, 0, 2);
      if (this.st > 85) {
        this.state = 'warn';
        this.st = 0;
        if (near) sfx('warn');
      }
    } else if (this.state === 'warn') {
      this.up = 7 + (this.st % 6 < 3 ? 1 : 0);
      if (this.st > 38) {
        this.state = 'out';
        this.st = 0;
        if (near) sfx('zap');
      }
    } else {
      this.up = approach(this.up, 28, 3);
      this.charge(w);
      if (this.st > 85) {
        this.state = 'walk';
        this.st = 0;
      }
    }
    this.h = Math.max(4, Math.round(this.up));
    this.y = this.base - this.h;
    this.harmless = this.state !== 'out';
  }
  charge(w) {
    const ty = this.base / 16, tx = Math.floor(midX(this) / 16);
    for (const s of [-1, 1]) for (let x = tx; Math.abs(x - tx) < 8 && w.tile(x, ty) === 'm'; x += s) w.live.add(ty * w.tw + x);
  }
  touch(w) {
    if (this.harmless) return;
    if (w.hurtPlayer(midX(this))) sfx('zap');
  }
  draw(g) {
    const x = Math.round(midX(this)), b = Math.round(this.out ? this.y + 24 : this.base), h = this.out ? 24 : Math.round(this.up);
    if (!this.out) {
      g.fillStyle = '#1a1020';
      g.fillRect(x - 7, b - 4, 14, 4);
      g.fillStyle = '#e8edf4';
      g.fillRect(x - 6, b - 3, 12, 3);
    }
    if (h > 4) {
      for (let i = 0; i < h - 6; i++) {
        const sx = x + Math.round(Math.sin(i * 0.35 + this.t * 0.15) * (this.ice ? 1 : 2.4));
        g.fillStyle = '#1a1020';
        g.fillRect(sx - 3, b - 2 - i, 6, 1);
        g.fillStyle = i % 6 < 2 ? '#ffd23c' : '#4a4358';
        g.fillRect(sx - 2, b - 2 - i, 4, 1);
      }
      const hx = x + Math.round(Math.sin((h - 6) * 0.35 + this.t * 0.15) * 2.4), hy = b - h;
      g.fillStyle = '#1a1020';
      g.fillRect(hx - 6, hy - 1, 12, 9);
      g.fillStyle = '#5a5468';
      g.fillRect(hx - 5, hy, 10, 7);
      g.fillStyle = '#ff4a3c';
      g.fillRect(hx - 3, hy + 2, 2, 2);
      g.fillRect(hx + 1, hy + 2, 2, 2);
      g.fillStyle = '#d6dbe6';
      g.fillRect(hx - 3, hy - 4, 2, 4);
      g.fillRect(hx + 1, hy - 4, 2, 4);
      if (this.state === 'out' && !this.ice && this.t % 6 < 3) {
        g.fillStyle = '#8ff0ff';
        g.fillRect(hx - 1, hy - 6, 2, 2);
        g.fillRect(hx - 7 + (this.t % 5) * 3, hy - 3, 1, 3);
      }
    }
    if (h > 4) this.drawIce(g);
    if (this.out || this.stun) this.drawStars(g);
  }
}

// Комар колкото куче: ухапването му вдига жегата
class Mosquito extends Foe {
  constructor(x, y) {
    super(x, y, 18, 12);
    this.fly = true;
    this.rest = 0;
  }
  think(w) {
    const p = w.player, dx = p.cx - midX(this), dy = p.y + 8 - this.y - 6, d = Math.hypot(dx, dy) || 1;
    if (this.rest > 0) this.rest--;
    if (d > 190) return;
    if (this.t % 26 === 0) sfx('buzz');
    const s = this.rest ? -0.7 : 0.95;
    if (Math.abs((this.fy ?? this.y) - this.y) > 1) this.fy = this.y; // паднал е замаян: излита оттам
    this.dir = Math.sign(dx) || 1;
    this.fx = (this.fx ?? this.x) + (dx / d) * s;
    this.fy = (this.fy ?? this.y) + (dy / d) * s * (this.rest && dy > 0 ? 1.4 : 0.8) + Math.sin(this.t * 0.16) * 0.8;
    this.x = Math.round(this.fx);
    this.y = Math.round(this.fy);
  }
  touch(w) {
    const p = w.player;
    if (this.rest || p.inv || w.god) return;
    p.heat = Math.min(100, p.heat + 22);
    this.rest = 100;
    w.pop('УХАПА МЕ! +ЖЕГА', p.cx, p.y - 10, '#ff7a4a');
    w.puff(p.cx, p.y + 8, 8, ['#ff7a4a', '#ffe36b'], { sp: 1.4 });
    sfx('hurt');
  }
  draw(g) {
    blit(g, mosquitoSprite(this.ice ? 1 : this.t % 4 < 2 ? 0 : 1, outDir(this)), this, 3);
    this.drawIce(g);
    if (this.out || this.stun) this.drawStars(g);
  }
}

Object.assign(SPAWN, {
  c: (w, x, y) => new CartGranny(x, y),
  k: (w, x, y) => new Chicken(x, y),
  j: (w, x, y) => new Bear(x, y),
  g: (w, x, y) => new Pigeon(x, y),
  r: (w, x, y) => new Jar(x, y),
  s: (w, x, y) => new FlyingSlipper(x, y),
  y: (w, x, y) => new Vacuum(x, y),
  d: (w, x, y) => new Manager(x, y),
  e: (w, x, y) => new Snake(x, y),
  z: (w, x, y) => new Mosquito(x, y),
});
