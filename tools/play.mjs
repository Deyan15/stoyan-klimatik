// Пуска сценарий без браузър: node tools/play.mjs <изходна папка> <сценарий.json>
import { canvas, savePng } from './headless.mjs';
import fs from 'node:fs';
const [, , out, script] = process.argv;
const { TitleScene, HeroScene, PlayScene, ResultScene, OverScene, DebugScene } = await import('../src/scenes/scenes.js');
const { IntroScene, EndingScene } = await import('../src/scenes/story.js');
const { Intro2Scene, RescueScene, Ending2Scene } = await import('../src/scenes/story2.js');
const { Intro3Scene, GangScene, Show3Scene, Ending3Scene } = await import('../src/scenes/story3.js');
const { DriveScene } = await import('../src/scenes/drive.js');
const { MapScene, CreditsScene } = await import('../src/scenes/map.js');
const { save } = await import('../src/core/save.js');
const { input } = await import('../src/core/input.js');
const { newRun } = await import('../src/game/run.js');
const { LEVELS } = await import('../src/levels/index.js');
const c = canvas(320, 180), g = c.getContext('2d');
const S = { title: TitleScene, hero: HeroScene, play: PlayScene, result: ResultScene, over: OverScene, debug: DebugScene, intro: IntroScene, ending: EndingScene, map: MapScene, credits: CreditsScene, intro2: Intro2Scene, rescue: RescueScene, ending2: Ending2Scene, intro3: Intro3Scene, gang: GangScene, show3: Show3Scene, ending3: Ending3Scene };
const shots = [];
const game = { scene: null, god: false, go(n, a = {}) { this.scene = new (n === 'play' && LEVELS[a.level].drive ? DriveScene : S[n])(this, a); } };
for (const [cmd, ...a] of JSON.parse(fs.readFileSync(script, 'utf8'))) {
  if (cmd === 'unlock') { save.unlocked = 30; save.seenIntro2 = save.seenIntro3 = true; save.levels[2] = { done: true, parts: [true, true, false], time: 5000 }; save.levels[1] = { done: true, parts: [true, true, true], time: 5000 }; }
  else if (cmd === 'go') game.go(a[0], a[1]);
  else if (cmd === 'boss') { game.go('play', { level: 10, run: { ...newRun(), phase: a[0] } }); game.scene.card = 0; game.scene.world.god = true; }
  else if (cmd === 'simon') { game.go('play', { level: 21, run: { ...newRun(), phase: a[0] } }); game.scene.card = 0; game.scene.world.god = true; }
  else if (cmd === 'don') { game.go('play', { level: 32, run: { ...newRun(), phase: a[0] } }); game.scene.card = 0; game.scene.world.god = true; }
  else if (cmd === 'skip') game.scene.card = 0;
  else if (cmd === 'at') { Object.assign(game.scene.world.player, { x: a[0] * 16, y: a[1] * 16 - 28, vx: 0, vy: 0 }); game.scene.world.snapCamera(); }
  else if (cmd === 'set') Object.assign(game.scene.world.player, a[0]);
  else if (cmd === 'step') for (let i = 0; i < a[0]; i++) { const d = {}; for (const k of a[1] || []) d[k] = true; input.pressed = {}; for (const k in d) if (!input.down[k]) input.pressed[k] = true; input.down = d; game.scene.update(); }
  else if (cmd === 'shot') { game.scene.draw(g); const k = canvas(320, 180); k.getContext('2d').drawImage(c, 0, 0); shots.push(k); }
  else if (cmd === 'grid') { const r = canvas(322 * 2, 182 * Math.ceil(shots.length / 2)); shots.forEach((k, i) => r.getContext('2d').drawImage(k, (i % 2) * 322, (i >> 1) * 182)); savePng(r, `${out}/${a[0]}.png`, 2); shots.length = 0; }
  else if (cmd === 'map') {
    const w = game.scene.world, m = canvas(w.pw, w.ph), q = m.getContext('2d');
    const ys = []; for (let y = 0; y < w.ph - 180; y += 180) ys.push(y); ys.push(w.ph - 180);
    w.lava = 1e5;
    for (let x = 0; x < w.pw; x += 320) for (const y of ys) { w.cam.x = Math.min(x, w.pw - 320); w.cam.y = y; w.render(g); q.drawImage(c, w.cam.x, y); }
    if (w.pw < 400) { const r = canvas(w.pw * 3 + 20, 560); for (let i = 0; i < 3; i++) r.getContext('2d').drawImage(m, i * (w.pw + 10), -i * 545); savePng(r, `${out}/${a[0]}.png`, 1); }
    else { const n = 3, r = canvas(Math.ceil(w.pw / n), w.ph * n); for (let i = 0; i < n; i++) r.getContext('2d').drawImage(m, -i * r.width, i * w.ph); savePng(r, `${out}/${a[0]}.png`, 1); }
  }
  else if (cmd === 'log') { const p = game.scene.world.player; console.log(a[0], Math.round(p.x / 1.6) / 10, Math.round(p.bottom / 1.6) / 10, p.anim, 'hp', p.hp, game.scene.world.state); }
}
