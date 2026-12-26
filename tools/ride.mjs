// Прост човек на всяка хоризонтална платформа: чака я на брега, качва се, вози се до края и скача. node tools/ride.mjs [ниво]
import './headless.mjs';
import { World } from '../src/game/world.js';
import { newRun } from '../src/game/run.js';
import { LEVELS } from '../src/levels/index.js';
import { SOLID } from '../src/game/physics.js';
let bad = 0;
for (const def of LEVELS) {
  if (def.drive || (process.argv[2] ? def.id !== +process.argv[2] : def.id < 12)) continue;
  const fresh = () => { const w = new World(def, newRun()); w.god = true; w.tiles = w.tiles.map((c) => (c === 'X' || c === 'I' ? '.' : c)); w.ents = w.ents.filter((e) => !e.foe); return w; };
  for (const [mi, m0] of fresh().ents.filter((e) => e.static && e.dx).entries()) {
    const row = m0.oy / 16, w0 = fresh(), firm = (c) => SOLID.has(c) || c === '=', top = (tx) => { for (let y = row - 3; y <= 13; y++) if (firm(w0.tile(tx, y)) && !firm(w0.tile(tx, y - 1))) return y; return 0; };
    let edge = m0.ox / 16 - 1;
    while (edge > 0 && !top(edge)) edge--;
    let ok = 0, n = 0;
    const why = {};
    for (let delay = 0; delay < 900; delay += 45) {
      n++;
      const w = fresh(), m = w.ents.filter((e) => e.static && e.dx)[mi], p = w.player, end = m.ox + m.w + m.dx * 16;
      Object.assign(p, { x: edge * 16 - 6, y: top(edge) * 16 - 28, vx: 0, vy: 0 });
      let falls = 0, prev = {}, on = false, done = false;
      w.rescue = () => falls++;
      const step = (d) => { const pr = {}; for (const k in d) if (d[k] && !prev[k]) pr[k] = true; prev = d; w.update({ down: d, pressed: pr }); };
      for (let i = 0; i < delay; i++) step({});
      for (let t = 0; t < 3000 && !falls && !done; t++) {
        const riding = p.ground && p.bottom === m.y && p.x < m.x + m.w && p.x + p.w > m.x, cx = p.cx + p.vx * 6, mid = m.w > 60 ? m.x + m.w - 20 : m.x + m.w / 2;
        if (riding) on = true;
        if (riding && m.x + m.w > end - 8) step({ right: true, jump: p.x + p.w > m.x + m.w - 8 });
        else if (riding) step({ right: cx < mid - 4 && m.x + m.w <= end - 8, left: cx > mid + 4 });
        else if (!on && p.ground) step(m.x - m.ox < 8 && m.dir > 0 ? { right: true, jump: true } : {});
        else if (!on) step({ right: cx < mid - 3, left: cx > mid + 3, jump: p.vy < 0 });
        else { step({ right: true, jump: true }); if (p.ground && p.x > end - 20 && p.bottom !== m.y) done = true; if (p.ground && p.x > end) done = true; }
      }
      if (done && !falls) ok++;
      else why[on ? 'на слизане' : 'на качване'] = (why[on ? 'на слизане' : 'на качване'] || 0) + 1;
    }
    console.log(`ниво ${def.id}, платформа ${m0.ox / 16}: ${ok}/${n}`, JSON.stringify(why));
    if (ok < n * 0.9) bad++;
  }
}
process.exitCode = bad ? 1 : 0;
