// 地面上的东西：焦痕和溅痕、冥河水、业火、预警圈，以及各种房间地上的大图案（Boss 法阵、宝库的莲座、渡船甲板、
// 禁室的倒五芒星、净室的光轮、开局的按键提示）。
// 刻在地上的图案用"凹刻"的画法：一道深色的刻线，右下方错开半个像素再压一道浅色的受光边。
import { INK, P, part, flat, line, dot, oval, halo, dark, lite } from './kit.js';
import { flame, burstPath, twinkle } from './fx.js';

const TAU = Math.PI * 2;
const rnd = n => { const v = Math.sin(n * 127.1 + 311.7) * 43758.5453; return v - Math.floor(v); };
// 不规则的一摊：n 个控制点连成的闭合曲线
function lobes(c, x, y, r, seed, amp = 0.3, n = 9) {
  const pts = [];
  for (let k = 0; k < n; k++) { const a = (k / n) * TAU, rr = r * (1 - amp / 2 + rnd(seed + k * 3.7) * amp); pts.push([x + Math.cos(a) * rr, y + Math.sin(a) * rr]); }
  c.beginPath(); c.moveTo((pts[n - 1][0] + pts[0][0]) / 2, (pts[n - 1][1] + pts[0][1]) / 2);
  for (let k = 0; k < n; k++) { const a = pts[k], b = pts[(k + 1) % n]; c.quadraticCurveTo(a[0], a[1], (a[0] + b[0]) / 2, (a[1] + b[1]) / 2); }
  c.closePath();
}
// 一滴甩出去的水珠形：尖头朝圆心
function droplet(c, x, y, a, len, w) {
  const ux = Math.cos(a), uy = Math.sin(a);
  c.beginPath(); c.moveTo(x - ux * len, y - uy * len);
  c.quadraticCurveTo(x - uy * w, y + ux * w, x + ux * w, y + uy * w); c.quadraticCurveTo(x + uy * w, y - ux * w, x - ux * len, y - uy * len); c.fill();
}

// ---- 焦痕（画进房间自己的那张图层，只画一次） ----
// kind 1：爆炸留下的——一圈炸开的煤烟、烧黑的中心、放射的裂纹和甩出去的碎渣；kind 0：小怪散掉留下的一小摊灰
export function stampDecalArt(c, d) {
  const seed = d.x * 13.7 + d.y * 7.1, r = d.r * (0.75 + rnd(seed) * 0.4);
  if (d.kind) {
    c.fillStyle = 'rgba(10,8,6,0.07)'; lobes(c, d.x, d.y, r * 1.2, seed, 0.3, 11); c.fill();
    c.fillStyle = 'rgba(10,8,6,0.09)'; burstPath(c, d.x, d.y, r * 1.0, 11, 0.62, seed, seed); c.fill();
    c.fillStyle = 'rgba(6,4,3,0.15)'; lobes(c, d.x, d.y, r * 0.52, seed + 4, 0.4, 8); c.fill();
    c.strokeStyle = 'rgba(4,3,2,0.26)'; c.lineWidth = 1.1; c.lineCap = 'round'; c.lineJoin = 'round';
    for (let k = 0; k < 6; k++) { // 裂纹：从中心往外折两折
      const a = seed + k * 1.05 + rnd(seed + k) * 0.5, l = r * (0.5 + rnd(seed + k * 2) * 0.5);
      c.beginPath(); c.moveTo(d.x + Math.cos(a) * r * 0.12, d.y + Math.sin(a) * r * 0.12);
      c.lineTo(d.x + Math.cos(a + 0.18) * l * 0.5, d.y + Math.sin(a + 0.18) * l * 0.5); c.lineTo(d.x + Math.cos(a - 0.1) * l, d.y + Math.sin(a - 0.1) * l); c.stroke();
    }
    c.strokeStyle = 'rgba(255,170,80,0.1)'; c.lineWidth = 1; // 余温：靠里的一小圈暗红
    lobes(c, d.x, d.y, r * 0.3, seed + 9, 0.4, 7); c.stroke();
    c.fillStyle = 'rgba(8,6,5,0.16)';
    for (let k = 0; k < 6; k++) { const a = rnd(seed + k * 3.1) * TAU, dist = r * (1.15 + rnd(seed + k * 5.3) * 0.8); droplet(c, d.x + Math.cos(a) * dist, d.y + Math.sin(a) * dist, a, 3 + rnd(seed + k) * r * 0.12, 1 + rnd(seed + k * 2) * r * 0.04); }
  } else {
    c.fillStyle = 'rgba(10,8,6,0.2)'; lobes(c, d.x, d.y, r * 0.8, seed, 0.5, 8); c.fill();
    c.fillStyle = 'rgba(6,4,3,0.16)'; lobes(c, d.x + 1, d.y + 1, r * 0.4, seed + 3, 0.5, 6); c.fill();
    c.fillStyle = 'rgba(10,8,6,0.22)';
    for (let k = 0; k < 4; k++) { const a = rnd(seed + k * 3.1) * TAU, dist = r * (0.95 + rnd(seed + k * 5.3) * 0.7); droplet(c, d.x + Math.cos(a) * dist, d.y + Math.sin(a) * dist, a, 2.4 + rnd(seed + k) * 3, 0.9 + rnd(seed + k * 2) * 1.2); }
  }
}

