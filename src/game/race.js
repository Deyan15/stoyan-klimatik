// Гонка с Голфа: псевдо-3D път, трафик, препятствия, Симон отпред. Мерки: метри и кадри.
import { VW, VH, clamp, lerp, approach, hash2 } from '../core/gfx.js';
import { sfx } from '../core/audio.js';
import { save } from '../core/save.js';
import { drawText } from '../core/font.js';
import { drawBackground } from '../art/backgrounds.js';
import { golfRear, jeepRear, truckRear, trafficRear, thugRear, tramRear, billboard, roadBlock, roadTree, roadLamp, roadPine, roadThing } from '../art/cars.js';
import { speech } from './entities.js';
import { input } from '../core/input.js';

const SEG = 5, VIEW = 34, FOCAL = 160, HOR = 76, CAM_Y = 3.3, HALF = 7, CAR_Z = 7;
export const TOP = 0.78, BOOST = 1.08;
const LANES = [-0.66, 0, 0.66];
// Вид: [половин ширина спрямо пътя, ширина в метри, какво прави при удар]
const KINDS = {
  hole: [0.17, 2.6, 'hole'], slick: [0.19, 3, 'slick'], cone: [0.07, 0.9, 'cone'], works: [0.27, 3.9, 'solid'], box: [0.1, 1.5, 'solid'], ac: [0.12, 1.9, 'solid'], tire: [0.1, 1.4, 'solid'], papers: [0.14, 2, 'papers'],
  car: [0.14, 2.2, 'car'], front: [0.14, 2.2, 'car'], tram: [0.19, 2.9, 'car'], thug: [0.15, 2.3, 'thug'], granny: [0.07, 1.4, 'granny'],
  coin: [0.12, 0.8, 'coin'], nitro: [0.14, 0.9, 'nitro'], wrench: [0.14, 1, 'wrench'], part: [0.15, 1.2, 'part'], ramp: [0.3, 4.6, 'ramp'], radar: [9, 1.7, 'radar'],
};
const SHOUT = ['НЕ СТИГАШ ДО МЕН!', 'ВЗЕМИ СИ ВЕТРИЛО!', 'ЕТО ТИ КЛИМАТИК!', 'ТОПЛО ЛИ ТИ Е?', 'ТОЗИ ГОЛФ ЩЕ СЕ РАЗПАДНЕ!'];
const GRANNY_ROAD = ['ГЛЕДАЙ КЪДЕ КАРАШ!', 'ПЕШЕХОДНА Е, БЕ!', 'НОМЕРА ТИ ЗАПИСАХ!'];

export class Race {
  constructor(def, run) {
    this.def = def;
    this.run = run;
    const D = (this.D = def.drive);
    this.night = !!D.night;
    this.anna = !!D.truck;
    Object.assign(this, { t: 0, state: 'play', stateT: 0, why: '', objs: [], parts: [], pops: [], shots: [], flying: [], shake: 0, heading: 0, papers: 0, flash: 0, sayT: 0, combo: 0 });
    // Това очаква рамката на нивата от всеки свят
    this.player = { cx: 160, y: 118, heat: 0, hotMode: false };
    const c = run.check || { pos: 0 };
    this.pos = c.pos;
    this.car = { x: 0, sx: 0, v: c.pos ? 0.4 : 0, hp: 5, nitro: 40, spin: 0, y: 0, vy: 0, inv: 60, boost: false, drift: 0 };
    this.foe = { z: c.pos + (D.truck ? 75 : 48), x: 0, v: 0.5, hp: c.hp ?? D.truck, hurt: 0, throwT: 150 };
    this.maxHp = D.truck;
    // Пътят: [дължина в отсечки, завой, наклон, вид]
    this.segs = [];
    for (const [n, curve = 0, hill = 0, kind = ''] of D.track)
      for (let i = 0; i < n; i++) {
        const k = Math.sin((i / n) * Math.PI) ** 0.7;
        this.segs.push({ curve: curve * k, dy: hill * Math.sin((i / n) * Math.PI * 2), kind });
      }
    let y = 0;
    for (const s of this.segs) { s.y = y; y += s.dy; }
    this.lap = this.segs.length;
    this.rise = y;
    this.nextAt = Math.max(110, c.pos + 90);
    this.seed = Math.floor(c.pos) + def.id * 7;
    this.n = Math.floor(c.pos / 50);
    for (const [i, m] of (D.parts || []).entries()) if (!run.parts[i]) this.objs.push({ kind: 'part', n: i, z: m[0], x: m[1] });
    this.gapAt = null;
  }
  get gap() { return this.foe.z - this.pos - CAR_Z; }
  get carZ() { return this.pos + CAR_Z; }
  seg(z) { return this.segs[((Math.floor(z / SEG) % this.lap) + this.lap) % this.lap]; }
  roadY(z) {
    const i = Math.floor(z / SEG), a = this.segs[((i % this.lap) + this.lap) % this.lap];
    return a.y + a.dy * (z / SEG - i);
  }
  rnd() { return hash2(++this.seed, 77); }
  pop(text, x = 160, y = 96, color = '#ffe36b') { if (this.pops.length > 2) this.pops.shift(); for (const q of this.pops) if (Math.abs(q.y - q.t * 0.4 - y) < 10) q.y -= 11; this.pops.push({ text, x, y, color, t: 0 }); }
  puff(x, y, n, colors, sp = 1.5, size = 2) { for (let i = 0; i < n && this.parts.length < 160; i++) this.parts.push({ x: x + (Math.random() - 0.5) * 10, y, vx: (Math.random() - 0.5) * sp * 2, vy: -Math.random() * sp, life: 14 + Math.random() * 16, size, c: colors[(Math.random() * colors.length) | 0] }); }
  bump(v) { if (save.settings.shake) this.shake = Math.max(this.shake, v); }

