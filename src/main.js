// Старт, мащабиране, фиксирана стъпка и преходи между екраните.
import { VW, VH } from './core/gfx.js';
import { drawText } from './core/font.js';
import { input, initInput, pollInput } from './core/input.js';
import { initPad, drawPad } from './core/touchpad.js';
import { initAudio, sleepAudio } from './core/audio.js';
import { loadSave } from './core/save.js';
import { TitleScene, HeroScene, PlayScene, ResultScene, OverScene, DebugScene } from './scenes/scenes.js';
import { IntroScene, EndingScene } from './scenes/story.js';
import { Intro2Scene, RescueScene, Ending2Scene } from './scenes/story2.js';
import { Intro3Scene, GangScene, Show3Scene, Ending3Scene } from './scenes/story3.js';
import { DriveScene } from './scenes/drive.js';
import { MapScene, CreditsScene } from './scenes/map.js';
import { LEVELS } from './levels/index.js';

const SCENES = { title: TitleScene, hero: HeroScene, play: PlayScene, result: ResultScene, over: OverScene, debug: DebugScene, intro: IntroScene, ending: EndingScene, map: MapScene, credits: CreditsScene, intro2: Intro2Scene, rescue: RescueScene, ending2: Ending2Scene, intro3: Intro3Scene, gang: GangScene, show3: Show3Scene, ending3: Ending3Scene };
const STEP = 1000 / 60;
const params = new URLSearchParams(location.search);

const game = {
  debug: params.get('debug') === '1',
  god: false,
  boxes: false,
  scene: null,
  next: null,
  fade: 0, // 0 = няма преход, 1..14 затваряне, 15..28 отваряне
  go(name, args = {}) {
    if (!this.next) {
      this.next = [name, args];
      this.fade = 1;
    }
  },
};

const screen = document.getElementById('c');
const ctx = screen.getContext('2d');

function resize() {
  const box = document.getElementById('wrap').getBoundingClientRect(), dpr = devicePixelRatio || 1;
  // Цяло число физически пиксели за всеки игрови пиксел
  // На телефон с гъст екран разликата не личи, затова се запълва целият
  const fit = Math.min((box.width * dpr) / VW, (box.height * dpr) / VH);
  const k = input.touch && dpr >= 2 ? fit : Math.max(1, Math.floor(fit));
  screen.style.width = (VW * k) / dpr + 'px';
  screen.style.height = (VH * k) / dpr + 'px';
}

function step() {
  pollInput();
  if (game.fade > 0) {
    game.fade++;
    if (game.fade === 14) {
      const [name, args] = game.next;
      game.next = null;
      game.scene = new (name === 'play' && LEVELS[args.level].drive ? DriveScene : SCENES[name])(game, args);
    }
    if (game.fade > 28) game.fade = 0;
    if (game.fade > 0 && game.fade < 14) return;
  }
  game.scene.update();
}

function draw() {
  ctx.imageSmoothingEnabled = false;
  game.scene.draw(ctx);
  if (game.fade) {
    // Преход: щори като на климатик
    const k = game.fade < 14 ? game.fade / 13 : (28 - game.fade) / 14;
    ctx.fillStyle = '#120c18';
    for (let y = 0; y < VH; y += 18) ctx.fillRect(0, y, VW, Math.ceil(18 * k));
  }
  const sc = game.scene;
  // Бутоните ги има само докато се играе; менютата, картата и историите са с докосване
  const busy = sc.world && !sc.paused && !(sc.card > 12) && !sc.world.freezeInput && sc.world.state !== 'won';
  drawPad(sc.world && sc.world.player.hotMode, !busy ? 'off' : sc.padMode || 'play');
  if (game.debug) drawText(ctx, `${fps} FPS`, 4, VH - 10, { color: '#8dff9a', outline: '#000' });
}

let last = 0, acc = 0, fps = 0, frames = 0, fpsAt = 0;
function frame(now) {
  requestAnimationFrame(frame);
  acc += Math.min(now - last, 100);
  last = now;
  frames++;
  if (now - fpsAt > 500) {
    fps = Math.round((frames * 1000) / (now - fpsAt));
    frames = 0;
    fpsAt = now;
  }
  let ran = false;
  while (acc >= STEP - 0.5) {
    step();
    acc = Math.max(0, acc - STEP);
    ran = true;
  }
  if (ran) draw();
}

loadSave();
input.onFirst = initAudio;
initInput();
initPad(document.body, screen);
addEventListener('resize', resize);
new ResizeObserver(resize).observe(document.getElementById('wrap'));
resize();
game.scene = new TitleScene(game);
// Излизане от раздела спира играта на пауза
document.addEventListener('visibilitychange', () => {
  const s = game.scene;
  sleepAudio(document.hidden);
  if (document.hidden && s instanceof PlayScene && !s.paused && !s.card && s.world.state === 'play') s.setPause(true);
});

if (game.debug) {
  addEventListener('keydown', (e) => {
    const m = /^Digit([1-9])$/.exec(e.code), w = game.scene.world;
    if (!m || !w) return;
    const c = w.ents.filter((q) => q.sag === undefined && q.k !== undefined && q.on !== undefined).sort((a, b) => a.x - b.x)[m[1] - 1];
    if (c) Object.assign(w.player, { x: c.x + 2, y: c.y + 4, vx: 0, vy: 0, heat: 0, hp: 3 });
  });
  window.__game = { game, step, draw, input, frame: screen };
}
requestAnimationFrame(frame);
