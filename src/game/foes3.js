// Хората и животните от третия свят: бандити с шапки, лами, папагали, футболисти, жабки, каймани и бъчви.
import { TILE, VW, overlap, approach, clamp } from '../core/gfx.js';
import { sfx, playMusic } from '../core/audio.js';
import { drawText, textWidth } from '../core/font.js';
import { ART } from '../art/objects.js';
import { banditSprite, hatSprite, llamaSprite, parrotSprite, kickerSprite, frogSprite, caimanSprite } from '../art/cast3.js';
import { Foe, Thing, SPAWN, speech } from './entities.js';
import { Proj, PROJ_ART, midX, sameHeight, blit, outDir } from './foes.js';
import { moveX, moveY } from './physics.js';

Object.assign(PROJ_ART, { spit: () => ART.spit(), mango: () => ART.mango(), goldUnit: () => ART.goldAc(false), goldBall: (t) => ART.goldBall((t >> 3) % 2) });
const bang = (e, g, y = e.y - 14) => drawText(g, '!', midX(e), y, { color: '#ff4a3c', outline: '#fff' });

// Шапка бумеранг: отива, обръща се и се връща при собственика си
export class Hat extends Thing {
  constructor(owner, x, y, dir, reach, v = 2.5) {
    super(x - 8, y - 3, 16, 7);
    Object.assign(this, { owner, kind: 'hat', dir, v: dir * v, top: v, reach, x0: x, t: 0 });
  }
  onShot(w) {
    if (this.back || this.hit) return;
    if (this.owner.catchBack) { this.back = true; w.pop('ДРЪЖ СИ ШАПКАТА!', this.x + 8, this.y - 10, '#ffe36b'); sfx('boing'); return; }
    this.hit = true;
    this.vy = -2.5;
    if (!this.owner.out) { this.owner.stun = 120; w.pop('ШАПКАТА МИ!', midX(this.owner), this.owner.y - 10, '#ffb35c'); }
    sfx('stomp');
  }
  update(w) {
    this.t++;
    const o = this.owner;
    if (this.hit) {
      this.vy += 0.2;
      this.y += this.vy;
      if (this.y > w.ph) this.gone = true;
      return;
    }
    if (o.gone || o.out || this.t > 420) { this.hit = true; this.vy = -1; return; }
    if (this.back) {
      const tx = o.x + o.w / 2 - this.x - 8, ty = o.y + 12 - this.y, d = Math.hypot(tx, ty) || 1;
      this.x += (tx / d) * 5;
      this.y += (ty / d) * 5;
      if (overlap(this, o)) { this.gone = true; o.catchBack(w); }
      return;
    }
    if (!this.home && (Math.abs(this.x + 8 - this.x0) > this.reach || w.solidRect(Math.round(this.x), Math.round(this.y), this.w, this.h))) this.home = true;
    this.v = approach(this.v, this.home ? Math.sign(o.x + o.w / 2 - this.x - 8) * this.top : this.v, 0.14);
    this.x += this.v;
    if (this.home) this.y = approach(this.y, this.t > 200 ? o.y + 6 : this.y, 1);
    if (this.t % 12 === 0 && Math.abs(this.x - w.player.x) < 150) sfx('whiff');
    if (this.home && overlap(this, { x: o.x - 4, y: o.y - 8, w: o.w + 8, h: o.h + 8 })) { this.gone = true; if (o.caught) o.caught(w); return; }
    if (overlap(this, w.player) && !w.player.star) w.hurtPlayer(this.x + 8);
  }
  draw(g) {
    const s = hatSprite((this.t >> 2) % 2);
    g.drawImage(s, Math.round(this.x + 8 - s.width / 2), Math.round(this.y + 3 - s.height / 2));
  }
}