  // --- препятствия: на всеки 45-60 метра по една картинка, винаги с поне една свободна лента
  spawn() {
    while (this.nextAt < this.pos + VIEW * SEG) {
      const z = this.nextAt, n = this.n++, plan = this.D.plan, what = plan[n % plan.length], a = Math.floor(this.rnd() * 3), b = (a + 1 + Math.floor(this.rnd() * 2)) % 3, c = 3 - a - b, add = (kind, lane, dz = 0, more) => this.objs.push({ kind, z: z + dz, x: LANES[lane], t: Math.floor(this.rnd() * 60), n, ...more });
      let step = 52 - Math.min(10, n * 0.15);
      const coins = (lane, k = 4) => { for (let i = 0; i < k; i++) add('coin', lane, i * 5); };
      // Нищо не се слага върху дупка в пътя или върху рампата
      if ([-30, -10, 0, 20, 40].some((d) => ['gap', 'lip'].includes(this.seg(z + d).kind)) && what !== 'gap') { this.nextAt += 40; continue; }
      if (what === 'holes') { add('hole', a); add('hole', b, 9); coins(c); }
      else if (what === 'cones') { for (let i = 0; i < 4; i++) add('cone', a, i * 4, { x: LANES[a] + 0.24 }); add('works', a, 18); coins(b); }
      else if (what === 'works2') { add('works', a); add('works', b); coins(c, 5); }
      else if (what === 'cars') { add('car', a, 0, { v: 0.36 }); add('car', b, 26, { v: 0.4 }); add('nitro', c, 12); }
      else if (what === 'front') { add('front', 0, 60, { v: -0.24 }); add('car', 2, 0, { v: 0.4 }); coins(1); this.warn = 'НАСРЕЩНО!'; }
      else if (what === 'tram') { add('tram', 1, 10, { v: 0.3 }); add('hole', a === 1 ? 0 : a, 34); coins(a === 1 ? 2 : 2 - a, 3); }
      else if (what === 'zebra') { add('granny', 0, 24, { x: -0.8, vx: 0.0085 }); if (n > 12) add('granny', 0, 25, { x: 0.8, vx: -0.007 }); this.objs.push({ kind: 'zebra', z: z + 24, x: 0 }); this.warn = 'БАБИ НА ПЪТЯ! СПРИ!'; step += 26; }
      else if (what === 'fix') { add('wrench', a); add('hole', b); add('hole', c); }
      else if (what === 'slick') { add('slick', a); add('cone', b, 6); add('nitro', c); }
      else if (what === 'thug') { this.objs.push({ kind: 'thug', z: this.pos - 6, x: this.car.x > 0 ? -0.66 : 0.66, v: this.car.v + 0.12, t: 0, n }); this.pop('ОХРАНАТА НА СИМОН!', 160, 60, '#ff7a4a'); sfx('honk'); }
      else if (what === 'radar') { add('radar', 0, 40, { x: 1.18 }); this.warn = 'РАДАР! ПОД 100!'; coins(b, 5); step += 20; }
      else if (what === 'trucks') { add('tram', a, 0, { v: 0.42, truck: true }); add('car', b, 14, { v: 0.45 }); coins(c, 5); }
      if (this.warn) { this.warnText = this.warn; this.warnT = 100; this.warn = ''; sfx('warn'); }
      this.nextAt += step;
    }
    // Скъсаната магистрала: рампа преди всяка дупка в пътя
    const far = Math.floor((this.pos + VIEW * SEG) / SEG);
    if (this.lastFar === undefined) this.lastFar = Math.floor(this.pos / SEG) + 6;
    for (; this.lastFar < far; this.lastFar++) if (this.seg(this.lastFar * SEG).kind === 'lip' && this.seg(this.lastFar * SEG - SEG).kind !== 'lip') {
      for (const l of LANES) this.objs.push({ kind: 'ramp', z: this.lastFar * SEG + 6, x: l, t: 0 });
      this.warnText = 'НЯМА ПЪТ! ДАЙ ГАЗ!';
      this.warnT = 120;
      sfx('warn');
    }
  }

  hurt(slow, text) {
    const c = this.car;
    c.v *= slow;
    if (c.inv > 0 || this.god) return;
    c.hp--;
    c.inv = 80;
    c.boost = false;
    this.bump(9);
    sfx('crash');
    this.puff(160, 146, 16, ['#ffe36b', '#ff9d3c', '#ffffff'], 2.5);
    if (text) this.pop(text, 160, 92, '#ff7a4a');
    if (c.hp <= 0) this.lose('crash');
  }
  lose(why) {
    if (this.state !== 'play') return;
    Object.assign(this, { state: 'lost', why, stateT: 0 });
    this.run.deaths++;
    this.run.lives--;
    save.stats.deaths++;
    sfx('die');
  }
  win() {
    if (this.state !== 'play') return;
    this.state = 'won';
    this.stateT = 0;
  }
  coin(n) {
    const was = Math.floor(this.run.coins / 100);
    this.run.coins += n;
    sfx('coin');
    if (Math.floor(this.run.coins / 100) > was) { this.run.lives++; this.pop('+1 ЖИВОТ', 160, 80, '#8dff9a'); sfx('life'); }
  }

