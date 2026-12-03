// 界面：羊皮纸面板、分隔花线、顶栏的底板和栏位、层数徽记、Boss 血条、地图上的房间徽记和小锁。
// 画法和场景里的东西一致：墨线、平涂、一层暗面一小块高光。
import { INK, P, part, flat, line, dot, oval, dark, lite } from './kit.js';

const TAU = Math.PI * 2;
// 四角内凹的矩形（羊皮纸、铭牌都用它）
function notched(c, x, y, w, h, r) {
  c.beginPath(); c.moveTo(x + r, y); c.lineTo(x + w - r, y); c.arc(x + w, y, r, Math.PI, Math.PI / 2, true);
  c.lineTo(x + w, y + h - r); c.arc(x + w, y + h, r, -Math.PI / 2, Math.PI, true);
  c.lineTo(x + r, y + h); c.arc(x, y + h, r, 0, -Math.PI / 2, true);
  c.lineTo(x, y + r); c.arc(x, y, r, Math.PI / 2, 0, true); c.closePath();
}
// 一颗铆钉
function rivet(c, x, y, r = 2.6, fill = '#b8904a') { dot(c, x, y, r, fill, 1.1); dot(c, x - r * 0.3, y - r * 0.3, r * 0.34, '#fff0b0'); }

// 羊皮纸面板：(x,y) 是中心
export function panel(c, x, y, w, h) {
  const l = x - w / 2, t = y - h / 2;
  c.fillStyle = 'rgba(0,0,0,0.38)'; notched(c, l + 4, t + 6, w, h, 7); c.fill();
  notched(c, l, t, w, h, 7); c.fillStyle = '#efe6cf'; c.fill();
  c.save(); c.clip();
  c.fillStyle = '#e2d5b6'; c.fillRect(l, t + h - Math.min(14, h * 0.22), w, 20);          // 下沿的暗面
  c.fillStyle = '#e2d5b6'; c.fillRect(l + w - 9, t, 9, h);
  c.fillStyle = '#fbf6e6'; c.fillRect(l, t, w, 3.4);                                        // 上沿的受光
  c.strokeStyle = 'rgba(120,90,50,0.16)'; c.lineWidth = 1; c.lineCap = 'round';             // 几道纸纹
  for (const [fx, fy, len] of [[0.06, 0.3, 34], [0.72, 0.16, 46], [0.1, 0.84, 52], [0.8, 0.7, 30]]) { if (h < 56 && fy > 0.2 && fy < 0.8) continue; const x0 = l + w * fx, yy = t + h * fy; c.beginPath(); c.moveTo(x0, yy); c.quadraticCurveTo(x0 + len / 2, yy - 2, x0 + Math.min(len, w * 0.16), yy + 0.6); c.stroke(); }
  c.restore();
  notched(c, l, t, w, h, 7); c.strokeStyle = INK; c.lineWidth = 2.2; c.lineJoin = 'round'; c.stroke();
  notched(c, l + 4.5, t + 4.5, w - 9, h - 9, 6); c.strokeStyle = '#a07c3a'; c.lineWidth = 1.2; c.stroke();
  for (const sx of [0, 1]) for (const sy of [0, 1]) rivet(c, l + 11 + sx * (w - 22), t + 11 + sy * (h - 22), 2.2);
}
// 分隔花线：一条细线，正中一枚菱形，两头收尖
export function rule(c, x, y, w, color = '#a07c3a') {
  c.fillStyle = color;
  c.beginPath(); c.moveTo(x - w / 2, y); c.lineTo(x - 9, y - 0.9); c.lineTo(x - 9, y + 0.9); c.closePath(); c.fill();
  c.beginPath(); c.moveTo(x + w / 2, y); c.lineTo(x + 9, y - 0.9); c.lineTo(x + 9, y + 0.9); c.closePath(); c.fill();
  c.beginPath(); c.moveTo(x, y - 3.4); c.lineTo(x + 4.6, y); c.lineTo(x, y + 3.4); c.lineTo(x - 4.6, y); c.closePath(); c.fill();
  c.beginPath(); c.arc(x - 12, y, 1.2, 0, TAU); c.arc(x + 12, y, 1.2, 0, TAU); c.fill();
}
// 小标签（面板右上角的"被动 / 主动"之类）：返回它的宽度，方便靠右排
export function tagPill(c, xr, y, text, color, font) {
  c.font = `bold 12px ${font}`; const w = c.measureText(text).width + 16;
  c.beginPath(); c.roundRect(xr - w, y - 10, w, 20, 10); c.fillStyle = color; c.fill(); c.strokeStyle = INK; c.lineWidth = 1.4; c.stroke();
  c.fillStyle = '#fbf6e6'; c.textAlign = 'center'; c.textBaseline = 'middle'; c.fillText(text, xr - w / 2, y + 0.5);
  return w;
}
// 价签：一张系着细绳的小纸牌
export function priceTag(c, x, y, w = 48, h = 20) {
  c.save(); c.translate(x, y);
  c.strokeStyle = '#8a6a3a'; c.lineWidth = 1.2; c.beginPath(); c.moveTo(-w / 2 + 6, 0); c.quadraticCurveTo(-w / 2 - 2, -9, -w / 2 + 10, -12); c.stroke();
  c.beginPath(); c.moveTo(-w / 2 + 7, -h / 2); c.lineTo(w / 2 - 3, -h / 2); c.quadraticCurveTo(w / 2, -h / 2, w / 2, -h / 2 + 3); c.lineTo(w / 2, h / 2 - 3); c.quadraticCurveTo(w / 2, h / 2, w / 2 - 3, h / 2); c.lineTo(-w / 2 + 7, h / 2); c.lineTo(-w / 2, 0); c.closePath();
  c.fillStyle = '#efe6cf'; c.fill();
  c.save(); c.clip(); c.fillStyle = '#ddd0b0'; c.fillRect(-w / 2, h / 2 - 5, w, 6); c.restore();
  c.strokeStyle = INK; c.lineWidth = 1.5; c.lineJoin = 'round'; c.stroke();
  dot(c, -w / 2 + 6, 0, 1.5, '#3a2a16');
  c.restore();
}