const GRINGO = ['ЕЙ, ГРИНГО!', 'ПОРТФЕЙЛА!', 'ДОНЪТ ТЕ ТЪРСИ!', 'ТАЗИ УЛИЦА Е НАША!', 'КЪДЕ ТИ Е РИЗАТА?'];
let banditN = 0;
export class Bandit extends Foe {
  constructor(x, y) {
    super(x, y - 12, 14, 28);
    Object.assign(this, { state: 'walk', st: 0, look: banditN++ % 3, say: GRINGO[Math.floor(x / 16) % GRINGO.length], alarm: 0 });
  }
  caught() { if (this.state === 'wait') this.set('walk'); }
  set(s) { this.state = s; this.st = 0; }
  think(w) {
    const p = w.player, dx = p.cx - midX(this);
    this.st++;
    if (this.alarm > 0) this.alarm--;
    if (this.state === 'walk') {
      if (!this.canStep(w)) this.dir *= -1;
      else moveX(w, this, this.dir * (this.alarm ? 1 : 0.55));
      if (this.st > (this.alarm ? 20 : 70) && Math.abs(dx) < (this.alarm ? 170 : 118) && sameHeight(this, p, 44) && w.state === 'play') { this.dir = Math.sign(dx) || 1; this.set('aim'); sfx('warn'); }
    } else if (this.state === 'aim') {
      if (this.st > 40) {
        this.hat = new Hat(this, midX(this) + this.dir * 10, this.y + 16, this.dir, 104, 2.2);
        w.ents.push(this.hat);
        this.set('wait');
        sfx('whiff');
      }
    } else if (this.hat && (this.hat.gone || this.hat.hit) || this.st > 260) this.set('walk');
  }
  draw(g) {
    const f = this.out || this.stun ? 3 : this.ice ? 0 : this.state === 'aim' ? 2 : this.state === 'wait' ? 3 : Math.floor(this.t / 10) % 2;
    const s = banditSprite(f, outDir(this), this.look);
    g.drawImage(s, Math.round(midX(this) - s.width / 2 + (this.state === 'aim' && this.t % 4 < 2 ? 1 : 0)), Math.round(this.y + this.h - s.height + 2));
    this.drawIce(g);
    if (this.out || this.stun) this.drawStars(g);
  }
  drawTop(g) {
    if (this.state === 'aim' && !this.out && !this.ice && !this.stun) speech(g, this.say, midX(this), this.y - 10);
  }
}

class Llama extends Foe {
  constructor(x, y) {
    super(x - 4, y - 8, 24, 24);
    Object.assign(this, { state: 'walk', st: x % 60, springy: 1.2 });
  }
  think(w) {
    const p = w.player, dx = p.cx - midX(this);
    this.st++;
    if (this.state === 'walk') {
      if (!this.canStep(w)) this.dir *= -1;
      else if (this.t % 200 < 140) moveX(w, this, this.dir * 0.4);
      if (this.st > 80 && Math.abs(dx) < 140 && Math.abs(p.y - this.y) < 70 && w.state === 'play') { this.state = 'aim'; this.st = 0; this.dir = Math.sign(dx) || 1; sfx('grumble'); }
    } else {
      if (this.st === 38 || this.st === 54) { w.ents.push(new Proj(midX(this) + this.dir * 14, this.y + 2, this.dir * clamp(Math.abs(dx) / 42, 1.2, 2.8), -2.2, 'spit', 0.1)); sfx('pop'); }
      if (this.st > 74) { this.state = 'walk'; this.st = 0; }
    }
  }
  draw(g) {
    blit(g, llamaSprite(this.state === 'aim' && !this.ice ? 2 : this.t % 200 < 140 && !this.ice ? (this.t >> 3) % 2 : 0, outDir(this)), this, 2);
    this.drawIce(g);
    if (this.out || this.stun) this.drawStars(g);
  }
  drawTop(g) {
    if (this.state === 'aim' && !this.out && !this.ice && !this.stun) speech(g, this.st < 38 ? 'ХРРР...' : 'ПФУ!', midX(this) + this.dir * 8, this.y - 8);
  }
}

