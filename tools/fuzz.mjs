// Случаен вход по всички нива с рисуване: търси грешки и невалидни позиции. node tools/fuzz.mjs [ниво]
import { canvas } from './headless.mjs';
import { World } from '../src/game/world.js';
import { newRun } from '../src/game/run.js';
import { drawHud } from '../src/game/hud.js';
import { LEVELS } from '../src/levels/index.js';
const g = canvas(320, 180).getContext('2d'), only = process.argv[2];
let seed = +process.env.SEED || 11;
const rnd = () => (seed = (seed * 16807) % 2147483647) / 2147483647;
LEVELS.forEach((def, li) => {
  if ((only && +only !== def.id) || def.drive) return;
  let deaths = 0, steps = 0, wins = 0;
  for (let part = 0; part < 14; part++) {
    const run = newRun();
    if (def.boss) run.phase = part % (def.boss === true ? 3 : 4);
    let w = new World(def, run), prev = {}, d = {};
    const spot = () => { const e = w.ents.filter((q) => q.x)[Math.floor((part / 14) * w.ents.length)]; if (e && !def.boss) { Object.assign(w.player, { x: Math.round(e.x), y: Math.round(e.y - 30) }); w.snapCamera(); } };
    spot();
    if (part % 2) Object.assign(w.player, { fan: true, slip: true, hp: 4 });
    for (let n = 0; n < 1500; n++, steps++) {
      if (n % 14 === 0) { d = {}; for (const [k, q] of [['right', 0.55], ['left', 0.3], ['jump', 0.45], ['run', 0.5], ['down', 0.12], ['shoot', 0.4], ['hit', 0.35], ['mode', 0.2]]) if (rnd() < q) d[k] = true; }
      const pressed = {};
      for (const k in d) if (!prev[k]) pressed[k] = true;
      prev = d;
      w.update({ down: d, pressed });
      if (!Number.isFinite(w.player.x + w.player.y + w.player.heat)) throw new Error(`Ниво ${li + 1}: невалидна позиция`);
      if (n % 25 === 0) { w.render(g); drawHud(g, w); }
      if (w.state === 'won') { wins++; break; }
      if (w.state === 'lost' && w.stateT > 80) { deaths++; run.lives = 3; w = new World(def, run); }
    }
  }
  console.log(`ниво ${def.id}${def.boss ? " (бос)" : ""}: ${steps} стъпки без грешка, загуби ${deaths}, финали ${wins}`);
});
