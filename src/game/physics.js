// Сблъсъци: движение пиксел по пиксел с остатък, без преминаване през стени.
export const SOLID = new Set(['#', 'B', 'X', 'I', 'J', 'N', 'm', '{', '}', '4', '5']);
// { и } са движещи се ленти, 4 и 5 са плочки на дансинга, които се редуват
// w спокойна, < > ^ течения, W под напрежение
export const WATER = new Set(['w', '<', '>', '^', 'W']);
export const ONEWAY = new Set(['=', 'F']);

export function moveX(world, e, dx) {
  e.rx += dx;
  let n = Math.round(e.rx);
  e.rx -= n;
  const s = Math.sign(n);
  for (; n; n -= s) {
    if (world.solidRect(e.x + s, e.y, e.w, e.h)) {
      e.rx = 0;
      return true;
    }
    e.x += s;
  }
  return false;
}

export function moveY(world, e, dy, nudge = 0) {
  e.ry += dy;
  let n = Math.round(e.ry);
  e.ry -= n;
  const s = Math.sign(n);
  for (; n; n -= s) {
    if (s > 0 ? world.floorUnder(e) : world.solidRect(e.x, e.y - 1, e.w, e.h)) {
      // Прощава ръбове: изместваме героя с няколко пиксела встрани от ъгъла
      if (s < 0 && nudge) {
        let moved = false;
        for (let k = 1; k <= nudge && !moved; k++)
          for (const d of [k, -k])
            if (!world.solidRect(e.x + d, e.y - 1, e.w, e.h) && !world.solidRect(e.x + d, e.y, e.w, e.h)) {
              e.x += d;
              moved = true;
              break;
            }
        if (moved) {
          e.y -= 1;
          continue;
        }
      }
      e.ry = 0;
      return true;
    }
    e.y += s;
  }
  return false;
}
