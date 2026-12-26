// Стоян: главата и торсът са пикселни матрици, крайниците се сглобяват по пози.
import { Pix, mixHex, cached } from '../core/gfx.js';

const STOYAN_PAL = {
  o: '#1b0f14', // контур
  H: '#33211a', h: '#5a3d2c', // коса
  L: '#e9ab77', S: '#cf8b58', s: '#a9653c', d: '#74402a', // лице
  1: '#e2a06b', 2: '#c68050', 3: '#9c5c36', 4: '#693a26', // тяло
  G: '#08080c', g: '#4a4f66', q: '#8f9ab8', // очила
  B: '#2a1a15', b: '#46302a', w: '#b5ada6', // брада
  W: '#ffffff', T: '#b9b4c0', M: '#5a1420', // зъби и уста
  t: '#15172b', u: '#3a4068', // татуировка
  J: '#2f6fd8', j: '#1f4aa0', k: '#6fa4f4', // къси панталони
  F: '#e8432f', f: '#8f1f1c', // джапанки
  R: '#20242e', r: '#ff5a3c', c: '#59d4ff', // дистанционно
};
const HOT_TONE = { L: '#ff9a78', S: '#f0543c', s: '#c02f28', d: '#7c1518', 1: '#f29a70', 2: '#d9694a', 3: '#a84430', 4: '#702a22' };
export const HEAT_STEPS = 5;

function stoyanPalette(level) {
  const p = { ...STOYAN_PAL };
  for (const k in HOT_TONE) p[k] = mixHex(STOYAN_PAL[k], HOT_TONE[k], level / (HEAT_STEPS - 1));
  return p;
}

// Глава 3/4 надясно
const HEAD_ANGRY = [
  '....HHHHHHH....',
  '..HHhhhhhhhHH..',
  '.HHhhhhhhhhhHH.',
  '.HhhLLLSSSSShH.',
  '.HhLLLSSSSSSSs.',
  '.HsSSSddSSddSs.',
  '.sGGGGGGGGGGGGG',
  'SSsSGqgGGSGqgGG',
  'SdsSGgGGGSGgGGG',
  '.sbBsGGGSLsGGGs',
  '..BBBsSSSLLsSs.',
  '..BBBBBBBBBBBB.',
  '..BbBWWTWWTWWB.',
  '..BBBTTMTTMTTB.',
  '..BwBWWTWWTWWB.',
  '...BBBBBbBBwB..',
  '....BBwBBBBB...',
];
const swapRows = (base, rows) => base.map((r, i) => rows[i] || r);
const HEAD_CALM = HEAD_ANGRY;
const HEAD_OPEN = swapRows(HEAD_ANGRY, { 12: '..BbWWTWWTWWWB.', 13: '..BBMMMMMMMMMB.', 14: '..BwWWTWWTWWWB.' });
const HEAD_HAPPY = swapRows(HEAD_ANGRY, { 5: '.HsSSSSSSSSSSs.', 11: '..BBBBBBBBBBWB.', 12: '..BWWTWWTWWTWB.', 13: '..BBWWTWWTWWBB.', 14: '..BwBBBBBBBBBB.' });
const HEAD_SHOCK = swapRows(HEAD_ANGRY, { 5: '.HsSSSSSSSSSSs.', 12: '..BbBWWTWWTBBB.', 13: '..BBBMMMMMMBBB.', 14: '..BwBMMMMMMBBB.' });

const TORSO = [
  '.....2223322....',
  '..112122221122..',
  '.11122222221122.',
  '1111222321112223',
  '1112222321122223',
  '.12222332222233.',
  '..333332333333..',
  '..223233232333..',
  '..322233222333..',
  '...2232322333...',
];

const BUF_W = 56, BUF_H = 48, CX = 27, FEET = 46;
export const STOYAN_ORIGIN = { x: CX, y: FEET };

// Поза: n/f = близка/далечна ръка [лакът x,y, длан x,y] спрямо рамото,
// ln/lf = крак [dx, вдигане, коляно], bob, lean, head [dx,dy], face, prop
const REST_N = [-3, 4, -2, 9], REST_F = [3, 4, 3, 9];

