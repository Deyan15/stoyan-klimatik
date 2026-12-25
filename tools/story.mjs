// Колко секунди стои на екрана всеки момент от историята: node tools/story.mjs
import './headless.mjs';
const { IntroScene, EndingScene } = await import('../src/scenes/story.js');
const { Intro2Scene, RescueScene, Ending2Scene } = await import('../src/scenes/story2.js');
const { input } = await import('../src/core/input.js');
for (const [name, S] of [['Начало', IntroScene], ['Финал', EndingScene], ['Начало 2', Intro2Scene], ['Спасяване', RescueScene], ['Финал 2', Ending2Scene]]) {
  let end = false, last = 0, all = 0;
  const s = new S({ go() { end = true; } }), out = [];
  for (let f = 0; f < 60 * 240 && !end; f++) {
    const i = s.i;
    input.pressed = { hit: f % 40 === 0 };
    s.update();
    all++;
    if (s.i !== i || end) { out.push(((f - last) / 60).toFixed(1)); last = f; }
  }
  console.log(name, out.join(' | '), 'общо', (all / 60).toFixed(0), 'сек', end ? '' : 'НЕ СВЪРШВА');
}