// ---- 顶栏 ----
// 底板：深色木板，上沿一线受光，下沿一道铜条，铜条上隔一段一颗菱形钉
export function hudBar(c, W, H, trim) {
  c.fillStyle = '#1a1612'; c.fillRect(0, 0, W, H);
  c.fillStyle = '#231d18'; c.fillRect(0, 0, W, H * 0.46);
  c.fillStyle = 'rgba(255,240,210,0.07)'; c.fillRect(0, 0, W, 1.4);
  c.strokeStyle = 'rgba(0,0,0,0.28)'; c.lineWidth = 1; c.lineCap = 'round';
  for (let k = 0; k < 7; k++) { const x0 = 30 + k * 128, yy = 9 + (k * 17) % 34; c.beginPath(); c.moveTo(x0, yy); c.bezierCurveTo(x0 + 30, yy - 2, x0 + 60, yy + 2, x0 + 96, yy); c.stroke(); } // 木纹
  c.fillStyle = INK; c.fillRect(0, H - 5.4, W, 5.4);
  c.fillStyle = '#8a6a2f'; c.fillRect(0, H - 4.4, W, 3.2); c.fillStyle = '#d7b257'; c.fillRect(0, H - 4.4, W, 1.1);
  c.fillStyle = trim; c.globalAlpha = 0.85;
  for (let x = 24; x < W; x += 48) { c.beginPath(); c.moveTo(x, H - 6.6); c.lineTo(x + 3.8, H - 2.8); c.lineTo(x, H + 1); c.lineTo(x - 3.8, H - 2.8); c.closePath(); c.fill(); c.strokeStyle = INK; c.lineWidth = 1; c.stroke(); }
  c.globalAlpha = 1;
}
// 栏位：嵌进木板里的一个凹槽。lit：里面的东西可以用了，槽底发金光
export function slot(c, x, y, w, h, lit) {
  notched(c, x - w / 2, y - h / 2, w, h, 4); c.fillStyle = lit ? '#5a4420' : '#0f0c0a'; c.fill();
  c.save(); c.clip();
  c.fillStyle = 'rgba(0,0,0,0.45)'; c.fillRect(x - w / 2, y - h / 2, w, 4); c.fillRect(x - w / 2, y - h / 2, 3, h);          // 凹槽：上边和左边在阴影里
  if (lit) { c.fillStyle = 'rgba(255,214,120,0.3)'; c.beginPath(); c.ellipse(x, y + h * 0.2, w * 0.5, h * 0.4, 0, 0, TAU); c.fill(); }
  c.restore();
  notched(c, x - w / 2, y - h / 2, w, h, 4); c.strokeStyle = INK; c.lineWidth = 2; c.lineJoin = 'round'; c.stroke();
  notched(c, x - w / 2 - 1.6, y - h / 2 - 1.6, w + 3.2, h + 3.2, 5); c.strokeStyle = lit ? '#d7b257' : '#6a5630'; c.lineWidth = 1.2; c.stroke();
}
// 栏位旁的小键帽
export function keyHint(c, x, y, ch) {
  c.beginPath(); c.roundRect(x - 6.5, y - 5.5, 13, 13, 3); c.fillStyle = '#0f0c0a'; c.fill(); c.strokeStyle = INK; c.lineWidth = 1.2; c.stroke();
  c.beginPath(); c.roundRect(x - 6.5, y - 7, 13, 12.4, 3); c.fillStyle = '#cfc6b0'; c.fill(); c.stroke();
  c.font = 'bold 10px Georgia,"Times New Roman",serif'; c.textAlign = 'center'; c.textBaseline = 'middle'; c.fillStyle = INK; c.fillText(ch, x, y - 0.6);
}
// 充能格：竖着的一列小格，充了的是金的
export function chargePips(c, x, yBottom, hTotal, n, have) {
  const sh = hTotal / n;
  for (let k = 0; k < n; k++) {
    const y = yBottom - (k + 1) * sh;
    c.beginPath(); c.roundRect(x, y + 0.8, 6.4, sh - 1.6, 1.4); c.fillStyle = k < have ? '#e8c05a' : '#2a241e'; c.fill(); c.strokeStyle = INK; c.lineWidth = 1.1; c.stroke();
    if (k < have && sh > 4) { c.fillStyle = '#fff3c0'; c.fillRect(x + 1.3, y + 1.9, 1.4, Math.max(1, sh - 4)); }
  }
}
// 层数徽记：一面小盾，盾心写罗马数字。原点在盾心
const CREST = 'M0-19C6-15 12-15 17-17L17-2C17 9 9 16 0 20C-9 16-17 9-17-2L-17-17C-12-15-6-15 0-19Z';
export function floorCrest(c, fill, trim, text) {
  part(c, CREST, fill, { lw: 2, shade: 'M0-20L18-18L18 22L0 22Z', shadeColor: dark(fill, 0.3) });
  c.save(); c.scale(0.8, 0.8); c.strokeStyle = trim; c.lineWidth = 1.5; c.lineJoin = 'round'; c.stroke(P(CREST)); c.restore();
  c.font = 'bold 15px Georgia,"Times New Roman",serif'; c.textAlign = 'center'; c.textBaseline = 'middle'; c.lineWidth = 3; c.strokeStyle = INK; c.lineJoin = 'round'; c.strokeText(text, 0, -1); c.fillStyle = '#f3ecd8'; c.fillText(text, 0, -1);
}
// 小地图的底板和格子
export function miniFrame(c, x, y, w, h) {
  notched(c, x, y, w, h, 4); c.fillStyle = '#0f0c0a'; c.fill(); c.strokeStyle = INK; c.lineWidth = 2; c.stroke();
  notched(c, x - 1.6, y - 1.6, w + 3.2, h + 3.2, 5); c.strokeStyle = '#6a5630'; c.lineWidth = 1.2; c.stroke();
}
export function miniCell(c, x, y, w, h, fill, here) {
  c.beginPath(); c.roundRect(x, y, w, h, 1.6); c.fillStyle = fill; c.fill();
  c.fillStyle = 'rgba(255,255,255,0.3)'; c.fillRect(x + 1.2, y + 1, w - 2.4, 1.2);
  c.strokeStyle = here ? '#ffffff' : INK; c.lineWidth = here ? 1.8 : 0.9; c.stroke();
}

