// Клавиатура и сензорни бутони, сведени до общи действия.
const KEYMAP = {
  ArrowLeft: 'left', KeyA: 'left',
  ArrowRight: 'right', KeyD: 'right',
  ArrowUp: 'up', KeyW: 'up',
  ArrowDown: 'down', KeyS: 'down',
  Space: 'jump',
  ShiftLeft: 'run', ShiftRight: 'run',
  KeyL: 'shoot', KeyX: 'shoot', KeyK: 'mode', KeyC: 'mode', KeyJ: 'hit', KeyZ: 'hit',
  KeyP: 'pause', Escape: 'pause', Enter: 'ok',
};

const keysDown = new Set(); // физически натиснати клавиши
export const latch = new Set(); // натиснати от последната стъпка насам
export const touchDown = new Set();

export const input = { down: {}, pressed: {}, touch: false, touchRun: false, tap: null, nextTap: null, onFirst: null };
export function setTouchRun(on) {
  input.touchRun = on;
}

export function firstGesture() {
  if (input.onFirst) input.onFirst();
}

// Извиква се в началото на всяка фиксирана стъпка
export function pollInput() {
  const now = {};
  for (const c of keysDown) now[KEYMAP[c]] = true;
  for (const a of touchDown) now[a] = true;
  if (input.touchRun) now.run = true;
  input.pressed = {};
  for (const a of latch) {
    input.pressed[a] = true;
    now[a] = true; // и най-краткото докосване важи поне една стъпка
  }
  latch.clear();
  input.down = now;
  input.tap = input.nextTap;
  input.nextTap = null;
}

export function clearInput() {
  keysDown.clear();
  touchDown.clear();
  latch.clear();
}

export function initInput() {
  addEventListener('keydown', (e) => {
    const a = KEYMAP[e.code];
    if (!a || e.ctrlKey || e.metaKey || e.altKey) return;
    e.preventDefault();
    if (!e.repeat) {
      keysDown.add(e.code);
      latch.add(a);
    }
    firstGesture();
  });
  addEventListener('keyup', (e) => keysDown.delete(e.code));
  addEventListener('blur', clearInput);
  addEventListener('pointerdown', firstGesture);
  addEventListener('pointerup', firstGesture); // iPhone пуска звука чак при вдигане на пръста
  addEventListener('contextmenu', (e) => e.preventDefault());
}