  update(inp) {
    this.t++;
    this.stateT++;
    const c = this.car, d = this.state === 'play' ? inp.down : {}, pr = this.state === 'play' ? inp.pressed : {};
    if (this.state === 'play') this.run.time++;
    for (const k of ['shake', 'papers', 'flash', 'sayT', 'warnT']) if (this[k] > 0) this[k] -= k === 'shake' ? 0.5 : 1;
    if (c.inv > 0) c.inv--;
    if (this.state !== 'won') this.spawn();

    // Газ, спирачка, нитро
    const air = c.y > 0, here = this.seg(this.carZ), off = Math.abs(c.x) > 1.02;
    if (d.jump && c.nitro > 0 && c.v > 0.25 && !c.spin) {
      if (!c.boost) { sfx('hot'); this.bump(4); }
      c.boost = true;
      c.nitro = Math.max(0, c.nitro - 0.55);
    } else c.boost = false;
    const top = c.boost ? BOOST : off ? 0.32 : TOP;
    this.braking = !!d.down;
    if (this.state === 'lost' || this.state === 'won') c.v = approach(c.v, this.state === 'won' ? 0.5 : 0, 0.008);
    else if (d.down && !air) c.v = approach(c.v, 0, Math.abs(c.sx) > 0.5 && c.v > 0.4 ? 0.005 : 0.018);
    else if (c.boost) c.v = approach(c.v, top, 0.014);
    else if (d.up || c.v > top) c.v = approach(c.v, top, c.v > top ? (off ? 0.022 : 0.006) : 0.0095 * (1.15 - c.v / TOP * 0.6));
    else c.v = approach(c.v, 0, 0.0035);

    // Волан
    const want = c.spin ? Math.sin(c.spin * 0.4) : inp.wheel || (d.right ? 1 : 0) - (d.left ? 1 : 0);
    c.sx = approach(c.sx, this.state === 'play' ? want : 0, 0.11);
    const k = Math.min(1, c.v / 0.5), drifting = d.down && Math.abs(c.sx) > 0.5 && c.v > 0.4 && !air && !off;
    c.x += c.sx * 0.0265 * k * (air ? 0.4 : drifting ? 1.35 : 1);
    c.x -= here.curve * c.v * c.v * 0.0135 * (drifting ? 0.5 : 1);
    c.x = clamp(c.x, -1.45, 1.45);
    if (c.spin > 0) c.spin--;
    if (drifting) {
      c.nitro = Math.min(100, c.nitro + 0.7);
      if (++c.drift === 26) { this.pop('ДРИФТ! +НИТРО', 160, 110, '#8ff0ff'); sfx('slide'); }
      if (this.t % 2) this.puff(160 + (Math.random() < 0.5 ? -18 : 18), 158, 2, ['#ffffff', '#c4ccda'], 1, 3);
    } else c.drift = 0;
    if (off && c.v > 0.15 && !air) { this.bump(2); if (this.t % 3 === 0) this.puff(160, 158, 2, ['#c8a468', '#a88458'], 1.4); }
    this.pos += c.v;
    this.heading += here.curve * c.v * 3.2;
    if (c.boost && this.t % 2) this.puff(148 + Math.random() * 6, 157, 1, ['#8ff0ff', '#ffffff', '#4b8ae8'], 1.6, 3);

    // Полет през скъсаната магистрала
    if (air) {
      c.vy -= 0.0085;
      c.y = Math.max(0, c.y + c.vy);
      if (!c.y) { this.bump(6); sfx('land'); this.puff(160, 158, 12, ['#ffffff', '#c8a468'], 2); if (this.jumped) this.pop('ЛЕТЯЩ ГОЛФ!', 160, 96, '#8ff0ff'); this.jumped = false; }
    }
    if (here.kind === 'gap' && c.y <= 0 && this.state === 'play') {
      this.hurt(1, 'ПРОПАДНА!');
      let z = this.carZ;
      while (this.seg(z).kind === 'gap') z += SEG;
      this.pos = z + 4 - CAR_Z;
      c.v = 0.45;
    }
    this.moveFoe();
    this.moveObjs();
    if (this.anna) this.annaThrows(pr);
    this.checkRun();
    for (const q of this.parts) { q.x += q.vx; q.y += q.vy; q.vy += 0.08; q.life--; }
    this.parts = this.parts.filter((q) => q.life > 0);
    for (const q of this.pops) q.t++;
    this.pops = this.pops.filter((q) => q.t < 60);
  }

  moveFoe() {
    const f = this.foe, g = this.gap, D = this.D, c = this.car;
    // Далеч напред забавя, близо до Голфа бяга
    const base = g < 16 ? Math.max(0.84, c.v + 0.02) : g < 28 ? 0.8 : g < 55 ? 0.71 : g < 110 ? 0.63 : 0.56;
    f.v = approach(f.v, this.state === 'won' ? 0.95 : f.flee > 0 ? Math.max(1, c.v + 0.12) : base * (this.pos < 60 ? 0.8 : 1), 0.012);
    if (this.state !== 'lost') f.z += f.v;
    if (this.state === 'play') f.z = Math.max(f.z, this.carZ + 9);
    if (f.hurt > 0) f.hurt--;
    if (f.flee > 0) f.flee--;
    f.x = approach(f.x, Math.sin(this.t * 0.013) * 0.5 + Math.sin(this.t * 0.031) * 0.18, 0.012);
    if (this.state === 'play' && --f.throwT <= 0 && g > 14 && g < 110) {
      const kinds = D.throws, kind = kinds[Math.floor(this.rnd() * kinds.length)];
      f.throwT = 84 + this.rnd() * 60 - Math.min(20, this.pos / 180);
      f.arm = 26;
      this.flying.push({ kind, t: 0, T: 40, x0: f.x, x1: clamp(c.x + (this.rnd() - 0.5) * 0.5, -0.8, 0.8), z0: f.z, z1: f.z + f.v * 14 - 6 });
      if (this.rnd() < 0.4) { this.say = SHOUT[Math.floor(this.rnd() * SHOUT.length)]; this.sayT = 90; }
      sfx('whiff');
    }
    if (f.arm > 0) f.arm--;
    for (const q of this.flying) {
      q.t++;
      if (q.t >= q.T) { this.objs.push({ kind: q.kind, z: q.z1, x: q.x1, t: 0, thrown: true }); if (q.kind !== 'papers') sfx('land'); }
    }
    this.flying = this.flying.filter((q) => q.t < q.T);
  }

