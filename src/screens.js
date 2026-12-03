// 画布里的整屏界面：游戏画面四周的石墙、左边的属性栏、右边的道具栏、暂停页、选角界面。
// 坐标都是"逻辑像素"：整张画布是 L.W × L.H，游戏画面在 (L.ox, L.oy)，大小是 VIEW_W × VIEW_H。
import { VIEW_W, VIEW_H, SS, drawPortrait, drawHero, themeFor, FONT_UI } from './render.js';
import { ITEM_MAP } from './game.js';
import { CHARACTERS } from './data.js';
import { drawItemIcon } from './icons.js';
import { INK, P, part, line, dot, halo } from './art/kit.js';
import * as UI from './art/ui.js';
import * as TH from './art/things.js';
import { twinkle, flame } from './art/fx.js';

const TAU = Math.PI * 2;
const rnd = n => { const v = Math.sin(n * 127.1 + 311.7) * 43758.5453; return v - Math.floor(v); };
const F = () => FONT_UI();
function text(c, s, x, y, size, color, align = 'left', bold = true) { c.font = `${bold ? 'bold ' : ''}${size}px ${F()}`; c.textAlign = align; c.textBaseline = 'middle'; c.fillStyle = color; c.fillText(s, x, y); }
function wrap(c, s, maxW) { const out = []; let cur = ''; for (const ch of s) { if (c.measureText(cur + ch).width > maxW && cur) { out.push(cur); cur = ch; } else cur += ch; } if (cur) out.push(cur); return out; }
function clipTo(c, s, maxW) { if (c.measureText(s).width <= maxW) return s; while (s.length > 1 && c.measureText(s + '…').width > maxW) s = s.slice(0, -1); return s + '…'; }
// 一枚键帽：宽度跟着字走，返回宽度
function cap(c, x, y, label, h = 15) {
  c.font = `bold ${h - 5}px Georgia,"Times New Roman",${F()}`;
  const w = Math.max(h, c.measureText(label).width + 8);
  c.beginPath(); c.roundRect(x, y - h / 2 + 1.6, w, h, 3); c.fillStyle = '#0f0c0a'; c.fill(); c.strokeStyle = INK; c.lineWidth = 1.2; c.stroke();
  c.beginPath(); c.roundRect(x, y - h / 2, w, h - 1, 3); c.fillStyle = '#d8cfb8'; c.fill(); c.stroke();
  c.fillStyle = 'rgba(255,255,255,0.55)'; c.fillRect(x + 2, y - h / 2 + 1.4, w - 4, 1.4);
  c.fillStyle = INK; c.textAlign = 'center'; c.textBaseline = 'middle'; c.fillText(label, x + w / 2, y - 0.2);
  return w;
}
function caps(c, x, y, labels, h) { for (const l of labels) x += cap(c, x, y, l, h) + 2; return x; }

