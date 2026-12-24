// Стоян: движение, скокове, плъзгане, жега и дистанционно.
import { approach, clamp } from '../core/gfx.js';
import { moveX, moveY } from './physics.js';

export const PHYS = {
  walk: 1.5, run: 2.65, crawl: 0.8, swim: 1.35,
  accG: 0.17, accA: 0.13, stop: 0.22, skid: 0.34, stopA: 0.05,
  jump: 4.95, runBonus: 0.25, gravUp: 0.2, gravDown: 0.34, cut: 0.45, maxFall: 5.6,
  coyote: 7, buffer: 8,
  wallSlide: 1.15, wallVx: 2.6, wallVy: 4.6, wallLock: 9,
  slideMin: 1.3, slideV: 3.3, slideDrag: 0.045,
  bounce: 6.4, bounceHigh: 7.8,
};
export const STAND_H = 28, LOW_H = 14;

export class Player {
  constructor(x, y) {
    Object.assign(this, {
      x, y, w: 12, h: STAND_H, rx: 0, ry: 0, vx: 0, vy: 0, dir: 1,
      ground: false, coyote: 0, buffer: 0, rising: false, springy: false, wall: 0, wallMem: 0, lock: 0,
      sliding: false, low: false, swimming: false, drop: 0,
      hp: 3, inv: 0, hurtT: 0, heat: 0, hotMode: false, cd: 0, punchT: 0, shootT: 0,
      anim: 'idle', animT: 0, idleT: 0, sx: 1, sy: 1, prevB: y + STAND_H, safeX: x, safeY: y,
      won: false, dead: false, star: 0, fan: false, slip: false, ride: null, rideS: 0, rideCd: 0, gliding: false,
    });
  }
  get cx() { return this.x + this.w / 2; }
  get bottom() { return this.y + this.h; }

  setLow(world, on) {
    if (on === this.low) return true;
    if (on) {
      this.y += STAND_H - LOW_H;
      this.h = LOW_H;
    } else {
      if (world.solidRect(this.x, this.y - (STAND_H - LOW_H), this.w, STAND_H)) return false;
      this.y -= STAND_H - LOW_H;
      this.h = STAND_H;
    }
    this.low = on;
    return true;
  }

