// Шофьор-бот за двете гонки: доказва, че се минават. node tools/drive.mjs [ниво] [изходна папка за кадри] [реакция в м]
import { canvas, savePng } from './headless.mjs';
import { Race, drawRaceHud } from '../src/game/race.js';
import { LEVEL11 } from '../src/levels/level11.js';
import { LEVEL18 } from '../src/levels/level18.js';
import { newRun } from '../src/game/run.js';
const [, , only, out, look = 60] = process.argv, g = canvas(320, 180).getContext('2d');
for (const def of [LEVEL11, LEVEL18]) {
  if (+only && +only !== def.id) continue;
  const run = newRun(), shots = [];
  let r = new Race(def, run), n = 0, deaths = 0, prev = {}, why = {}, maxGap = 0, vsum = 0, jumps = 0, seen = {};
  const at = out ? [60, 500, 900, 1300, 1700, 2100, 2500, 2900, 3300, 3700, 4100, 4500] : [];
  while (n < 60 * 400 && r.state !== 'won') {
    const c = r.car, d = {}, z = r.carZ;
    // Цена на всяка посока според това, което идва
    let best = 0, cost = 1e9;
    for (const x of [-0.8, -0.66, -0.33, 0, 0.33, 0.66, 0.8]) {
      let q = Math.abs(x - c.x) * 6;
      for (const o of r.objs) {
        const dz = o.z - z;
        if (dz < -3 || dz > +look || o.fly || o.done) continue;
        const ox = o.x + (o.vx || 0) * Math.min(90, dz / Math.max(0.1, c.v)), bad = ['hole', 'slick', 'works', 'box', 'ac', 'tire', 'papers', 'car', 'front', 'tram', 'granny', 'thug', 'cone'].includes(o.kind), good = ['nitro', 'wrench', 'part', 'coin'].includes(o.kind);
        const w = { works: 0.45, tram: 0.36, granny: 0.3 }[o.kind] || 0.32;
        if (bad && Math.abs(ox - x) < w) q += o.kind === 'cone' ? 10 : 60 + (60 - dz);
        if (good && Math.abs(ox - x) < 0.2) q -= o.kind === 'part' ? 60 : 4;
      }
      if (q < cost) { cost = q; best = x; }
    }
    if (best > c.x + 0.05) d.right = true; else if (best < c.x - 0.05) d.left = true;
    const gran = r.objs.some((o) => o.kind === 'granny' && !o.done && o.z > z && o.z - z < 34 && Math.abs(o.x - c.x) < 0.5), radar = r.objs.some((o) => o.kind === 'radar' && !o.done && o.z > z && o.z - z < 40);
    if ((gran && c.v > 0.2) || (radar && c.v > 0.44)) d.down = true; else d.up = true;
    if (!gran && !radar && c.nitro > 60 && r.gap > 40) r.nit = 60;
    if (r.nit-- > 0) d.jump = true;
    d.hit = r.anna && n % 28 < 2 && (r.gap < 95);
    const pressed = {}; for (const k in d) if (d[k] && !prev[k]) pressed[k] = true;
    prev = d;
    const hp = c.hp, last = r.pops[r.pops.length - 1];
    r.update({ down: d, pressed });
    if (c.hp < hp) { const p = r.pops[r.pops.length - 1]; why[p && p.text] = (why[p && p.text] || 0) + 1; }
    if (r.pops[r.pops.length - 1] !== last && r.pops.length) seen[r.pops[r.pops.length - 1].text] = (seen[r.pops[r.pops.length - 1].text] || 0) + 1;
    maxGap = Math.max(maxGap, r.gap); vsum += c.v; n++;
    if (at.includes(n)) { r.render(g); drawRaceHud(g, r); const k = canvas(320, 180); k.getContext('2d').drawImage(g.canvas, 0, 0); shots.push(k); }
    if (n % 40 === 0) { r.render(g); drawRaceHud(g, r); }
    if (!Number.isFinite(r.pos + c.x + r.foe.z)) throw new Error('невалидна позиция');
    if (r.state === 'lost' && r.stateT > 60) { deaths++; run.lives = 3; r = new Race(def, run); }
  }
  console.log(`Гонка ${def.id}: ${r.state === 'won' ? 'СТИГА ДО КРАЯ' : 'НЕ СТИГА'} за ${Math.round(n / 60)} сек, загуби ${deaths}, най-голяма дистанция ${Math.round(maxGap)}, средно ${Math.round((vsum / n) * 216)} км/ч, части ${run.parts}, щети ${JSON.stringify(why)}`);
  console.log('  случи се:', JSON.stringify(seen));
  if (r.state !== 'won') process.exitCode = 1;
  if (out && shots.length) { const s = canvas(644, 182 * Math.ceil(shots.length / 2)); shots.forEach((k, i) => s.getContext('2d').drawImage(k, (i % 2) * 322, (i >> 1) * 182)); savePng(s, `${out}/drive${def.id}.png`, 1); }
}