// ---- Boss 血条 ----
// (x,y) 是血条左上角。两头各一枚金色的端饰，红条有暗面和高光，每十分之一一道刻度
export function bossBar(c, x, y, w, frac) {
  const h = 11;
  c.beginPath(); c.roundRect(x - 3, y - 3, w + 6, h + 6, 5); c.fillStyle = '#0f0c0a'; c.fill(); c.strokeStyle = INK; c.lineWidth = 2.2; c.stroke();
  c.beginPath(); c.roundRect(x - 4.6, y - 4.6, w + 9.2, h + 9.2, 6.4); c.strokeStyle = '#b8904a'; c.lineWidth = 1.3; c.stroke();
  if (frac > 0) {
    const fw = Math.max(6, w * Math.min(1, frac));
    c.save(); c.beginPath(); c.roundRect(x, y, fw, h, 3); c.clip();
    c.fillStyle = '#c0392b'; c.fillRect(x, y, fw, h); c.fillStyle = '#8a1c14'; c.fillRect(x, y + h * 0.58, fw, h); c.fillStyle = '#f08a78'; c.fillRect(x + 2, y + 1.6, fw - 4, 1.6);
    c.restore();
    c.fillStyle = '#fff1c8'; c.fillRect(x + fw - 1.2, y, 1.6, h);
  }
  c.strokeStyle = 'rgba(12,10,8,0.55)'; c.lineWidth = 1;
  for (let k = 1; k < 10; k++) { c.beginPath(); c.moveTo(x + (w * k) / 10, y + (k === 5 ? 0 : h * 0.5)); c.lineTo(x + (w * k) / 10, y + h); c.stroke(); }
  for (const s of [-1, 1]) { // 端饰：一枚带角的菱形金扣
    c.save(); c.translate(s < 0 ? x - 8 : x + w + 8, y + h / 2); c.scale(s, 1);
    part(c, 'M-9 0L0-9.4L7 0L0 9.4Z', '#d7b257', { lw: 1.8, shade: 'M0-10L8 0L0 10Z', shadeColor: '#9a7628', hi: 'M-6 0L0-6.6L0-4L-3.4 0Z', hiColor: '#fff0b0' });
    dot(c, 0, 0, 2.2, '#c0392b', 1);
    c.restore();
  }
}

