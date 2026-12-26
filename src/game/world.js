// Свят: плочки, обекти, камера и частици. Не знае за конкретни нива.
import { TILE, VW, VH, clamp, lerp, overlap, makeCanvas } from '../core/gfx.js';
import { sfx } from '../core/audio.js';
import { save } from '../core/save.js';
import { drawText } from '../core/font.js';
import { SOLID, ONEWAY, WATER, moveX } from './physics.js';
import { Player } from './player.js';
import { SPAWN, Shot, Boomerang } from './entities.js';
import './foes.js';
import './things.js';
import './boss.js';
import './martin.js';
import './foes2.js';
import './martin2.js';
import './simon.js';
import './foes3.js';
import './boss3.js';
import '../art/scenery3.js';
import { drawTile, drawFlood, drawSauce, drawDisco } from '../art/tiles.js';
import { ART } from '../art/objects.js';
import { drawBackground } from '../art/backgrounds.js';
import { drawStoyan, HEAT_STEPS } from '../art/stoyan.js';

const ROWS = 18;
export const BEAT = 130; // кадри между смените на дансинга

// Парчетата са подравнени към земята: a = редове над нея, g = земята надолу (последният се повтаря)
export function parseLevel(def) {
  if (def.rows) {
    const bad = def.rows.findIndex((r) => r.length !== def.rows[0].length);
    if (bad >= 0) throw new Error(`Ниво ${def.id}, ред ${bad}: ширина ${def.rows[bad].length}, а трябва ${def.rows[0].length}`);
    return def.rows;
  }
  const rows = Array.from({ length: ROWS }, () => '');
  def.chunks.forEach((c, n) => {
    const w = c.g[0].length, all = [];
    for (let i = 0; i < 13 - c.a.length; i++) all.push('.'.repeat(w));
    all.push(...c.a);
    for (let i = 0; i < ROWS - 13; i++) all.push(c.g[Math.min(i, c.g.length - 1)]);
    all.forEach((r, y) => {
      if (r.length !== w) throw new Error(`Ниво ${def.id}, парче ${n + 1}, ред ${y}: ширина ${r.length}, а трябва ${w}`);
      rows[y] += r;
    });
  });
  // Знаме, табела, чадър, кран или балон, увиснал на блок над земята, слиза върху нея
  for (let y = ROWS - 3; y >= 0; y--)
    for (let x = 0; x < rows[0].length; x++) {
      const ch = rows[y][x], air = rows[y + 1][x], under = rows[y + 2][x];
      if (!'CiuVOf'.includes(ch) || !'.:'.includes(air) || !(SOLID.has(under) || ONEWAY.has(under))) continue;
      const put = (r, c) => (rows[r] = rows[r].slice(0, x) + c + rows[r].slice(x + 1));
      put(y, air);
      put(y + 1, ch);
    }
  return rows;
}

