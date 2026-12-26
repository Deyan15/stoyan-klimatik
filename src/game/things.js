// Подвижни части на нивата и предмети със сила.
import { TILE, overlap, approach } from '../core/gfx.js';
import { sfx } from '../core/audio.js';
import { ART } from '../art/objects.js';
import { Thing, Pickup, SPAWN } from './entities.js';
import { moveX, SOLID } from './physics.js';
import { drawMover, drawStall, drawPress, drawValve, drawBalloon, drawLaser, drawChute } from '../art/things.js';

// Мести платформа и носи Стоян, ако е стъпил на нея
export function carry(w, e, nx, ny) {
  const p = w.player, dx = nx - e.x, dy = ny - e.y;
  const on = !p.ride && p.vy >= 0 && p.x < e.x + e.w && p.x + p.w > e.x && p.bottom <= e.y && p.bottom >= Math.min(e.y, ny);
  e.x = nx;
  e.y = ny;
  if (!on || !e.platform || e.noStand) return;
  if (dx) moveX(w, p, dx);
  const to = ny - p.h;
  if (dy && !w.solidRect(p.x, to, p.w, p.h)) p.y = to;
}

const POWERS = {
  n: { art: 'banichka', text: 'БАНИЧКА! +1 УДАР', use: (p) => (p.hp = Math.min(4, p.hp + 1)) },
  h: { art: 'handFan', text: 'ВЕНТИЛАТОР! ЗАДРЪЖ СКОК', use: (p) => (p.fan = true) },
  p: { art: 'slipper', text: 'ЧЕХЪЛ! ХВЪРЛЯЙ С УДАР', use: (p) => (p.slip = true) },
  l: { art: 'popsicle', text: 'НЕУЯЗВИМ!', use: (p) => { p.star = 480; p.heat = 0; } },
};
class Power extends Pickup {
  constructor(x, y, kind) {
    super(x, y, 16, 16);
    this.kind = kind;
    this.again = true;
  }
  take(w) {
    const q = POWERS[this.kind];
    q.use(w.player);
    w.pop(q.text, this.x + 8, this.y - 10, '#ffe36b');
    w.puff(this.x + 8, this.y + 8, 18, ['#fff', '#ffe36b', '#ff8ab4'], { sp: 2, g: 0 });
    sfx('power');
  }
  draw(g) {
    const s = ART[POWERS[this.kind].art](0);
    g.drawImage(s, Math.round(this.x + 8 - s.width / 2), this.y + 8 - Math.round(s.height / 2) + Math.round(Math.sin(this.t * 0.07) * 2));
  }
}

// Подвижна платформа: extras.M = {w, dx, dy, sp, style, ph}
class Mover extends Thing {
  constructor(x, y, o) {
    super(x, y, o.w || 48, 10);
    Object.assign(this, { platform: true, ox: x, oy: y, dx: o.dx || 0, dy: o.dy || 0, sp: o.sp || 0.7, style: o.style || 'lift', ph: o.ph || 0, layer: 0, t: 0 });
  }
  update(w) {
    this.t++;
    const len = Math.max(Math.abs(this.dx), Math.abs(this.dy)) * TILE, d = (this.t * this.sp + this.ph * len * 2) % (len * 2);
    const k = (d < len ? d : len * 2 - d) / len;
    this.dir = d < len ? 1 : -1;
    carry(w, this, this.ox + Math.round(this.dx * TILE * k), this.oy + Math.round(this.dy * TILE * k));
  }
  static() {
    const out = [];
    if (this.dx) out.push({ x: this.ox + Math.min(0, this.dx * TILE), y: this.oy, w: this.w + Math.abs(this.dx) * TILE });
    else for (let i = 0; i <= Math.abs(this.dy); i += 2) out.push({ x: this.ox, y: this.oy + Math.sign(this.dy) * i * TILE, w: this.w });
    return out;
  }
  draw(g) {
    drawMover(g, this);
  }
}