// ---------- 四周的石墙 ----------
// 大块的条石，错缝砌；每块有一道受光边和一道暗边，零星几块有裂纹。画一次存起来
let wallKey = '', wallCv = null;
function wall(L, T) {
  const key = [L.W | 0, L.H | 0, SS.toFixed(3), T.key].join('|');
  if (key === wallKey) return wallCv;
  wallKey = key;
  wallCv = document.createElement('canvas'); wallCv.width = Math.ceil(L.W * SS); wallCv.height = Math.ceil(L.H * SS);
  const c = wallCv.getContext('2d'); c.scale(SS, SS);
  c.fillStyle = T.wall; c.fillRect(0, 0, L.W, L.H);
  const bw = 64, bh = 30;
  for (let r = 0; r * bh < L.H + bh; r++) for (let k = -1; k * bw < L.W + bw; k++) {
    const x = k * bw + (r % 2) * bw / 2, y = r * bh, s = rnd(r * 31.7 + k * 7.3);
    c.fillStyle = T.brick; c.globalAlpha = 0.5 + s * 0.3; c.fillRect(x + 1.4, y + 1.4, bw - 2.8, bh - 2.8); c.globalAlpha = 1;
    c.fillStyle = 'rgba(255,255,255,0.05)'; c.fillRect(x + 1.4, y + 1.4, bw - 2.8, 2);
    c.fillStyle = 'rgba(0,0,0,0.22)'; c.fillRect(x + 1.4, y + bh - 4.4, bw - 2.8, 3);
    c.strokeStyle = INK; c.lineWidth = 1.5; c.strokeRect(x + 1.4, y + 1.4, bw - 2.8, bh - 2.8);
    if (s > 0.82) { c.strokeStyle = 'rgba(0,0,0,0.4)'; c.lineWidth = 1; c.lineCap = 'round'; c.lineJoin = 'round'; c.beginPath(); c.moveTo(x + 14 + s * 20, y + 3); c.lineTo(x + 20 + s * 20, y + 12); c.lineTo(x + 15 + s * 20, y + 18); c.lineTo(x + 22 + s * 20, y + 26); c.stroke(); }
  }
  const vg = c.createRadialGradient(L.W / 2, L.H / 2, L.H * 0.35, L.W / 2, L.H / 2, L.W * 0.7);
  vg.addColorStop(0, 'rgba(0,0,0,0.2)'); vg.addColorStop(1, 'rgba(0,0,0,0.72)'); c.fillStyle = vg; c.fillRect(0, 0, L.W, L.H);
  return wallCv;
}
const begin = c => { c.setTransform(SS, 0, 0, SS, 0, 0); c.globalAlpha = 1; };
export function drawBackdrop(c, L, g) {
  begin(c); c.drawImage(wall(L, themeFor(g)), 0, 0, L.W, L.H);
  // 游戏画面的外框：一圈墨线加一圈铜边
  c.strokeStyle = INK; c.lineWidth = 5; c.strokeRect(L.ox - 2.5, L.oy - 2.5, VIEW_W + 5, VIEW_H + 5);
  c.strokeStyle = '#8a6a2f'; c.lineWidth = 1.6; c.strokeRect(L.ox - 4.4, L.oy - 4.4, VIEW_W + 8.8, VIEW_H + 8.8);
}

