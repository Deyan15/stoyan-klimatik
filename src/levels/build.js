// Сглобява парче от ниво от списък с неща. Височината h е в плочки над земята: 1 е точно върху нея.
// items: [h, x, 'символи', повторения надолу]; интервалът е прозрачен.
// opts: pits [[x, ширина, 'w' за вода]], floor [[x, 'плочки']], roof (редове таван, вътре е сенчесто), flip, wind, flood
export function seg(w, items, { pits = [], floor = [], roof = 0, ...rest } = {}) {
  const row = (ch) => Array(w).fill(ch), a = [], g = [];
  for (let y = 0; y < 13; y++) a.push(row(y < roof ? 'B' : roof ? ':' : '.'));
  for (let y = 0; y < 5; y++) g.push(row('#'));
  const put = (r, x, s) => [...s].forEach((c, i) => {
    if (x + i >= w || x < 0) throw new Error(`„${s}“ излиза от парче с ширина ${w}`);
    if (c !== ' ') r[x + i] = c;
  });
  for (const [x, n, ch = '.'] of pits) for (let y = 0; y < (ch === '.' ? 5 : 4); y++) put(g[y], x, ch.repeat(n));
  for (const [x, s] of floor) put(g[0], x, s);
  for (const [h, x, s, n = 1] of items) for (let i = 0; i < n; i++) put(a[13 - h + i], x, s);
  return { ...rest, a: a.map((r) => r.join('')), g: g.map((r) => r.join('')) };
}