function buildUpright(p, tattooNear) {
  const b = new Pix(BUF_W, BUF_H);
  const bob = p.bob || 0, lean = p.lean || 0;
  const hipY = FEET - 9 + Math.max(0, bob), shY = FEET - 17 + bob;

  const arm = (sx, a, near) => {
    const q = new Pix(BUF_W, BUF_H), y = shY + 1;
    const [ex, ey, hx, hy] = a;
    q.limb(sx, y, sx + ex, y + ey, 6, 5, '1', '2', near ? '3' : '4');
    if (near === tattooNear) {
      // Абстрактна татуировка само над лакътя: остри вълни
      for (let j = -3; j < 9; j++)
        for (let i = -8; i < 9; i++) {
          const X = Math.round(sx) + i, Y = Math.round(y) + j;
          if (!q.get(X, Y)) continue;
          const m = (((i + (j >> 1) * 3) % 4) + 4) % 4;
          if (m < 3) q.set(X, Y, m === 1 ? 'u' : 't');
          else if (j % 3 === 0) q.set(X, Y, 't');
        }
    }
    q.limb(sx + ex, y + ey, sx + hx, y + hy, 4.6, 3.6, '1', near ? '2' : '3', near ? '3' : '4');
    q.limb(sx + hx, y + hy, sx + hx + 0.1, y + hy, 4.4, 4.4, '1', '2', '3');
    if (p.prop === 'remote' && !near) {
      q.rect(Math.round(sx + hx), Math.round(y + hy) - 3, 6, 3, 'R');
      q.set(sx + hx + 5, y + hy - 2, p.hot ? 'r' : 'c');
      q.set(sx + hx + 1, y + hy - 2, 'W');
      q.set(sx + hx + 3, y + hy - 2, 'r');
    }
    return q;
  };
  const leg = (hx, [dx, lift, knee = 0], near) => {
    const q = new Pix(BUF_W, BUF_H);
    const fx = hx + dx, fy = FEET - 2 - lift;
    const kx = (hx + fx) / 2 + knee, ky = (hipY + fy) / 2;
    q.limb(kx, ky, fx, fy - 1, 4.4, 3.4, '1', near ? '2' : '3', '4');
    const sx = Math.round(fx) - 2;
    q.rect(sx, Math.round(fy), 6, 1, near ? '2' : '3');
    q.rect(sx - 1, Math.round(fy) + 1, 8, 1, near ? 'F' : 'f');
    q.set(sx + 3, Math.round(fy), 'F');
    q.limb(hx, hipY, kx, ky, 7, 6.4, near ? 'k' : 'J', near ? 'J' : 'j', 'j');
    return q;
  };

  const nx = CX - 7 + lean, fx = CX + 8 + lean;
  const farFront = p.farFront;
  if (!farFront) b.stamp(arm(fx, p.f || REST_F, false));
  if (p.nearBack) b.stamp(arm(nx, p.n || REST_N, true));
  b.stamp(leg(CX + 3, p.lf || [1, 0], false), 0, 0, 'o');
  b.stamp(leg(CX - 3, p.ln || [-1, 0], true), 0, 0, 'o');
  const waist = new Pix(BUF_W, BUF_H).rect(CX - 6 + Math.round(lean / 2), hipY - 2, 12, 3, 'J').rect(CX - 6 + Math.round(lean / 2), hipY - 2, 12, 1, 'k');
  b.stamp(waist);
  b.stamp(new Pix(BUF_W, BUF_H).mat(TORSO, CX - 8 + lean, shY - 1), 0, 0, '4');
  const [hx, hy] = p.head || [0, 0];
  const headPix = new Pix(BUF_W, BUF_H).mat(p.face || HEAD_ANGRY, CX - 7 + lean + hx, shY - 16 + hy);
  if (p.nearBack !== true && p.nearUnder) b.stamp(arm(nx, p.n || REST_N, true), 0, 0, '4');
  b.stamp(headPix, 0, 0, '4');
  if (farFront) b.stamp(arm(fx, p.f, false), 0, 0, '4');
  if (!p.nearBack && !p.nearUnder) b.stamp(arm(nx, p.n || REST_N, true), 0, 0, '4');
  if (p.sweat) for (const [x, y] of p.sweat) b.set(CX + x, shY + y, 'c');
  return b.outline('o');
}