export class World {
  constructor(def, run) {
    this.def = def;
    this.run = run;
    const rows = parseLevel(def);
    this.tw = rows[0].length;
    this.th = rows.length;
    this.gr = def.rows ? this.th - 2 : 13; // ред на земята
    this.pw = this.tw * TILE;
    this.ph = this.th * TILE;
    this.t = 0;
    this.tiles = [];
    this.back = [];
    this.ents = [];
    this.parts = [];
    this.pops = [];
    this.timers = [];
    this.shake = 0;
    this.stop = 0;
    this.state = 'play';
    this.stateT = 0;
    // Свойства по колони: обърната гравитация, вятър, наводняване
    this.cols = Array(this.tw).fill(null);
    this.floods = [];
    let col = 0;
    for (const c of def.chunks || []) {
      const w = c.g[0].length;
      if (c.flip || c.wind) this.cols.fill({ flip: !!c.flip, wind: c.wind }, col, col + w);
      if (c.flood) this.floods.push({ x0: col * TILE, x1: (col + w) * TILE, y: c.flood[0] * TILE, from: c.flood[0] * TILE, to: c.flood[1] * TILE, open: false });
      col += w;
    }
    this.live = new Set(); // метални плочки под ток
    this.slicks = [];
    this.angry = 0;
    this.mirror = this.makeMirror();
    const extraN = {};
    const takeExtra = (ch) => (def.extras && def.extras[ch] ? def.extras[ch][(extraN[ch] = (extraN[ch] ?? -1) + 1)] : 0);
    let signN = 0, start = { x: 32, y: 180 };
    const spawns = [];
    for (let x = 0; x < this.tw; x++)
      for (let y = 0; y < this.th; y++) {
        const ch = rows[y][x], i = y * this.tw + x;
        const isTile = SOLID.has(ch) || ONEWAY.has(ch) || WATER.has(ch) || ch === '.' || ch === ':' || ch === '*';
        this.tiles[i] = !isTile && x > 0 && WATER.has(this.tiles[i - 1]) ? 'w' : isTile && ch !== ':' ? ch : '.';
        this.back[i] = ch === ':' || (ch !== '.' && !'#B=JNm*{}45'.includes(ch) && x > 0 && this.back[i - 1]) || false;
        if (isTile) continue;
        if (ch === 'P') start = { x: x * TILE + 2, y: (y + 1) * TILE - 28 };
        else if (ch === 'T' || ch === 'S') {
          if (rows[y][x - 1] !== ch) {
            let n = 1;
            while (rows[y][x + n] === ch) n++;
            spawns.push([ch, x, y, n]);
          }
        } else spawns.push([ch, x, y, ch === 'i' ? def.signs[signN++] : takeExtra(ch)]);
      }
    for (const [ch, x, y, extra] of spawns) {
      if (!SPAWN[ch]) throw new Error(`Непознат символ "${ch}" на ${x},${y}`);
      const id = `${ch}${x},${y}`;
      if (run.taken.has(id)) continue;
      const e = SPAWN[ch](this, x * TILE, y * TILE, extra);
      e.id = id;
      if (e.mini) this.boss = e;
      else this.ents.push(e);
    }
    const at = run.check || start;
    this.player = new Player(at.x, at.y);
    if (run.check) this.player.inv = 120; // дъх след връщане при знамето
    this.cam = { x: 0, y: 0, look: 0 };
    this.snapCamera();
    if (def.lava) this.lava = run.check ? run.check.y + 170 : this.ph + 30;
    if (def.scroll) this.cam.x = clamp(at.x - 100, 0, this.pw - VW);
    if (def.boss) this.boss = SPAWN[def.boss === true ? 'boss' : def.boss](this, run.phase || 0);
  }

