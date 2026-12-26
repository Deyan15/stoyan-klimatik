// Противниците от втория свят.
import { TILE, overlap, approach, clamp } from '../core/gfx.js';
import { sfx } from '../core/audio.js';
import { drawText } from '../core/font.js';
import { ART } from '../art/objects.js';
import { guardSprite, droneSprite, gullSprite, dogSprite, scooterSprite, mimicSprite } from '../art/foes2.js';
import { Foe, Thing, SPAWN, speech } from './entities.js';
import { Proj, PROJ_ART, midX, sameHeight, blit, outDir } from './foes.js';
import { moveX } from './physics.js';

Object.assign(PROJ_ART, {
  box: () => ART.dropBox(),
  acbox: (t) => ART.smallAc(t % 8 < 4 ? false : true),
  unit: () => ART.smallAc(false),
  bill: (t) => ART.bill((t >> 3) % 2),
  weight: (t) => ART.weight((t >> 3) % 2),
  ring: (t) => ART.ring((t >> 3) % 2),
});

// Охранител: напряга се и се засилва; иска два удара
const NO_WAY = ['НЯМА ВЛИЗАНЕ!', 'С ДЖАПАНКИ НЕ МОЖЕ!', 'ИМАШ ЛИ ПОКАНА?', 'ШЕФЪТ КАЗА НЕ!'];
export class Guard extends Foe {
  constructor(x, y) {
    super(x - 2, y - 14, 20, 30);
    Object.assign(this, { state: 'walk', st: 0, hp: 2, v: 0, say: NO_WAY[Math.floor(x / 16) % NO_WAY.length] });
  }
  knock(w, dir) {
    if (this.out) return;
    if (--this.hp > 0 && !w.player.star) {
      this.stun = 55;
      this.ice = 0;
      this.platform = false;
      this.state = 'walk';
      this.st = -20;
      w.pop('ТОВА ЛИ Е?', midX(this), this.y - 8, '#ffb35c');
      sfx('stomp');
    } else super.knock(w, dir);
  }
  think(w) {
    const p = w.player, dx = p.cx - midX(this);
    this.st++;
    if (this.state === 'walk') {
      if (!this.canStep(w)) this.dir *= -1;
      else moveX(w, this, this.dir * 0.5);
      if (this.st > 30 && Math.abs(dx) < 105 && sameHeight(this, p) && w.state === 'play') {
        this.state = 'rev';
        this.st = 0;
        this.dir = Math.sign(dx) || 1;
        sfx('warn');
      }
    } else if (this.state === 'rev') {
      if (this.st > 44) { this.state = 'go'; this.st = 0; }
    } else {
      this.v = Math.min(2.7, this.v + 0.2);
      if (this.st % 5 === 0) w.fx('dust', midX(this), this.y + this.h);
      if (!this.canStep(w) || this.st > 56) {
        if (this.st <= 56) { this.stun = 60; w.rumble(2); sfx('land'); }
        this.v = 0;
        this.st = -30;
        this.state = 'walk';
      } else moveX(w, this, this.dir * this.v);
    }
  }
  draw(g) {
    const f = this.out || this.stun ? 3 : this.state === 'rev' ? 2 : Math.floor(this.t / (this.state === 'go' ? 4 : 12)) % 2, s = guardSprite(this.ice ? 0 : f, outDir(this));
    g.drawImage(s, Math.round(midX(this) - s.width / 2 + (this.state === 'rev' && this.t % 4 < 2 ? 1 : 0)), Math.round(this.y + this.h - s.height + 2));
    this.drawIce(g);
    if (this.out || this.stun) this.drawStars(g);
  }
  drawTop(g) {
    if (this.state === 'rev' && !this.out && !this.ice && !this.stun) speech(g, this.say, midX(this), this.y - 8);
  }
}

// Дрон за доставки: увисва отгоре и пуска кашон
class Drone extends Foe {
  constructor(x, y) {
    super(x - 4, y, 24, 12);
    Object.assign(this, { fly: true, hx: x - 4, hy: y, state: 'walk', st: x % 50 });
  }
  think(w) {
    const p = w.player, dx = p.cx - midX(this);
    this.st++;
    this.y = approach(this.y, Math.round(this.hy + Math.sin(this.t * 0.06) * 4), 2);
    if (this.state === 'walk') {
      const to = Math.abs(p.cx - this.hx) < 120 ? clamp(p.cx - 12, this.hx - 84, this.hx + 84) : this.hx + Math.sin(this.t * 0.02) * 40;
      this.x = approach(this.x, to, 1.1);
      if (this.st > 80 && Math.abs(dx) < 26 && p.y > this.y && w.state === 'play') { this.state = 'aim'; this.st = 0; sfx('warn'); }
    } else if (this.st > 34) {
      w.ents.push(new Proj(midX(this), this.y + 16, 0, 0.5, 'box', 0.13));
      sfx('pop');
      this.state = 'walk';
      this.st = 0;
    }
  }
  draw(g) {
    blit(g, droneSprite(this.ice ? 1 : (this.t >> 1) % 2), this, 3);
    if (this.state === 'aim' && !this.ice && !this.out && this.t % 8 < 5) for (let i = 0; i < 5; i++) { g.fillStyle = '#ff4a5c'; g.fillRect(Math.round(midX(this)) - 1, Math.round(this.y) + 18 + i * 9, 2, 4); }
    else if (!this.out && this.st > 30) g.drawImage(ART.dropBox(), Math.round(midX(this) - 8), Math.round(this.y + 10));
    this.drawIce(g);
    if (this.out || this.stun) this.drawStars(g);
  }
}

