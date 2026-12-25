// Прогрес и настройки в localStorage. Играта работи и когато той е забранен.
const SAVE_KEY = 'stoyan-klimatik-1';
const blankSave = () => ({
  unlocked: 1,
  seenIntro: false,
  finished: false,
  seenIntro2: false,
  finished2: false,
  heatSeen: false, // показано ли е обяснението за жегата
  levels: {}, // id -> {done, parts:[bool x3], time}
  stats: { time: 0, deaths: 0 },
  settings: { music: 7, sfx: 8, shake: true },
});

export const save = blankSave();

export function loadSave() {
  try {
    const d = JSON.parse(localStorage.getItem(SAVE_KEY) || '{}');
    Object.assign(save.levels, d.levels);
    save.unlocked = Math.min(20, Math.max(d.unlocked || 1, ...Object.keys(save.levels).map((k) => +k + 1)));
    save.seenIntro = !!d.seenIntro;
    save.finished = !!d.finished;
    save.seenIntro2 = !!d.seenIntro2;
    save.finished2 = !!d.finished2;
    if (save.finished) save.unlocked = Math.max(save.unlocked, 11);
    save.heatSeen = !!d.heatSeen;
    Object.assign(save.stats, d.stats);
    Object.assign(save.settings, d.settings);
  } catch (e) {
    console.warn('Записът не може да се прочете, започваме начисто.');
  }
}

export function storeSave() {
  try {
    localStorage.setItem(SAVE_KEY, JSON.stringify(save));
  } catch (e) {
    console.warn('Прогресът не може да се запише.');
  }
}
