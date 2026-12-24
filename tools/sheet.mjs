// Лист с всички кадри на Стоян, портретите и шрифта -> PNG
import { canvas, savePng } from './headless.mjs';
import { ANIMS, stoyanFrame } from '../src/art/stoyan.js';
import { drawPortrait, MOODS } from '../src/art/portrait.js';
import { drawText } from '../src/core/font.js';
const out = process.argv[2];
let c = canvas(330, 420), g = c.getContext('2d');
g.fillStyle = '#7fb2c8'; g.fillRect(0, 0, 330, 420);
let x = 0, y = 0;
const put = (a, i, d, h) => { if (x > 280) { x = 0; y += 46; } g.drawImage(stoyanFrame(a, i, d, h), x, y); x += 46; };
for (const a in ANIMS) for (let i = 0; i < Math.min(ANIMS[a].f.length, 3); i++) put(a, a === 'wipe' ? i * 2 : i, 1, 0);
put('idle', 0, -1, 0); put('run', 0, -1, 0); put('walk', 1, -1, 0); put('rage', 0, -1, 4); put('idle', 0, 1, 4); put('slide', 0, -1, 0); put('crouch', 0, -1, 0);
savePng(c, out + '/sheet.png', 3);
c = canvas(330, 110); g = c.getContext('2d'); g.fillStyle = '#31506b'; g.fillRect(0, 0, 330, 110);
MOODS.forEach((m, i) => drawPortrait(g, m, i * 66, 0, { t: 10 }));
drawText(g, 'АБВГДЕЖЗИЙКЛМНОПРСТУФХЦЧШЩЪЬЮЯ 0123456789', 2, 70);
drawText(g, 'абвгдежзийклмнопрстуфхцчшщъьюя TikTok live', 2, 84);
drawText(g, '„...Какво направих?“ 10 000 лайка! КЛИМАТИКЪТ МИ!!! 42°C ←→↑↓', 2, 98, { outline: '#000' });
savePng(c, out + '/portraits.png', 4);