// Папагал доносник: вика бандитите наоколо и се спуска в дъга
const SQUAWK = ['ТУК Е! ТУК Е!', 'ГОЛ! ГОЛ!', 'АЙРЯН! АЙРЯН!'];
class Parrot extends Foe {
  constructor(x, y) {
    super(x, y, 16, 12);
    Object.assign(this, { fly: true, hx: x, hy: y, state: 'walk', st: x % 50, say: SQUAWK[Math.floor(x / 16) % 3] });
  }
  think(w) {
    const p = w.player, dx = p.cx - midX(this);
    this.st++;
    // В битка кръжи около Стоян и не напуска екрана
    if (this.crew) this.hx += clamp(clamp(p.cx, w.cam.x + 64, w.cam.x + VW - 80) - this.hx, -1, 1);
    if (this.state === 'walk') {
      this.x += this.dir * 0.9;
      if (Math.abs(this.x - this.hx) > 48) this.dir = Math.sign(this.hx - this.x);
      this.y = approach(this.y, this.hy + Math.sin(this.t * 0.08) * 5, 1.6);
      if (this.st > 70 && Math.abs(dx) < 100 && p.y > this.y - 10 && p.y - this.y < 130 && w.state === 'play') {
        this.state = 'cry'; this.st = 0; this.dir = Math.sign(dx) || 1; sfx('yap');
        for (const e of w.ents) if (e instanceof Bandit && Math.abs(e.x - this.x) < 240) e.alarm = 260;
      }
    } else if (this.state === 'cry') {
      if (this.st > 44) { this.state = 'swoop'; this.st = 0; this.sx = this.x; this.sy = this.y; this.tx = clamp(dx * 2, -170, 170);
        if (this.crew) this.tx = clamp(this.x + this.tx, w.cam.x + 18, w.cam.x + VW - 34) - this.x;
        this.deep = clamp(p.y + 6 - this.y, 10, 130); sfx('coo'); }
    } else if (this.state === 'swoop') {
      const k = this.st / 78;
      this.x = this.sx + this.tx * k;
      this.y = this.sy + Math.sin(k * Math.PI) * this.deep;
      if (k >= 1 || w.solidRect(Math.round(this.x), Math.round(this.y), this.w, this.h)) { this.state = 'home'; this.st = 0; }
    } else {
      this.x = approach(this.x, this.hx, 1.2);
      this.y = approach(this.y, this.hy, 1.2);
      if (this.st > 90) { this.state = 'walk'; this.st = 0; }
    }
    this.x = Math.round(this.x * 4) / 4;
    this.y = Math.round(this.y);
  }
  draw(g) {
    blit(g, parrotSprite(this.ice ? 1 : this.state === 'swoop' ? 0 : (this.t >> 2) % 2, outDir(this)), this, 3);
    this.drawIce(g);
    if (this.out || this.stun) this.drawStars(g);
  }
  drawTop(g) {
    if (this.state === 'cry' && !this.ice && !this.out) speech(g, this.say, midX(this), this.y - 6);
  }
}

// Топката отскача по земята; ударена от Стоян, събаря враговете
class Ball extends Thing {
  constructor(x, y, vx) {
    super(x - 5, y - 5, 10, 10);
    Object.assign(this, { vx, vy: -2.6, kind: 'ball', t: 0 });
  }
  onShot(w, hot, dir) {
    if (this.back) return;
    this.back = true;
    this.vx = (dir || w.player.dir) * 4;
    this.vy = -1.6;
    this.t = 100;
    w.pop('ГОООЛ!', this.x + 5, this.y - 8, '#ffe36b');
    sfx('boing');
  }
  update(w) {
    this.t++;
    this.vy = Math.min(5, this.vy + 0.17);
    if (moveX(w, this, this.vx)) { this.vx *= -1; this.n = (this.n || 0) + 1; }
    if (moveY(w, this, this.vy)) this.vy = this.vy > 0 ? -Math.max(2.6, this.vy * 0.82) : 0.5;
    if (this.t > 280 || this.n > 2 || this.y > w.ph + 20) { this.gone = true; w.puff(this.x + 5, this.y + 5, 6, ['#fff', '#1a1020'], { sp: 1.2 }); return; }
    if (this.back) { const e = w.ents.find((q) => q.foe && !q.out && overlap(this, q)); if (e) { e.knock(w, Math.sign(this.vx)); this.gone = true; sfx('stomp'); } }
    else if (overlap(this, w.player) && !w.player.star && w.hurtPlayer(this.x + 5)) this.vx *= -1;
  }
  draw(g) {
    g.drawImage(ART.football((this.t >> 2) % 6), Math.round(this.x) - 1, Math.round(this.y) - 1);
  }
}
class Kicker extends Foe {
  constructor(x, y) {
    super(x + 1, y - 10, 14, 26);
    Object.assign(this, { state: 'walk', st: x % 60 });
  }
  think(w) {
    const p = w.player, dx = p.cx - midX(this);
    this.st++;
    if (this.state === 'walk') {
      if (!this.canStep(w)) this.dir *= -1;
      else moveX(w, this, this.dir * 0.8);
      if (this.st > 110 && Math.abs(dx) < 150 && sameHeight(this, p, 50) && w.state === 'play') { this.state = 'aim'; this.st = 0; this.dir = Math.sign(dx) || 1; sfx('bell'); }
    } else {
      if (this.st === 34) { w.ents.push(new Ball(midX(this) + this.dir * 14, this.y + 18, this.dir * 1.9)); sfx('punch'); }
      if (this.st > 56) { this.state = 'walk'; this.st = 0; }
    }
  }
  draw(g) {
    blit(g, kickerSprite(this.ice ? 0 : this.state === 'aim' ? (this.st > 30 ? 2 : 0) : (this.t >> 3) % 2, outDir(this)), this, 2);
    if (this.state === 'aim' && this.st < 34 && !this.ice && !this.out) g.drawImage(ART.football(0), Math.round(midX(this) + this.dir * 12 - 6), Math.round(this.y + 15));
    this.drawIce(g);
    if (this.out || this.stun) this.drawStars(g);
  }
  drawTop(g) {
    if (this.state === 'aim' && !this.ice && !this.out && !this.stun) speech(g, 'ГОЛ?', midX(this), this.y - 6);
  }
}