  moveObjs() {
    const c = this.car, z = this.carZ;
    for (const o of this.objs) {
      o.t++;
      if (o.v) o.z += o.v;
      if (o.vx) { o.x += o.vx; if (Math.abs(o.x) > 1.12) o.vx = 0; }
      if (o.fly) { o.fx += o.fvx; o.fy += o.fvy; o.fvy += 0.3; if (++o.fly > 50) o.gone = true; continue; }
      if (o.kind === 'thug') this.thug(o);
      if (o.z < this.pos - 14 || o.done || this.state !== 'play') { if (o.z < this.pos - 14) o.gone = true; continue; }
      const K = KINDS[o.kind];
      if (!K) continue;
      const near = Math.abs(o.z - z) < (o.v ? 3.2 : 1.6 + c.v), dx = Math.abs(o.x - c.x), hit = near && dx < K[0] + 0.12;
      // Разминаване на косъм пълни нитрото
      if (['car', 'solid'].includes(K[2]) && near && !hit && dx < K[0] + 0.3 && !o.close && c.v > 0.5) { o.close = true; c.nitro = Math.min(100, c.nitro + 14); this.pop('НА КОСЪМ! +НИТРО', 160, 104, '#8ff0ff'); }
      if (hit && (c.y < 0.7 || K[2] === 'radar')) this.touch(o, K[2]);
    }
    this.objs = this.objs.filter((o) => !o.gone);
  }
  toss(o, dir = Math.sign(o.x - this.car.x) || 1) { Object.assign(o, { fly: 1, fx: 0, fy: 0, fvx: dir * (3 + Math.random() * 3), fvy: -5 - Math.random() * 2 }); }
  touch(o, act) {
    const c = this.car;
    if (act === 'coin') { o.gone = true; this.coin(1); }
    else if (act === 'nitro') { o.gone = true; c.nitro = Math.min(100, c.nitro + 45); this.pop('НИТРО!', 160, 104, '#8ff0ff'); sfx('power'); }
    else if (act === 'wrench') { o.gone = true; c.hp = Math.min(5, c.hp + 1); this.pop('КЛЮЧ 13! +РЕМОНТ', 160, 104, '#8dff9a'); sfx('check'); }
    else if (act === 'part') { o.gone = true; this.run.parts[o.n] = true; this.pop('ЧАСТ ЗА КЛИМАТИК!', 160, 100, '#8ff0ff'); sfx('part'); }
    else if (act === 'ramp') { if (c.y <= 0 && c.v > 0.3) { c.vy = 0.1 + c.v * 0.13; c.y = 0.01; this.jumped = true; sfx('boing'); } o.done = true; }
    else if (act === 'radar') {
      o.done = true;
      if (c.v * 216 > 100) { this.flash = 26; const n = Math.min(10, this.run.coins); this.run.coins -= n; this.pop(n ? `ЩРАК! ГЛОБА ${n} СТ.` : 'ЩРАК! УСМИХНИ СЕ!', 160, 90, '#ff7a4a'); sfx('mode'); }
      else { c.nitro = 100; this.pop('ПРИМЕРЕН ШОФЬОР! НИТРО 100%', 160, 90, '#8dff9a'); sfx('check'); }
    } else if (act === 'hole') { o.done = true; c.v *= 0.62; this.bump(7); this.pop('ДУПКА!', 160, 104, '#ffb35c'); sfx('land'); }
    else if (act === 'slick') { o.done = true; c.spin = 46; this.pop('ЛЮТЕНИЦА! ПЪРЗАЛЯ СЕ!', 160, 104, '#ff7a4a'); sfx('slide'); }
    else if (act === 'papers') { o.gone = true; this.papers = 130; this.pop('ФАКТУРИ ПО СТЪКЛОТО!', 160, 104, '#ffffff'); sfx('whiff'); }
    else if (act === 'cone') { this.toss(o); c.v *= 0.92; sfx('pop'); }
    else if (act === 'solid') { this.toss(o); if (c.boost) { this.pop('ПРЕЗ НЕГО!', 160, 104); sfx('crate'); this.bump(4); } else this.hurt(0.55, 'БАМ!'); }
    else if (act === 'granny') { o.done = true; o.vx = 0; o.say = 90; o.line = GRANNY_ROAD[o.n % 3]; this.hurt(0.05, 'БАСТУН ПО КАПАКА!'); }
    else if (act === 'car') {
      if (o.z > this.carZ - 1) { this.hurt(o.kind === 'front' ? 0.3 : 0.6, 'ЛАМАРИНИ!'); c.v = Math.min(c.v, Math.max(0.12, o.v * 0.8)); if (o.kind === 'front') this.toss(o); else o.z += 4; }
      c.x += (Math.sign(c.x - o.x) || 1) * 0.04;
    } else if (act === 'thug') {
      if (c.boost || Math.abs(c.sx) > 0.75 && Math.sign(o.x - c.x) === Math.sign(c.sx)) this.thugOut(o);
      else { this.hurt(0.8, 'БЛЪСНАХА ТЕ!'); c.x += (Math.sign(c.x - o.x) || 1) * 0.25; o.wait = 80; }
    }
  }
  thugOut(o) {
    this.toss(o);
    o.fvy = -7;
    this.pop('ДОВИЖДАНЕ!', 160, 90, '#8dff9a');
    this.coin(5);
    this.car.nitro = Math.min(100, this.car.nitro + 20);
    this.bump(6);
    sfx('stomp');
  }
  // Охраната се изравнява отстрани, мига и се блъска
  thug(o) {
    const c = this.car, dz = this.carZ - o.z;
    o.wait = Math.max(0, (o.wait ?? 60) - 1);
    if (o.t > 900 || this.gapAhead(o.z)) o.leave = true;
    o.v = o.leave ? 0.3 : clamp(c.v + dz * 0.02, 0, 1.12);
    if (o.leave) return;
    const side = Math.sign(o.x - c.x) || 1;
    if (o.wait > 0) o.x = approach(o.x, clamp(c.x + side * 0.52, -0.95, 0.95), 0.012);
    else if (Math.abs(dz) < 5) { o.x = approach(o.x, c.x, 0.014); if (o.wait === 0 && Math.abs(o.x - c.x) < 0.3) o.wait = 0; }
  }
  gapAhead(z) { return [0, 10, 20].some((k) => this.seg(z + k).kind === 'gap'); }