// ---- 冥河水、业火 ----
const PUDDLE = 'M-13 1C-14-5-8-8-3-7C2-10 10-9 13-3C15 3 10 7 4 7C-2 10-11 8-13 1Z';
export function puddleArt(c, x, y, a, tick) {
  c.save(); c.translate(x, y); c.rotate(rnd(x + y) * 6); c.globalAlpha = a;
  c.fillStyle = 'rgba(30,120,116,0.62)'; c.fill(P(PUDDLE)); c.strokeStyle = 'rgba(8,50,52,0.75)'; c.lineWidth = 1.3; c.lineJoin = 'round'; c.stroke(P(PUDDLE));
  line(c, 'M-8-2C-5-5 0-5.4 3-4', 'rgba(200,255,240,0.75)', 1.2);
  const u = ((tick + x) % 50) / 50; c.globalAlpha = a * (1 - u); c.strokeStyle = 'rgba(200,255,240,0.7)'; c.lineWidth = 1; c.beginPath(); c.ellipse(1, 1, 2 + u * 7, 1 + u * 3.6, 0, 0, TAU); c.stroke();
  c.restore();
}
export function karmaFire(c, x, y, a, tick) { // 一簇留在地上烧的业火
  c.save(); c.translate(x, y + 7);
  halo(c, 0, -8, 26, '255,120,40', 0.45 * a);
  oval(c, 0, 1, 9 * a, 3 * a, 'rgba(20,10,6,0.45)');
  flame(c, tick + x, 0.82 * (0.5 + a * 0.5));
  c.restore();
}