class Frog extends Foe {
  constructor(x, y) {
    super(x, y + 6, 14, 10);
    Object.assign(this, { state: 'walk', st: x % 50, springy: 2.2 });
  }
  think(w) {
    const p = w.player, dx = p.cx - midX(this);
    this.st++;
    if (this.landed && this.st > 62) {
      if (Math.abs(dx) < 130) this.dir = Math.sign(dx) || 1;
      const edge = { x: this.x + this.dir * 34, y: this.y, w: this.w, h: this.h };
      this.go = w.floorUnder(edge) && !w.solidRect(edge.x, edge.y, edge.w, edge.h) ? 1.15 : 0;
      this.vy = -4.4;
      this.st = 0;
      this.landed = false;
      if (Math.abs(dx) < 180) sfx('pop');
    } else if (!this.landed && this.go) moveX(w, this, this.dir * this.go);
  }
  draw(g) {
    blit(g, frogSprite(this.landed || this.ice ? 0 : 1, outDir(this)), this, 2);
    this.drawIce(g);
    if (this.out || this.stun) this.drawStars(g);
  }
}

// Кайман: гърбът му е мост, но не обича да чака
class Caiman extends Thing {
  constructor(x, y) {
    super(x - 14, y + 10, 44, 10);
    Object.assign(this, { platform: true, load: 0, down: 0, oy: y + 10, layer: 0 });
  }
  update(w) {
    this.t++;
    const p = w.player;
    if (this.down) {
      this.down++;
      this.y = this.oy + Math.round(Math.min(30, this.down) * 0.9);
      if (this.down > 150 && !overlap({ x: this.x, y: this.oy - 6, w: this.w, h: 26 }, p)) { this.down = this.load = 0; this.y = this.oy; this.platform = true; w.fx('splash', midX(this), this.y); }
      return;
    }
    const on = p.ground && p.bottom === this.y && p.x < this.x + this.w && p.x + p.w > this.x;
    if (on || this.load) this.load++;
    if (this.load === 30) sfx('warn');
    if (this.load > 84) {
      this.down = 1;
      this.platform = false;
      sfx('crash');
      if (on) w.hurtPlayer(midX(this));
      w.fx('splash', midX(this), this.y);
    }
  }
  draw(g) {
    if (this.down > 34 && this.down < 130) return;
    const s = caimanSprite(this.load > 30 && this.t % 16 < 11 ? 1 : 0, 1);
    g.drawImage(s, Math.round(this.x - 6 + (this.load > 30 && this.t % 4 < 2 ? 1 : 0)), Math.round(this.y - 8));
  }
  drawTop(g) {
    if (this.load > 30 && !this.down) bang(this, g, this.y - 24);
  }
}

