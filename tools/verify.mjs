// Проверка на нивата с истинската физика на Стоян.
// Обхожда всички места, на които може да застане, и доказва, че изходът, частите и
// контролните точки са достижими и че от никое място не е невъзможно да се продължи.
// Щайгите и ледът се махат (винаги могат да се счупят или стопят), противниците също.
import './headless.mjs';
import { World } from '../src/game/world.js';
import { newRun } from '../src/game/run.js';
import { Player, PHYS } from '../src/game/player.js';
import { LEVELS } from '../src/levels/index.js';
import { overlap } from '../src/core/gfx.js';

// Проба с по-слаб скок или друга скорост: JUMP=4.6 SPEED=2.3 node tools/verify.mjs 8
if (process.env.JUMP) PHYS.jump = +process.env.JUMP;
if (process.env.SPEED) PHYS.move = +process.env.SPEED;
const only = process.argv[2] && +process.argv[2];
let failed = false;

function policies() {
  const out = [];
  const add = (name, f) => out.push([name, f]);
  for (const d of [1, -1]) {
    const go = d > 0 ? 'right' : 'left', back = d > 0 ? 'left' : 'right';
    for (const run of [false]) {
      for (const n of [5, 14, 40]) add(`ходи${d}`, (k) => (k < n ? { [go]: true, run } : null));
      for (const hold of [3, 40]) for (const air of [12, 26, 200]) add(`скок${d}`, (k, p, m) => (m.landed ? null : { jump: k < hold, [go]: k < air, run }));
      add(`ръб${d}`, (k, p, m, w) => {
        if (m.landed) return null;
        if (!m.j && p.ground && !w.floorUnder({ x: p.x + d * 4, y: p.y, w: p.w, h: p.h })) m.j = k;
        if (!m.j && k > 110) return null;
        return { [go]: true, run, jump: !!m.j && k - m.j < 40 };
      });
    }
    for (const after of ['left', 'right', 'up']) add(`простор${d}`, (k, p, m) => (m.landed ? null : p.springy || m.s ? ((m.s = 1), { [after]: true, run: true, jump: true }) : { [go]: true, jump: k < 40 }));
    add(`стени${d}`, (k, p, m) => {
      if (m.landed) return null;
      if (!m.dir) m.dir = d;
      const push = p.wall && p.vy > -1.5 && !p.ground && k - (m.at || -9) > 8;
      if (push) { m.dir = -p.wall; m.at = k; }
      return { [m.dir > 0 ? 'right' : 'left']: true, jump: push || (k !== 0 ? k - (m.at || 0) < 30 && k - (m.at || 0) !== 7 : true) };
    });
    add(`плувай${d}`, (k, p) => (k < 150 ? { [go]: true, jump: p.vy < -1.4 || k % 12 < 5 } : null));
    add(`потъни${d}`, (k) => (k < 70 ? { [go]: true } : null));
    add(`пълзи${d}`, (k) => (k < 60 ? { [go]: true, down: true } : null));
    add(`плъзни${d}`, (k) => (k < 90 ? { [go]: true, run: true, down: k > 22 } : null));
    add(`обрат${d}`, (k, p, m) => (m.landed ? null : { jump: k < 40, [k < 22 ? go : back]: true, run: true }));
  }
  add('скок', (k, p, m) => (m.landed ? null : { jump: k < 40 }));
  add('слез', (k, p, m) => (k > 1 && p.ground ? null : { down: k < 3, jump: k === 2 }));
  return out;
}