// ---- Boss 的预警圈和留下的火 ----
// q：0 刚出现 → 1 就要落下来。一圈转着的红色虚线，里面一块随时间涨满的红，四枚朝里的箭头
export function warnZone(c, x, y, r, q, tick) {
  c.beginPath(); c.arc(x, y, r, 0, TAU); c.fillStyle = `rgba(255,60,50,${0.1 + q * 0.16})`; c.fill();
  c.beginPath(); c.arc(x, y, r * q, 0, TAU); c.fillStyle = 'rgba(255,90,74,0.34)'; c.fill(); c.strokeStyle = 'rgba(120,20,14,0.6)'; c.lineWidth = 1.2; c.stroke();
  c.save(); c.setLineDash([9, 6]); c.lineDashOffset = -tick * 0.6; c.lineCap = 'round';
  c.beginPath(); c.arc(x, y, r, 0, TAU); c.strokeStyle = 'rgba(28,22,18,0.7)'; c.lineWidth = 4.6; c.stroke(); c.strokeStyle = q > 0.75 && tick % 6 < 3 ? '#fff1c8' : '#ff5a4a'; c.lineWidth = 2.4; c.stroke();
  c.restore();
  if (r > 26) for (let k = 0; k < 4; k++) { c.save(); c.translate(x, y); c.rotate(k * Math.PI / 2 + Math.PI / 4); c.translate(r - 2 - q * 4, 0); part(c, 'M-9 0L1-5.4L-1.4 0L1 5.4Z', '#ff5a4a', { lw: 1.4 }); c.restore(); }
}
export function fireZone(c, x, y, r, a, tick) { // 一片火场：烧黑的地、五簇高低不一的火
  c.save(); c.globalAlpha = a;
  halo(c, x, y, r * 1.3, '255,110,40', 0.5);
  c.fillStyle = 'rgba(16,8,5,0.4)'; lobes(c, x, y + 2, r * 0.92, x + y, 0.3, 9); c.fill();
  c.restore();
  const list = [];
  for (let k = 0; k < 5; k++) { const an = (k * TAU) / 5 + x; list.push([x + Math.cos(an) * r * 0.5, y + Math.sin(an) * r * 0.4 + 6, 0.62 + (k % 3) * 0.13, k]); }
  list.push([x, y + 5, 0.9, 7]);
  list.sort((p, q2) => p[1] - q2[1]);
  for (const [fx, fy, s, k] of list) { c.save(); c.translate(fx, fy); flame(c, tick + k * 4, s * Math.min(1, r / 34) * (0.4 + a * 0.6)); c.restore(); }
}
// Boss 跳起来要落的地方
export function landMark(c, x, y, r, tick) {
  c.save(); c.setLineDash([8, 6]); c.lineDashOffset = tick * 0.7; c.lineCap = 'round';
  c.beginPath(); c.arc(x, y, r, 0, TAU); c.strokeStyle = 'rgba(28,22,18,0.7)'; c.lineWidth = 5; c.stroke(); c.strokeStyle = '#ff5a4a'; c.lineWidth = 2.6; c.stroke();
  c.restore();
  c.save(); c.translate(x, y); line(c, 'M-6-6L6 6M6-6L-6 6', INK, 4.2); line(c, 'M-6-6L6 6M6-6L-6 6', '#ff5a4a', 2); c.restore();
}
// 没炸开的密室：墙上一道裂缝。在"门的位置朝屋里"的坐标系里画（x 沿墙，y 朝屋里）
export function wallCrack(c) {
  line(c, 'M-9-6L-3-14L-7-20L2-26M-3-14L4-12L8-17', 'rgba(8,6,5,0.6)', 2.6); line(c, 'M-9-6L-3-14L-7-20L2-26M-3-14L4-12L8-17', 'rgba(255,255,255,0.24)', 1);
}
// 符文石上发光的符文：按 48 的格子写，原点在格子左上角
export function runeGlow(c, k) {
  const d = 'M24 11L24 35M24 15L33 22L24 29M24 22L16 28';
  line(c, d, INK, 4.4); line(c, d, `rgba(255,222,120,${k})`, 2);
}

// ---- 凹刻：画一遍深的，再错开一点画一遍浅的 ----
function carve(c, build, color, lw, light = 'rgba(255,255,255,0.1)') {
  c.lineCap = 'round'; c.lineJoin = 'round';
  c.save(); c.translate(0.8, 0.9); build(); c.strokeStyle = light; c.lineWidth = lw; c.stroke(); c.restore();
  build(); c.strokeStyle = color; c.lineWidth = lw; c.stroke();
}
function carveP(c, d, color, lw, light = 'rgba(255,255,255,0.1)') {
  c.lineCap = 'round'; c.lineJoin = 'round';
  c.save(); c.translate(0.8, 0.9); c.strokeStyle = light; c.lineWidth = lw; c.stroke(P(d)); c.restore();
  c.strokeStyle = color; c.lineWidth = lw; c.stroke(P(d));
}
const ring = (c, x, y, r) => { c.beginPath(); c.arc(x, y, r, 0, TAU); };
// 十二枚各不相同的记号（楔形、卢恩、甲骨的意思，都是自己编的笔画），在 ±5 的格子里
const GLYPHS = ['M-4-5L0 5L4-5M-2 0L2 0', 'M0-5L0 5M0-3L4 0L0 3', 'M-4-4L4 4M4-4L-4 4M0-5L0-2', 'M-4 5L-4-5L4-5M-4 0L2 0', 'M0-5L-4 0L0 5L4 0Z', 'M-4-5L4-5M0-5L0 5M-3 5L3 5',
  'M-4-3L0-5L4-3M-4 1L0-1L4 1M0-1L0 5', 'M-4-5L-4 5L4 5M0-5L0 1', 'M-4 0L4 0M0-5L0 5M-3-3L3 3', 'M-4 5L0-5L4 5', 'M-4-5L4-5L-4 5L4 5', 'M0-5L0 5M-4-2L0 2L4-2'];

