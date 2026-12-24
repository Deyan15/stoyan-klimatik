// Ботове за Мартин и трите фази на Фреон: доказват, че боевете се печелят с истински вход.
import './headless.mjs';
import { World, newRun } from '../src/game/world.js';
import { LEVELS } from '../src/levels/index.js';

function fight(name, def, run, prep, done, limit = 60 * 240) {
  let w = new World(def, run), n = 0, deaths = 0, prev = {}, hurts = 0;
  if (prep) prep(w);
  while (n < limit) {
    const b = w.boss, p = w.player;
    if (done(w, run)) return console.log(`${name}: победа за ${Math.round(n / 60)} сек, животи ${deaths}, удари по Стоян ${hurts}`);
    const d = b ? brain(w, b, p, n) : {}, pressed = {}, hp = p.hp;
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
const L6 = LEVELS[5], arena = LEVELS[10];
fight('Мартин', L6, newRun(), (w) => { const c = w.boss.x0 - 50; Object.assign(w.player, { x: c + 100, y: 180 }); w.snapCamera(); }, (w) => !w.boss || w.boss.state === 'flee');
for (const ph of [0, 1, 2]) fight('Фреон, фаза ' + (ph + 1), arena, { ...newRun(), phase: ph }, null, (w, run) => run.phase > ph || w.state === 'won');