// Гларус: краде стотинки и бяга с тях
class Gull extends Foe {
  constructor(x, y) {
    super(x, y, 16, 11);
    Object.assign(this, { fly: true, hx: x, hy: y, state: 'walk', st: x % 40, bag: 0 });
  }
  knock(w, dir) {
    if (this.out) return;
    super.knock(w, dir);
    if (this.bag) w.addCoins(this.bag, midX(this), this.y - 18);
  }
  touch(w) {
    const p = w.player;
    if (this.bag || this.state === 'up' || p.inv) return;
    this.state = 'up';
    this.st = 0;
    const n = Math.min(5, w.run.coins);
    if (!n) { w.hurtPlayer(midX(this)); return; }
    w.run.coins -= n;
    this.bag = n;
    w.pop(`ОТКРАДНА ${n} СТ.!`, p.cx, p.y - 10, '#ff7a4a');
    sfx('coo');
  }
  think(w) {
    const p = w.player, dx = p.cx - midX(this);
    this.st++;
    if (this.state === 'walk') {
      this.x += this.dir * 1.1;
      if (Math.abs(this.x - this.hx) > 64) this.dir = Math.sign(this.hx - this.x);
      this.y = approach(this.y, this.hy + Math.sin(this.t * 0.06) * 7, 1.4);
      if (this.st > 60 && Math.abs(dx) < 96 && p.y > this.y && p.y - this.y < 150 && !this.bag && w.state === 'play') { this.state = 'aim'; this.st = 0; this.dir = Math.sign(dx) || 1; sfx('coo'); }
    } else if (this.state === 'aim') {
      if (this.st > 28) { const dy = p.y + 8 - this.y, d = Math.hypot(dx, dy) || 1; this.vx = (dx / d) * 2.8; this.vyy = (dy / d) * 2.8; this.state = 'dive'; this.st = 0; }
    } else if (this.state === 'dive') {
      this.x += this.vx;
      this.y += this.vyy;
      if (this.st > 56 || w.solidRect(Math.round(this.x), Math.round(this.y), this.w, this.h)) { this.state = 'up'; this.st = 0; }
    } else {
      this.x = approach(this.x, this.hx, 1);
      this.y = approach(this.y, this.hy - (this.bag ? 14 : 0), 1.2);
      if (this.st > 110) { this.state = 'walk'; this.st = 0; }
    }
    this.x = Math.round(this.x * 4) / 4;
    this.y = Math.round(this.y);
  }
  draw(g) {
    blit(g, gullSprite(this.ice ? 1 : this.state === 'dive' ? 0 : (this.t >> 3) % 2, outDir(this)), this, 3);
    if (this.bag) g.drawImage(ART.coin(0), Math.round(midX(this) + this.dir * 7 - 5), Math.round(this.y + 6));
    this.drawIce(g);
    if (this.out || this.stun) this.drawStars(g);
  }
  drawTop(g) {
    if (this.state === 'aim' && !this.ice && !this.out) drawText(g, '!', midX(this), this.y - 12, { color: '#ff4a3c', outline: '#fff' });
  }
}

// Чихуахуа: малко, бързо и много ядосано
class TinyDog extends Foe {
  constructor(x, y) {
    super(x, y + 4, 14, 12);
    this.state = 'walk';
    this.st = 0;
  }
  think(w) {
    const p = w.player, dx = p.cx - midX(this);
    this.st++;
    if (this.state === 'walk') {
      if (!this.canStep(w)) this.dir *= -1;
      else moveX(w, this, this.dir * 0.6);
      if (this.st > 40 && Math.abs(dx) < 110 && sameHeight(this, p, 40) && w.state === 'play') { this.state = 'bark'; this.st = 0; this.dir = Math.sign(dx) || 1; sfx('yap'); }
    } else if (this.state === 'bark') {
      if (this.landed && this.st % 10 === 0) this.vy = -1.4;
      if (this.st > 32) { this.state = 'run'; this.st = 0; this.dir = Math.sign(dx) || 1; }
    } else {
      if (this.landed && this.st % 40 === 26 && Math.abs(dx) < 60) { this.vy = -4; sfx('yap'); }
      if (!this.canStep(w) && this.landed) { this.dir *= -1; this.st += 30; }
      else moveX(w, this, this.dir * 2.1);
      if (this.st > 100) { this.state = 'walk'; this.st = 0; }
    }
  }
  draw(g) {
    blit(g, dogSprite(this.ice ? 0 : Math.floor(this.t / (this.state === 'run' ? 3 : 8)) % 2, outDir(this)), this);
    this.drawIce(g);
    if (this.out || this.stun) this.drawStars(g);
  }
  drawTop(g) {
    if (this.state === 'bark' && !this.ice && !this.out) speech(g, 'ДЖАФ!', midX(this), this.y - 6);
  }
}

