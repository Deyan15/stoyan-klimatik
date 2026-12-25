// Нивата с Голфа: същата рамка като другите нива, но светът е гонка.
import { VW, VH } from '../core/gfx.js';
import { drawText } from '../core/font.js';
import { input } from '../core/input.js';
import { PlayScene, panelBox, INK } from './scenes.js';
import { Race, drawRaceHud } from '../game/race.js';

const KEYS = [['↑  W', 'ГАЗ'], ['↓  S', 'СПИРАЧКА'], ['← →  A D', 'ВОЛАН'], ['SPACE', 'НИТРО'], ['↓ + ← →', 'ДРИФТ: ПЪЛНИ НИТРОТО'], ['J', 'АННА МЯТА ЧЕХЪЛ (НИВО 8)'], ['P  ESC', 'ПАУЗА']];
const TOUCH = [['ВОЛАН', 'ВЪРТИ С ПАЛЕЦ'], ['ГАЗ', 'ДРЪЖ ГО НАТИСНАТ'], ['СПРИ', 'СПИРАЧКА'], ['НИТРО', 'УСКОРЕНИЕ'], ['СПРИ + ЗАВОЙ', 'ДРИФТ: ПЪЛНИ НИТРОТО'], ['АННА', 'ЧЕХЪЛ ПО КАМИОНА (НИВО 8)'], ['II', 'ПАУЗА']];

export class DriveScene extends PlayScene {
  makeWorld(def, run) {
    return new Race(def, run);
  }
  get padMode() {
    return this.def.drive.truck ? 'drive2' : 'drive';
  }
  hud(g, w) {
    drawRaceHud(g, w);
  }
  controls(g) {
    panelBox(g, 10, 8, 300, 164);
    drawText(g, 'УПРАВЛЕНИЕ НА ГОЛФА', VW / 2, 14, { scale: 2, align: 'center', color: '#ffd23c', outline: INK });
    (input.touch ? TOUCH : KEYS).forEach(([k, v], i) => {
      drawText(g, k, 18, 40 + i * 15, { color: '#8ff0ff' });
      drawText(g, v, 104, 40 + i * 15);
    });
    drawText(g, input.touch ? 'ДОКОСНИ: НАЗАД' : 'SPACE: НАЗАД', VW / 2, VH - 22, { align: 'center', color: '#ffe36b' });
  }
}