  // --- плочки
  tile(tx, ty) {
    if (tx < 0 || tx >= this.tw) return ty < 0 ? '.' : 'B';
    const ch = ty < 0 || ty >= this.th ? '.' : this.tiles[ty * this.tw + tx];
    return (ch === '4' || ch === '5') && !this.lit(ch, tx, ty) ? '.' : ch;
  }
  // Дансинг: плочките 4 и 5 се редуват в такт и не се появяват върху Стоян
  lit(ch, tx, ty) {
    if (this.allLit) return true;
    if (Math.floor(this.t / BEAT) % 2 !== +(ch === '5')) return false;
    const p = this.player;
    return !p || !(p.x < tx * TILE + TILE && p.x + p.w > tx * TILE && p.y < ty * TILE + TILE && p.y + p.h > ty * TILE);
  }
  steadyAt(x, y) {
    return SOLID.has(this.tile(Math.floor(x / TILE), Math.floor(y / TILE))) && !'45'.includes(this.tile(Math.floor(x / TILE), Math.floor(y / TILE)));
  }
  setTile(tx, ty, ch) {
    if (tx >= 0 && ty >= 0 && tx < this.tw && ty < this.th) this.tiles[ty * this.tw + tx] = ch;
  }
  solidAt(x, y) {
    return SOLID.has(this.tile(Math.floor(x / TILE), Math.floor(y / TILE)));
  }
  waterAt(x, y) {
    if (WATER.has(this.tile(Math.floor(x / TILE), Math.floor(y / TILE)))) return true;
    return this.floods.some((f) => x >= f.x0 && x < f.x1 && y >= f.y) && !this.solidAt(x, y);
  }
  underFeet(p, set) {
    const y = Math.floor((p.y + p.h) / TILE);
    return set.includes(this.tile(Math.floor((p.x + p.w / 2) / TILE), y));
  }
  bouncyUnder(p) {
    return this.underFeet(p, 'N');
  }
  slickUnder(p) {
    if (this.def.slick && this.underFeet(p, this.def.slick)) return true;
    return this.slicks.some((s) => p.x < s.x + s.w && p.x + p.w > s.x && Math.abs(p.y + p.h - s.y) < 3);
  }
  stickyWall(p) {
    return this.tile(Math.floor((p.x + p.w / 2 + p.wall * 12) / TILE), Math.floor((p.y + 14) / TILE)) === 'J';
  }
  // Външно бутане: вятър и течения. x е отместване за стъпка, y е ускорение
  push(p) {
    const cx = p.x + p.w / 2, cy = p.y + p.h / 2, out = { x: this.gust || 0, y: 0 };
    const c = this.cols[Math.floor(cx / TILE)], ch = this.tile(Math.floor(cx / TILE), Math.floor(cy / TILE));
    if (c && c.wind) {
      out.x += c.wind[0];
      out.y += c.wind[1];
    }
    if (ch === '>') out.x += 1.1;
    else if (ch === '<') out.x -= 1.1;
    else if (ch === '^') out.y -= 0.24;
    if (p.ground) {
      const under = this.tile(Math.floor(cx / TILE), Math.floor((p.y + p.h) / TILE));
      if (under === '}') out.x += 0.95;
      else if (under === '{') out.x -= 0.95;
    }
    return out;
  }
  flipAt(x) {
    const c = this.cols[Math.floor(x / TILE)];
    return !!(c && c.flip);
  }
  // При обърната гравитация Стоян се движи в огледален по височина свят
  makeMirror() {
    const w = this, H = this.ph;
    return {
      pw: this.pw,
      fx: (n, x, y) => w.fx(n, x, H - y),
      playerShoot: (p) => w.unmirrored(p, () => w.playerShoot(p)),
      playerHit: (p) => w.unmirrored(p, () => w.playerHit(p)),
      waterAt: (x, y) => w.waterAt(x, H - 1 - y),
      solidRect: (x, y, a, b) => w.solidRect(x, H - y - b, a, b),
      solidAt: (x, y) => w.solidAt(x, H - 1 - y),
      steadyAt: (x, y) => w.steadyAt(x, H - 1 - y),
      floorUnder: (e) => w.solidRect(e.x, H - e.y - e.h - 1, e.w, 1),
      onOneway: () => false, bouncyUnder: () => false, slickUnder: () => false, stickyWall: () => false, bonk: () => {},
      push: (p) => { const q = w.push({ x: p.x, y: H - p.y - p.h, w: p.w, h: p.h }); return { x: q.x, y: -q.y }; },
    };
  }
  unmirrored(p, f) {
    p.y = this.ph - p.y - p.h;
    f();
    p.y = this.ph - p.y - p.h;
  }
  stepPlayer(p, inp) {
    const flip = this.flipAt(p.cx);
    if (flip !== !!p.flip) {
      p.flip = flip;
      p.vy = -p.vy;
      p.ground = false;
      p.coyote = 0;
      p.rising = p.springy = false;
    }
    if (!flip) return p.update(this, inp);
    const oldSafe = p.safeY;
    p.safeY = NaN;
    this.unmirrored(p, () => p.update(this.mirror, inp));
    p.safeY = Number.isNaN(p.safeY) ? oldSafe : this.ph - p.safeY - 28;
    p.prevB = 1e6;
  }
  solidRect(x, y, w, h) {
    const x1 = Math.floor((x + w - 1) / TILE), y1 = Math.floor((y + h - 1) / TILE);
    for (let ty = Math.floor(y / TILE); ty <= y1; ty++) for (let tx = Math.floor(x / TILE); tx <= x1; tx++) if (SOLID.has(this.tile(tx, ty))) return true;
    return false;
  }
  onOneway(e) {
    const b = e.y + e.h;
    if (e.drop > 0) return false;
    if (b % TILE === 0) {
      const x1 = Math.floor((e.x + e.w - 1) / TILE);
      for (let tx = Math.floor(e.x / TILE); tx <= x1; tx++) if (ONEWAY.has(this.tile(tx, b / TILE))) return true;
    }
    for (const p of this.ents) if (p.platform && !p.noStand && p !== e && p.y === b && e.x < p.x + p.w && e.x + e.w > p.x) return true;
    return false;
  }
  floorUnder(e) {
    return this.solidRect(e.x, e.y + e.h, e.w, 1) || this.onOneway(e);
  }
  shaded(p) {
    const tx = Math.floor((p.x + p.w / 2) / TILE), ty = Math.floor((p.y + p.h / 2) / TILE);
    return !!this.back[ty * this.tw + tx];
  }

