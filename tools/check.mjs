// Проверка на данните: дължини на мелодиите и знаци, които липсват в шрифта.
import './headless.mjs';
import fs from 'node:fs';
import { SONGS } from '../src/core/songs.js';
import { parseTrack, noteFreq } from '../src/core/audio.js';
import { hasGlyph } from '../src/core/font.js';
let bad = 0;
for (const [name, s] of Object.entries(SONGS)) {
  const lens = s.tracks.map((t) => { const p = parseTrack(t.n); if (t.w !== 'drum') p.ev.forEach((e) => noteFreq(e.n)); return p.len; });
  const max = Math.max(...lens), ok = s.loop === false || lens.every((l) => max % l === 0);
  console.log(name, lens.join(' '), ok ? 'ok' : 'РАЗМИНАВАНЕ');
  if (!ok) bad++;
}
for (const dir of ['core', 'art', 'game', 'levels', 'scenes']) for (const f of fs.readdirSync('src/' + dir)) {
  const src = fs.readFileSync(`src/${dir}/${f}`, 'utf8').replace(/^\s*\/\/.*$/gm, '').replace(/ \/\/ .*$/gm, '');
  for (const m of src.matchAll(/'([^'\n]*[А-я][^'\n]*)'/g)) for (const ch of m[1]) if (!hasGlyph(ch) && !'[]{}`$_\\'.includes(ch)) { console.log(f, 'няма знак', ch, 'в', m[1]); bad++; }
}
process.exitCode = bad ? 1 : 0;