  update(world, inp) {
    const P = PHYS, d = inp.down, pr = inp.pressed;
    this.prevB = this.bottom;
    if (this.inv > 0) this.inv--;
    if (this.cd > 0) this.cd--;
    if (this.punchT > 0) this.punchT--;
    if (this.shootT > 0) this.shootT--;
    if (this.drop > 0) this.drop--;
    if (this.hurtT > 0) this.hurtT--;
    if (this.star > 0) this.star--;
    if (this.rideCd > 0) this.rideCd--;
    this.sx = approach(this.sx, 1, 0.035);
    this.sy = approach(this.sy, 1, 0.035);

    const free = !this.won && !this.hurtT;
    // По пързалка: движи го тя, а скокът го освобождава
    if (this.ride) {
      if (!pr.jump) {
        this.setAnim('slide');
        return;
      }
      this.ride = null;
      this.rideCd = 30;
      this.launch(-4.6);
    }
    let dir = free ? (d.right ? 1 : 0) - (d.left ? 1 : 0) : 0;
    if (this.lock > 0) {
      this.lock--;
      dir = 0;
    }
    if (free && pr.mode) {
      this.hotMode = !this.hotMode;
      world.fx('mode', this.cx, this.y);
    }
    if (free && pr.shoot) world.playerShoot(this);
    if (free && pr.hit) world.playerHit(this);
    const push = world.push(this), grip = this.ground && world.slickUnder(this) ? 0.22 : 1;

    // Вода
    const wasSwim = this.swimming;
    this.swimming = world.waterAt(this.cx, this.y + this.h * 0.45);
    if (this.swimming !== wasSwim && Math.abs(this.vy) > 0.8) world.fx('splash', this.cx, this.y + (this.swimming ? 0 : this.h));

    // Плъзгане, клякане, пълзене
    const wantLow = free && d.down && !this.swimming;
    if (this.ground && wantLow && !this.low) {
      this.setLow(world, true);
      if (Math.abs(this.vx) > P.slideMin) {
        this.sliding = true;
        this.vx = Math.sign(this.vx) * Math.max(Math.abs(this.vx), P.slideV);
        world.fx('slide', this.cx, this.bottom);
      }
    }
    if (this.sliding && (Math.abs(this.vx) < P.crawl || !this.ground)) this.sliding = false;
    if (this.low && !this.sliding && (!wantLow || !this.ground)) this.setLow(world, false);
    if (this.low && this.sliding && !wantLow && this.setLow(world, false)) this.sliding = false;

    // Хоризонтално
    const max = this.swimming ? P.swim : this.low ? P.crawl : d.run ? P.run : P.walk;
    if (this.sliding) this.vx = approach(this.vx, 0, P.slideDrag * grip);
    else if (dir) {
      const turning = this.vx * dir < 0;
      const acc = this.ground ? (turning ? P.skid : P.accG) : turning ? P.accA * 1.7 : P.accA;
      if (this.vx * dir > max) this.vx = approach(this.vx, dir * max, this.ground ? 0.09 : 0.03);
      else this.vx = approach(this.vx, dir * max, acc * grip);
      this.dir = dir;
      if (turning && this.ground && Math.abs(this.vx) > 1.6) world.fx('dust', this.cx, this.bottom);
    } else if (this.lock <= 0) this.vx = approach(this.vx, 0, this.ground ? P.stop * grip : P.stopA);

    // Стени
    this.wall = 0;
    if (!this.ground && !this.swimming && !this.low) {
      for (const s of [1, -1]) if (world.solidRect(this.x + s * 2, this.y + 6, this.w, 14)) this.wall = this.wall || s;
      if (this.wall && world.solidRect(this.x + this.dir * 2, this.y + 6, this.w, 14)) this.wall = this.dir;
    }
    if (this.wall) this.wallMem = 5;
    else if (this.wallMem > 0) this.wallMem--;
    const lastWall = this.wall || (this.wallMem > 0 ? this.lastWall : 0);
    if (this.wall) this.lastWall = this.wall;
    const gripping = this.wall && dir === this.wall && this.vy > 0;
    const sticky = gripping && world.stickyWall(this);

    // Скок
    if (free && pr.jump) this.buffer = P.buffer;
    else if (this.buffer > 0) this.buffer--;
    this.coyote = this.ground ? P.coyote : Math.max(0, this.coyote - 1);
    if (this.buffer > 0) {
      if (this.ground && d.down && world.onOneway(this)) {
        this.buffer = this.coyote = 0;
        this.setLow(world, false);
        this.drop = 10;
        this.ground = false;
        this.y += 1;
      } else if (this.coyote > 0 && this.setLow(world, false)) {
        this.sliding = false;
        this.launch(-(P.jump + (Math.abs(this.vx) > 2 ? P.runBonus : 0)));
        world.fx('jump', this.cx, this.bottom);
      } else if (this.swimming) {
        const surface = !world.waterAt(this.cx, this.y - 2);
        this.launch(surface ? -4.7 : -2.5);
        world.fx('swim', this.cx, this.bottom);
      } else if (lastWall && !this.ground) {
        this.launch(-P.wallVy);
        this.vx = -lastWall * P.wallVx;
        this.dir = -lastWall;
        this.lock = P.wallLock;
        this.wallMem = 0;
        world.fx('walljump', this.cx + lastWall * 7, this.y + 14);
      }
    }
    if (this.rising && !this.springy && !d.jump && this.vy < 0) {
      this.vy *= P.cut;
      this.rising = false;
    }
    if (this.vy >= 0) this.rising = this.springy = false;

    // Вертикално
    if (this.swimming) this.vy = this.vy < 1.1 ? this.vy + 0.09 : approach(this.vy, 1.1, 0.3);
    else {
      const g = this.vy < 0 && (this.rising || this.springy) ? P.gravUp : P.gravDown;
      this.vy = Math.min(this.vy + g, sticky ? 0.12 : gripping ? Math.max(P.wallSlide, this.vy - 0.6) : P.maxFall);
    }
    this.gliding = this.fan && d.jump && this.vy > 0.7 && !gripping && !this.swimming && !this.low;
    if (this.gliding) this.vy = push.y < 0 ? this.vy : 0.8;
    if (push.y) this.vy = Math.max(-3.4, this.vy + push.y * (this.gliding ? 1.4 : 1));
    const hitX = moveX(world, this, this.vx + push.x);
    if (hitX) {
      this.vx = 0;
      if (this.sliding) this.sliding = false;
    }
    const wasGround = this.ground, fallV = this.vy;
    if (moveY(world, this, this.vy, 5)) {
      if (this.vy < 0) world.bonk(this);
      this.vy = this.vy > 0 ? 0 : 0.2;
    }
    this.ground = this.vy >= 0 && world.floorUnder(this);
    // Пружиниращ под: отскокът затихва, а задържан скок го усилва
    if (this.ground && !wasGround && fallV > 1.9 && world.bouncyUnder(this)) {
      this.spring(d.jump ? 7.3 : Math.min(5.6, fallV));
      world.fx('boing', this.cx, this.bottom);
    } else if (this.ground) {
      this.vy = 0;
      if (!wasGround && fallV > 1.5) {
        const k = clamp(fallV / 6, 0.2, 1);
        this.sx = 1 + 0.32 * k;
        this.sy = 1 - 0.3 * k;
        world.fx('land', this.cx, this.bottom);
      }
      if (world.solidAt(this.x, this.bottom + 1) && world.solidAt(this.x + this.w - 1, this.bottom + 1) && !this.low) {
        this.safeX = this.x;
        this.safeY = this.y;
      }
    }
    this.x = clamp(this.x, 0, world.pw - this.w);
    this.pickAnim(gripping, dir);
  }

  launch(vy) {
    this.vy = vy;
    this.ry = 0;
    this.ground = false;
    this.buffer = this.coyote = 0;
    this.rising = true;
    this.springy = false;
    this.sx = 0.76;
    this.sy = 1.24;
  }
  // Отскок от простор, противник и подобни
  spring(v) {
    this.launch(-v);
    this.springy = true;
  }

  pickAnim(gripping, dir) {
    const v = Math.abs(this.vx);
    this.idleT = this.ground && v < 0.1 && !this.low ? this.idleT + 1 : 0;
    let a;
    if (this.won) a = this.ground ? 'win' : 'jump';
    else if (this.dead) a = 'rage';
    else if (this.hurtT) a = 'hurt';
    else if (this.sliding) a = 'slide';
    else if (this.low) a = v > 0.1 ? 'crawl' : 'crouch';
    else if (this.punchT) a = 'punch';
    else if (this.shootT) a = 'shoot';
    else if (this.swimming && !this.ground) a = 'swim';
    else if (!this.ground) a = gripping ? 'wall' : this.vy < 0.4 ? 'jump' : 'fall';
    else if (v > 1.75) a = 'run';
    else if (v > 0.15 || dir) a = 'walk';
    else if (this.heat > 82) a = 'rage';
    else a = this.idleT % 300 > 190 && this.idleT % 300 < 262 ? 'wipe' : 'idle';
    this.setAnim(a);
  }
  setAnim(a) {
    if (a !== this.anim) {
      this.anim = a;
      this.animT = 0;
    } else this.animT++;
  }
}
