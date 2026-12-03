// 画法规范（整套美术共用）
//   · 形状全部是手写的贝塞尔路径（SVG path 语法），不用"圆 + 圆角矩形"拼。
//   · 一律深色勾线，线宽统一、圆头圆角；平涂上色，每块颜色配一层更深的"暗面"和一小块高光，不用大面积渐变。
//   · 每个东西都在自己的坐标系里画：原点是它的判定圆圆心，y 向下，单位是像素（按基准半径写，画的时候整体缩放）。
//   · 挨打闪白：K.flash = true 时所有填色变白，勾线不变。
export const INK = '#1c1612';
const paths = new Map();
export const P = d => { let p = paths.get(d); if (!p) { p = new Path2D(d); paths.set(d, p); } return p; };

export const K = { flash: false, lw: 1.5 };
const col = c => (K.flash ? '#ffffff' : c);

// 颜色加深 / 提亮（k 是 0–1 的比例）
const hex = c => { const n = parseInt(c.slice(1), 16); return [n >> 16, (n >> 8) & 255, n & 255]; };
const toHex = a => '#' + a.map(v => Math.max(0, Math.min(255, Math.round(v))).toString(16).padStart(2, '0')).join('');
export const dark = (c, k = 0.22) => toHex(hex(c).map((v, i) => v * (1 - k) - [6, 4, 0][i] * k * 4));       // 暗面往冷一点、深一点走
export const lite = (c, k = 0.25) => toHex(hex(c).map(v => v + (255 - v) * k));
export const mix = (a, b, k) => { const A = hex(a), B = hex(b); return toHex(A.map((v, i) => v + (B[i] - v) * k)); };

// 一块带勾线的形状。opt.shade：暗面的路径（自动裁在形状里）；opt.hi：高光路径；opt.lw：线宽；opt.noStroke
export function part(ctx, d, fill, opt) {
  const p = P(d);
  ctx.fillStyle = col(fill); ctx.fill(p);
  if (opt && (opt.shade || opt.hi) && !K.flash) {
    ctx.save(); ctx.clip(p);
    if (opt.shade) { ctx.fillStyle = opt.shadeColor || dark(fill); ctx.fill(P(opt.shade)); }
    if (opt.hi) { ctx.fillStyle = opt.hiColor || lite(fill, 0.45); ctx.fill(P(opt.hi)); }
    ctx.restore();
  }
  if (!(opt && opt.noStroke)) { ctx.strokeStyle = INK; ctx.lineWidth = (opt && opt.lw) || K.lw; ctx.lineJoin = 'round'; ctx.lineCap = 'round'; ctx.stroke(p); }
}
// 不勾线的色块（花纹、补色）
export function flat(ctx, d, fill) { ctx.fillStyle = col(fill); ctx.fill(P(d)); }
// 裁在某个形状里的色块（条纹、斑点）
export function inside(ctx, clipD, d, fill) { ctx.save(); ctx.clip(P(clipD)); ctx.fillStyle = col(fill); ctx.fill(P(d)); ctx.restore(); }
export function strokeIn(ctx, clipD, d, color, lw = 1) { ctx.save(); ctx.clip(P(clipD)); ctx.strokeStyle = color; ctx.lineWidth = lw; ctx.lineCap = 'round'; ctx.lineJoin = 'round'; ctx.stroke(P(d)); ctx.restore(); }
// 一条线（纹路、缝线、胡须）
export function line(ctx, d, color = INK, lw = 1.1) { ctx.strokeStyle = color; ctx.lineWidth = lw; ctx.lineCap = 'round'; ctx.lineJoin = 'round'; ctx.stroke(P(d)); }
export function dot(ctx, x, y, r, fill, stroke) { ctx.beginPath(); ctx.arc(x, y, r, 0, 6.2832); ctx.fillStyle = col(fill); ctx.fill(); if (stroke) { ctx.strokeStyle = INK; ctx.lineWidth = stroke; ctx.stroke(); } }
export function oval(ctx, x, y, rx, ry, fill, stroke, rot = 0) { ctx.beginPath(); ctx.ellipse(x, y, rx, ry, rot, 0, 6.2832); ctx.fillStyle = col(fill); ctx.fill(); if (stroke) { ctx.strokeStyle = INK; ctx.lineWidth = stroke; ctx.stroke(); } }
// 地上的影子：扁椭圆，不勾线
export function ground(ctx, x, y, rx, a = 0.28) { ctx.fillStyle = `rgba(10,8,6,${a})`; ctx.beginPath(); ctx.ellipse(x, y, rx, rx * 0.34, 0, 0, 6.2832); ctx.fill(); }
// 柔光（火、灵体、宝物）：这是唯一允许用渐变的地方
export function halo(ctx, x, y, r, rgb, a = 0.5) { const g = ctx.createRadialGradient(x, y, 0, x, y, r); g.addColorStop(0, `rgba(${rgb},${a})`); g.addColorStop(1, `rgba(${rgb},0)`); ctx.fillStyle = g; ctx.beginPath(); ctx.arc(x, y, r, 0, 6.2832); ctx.fill(); }

// 眼睛：一对竖椭圆的黑眼珠 + 白色高光。look 是视线偏移；blink 时画成一道弧
export function eyes(ctx, x, y, gap, look, opt = {}) {
  const lx = look[0], ly = look[1], rx = opt.rx || 1.7, ry = opt.ry || 2.4, c = opt.color || INK;
  for (const s of [-1, 1]) {
    const ex = x + s * gap + lx, ey = y + ly;
    if (opt.blink) { ctx.strokeStyle = INK; ctx.lineWidth = 1.2; ctx.lineCap = 'round'; ctx.beginPath(); ctx.moveTo(ex - rx, ey); ctx.quadraticCurveTo(ex, ey + 1.6, ex + rx, ey); ctx.stroke(); continue; }
    if (opt.white) { ctx.beginPath(); ctx.ellipse(ex, ey, rx + 1.3, ry + 1.2, 0, 0, 6.2832); ctx.fillStyle = col('#fbf7ec'); ctx.fill(); ctx.strokeStyle = INK; ctx.lineWidth = 1; ctx.stroke(); }
    ctx.beginPath(); ctx.ellipse(ex + (opt.white ? lx * 0.5 : 0), ey + (opt.white ? ly * 0.5 : 0), rx, ry, 0, 0, 6.2832); ctx.fillStyle = c; ctx.fill();
    ctx.beginPath(); ctx.arc(ex - 0.5 + (opt.white ? lx * 0.5 : 0), ey - 0.9 + (opt.white ? ly * 0.5 : 0), Math.max(0.5, rx * 0.36), 0, 6.2832); ctx.fillStyle = '#ffffff'; ctx.fill();
    if (opt.angry) { ctx.strokeStyle = INK; ctx.lineWidth = 1.5; ctx.lineCap = 'round'; ctx.beginPath(); ctx.moveTo(ex - s * (rx + 1.6), ey - ry - 2.2); ctx.lineTo(ex + s * (rx + 0.6), ey - ry - 0.2); ctx.stroke(); }
  }
}