  // --- ефекти
  puff(x, y, n, colors, { sp = 1, up = 0, g = 0.06, life = 24, size = 2, wide = 3 } = {}) {
    if (this.parts.length > 260) return;
    for (let i = 0; i < n; i++) {
      const a = Math.random() * Math.PI * 2, v = Math.random() * sp;
      this.parts.push({ x: x + (Math.random() - 0.5) * wide, y: y + (Math.random() - 0.5) * wide, vx: Math.cos(a) * v, vy: Math.sin(a) * v - up, g, life: life * (0.6 + Math.random() * 0.6), size, c: colors[(Math.random() * colors.length) | 0] });
    }
  }
  pop(text, x, y, color = '#fff') {
    this.pops.push({ text, x, y, color, t: 0 });
  }
  rumble(v) {
    if (save.settings.shake) this.shake = Math.max(this.shake, v);
  }
  fx(name, x, y) {
    const dust = ['#efe3c8', '#d8c6a2', '#fff7e0'];
    if (name === 'jump') this.puff(x, y, 5, dust, { sp: 0.9, g: 0, life: 16 }), sfx('jump');
    else if (name === 'land') this.puff(x, y, 7, dust, { sp: 1.3, up: 0.1, g: 0, life: 16, wide: 10 }), sfx('land');
    else if (name === 'dust') this.puff(x, y, 1, dust, { sp: 0.6, up: 0.3, g: 0, life: 14 });
    else if (name === 'slide') this.puff(x, y, 6, dust, { sp: 1.2, up: 0.4, life: 20 }), sfx('slide');
    else if (name === 'walljump') this.puff(x, y, 7, dust, { sp: 1.2, g: 0.02, life: 18 }), sfx('walljump');
    else if (name === 'swim') this.puff(x, y, 4, ['#e8fbff', '#a8e4ff'], { sp: 0.5, up: 0.4, g: -0.02 }), sfx('swim');
    else if (name === 'splash') this.puff(x, y, 14, ['#e8fbff', '#7fd0f5', '#bfeaff'], { sp: 1.6, up: 1.6, g: 0.14, wide: 12, life: 30 }), sfx('splash');
    else sfx(name);
  }