// Сергия: рухва малко след като стъпиш на нея
class Stall extends Thing {
  constructor(x, y, n) {
    super(x, y, n * TILE, 12);
    Object.assign(this, { platform: true, oy: y, load: 0, down: 0, layer: 0 });
  }
  update(w) {
    this.t++;
    const p = w.player;
    if (this.down) {
      this.down++;
      this.vy = Math.min(5, this.vy + 0.25);
      this.y += Math.round(this.vy);
      if (this.down > 210 && !overlap({ x: this.x, y: this.oy - 4, w: this.w, h: 30 }, p)) {
        this.down = this.load = this.vy = 0;
        this.y = this.oy;
        this.platform = true;
        w.puff(this.x + this.w / 2, this.y, 14, ['#fff', '#ffe9d0'], { sp: 1.5, wide: this.w });
      }
      return;
    }
    const on = p.ground && p.bottom === this.y && p.x < this.x + this.w && p.x + p.w > this.x;
    if (on || this.load) this.load++;
    if (this.load === 8) sfx('warn');
    if (this.load > 46) {
      this.down = 1;
      this.platform = false;
      w.puff(this.x + this.w / 2, this.y + 8, 22, ['#e8432f', '#8dd66a', '#ffd23c', '#c98f4e'], { sp: 2.4, up: 1.5, g: 0.16, wide: this.w, life: 40 });
      w.rumble(3);
      sfx('crash');
    }
  }
  draw(g, w) {
    drawStall(g, this, w);
  }
}

// Преса: трепти, удря долу, бавно се вдига
class Press extends Thing {
  constructor(w, x, y) {
    super(x + 1, y, 30, 20);
    this.top = y;
    let ty = y / TILE + 1;
    while (ty < w.th && !SOLID.has(w.tile(x / TILE, ty))) ty++;
    this.floor = ty * TILE - 20;
    this.t = (x / TILE) * 23;
    this.layer = 0;
  }
  update(w) {
    this.t++;
    const c = this.t % 190, was = this.y;
    this.shake = c > 74 && c <= 100;
    if (c > 100 && c <= 130) this.y = Math.min(this.floor, this.y + 9);
    else if (c > 130 || c < 60) this.y = Math.max(this.top, this.y - 1.6);
    const near = Math.abs(w.player.cx - this.x) < 180;
    if (this.y === this.floor && was < this.floor && near) {
      w.rumble(3);
      sfx('crash');
      w.puff(this.x + 15, this.y + 20, 10, ['#ffd0e4', '#fff'], { sp: 1.8, up: 0.4, wide: 30 });
    }
    this.falling = this.y > was;
    if (this.falling && overlap(this, w.player)) w.hurtPlayer(this.x + 15);
  }
  draw(g) {
    drawPress(g, this);
  }
}

// Кран: пуска се с режим ТОПЛО или с удар и вдига водата
class Valve extends Thing {
  constructor(x, y) {
    super(x, y, 16, 16);
    this.layer = 0;
    this.spin = 0;
  }
  onShot(w, hot) {
    if (this.on) return;
    if (!hot) {
      w.pop('ЗАМРЪЗНАЛ... ТРЯБВА ТОПЛО', this.x + 8, this.y - 10, '#bff1ff');
      return;
    }
    this.on = true;
    for (const f of w.floods) if (this.x >= f.x0 && this.x < f.x1) f.open = true;
    w.pop('ВОДАТА СЕ ВДИГА!', this.x + 8, this.y - 12, '#8ff0ff');
    w.rumble(3);
    sfx('melt');
  }
  update(w) {
    this.t++;
    if (this.on) this.spin++;
    if (this.on && this.spin < 200 && this.t % 3 === 0) w.puff(this.x + 8, this.y + 14, 2, ['#7fd0f5', '#e8fbff'], { sp: 1, g: 0.15 });
  }
  draw(g) {
    drawValve(g, this);
  }
}

// Балон: надува се с ТОПЛО и издига Стоян
class Balloon extends Thing {
  constructor(x, y, rise) {
    super(x - 8, y + 10, 32, 6);
    Object.assign(this, { platform: true, noStand: true, oy: y + 10, rise: (rise || 6) * TILE, up: 0, state: 0, layer: 0 });
  }
  onShot(w, hot) {
    if (hot && (this.state === 0 || this.state === 3)) {
      this.state = 1;
      this.noStand = false;
      // Ако Стоян вече е върху него, балонът го качва
      const p = w.player;
      if (p.ground && p.x < this.x + this.w && p.x + p.w > this.x && p.bottom > this.y && p.bottom <= this.y + 8 && !w.solidRect(p.x, this.y - p.h, p.w, p.h)) p.y = this.y - p.h;
      sfx('boing');
      w.puff(this.x + 16, this.y, 10, ['#ff8ab4', '#fff'], { sp: 1.4 });
    } else if (!hot && this.state) this.state = 3;
    else if (!hot) w.pop('ТРЯБВА ТОПЛО!', this.x + 16, this.y - 16, '#ffb35c');
  }
  update(w) {
    this.t++;
    if (this.state === 1) {
      this.up = Math.min(this.rise, this.up + 0.8);
      if (this.up >= this.rise) {
        this.state = 2;
        this.wait = 150;
      }
    } else if (this.state === 2 && --this.wait <= 0) this.state = 3;
    else if (this.state === 3) {
      this.up = Math.max(0, this.up - 1.2);
      if (!this.up) {
        this.state = 0;
        this.noStand = true;
      }
    }
    carry(w, this, this.x, this.oy - Math.round(this.up));
  }
  static() {
    const out = [];
    for (let i = 0; i <= this.rise; i += 32) out.push({ x: this.x, y: this.oy - i, w: this.w });
    return out;
  }
  draw(g) {
    drawBalloon(g, this);
  }
}

