// Сензорно управление: пикселни бутони в стила на играта, джойстик и докосване по екрана.
import { makeCanvas, cached, VW, VH } from './gfx.js';
import { drawText } from './font.js';
import { input, touchDown, latch, firstGesture } from './input.js';
import { ART, acSprite } from '../art/objects.js';

const EDGE = '#1a1020', GOLD = '#ffd23c';
const ARROW = ['...W...', '..WWW..', '.WWWWW.', 'WWWWWWW', '..WWW..', '..WWW..', '..WWW..'];
const FIST = ['..WWWWWW...', '.WWwWwWwWW.', '.WWwWwWwWWW', '.WWWWWWWWWW', 'WWWWWWWWWWW', 'WWwwwwWWWWW', '.WWWWWWWWW.', '..WWWWWWW..', '...WWWWW...'];
const REMOTE = ['WWWWWWWWWWW.', 'WccccWwWwWWR', 'WccccWWWWWWR', 'WccccWwWwWWR', 'WWWWWWWWWWW.'];
const CORNERS = ['WWW...WWW', 'W.......W', 'W.......W', '.........', '.........', 'W.......W', 'W.......W', 'WWW...WWW'];
const PAD_PAL = { W: '#ffffff', w: '#c9a07a', c: '#59d4ff', R: '#ff5a3c' };

function stampRows(g, rows, x, y, turn = 0) {
  const h = rows.length, w = rows[0].length;
  rows.forEach((r, j) => {
    for (let i = 0; i < w; i++) {
      if (r[i] === '.') continue;
      const [a, b] = turn === 1 ? [h - 1 - j, i] : turn === 2 ? [i, h - 1 - j] : turn === 3 ? [j, i] : [i, j];
      g.fillStyle = PAD_PAL[r[i]];
      g.fillRect(Math.round(x) + a, Math.round(y) + b, 1, 1);
    }
  });
}
// Плочка с черен контур, златен ръб и дебелина отдолу; натисната потъва
function plate(g, x, y, w, h, fill, on) {
  const put = (a, b, c, d, col) => { g.fillStyle = col; g.fillRect(x + a, y + b, c, d); };
  const down = on ? 2 : 0, H = h - 3;
  put(2, down, w - 4, h - down, EDGE);
  put(0, 2 + down, w, h - 4 - down, EDGE);
  put(1, 1 + down, w - 2, h - 2 - down, EDGE);
  if (!on) put(2, H, w - 4, 2, '#8f5a14');
  put(2, 1 + down, w - 4, H - 1, GOLD);
  put(1, 2 + down, w - 2, H - 3, GOLD);
  put(3, 2 + down, w - 6, H - 3, fill);
  put(2, 3 + down, w - 4, H - 5, fill);
  put(3, 2 + down, w - 6, 1, '#ffffff70');
  put(3, H - 3 + down, w - 6, 2, '#1a102040');
}
const LOOKS = {
  jump: { w: 40, h: 40, fill: '#c8402c', label: 'СКОК', icon: (g) => stampRows(g, ARROW, 16, 8) },
  hit: { w: 34, h: 34, fill: '#a86f38', label: 'УДАР', icon: (g) => stampRows(g, FIST, 11, 6) },
  shoot: { w: 34, h: 34, fill: '#2f6fd8', hotFill: '#d8602c', label: 'ОГЪН', icon: (g) => stampRows(g, REMOTE, 11, 8) },
  mode: { w: 36, h: 34, fill: '#1c4f86', hotFill: '#8f2c1c', icon: (g, hot) => g.drawImage(ART.modeIcon(hot), 13, 5) },
  pause: { w: 24, h: 24, fill: '#2a2140', icon: (g) => { g.fillStyle = '#fff'; g.fillRect(8, 7, 3, 8); g.fillRect(13, 7, 3, 8); } },
  full: { w: 24, h: 24, fill: '#2a2140', icon: (g) => stampRows(g, CORNERS, 8, 7) },
};
function buttonArt(name, on, hot) {
  return cached(`btn${name}${on}${hot}`, () => {
    const L = LOOKS[name], [c, g] = makeCanvas(L.w, L.h);
    plate(g, 0, 0, L.w, L.h, (hot && L.hotFill) || (on && L.onFill) || L.fill, on);
    g.save();
    g.translate(0, on ? 2 : 0);
    L.icon(g, hot);
    const label = name === 'mode' ? (hot ? 'ТОПЛО' : 'СТУД') : L.label;
    if (label) drawText(g, label, L.w / 2 + 0.5, L.h - 15, { align: 'center', outline: EDGE });
    g.restore();
    return c;
  });
}
// Джойстик: кръгла основа с четири стрелки и топка, която следва палеца
const BASE = 76, KNOB = 34, REACH = 19;
const stick = { x: 0, y: 0, on: false };
function disc(g, cx, cy, r, color) {
  g.fillStyle = color;
  for (let y = -r; y < r; y++) {
    const w = Math.round(Math.sqrt(r * r - (y + 0.5) * (y + 0.5)));
    g.fillRect(cx - w, cy + y, w * 2, 1);
  }
}
function baseArt() {
  return cached('joyBase', () => {
    const [c, g] = makeCanvas(BASE, BASE), m = BASE / 2;
    disc(g, m, m, m, EDGE);
    disc(g, m, m, m - 1, '#8f5a14');
    disc(g, m, m - 1, m - 2, GOLD);
    disc(g, m, m - 1, m - 4, '#2a2140');
    disc(g, m, m, m - 9, '#1c1630');
    for (const [x, y, turn] of [[m - 4, 5, 0], [BASE - 13, m - 4, 1], [m - 4, BASE - 14, 2], [5, m - 4, 3]]) stampRows(g, ARROW, x, y, turn);
    return c;
  });
}
function knobArt(on) {
  return cached('joyKnob' + on, () => {
    const [c, g] = makeCanvas(KNOB, KNOB), m = KNOB / 2;
    disc(g, m, m, m, EDGE);
    disc(g, m, m, m - 1, GOLD);
    disc(g, m, m, m - 3, on ? '#d8502c' : '#a8331f');
    disc(g, m, m - 1, m - 4, on ? '#ff7a4a' : '#c8402c');
    disc(g, m - 4, m - 6, 4, '#ffffff70');
    return c;
  });
}
function joyArt() {
  const [c, g] = makeCanvas(BASE, BASE), at = (BASE - KNOB) / 2;
  g.drawImage(baseArt(), 0, 0);
  g.drawImage(knobArt(stick.on), Math.round(at + stick.x * REACH), Math.round(at + stick.y * REACH));
  return c;
}
// Тухлена стена зад екрана
function wallArt() {
  const [c, g] = makeCanvas(32, 16);
  const put = (x, y, w, h, k) => { g.fillStyle = k; g.fillRect(x, y, w, h); };
  put(0, 0, 32, 16, '#120c18');
  for (const [x, y] of [[0, 0], [16, 0], [-8, 8], [8, 8], [24, 8]]) { put(x + 1, y + 1, 14, 6, '#241a30'); put(x + 1, y + 1, 14, 1, '#30243e'); }
  return c;
}