// Търкаляща се бъчва. Ударена, се чупи, а при Дона се връща горе при него
export class Barrel extends Thing {
  constructor(x, y, v, steel = false) {
    super(x - 8, y - 16, 16, 16);
    Object.assign(this, { v, steel, kind: 'barrel', t: 0 });
  }
  crack(w) {
    this.gone = true;
    w.puff(this.x + 8, this.y + 8, 14, ['#c98f4e', '#7a4c26', '#ffd23c'], { sp: 2, up: 1, g: 0.16, life: 30 });
    if (Math.abs(this.x - w.player.x) < 190) sfx('crate');
  }
  onShot(w) {
    if (this.back) return;
    if (this.steel) { w.pop('ЖЕЛЯЗНА Е! ПРЕСКОЧИ Я!', this.x + 8, this.y - 10, '#bff1ff'); return; }
    if (w.boss && w.boss.barrels) { this.back = true; sfx('boing'); w.pop('ОБРАТНО!', this.x + 8, this.y - 8, '#ffe36b'); } else this.crack(w);
  }
  update(w) {
    this.t++;
    if (this.back) {
      const b = w.boss, tx = b.x + b.w / 2 - this.x - 8, ty = b.y + b.h / 2 - this.y - 8, d = Math.hypot(tx, ty) || 1;
      this.x += (tx / d) * 5;
      this.y += (ty / d) * 5;
      if (overlap(this, b)) { this.crack(w); b.hitBy(w, 'back'); } else if (this.t > 600) this.gone = true;
      return;
    }
    this.vy = Math.min(5, this.vy + 0.25);
    if (moveY(w, this, this.vy) && this.vy > 0) { if (this.vy > 2.5) sfx('land'); this.vy = 0; }
    if (moveX(w, this, this.v) || this.t > 620) return this.crack(w);
    if (this.y > w.ph + 20) this.gone = true;
    else if (overlap(this, w.player) && !w.player.star && w.hurtPlayer(this.x + 8)) this.crack(w);
  }
  draw(g) {
    const s = this.steel ? ART.steelBarrel((this.t >> 2) % 4) : ART.barrel((((this.t >> 2) * Math.sign(this.v)) % 8 + 8) % 8);
    g.drawImage(s, Math.round(this.x + 8 - s.width / 2), Math.round(this.y + 8 - s.height / 2));
  }
}
class BarrelStack extends Thing {
  constructor(x, y) {
    super(x - 4, y - 4, 24, 20);
    this.layer = 0;
    this.t = (x / TILE) * 13;
  }
  update(w) {
    this.t++;
    const dx = this.x - w.player.x;
    if (this.t % 190 === 150 && dx > -20 && dx < 330) sfx('grumble');
    if (this.t % 190 === 0 && dx > -20 && dx < 330) w.ents.push(new Barrel(this.x - 2, this.y + 18, -1.55));
  }
  draw(g) {
    const j = this.t % 190 > 150 && this.t % 4 < 2 ? 1 : 0;
    for (const [a, b] of [[-3, 1], [13, 1], [5, -14]]) g.drawImage(ART.barrel(0), Math.round(this.x + a + j), Math.round(this.y + b));
  }
}

// Манго на клон: пада, щом Стоян мине отдолу
class MangoBranch extends Thing {
  constructor(x, y) {
    super(x, y, 16, 16);
    Object.assign(this, { layer: 0, st: 999 });
  }
  update(w) {
    this.t++;
    this.st++;
    const p = w.player;
    if (this.st > 170 && Math.abs(p.cx - this.x - 8) < 40 && p.y > this.y && w.state === 'play') { this.st = 0; sfx('warn'); }
    if (this.st === 28) { w.ents.push(new Proj(this.x + 8, this.y + 16, 0, 0.4, 'mango', 0.13)); sfx('pop'); }
  }
  draw(g, w) {
    const j = this.st < 28 ? (this.t % 4 < 2 ? 1 : -1) : 0, x = this.x + j, y = this.y;
    g.fillStyle = '#4a7c34';
    for (let k = Math.max(0, Math.floor(w.cam.y) - 8); k < y; k += 4) g.fillRect(Math.round(this.x + 7 + Math.sin(k * 0.06) * 2), k, 2, 4);
    for (const [a, b, c, k] of [[-9, -2, 18, '#2c7c3c'], [8, -4, 17, '#2c7c3c'], [-3, -7, 22, '#4cac4c'], [-6, 1, 12, '#3c943c'], [9, 2, 12, '#3c943c']]) { g.fillStyle = k; g.fillRect(x + a, y + b, c, 5); }
    if (this.st < 28 || this.st > 130) g.drawImage(ART.mango(), x + 3, y + 5);
  }
}

