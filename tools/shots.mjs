// Стреля и удря по всеки предмет и враг във всички нива от място, до което Стоян стига. node tools/shots.mjs [ниво]
import './headless.mjs';
const { LEVELS } = await import('../src/levels/index.js');
const { World } = await import('../src/game/world.js');
const { newRun } = await import('../src/game/run.js');
const idle = { down: {}, pressed: {} }, only = process.argv[2], bad = [], sum = {};
const note = (k, ok, where) => { const q = (sum[k] ??= [0, 0]); q[ok ? 0 : 1]++; if (!ok) bad.push(`${k} ${where}`); };
for (const def of LEVELS) {
  if (def.drive || def.boss || (only && def.id !== +only)) continue;
  const list = new World(def, newRun()).ents.map((e) => ((e.foe || e.onShot) ? e.id : null)).filter(Boolean);
  for (const id of list) for (const key of ['cold', 'hot', 'hit']) {
    let done = false, tried = 0;
    for (const side of [-1, 1]) {
      const w = new World(def, newRun()), e = w.ents.find((q) => q.id === id), p = w.player, name = e.constructor.name;
      if (e.foe && e.fly && name !== 'Snake') break; // летящите се целят във въздуха
      w.ents = [e];
      w.boss = null;
      for (let i = 0; i < 3 && e.foe; i++) e.update(w);
      const gy = e.foe ? e.y + e.h : Math.ceil((e.y + e.h) / 16) * 16;
      Object.assign(p, { x: Math.round(e.x + e.w / 2 - 6 + side * (key === 'hit' ? e.w / 2 + 14 : 44)), y: gy - 28, dir: -side, hotMode: key === 'hot' });
      if (w.solidRect(p.x, p.y, p.w, p.h) || !w.floorUnder(p)) continue;
      tried++;
      let got = false;
      for (const f of ['shot', 'knock', 'onShot']) { const old = e[f]; if (old) e[f] = function (...a) { got = true; return old.apply(this, a); }; }
      e.think = () => {};
      w.player.inv = 999;
      if (key === 'hit') w.playerHit(p); else w.playerShoot(p);
      for (let i = 0; i < 30 && !got; i++) w.update(idle);
      const open = key === 'hot' && e.rise ? e.state === 1 : true;
      if (got && open) done = true;
    }
    if (tried) note(`${key} по ${new World(def, newRun()).ents.find((q) => q.id === id).constructor.name}`, done, `ниво ${def.id} ${id}`);
  }
  // Качва ли балонът Стоян, ако стреля върху него
  for (const id of list.filter((q) => q[0] === 'O')) {
    const w = new World(def, newRun()), e = w.ents.find((q) => q.id === id), p = w.player;
    w.ents = [e];
    Object.assign(p, { x: e.x + 10, y: e.y + 6 - 28, hotMode: true, inv: 999 });
    for (let i = 0; i < 5; i++) w.update(idle);
    w.playerShoot(p);
    const y = p.y;
    for (let i = 0; i < 160; i++) w.update(idle);
    note('балонът качва Стоян', y - p.y > e.rise - 24, `ниво ${def.id} ${id} качи ${y - p.y} от ${e.rise}`);
  }
  // Стои ли Стоян спокойно до всяка контролна точка
  for (const c of new World(def, newRun()).ents.filter((q) => q.id && q.id[0] === 'C')) {
    const run = newRun();
    run.check = { id: c.id, x: c.x + 2, y: c.y + 4 };
    const w = new World(def, run);
    for (let i = 0; i < 90; i++) w.update(idle);
    note('спокойно до знамето', w.player.hp === 3 && w.state === 'play', `ниво ${def.id} ${c.id}`);
  }
}
for (const [k, [a, b]] of Object.entries(sum)) console.log(`${k}: ${a} добре, ${b} зле`);
console.log(bad.length ? 'ПРОБЛЕМИ:\n' + bad.join('\n') : 'Няма проблеми');
if (bad.length) process.exitCode = 1;