// ---------- 两边的栏 ----------
const KEYS = [[['W', 'A', 'S', 'D'], '移动'], [['↑', '↓', '←', '→'], '射击'], [['E'], '炸弹'], [['Q'], '主动道具'], [['F'], '泥板 / 灵药'], [['Tab'], '地图 · 传送'], [['Esc'], '菜单 · 道具详情'], [['R'], '长按重开'], [['M'], '静音'], [['B'], 'AI 代打']];
function statRows(g) {
  const p = g.player, s = g.stats;
  const rows = [['伤害', g.playerDmg().toFixed(1)], ['射速', (60 / s.fireDelay).toFixed(1) + ' / 秒'], ['移速', s.speed.toFixed(1)], ['射程', String(Math.round(s.range))], ['幸运', String(s.luck)]];
  if (s.berserk) { const n = g.emptyHearts(); rows.splice(1, 0, ['怒气', n ? `空 ${n} 心 +${n * 30 * s.berserk}%` : '无加成']); }
  if (p.mods.dmg) rows.splice(1, 0, ['灵药', `伤害 ${p.mods.dmg > 0 ? '+' : ''}${p.mods.dmg.toFixed(1)}`]);
  return rows;
}
function header(c, x, y, w, title) {
  dot(c, x + 5, y, 4, '#a3261e', 1.2); dot(c, x + 3.8, y - 1.2, 1.2, '#ff9a8a');
  text(c, title, x + 14, y + 0.5, 15, INK);
  c.fillStyle = '#a07c3a'; c.fillRect(x + 14 + c.measureText(title).width + 6, y - 0.5, Math.max(0, w - 20 - c.measureText(title).width), 1.2);
}
// 画两边的栏，返回鼠标正指着的那一项（用来出说明）
export function drawSide(c, g, L, mouse, tick) {
  begin(c);
  const m = L.ox, pw = Math.min(214, m - 16), top = Math.max(10, L.oy), ph = Math.min(L.H - top * 2, VIEW_H);
  if (pw < 84) return null; // 窗口太窄，两边放不下栏
  const p = g.player;
  let hot = null;
  // —— 左：角色和属性、按键 ——
  {
    const cx = L.ox - 8 - pw / 2, x = cx - pw / 2 + 12, w = pw - 24; let y = top + 14;
    UI.panel(c, cx, top + ph / 2, pw, ph);
    c.save(); c.beginPath(); c.roundRect(x, y, w, 46, 4); c.clip(); c.translate(x, y); drawPortrait(c, g.char, w, 46, tick, true); c.restore();
    c.beginPath(); c.roundRect(x, y, w, 46, 4); c.strokeStyle = INK; c.lineWidth = 1.8; c.stroke();
    y += 60; text(c, g.char.name, cx, y, 16, INK, 'center'); y += 14; UI.rule(c, cx, y, w); y += 18;
    header(c, x, y, w, '属性'); y += 20;
    for (const [a, b] of statRows(g)) {
      text(c, a, x, y, 12.5, '#5a4a3a', 'left', false);
      c.font = `bold 12.5px ${F()}`;
      if (c.measureText(b).width > w - 34) { y += 15; text(c, b, x + w, y, 11.5, INK, 'right'); } else text(c, b, x + w, y, 12.5, INK, 'right');
      c.fillStyle = 'rgba(30,27,24,0.16)'; for (let dx = 0; dx < w; dx += 5) c.fillRect(x + dx, y + 9.4, 3, 1);
      y += 20;
    }
    if (p.bless) { text(c, '祈福 · ' + p.bless.name, x, y, 12, '#a3261e'); y += 15; c.font = `11px ${F()}`; for (const ln of wrap(c, p.bless.desc, w)) { text(c, ln, x, y, 11, '#5a4a3a', 'left', false); y += 14; } y += 6; }
    y += 6;
    if (y + 26 + KEYS.length * 17 < top + ph - 6) {
      header(c, x, y, w, '按键'); y += 20;
      for (const [ks, label] of KEYS) {
        const x1 = caps(c, x, y, w < 150 && ks.length === 4 ? [ks[0] === 'W' ? 'WASD' : '方向键'] : ks, 14);
        c.font = `11.5px ${F()}`; text(c, clipTo(c, label, x + w - x1 - 4), x1 + 4, y + 0.5, 11.5, '#3a2f22', 'left', false);
        y += 17;
      }
    }
  }
  // —— 右：主动道具、口袋、被动道具的图标 ——
  {
    const cx = L.ox + VIEW_W + 8 + pw / 2, x = cx - pw / 2 + 12, w = pw - 24; let y = top + 20;
    UI.panel(c, cx, top + ph / 2, pw, ph);
    const over = (bx, by, bw, bh) => mouse && mouse.x >= bx && mouse.x <= bx + bw && mouse.y >= by && mouse.y <= by + bh;
    header(c, x, y, w, '道具'); y += 18;
    const row = (icon, key, title, sub, tip) => {
      c.beginPath(); c.roundRect(x - 4, y - 2, w + 8, 36, 4); c.fillStyle = 'rgba(120,90,50,0.13)'; c.fill(); c.strokeStyle = 'rgba(60,40,20,0.35)'; c.lineWidth = 1; c.stroke();
      icon(x + 14, y + 15); cap(c, x - 3, y + 27, key, 12);
      c.font = `bold 12px ${F()}`; text(c, clipTo(c, title, w - 30), x + 31, y + 9, 12, INK);
      c.font = `10.5px ${F()}`; text(c, clipTo(c, sub, w - 34), x + 31, y + 24, 10.5, '#5a4a3a', 'left', false);
      if (tip && over(x - 4, y - 2, w + 8, 36)) hot = { ...tip, x: cx, y: y + 16 };
      y += 41;
    };
    if (p.active) { const it = ITEM_MAP[p.active]; row((ix, iy) => drawItemIcon(c, p.active, ix, iy, 26), 'Q', it.name, it.charge ? `充能 ${p.charge} / ${it.charge}` : '随时可用', { title: it.name, desc: it.desc, tag: '主动' }); }
    const pk = g.describe(p.pocket);
    if (pk) row((ix, iy) => { c.save(); c.translate(ix, iy); c.scale(0.92, 0.92); if (p.pocket.type === 'card') TH.tablet(c); else TH.potion(c, POTION[p.pocket.id % 7], p.pocket.id < 7 ? '#a9793e' : POTION[(p.pocket.id + 3) % 7]); c.restore(); }, 'F', pk.title, pk.tag.split(' · ')[0], { title: pk.title, desc: pk.desc, tag: pk.tag.split(' · ')[0] });
    if (!p.items.length && !p.active && !pk) { c.font = `12px ${F()}`; text(c, '还没有道具', cx, y + 14, 12, '#7a6a55', 'center', false); }
    // 被动道具：排成一格一格的图标，放不下就缩小
    const n = p.items.length, room = top + ph - 14 - y;
    let cell = 34; while (cell > 18 && Math.ceil(n / Math.max(1, Math.floor((w + 4) / cell))) * cell > room) cell -= 2;
    const cols = Math.max(1, Math.floor((w + 4) / cell)), x0 = cx - (cols * cell) / 2 + cell / 2;
    p.items.forEach((id, k) => {
      const ix = x0 + (k % cols) * cell, iy = y + cell / 2 + Math.floor(k / cols) * cell, isHot = over(ix - cell / 2, iy - cell / 2, cell, cell);
      if (isHot) { hot = { title: ITEM_MAP[id].name, desc: ITEM_MAP[id].desc, tag: ITEM_MAP[id].weapon ? '攻击方式' : '被动', id, x: ix, y: iy }; halo(c, ix, iy, cell * 0.8, '255,214,120', 0.7); }
      drawItemIcon(c, id, ix, iy, (cell - 4) * (isHot ? 1.12 : 1));
    });
  }
  if (hot) drawHint(c, L, hot);
  return hot;
}
const POTION = ['#d2452f', '#3f86c9', '#58a36a', '#e0b23a', '#9a5cc9', '#e8e2d0', '#e07a3a'];
// 鼠标指着某个道具时的说明：朝游戏画面那一侧弹出来
function drawHint(c, L, h) {
  const w = 250; c.font = `13px ${F()}`;
  const lines = wrap(c, h.desc, w - 36), hh = 52 + lines.length * 18, right = h.x > L.W / 2;
  const x = right ? Math.min(h.x - 24 - w / 2, L.ox + VIEW_W - w / 2 - 10) : Math.max(h.x + 24 + w / 2, L.ox + w / 2 + 10), y = Math.min(L.H - hh / 2 - 8, Math.max(hh / 2 + 8, h.y));
  UI.panel(c, x, y, w, hh);
  const l = x - w / 2 + 18, t = y - hh / 2;
  if (h.id) drawItemIcon(c, h.id, l + 11, t + 23, 24);
  text(c, h.title, l + (h.id ? 28 : 0), t + 23, 16, INK);
  UI.tagPill(c, x + w / 2 - 16, t + 23, h.tag, h.tag === '主动' ? '#2f5a7a' : h.tag === '攻击方式' ? '#8a5a1f' : h.tag === '被动' ? '#a3261e' : '#5a544c', F());
  UI.rule(c, x, t + 40, w - 36);
  lines.forEach((ln, i) => text(c, ln, l, t + 56 + i * 18, 13, '#3a2f22', 'left', false));
}