  // Анна мята чехли по камиона и по всичко пред Голфа
  annaThrows(pr) {
    const c = this.car;
    if (this.tossCd > 0) this.tossCd--;
    if (pr.hit || pr.shoot) {
      if (!(this.tossCd > 0)) { this.tossCd = 26; this.shots.push({ x: c.x, z: this.carZ + 2, t: 0 }); sfx('whiff'); }
    }
    for (const s of this.shots) {
      s.t++;
      s.z += Math.max(c.v, 0.3) + 1.25;
      const aim = this.objs.filter((o) => ['thug', 'box', 'ac', 'tire', 'works', 'cone'].includes(o.kind) && !o.fly && o.z > s.z - 4 && Math.abs(o.x - s.x) < 0.3).sort((a, b) => a.z - b.z)[0] || (Math.abs(this.foe.x - s.x) < 0.55 ? this.foe : null);
      if (aim) s.x = approach(s.x, aim.x, 0.02);
      const o = this.objs.find((q) => ['thug', 'box', 'ac', 'tire', 'works', 'cone'].includes(q.kind) && !q.fly && Math.abs(q.z - s.z) < 2.6 && Math.abs(q.x - s.x) < 0.24);
      if (o) { s.gone = true; if (o.kind === 'thug') this.thugOut(o); else { this.toss(o); sfx('crate'); } }
      else if (Math.abs(this.foe.z - s.z) < 3 && Math.abs(this.foe.x - s.x) < 0.3) { s.gone = true; this.truckHit(); }
      if (s.t > 44) s.gone = true;
    }
    this.shots = this.shots.filter((s) => !s.gone);
  }
  truckHit() {
    const f = this.foe;
    if (f.hurt > 0 || this.state !== 'play') return;
    f.hp--;
    f.hurt = 42;
    f.flee = 170;
    this.bump(3);
    sfx('punch');
    this.pop(f.hp > 0 ? ['ПРАВО В ЧЕЛОТО!', 'БРАВО, АННА!', 'ОЩЕ ЕДИН!'][f.hp % 3] : 'РАЗТОВАРЕН!', 160, 60, '#8dff9a');
    this.objs.push({ kind: 'ac', z: f.z - 6, x: clamp(f.x + (this.rnd() - 0.5) * 0.8, -0.8, 0.8), t: 0 });
    if (f.hp <= 0) { sfx('crash'); this.win(); }
    else if (f.hp % 3 === 0) { this.run.check = { pos: this.pos, hp: f.hp }; this.pop('КОНТРОЛНА ТОЧКА', 160, 110, '#bff1ff'); sfx('check'); }
  }
  checkRun() {
    if (this.state !== 'play') return;
    const D = this.D;
    if (this.gap > D.lose && !this.god) this.lose('gap');
    if (D.len) {
      if (this.pos >= D.len) return this.win();
      const q = Math.floor((this.pos / D.len) * 4), was = Math.floor(((this.run.check || { pos: 0 }).pos / D.len) * 4 + 0.001);
      if (q > was) { this.run.check = { pos: (q * D.len) / 4 }; this.pop('КОНТРОЛНА ТОЧКА', 160, 110, '#bff1ff'); sfx('check'); }
    }
  }