// Плъзгане и пълзене: ниски пози под 16 пиксела
function buildLow(p, tattooNear) {
  const b = new Pix(BUF_W, BUF_H), y = FEET;
  const tat = (q, x0, y0) => {
    for (let j = 0; j < 4; j++) for (let i = 0; i < 6; i++) if (q.get(x0 + i, y0 + j) && (i + j * 2) % 4 < 2) q.set(x0 + i, y0 + j, (i + j) % 2 ? 'u' : 't');
  };
  if (p.kind === 'slide') {
    const q = new Pix(BUF_W, BUF_H);
    q.limb(CX + 5, y - 5, CX + 15, y - 4 - (p.k || 0), 5, 4, '1', '3', '4');
    q.limb(CX + 5, y - 5, CX + 10, y - 5, 7, 6, 'J', 'j', 'j');
    q.rect(CX + 17, y - 9 - (p.k || 0), 2, 7, 'f');
    b.stamp(q);
    const r = new Pix(BUF_W, BUF_H);
    r.limb(CX + 4, y - 4, CX + 17, y - 3, 5, 4, '1', '2', '3');
    r.limb(CX + 3, y - 4, CX + 10, y - 4, 8, 7, 'k', 'J', 'j');
    r.rect(CX + 19, y - 7, 2, 7, 'F');
    b.stamp(r, 0, 0, 'o');
    b.stamp(new Pix(BUF_W, BUF_H).limb(CX - 6, y - 7, CX + 3, y - 5, 11, 8, '1', '2', '3'), 0, 0, '4');
    const far = new Pix(BUF_W, BUF_H).limb(CX, y - 8, CX + 7, y - 11, 5, 4, '1', '2', '3');
    if (!tattooNear) tat(far, CX - 1, y - 11);
    b.stamp(far, 0, 0, '4');
    b.stamp(new Pix(BUF_W, BUF_H).mat(HEAD_OPEN.slice(1), CX - 17, y - 16), 0, 0, '4');
    const near = new Pix(BUF_W, BUF_H).limb(CX - 3, y - 5, CX - 6, y - 2, 6, 4, '1', '2', '3');
    if (tattooNear) tat(near, CX - 6, y - 8);
    b.stamp(near, 0, 0, '4');
  } else {
    const k = p.k || 0;
    b.stamp(new Pix(BUF_W, BUF_H).limb(CX - 9, y - 6, CX - 15 + k, y - 2, 6, 4, 'J', 'j', 'j'));
    b.rect(CX - 20 + k, y - 4, 2, 4, 'f');
    b.stamp(new Pix(BUF_W, BUF_H).limb(CX - 9, y - 6, CX - 12 - k, y - 2, 7, 5, 'k', 'J', 'j'), 0, 0, 'o');
    b.rect(CX - 17 - k, y - 4, 2, 4, 'F');
    const far = new Pix(BUF_W, BUF_H).limb(CX + 2, y - 7, CX + 4 - k, y - 2, 5, 4, '1', '3', '4');
    if (!tattooNear) tat(far, CX, y - 9);
    b.stamp(far);
    b.stamp(new Pix(BUF_W, BUF_H).limb(CX - 8, y - 8, CX, y - 9, 8, 11, '1', '2', '3'), 0, 0, '4');
    b.stamp(new Pix(BUF_W, BUF_H).mat(HEAD_ANGRY.slice(1), CX + 1, y - 16), 0, 0, '4');
    const near = new Pix(BUF_W, BUF_H).limb(CX - 3, y - 8, CX - 3 + k, y - 2, 6, 4, '1', '2', '3');
    if (tattooNear) tat(near, CX - 6, y - 10);
    b.stamp(near, 0, 0, '4');
  }
  return b.outline('o');
}

const cycle = (n, f) => Array.from({ length: n }, (_, i) => f((i / n) * Math.PI * 2, i));

