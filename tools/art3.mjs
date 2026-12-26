// Лист с героите и фоновете от третия свят: node tools/art3.mjs <папка>
import { canvas, savePng } from './headless.mjs';
const A = await import('../src/art/cast3.js');
await import('../src/art/scenery3.js');
const { ART } = await import('../src/art/objects.js');
const { drawBackground } = await import('../src/art/backgrounds.js');
const { stoyanFrame } = await import('../src/art/stoyan.js');
const out = process.argv[2];
const list = [0, 1, 2, 3].map((f) => A.banditSprite(f, 1, f)).concat([0, 1, 2, 3, 4, 5, 6].map((f) => A.donSprite(f, 1)), ['smug', 'mad', 'beaten'].map(A.donPortrait), [0, 1, 2, 3].map((f) => A.llamaSprite(f, 1)), [0, 1].map((f) => A.parrotSprite(f, 1)), [0, 1, 2].map((f) => A.kickerSprite(f, 1)), [0, 1].map((f) => A.frogSprite(f, 1)), [0, 1].map((f) => A.caimanSprite(f, 1)), [A.planeSide(1), A.hatSprite(0), A.hatSprite(1), ART.spit(), ART.football(0), ART.barrel(0), ART.barrel(1), ART.mango(), ART.goldAc(false), ART.goldAc(true), ART.goldBall(0), ART.muskal()], [0, 1, 2, 3].map((f) => stoyanFrame('dance', f, 1)), [0, 1, 2, 3].map((f) => stoyanFrame('katana', f, 1)));
let c = canvas(400, 340), g = c.getContext('2d'), x = 2, y = 2, h = 0;
g.fillStyle = '#7fb2c8'; g.fillRect(0, 0, 400, 340);
for (const s of list) { if (x + s.width > 398) { x = 2; y += h + 2; h = 0; } g.drawImage(s, x, y); x += s.width + 2; h = Math.max(h, s.height); }
savePng(c, out + '/cast3.png', 3);
const T = ['aero', 'bogota', 'plaza', 'avenida', 'hotel', 'andes', 'coffee', 'jungle', 'mine', 'hacienda', 'night'];
c = canvas(322 * 3, 182 * 4); const q = c.getContext('2d'), k = canvas(320, 180), kg = k.getContext('2d');
T.forEach((t, i) => { drawBackground(kg, t, 60, 60, 0); q.drawImage(k, (i % 3) * 322, Math.floor(i / 3) * 182); });
savePng(c, out + '/bg3.png', 1);