// Изиграва намерения път в истинския свят: движещи се платформи, кранове, лютеница, мини бос.
// Стоян е неуязвим, но паданията се броят и го връщат назад както в играта.
function playReal(def, nodes, next, pol) {
  const w = new World(def, newRun());
  w.god = true;
  w.tiles = w.tiles.map((c) => (c === 'I' || c === 'X' ? '.' : c === 'W' ? 'F' : c));
  const list = [...nodes.keys()].filter((k) => next.has(k)).map((k) => k.split(',').map(Number)), valves = w.ents.filter((e) => e.spin !== undefined), balloons = w.ents.filter((e) => e.rise);
  let n = 0, falls = 0, prev = {}, seed = 7, far = 0;
  const rnd = () => (seed = (seed * 16807) % 2147483647) / 2147483647;
  const rescue = w.rescue.bind(w);
  w.rescue = (p) => { falls++; if (process.argv[5]) console.log("  падане =", Math.round(n / 60), Math.round(p.x / 16)); rescue(p); };
  const step = (d) => {
    const pressed = {};
    for (const k in d) if (d[k] && !prev[k]) pressed[k] = true;
    prev = d;
    w.update({ down: d, pressed });
    n++;
    far = Math.max(far, w.player.x);
    if (w.boss && w.boss.open && n % 50 === 0) w.boss.hitBy(w, 'punch');
    for (const b of balloons) if (b.state === 0 && w.player.ground && overlap({ x: b.x + 4, y: b.y - 40, w: 24, h: 60 }, w.player)) b.onShot(w, true);
    for (const v of valves) if (overlap({ x: v.x - 60, y: v.y - 8, w: 136, h: 32 }, w.player) && w.floods.some((f) => v.x >= f.x0 && v.x < f.x1 && !f.open)) v.onShot(w, true, 1);
  };
  const lim = 60 * (+process.argv[4] || 200), movers = w.ents.filter((e) => e.static && (e.dx || e.dy));
  let air0 = 0, lastAt = '', same = 0;
  const visits = {};
  // Човек изчаква платформата да дойде; ботът прави същото
  const waitMover = () => {
    const p = w.player, on = movers.find((m) => p.bottom === m.y && p.x < m.x + m.w && p.x + p.w > m.x);
    if (on) for (let i = 0; i < 900 && p.bottom === on.y; i++) {
      if (on.dx ? Math.abs(on.x - on.ox - Math.max(0, on.dx) * 16) < 5 : on.y - on.oy - Math.min(0, on.dy) * 16 < 5) break;
      step(on.dx ? { right: p.cx < on.x + on.w - 22, left: p.cx > on.x + on.w - 12 } : {});
    }
    // От края на хоризонтална платформа скача напред към брега
    if (on && on.dx) {
      for (let i = 0; i < 90 && (i < 3 || !p.ground || p.bottom === on.y && p.x < on.x + on.w); i++) step({ right: true, jump: p.x + p.w > on.x + on.w - 8 || !p.ground });
      return;
    }
    const m = on ? null : movers.find((q) => p.x > Math.min(q.ox, q.ox + q.dx * 16) - 70 && p.x < q.ox + q.w && p.bottom > Math.min(q.oy, q.oy + q.dy * 16) - 20 && p.bottom < Math.max(q.oy, q.oy + q.dy * 16) + 60);
    // Към хоризонтална платформа: изчаква я да тръгне от брега и се прицелва в средата ѝ
    if (m && m.dx > 0 && Math.abs(m.y - p.bottom) < 24 && p.x + p.w <= m.ox + 4) {
      for (let i = 0; i < 900 && !(m.x - m.ox < 8 && m.dir > 0); i++) step({});
      for (let i = 0; i < 200 && (p.bottom !== m.y || !p.ground); i++) { const cx = p.cx + p.vx * 6, c = m.x + m.w / 2; step({ right: cx < c - 3, left: cx > c + 3, jump: p.vy < 0 || i < 2 || (p.ground && !w.floorUnder({ x: p.x + 6, y: p.y, w: p.w, h: p.h })) }); }
      return;
    }
    if (m && !(m.dx > 0 && m.ox - p.x - p.w > 26 && p.bottom > m.y)) for (let i = 0; i < 900; i++) {
      if (m.dx ? m.x + m.w > p.x - 6 && m.x - p.x - p.w < 26 && Math.abs(m.y - p.bottom) < 60 : p.bottom - m.y < 24) break;
      step({});
    }
  };
  while (n < lim && w.state === 'play') {
    const p = w.player;
    if (w.freezeInput || (w.boss && w.boss.mini && w.boss.state !== 'sleep' && w.boss.state !== 'flee') || w.floods.some((f) => f.open && f.y > f.to)) { step({}); continue; }
    if (p.ground) air0 = 0;
    else if (++air0 > 150) { const go = rnd() < 0.8 ? 'right' : 'left'; for (let i = 0; i < 45; i++) step({ [go]: true, run: true, jump: true }); air0 = 0; continue; }
    if (!p.ground || Math.abs(p.vx) > 0.01) { step({}); if (!p.swimming || n % 12 > 4) continue; }
    waitMover();
    const vm = w.floods.reduce((m, f, i) => m | (f.open ? 1 << i : 0), 0);
    let best = null, d0 = 1e9;
    for (const q of list) { const d = Math.abs(q[0] * 4 - p.x) + Math.abs(q[1] - p.bottom) * 6 + (q[3] === vm ? 0 : 900) + (q[2] !== (p.low ? 1 : 0) ? 200 : 0); if (d < d0) { d0 = d; best = q; } }
    if (d0 > 60 || rnd() < 0.12) for (let i = 0, a = Math.floor(rnd() * 60); i < a; i++) step({});
    // След няколко падания опитва и други скокове, както би направил човек
    visits[best.join()] = (visits[best.join()] || 0) + 1;
    if (best.join() !== lastAt) { lastAt = best.join(); same = 0; }
    if (++same === 6 && process.argv[5]) console.log('  повтаря =', best.join(), 'x', p.x, 'y', p.bottom, pol[next.get(best.join(','))][0], w.ents.filter((e) => Math.abs(e.x - p.x) < 60 && Math.abs(e.y - p.y) < 60).map((e) => e.constructor.name + Math.round(e.x) + ',' + Math.round(e.y)).join(' '));
    const f = pol[(falls > 4 || same > 5 || visits[best.join()] > 6) && rnd() < 0.4 ? Math.floor((rnd() * pol.length) / 2) : next.get(best.join(','))][1], mem = {};
    let air = false;
    for (let k = 0; k < 520 && w.state === 'play' && !w.freezeInput; k++) {
      const d = f(k, w.player, mem, w);
      if (!d) break;
      step(d);
      if (!w.player.ground) air = true;
      else if (air) mem.landed = true;
    }
  }
  const ok = w.state === 'won';
  console.log(`  изиграване: ${ok ? 'СТИГА ДО ИЗХОДА' : 'НЕ СТИГА, най-далеч x=' + Math.round(far / 16) + ', сега ' + Math.round(w.player.x / 16) + ',' + Math.round(w.player.bottom / 16)}, ${Math.round(n / 60)} сек, падания ${falls}`);
  if (!ok) failed = true;
}