// ---- 地图上的房间徽记 ----
// 一枚圆章，章面是这类房间的图样。按"半径 13"写，原点在章心
const BADGE = { boss: '#a3261e', treasure: '#b08a2a', shop: '#2f5a7a', dark: '#5b2a6b', light: '#c9b46a', hidden: '#5a544c', start: '#4a4640' };
export function roomBadge(c, type) {
  const col = BADGE[type]; if (!col) return false;
  part(c, 'M-13 0A13 13 0 1 0 13 0A13 13 0 1 0-13 0Z', col, { lw: 1.9, shade: 'M-14 3C-5 12 8 10 14-4L14 14L-14 14Z', shadeColor: dark(col, 0.28), hi: 'M-9-4C-8-8.6-4-11 0-11.4C-4-9.6-6.6-7-7.4-3Z', hiColor: lite(col, 0.5) });
  c.strokeStyle = lite(col, 0.45); c.lineWidth = 1; c.beginPath(); c.arc(0, 0, 10.4, 0, TAU); c.stroke();
  const iv = '#f3ecd8';
  switch (type) {
    case 'boss': // 带角的颅骨
      part(c, 'M-5-3C-9-4-10-8-8-10C-8-7-6-6-4-5.4Z', iv, { lw: 1 }); part(c, 'M5-3C9-4 10-8 8-10C8-7 6-6 4-5.4Z', iv, { lw: 1 });
      part(c, 'M-6-1C-6-6-3-7.6 0-7.6C3-7.6 6-6 6-1C6 2 4.6 2.6 3.6 3.6L3.6 6.4L-3.6 6.4L-3.6 3.6C-4.6 2.6-6 2-6-1Z', iv, { lw: 1.2 });
      oval(c, -2.5, -1.4, 1.5, 1.8, INK); oval(c, 2.5, -1.4, 1.5, 1.8, INK); line(c, 'M-1.2 4L-1.2 6.4M1.2 4L1.2 6.4M0 1.2L0 2.6', INK, 0.9);
      break;
    case 'treasure': // 王冠
      part(c, 'M-7.4 5L-8.4-4L-4 0L0-7L4 0L8.4-4L7.4 5Z', '#ffe08a', { lw: 1.2, shade: 'M0-7L4 0L8.4-4L7.4 5L0 5Z', shadeColor: '#e0a83a' });
      line(c, 'M-7 2.6L7 2.6', INK, 0.9); dot(c, 0, -7, 1.3, '#d8452f', 0.8); dot(c, -8.4, -4, 1.1, '#3f86c9', 0.8); dot(c, 8.4, -4, 1.1, '#3f86c9', 0.8);
      break;
    case 'shop': // 一条小船
      part(c, 'M-8.4 1L8.4 1C7 5.6 4 6.6 0 6.6C-4 6.6-7 5.6-8.4 1Z', '#c9a86a', { lw: 1.2, shade: 'M0 1L9 1L9 7L0 7Z', shadeColor: '#9a7a44' });
      line(c, 'M0 1L0-7.6', INK, 1.3); part(c, 'M.6-7.6L6.4-1.4L.6-1.4Z', iv, { lw: 1 });
      break;
    case 'dark': // 倒五芒星
      c.beginPath(); for (let k = 0; k < 6; k++) { const a = Math.PI / 2 + k * ((TAU * 2) / 5); k ? c.lineTo(Math.cos(a) * 8, Math.sin(a) * 8) : c.moveTo(Math.cos(a) * 8, Math.sin(a) * 8); }
      c.strokeStyle = INK; c.lineWidth = 3; c.lineJoin = 'round'; c.stroke(); c.strokeStyle = '#ff8a7a'; c.lineWidth = 1.4; c.stroke();
      break;
    case 'light': // 光环和一对小翅膀
      for (const s of [-1, 1]) { c.save(); c.scale(s, 1); part(c, 'M1.6 1C5-4 9-4.4 10.4-2C8.6-1.6 8.6 0 9.6 1C7.6 1.4 7.4 3 8 4.4C5 5 2.6 4 1.6 1Z', '#ffffff', { lw: 1 }); c.restore(); }
      c.beginPath(); c.ellipse(0, -5.4, 4.2, 1.7, 0, 0, TAU); c.strokeStyle = INK; c.lineWidth = 2.6; c.stroke(); c.strokeStyle = '#fff3bf'; c.lineWidth = 1.2; c.stroke();
      break;
    case 'hidden': // 一只半睁的眼
      part(c, 'M-8 0C-4-6 4-6 8 0C4 6-4 6-8 0Z', iv, { lw: 1.2 }); dot(c, 0, 0, 2.8, '#5a544c', 0.9); dot(c, 0, 0, 1.2, INK); dot(c, -0.9, -0.9, 0.6, '#ffffff');
      break;
    case 'start': // 罗盘星
      part(c, 'M0-8.4L2.2-2.2L8.4 0L2.2 2.2L0 8.4L-2.2 2.2L-8.4 0L-2.2-2.2Z', iv, { lw: 1.1, shade: 'M0-8.4L2.2-2.2L8.4 0L2.2 2.2L0 8.4Z', shadeColor: '#b8ae96' }); dot(c, 0, 0, 1.2, INK);
      break;
  }
  return true;
}
// 小挂锁：原点在锁身正中
export function padlock(c) {
  c.strokeStyle = INK; c.lineWidth = 3; c.beginPath(); c.arc(0, -3, 3, Math.PI, 0); c.stroke(); c.strokeStyle = '#c9d2dc'; c.lineWidth = 1.4; c.stroke();
  part(c, 'M-4.6-3L4.6-3L4.6 4.4L-4.6 4.4Z', '#e8c05a', { lw: 1.4, shade: 'M0-3L5-3L5 5L0 5Z', shadeColor: '#b08a2a' }); dot(c, 0, 0.4, 1.1, INK);
}
// 地图上的房间格：一张小纸片。visited：去过的是亮的
export function mapCell(c, x, y, w, h, visited) {
  c.fillStyle = 'rgba(0,0,0,0.25)'; c.beginPath(); c.roundRect(x + 1.6, y + 2.4, w, h, 4); c.fill();
  c.beginPath(); c.roundRect(x, y, w, h, 4); c.fillStyle = visited ? '#fbf6e6' : '#b5a888'; c.fill();
  c.save(); c.clip(); c.fillStyle = visited ? '#eadfc4' : '#9d9072'; c.fillRect(x, y + h - 6, w, 6); c.fillRect(x + w - 5, y, 5, h); c.restore();
  c.beginPath(); c.roundRect(x, y, w, h, 4); c.strokeStyle = INK; c.lineWidth = 1.9; c.stroke();
}
// 结算画面的花饰：一道长花线，两头各一个卷
export function flourish(c, x, y, w, color) {
  rule(c, x, y, w, color);
  c.strokeStyle = color; c.lineWidth = 1.3; c.lineCap = 'round';
  for (const s of [-1, 1]) { c.beginPath(); c.moveTo(x + s * (w / 2), y); c.bezierCurveTo(x + s * (w / 2 + 12), y - 1, x + s * (w / 2 + 16), y - 10, x + s * (w / 2 + 8), y - 9); c.stroke(); c.beginPath(); c.arc(x + s * (w / 2 + 8), y - 7.4, 1.6, 0, TAU); c.fillStyle = color; c.fill(); }
}