// fps се брои в стъпки на кадър
export const ANIMS = {
  idle: { t: 28, loop: true, f: [{}, { bob: 1, head: [0, 0], n: [-4, 3, -2, 8], f: [4, 3, 3, 8] }] },
  wipe: {
    t: 9, loop: true,
    f: [
      { nearUnder: false, n: [-4, 1, -1, -6], sweat: [[8, -11]] },
      { n: [-4, -3, 2, -12], sweat: [[9, -9]] },
      { n: [-3, -4, 5, -12], bob: 1 },
      { n: [-3, -4, 9, -12], bob: 1, sweat: [[11, -13]] },
      { n: [-3, -4, 5, -12], bob: 1, sweat: [[13, -10]] },
      { n: [-3, -4, 9, -12], bob: 1, sweat: [[14, -6]] },
      { n: [-5, 1, -8, 4], face: HEAD_OPEN, sweat: [[-18, 6]] },
      { n: [-4, 4, -5, 9], face: HEAD_OPEN, sweat: [[-19, 11]] },
    ],
  },
  walk: {
    t: 6, loop: true,
    f: cycle(6, (a) => ({
      bob: Math.abs(Math.sin(a)) > 0.5 ? -1 : 0,
      ln: [Math.cos(a) * 5, Math.max(0, -Math.sin(a)) * 3], lf: [-Math.cos(a) * 5, Math.max(0, Math.sin(a)) * 3],
      n: [-3 - Math.cos(a) * 2, 4, -2 - Math.cos(a) * 5, 8], f: [2 + Math.cos(a) * 2, 4, 3 + Math.cos(a) * 5, 8],
    })),
  },
  run: {
    t: 4, loop: true,
    f: cycle(6, (a) => ({
      bob: Math.abs(Math.sin(a)) > 0.5 ? -2 : 0, lean: 2, head: [1, 0], face: HEAD_OPEN,
      ln: [Math.cos(a) * 8 - 1, Math.max(0, -Math.sin(a)) * 6 + (Math.cos(a) < -0.4 ? 2 : 0), 1],
      lf: [-Math.cos(a) * 8 - 1, Math.max(0, Math.sin(a)) * 6 + (Math.cos(a) > 0.4 ? 2 : 0), 1],
      n: [-3 - Math.cos(a) * 4, 3, 1 - Math.cos(a) * 7, 3], f: [1 + Math.cos(a) * 4, 3, 5 + Math.cos(a) * 6, 2],
    })),
  },
  jump: { t: 8, f: [{ bob: -1, ln: [-2, 0, -1], lf: [4, 4, 2], n: [-5, -1, -6, -7], f: [4, -3, 5, -9], face: HEAD_OPEN }] },
  fall: { t: 7, loop: true, f: [0, 1].map((k) => ({ ln: [-4, 2 + k, -1], lf: [4, 3 - k, 1], n: [-6, -2 + k, -10, -5 + k * 3], f: [5, -2 + k, 9, -5 + k * 3], face: HEAD_SHOCK })) },
  wall: { t: 8, f: [{ lean: 2, ln: [2, 3, 2], lf: [4, 0, 1], n: [-4, 3, -3, 8], f: [2, -4, 4, -9], farFront: false }] },
  punch: {
    t: 4,
    f: [
      { lean: -2, n: [-6, 2, -3, -1], f: [2, 4, 4, 1] },
      { lean: 4, head: [1, 0], ln: [-6, 0], lf: [5, 0], n: [7, 1, 16, 0], f: [-1, 4, 2, 6], face: HEAD_OPEN },
      { lean: 4, head: [1, 0], ln: [-6, 0], lf: [5, 0], n: [7, 1, 17, 0], f: [-1, 4, 2, 6], face: HEAD_OPEN },
      { lean: 1, n: [1, 4, 6, 3], f: [2, 4, 4, 5] },
    ],
  },
  shoot: { t: 6, f: [{ lean: -1, f: [4, 0, 8, -1], farFront: true, prop: 'remote', ln: [-3, 0], lf: [3, 0] }, { f: [4, 0, 9, 0], farFront: true, prop: 'remote', ln: [-3, 0], lf: [3, 0] }] },
  slide: { t: 6, loop: true, low: true, f: [{ kind: 'slide', k: 0 }, { kind: 'slide', k: 1 }] },
  crouch: { t: 12, loop: true, low: true, f: [{ kind: 'crawl', k: 0 }] },
  crawl: { t: 9, loop: true, low: true, f: [{ kind: 'crawl', k: -2 }, { kind: 'crawl', k: 0 }, { kind: 'crawl', k: 2 }, { kind: 'crawl', k: 0 }] },
  swim: { t: 8, loop: true, f: cycle(4, (a) => ({ lean: 3, head: [1, 0], ln: [-6, 2 + Math.sin(a) * 2, -1], lf: [-2, 2 - Math.sin(a) * 2, 1], n: [3 + Math.cos(a) * 3, Math.sin(a) * 4, 7 + Math.cos(a) * 6, Math.sin(a) * 6], f: [3 - Math.cos(a) * 2, -Math.sin(a) * 3, 6 - Math.cos(a) * 4, -Math.sin(a) * 6] })) },
  sit: { t: 40, loop: true, f: [0, 1].map((k) => ({ bob: 3 + k, face: HEAD_HAPPY, n: [-6, 1, -12, 0], f: [6, 1, 12, 0], ln: [9, 1, 3], lf: [9, 1, 3] })) },
  hug: { t: 20, loop: true, f: [0, 1].map((k) => ({ bob: k, face: HEAD_HAPPY, head: [2, 0], n: [6, 2, 12, -1], f: [4, 0, 9, -5] })) },
  hurt: { t: 8, loop: true, f: [{ lean: -3, head: [-1, 0], ln: [-1, 2], lf: [6, 4, 2], n: [-5, -3, -9, -7], f: [4, -4, 7, -8], face: HEAD_SHOCK }] },
  rage: { t: 4, loop: true, f: [0, 1, 2, 1].map((k) => ({ bob: 1, head: [k - 1, 0], face: k === 1 ? HEAD_ANGRY : HEAD_OPEN, ln: [-3, 0], lf: [3, 0], n: [-6, 1, -5 + (k - 1), -5], f: [6, 1, 5 + (k - 1), -5], farFront: true })) },
  dance: {
    t: 9, loop: true,
    f: [
      { bob: 0, lean: -2, face: HEAD_HAPPY, head: [-1, 0], n: [-5, -2, -9, -9], f: [5, 2, 9, 5], ln: [-4, 0, -2], lf: [4, 2, 2] },
      { bob: 1, face: HEAD_OPEN, n: [-6, 0, -8, -5], f: [6, 0, 9, -5], ln: [-3, 0], lf: [4, 0] },
      { bob: 0, lean: 2, face: HEAD_HAPPY, head: [1, 0], n: [-5, 2, -9, 5], f: [5, -2, 9, -9], farFront: true, ln: [-4, 2, -2], lf: [4, 0, 2] },
      { bob: 1, face: HEAD_OPEN, n: [-6, 0, -8, -5], f: [6, 0, 9, -5], ln: [-4, 0], lf: [3, 0] },
    ],
  },
  katana: {
    t: 8, loop: true,
    f: [
      { lean: -2, face: HEAD_ANGRY, n: [-4, -3, 0, -9], f: [2, -4, 2, -9], farFront: true, ln: [-5, 0], lf: [5, 0] },
      { lean: 3, head: [1, 0], face: HEAD_OPEN, n: [4, 1, 11, 1], f: [4, 2, 11, 3], farFront: true, ln: [-6, 0], lf: [6, 0] },
      { lean: 2, face: HEAD_OPEN, n: [3, 4, 7, 9], f: [3, 4, 8, 9], farFront: true, ln: [-6, 0], lf: [6, 0] },
      { lean: 0, face: HEAD_ANGRY, n: [-5, 0, -8, -4], f: [2, 1, -2, -3], farFront: true, ln: [-4, 0], lf: [4, 0] },
    ],
  },
  win: {
    t: 9, loop: true,
    f: [
      { bob: 1, face: HEAD_HAPPY, n: [-5, 0, -4, -6], f: [5, 0, 4, -6], farFront: true, ln: [-3, 0], lf: [3, 0] },
      { bob: -1, face: HEAD_HAPPY, n: [-5, -3, -4, -11], f: [5, -3, 4, -11], farFront: true, ln: [-3, 0], lf: [3, 0] },
      { bob: -1, face: HEAD_HAPPY, n: [-5, -3, -6, -11], f: [5, -3, 6, -11], farFront: true, ln: [-3, 0], lf: [3, 0] },
    ],
  },
};