  // --- действия на Стоян
  playerHit(p) {
    if (p.cd > 0 || p.low) return;
    p.cd = 18;
    if (p.slip && !this.ents.some((e) => e instanceof Boomerang)) {
      p.shootT = 10;
      this.ents.push(new Boomerang(p));
      sfx('whiff');
      return;
    }
    p.punchT = 15;
    const reach = { x: p.dir > 0 ? p.x + p.w - 2 : p.x - 18, y: p.y + 2, w: 20, h: p.h - 4 };
    const foe = this.ents.find((e) => e.foe && !e.out && overlap(reach, e));
    const crates = [];
    for (let ty = Math.floor(reach.y / TILE); ty <= Math.floor((reach.y + reach.h) / TILE); ty++)
      for (let tx = Math.floor(reach.x / TILE); tx <= Math.floor((reach.x + reach.w - 1) / TILE); tx++) if (this.tile(tx, ty) === 'X') crates.push([tx, ty]);
    const thing = this.ents.find((e) => e.onShot && overlap(reach, e));
    if (thing) thing.onShot(this, true);
    if (this.boss && overlap(reach, this.boss)) this.boss.hitBy(this, 'punch');
    if (!foe && !crates.length) sfx('whiff');
    else {
      this.stop = 3;
      this.rumble(3);
      sfx('punch');
      if (foe) foe.knock(this, p.dir);
      for (const [tx, ty] of crates) this.breakCrate(tx, ty);
    }
  }
  playerShoot(p) {
    if (p.cd > 0 || p.low) return;
    p.shootT = 12;
    // Топка на Фреон наблизо се връща директно
    const ball = this.ents.find((e) => (e.kind === 'ice' || e.kind === 'acbox' || e.kind === 'goldBall') && !e.back && Math.hypot(e.x + 4 - p.cx, e.y - p.y - 10) < 36);
    if (ball) ball.onShot(this, p.hotMode, p.dir);
    p.cd = 20;
    if (p.ground) p.vx -= p.dir * 0.3;
    this.ents.push(new Shot(p.cx + p.dir * 12, p.y + 9, p.dir, p.hotMode));
    sfx(p.hotMode ? 'hot' : 'cold');
  }
  breakCrate(tx, ty) {
    this.setTile(tx, ty, '.');
    const x = tx * TILE + 8, y = ty * TILE + 8, id = `X${tx},${ty}`;
    this.puff(x, y, 12, ['#c98f4e', '#8f5a2c', '#e6b878'], { sp: 2, up: 1, g: 0.16, life: 34, wide: 12 });
    sfx('crate');
    if (!this.run.taken.has(id)) {
      this.run.taken.add(id);
      this.addCoins(2, x, y);
    }
  }
  bonk(p) {
    for (const x of [p.x + 1, p.x + p.w - 2]) {
      const tx = Math.floor(x / TILE), ty = Math.floor((p.y - 1) / TILE);
      if (this.tile(tx, ty) === 'X') this.breakCrate(tx, ty);
    }
  }
  addCoins(n, x, y) {
    const before = Math.floor(this.run.coins / 100);
    this.run.coins += n;
    this.pop('+' + n, x, y - 8, '#ffe36b');
    sfx('coin');
    if (Math.floor(this.run.coins / 100) > before) {
      this.run.lives++;
      sfx('life');
      this.pop('+1 ЖИВОТ', x, y - 20, '#8dff9a');
    }
  }
  freezeWater(tx, ty) {
    let hit = false;
    for (let x = tx - 1; x <= tx + 1; x++) {
      if (this.tile(x, ty) === 'F') {
        const t = this.timers.find((q) => q.tx === x && q.ty === ty);
        if (t) t.t = 420;
      }
      const was = this.tile(x, ty);
      if (!WATER.has(was) || WATER.has(this.tile(x, ty - 1))) continue;
      this.setTile(x, ty, 'F');
      this.timers.push({ tx: x, ty, t: 420, was });
      this.puff(x * TILE + 8, ty * TILE, 5, ['#ffffff', '#c8f2ff'], { up: 0.5, wide: 14 });
      hit = true;
    }
    if (hit) sfx('freeze');
  }
  meltIce(tx, ty) {
    if (this.tile(tx, ty) !== 'I') return;
    this.setTile(tx, ty, '.');
    this.puff(tx * TILE + 8, ty * TILE + 8, 10, ['#ffffff', '#c8f2ff', '#7fd0f5'], { sp: 1.2, up: 0.8, g: 0.1, wide: 14, life: 34 });
    for (const [dx, dy] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) if (this.tile(tx + dx, ty + dy) === 'I') this.timers.push({ melt: true, tx: tx + dx, ty: ty + dy, t: 6 });
  }

  hurtPlayer(fromX, always = false) {
    const p = this.player;
    if ((p.inv > 0 && !always) || p.won || (p.star > 0 && !always) || p.ride || this.state !== 'play' || this.god) return false;
    p.hp--;
    p.inv = 100;
    p.hurtT = 22;
    if (p.low) p.setLow(this, false);
    p.sliding = false;
    p.springy = p.rising = false;
    p.vx = (p.cx < fromX ? -1 : 1) * 1.9;
    p.vy = -2.8;
    p.ground = false;
    this.stop = 5;
    this.rumble(5);
    sfx('hurt');
    this.puff(p.cx, p.y + 10, 8, ['#fff', '#ffd23c'], { sp: 2, life: 18 });
    if (p.hp <= 0) this.lose('hit');
    return true;
  }
  lose(why) {
    if (this.state !== 'play') return;
    this.state = 'lost';
    this.why = why;
    this.stateT = 0;
    this.player.dead = true;
    this.run.deaths++;
    this.run.lives--;
    save.stats.deaths++;
    sfx('die');
  }
  win() {
    if (this.state !== 'play') return;
    this.state = 'won';
    this.stateT = 0;
    this.player.won = true;
  }