// 各种房间地上的大图案。c 是房间焦痕层的画布（和房间等大），T 是这一层的配色
export function drawSigil(c, type, T, W, H) {
  const cx = W / 2, cy = H / 2, dk = T.dark ? 'rgba(6,4,3,0.5)' : 'rgba(40,24,8,0.42)';
  if (type === 'boss') { // 决斗场：三道环、十二枚记号、一枚八角星
    const red = 'rgba(192,57,43,0.5)';
    c.fillStyle = 'rgba(192,57,43,0.06)'; ring(c, cx, cy, 152); c.fill();
    carve(c, () => ring(c, cx, cy, 152), dk, 7); carve(c, () => ring(c, cx, cy, 152), red, 3.4, 'rgba(0,0,0,0)');
    carve(c, () => ring(c, cx, cy, 128), red, 1.8); carve(c, () => ring(c, cx, cy, 78), red, 1.6);
    for (let k = 0; k < 12; k++) {
      const a = (k * TAU) / 12;
      c.save(); c.translate(cx + Math.cos(a) * 140, cy + Math.sin(a) * 140); c.rotate(a + Math.PI / 2);
      carveP(c, GLYPHS[k], 'rgba(210,70,52,0.7)', 1.6); c.restore();
      const b = a + TAU / 24; carve(c, () => { c.beginPath(); c.moveTo(cx + Math.cos(b) * 128, cy + Math.sin(b) * 128); c.lineTo(cx + Math.cos(b) * 152, cy + Math.sin(b) * 152); }, red, 1.4);
    }
    carve(c, () => { c.beginPath(); for (let k = 0; k <= 8; k++) { const a = -Math.PI / 2 + k * ((TAU * 3) / 8); k ? c.lineTo(cx + Math.cos(a) * 128, cy + Math.sin(a) * 128) : c.moveTo(cx + Math.cos(a) * 128, cy + Math.sin(a) * 128); } }, 'rgba(192,57,43,0.34)', 1.6);
    for (let k = 0; k < 8; k++) { const a = -Math.PI / 2 + (k * TAU) / 8; c.fillStyle = 'rgba(192,57,43,0.55)'; ring(c, cx + Math.cos(a) * 128, cy + Math.sin(a) * 128, 3.4); c.fill(); }
  } else if (type === 'treasure') { // 宝库：台座下的一朵莲座，外面一圈回纹
    const gold = 'rgba(215,178,87,0.62)';
    c.fillStyle = 'rgba(215,178,87,0.08)'; ring(c, cx, cy, 94); c.fill();
    for (const [n, r0, r1, w] of [[16, 62, 92, 9], [8, 30, 64, 13]]) for (let k = 0; k < n; k++) { // 两层花瓣
      const a = (k * TAU) / n + (n === 8 ? TAU / 32 : 0);
      c.save(); c.translate(cx, cy); c.rotate(a);
      carve(c, () => { c.beginPath(); c.moveTo(r0, 0); c.quadraticCurveTo((r0 + r1) / 2, -w, r1, 0); c.quadraticCurveTo((r0 + r1) / 2, w, r0, 0); c.moveTo(r0 + 5, 0); c.lineTo(r1 - 7, 0); }, gold, 1.6);
      c.restore();
    }
    carve(c, () => ring(c, cx, cy, 96), dk, 5); carve(c, () => ring(c, cx, cy, 96), gold, 2.4, 'rgba(0,0,0,0)'); carve(c, () => ring(c, cx, cy, 28), gold, 1.8);
    for (let k = 0; k < 24; k++) { const a = (k * TAU) / 24; c.save(); c.translate(cx + Math.cos(a) * 106, cy + Math.sin(a) * 106); c.rotate(a + Math.PI / 2); carve(c, () => { c.beginPath(); c.moveTo(-5, 3); c.lineTo(-5, -3); c.lineTo(3, -3); c.lineTo(3, 1); c.lineTo(-1, 1); }, gold, 1.3); c.restore(); }
    carve(c, () => ring(c, cx, cy, 116), gold, 1.6);
  } else if (type === 'shop') drawDeck(c, cx, cy);
  else if (type === 'dark') { // 禁室：倒五芒星、两道环、环间一圈记号、五个角上各一支烧剩的蜡烛
    const R = 168, red = 'rgba(220,60,50,0.62)';
    c.fillStyle = 'rgba(20,4,26,0.5)'; c.fillRect(0, 0, W, H);
    c.fillStyle = 'rgba(120,20,30,0.1)'; ring(c, cx, cy, R); c.fill();
    carve(c, () => ring(c, cx, cy, R), 'rgba(6,2,8,0.6)', 8, 'rgba(0,0,0,0)'); carve(c, () => ring(c, cx, cy, R), red, 3.6, 'rgba(0,0,0,0)'); carve(c, () => ring(c, cx, cy, R - 22), red, 1.8, 'rgba(0,0,0,0)');
    const pt = k => { const a = Math.PI / 2 + k * ((TAU * 2) / 5); return [cx + Math.cos(a) * (R - 22), cy + Math.sin(a) * (R - 22)]; };
    const star = () => { c.beginPath(); for (let k = 0; k < 6; k++) { const [x, y] = pt(k); k ? c.lineTo(x, y) : c.moveTo(x, y); } };
    carve(c, star, 'rgba(6,2,8,0.6)', 7, 'rgba(0,0,0,0)'); carve(c, star, red, 3, 'rgba(0,0,0,0)');
    for (let k = 0; k < 20; k++) { const a = (k * TAU) / 20 + 0.16; c.save(); c.translate(cx + Math.cos(a) * (R - 11), cy + Math.sin(a) * (R - 11)); c.rotate(a + Math.PI / 2); c.scale(0.8, 0.8); carveP(c, GLYPHS[(k * 5) % 12], 'rgba(240,90,70,0.75)', 1.6, 'rgba(0,0,0,0)'); c.restore(); }
    for (let k = 0; k < 5; k++) { // 蜡烛
      const a = Math.PI / 2 + k * (TAU / 5), x = cx + Math.cos(a) * (R + 14), y = cy + Math.sin(a) * (R + 14) * 0.98;
      if (y < 18 || y > H - 12) continue;
      c.save(); c.translate(x, y);
      halo(c, 0, -12, 26, '255,150,80', 0.4);
      oval(c, 0, 4, 9, 3.4, 'rgba(120,20,30,0.7)'); // 淌下来的蜡
      part(c, 'M-4 4L-4-8C-4-9.6 4-9.6 4-8L4 4C4 5.6-4 5.6-4 4Z', '#e8dcc0', { lw: 1.5, shade: 'M1-10L5-10L5 6L1 6Z', shadeColor: '#b8a888' });
      line(c, 'M-4-4C-5-2-5 0-4.6 2', '#e8dcc0', 2); line(c, 'M0-9L0-11.6', INK, 1.2);
      c.translate(0, -11); c.scale(0.36, 0.36); part(c, 'M0 2C-8 2-11-4-10-10C-9-16-4-18 0-28C4-18 9-16 10-10C11-4 8 2 0 2Z', '#ff9a2e', { lw: 3.6 }); flat(c, 'M0 0C-4 0-5-3-4.6-7C-4-10-2-12 0-17C2-12 4-10 4.6-7C5-3 4 0 0 0Z', '#fff1b8');
      c.restore();
    }
  } else if (type === 'light') { // 净室：一地的光，中间一面玫瑰窗似的光轮
    const gold = 'rgba(200,160,70,0.6)';
    const g2 = c.createRadialGradient(cx, cy, 20, cx, cy, 340);
    g2.addColorStop(0, 'rgba(255,246,200,0.8)'); g2.addColorStop(1, 'rgba(255,246,200,0)'); c.fillStyle = g2; c.fillRect(0, 0, W, H);
    for (let k = 0; k < 24; k++) { // 长短相间的光芒：细长的锥形
      const a = (k * TAU) / 24, r1 = k % 2 ? 150 : 204, w = k % 2 ? 0.035 : 0.05;
      c.fillStyle = k % 2 ? 'rgba(255,240,180,0.34)' : 'rgba(255,232,150,0.42)';
      c.beginPath(); c.moveTo(cx + Math.cos(a - w) * 66, cy + Math.sin(a - w) * 66); c.lineTo(cx + Math.cos(a) * r1, cy + Math.sin(a) * r1); c.lineTo(cx + Math.cos(a + w) * 66, cy + Math.sin(a + w) * 66); c.closePath(); c.fill();
      c.strokeStyle = gold; c.lineWidth = 1; c.lineJoin = 'round'; c.stroke();
    }
    for (let k = 0; k < 12; k++) { const a = (k * TAU) / 12 + TAU / 24; c.save(); c.translate(cx, cy); c.rotate(a); carve(c, () => { c.beginPath(); c.moveTo(34, 0); c.quadraticCurveTo(48, -9, 62, 0); c.quadraticCurveTo(48, 9, 34, 0); }, gold, 1.5, 'rgba(255,255,255,0.5)'); c.restore(); }
    carve(c, () => ring(c, cx, cy, 64), gold, 2.4, 'rgba(255,255,255,0.5)'); carve(c, () => ring(c, cx, cy, 32), gold, 1.6, 'rgba(255,255,255,0.5)');
    for (let k = 0; k < 8; k++) { const a = (k * TAU) / 8; twinkle(c, cx + Math.cos(a) * 224, cy + Math.sin(a) * 224 * 0.8, 6, 'rgba(255,250,220,0.85)', 0, 0); }
  }
}