// ---------- 菜单（Esc / P）：三个按钮 + 身上所有道具的完整介绍 + 按键说明 ----------
const MENU = ['继续游戏', '重新开始', '返回主菜单'];
function menuGeom(g, L) {
  const p = g.player, list = [...(p.active ? [p.active] : []), ...p.items];
  const w = Math.min(L.W - 60, 900), rowsMax = 8, cols = Math.max(1, Math.min(3, Math.ceil(list.length / rowsMax))), rows = Math.max(1, Math.ceil(list.length / cols));
  const hh = Math.min(L.H - 30, 206 + Math.max(2, rows) * 34), cx = L.W / 2, cy = L.H / 2, t = cy - hh / 2;
  const bw = Math.min(170, (w - 80) / 3), by = t + hh - 88;
  const btns = MENU.map((label, k) => ({ label, x: cx + (k - 1) * (bw + 14) - bw / 2, y: by, w: bw, h: 34 }));
  return { list, w, cols, rows, hh, cx, cy, t, l: cx - w / 2 + 28, btns };
}
// 鼠标点在第几个按钮上（没点中是 -1）
export function menuAt(g, L, x, y) { return menuGeom(g, L).btns.findIndex(b => x >= b.x && x <= b.x + b.w && y >= b.y && y <= b.y + b.h); }
export function drawPause(c, g, L, tick, sel = 0) {
  begin(c);
  c.fillStyle = 'rgba(4,3,2,0.78)'; c.fillRect(0, 0, L.W, L.H);
  const p = g.player, { list, w, cols, rows, hh, cx, cy, t, l, btns } = menuGeom(g, L);
  UI.panel(c, cx, cy, w, hh);
  text(c, '菜 单', cx, t + 30, 26, INK, 'center'); UI.flourish(c, cx, t + 52, 220, '#a07c3a');
  text(c, `${g.char.name} · ${list.length} 件道具`, cx, t + 70, 13, '#5a4a3a', 'center', false);
  const cw = (w - 56) / cols, rh = Math.min(34, (hh - 206) / Math.max(1, rows));
  if (!list.length) text(c, '还没有道具', cx, t + 110, 14, '#7a6a55', 'center', false);
  list.forEach((id, k) => {
    const it = ITEM_MAP[id], x = l + Math.floor(k / rows) * cw, y = t + 96 + (k % rows) * rh;
    drawItemIcon(c, id, x + 12, y + 2, Math.min(26, rh - 6));
    text(c, it.name + (it.active ? '（按 Q）' : ''), x + 30, y - 5, 13, it.active ? '#2f5a7a' : it.weapon ? '#8a5a1f' : INK);
    c.font = `11.5px ${F()}`; text(c, clipTo(c, it.desc, cw - 40), x + 30, y + 10, 11.5, '#4a3a2a', 'left', false);
  });
  // 三个按钮：选中的那个是红底，四角有星
  UI.rule(c, cx, btns[0].y - 12, w - 80);
  btns.forEach((b, k) => {
    const on = k === sel;
    c.fillStyle = 'rgba(0,0,0,0.3)'; c.beginPath(); c.roundRect(b.x + 2, b.y + 3, b.w, b.h, 6); c.fill();
    c.beginPath(); c.roundRect(b.x, b.y - (on ? 1.5 : 0), b.w, b.h, 6); c.fillStyle = on ? '#a3261e' : '#d9cdb0'; c.fill();
    c.save(); c.clip(); c.fillStyle = on ? '#7a1812' : '#c2b492'; c.fillRect(b.x, b.y + b.h - 8, b.w, 10); c.fillStyle = on ? '#d2594a' : '#efe6cf'; c.fillRect(b.x, b.y - 2, b.w, 4.4); c.restore();
    c.beginPath(); c.roundRect(b.x, b.y - (on ? 1.5 : 0), b.w, b.h, 6); c.strokeStyle = INK; c.lineWidth = 2; c.stroke();
    text(c, b.label, b.x + b.w / 2, b.y + b.h / 2 - (on ? 1.5 : 0), 15, on ? '#fbf6e6' : INK, 'center');
    if (on) for (const sx of [0, 1]) twinkle(c, b.x + sx * b.w, b.y + b.h / 2, 5.5 + Math.sin(tick * 0.1 + sx) * 1.4, '#ffe680', 1, tick * 0.03);
  });
  // 底下一排按键
  let y = t + hh - 28;
  c.font = `12px ${F()}`;
  const total = KEYS.reduce((q, [ks, lb]) => q + ks.length * 17 + c.measureText(lb).width + 16, 0), two = total > w - 50;
  let x = cx - (two ? total / 4 : total / 2) + 4; const half = Math.ceil(KEYS.length / 2);
  if (two) y -= 8;
  KEYS.forEach(([ks, lb], i) => {
    if (two && i === half) { x = cx - total / 4 + 4; y += 18; }
    x = caps(c, x, y, ks, 14) + 3; c.font = `12px ${F()}`; text(c, lb, x, y + 0.5, 12, '#3a2f22', 'left', false); x += c.measureText(lb).width + 12;
  });
  text(c, '← → 选　回车确定　Esc 继续游戏', cx, Math.min(L.H - 8, t + hh + 15), 12.5, '#cfc6b0', 'center', false);
}
// 长按 R 重开：画面随着按住的时间褪成灰色、压暗，正中一圈进度；松手就恢复
export function drawHold(c, L, k) {
  begin(c);
  c.save(); c.globalCompositeOperation = 'saturation'; c.fillStyle = `rgba(128,128,128,${Math.min(1, k * 1.25)})`; c.fillRect(0, 0, L.W, L.H); c.restore();
  c.fillStyle = `rgba(8,7,6,${k * 0.5})`; c.fillRect(0, 0, L.W, L.H);
  const cx = L.W / 2, cy = L.H / 2, r = 34;
  c.beginPath(); c.arc(cx, cy, r, 0, TAU); c.fillStyle = 'rgba(12,10,8,0.8)'; c.fill(); c.strokeStyle = INK; c.lineWidth = 9; c.stroke(); c.strokeStyle = '#4a4238'; c.lineWidth = 5; c.stroke();
  c.beginPath(); c.arc(cx, cy, r, -Math.PI / 2, -Math.PI / 2 + TAU * Math.min(1, k)); c.strokeStyle = '#f3ecd8'; c.lineWidth = 5; c.lineCap = 'round'; c.stroke(); c.lineCap = 'butt';
  text(c, 'R', cx, cy + 1, 26, '#f3ecd8', 'center');
  c.font = `bold 15px ${F()}`; c.lineJoin = 'round'; c.lineWidth = 4; c.strokeStyle = 'rgba(12,10,8,0.85)'; c.textAlign = 'center'; c.strokeText('按住重开　松开取消', cx, cy + r + 26); c.fillStyle = '#f3ecd8'; c.fillText('按住重开　松开取消', cx, cy + r + 26);
}