// Реплика на Стоян, когато мине оттук: веднъж на преиграване
class Remark extends Thing {
  constructor(x, y, text) {
    super(x, y, 16, 16);
    this.text = text;
    this.k = 0;
  }
  update(w) {
    if (this.k > 0) { if (--this.k === 0) this.gone = true; return; }
    if (w.state === 'play' && Math.abs(w.player.cx - this.x - 8) < 12) { this.k = 190; w.run.taken.add(this.id); }
  }
  draw() {}
  drawTop(g, w) {
    if (!this.k || w.state !== 'play') return;
    const half = textWidth(this.text) / 2 + 8;
    speech(g, this.text, clamp(w.player.cx, w.cam.x + half, w.cam.x + VW - half), w.player.y - 8);
  }
}

// Засада: екранът се затваря и хората на Дона идват на вълни. extras['@'] = {waves, title}
class Ambush extends Thing {
  constructor(x, y, o) {
    super(-999, -999, 0, 0);
    Object.assign(this, { mini: true, x0: x - TILE, x1: x - TILE + VW, state: 'sleep', st: 0, marks: [], open: true, waves: o.waves, title: o.title || 'ХОРАТА НА ДОНА', wave: 0, rest: 0 });
    this.maxHp = o.waves.join('').length;
    this.hp = this.maxHp;
  }
  get hud() { return this.state === 'fight'; }
  get lockCam() { return this.state === 'fight'; }
  crew(w) { return w.ents.filter((e) => e.crew && !e.out && !e.gone); }
  hitBy(w) { const e = this.crew(w)[0]; if (e) e.knock(w, 1); return false; }
  gate(w, ch) { for (let r = 2; r < 13; r++) { w.setTile(this.x0 / TILE, r, ch); w.setTile(this.x1 / TILE - 1, r, ch); } }
  send(w) {
    const list = this.waves[this.wave++];
    [...list].forEach((ch, i) => {
      const far = w.player.cx < this.x0 + 160 ? 1 : 0, side = i % 2 ? 1 - far : far, x = side ? this.x1 - 48 - i * 14 : this.x0 + 32 + i * 14, e = SPAWN[ch](w, Math.round(x), '6D'.includes(ch) ? 104 : 144);
      e.id = `crew${this.wave}${i}`;
      e.crew = e.awake = true;
      e.alarm = 400;
      e.st = -40 * i;
      w.ents.push(e);
      w.puff(e.x + 8, e.y + 10, 14, ['#fff', '#ffe36b'], { sp: 2 });
    });
    sfx('whiff');
  }
  update(w) {
    this.st++;
    if (w.state !== 'play') return;
    if (this.state === 'sleep') {
      if (w.player.x > this.x0 + 60 && w.player.x < this.x1 && w.player.ground) { this.state = 'fight'; this.st = 0; this.gate(w, 'm'); playMusic('boss3'); w.rumble(3); sfx('roar'); w.pop('ЗАСАДА!', w.player.cx, w.player.y - 16, '#ff7a4a'); }
    } else if (this.state === 'fight') {
      const n = this.crew(w).length;
      this.hp = n + this.waves.slice(this.wave).join('').length;
      if (n) this.rest = 0;
      else if (++this.rest > 40) {
        if (this.wave < this.waves.length) this.send(w);
        else {
          this.state = 'flee';
          this.gate(w, '.');
          w.run.taken.add(this.id);
          w.pop('ПЪТЯТ Е ЧИСТ!', w.player.cx, w.player.y - 16, '#8dff9a');
          sfx('life');
          playMusic(w.def.music);
        }
      }
    }
  }
  draw() {}
  drawOver() {}
}

Object.assign(SPAWN, {
  A: (w, x, y) => new Bandit(x, y),
  Y: (w, x, y) => new Llama(x, y),
  6: (w, x, y) => new Parrot(x, y),
  7: (w, x, y) => new Kicker(x, y),
  8: (w, x, y) => new Frog(x, y),
  9: (w, x, y) => new Caiman(x, y),
  0: (w, x, y) => new BarrelStack(x, y),
  $: (w, x, y) => new MangoBranch(x, y),
  '!': (w, x, y, text) => new Remark(x, y, text),
  '@': (w, x, y, o) => new Ambush(x, y, o),
});