// 渡船的甲板：两头尖的船形，木板、钉子、缆绳，船头挂一盏灯
const HULL = 'M-236 6C-222-30-196-48-150-48L150-48C196-48 222-30 236 6C222 42 196 60 150 60L-150 60C-196 60-222 42-236 6Z';
function drawDeck(c, cx, cy) {
  c.save(); c.translate(cx, cy);
  c.fillStyle = 'rgba(8,6,4,0.34)'; c.save(); c.translate(3, 6); c.fill(P(HULL)); c.restore();
  part(c, HULL, '#6a4426', { lw: 2.4 });
  c.save(); c.clip(P('M-224 6C-212-24-190-38-150-38L150-38C190-38 212-24 224 6C212 36 190 50 150 50L-150 50C-190 50-212 36-224 6Z'));
  c.fillStyle = '#8a5c36'; c.fillRect(-240, -60, 480, 130);
  for (let k = 0; k < 11; k++) { // 一块块木板：深浅相间，每块有自己的木纹和两头的钉子
    const x = -220 + k * 40;
    if (k % 2) { c.fillStyle = '#7e5230'; c.fillRect(x, -60, 40, 130); }
    c.strokeStyle = 'rgba(40,22,10,0.34)'; c.lineWidth = 1; c.lineCap = 'round';
    for (let j = 0; j < 3; j++) { const gx = x + 9 + j * 11 + rnd(k * 7 + j) * 4; c.beginPath(); c.moveTo(gx, -40 + rnd(k + j) * 20); c.bezierCurveTo(gx + 3, -10, gx - 3, 14, gx + 1, 46 - rnd(k * 3 + j) * 18); c.stroke(); }
    if (k % 3 === 1) { c.strokeStyle = 'rgba(40,22,10,0.4)'; c.beginPath(); c.ellipse(x + 22, 8 + (k % 2) * -20, 4, 6.4, 0, 0, TAU); c.stroke(); c.beginPath(); c.ellipse(x + 22, 8 + (k % 2) * -20, 1.6, 2.8, 0, 0, TAU); c.stroke(); } // 木节
    c.strokeStyle = 'rgba(30,16,8,0.7)'; c.lineWidth = 1.6; c.beginPath(); c.moveTo(x, -60); c.lineTo(x, 70); c.stroke();
    c.strokeStyle = 'rgba(255,220,170,0.14)'; c.lineWidth = 1; c.beginPath(); c.moveTo(x + 1.4, -60); c.lineTo(x + 1.4, 70); c.stroke();
    for (const ny of [-30, 42]) { dot(c, x + 6, ny, 1.5, '#2a1a0e'); dot(c, x + 34, ny, 1.5, '#2a1a0e'); dot(c, x + 5.6, ny - 0.5, 0.5, '#b8946a'); dot(c, x + 33.6, ny - 0.5, 0.5, '#b8946a'); }
  }
  c.fillStyle = 'rgba(20,10,4,0.2)'; c.fillRect(-240, 34, 480, 30); // 靠下舷的一道暗面
  c.restore();
  line(c, 'M-224 6C-212-24-190-38-150-38L150-38C190-38 212-24 224 6C212 36 190 50 150 50L-150 50C-190 50-212 36-224 6Z', INK, 1.8);
  line(c, 'M-228 2C-216-28-192-42-150-43L150-43', 'rgba(255,220,170,0.3)', 1.2);
  // 船尾一盘缆绳，船头一盏风灯
  c.save(); c.translate(-196, 8);
  for (const r of [15, 10.4, 5.8]) { c.beginPath(); c.ellipse(0, 0, r, r * 0.7, 0, 0, TAU); c.strokeStyle = INK; c.lineWidth = 5.4; c.stroke(); c.strokeStyle = '#c9a86a'; c.lineWidth = 3.2; c.stroke(); c.setLineDash([2, 3]); c.strokeStyle = '#8a6a3a'; c.lineWidth = 1; c.stroke(); c.setLineDash([]); }
  line(c, 'M14 3C20 8 24 16 20 24', INK, 5.4); line(c, 'M14 3C20 8 24 16 20 24', '#c9a86a', 3.2);
  c.restore();
  c.save(); c.translate(200, 6);
  halo(c, 0, -2, 34, '255,210,120', 0.5);
  part(c, 'M-7 9L7 9L8 12L-8 12Z', '#3a342e', { lw: 1.4 }); part(c, 'M-6-7L6-7L7 9L-7 9Z', '#ffe08a', { lw: 1.5, shade: 'M2-7L8-7L8 9L2 9Z', shadeColor: '#e8a83a' });
  line(c, 'M-6.4 1L6.6 1M0-7L0 9', '#3a342e', 1.2); part(c, 'M-8-7L0-13L8-7Z', '#3a342e', { lw: 1.4 });
  c.strokeStyle = INK; c.lineWidth = 1.4; c.beginPath(); c.arc(0, -15, 2.4, 0, TAU); c.stroke();
  c.restore();
  c.restore();
}

