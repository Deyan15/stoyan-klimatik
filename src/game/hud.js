// Индикатори по време на игра.
import { VW, VH, clamp, mixHex } from '../core/gfx.js';
import { drawText, textWidth } from '../core/font.js';
import { ART } from '../art/objects.js';
import { save } from '../core/save.js';
import { stoyanFrame, STOYAN_ORIGIN, HEAT_STEPS } from '../art/stoyan.js';

const O = '#1a1020';
export function drawHud(g, w) {
  const p = w.player, run = w.run;
  // Лице, живот, животи
  g.fillStyle = O;
  g.fillRect(4, 4, 22, 20);
  g.fillStyle = p.heat > 80 && w.t % 20 < 10 ? '#ff7a4a' : '#5a86a8';
  g.fillRect(5, 5, 20, 18);
  const lv = clamp(Math.floor((p.heat - 35) / 13), 0, HEAT_STEPS - 1);
  g.drawImage(stoyanFrame('idle', 0, 1, lv), STOYAN_ORIGIN.x - 9, 12, 18, 17, 6, 6, 18, 17);
  for (let i = 0; i < Math.max(3, p.hp); i++) drawText(g, '♥', 30 + i * 9, 3, { color: i > 2 ? '#ffc62e' : i < p.hp ? '#ff4a5c' : '#5a4a5c', outline: O });
  drawText(g, '×' + run.lives, p.hp > 3 ? 69 : 60, 4, { outline: O });

  // Жега
  const x = 30, y = 15, W = 62, k = p.heat / 100, hot = p.heat > 80 && w.t % 16 < 8;
  g.fillStyle = O;
  g.fillRect(x - 1, y - 1, W + 2, 9);
  g.fillStyle = '#4a3c50';
  g.fillRect(x, y, W, 7);
  const n = Math.round(W * k);
  for (let i = 0; i < n; i++) {
    g.fillStyle = hot ? '#fff' : mixHex('#ffd84a', '#e8221c', i / W);
    g.fillRect(x + i, y, 1, 7);
  }
  g.fillStyle = '#ffffff50';
  g.fillRect(x, y + 1, n, 1);
  drawText(g, 'ЖЕГА', x + W + 4, y, { color: hot ? '#ff7a4a' : p.cooling ? '#8ff0ff' : '#fff', outline: O });

  // Обяснение на жегата: веднъж при половин скала и всеки път преди прегряване
  if (p.heat < 45) w.heatTip = Math.min(w.heatTip || 0, 0);
  if (p.heat >= 50 && !save.heatSeen) {
    save.heatSeen = true;
    w.heatTip = 300;
  }
  if (w.heatTip > 0) w.heatTip--;
  if (w.state === 'play' && !(w.boss && w.boss.lockCam) && (p.heat > 80 || w.heatTip > 0)) {
    const L = p.cooling ? ['ОХЛАЖДАШ СЕ...'] : p.heat > 80 ? ['ОЩЕ МАЛКО И ГУБИШ ЖИВОТ!', 'ТЪРСИ СЯНКА, АЙРЯН ИЛИ ВЕНТИЛАТОР'] : ['ПЪЛНА СКАЛА „ЖЕГА“ = ГУБИШ ЖИВОТ.', 'ОХЛАЖДАТ ТЕ СЯНКА, АЙРЯН, ВЕНТИЛАТОР, ВОДА'];
    const lw = Math.max(...L.map(textWidth)) + 12;
    g.fillStyle = '#1a1020d0';
    g.fillRect(Math.round(VW / 2 - lw / 2), 26, lw, 4 + L.length * 11);
    L.forEach((s, i) => drawText(g, s, VW / 2, 29 + i * 11, { align: 'center', color: i || !hot ? '#fff' : '#ffe36b' }));
  }

  // Режим
  const mx = VW / 2 + 22;
  g.fillStyle = O;
  g.fillRect(mx - 27, 4, 58, 14);
  g.fillStyle = p.hotMode ? '#8f2c1c' : '#1c4f86';
  g.fillRect(mx - 26, 5, 56, 12);
  g.drawImage(ART.modeIcon(p.hotMode), mx - 25, 6);
  drawText(g, p.hotMode ? 'ТОПЛО' : 'СТУД', mx - 11, 8);

  // Бос и предмети
  if (w.boss && w.boss.hud) {
    const b = w.boss, bw = 120, bx = VW / 2 - bw / 2;
    g.fillStyle = O;
    g.fillRect(bx - 2, VH - 14, bw + 4, 9);
    for (let i = 0; i < b.maxHp; i++) {
      g.fillStyle = i < b.hp ? '#4bb4e8' : '#3a3444';
      g.fillRect(bx + Math.round((i * bw) / b.maxHp), VH - 12, Math.round(bw / b.maxHp) - 1, 5);
    }
    drawText(g, b.title, VW / 2, VH - 24, { align: 'center', outline: O });
  }
  if (p.fan) g.drawImage(ART.handFan(), 4, 28);
  if (p.slip) g.drawImage(ART.slipper(0), p.fan ? 20 : 4, 31);

  // Стотинки и части
  g.drawImage(ART.coin(0), VW - 42, 3);
  drawText(g, String(run.coins % 100).padStart(2, '0'), VW - 6, 6, { outline: O, align: 'right' });
  for (let i = 0; i < 3; i++) {
    if (!run.parts[i]) g.globalAlpha = 0.28;
    g.drawImage(ART.part(i), VW - 100 + i * 18, 3);
    g.globalAlpha = 1;
  }
}
