import { LEVEL1 } from './level1.js';
import { LEVEL2 } from './level2.js';
import { LEVEL3 } from './level3.js';
import { LEVEL4 } from './level4.js';
import { LEVEL5 } from './level5.js';
import { LEVEL6 } from './level6.js';
import { LEVEL7 } from './level7.js';
import { LEVEL8 } from './level8.js';
import { LEVEL9 } from './level9.js';
import { LEVEL10, ARENA } from './level10.js';
import { LEVEL11 } from './level11.js';
import { LEVEL12 } from './level12.js';
import { LEVEL13 } from './level13.js';
import { LEVEL14 } from './level14.js';
import { LEVEL15 } from './level15.js';
import { LEVEL16 } from './level16.js';
import { LEVEL17 } from './level17.js';
import { LEVEL18 } from './level18.js';
import { LEVEL19 } from './level19.js';
import { LEVEL20, ARENA2 } from './level20.js';
import { LEVEL21 } from './level21.js';
import { LEVEL22 } from './level22.js';
import { LEVEL23 } from './level23.js';
import { LEVEL24 } from './level24.js';
import { LEVEL25 } from './level25.js';
import { LEVEL26 } from './level26.js';
import { LEVEL27 } from './level27.js';
import { LEVEL28 } from './level28.js';
import { LEVEL29 } from './level29.js';
import { LEVEL30, ARENA3 } from './level30.js';

// След нива 10, 20 и 30 стои битката с боса; на картата тя е част от нивото преди нея
export const LEVELS = [LEVEL1, LEVEL2, LEVEL3, LEVEL4, LEVEL5, LEVEL6, LEVEL7, LEVEL8, LEVEL9, LEVEL10, ARENA,
  LEVEL11, LEVEL12, LEVEL13, LEVEL14, LEVEL15, LEVEL16, LEVEL17, LEVEL18, LEVEL19, LEVEL20, ARENA2,
  LEVEL21, LEVEL22, LEVEL23, LEVEL24, LEVEL25, LEVEL26, LEVEL27, LEVEL28, LEVEL29, LEVEL30, ARENA3];
export const levelIndex = (id) => id - 1 + Math.floor((id - 1) / 10);