  // --- стъпка
  update(inp) {
    this.stateT++;
    this.held = !!inp.down.jump || !!inp.tap;
    if (this.stop > 0) {
      // Натискане по време на кратката пауза при удар не се губи
      this.stop--;
      if (inp.pressed.jump) this.player.buffer = 10;
      for (const k of ['shoot', 'hit', 'mode']) if (inp.pressed[k]) (this.late ??= {})[k] = true;
      return;
    }
    if (this.late) {
      inp = { ...inp, pressed: { ...inp.pressed, ...this.late } };
      this.late = null;
    }
    this.t++;
    const p = this.player;
    if (this.state === 'play') this.run.time++;
    if (this.state === 'lost') {
      p.animT++;
      p.anim = this.why === 'heat' ? 'rage' : 'hurt';
      if (this.why === 'heat') {
        if (this.t % 3 === 0) this.puff(p.cx + (Math.random() < 0.5 ? -8 : 8), p.y + 2, 1, ['#fff', '#dfe6f2'], { sp: 0.3, up: 1.2, g: -0.02, size: 3, life: 26 });
      } else if (this.stateT > 12) {
        p.vy = this.stateT === 13 ? -5 : p.vy + 0.25;
        p.y += p.vy;
      }
    } else {
      this.stepPlayer(p, this.state === 'won' || this.freezeInput ? { down: {}, pressed: {} } : inp);
      if (this.state === 'play') this.hazards(p);
      if (this.state === 'play') this.updateHeat(p);
      if (p.y > this.ph + 24 || p.y < -90) {
        if (this.god || (this.hurtPlayer(p.cx, true) && this.state === 'play')) {
          this.rescue(p);
        }
      }
    }
    if (this.angry > 0) this.angry--;
    this.live.clear();
    for (const f of this.floods) if (f.open && f.y > f.to) f.y -= 0.5;
    for (const s of this.slicks) s.t--;
    this.slicks = this.slicks.filter((s) => s.t > 0);
    if (this.boss) this.boss.update(this);
    for (const e of [...this.ents]) e.update(this);
    this.ents = this.ents.filter((e) => !e.gone);
    for (const q of [...this.timers]) {
      q.t--;
      if (q.t > 0) continue;
      if (q.melt) this.meltIce(q.tx, q.ty);
      else {
        this.setTile(q.tx, q.ty, q.was);
        this.puff(q.tx * TILE + 8, q.ty * TILE, 4, ['#fff', '#c8f2ff']);
      }
    }
    this.timers = this.timers.filter((q) => q.t > 0);
    for (const q of this.parts) {
      q.x += q.vx;
      q.y += q.vy;
      q.vy += q.g;
      q.life--;
    }
    this.parts = this.parts.filter((q) => q.life > 0);
    for (const q of this.pops) q.t++;
    this.pops = this.pops.filter((q) => q.t < 50);
    if (this.shake > 0) this.shake = Math.max(0, this.shake - 0.4);
    if (this.state !== 'lost') this.moveCamera();
  }

  // Връща Стоян на последното сигурно място
  rescue(p) {
    p.vx = p.vy = p.hurtT = 0;
    p.ride = null;
    if (p.low) p.setLow(this, false);
    p.x = p.safeX;
    p.y = p.safeY;
    const lost = this.def.scroll && p.x < this.cam.x + 24;
    if (!lost && !this.solidRect(p.x, p.y, p.w, p.h) && (p.flip || this.def.scroll || this.solidRect(p.x, p.y + p.h, p.w, 1))) return;
    // Автоматично превъртане или рухнал под: търсим здрав покрив на екрана
    for (let tx = Math.floor((this.cam.x + 90) / TILE); tx < Math.floor((this.cam.x + VW) / TILE); tx++)
      for (let ty = 3; ty < this.th; ty++)
        if (SOLID.has(this.tile(tx, ty)) && !this.solidRect(tx * TILE + 2, ty * TILE - 30, 12, 30) && ty < 14) {
          p.x = tx * TILE + 2;
          p.y = ty * TILE - 28;
          return;
        }
  }
  hazards(p) {
    const cx = p.cx, mid = p.y + p.h / 2;
    for (const [x, y] of [[p.x + 2, p.bottom - 3], [p.x + p.w - 3, p.bottom - 3], [cx, mid], [cx, p.y + 3]]) {
      const tx = Math.floor(x / TILE), ty = Math.floor(y / TILE), ch = this.tile(tx, ty);
      if (ch === '*' || ch === 'W') {
        if (this.hurtPlayer(cx + p.dir) && ch === 'W') p.vy = -5.4, sfx('zap');
        break;
      }
    }
    if (p.ground && this.live.size) {
      const ty = Math.floor(p.bottom / TILE);
      for (const x of [p.x + 1, p.x + p.w - 2]) if (this.live.has(ty * this.tw + Math.floor(x / TILE)) && this.hurtPlayer(cx + p.dir)) sfx('zap');
    }
    if (this.def.lava) {
      const gap = this.lava - this.cam.y - VH;
      if (!p.won) this.lava = Math.max(this.def.lavaTop * TILE, this.lava - this.def.lava * (gap > 30 ? 4 : 1));
      if (p.bottom > this.lava + 8 && p.vy > -2) {
        this.hurtPlayer(cx + p.dir);
        p.hurtT = 0;
        p.spring(8.2);
        this.puff(cx, this.lava, 16, ['#e8432f', '#ff8a5a', '#a8201c'], { sp: 2, up: 2, g: 0.15, wide: 14 });
        sfx('splash');
      }
    }
    if (this.def.scroll) {
      this.cam.x = Math.min(this.pw - VW, this.cam.x + this.def.scroll);
      const left = this.cam.x + 4;
      if (p.x < left) moveX(this, p, left - p.x);
      if (p.x < this.cam.x - 12 && (this.god || this.hurtPlayer(cx + 9, true))) {
        p.safeX = -999;
        if (this.state === 'play') this.rescue(p);
      }
      if (p.x > this.cam.x + VW - 18) p.x = Math.floor(this.cam.x) + VW - 18;
    }
  }