// ---- 开局房间地上的按键提示：三组键帽 ----
function keycap(c, x, y, s, draw, dk) {
  c.save(); c.translate(x, y);
  const top = dk ? '#e8e0cc' : '#3a332c', side = dk ? '#a89c84' : '#1c1814', fg = dk ? '#2a2420' : '#f3ecd8', h = s / 2;
  c.globalAlpha = 0.82;
  c.beginPath(); c.roundRect(-h, -h + 3, s, s, 5); c.fillStyle = side; c.fill(); c.strokeStyle = INK; c.lineWidth = 1.6; c.stroke();
  c.beginPath(); c.roundRect(-h, -h, s, s - 2, 5); c.fillStyle = top; c.fill(); c.stroke();
  c.fillStyle = dk ? 'rgba(255,255,255,0.5)' : 'rgba(255,255,255,0.12)'; c.beginPath(); c.roundRect(-h + 3, -h + 2.6, s - 6, 3, 1.5); c.fill();
  draw(fg);
  c.restore();
}
export function drawKeyHints(c, x, y, dk, font) {
  const ch = s => fg => { c.font = `bold 15px Georgia,"Times New Roman",serif`; c.textAlign = 'center'; c.textBaseline = 'middle'; c.fillStyle = fg; c.fillText(s, 0, -0.5); };
  const arrow = rot => fg => { c.save(); c.rotate(rot); c.fillStyle = fg; c.fill(P('M0-6L6 1L2.2 1L2.2 6L-2.2 6L-2.2 1L-6 1Z')); c.restore(); };
  const cap = (s, lx, ly) => { c.font = `bold 17px ${font}`; c.textAlign = 'center'; c.textBaseline = 'middle'; c.lineJoin = 'round'; c.lineWidth = 3.4; c.strokeStyle = dk ? 'rgba(12,10,8,0.6)' : 'rgba(243,236,216,0.6)'; c.strokeText(s, lx, ly); c.fillStyle = dk ? 'rgba(243,236,216,0.82)' : 'rgba(28,22,18,0.82)'; c.fillText(s, lx, ly); };
  const S = 26, G = 29;
  let gx = x - 214;
  keycap(c, gx, y - G, S, ch('W'), dk); keycap(c, gx - G, y, S, ch('A'), dk); keycap(c, gx, y, S, ch('S'), dk); keycap(c, gx + G, y, S, ch('D'), dk); cap('行走', gx, y + 34);
  gx = x;
  keycap(c, gx, y - G, S, arrow(0), dk); keycap(c, gx - G, y, S, arrow(-Math.PI / 2), dk); keycap(c, gx, y, S, arrow(Math.PI), dk); keycap(c, gx + G, y, S, arrow(Math.PI / 2), dk); cap('射击', gx, y + 34);
  gx = x + 200;
  keycap(c, gx, y, S, ch('E'), dk); cap('炸弹', gx, y + 34);
}