  // --- рисуване
  render(g) {
    const sh = save.settings.shake ? this.shake : 0, mx = Math.round((Math.random() - 0.5) * sh), my = Math.round((Math.random() - 0.5) * sh);
    const c = this.car, inside = this.seg(this.carZ).kind === 'tunnel', theme = this.night ? 'highway' : 'street';
    drawBackground(g, theme, this.heading * 4 + 4000, 66, this.t * 0.2);
    g.save();
    g.translate(mx, my);
    if (inside) {
      g.fillStyle = '#14121c';
      g.fillRect(-10, -10, VW + 20, HOR + 12);
    }
    // Проекция
    const z0 = this.pos, i0 = Math.floor(z0 / SEG), frac = z0 / SEG - i0, camY = this.roadY(z0) + CAM_Y, camX = c.x * HALF * 0.86;
    // Оста на пътя в началото на всяка отсечка. Тръгва от точното място на камерата, за да не подскача
    // завоят при смяна на отсечката, и е завъртяна така, че пътят да минава точно под Голфа
    const bend = (n) => this.seg((i0 + n) * SEG).curve * 0.62, xs = [(bend(0) * frac * frac) / 2];
    for (let n = 0, dx = -bend(0) * frac; n < VIEW; n++) { xs.push(xs[n] + dx + bend(n) / 2); dx += bend(n); }
    const u = CAR_Z / SEG, k0 = Math.floor(u + frac), lean = lerp(xs[k0], xs[k0 + 1], u + frac - k0) / u;
    for (let n = 0; n <= VIEW; n++) xs[n] -= lean * (n - frac);
    let maxy = VH + 8;
    const pts = [];
    const proj = (z, wx, wy) => { const s = FOCAL / Math.max(0.9, z); return [160 + (wx - camX) * s, HOR + (camY - wy) * s, s]; };
    const pal = this.night ? { grass: ['#182438', '#1c2a40'], road: ['#34343f', '#383844'], rim: ['#c8a020', '#3a3a48'], line: '#e8e8f0' } : { grass: ['#b8a078', '#c4ac84'], road: ['#5c5c68', '#62626e'], rim: ['#e8432f', '#f4f4f0'], line: '#f4f4f0' };
    let a = proj(-frac * SEG, xs[0], this.roadY(i0 * SEG));
    for (let n = 0; n < VIEW; n++) {
      const s = this.seg((i0 + n) * SEG), zz = (n + 1 - frac) * SEG;
      const b = proj(zz, xs[n + 1], s.y + s.dy);
      pts.push({ x: xs[n], clip: maxy });
      const y1 = Math.min(maxy, Math.ceil(a[1])), y2 = Math.ceil(b[1]), band = Math.floor((i0 + n) / 2) % 2, tun = s.kind === 'tunnel', gap = s.kind === 'gap';
      for (let y = y1 - 1; y >= y2; y--) {
        const k = clamp((a[1] - y) / (a[1] - b[1] || 1), 0, 1), cx = lerp(a[0], b[0], k), sc = 1 / lerp(1 / a[2], 1 / b[2], k), w = HALF * sc;
        g.fillStyle = tun ? (band ? '#242230' : '#2a2838') : pal.grass[band];
        g.fillRect(-10, y, VW + 20, 1);
        if (gap) { g.fillStyle = band ? '#0c0a14' : '#120f1c'; g.fillRect(cx - w * 1.3, y, w * 2.6, 1); continue; }
        g.fillStyle = s.kind === 'lip' ? '#ffd23c' : pal.rim[band];
        g.fillRect(cx - w * 1.08, y, w * 2.16, 1);
        g.fillStyle = pal.road[band];
        g.fillRect(cx - w, y, w * 2, 1);
        if (band) { g.fillStyle = pal.line; const lw = Math.max(1, w * 0.022); g.fillRect(cx - w * 0.33 - lw / 2, y, lw, 1); g.fillRect(cx + w * 0.33 - lw / 2, y, lw, 1); }
        if (tun && inside) { const up = HOR * 2 - y; if (up >= -10) { g.fillStyle = band ? '#1c1a26' : '#24222f'; g.fillRect(-10, up, VW + 20, 1); if (band) { g.fillStyle = '#ffdc8c'; g.fillRect(cx - w * 0.08, up, w * 0.16, 1); } } }
      }
      maxy = Math.min(maxy, y2);
      a = b;
    }
    // Всичко изправено: от далеч към близо
    const list = [], at = (z) => { const r = z - z0, f = r / SEG + frac, n = Math.floor(f); if (n < 0 || n >= pts.length - 1) return null; const p = pts[n], q = pts[n + 1]; return { rel: r, cx: lerp(p.x, q.x, f - n), y: this.roadY(z), clip: p.clip }; };
    const put = (img, z, off, metres, lift = 0, more) => list.push({ img, z, off, metres, lift, ...more });
    for (let n = 1; n < VIEW; n++) this.scenery(put, i0 + n);
    for (const o of this.objs) {
      if (o.kind === 'zebra') { list.push({ zebra: true, z: o.z, off: 0 }); continue; }
      const img = o.kind === 'car' ? trafficRear(o.n) : o.kind === 'front' ? trafficRear(o.n, true) : o.kind === 'tram' ? (o.truck ? truckRear(0, 0) : tramRear()) : o.kind === 'thug' ? thugRear(o.wait < 30 && o.t % 8 < 4 ? 1 : 0) : o.kind === 'part' ? roadThing('part' + o.n) : roadThing(o.kind, o.t);
      const lift = ['coin', 'nitro', 'wrench', 'part'].includes(o.kind) ? 0.5 + Math.sin(o.t * 0.1) * 0.12 : 0;
      put(img, o.z, o.x * HALF, o.truck ? 3 : KINDS[o.kind][1], lift, { o });
    }
    for (const s of this.shots) put(roadThing('slipper', s.t * 2), s.z, s.x * HALF, 0.9, 1 + Math.sin(Math.min(1, s.t / 40) * Math.PI) * 0.6);
    for (const q of this.flying) { const k = q.t / q.T; list.push({ mark: true, z: q.z1, off: q.x1 * HALF }); put(roadThing(q.kind, q.t), lerp(q.z0, q.z1, k), lerp(q.x0, q.x1, k) * HALF, KINDS[q.kind][1], 1.4 * (1 - k) + Math.sin(k * Math.PI) * 1.8); }
    const f = this.foe;
    put(this.D.truck ? truckRear(clamp(Math.floor((this.maxHp - f.hp) / 2) + 1, 1, 7), f.arm > 0 ? 1 : 0) : jeepRear(f.arm > 0 ? 1 : 0), f.z, f.x * HALF + (f.hurt > 0 ? Math.sin(f.hurt) * 0.3 : 0), this.D.truck ? 3.3 : 2.6, 0, { foe: true });
    list.sort((p, q) => q.z - p.z);
    let drawn = false;
    const talk = [];
    for (const q of list) {
      if (!drawn && q.z < this.carZ) { this.drawCar(g, proj); drawn = true; }
      const p = at(q.z);
      if (!p || p.rel < 1.6) continue;
      const [sx, sy, s] = proj(p.rel, p.cx + q.off, p.y + (q.lift || 0));
      if (q.mark) { if (this.t % 8 < 5) { g.fillStyle = '#ff4a5c'; g.fillRect(sx - 1.1 * s, sy - 1, 2.2 * s, Math.max(1, s * 0.12)); } continue; }
      if (q.zebra) { g.fillStyle = '#ffffff'; for (let i = -6; i < 6; i++) g.fillRect(sx + i * s * 1.15, sy - s * 0.12, s * 0.6, Math.max(1, s * 0.28)); continue; }
      const w = q.metres * s, h = (w * q.img.height) / q.img.width, fx = q.o && q.o.fly ? q.o.fx * 2 : 0, fy = q.o && q.o.fly ? q.o.fy * 2 : 0, top = sy - h + fy;
      if (w < 1 || sx + w < -60 || sx - w > VW + 60) continue;
      const cut = Math.min(1, (p.clip - top) / h);
      if (cut <= 0) continue;
      g.drawImage(q.img, 0, 0, q.img.width, Math.max(1, Math.round(q.img.height * cut)), Math.round(sx - w / 2 + fx), Math.round(top), Math.max(1, Math.round(w)), Math.max(1, Math.round(h * cut)));
      if (q.o && q.o.say > 0) { q.o.say--; talk.push([q.o.line, clamp(sx, 70, 250), Math.max(48, top)]); }
      if (q.foe && this.sayT > 0) talk.push([this.say, clamp(sx, 90, 230), Math.max(62, top - 2)]);
    }
    if (!drawn) this.drawCar(g, proj);
    for (const q of talk) speech(g, ...q);
    for (const q of this.parts) { g.fillStyle = q.c; g.fillRect(Math.round(q.x), Math.round(q.y), q.size, q.size); }
    if (c.boost) for (let i = 0; i < 16; i++) { const an = hash2(i, this.t >> 1) * 6.28, r = 70 + hash2(i, 9) * 60; g.fillStyle = '#ffffff90'; g.fillRect(160 + Math.cos(an) * r * 1.5, 86 + Math.sin(an) * r, Math.abs(Math.cos(an)) * 14 + 1, Math.abs(Math.sin(an)) * 10 + 1); }
    g.restore();
    if (this.papers > 0) for (let i = 0; i < 13; i++) {
      const drop = this.papers < 40 ? (40 - this.papers) * (2 + hash2(i, 1) * 4) : 0, px = hash2(i, 5) * 290 - 20, py = 26 + hash2(i, 6) * 110 + drop;
      g.fillStyle = '#1a1020'; g.fillRect(Math.round(px) - 1, Math.round(py) - 1, 54, 38);
      g.fillStyle = i % 2 ? '#fffdf4' : '#ece6d6'; g.fillRect(Math.round(px), Math.round(py), 52, 36);
      g.fillStyle = '#a8a4b4'; for (let k = 0; k < 4; k++) g.fillRect(Math.round(px) + 5, Math.round(py) + 14 + k * 5, 30 + (k % 2) * 10, 1);
      drawText(g, 'ФАКТУРА', px + 26, py + 4, { align: 'center', color: '#c8302c' });
    }
    if (this.flash > 0) { g.globalAlpha = Math.min(1, this.flash / 22); g.fillStyle = '#ffffff'; g.fillRect(0, 0, VW, VH); g.globalAlpha = 1; }
  }
  drawCar(g, proj) {
    const c = this.car;
    if (c.inv > 0 && c.inv % 8 < 3 && this.state === 'play') return;
    const s = proj(CAR_Z, 0, 0)[2], x = 160 + (c.x * HALF - c.x * HALF * 0.86) * s, base = 160 - c.y * s, w = 52, h = 39;
    const dir = c.spin ? Math.round(Math.sin(c.spin * 0.5)) : Math.abs(c.sx) > 0.35 ? Math.sign(c.sx) : 0, jig = c.v > 0.1 && this.t % 6 < 2 ? 1 : 0;
    g.fillStyle = '#00000060';
    g.fillRect(Math.round(x - 25), 158, 50, 4);
    if (this.night) { g.fillStyle = '#fff6c018'; for (let i = 0; i < 46; i += 2) g.fillRect(Math.round(x - 26 - i * 0.2), 122 - i, 52 + i * 0.4, 2); }
    g.drawImage(golfRear(dir, this.braking, this.anna), Math.round(x - w / 2), Math.round(base - h - jig), w, h);
    if (c.boost) for (const e of [-15, -10]) { g.fillStyle = this.t % 4 < 2 ? '#8ff0ff' : '#ffffff'; g.fillRect(Math.round(x + e), Math.round(base - 5), 4, 5 + (this.t % 3) * 2); }
    if (this.state === 'lost' && this.why === 'crash' && this.t % 3 === 0) this.puff(x, base - 30, 2, ['#5a5468', '#8a8498', '#2a2430'], 1.4, 4);
  }
  scenery(put, i) {
    const z = i * SEG, s = this.seg(z), q = hash2(i, 5);
    if (s.kind === 'tunnel' || s.kind === 'gap') return;
    if (this.night) {
      if (i % 6 === 0) put(roadLamp(true), z, -HALF - 1.6, 2.6);
      for (const d of [-1, 1]) if (hash2(i, d + 3) > 0.45) put(roadPine(Math.floor(q * 3)), z, d * (HALF + 4 + hash2(i, d + 8) * 12), 5 + q * 2);
      if (i % 23 === 11) put(billboard(i % 7), z, HALF + 6, 9);
      return;
    }
    if (i % 4 === 0) put(roadBlock(i % 5), z, -HALF - 8 - q * 3, 10);
    if (i % 4 === 2) put(roadBlock((i + 2) % 5), z, HALF + 8 + q * 3, 10);
    if (i % 5 === 1) put(roadTree(i % 3), z, (i % 2 ? 1 : -1) * (HALF + 2.6), 3.6);
    if (i % 9 === 4) put(roadLamp(false), z, -HALF - 1.4, 2.4);
    if (i % 19 === 7) put(billboard(i % 7), z, HALF + 4.5, 7.5);
  }
}