  updateHeat(p) {
    if (this.freezeInput) return; // докато си говорят, жегата чака
    const cool = this.ents.reduce((m, e) => Math.max(m, e.cools ? e.cools(p) : 0), p.swimming ? 0.6 : this.shaded(p) ? 0.22 : 0);
    const before = p.heat;
    const rate = 100 / (this.def.heatSeconds * 60);
    p.heat = clamp(p.heat + (cool ? -cool : rate), 0, 100);
    p.cooling = cool > 0 && before > 1;
    if (before < 80 && p.heat >= 80) {
      this.pop('ПРЕГРЯВАМ!', p.cx, p.y - 8, '#ff7a4a');
      sfx('grumble');
    }
    if (p.heat > 80 && this.t % 70 === 0) sfx('warn');
    if (p.heat > 60 && this.t % Math.round(26 - (p.heat - 60) * 0.5) === 0)
      for (const s of [-8, 8]) this.puff(p.cx + s, p.y + 6, 1, ['#fff', '#e4e9f2'], { sp: 0.2, up: 0.7, g: -0.01, size: 2 });
    if (p.cooling && this.t % 9 === 0) this.puff(p.cx, p.y + 8, 1, ['#bff1ff', '#fff'], { sp: 0.6, up: 0.4, g: 0, wide: 18 });
    if (p.heat >= 100 && !this.god) {
      this.rumble(6);
      this.lose('heat');
    }
  }

  camTarget() {
    const p = this.player;
    return [this.def.scroll ? this.cam.x : this.boss && this.boss.lockCam ? this.boss.x0 : clamp(p.cx + this.cam.look - VW / 2, 0, Math.max(0, this.pw - VW)), clamp(p.flip ? p.y - VH * 0.24 : p.bottom - VH * 0.76, 0, this.ph - VH)];
  }
  snapCamera() {
    [this.cam.x, this.cam.y] = this.camTarget();
  }
  moveCamera() {
    const p = this.player, c = this.cam;
    c.look = lerp(c.look, p.dir * 26 + p.vx * 10, 0.035);
    const [x, y] = this.camTarget();
    c.x = lerp(c.x, x, 0.16);
    const off = Math.abs(y - c.y);
    // По време на обикновен скок камерата почти не мърда
    c.y = lerp(c.y, y, p.springy || p.y - c.y < 40 ? 0.2 : p.ground ? 0.12 : off > 46 || p.vy > 3 ? 0.14 : 0.025);
  }