const views = {};
let shown = '', wasPlaying = null;
function paint(canvas, art) {
  if (canvas.width !== art.width || canvas.height !== art.height) {
    canvas.width = art.width;
    canvas.height = art.height;
  }
  const g = canvas.getContext('2d');
  g.clearRect(0, 0, art.width, art.height);
  g.drawImage(art, 0, 0);
}
// Прерисува само при промяна
export function drawPad(hot, playing) {
  if (!input.touch) return;
  if (playing !== wasPlaying) {
    wasPlaying = playing;
    document.body.classList.toggle('quiet', !playing);
    touchDown.clear();
    Object.assign(stick, { x: 0, y: 0, on: false });
  }
  const state = [...touchDown].sort().join() + '|' + Math.round(stick.x * REACH) + '|' + Math.round(stick.y * REACH) + '|' + stick.on + '|' + !!hot;
  if (state === shown) return;
  shown = state;
  for (const name in LOOKS) paint(views[name], buttonArt(name, touchDown.has(name), !!hot));
  paint(views.joy, joyArt());
}

export function initPad(root, screen) {
  const pad = document.createElement('div');
  pad.id = 'pad';
  pad.innerHTML = '<div id="unit"></div><div class="grp dir"></div><div class="grp act"></div><div class="grp mid"></div>';
  root.appendChild(pad);
  root.style.backgroundImage = `url(${wallArt().toDataURL()})`;
  const add = (box, name, w, h) => {
    const c = document.createElement('canvas');
    c.dataset.a = name;
    c.style.width = w * 2 + 'px';
    c.style.height = h * 2 + 'px';
    pad.querySelector(box).appendChild(c);
    views[name] = c;
  };
  for (const [name, box] of [['jump', '.act'], ['shoot', '.act'], ['hit', '.act'], ['mode', '.act'], ['pause', '.mid']]) add(box, name, LOOKS[name].w, LOOKS[name].h);
  add('.mid', 'full', 24, 24);
  add('.dir', 'joy', BASE, BASE);
  if (!document.fullscreenEnabled) views.full.style.display = 'none';

  // Климатик и подсказка между екрана и бутоните при изправен телефон
  const [unit, ug] = makeCanvas(172, 46);
  ug.drawImage(acSprite(), 54, 0);
  drawText(ug, 'ЗАВЪРТИ ТЕЛЕФОНА', 86, 30, { align: 'center', color: '#bff1ff', outline: EDGE });
  pad.querySelector('#unit').appendChild(unit);

  const showPad = () => {
    if (input.touch) return;
    input.touch = true;
    document.body.classList.add('touch');
    dispatchEvent(new Event('resize'));
  };
  if (matchMedia('(pointer: coarse)').matches) showPad();
  addEventListener('touchstart', showPad, { passive: true });

  // Топката следва палеца и извън основата. Посоката е ясна: настрани върви с една скорост,
  // а надолу иска по-ясно движение, за да не кляка Стоян по погрешка
  const dirs = (t) => {
    const r = views.joy.getBoundingClientRect(), R = r.width / 2, out = [];
    const x = (t.clientX - r.left - R) / R, y = (t.clientY - r.top - R) / R, d = Math.hypot(x, y), k = d > 1 ? 1 / d : 1;
    Object.assign(stick, { x: x * k, y: y * k, on: true });
    if (Math.abs(x) > 0.2 && Math.abs(x) > Math.abs(y) * 0.5) out.push(x > 0 ? 'right' : 'left');
    if (Math.abs(y) > 0.4 && Math.abs(y) > Math.abs(x) * 0.9) out.push(y > 0 ? 'down' : 'up');
    return out;
  };
  // Приема и докосване малко встрани от бутона
  const nearest = (t) => {
    let best = null, d0 = 11;
    for (const name of ['jump', 'shoot', 'hit', 'mode']) {
      const r = views[name].getBoundingClientRect();
      const d = Math.hypot(Math.max(r.left - t.clientX, 0, t.clientX - r.right), Math.max(r.top - t.clientY, 0, t.clientY - r.bottom));
      if (d < d0) { d0 = d; best = name; }
    }
    return best;
  };
  const track = (e) => {
    e.preventDefault();
    const now = new Set();
    let held = false;
    for (const t of e.touches) {
      const zone = t.target.closest ? t.target.closest('.grp') : null;
      if (!zone) continue;
      if (zone.classList.contains('dir')) {
        held = true;
        dirs(t).forEach((a) => now.add(a));
      }
      else if (zone.classList.contains('act')) { const a = nearest(t); if (a) now.add(a); }
      else if (t.target.dataset.a === 'pause') now.add('pause');
    }
    if (e.type === 'touchend') for (const t of e.changedTouches) if (t.target.dataset.a === 'full') toggleFull();
    if (!held) Object.assign(stick, { x: 0, y: 0, on: false });
    for (const a of now) if (!touchDown.has(a)) latch.add(a);
    touchDown.clear();
    for (const a of now) touchDown.add(a);
    firstGesture();
  };
  for (const ev of ['touchstart', 'touchmove', 'touchend', 'touchcancel']) pad.addEventListener(ev, track, { passive: false });
  // Докосване по самия екран: точка в игрови пиксели
  screen.addEventListener('pointerdown', (e) => {
    const r = screen.getBoundingClientRect();
    input.nextTap = { x: ((e.clientX - r.left) / r.width) * VW, y: ((e.clientY - r.top) / r.height) * VH };
  });
}
async function toggleFull() {
  try {
    if (document.fullscreenElement) await document.exitFullscreen();
    else {
      await document.documentElement.requestFullscreen();
      if (screen.orientation && screen.orientation.lock) await screen.orientation.lock('landscape');
    }
  } catch (e) {
    // Някои телефони не позволяват цял екран или заключване; играта върви и без тях
  }
}