// Индикатори за гонката
export function drawRaceHud(g, r) {
  const O = '#1a1020', c = r.car, box = (x, y, w, h, k) => { g.fillStyle = k; g.fillRect(x, y, w, h); };
  for (let i = 0; i < 5; i++) drawText(g, '♥', 6 + i * 9, 4, { color: i < c.hp ? '#ff4a5c' : '#5a4a5c', outline: O });
  drawText(g, '×' + r.run.lives, 54, 5, { outline: O });
  g.drawImage(roadThing('nitro'), 5, 15, 7, 10);
  box(14, 17, 52, 7, O);
  for (let i = 0; i < 50 * (c.nitro / 100); i++) box(15 + i, 18, 1, 5, c.boost && r.t % 6 < 3 ? '#ffffff' : i > 35 ? '#8ff0ff' : '#4b8ae8');
  // Разстояние до Симон: пълна лента значи, че бяга
  const W = 112, x0 = 104, k = clamp(r.gap / r.D.lose, 0, 1), far = k > 0.7;
  box(x0 - 2, 8, W + 4, 7, O);
  for (let i = 0; i < W; i++) box(x0 + i, 10, 1, 3, i / W > 0.7 ? '#a8302c' : i / W > 0.4 ? '#c89a3c' : '#3f9a4a');
  g.drawImage(golfRear(0, false, r.anna), x0 - 12, 5, 15, 11);
  g.drawImage(r.D.truck ? truckRear(1, 0) : jeepRear(0), Math.round(x0 + 4 + k * (W - 14)), 3, 13, 13);
  if (far && r.t % 20 < 12) drawText(g, 'ИЗПУСКАШ ГО! ГАЗ!', VW / 2, 34, { align: 'center', color: '#ff7a4a', outline: O });
  g.drawImage(roadThing('coin'), VW - 42, 3);
  drawText(g, String(r.run.coins % 100).padStart(2, '0'), VW - 6, 6, { outline: O, align: 'right' });
  for (let i = 0; i < 3; i++) { if (!r.run.parts[i]) g.globalAlpha = 0.28; g.drawImage(roadThing('part' + i), VW - 100 + i * 18, 3); g.globalAlpha = 1; }
  // Скорост и напредък
  const kmh = Math.round(c.v * 216);
  drawText(g, kmh, 160, 164, { scale: 2, align: 'right', color: c.boost ? '#8ff0ff' : '#ffffff', outline: O });
  drawText(g, 'КМ/Ч', 164, 170, { outline: O });
  if (r.D.len) { box(104, 26, 112, 3, O); box(105, 27, 110 * clamp(r.pos / r.D.len, 0, 1), 1, '#ffe36b'); }
  else {
    box(108, 25, 104, 7, O);
    for (let i = 0; i < r.maxHp; i++) box(110 + Math.round((i * 100) / r.maxHp), 27, Math.round(100 / r.maxHp) - 1, 3, i < r.foe.hp ? '#4bb4e8' : '#3a3444');
  }
  if (r.warnT > 0 && r.warnT % 20 < 14) drawText(g, r.warnText, 160, 58, { align: 'center', color: '#ffe36b', outline: '#a8201c' });
  const tips = input.touch ? ['ДРЪЖ „ГАЗ“ И ВЪРТИ ВОЛАНА', 'СИНИЯТ БУТОН Е НИТРО', r.anna ? 'БУТОН „АННА“: ЧЕХЪЛ ПО КАМИОНА!' : 'СПРИ + ЗАВОЙ = ДРИФТ И НИТРО'] : ['↑ ИЛИ W: ГАЗ    ←→: ВОЛАН', 'SPACE: НИТРО    ↓: СПИРАЧКА', r.anna ? 'J: АННА МЯТА ЧЕХЪЛ ПО КАМИОНА!' : '↓ + ЗАВОЙ = ДРИФТ И НИТРО'];
  const tip = r.t < 450 && !r.run.check ? tips[Math.floor(r.t / 150)] : '';
  if (tip) { box(40, 40, 240, 14, '#1a1020d0'); drawText(g, tip, 160, 43, { align: 'center' }); }
  for (const q of r.pops) drawText(g, q.text, q.x, q.y - q.t * 0.4, { align: 'center', color: q.color, outline: O });
}
