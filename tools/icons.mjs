// Рисува иконите и корицата от графиката на играта: node tools/icons.mjs
import { canvas, savePng } from './headless.mjs';
const { drawPortrait } = await import('../src/art/portrait.js');
const { drawBackground } = await import('../src/art/backgrounds.js');
const { drawText } = await import('../src/core/font.js');
const { acSprite } = await import('../src/art/objects.js');
const { drawScarf } = await import('../src/art/foes.js');
function icon(size, file) {
  const a = canvas(96, 96), g = a.getContext('2d');
  g.fillStyle = '#c8402c'; g.fillRect(0, 0, 96, 96);
  g.fillStyle = '#e86a30';
  for (let y = 0; y < 96; y += 12) g.fillRect(0, y, 96, 5);
  drawPortrait(g, 'angry', 16, 18, { t: 0 });
  g.fillStyle = '#ffd23c'; g.fillRect(0, 82, 96, 3);
  g.fillStyle = '#1a1020'; g.fillRect(0, 85, 96, 11);
  const c = canvas(size, size), q = c.getContext('2d');
  q.drawImage(a, 0, 0, 96, 96, 0, 0, size, size);
  savePng(c, file, 1);
}
icon(180, 'web/icon-180.png');
icon(192, 'web/icon-192.png');
icon(512, 'web/icon-512.png');
icon(192, 'android/res/mipmap/icon.png');
// Корица: важното е в средата, за да не се реже на тесен екран
const c = canvas(320, 180), g = c.getContext('2d');
drawBackground(g, 'panel', 30, 70, 40);
g.drawImage(acSprite(), 176, 50);
drawScarf(g, 238, 60, 300, 40, 40, 2);
drawText(g, 'СТОЯН', 160, 12, { scale: 3, align: 'center', color: '#ffd23c', outline: '#1a1020' });
drawPortrait(g, 'angry', 80, 52, { t: 0, scale: 2 });
savePng(c, 'web/cover.png', 3);