// Лазер: мига за предупреждение, после пробожда целия коридор
class Laser extends Thing {
  constructor(w, x, y) {
    super(x + 5, y + 6, 6, 10);
    let ty = y / TILE + 1;
    while (ty < w.th && !SOLID.has(w.tile(x / TILE, ty))) ty++;
    this.h = ty * TILE - this.y;
    this.t = (x / TILE) * 31;
    this.layer = 0;
  }
  update(w) {
    this.t++;
    const c = this.t % 170;
    this.warn = c > 60 && c <= 95;
    this.on = c > 95;
    if (c === 96 && Math.abs(w.player.cx - this.x) < 180) sfx('laser');
    if (this.on && overlap(this, w.player)) w.hurtPlayer(this.x + 3 + w.player.dir);
  }
  draw(g) {
    drawLaser(g, this);
  }
}

// Водна пързалка: extras.Q = точки в плочки спрямо началото
class Chute extends Thing {
  constructor(x, y, pts) {
    super(x, y, 16, 16);
    this.pts = [[0, 0], ...pts].map(([a, b]) => [x + 8 + a * TILE, y + 12 + b * TILE]);
    this.len = [0];
    for (let i = 1; i < this.pts.length; i++) this.len.push(this.len[i - 1] + Math.hypot(this.pts[i][0] - this.pts[i - 1][0], this.pts[i][1] - this.pts[i - 1][1]));
    this.sx = x;
    this.layer = 0;
    // Правоъгълникът покрива цялата пързалка, за да се рисува навреме; входът е отделен
    const xs = this.pts.map((q) => q[0]);
    this.gate = { x, y: y - 8, w: 16, h: 24 };
    this.x = Math.min(...xs) - 16;
    this.w = Math.max(...xs) - this.x + 16;
  }
  at(s) {
    let i = 1;
    while (i < this.pts.length - 1 && s > this.len[i]) i++;
    const k = Math.min(1, (s - this.len[i - 1]) / (this.len[i] - this.len[i - 1])), a = this.pts[i - 1], b = this.pts[i];
    return [a[0] + (b[0] - a[0]) * k, a[1] + (b[1] - a[1]) * k, Math.sign(b[0] - a[0]) || 1];
  }
  update(w) {
    this.t++;
    const p = w.player;
    if (!p.ride && !p.rideCd && !p.dead && overlap(this.gate, p)) {
      if (p.low) p.setLow(w, false);
      p.ride = this;
      p.rideS = 0;
      sfx('slide');
    }
    if (p.ride !== this) return;
    p.rideS += 3.4;
    const [x, y, dir] = this.at(p.rideS);
    p.x = Math.round(x - 6);
    p.y = Math.round(y - 28);
    p.dir = dir;
    p.ground = false;
    p.vy = 0;
    p.vx = dir * 2.6;
    if (this.t % 2) w.puff(x, y, 1, ['#fff', '#8ff0ff'], { sp: 1, up: 1, g: 0.1 });
    if (p.rideS >= this.len[this.len.length - 1]) {
      p.ride = null;
      p.rideCd = 40;
      p.vy = -1.5;
      sfx('splash');
    }
  }
  draw(g) {
    drawChute(g, this);
  }
}

Object.assign(SPAWN, {
  M: (w, x, y, o) => new Mover(x, y, o || {}),
  S: (w, x, y, n) => new Stall(x, y, n),
  R: (w, x, y) => new Press(w, x, y),
  V: (w, x, y) => new Valve(x, y),
  O: (w, x, y, rise) => new Balloon(x, y, rise),
  L: (w, x, y) => new Laser(w, x, y),
  Q: (w, x, y, pts) => new Chute(x, y, pts),
  ...Object.fromEntries(Object.keys(POWERS).map((k) => [k, (w, x, y) => new Power(x, y, k)])),
});
