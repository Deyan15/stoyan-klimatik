// Ботове за Мартин и трите фази на Фреон: доказват, че боевете се печелят с истински вход.
import './headless.mjs';
import { World } from '../src/game/world.js';
import { newRun } from '../src/game/run.js';
import { LEVELS } from '../src/levels/index.js';

let brainNow = brain;
function fight(name, def, run, prep, done, limit = 60 * 240) {
  let w = new World(def, run), n = 0, deaths = 0, prev = {}, hurts = 0;
  if (prep) prep(w);
  while (n < limit) {
    const b = w.boss, p = w.player;
    if (done(w, run)) return console.log(`${name}: победа за ${Math.round(n / 60)} сек, животи ${deaths}, удари по Стоян ${hurts}`);
    const d = b ? brainNow(w, b, p, n) : {}, pressed = {}, hp = p.hp;
    for (const k in d) if (d[k] && !prev[k]) pressed[k] = true;
    prev = d;
    w.update({ down: d, pressed });
    if (w.player.hp < hp) { hurts++; if (process.argv[2]) console.log(name, n, 'удар при', b.state, b.st, 'dx', Math.round(b.x - p.x), 'жега', Math.round(p.heat)); }
    if (w.state === 'lost' && w.stateT === 1 && process.argv[2]) console.log('загуба:', w.why, Math.round(p.heat));
    n++;
    if (w.state === 'lost' && w.stateT > 60) { deaths++; run.lives = 3; w = new World(def, run); if (prep) prep(w); }
  }
  console.log(`${name}: НЕ Е СПЕЧЕЛЕН, остава ${w.boss && w.boss.hp}, състояние ${w.boss && w.boss.state}, животи ${deaths}`);
  process.exitCode = 1;
}
function brain(w, b, p, n) {
  const bx = b.x + b.w / 2, dx = bx - p.cx, d = {}, to = (s) => { if (s > 0) d.right = true; if (s < 0) d.left = true; };
  const shots = w.ents.filter((e) => e.kind && !e.back), near = shots.find((e) => Math.abs(e.x + 4 - p.cx) < 34 && Math.abs(e.y - p.y - 14) < 40);
  if (b.mini) {
    if (b.open) { if (Math.abs(dx) > 24) { to(dx); d.run = true; } else { to(Math.sign(dx) * (p.dir !== Math.sign(dx))); d.hit = n % 6 < 2; } }
    else if (b.marks.length) { const m = b.marks.find((x) => Math.abs(x - p.cx) < 22); if (m) to(p.cx > m ? 1 : -1); }
    else if (near && near.kind === 'pastry') to(near.x > p.cx ? -1 : 1);
    else if (Math.abs(dx) < 100 && b.state !== 'dash' && !near) to(p.x < b.x0 + 40 ? 1 : p.x > b.x1 - 50 ? -1 : -dx);
    if (b.state === 'dash' && Math.abs(dx) < 62 && Math.sign(dx) !== b.dir) d.jump = true;
    if (near && ((near.kind === 'note' && near.y > p.y + 14) || near.kind === 'wave')) d.jump = true;
    if (!p.ground && p.vy < 0) d.jump = true;
    return d;
  }
  if (b.phase === 0) {
    if (b.state === 'stuck') { if (Math.abs(dx) > 24) { to(dx); d.run = true; } else { to(p.dir !== Math.sign(dx) ? Math.sign(dx) : 0); d.hit = n % 6 < 2; } }
    else if (b.state === 'aimWhip' || b.state === 'whip') { if (b.state === 'whip' || b.st > 46) d.jump = true; }
    else if (near) to(near.x > p.cx ? -1 : 1);
    else if (Math.abs(dx) < 70) to(p.x < 40 ? 1 : p.x > w.pw - 60 ? -1 : -dx);
  } else if (b.phase === 1) {
    if (b.state === 'blow') { if (p.x < 150) { d.right = true; d.run = true; } if (near && near.y > p.y + 8) d.jump = true; }
    else if (b.state === 'aimSpikes') { const s = b.spikes.find((x) => Math.abs(x + 8 - p.cx) < 22); if (s !== undefined) to(p.cx > s + 8 ? 1 : -1); }
    else if (b.state === 'open') { if (!p.hotMode) d.mode = n % 4 < 2; else if (p.dir < 0) d.right = true; else d.shoot = n % 6 < 2; }
    else if (p.x > 190) d.left = true; else if (p.x < 90) d.right = true;
  } else {
    const ball = shots.find((e) => Math.hypot(e.x + 4 - p.cx, e.y - p.y - 10) < 34), foe = w.ents.find((e) => e.foe && !e.out && Math.abs(e.x + e.w / 2 - p.cx) < 34);
    if (ball) d.shoot = n % 4 < 2;
    else if (foe) { to(p.dir !== Math.sign(foe.x + foe.w / 2 - p.cx) ? foe.x + foe.w / 2 - p.cx : 0); d.hit = n % 6 < 2; }
    else if (p.ground && !w.floorUnder({ x: p.x + 14 * p.dir, y: p.y, w: p.w, h: p.h })) to(-p.dir);
  }
  if (!p.ground && p.vy < 0) d.jump = true;
  return d;
}
// Мартин 2 и Симон
function brain2(w, b, p, n) {
  const bx = b.x + b.w / 2, dx = bx - p.cx, d = {}, to = (s) => { if (s > 0) d.right = true; if (s < 0) d.left = true; };
  const shots = w.ents.filter((e) => e.kind && !e.back), near = shots.find((e) => Math.abs(e.x + 4 - p.cx) < 36 && Math.abs(e.y - p.y - 14) < 42);
  const x0 = b.x0 ?? 0, x1 = b.x1 ?? w.pw, hit = () => { if (Math.abs(dx) > b.w / 2 + 13) to(dx); else { to(p.dir !== Math.sign(dx) ? Math.sign(dx) : 0); d.hit = n % 6 < 2; } };
  const away = () => to(p.x < x0 + 50 ? 1 : p.x > x1 - 50 ? -1 : -dx);
  const mark = (list, r) => { const m = list.find((x) => Math.abs(x - p.cx) < r); if (m !== undefined) to(p.x < x0 + 40 ? 1 : p.x > x1 - 40 ? -1 : p.cx >= m ? 1 : -1); return m !== undefined; };
  if (b.mini) {
    if (b.disco) { const q = b.disco; if (Math.abs(q.x - p.cx) < 40 && Math.sign(p.cx - q.x) === Math.sign(q.v)) d.jump = true; }
    else if (b.open) hit();
    else if (b.marks.length) mark(b.marks, 34);
    else if (Math.abs(dx) < 90 && !near) away();
    if (near && (near.kind === 'wave' || (near.kind === 'ring' && near.y > p.y + 14))) d.jump = true;
  } else if (b.phase === 0) {
    if (b.open) hit();
    else if (b.marks.length) mark(b.marks, 40);
    else if ((b.state === 'aimCombo' || b.state === 'punch') && Math.abs(dx) < 104) { if (Math.abs(dx) < 70 && (b.state === 'punch' || b.st > (b.combo ? 16 : 28)) || !p.ground) { d.jump = true; to(dx); } else away(); }
    else if (b.state === 'aimBills' || b.state === 'bills') { if (Math.abs(dx) > 34) to(dx); }
    else if (near && near.kind === 'bill') to(near.x > p.cx ? -1 : 1);
    else if (Math.abs(dx) < 80) away();
    if (near && near.kind === 'wave') d.jump = true;
  } else if (b.phase === 1) {
    const u = b.units.map((q) => q.x);
    if (mark(u, 22)) ;
    else if (b.beam) to(b.beam.v < 0 ? (p.x > 60 ? -1 : 0) : p.x < w.pw - 80 ? 1 : 0);
    else if (near) to(near.x > p.cx ? -1 : 1);
    else {
      const need = b.shield === 'cold';
      if (p.hotMode !== need) d.mode = n % 4 < 2;
      else if (Math.abs(dx) < 50) away();
      else if (p.dir !== Math.sign(dx)) to(dx);
      else { d.jump = n % 70 < 30; d.shoot = !p.ground && p.y < 175 && n % 4 < 2; }
    }
  } else if (b.phase === 2) {
    const dog = w.ents.find((e) => e.foe && !e.out && Math.abs(e.x + 7 - p.cx) < 30);
    if (b.state === 'stall') { if (p.ground && p.bottom < 165 && Math.abs(dx) < 34) { d.down = true; d.jump = n % 8 < 2; } else hit(); }
    else {
      // На платформата е безопасно
      const t = p.cx < w.pw / 2 ? 64 : 256;
      if (p.bottom > 161) { if (Math.abs(p.cx - t) > 10) to(t - p.cx); if (Math.abs(p.cx - t) < 40) d.jump = n % 50 < 34; }
      if (dog && p.ground && p.bottom > 165) { to(p.dir !== Math.sign(dog.x + 7 - p.cx) ? dog.x + 7 - p.cx : 0); d.hit = n % 6 < 2; }
    }
  } else {
    const ball = shots.find((e) => e.kind === 'acbox' && Math.hypot(e.x + 4 - p.cx, e.y - p.y - 10) < 35);
    const gap = (dir) => p.ground && !w.floorUnder({ x: p.x + 10 * dir, y: p.y, w: p.w, h: p.h });
    if (ball) d.shoot = n % 4 < 2;
    else if (p.ground && p.bottom < 165) { if (p.cx < 40 || p.cx > w.pw - 40 || !gap(1) && !gap(-1)) { d.down = true; d.jump = n % 8 < 2; } else to(p.cx < 64 || p.cx > 256 ? 1 : -1); }
    else if (b.open) { hit(); if (d.left && gap(-1) || d.right && gap(1)) d.jump = true; if (!p.ground) to(dx); }
    else if (b.marks.length && Math.abs(b.marks[0] - p.cx) < 44) { const dir = p.cx < 60 ? 1 : p.cx > w.pw - 60 ? -1 : p.cx >= b.marks[0] ? 1 : -1; to(dir); if (gap(dir)) d.jump = true; }
    else if (!p.ground) to(p.vx);
    else if (gap(p.dir)) to(-p.dir);
    if (near && near.kind === 'wave') d.jump = true;
  }
  if (!p.ground && p.vy < 0) d.jump = true;
  return d;
}
const L6 = LEVELS[5], arena = LEVELS[10], L16 = LEVELS[16], yard = LEVELS[21], at = (w) => { const c = w.boss.x0 - 50; Object.assign(w.player, { x: c + 100, y: 180 }); w.snapCamera(); }, only = process.argv[3];
if (!only || only === '1') {
  fight('Мартин', L6, newRun(), at, (w) => !w.boss || w.boss.state === 'flee');
  for (const ph of [0, 1, 2]) fight('Фреон, фаза ' + (ph + 1), arena, { ...newRun(), phase: ph }, null, (w, run) => run.phase > ph || w.state === 'won');
}
if (!only || only === '2') {
  brainNow = brain2;
  fight('Мартин 2', L16, newRun(), at, (w) => !w.boss || w.boss.state === 'flee');
  for (const ph of [0, 1, 2, 3]) fight('Симон, рунд ' + (ph + 1), yard, { ...newRun(), phase: ph }, null, (w, run) => run.phase > ph || w.state === 'won');
}