// Доставчик с тротинетка: не спира за никого
class Scooter extends Foe {
  constructor(x, y) {
    super(x - 3, y - 12, 22, 28);
    this.v = 0;
    this.sayT = 90;
  }
  think(w) {
    if (this.sayT > 0) this.sayT--;
    if (this.t % 90 === 0) sfx('bell');
    this.v = Math.min(1.75, this.v + 0.05);
    if (!this.canStep(w)) { this.dir *= -1; this.v = 0.3; w.fx('dust', midX(this), this.y + this.h); }
    else moveX(w, this, this.dir * this.v);
  }
  draw(g) {
    blit(g, scooterSprite(this.ice ? 0 : (this.t >> 2) % 2, outDir(this)), this);
    this.drawIce(g);
    if (this.out || this.stun) this.drawStars(g);
  }
  drawTop(g) {
    if (this.sayT > 0 && this.sayT < 88 && !this.out && !this.ice) speech(g, 'ДОСТАВКА! ДРЪПНИ СЕ!', midX(this), this.y - 8);
  }
}

// Кашон от климатик, който чака да го доближиш
class Mimic extends Foe {
  constructor(x, y) {
    super(x - 1, y, 18, 16);
    this.state = 'walk';
    this.st = 0;
  }
  think(w) {
    const p = w.player, dx = p.cx - midX(this);
    this.st++;
    if (this.state === 'walk') {
      if (Math.abs(dx) < 50 && Math.abs(p.y - this.y) < 50) { this.state = 'pop'; this.st = 0; this.vy = -3.2; sfx('pop'); w.pop('ИЗНЕНАДА!', midX(this), this.y - 8, '#ffb35c'); }
    } else if (this.state === 'pop') {
      if (this.st > 26) this.state = 'run';
    } else {
      if (this.landed && this.st % 46 === 0) this.vy = -3.6;
      this.dir = this.st % 30 === 0 ? Math.sign(dx) || 1 : this.dir;
      if (this.canStep(w) || !this.landed) moveX(w, this, this.dir * 1.25);
      if (Math.abs(dx) > 150) { this.state = 'walk'; this.st = 0; }
    }
  }
  touch(w) {
    if (this.state !== 'walk') w.hurtPlayer(midX(this));
  }
  draw(g) {
    blit(g, mimicSprite(this.state === 'walk' && !this.out ? 0 : 1 + ((this.t >> 2) % 2), outDir(this)), this);
    this.drawIce(g);
    if (this.out || this.stun) this.drawStars(g);
  }
}

// Строителна топка на верига: extras.Z = {len, amp, sp, ph}
class WreckBall extends Thing {
  constructor(x, y, o) {
    super(x - 4, y, 24, 24);
    Object.assign(this, { ax: x + 8, ay: y + 4, len: (o.len || 6) * TILE, amp: o.amp || 0.8, sp: o.sp || 0.026, ph: o.ph || 0, t: 0 });
  }
  update(w) {
    this.t++;
    const a = Math.sin(this.t * this.sp + this.ph) * this.amp;
    this.x = Math.round(this.ax + Math.sin(a) * this.len) - 11;
    this.y = Math.round(this.ay + Math.cos(a) * this.len) - 11;
    this.w = this.h = 22;
    if (overlap({ x: this.x + 3, y: this.y + 3, w: 16, h: 16 }, w.player)) w.hurtPlayer(midX(this));
  }
  draw(g) {
    const n = Math.floor(this.len / 7), bx = this.x + 11, by = this.y + 11;
    for (let i = 0; i < n; i++) { g.fillStyle = i % 2 ? '#5a6278' : '#a0a8bc'; g.fillRect(Math.round(this.ax + ((bx - this.ax) * i) / n) - 1, Math.round(this.ay + ((by - this.ay) * i) / n) - 1, 3, 5); }
    g.fillStyle = '#e0a030';
    g.fillRect(this.ax - 8, this.ay - 6, 16, 6);
    g.drawImage(ART.wreck(), bx - 14, by - 14);
  }
}

Object.assign(SPAWN, {
  H: (w, x, y) => new Guard(x, y),
  D: (w, x, y) => new Drone(x, y),
  G: (w, x, y) => new Gull(x, y),
  K: (w, x, y) => new TinyDog(x, y),
  U: (w, x, y) => new Scooter(x, y),
  x: (w, x, y) => new Mimic(x, y),
  Z: (w, x, y, o) => new WreckBall(x, y, o || {}),
});