// Кадър за посока: татуировката винаги е на лявата му ръка.
// Гледа надясно: лявата е далечната. Гледа наляво: лявата е близката.
export function stoyanFrame(anim, i, dir, heat = 0, hot = false, flip = false) {
  i = Math.max(0, i); // сцените пускат анимации с t, което още не е дошло
  const A = ANIMS[anim], n = A.loop ? i % A.f.length : Math.min(i, A.f.length - 1);
  const usesHot = A.f[n].prop && hot;
  return cached(`st|${anim}|${n}|${dir}|${heat}|${usesHot}|${flip}`, () => {
    const pose = { ...A.f[n], hot }, near = dir < 0;
    const pix = A.low ? buildLow(pose, near) : buildUpright(pose, near);
    return (flip ? pix.upside() : pix).canvas(stoyanPalette(heat), dir < 0);
  });
}

export function drawStoyan(g, anim, t, x, y, { dir = 1, heat = 0, hot = false, sx = 1, sy = 1, flip = false, h = 28 } = {}) {
  const c = stoyanFrame(anim, Math.floor(t / ANIMS[anim].t), dir, heat, hot, flip);
  const ox = dir < 0 ? BUF_W - 1 - CX : CX;
  if (flip) g.drawImage(c, Math.round(x - ox), Math.round(y - h - (BUF_H - FEET)));
  else if (sx === 1 && sy === 1) g.drawImage(c, Math.round(x - ox), Math.round(y - FEET));
  else g.drawImage(c, Math.round(x - ox * sx), Math.round(y - FEET * sy), Math.round(BUF_W * sx), Math.round(BUF_H * sy));
}