for (const def of LEVELS) {
  if ((only && def.id !== only) || def.drive) continue;
  const w = new World(def, newRun());
  w.allLit = true;
  w.tiles = w.tiles.map((c) => (c === 'I' || c === 'X' ? '.' : c === 'W' ? 'F' : c));
  const goals = [];
  for (const e of w.ents) {
    const n = e.constructor.name;
    if (n === 'Part') goals.push(['част ' + (e.n + 1), e]);
    if (n === 'Checkpoint') goals.push(['точка x=' + e.x / 16, e]);
    if (n === 'Exit') goals.push(['ИЗХОД', e]);
    if (['Coin', 'Ayran', 'Power'].includes(n)) goals.push([`${n} ${Math.floor(e.x / 16)},${Math.floor(e.y / 16)}`, e]);
  }
  const valves = w.ents.filter((e) => e.spin !== undefined), chutes = w.ents.filter((e) => e.gate);
  // Движещите се платформи се заменят с целия си път
  w.ents = w.ents.flatMap((e) => (e.static ? e.static().map((r) => ({ platform: true, ...r })) : e.platform || e.sag !== undefined ? [e] : []));
  w.ents.forEach((e) => { if (e.load !== undefined) e.update = () => {}; });
  const lavaSpeed = def.lava;
  delete def.lava;
  w.fx = w.puff = w.rumble = () => {};
  const tramps = w.ents.filter((e) => e.sag !== undefined), pol = policies();
  const clone = (p) => Object.assign(Object.create(Player.prototype), p);
  const key = (p) => `${p.x >> 2},${p.bottom},${p.low ? 1 : 0},${p.vm || 0}`;
  const nodes = new Map(), rev = new Map(), found = new Set();
  const start = w.player;
  const settle = (p) => { for (let i = 0; i < 90 && !(p.ground && !p.vx); i++) sim(p, {}, {}); return p; };
  function sim(p, d, prev) {
    const pressed = {};
    for (const k in d) if (d[k] && !prev[k]) pressed[k] = true;
    w.held = !!d.jump;
    w.player = p;
    w.floods.forEach((f, i) => (f.y = (p.vm || 0) & (1 << i) ? f.to : f.from));
    w.stepPlayer(p, { down: d, pressed });
    for (const c of chutes) c.update(w);
    for (const v of valves) if (overlap({ x: v.x - 60, y: v.y - 8, w: 136, h: 32 }, p)) p.vm = (p.vm || 0) | w.floods.reduce((m, f, i) => m | (v.x >= f.x0 && v.x < f.x1 ? 1 << i : 0), 0);
    for (const t of tramps) t.update(w);
    for (const [n, e] of goals) if (overlap(e, p)) { p.hits ??= new Set(); p.hits.add(n); }
  }
  settle(start);
  nodes.set(key(start), start);
  const queue = [start], goalNodes = new Set(), next = new Map(), edge = new Map();
  while (queue.length) {
    const from = queue.shift(), fk = key(from);
    for (const [pi, [, f]] of pol.entries()) {
      const p = clone(from), mem = {};
      p.hits = new Set();
      let prev = {}, ok = false, air = false;
      for (let k = 0; k < 520; k++) {
        const d = f(k, p, mem, w) || (mem.done = true, {});
        sim(p, d, prev);
        prev = d;
        if (!p.ground) air = true;
        else if (air) mem.landed = true;
        if (p.y > w.ph + 24 || p.y < -90) break;
        if (mem.done && p.ground && Math.abs(p.vx) < 0.01) { ok = true; break; }
      }
      for (const h of p.hits) { found.add(h); if (h === 'ИЗХОД') { goalNodes.add(fk); next.set(fk, pi); } }
      if (!ok) continue;
      const pk = key(p);
      if (!rev.has(pk)) rev.set(pk, new Set());
      rev.get(pk).add(fk);
      edge.set(fk + '|' + pk, pi);
      if (!nodes.has(pk)) { nodes.set(pk, p); queue.push(p); }
    }
  }
  const can = new Set(goalNodes), stack = [...goalNodes];
  while (stack.length) { const to = stack.shift(); for (const q of rev.get(to) || []) if (!can.has(q)) { can.add(q); stack.push(q); next.set(q, edge.get(q + '|' + to)); } }
  const stuck = def.boss ? [] : [...nodes.keys()].filter((k) => !can.has(k)), miss = goals.filter(([n]) => !found.has(n)).map(([n]) => n);
  console.log(`Ниво ${def.id}: ${nodes.size} места, недостижими: ${miss.length ? miss.join('; ') : 'няма'}, без изход: ${stuck.length}`);
  if (process.argv[3]) { const m = {}; for (const k of nodes.keys()) { const [x, b, , v] = k.split(','); const c = Math.floor((x * 4) / 16) + ':' + v; m[c] = Math.min(m[c] ?? 99, b / 16); } console.log(Object.entries(m).slice(-60).map(([a, b]) => a + '=' + b).join(' ')); }
  if (stuck.length) console.log('  например', stuck.slice(0, 8).map((k) => { const [x, b] = k.split(','); return `${(x * 4) / 16},${b / 16}`; }).join('  '));
  if (miss.length || stuck.length) failed = true;
  if (process.argv[3] === 'play' && !def.boss) {
    if (lavaSpeed) def.lava = lavaSpeed;
    playReal(def, nodes, next, pol);
  }
}
process.exitCode = failed ? 1 : 0;