// ---------- 选角界面 ----------
// 布局：标题、一行引子、两排角色牌、底下一排按键。返回每张牌的位置，点击和键盘都用它
export function selectLayout(L) {
  const cols = 6, gap = 10, cw = Math.min(166, (L.W - 60 - gap * (cols - 1)) / cols), ch = Math.min(204, (L.H - 168 - gap) / 2);
  const x0 = L.W / 2 - (cols * cw + (cols - 1) * gap) / 2, y0 = Math.max(124, (L.H - (ch * 2 + gap)) / 2 + 36);
  return CHARACTERS.map((ch2, i) => ({ char: ch2, x: x0 + (i % cols) * (cw + gap), y: y0 + Math.floor(i / cols) * (ch + gap), w: cw, h: ch }));
}
export function selectAt(L, x, y) { const k = selectLayout(L).findIndex(b => x >= b.x && x <= b.x + b.w && y >= b.y && y <= b.y + b.h); return k; }
const GLYPHS = ['M-4-5L0 5L4-5M-2 0L2 0', 'M0-5L0 5M0-3L4 0L0 3', 'M-4-4L4 4M4-4L-4 4M0-5L0-2', 'M-4 5L-4-5L4-5M-4 0L2 0', 'M0-5L-4 0L0 5L4 0Z', 'M-4-5L4-5M0-5L0 5M-3 5L3 5', 'M-4-3L0-5L4-3M-4 1L0-1L4 1M0-1L0 5', 'M-4 5L0-5L4 5'];
export function drawSelect(c, L, sel, tick) {
  begin(c);
  const W = L.W, H = L.H, cx = W / 2;
  // 底：深色的夜，正中一口往下的深井（一圈圈越来越暗的环），环上刻着记号慢慢转；几点火星往上飘
  c.fillStyle = '#0e0b12'; c.fillRect(0, 0, W, H);
  const wy = H * 0.56;
  for (let k = 6; k >= 0; k--) {
    const r = 90 + k * 78;
    c.beginPath(); c.ellipse(cx, wy, r, r * 0.62, 0, 0, TAU); c.fillStyle = ['#07060a', '#0b0910', '#100d16', '#15111c', '#191522', '#1d1828', '#211b2d'][k]; c.fill();
    c.strokeStyle = 'rgba(215,178,87,0.1)'; c.lineWidth = 1.2; c.stroke();
    if (k < 5) for (let j = 0; j < 10 + k * 4; j++) {
      const a = tick * 0.0012 * (k % 2 ? 1 : -1) + (j / (10 + k * 4)) * TAU, gx = cx + Math.cos(a) * (r + 39), gy = wy + Math.sin(a) * (r + 39) * 0.62;
      c.save(); c.translate(gx, gy); c.scale(1, 0.62); c.rotate(a + Math.PI / 2); c.strokeStyle = `rgba(215,178,87,${0.1 + k * 0.025})`; c.lineWidth = 1.5; c.lineCap = 'round'; c.lineJoin = 'round'; c.stroke(P(GLYPHS[(j + k * 3) % 8])); c.restore();
    }
  }
  for (let k = 0; k < 26; k++) { // 火星
    const u = ((tick * (0.0016 + rnd(k) * 0.002) + rnd(k * 3)) % 1), x = rnd(k * 7) * W + Math.sin(tick * 0.01 + k) * 14, y = H - u * H * 1.1;
    twinkle(c, x, y, (1.6 + rnd(k * 5) * 2.4) * Math.sin(u * Math.PI), k % 3 ? '#ff9a2e' : '#ffd65a', 0, tick * 0.02 + k);
  }
  const vg = c.createRadialGradient(cx, H / 2, H * 0.3, cx, H / 2, W * 0.7); vg.addColorStop(0, 'rgba(0,0,0,0)'); vg.addColorStop(1, 'rgba(0,0,0,0.6)'); c.fillStyle = vg; c.fillRect(0, 0, W, H);

  const boxes = selectLayout(L), ty = Math.max(34, boxes[0].y - 88);
  // 标题：两侧各一簇火
  for (const s of [-1, 1]) { c.save(); c.translate(cx + s * 118, ty + 20); halo(c, 0, -12, 34, '255,150,60', 0.4); flame(c, tick * 0.6 + s * 9, 0.9); c.restore(); }
  c.font = `bold 50px ${F()}`; c.textAlign = 'center'; c.textBaseline = 'middle'; c.lineJoin = 'round';
  c.strokeStyle = INK; c.lineWidth = 9; c.strokeText('伪 经', cx, ty); c.fillStyle = '#8a6a2f'; c.fillText('伪 经', cx, ty + 2.4); c.fillStyle = '#e8c05a'; c.fillText('伪 经', cx, ty);
  c.save(); c.beginPath(); c.rect(cx - 120, ty - 30, 240, 24); c.clip(); c.fillStyle = '#fff0b0'; c.fillText('伪 经', cx, ty); c.restore();
  c.font = 'italic 13px Georgia,"Times New Roman",serif'; c.fillStyle = '#9a917c'; c.fillText('A  P  O  C  R  Y  P  H  A', cx, ty + 34);
  UI.flourish(c, cx, ty + 48, 250, '#a07c3a');
  text(c, '所有神话的冥界叠在了一起。带着偷来的火种，一层层走下去。', cx, ty + 66, 13, '#b8ae96', 'center', false);

  boxes.forEach((b, i) => {
    const on = i === sel, ch = b.char, lift = on ? -5 : 0, x = b.x, y = b.y + lift, bx = x + b.w / 2;
    if (on) halo(c, bx, y + b.h / 2, b.w * 0.95, '255,200,110', 0.3);
    UI.panel(c, bx, y + b.h / 2, b.w, b.h);
    const pw = b.w - 20, phh = Math.min(78, b.h * 0.4);
    c.save(); c.beginPath(); c.roundRect(x + 10, y + 10, pw, phh, 4); c.clip(); c.translate(x + 10, y + 10); drawPortrait(c, ch, pw, phh, tick, on); c.restore();
    c.beginPath(); c.roundRect(x + 10, y + 10, pw, phh, 4); c.strokeStyle = INK; c.lineWidth = 1.8; c.stroke();
    let yy = y + phh + 25;
    text(c, ch.name, x + 12, yy, 16, INK);
    for (let k = 0; k < ch.hp / 2; k++) { c.save(); c.translate(x + b.w - 17 - k * 11.5, yy); c.scale(0.5, 0.5); TH.heart(c, ch.hp - k * 2 >= 2 ? 2 : 1, '#c0392b'); c.restore(); }
    yy += 13; UI.rule(c, bx, yy, b.w - 30); yy += 14;
    c.font = `11.5px ${F()}`; const lines = wrap(c, ch.desc, b.w - 24), maxLines = Math.max(1, Math.floor((y + b.h - 8 - yy) / 15) + 1);
    lines.slice(0, maxLines).forEach((ln, k) => text(c, k === maxLines - 1 && lines.length > maxLines ? ln.slice(0, -1) + '…' : ln, x + 12, yy + k * 15, 11.5, '#4a3a2a', 'left', false));
    if (on) { // 选中的那张：红金双线的框，四角各一颗星
      c.beginPath(); c.roundRect(x - 3, y - 3, b.w + 6, b.h + 6, 9); c.strokeStyle = INK; c.lineWidth = 5.4; c.stroke(); c.strokeStyle = '#e2532a'; c.lineWidth = 2.8; c.stroke();
      for (const [sx, sy] of [[0, 0], [1, 0], [1, 1], [0, 1]]) twinkle(c, x - 3 + sx * (b.w + 6), y - 3 + sy * (b.h + 6), 6 + Math.sin(tick * 0.1 + sx + sy * 2) * 1.6, '#ffe680', 1.1, tick * 0.03);
    }
  });
  // 底下的按键
  const last = boxes[boxes.length - 1], ky = Math.min(H - 16, last.y + last.h + 26);
  c.font = `12.5px ${F()}`;
  const parts = [[['←', '→', '↑', '↓'], '选角色'], [['Enter'], '开始（也可以直接点）'], [['W', 'A', 'S', 'D'], '移动'], [['↑', '↓', '←', '→'], '射击'], [['E'], '炸弹'], [['Tab'], '地图'], [['Esc'], '菜单']];
  const total = parts.reduce((s, [ks, lb]) => s + ks.reduce((q, k) => q + Math.max(16, k.length * 7 + 9) + 2, 0) + c.measureText(lb).width + 18, 0);
  let x = cx - total / 2;
  for (const [ks, lb] of parts) { x = caps(c, x, ky, ks, 16) + 4; c.font = `12.5px ${F()}`; text(c, lb, x, ky + 0.5, 12.5, '#cfc6b0', 'left', false); x += c.measureText(lb).width + 14; }
}
