// Прост играч за ниво 1. Пуска се в конзолата при ?debug=1 и играе с истински клавишни събития.
(() => {
  const { game, step } = window.__game, held = new Set();
  const CODE = { left: 'ArrowLeft', right: 'ArrowRight', down: 'ArrowDown', run: 'ShiftLeft', jump: 'Space', shoot: 'KeyL', mode: 'KeyK', hit: 'KeyJ' };
  const set = (want) => {
    for (const k in CODE) {
      if (want[k] && !held.has(k)) { held.add(k); dispatchEvent(new KeyboardEvent('keydown', { code: CODE[k] })); }
      if (!want[k] && held.has(k)) { held.delete(k); dispatchEvent(new KeyboardEvent('keyup', { code: CODE[k] })); }
    }
  };
  game.next = null; game.fade = 0;
  game.go('play', { level: 0 });
  while (game.fade < 14) step();
  const log = [];
  let dir = 1, jumpT = 0, coolJ = 0, n = 0, lastX = 0, still = 0;
  for (; n < 60 * 240; n++) {
    const s = game.scene, w = s.world;
    if (!w || s.constructor.name !== 'PlayScene') break;
    if (s.card) { set({ jump: n % 20 < 3 }); step(); continue; }
    if (w.state !== 'play') { set({}); step(); continue; }
    const p = w.player, k = { run: true }, T = (dx, y) => w.tile(Math.floor((p.cx + dx) / 16), Math.floor(y / 16));
    if (jumpT > 0) jumpT--;
    if (coolJ > 0) coolJ--;
    if (p.ground) dir = 1;
    const foe = w.ents.find((e) => e.foe && !e.out && Math.abs(e.y + e.h - p.bottom) < 20 && e.x - p.x > -4 && e.x - p.x < 30);
    const head = T(16, p.y + 4), foot = T(16, p.bottom - 6), ice = [20, 40, 60].some((d) => T(d, p.bottom - 6) === 'I');
    const low = p.ground && 'B'.includes(T(14, p.bottom - 20)) && foot === '.';
    if (foe || foot === 'X' || head === 'X') k.hit = n % 4 < 2;
    else if (ice) { if (!p.hotMode) k.mode = n % 4 < 2; else k.shoot = n % 4 < 2; }
    if (low || p.low) k.down = true;
    else if (!ice) {
      const tramp = w.ents.some((e) => e.sag !== undefined && e.x - p.x > 0 && e.x - p.x < 40 && e.y < p.bottom && e.y > p.y - 20);
      const wallAhead = foot === 'B' || foot === '#', edge = !w.floorUnder({ x: p.x + 5, y: p.y, w: p.w, h: p.h });
      if (p.ground && !coolJ && (tramp || wallAhead || edge)) { jumpT = 40; coolJ = 6; }
      if (!p.ground && p.wall && p.vy > -1 && !coolJ && w.tile(Math.floor((p.cx + p.wall * 14) / 16), Math.floor((p.y - 2) / 16)) === 'B') { jumpT = 0; dir = -p.wall; coolJ = 12; k.kick = 1; }
      if (p.swimming) jumpT = n % 14 < 7 ? 2 : 0;
      if (coolJ === 11) jumpT = 34;
      if (p.springy) jumpT = 2;
    }
    k[dir > 0 ? 'right' : 'left'] = !foe && !(ice && !k.down);
    k.jump = jumpT > 0;
    still = Math.abs(p.x - lastX) > 40 ? ((lastX = p.x), 0) : still + 1;
    if (still > 900) { log.push(`заседна на ${(p.x / 16).toFixed(1)},${(p.bottom / 16).toFixed(1)}`); break; }
    set(k); step();
  }
  set({});
  const s = game.scene, r = s.run || {};
  return { scene: s.constructor.name, sec: Math.round(n / 60), coins: r.coins, deaths: r.deaths, parts: r.parts, x: s.world && s.world.player.x / 16, hp: s.world && s.world.player.hp, log };
})()