  // --- рисуване
  render(g) {
    const sh = this.shake > 0 && save.settings.shake ? this.shake : 0;
    const cx = Math.round(this.cam.x + (sh ? (Math.random() - 0.5) * sh * 1.6 : 0)), cy = Math.round(this.cam.y + (sh ? (Math.random() - 0.5) * sh * 1.6 : 0));
    drawBackground(g, this.def.theme, cx, cy, this.t);
    g.save();
    g.translate(-cx, -cy);
    const x0 = Math.floor(cx / TILE), y0 = Math.floor(cy / TILE);
    const each = (f) => {
      for (let ty = y0; ty <= y0 + 12; ty++) for (let tx = x0; tx <= x0 + 21; tx++) if (tx >= 0 && ty >= 0 && tx < this.tw && ty < this.th) f(tx, ty);
    };
    each((tx, ty) => {
      if (this.back[ty * this.tw + tx]) drawTile(g, this, ':', tx, ty);
      else if (ty >= this.gr && !this.def.noPit && !SOLID.has(this.tile(tx, ty))) drawTile(g, this, 'pit', tx, ty);
    });
    const seen = this.ents.filter((e) => e.x < cx + VW + 80 && e.x + e.w > cx - 80);
    for (const e of seen) if (e.layer === 0) e.draw(g, this);
    each((tx, ty) => {
      const ch = this.tile(tx, ty), raw = this.tiles[ty * this.tw + tx];
      if (raw === '4' || raw === '5') drawDisco(g, this, raw, tx, ty, ch === raw, BEAT);
      else if (ch !== '.' && !WATER.has(ch)) drawTile(g, this, ch, tx, ty);
    });
    for (const s of this.slicks) {
      g.fillStyle = s.t < 60 && s.t % 10 < 5 ? '#ff8a5a' : '#d8321c';
      g.fillRect(s.x, s.y - 1, s.w, 2);
      g.fillRect(s.x + 3, s.y - 2, s.w - 6, 1);
    }
    if (this.boss) this.boss.draw(g, this);
    for (const e of seen) if (!e.layer && e.layer !== 0) e.draw(g, this);
    this.drawPlayer(g);
    each((tx, ty) => {
      const ch = this.tile(tx, ty);
      if (WATER.has(ch)) drawTile(g, this, ch, tx, ty);
    });
    for (const f of this.floods) drawFlood(g, this, f, cx, cy);
    if (this.def.lava) drawSauce(g, this, cx, cy);
    for (const q of this.timers) {
      if (!q.melt && q.t < 110 && q.t % 14 < 7) {
        g.fillStyle = '#ffffff70';
        g.fillRect(q.tx * TILE, q.ty * TILE, TILE, TILE);
      }
    }
    for (const q of this.parts) {
      g.fillStyle = q.c;
      const s = q.life < 7 ? 1 : q.size;
      g.fillRect(Math.round(q.x), Math.round(q.y), s, s);
    }
    for (const e of seen) if (e.drawTop) e.drawTop(g, this);
    for (const q of this.pops) drawText(g, q.text, q.x, q.y - q.t * 0.4, { color: q.color, outline: '#1a1020', align: 'center' });
    if (this.boxes) {
      g.fillStyle = '#ff206080';
      for (const e of [...seen, this.player]) g.fillRect(e.x, e.y, e.w, e.h);
    }
    g.restore();
    if (this.boss) this.boss.drawOver(g, this, cx, cy);
  }
  drawPlayer(g) {
    const p = this.player;
    if (p.inv > 0 && p.inv % 6 < 3 && this.state === 'play' && !p.hurtT && !p.star) return;
    const heat = this.why === 'heat' ? HEAT_STEPS - 1 : clamp(Math.floor((p.heat - 35) / 13), 0, HEAT_STEPS - 1);
    drawStoyan(g, p.anim, p.animT, p.cx, p.bottom, { dir: p.dir, heat, hot: p.hotMode, sx: p.sx, sy: p.sy, flip: p.flip, h: p.h });
    if (p.star && this.t % 3 === 0) this.puff(p.cx, p.y + 14, 2, ['#ff8ab4', '#8ff0ff', '#ffe36b', '#fff'], { sp: 1, g: 0, wide: 22, life: 18 });
    if (p.gliding) g.drawImage(ART.fan(this.t % 3), Math.round(p.cx - 9), Math.round(p.y - 26));
  }
}

let vignetteCanvas = null;
// Червен ръб на екрана при прегряване
export function drawHeatVignette(g, k) {
  if (k <= 0) return;
  if (!vignetteCanvas) {
    const [c, q] = makeCanvas(VW, VH);
    for (let y = 0; y < VH; y += 2)
      for (let x = 0; x < VW; x += 2) {
        const d = Math.max(Math.abs(x - VW / 2) / (VW / 2), Math.abs(y - VH / 2) / (VH / 2));
        if (d > 0.72 && (d - 0.72) / 0.28 > (((x >> 1) * 7 + (y >> 1) * 11) % 13) / 13) {
          q.fillStyle = '#ff4a1c';
          q.fillRect(x, y, 2, 2);
        }
      }
    vignetteCanvas = c;
  }
  g.globalAlpha = clamp(k, 0, 1) * 0.55;
  g.drawImage(vignetteCanvas, 0, 0);
  g.globalAlpha = 1;
}
