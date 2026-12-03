// 特效：命中、打散、爆炸、火柱、光矛、电弧、美杜莎的凝视；天火、准星、陨星；主角身上的光环和状态记号。
// 和别的素材同一套画法：深色勾线、平涂、一层暗面一小块高光。特效会变大变小，所以形状是按参数现算的，
// 但每一种都有自己的轮廓（爆星、云团、火舌、碎片），不是拿圆圈凑的。消失靠"缩小、散开"，不靠整体变透明。
import { INK, P, part, flat, line, dot, oval, halo } from './kit.js';
import * as TH from './things.js';

const TAU = Math.PI * 2;
const rnd = n => { const v = Math.sin(n * 127.1 + 311.7) * 43758.5453; return v - Math.floor(v); };
const ease = q => 1 - (1 - q) * (1 - q);

// ---- 基本形 ----
// 爆星：n 个尖角，尖角长短按 seed 略有参差。inner 是凹处半径的比例
export function burstPath(c, x, y, r, n, inner, rot = 0, seed = 0) {
  c.beginPath();
  for (let k = 0; k < n * 2; k++) {
    const a = rot + (k / (n * 2)) * TAU, rr = k % 2 ? r * inner : r * (0.82 + rnd(seed + k * 1.7) * 0.36);
    k ? c.lineTo(x + Math.cos(a) * rr, y + Math.sin(a) * rr) : c.moveTo(x + Math.cos(a) * rr, y + Math.sin(a) * rr);
  }
  c.closePath();
}
function burst(c, x, y, r, n, inner, rot, seed, fill, lw) {
  if (r <= 0.3) return;
  burstPath(c, x, y, r, n, inner, rot, seed); c.fillStyle = fill; c.fill();
  if (lw) { c.strokeStyle = INK; c.lineWidth = lw; c.lineJoin = 'round'; c.stroke(); }
}
// 四角星（闪光）
export function twinkle(c, x, y, r, fill, lw = 1, rot = 0) {
  if (r <= 0.3) return;
  c.beginPath();
  for (let k = 0; k < 8; k++) { const a = rot + (k / 8) * TAU, rr = k % 2 ? r * 0.34 : r; k ? c.lineTo(x + Math.cos(a) * rr, y + Math.sin(a) * rr) : c.moveTo(x + Math.cos(a) * rr, y + Math.sin(a) * rr); }
  c.closePath(); c.fillStyle = fill; c.fill();
  if (lw) { c.strokeStyle = INK; c.lineWidth = lw; c.lineJoin = 'round'; c.stroke(); }
}
// 一团团的云：先把所有的墨线圆画出来，再盖上颜色，相邻的云团就连成一个轮廓
function puffs(c, list, fill, shade, hi, lw = 1.5) {
  c.fillStyle = INK; for (const [x, y, r] of list) if (r > 0.4) { c.beginPath(); c.arc(x, y, r + lw, 0, TAU); c.fill(); }
  c.fillStyle = fill; for (const [x, y, r] of list) if (r > 0.4) { c.beginPath(); c.arc(x, y, r, 0, TAU); c.fill(); }
  for (const [x, y, r] of list) {
    if (r < 2.5) continue;
    c.save(); c.beginPath(); c.arc(x, y, r, 0, TAU); c.clip();
    c.fillStyle = shade; c.beginPath(); c.arc(x - r * 0.3, y - r * 0.45, r * 1.12, 0, TAU); c.rect(x + r * 2, y - r * 2, -r * 4, r * 4); c.fill('evenodd');
    c.restore();
    c.fillStyle = hi; c.beginPath(); c.ellipse(x - r * 0.36, y - r * 0.42, r * 0.26, r * 0.15, -0.6, 0, TAU); c.fill();
  }
}
// 一粒飞溅的火星：朝 a 方向的细长菱形
function shard(c, x, y, a, len, w, fill, lw = 1) {
  if (len <= 0.5) return;
  const ux = Math.cos(a), uy = Math.sin(a);
  c.beginPath(); c.moveTo(x + ux * len, y + uy * len); c.lineTo(x - uy * w, y + ux * w); c.lineTo(x - ux * len * 0.45, y - uy * len * 0.45); c.lineTo(x + uy * w, y - ux * w); c.closePath();
  c.fillStyle = fill; c.fill(); if (lw) { c.strokeStyle = INK; c.lineWidth = lw; c.lineJoin = 'round'; c.stroke(); }
}
// 两遍描：底下一道墨线，上面一道颜色
function ink2(c, build, color, lw, under = 2.2) {
  c.lineCap = 'round'; c.lineJoin = 'round';
  build(); c.strokeStyle = INK; c.lineWidth = lw + under; c.stroke();
  build(); c.strokeStyle = color; c.lineWidth = lw; c.stroke();
}

// 火舌：三层。原点在火根，高约 31。t 用来晃
const F_OUT = 'M0 2C-8 2-11-4-10-10C-9.4-15-6-17-5-23C-2-20-1-17 0-14C1-20 0-26-3-31C5-28 11-20 10-10C9.6-3 7 2 0 2Z';
const F_MID = 'M0 1C-5 1-7-3-6-8C-5.4-11-3.6-13-3-16C-1-14 0-12 .6-10C2-13 2-17 1-20C5-17 7-12 6.4-7C6-2 4 1 0 1Z';
const F_CORE = 'M0 0C-2.6 0-3.6-2-3-5C-2.6-7-1-8.4 0-11C2-8.4 3.4-6 3-3.6C2.8-1.4 2 0 0 0Z';
export function flame(c, t, k = 1, cols = ['#e2532a', '#ff9a2e', '#fff1b8'], lw = 1.5) {
  const f = Math.sin(t * 0.4), flip = Math.floor(t / 7) % 2 ? -1 : 1;
  c.save(); c.transform(k * flip, 0, f * 0.1 * k, k * (1 + f * 0.1), 0, 0);
  part(c, F_OUT, cols[0], { lw: lw / k }); flat(c, F_MID, cols[1]); flat(c, F_CORE, cols[2]);
  c.restore();
}

// ---- 一次性的特效（g.fx 里的每一项） ----
export function drawFxArt(c, f, tick) {
  const a = f.t / f.max, q = 1 - a, seed = f.x * 3.3 + f.y * 1.7;
  switch (f.k) {
    case 'hit': {
      if (f.red) { // 你挨打：一圈红色的爆星框，加几片碎屑
        const R = f.r + 4 + ease(q) * 12;
        c.lineJoin = 'round';
        burstPath(c, f.x, f.y - 4, R, 9, 0.7, seed, seed); c.strokeStyle = INK; c.lineWidth = 4.2 * a + 1.6; c.stroke(); c.strokeStyle = '#ff5a4a'; c.lineWidth = 2.6 * a + 0.4; c.stroke();
        for (let k = 0; k < 6; k++) { const an = seed + k * 1.05, d = R + 3 + q * 10; shard(c, f.x + Math.cos(an) * d, f.y - 4 + Math.sin(an) * d, an, 6 * a, 2 * a, '#ff8a7a', 1); }
        break;
      }
      // 命中：打中的那一面迸出一枚爆星，几粒火星往回溅
      const hx = f.x - Math.cos(f.a) * f.r * 0.55, hy = f.y - Math.sin(f.a) * f.r * 0.55, s = (6.5 + Math.min(8, f.r * 0.2)) * (q < 0.25 ? 0.6 + q * 1.6 : a / 0.75);
      for (let k = 0; k < 4; k++) { const an = f.a + Math.PI + (k - 1.5) * 0.62 + (rnd(seed + k) - 0.5) * 0.3, d = 4 + ease(q) * (11 + rnd(seed + k * 3) * 8); shard(c, hx + Math.cos(an) * d, hy + Math.sin(an) * d, an, 6.5 * a, 1.9 * a, k % 2 ? '#ffd65a' : '#ff9a2e', 1); }
      burst(c, hx, hy, s, 5, 0.42, f.a + seed, seed, '#ffd65a', 1.4);
      burst(c, hx, hy, s * 0.5, 5, 0.5, f.a + seed + 0.6, seed, '#fffbe8', 0);
      break;
    }
    case 'pop': { // 小怪被打散：一团烟炸开成几朵小的，中间闪一下
      const n = 6, list = [];
      for (let k = 0; k < n; k++) { const an = seed + (k / n) * TAU, d = f.r * (0.15 + ease(q) * 1.15), r = f.r * (0.56 - q * 0.44) * (0.8 + rnd(seed + k) * 0.4); list.push([f.x + Math.cos(an) * d, f.y + Math.sin(an) * d - q * 5, r]); }
      if (q < 0.5) list.push([f.x, f.y, f.r * 0.7 * (1 - q * 2)]);
      puffs(c, list, '#f3ecd8', '#cdbfa0', '#ffffff', 1.4);
      if (a > 0.55) burst(c, f.x, f.y, f.r * 1.1 * (a - 0.4), 6, 0.4, seed, seed, '#fffbe8', 1.3);
      for (let k = 0; k < 3; k++) { const an = seed * 2 + k * 2.1, d = f.r * (0.8 + q * 1.3); twinkle(c, f.x + Math.cos(an) * d, f.y + Math.sin(an) * d, 4.2 * Math.sin(a * Math.PI), '#ffe680', 0.9, tick * 0.2); }
      break;
    }
    case 'splat': { // 灰烬和余烬（stone：碎石）
      for (let k = 0; k < 9; k++) {
        const an = rnd(seed + k) * TAU, dist = f.r * (0.35 + rnd(seed + k * 2.3) * 1.4) * ease(q), x = f.x + Math.cos(an) * dist, y = f.y + Math.sin(an) * dist - Math.sin(q * Math.PI) * 10;
        const s = (2.2 + rnd(seed + k * 4.1) * 3) * Math.min(1, a * 1.8), rot = an + tick * 0.25 * (k % 2 ? 1 : -1);
        if (f.stone) { // 带棱的石片
          c.save(); c.translate(x, y); c.rotate(rot); c.scale(s / 3, s / 3);
          part(c, 'M-3-1L-1-3L3-2L3 2L0 3L-3 2Z', '#a8a39a', { lw: 0.9 * 3 / Math.max(1, s), shade: 'M0-3L3-2L3 2L0 3Z', shadeColor: '#77726a', hi: 'M-3-1L-1-3L0-1L-2 0Z', hiColor: '#d6d2c8' });
          c.restore();
        } else if (k % 3 === 0) twinkle(c, x, y, s * 1.1, k % 2 ? '#ffd65a' : '#ff9a2e', 0.9, rot);
        else shard(c, x, y, rot, s * 1.3, s * 0.6, '#2a2420', 0), shard(c, x - 0.4, y - 0.4, rot, s * 0.6, s * 0.25, '#6a5e52', 0);
      }
      break;
    }
    case 'boom': drawBoom(c, f, a, q, seed, tick); break;
    case 'pillar': { // 燃烧的锤子沿途降下的火柱：一支从天上扎下来的火矛
      const w = 18 * a + 5, H = 150, col = (ww, fill, lw) => {
        c.beginPath(); c.moveTo(f.x, f.y - H);
        for (let i = 1; i <= 6; i++) { const u = i / 6; c.lineTo(f.x - ww * (0.25 + u * 0.75) / 2 + Math.sin(i * 1.9 + tick * 0.8) * ww * 0.12, f.y - H + u * H); }
        c.quadraticCurveTo(f.x, f.y + ww * 0.45, f.x + ww / 2, f.y);
        for (let i = 5; i >= 1; i--) { const u = i / 6; c.lineTo(f.x + ww * (0.25 + u * 0.75) / 2 + Math.sin(i * 2.3 - tick * 0.8) * ww * 0.12, f.y - H + u * H); }
        c.closePath(); c.fillStyle = fill; c.fill(); if (lw) { c.strokeStyle = INK; c.lineWidth = lw; c.lineJoin = 'round'; c.stroke(); }
      };
      halo(c, f.x, f.y, w * 2.2, '255,170,60', 0.5 * a);
      col(w, '#e2532a', 1.5); col(w * 0.62, '#ffb040', 0); col(w * 0.26, '#fff6d6', 0);
      burst(c, f.x, f.y, w * 0.95, 7, 0.5, tick * 0.3, seed, '#ffd65a', 1.3);
      break;
    }
    case 'ring': { // 一声钝响：两圈断开的声波往外荡
      const R = f.r * ease(q) + 8;
      c.save(); c.globalAlpha = Math.min(1, a * 2.5);
      for (const [k, lw, n] of [[1, 3.2, 6], [0.68, 1.8, 4]]) {
        const rr = R * k, gap = 0.22;
        for (let i = 0; i < n; i++) { const a0 = seed + (i / n) * TAU + gap, a1 = seed + ((i + 1) / n) * TAU - gap; ink2(c, () => { c.beginPath(); c.arc(f.x, f.y, rr, a0, a1); }, k === 1 ? '#ffe08a' : '#fff6d6', lw * (0.4 + a * 0.6), 2); }
      }
      c.restore();
      break;
    }
    case 'beam': { // 拉之眼的光矛
      const dx = f.x2 - f.x, dy = f.y2 - f.y, L = Math.hypot(dx, dy) || 1, ux = dx / L, uy = dy / L, wide = f.w * (0.35 + a * 0.65);
      const lance = (ww, fill, lw) => {
        c.beginPath(); c.moveTo(f.x, f.y);
        c.lineTo(f.x + ux * Math.min(L * 0.3, 26) - uy * ww, f.y + uy * Math.min(L * 0.3, 26) + ux * ww); c.lineTo(f.x2 - uy * ww * 0.8, f.y2 + ux * ww * 0.8);
        c.lineTo(f.x2 + ux * ww, f.y2 + uy * ww); c.lineTo(f.x2 + uy * ww * 0.8, f.y2 - ux * ww * 0.8);
        c.lineTo(f.x + ux * Math.min(L * 0.3, 26) + uy * ww, f.y + uy * Math.min(L * 0.3, 26) - ux * ww); c.closePath();
        c.fillStyle = fill; c.fill(); if (lw) { c.strokeStyle = INK; c.lineWidth = lw; c.lineJoin = 'round'; c.stroke(); }
      };
      halo(c, f.x2, f.y2, f.w * 5, '255,230,150', a * 0.8);
      lance(wide * 1.5, f.crit ? '#ff5a4a' : '#ff9a2e', 1.5); lance(wide * 0.95, f.crit ? '#ffb0a0' : '#ffd65a', 0); lance(wide * 0.38, '#fffbe8', 0);
      burst(c, f.x2, f.y2, f.w * 3.2 * (0.5 + a * 0.5), 7, 0.45, seed, seed, f.crit ? '#ff8a7a' : '#ffe680', 1.4);
      burst(c, f.x2, f.y2, f.w * 1.5 * a, 7, 0.5, seed + 0.4, seed, '#fffbe8', 0);
      twinkle(c, f.x, f.y, f.w * 2 * a, '#fffbe8', 1, 0.4);
      break;
    }
    case 'arc': { // 连锁闪电：一道折线，带一根分叉
      const pts = [[f.x, f.y]];
      for (let k = 1; k < 5; k++) pts.push([f.x + ((f.x2 - f.x) * k) / 5 + (rnd(k + tick) - 0.5) * 18, f.y + ((f.y2 - f.y) * k) / 5 + (rnd(k * 3 + tick) - 0.5) * 18]);
      pts.push([f.x2, f.y2]);
      const build = () => { c.beginPath(); pts.forEach((p, i) => (i ? c.lineTo(p[0], p[1]) : c.moveTo(p[0], p[1]))); c.moveTo(pts[2][0], pts[2][1]); c.lineTo(pts[2][0] + (rnd(tick + 7) - 0.5) * 26, pts[2][1] + (rnd(tick + 11) - 0.5) * 26); };
      c.lineCap = 'round'; c.lineJoin = 'miter';
      build(); c.strokeStyle = INK; c.lineWidth = 5.4 * a + 1; c.stroke();
      build(); c.strokeStyle = '#5aaaff'; c.lineWidth = 3.2 * a + 0.6; c.stroke();
      build(); c.strokeStyle = '#f0faff'; c.lineWidth = 1.2 * a + 0.3; c.stroke();
      twinkle(c, f.x2, f.y2, 7 * a, '#d6ecff', 1, tick * 0.5);
      break;
    }
    case 'stamp': drawGaze(c, f, a, tick); break;
    case 'pay': { // 付出去的东西：从你身上划一道弧飞到它那里，一个接一个；落到了闪一下
      for (let k = 0; k < f.n; k++) {
        const u = (f.max - f.t - k * 3) / 18; if (u < 0) continue;
        if (u >= 1) { const v = (u - 1) * 18 / 8; if (v < 1) twinkle(c, f.x2, f.y2, 9 * (1 - v) + 2, f.what === 'blood' ? '#ff8a7a' : f.what === 'soul' ? '#bfe4ff' : '#fff0b0', 1, v * 2); continue; }
        const e2 = u * u * (3 - 2 * u), x = f.x + (f.x2 - f.x) * e2, y = f.y + (f.y2 - f.y) * e2 - Math.sin(u * Math.PI) * 26;
        c.save(); c.translate(x, y);
        if (f.what === 'coin') { c.scale(0.62 * Math.abs(Math.cos(u * 9)) + 0.08, 0.62); TH.coin(c, false); }
        else if (f.what === 'key') { c.rotate(u * 7); c.scale(0.7, 0.7); TH.key(c); }
        else { // 血滴 / 魂滴：一大两小
          const col = f.what === 'soul' ? '#6fa8d9' : '#c0392b', hi = f.what === 'soul' ? '#d6ecff' : '#ff9a8a';
          c.rotate(Math.atan2((f.y2 - f.y) - Math.cos(u * Math.PI) * 26 * Math.PI / 1, f.x2 - f.x) + Math.PI / 2);
          for (const [dx, dy, s] of [[0, 0, 1], [-5, 8, 0.55], [5, 13, 0.45]]) { c.save(); c.translate(dx, dy); c.scale(s, s); part(c, 'M0-8C3-3 5 0 5 3C5 6 3 8 0 8C-3 8-5 6-5 3C-5 0-3-3 0-8Z', col, { lw: 1.5 / s }); dot(c, -1.6, 3, 1.3, hi); c.restore(); }
        }
        c.restore();
      }
      break;
    }
    case 'cheer': { // 有回报：一圈往外绽开的星，加一道往上升的光环。香炉是几缕盘旋上升的青烟
      if (f.kind === 'censer') {
        for (let k = 0; k < 3; k++) { const u = Math.min(1, q * 1.2 + k * 0.12), x = f.x + Math.sin(u * 7 + k * 2) * (5 + u * 8), y = f.y - 6 - u * 46; c.globalAlpha = Math.max(0, 1 - u); c.beginPath(); c.arc(x, y, 3 + u * 6 + 1.3, 0, TAU); c.fillStyle = INK; c.fill(); c.beginPath(); c.arc(x, y, 3 + u * 6, 0, TAU); c.fillStyle = '#d8d2e8'; c.fill(); }
        c.globalAlpha = 1;
      }
      const col = f.kind === 'ghoul' ? '#c9a6ff' : f.kind === 'altar' ? '#ff8a7a' : '#ffe680', u = Math.max(0, (q - 0.2) / 0.8);
      if (u > 0) {
        for (let k = 0; k < 8; k++) { const an = k * 0.785 + 0.3, d = 10 + ease(u) * 26; twinkle(c, f.x + Math.cos(an) * d, f.y + Math.sin(an) * d * 0.8, 6.5 * Math.sin(Math.min(1, u * 1.3) * Math.PI), k % 2 ? col : '#fffbe8', 1, u * 3 + k); }
        c.save(); c.globalAlpha = Math.max(0, 1 - u); c.translate(f.x, f.y + 14 - u * 30); c.scale(1, 0.4);
        ink2(c, () => { c.beginPath(); c.arc(0, 0, 14 + u * 12, 0, TAU); }, col, 2.4, 2); c.restore();
      }
      break;
    }
    case 'dud': { // 付了却没换到东西：一小股灰烟
      puffs(c, [[f.x - 5 - q * 6, f.y - q * 12, 5 * a + 1], [f.x + 4 + q * 5, f.y - 3 - q * 16, 4.4 * a + 1], [f.x, f.y - 6 - q * 22, 3.6 * a]], '#a8a296', '#7c766a', '#d8d2c4', 1.3);
      break;
    }
  }
}

// 爆炸：先是一枚往外窜的爆星（红、橙、黄、白四层），随后火收回去，剩一圈翻滚的黑烟散开
function drawBoom(c, f, a, q, seed, tick) {
  const R = f.r * (0.4 + 0.6 * ease(q)), n = Math.max(7, Math.min(15, Math.round(f.r / 9)));
  const fb = q < 0.3 ? 0.55 + q * 1.5 : Math.max(0, 1 - (q - 0.3) / 0.5);
  if (f.big && a > 0.72) { c.fillStyle = `rgba(255,248,226,${(a - 0.72) * 3})`; c.beginPath(); c.arc(f.x, f.y, f.r * (0.5 + q * 2), 0, TAU); c.fill(); }
  if (q > 0.18) { // 烟
    const list = [], sm = Math.max(5, Math.min(12, Math.round(f.r / 11))), k2 = Math.min(1, (q - 0.18) / 0.25) * (a < 0.35 ? a / 0.35 : 1);
    for (let k = 0; k < sm; k++) { const an = seed + (k / sm) * TAU + q * 0.5, d = R * (0.72 + rnd(seed + k) * 0.22); list.push([f.x + Math.cos(an) * d, f.y + Math.sin(an) * d - q * f.r * 0.12, R * (0.15 + rnd(seed + k * 2) * 0.11) * k2]); }
    puffs(c, list, '#62564a', '#3e342c', '#8a7c6c', 1.5);
  }
  if (fb > 0.02) {
    const r0 = R * fb, rot = seed + q * 0.6;
    burst(c, f.x, f.y, r0, n, 0.7, rot, seed, '#e2532a', Math.min(2.2, 1.2 + f.r / 80));
    burst(c, f.x, f.y, r0 * 0.78, n, 0.68, rot + 0.3, seed + 5, '#ff9a2e', 0);
    burst(c, f.x, f.y, r0 * 0.54, Math.max(6, n - 3), 0.62, rot + 0.7, seed + 9, '#ffd65a', 0);
    burst(c, f.x, f.y, r0 * 0.3 * Math.min(1, fb * 1.4), 6, 0.6, rot + 1, seed + 13, '#fffbe8', 0);
  }
  const sp = Math.min(10, 4 + Math.round(f.r / 20)); // 溅出去的火星
  for (let k = 0; k < sp; k++) { const an = seed * 1.3 + (k / sp) * TAU + rnd(seed + k) * 0.5, d = f.r * (0.5 + ease(q) * (0.6 + rnd(seed + k * 5) * 0.45)); shard(c, f.x + Math.cos(an) * d, f.y + Math.sin(an) * d, an, (5 + f.r * 0.06) * a, (1.6 + f.r * 0.012) * a, k % 2 ? '#ffd65a' : '#ff9a2e', 1); }
  if (f.big) { // 冲击波
    const rr = f.r * (0.3 + ease(q) * 0.85);
    c.save(); c.globalAlpha = Math.min(1, a * 2);
    ink2(c, () => { c.beginPath(); c.arc(f.x, f.y, rr, 0, TAU); }, '#fff1c8', 3 * a + 0.6, 2.4);
    c.restore();
  }
}

// 美杜莎的凝视：一张石青色的脸从屏幕中间压过来，蛇发乱舞，金眼竖瞳
const GZ_FACE = 'M0-46C26-46 42-28 42-4C42 22 24 44 0 50C-24 44-42 22-42-4C-42-28-26-46 0-46Z';
const GZ_SNAKE = 'M0-38C-9-48 8-56 0-68C-6-77 3-86 9-82';
function drawGaze(c, f, a, tick) {
  c.save(); c.globalAlpha = Math.min(1, a * 1.6) * 0.9; c.translate(f.x, f.y); const k = 1 + a * a * 1.5; c.scale(k, k);
  for (let i = 0; i < 9; i++) { // 蛇发
    c.save(); c.rotate(-1.5 + i * 0.375 + Math.sin(tick * 0.3 + i * 1.7) * 0.09); if (i % 2) c.scale(-1, 1);
    line(c, GZ_SNAKE, INK, 9.4); line(c, GZ_SNAKE, i % 3 ? '#4f8a52' : '#3f7a4a', 6.4); line(c, 'M-1-42C-8-49 6-56 0-66', '#a8d48a', 1.3);
    oval(c, 10, -81.5, 5.6, 4, '#4f8a52', 1.5, 0.4); dot(c, 11, -83, 1.2, '#ffe680'); line(c, 'M15-80L20-78M20-78L22-80M20-78L22-76', '#d8452f', 1.1);
    c.restore();
  }
  part(c, GZ_FACE, '#9ab89a', { lw: 2.6, shade: 'M8-48C34-40 46-20 44 0C42 26 22 46 0 52L46 54L48-50Z', shadeColor: '#789a7c', hi: 'M-30-22C-26-34-16-40-6-41C-16-36-24-28-26-18Z', hiColor: '#c2d8c0' });
  line(c, 'M-30-34L-22-26L-27-20M26 30L20 24L24 18M-6-44L-2-36', '#5a7a60', 1.2); // 石头上的裂纹
  for (const s of [-1, 1]) {
    c.save(); c.scale(s, 1);
    halo(c, 17, -8, 20, '255,230,128', 0.55);
    part(c, 'M6-8C10-18 24-18 30-9C24-1 12-1 6-8Z', '#ffe680', { lw: 2, shade: 'M6-6C14 0 24 0 30-7L30 2L6 2Z', shadeColor: '#e0a83a' });
    part(c, 'M18-15C20-11 20-5 18-2C16-5 16-11 18-15Z', INK, { noStroke: true }); dot(c, 15, -11, 1.6, '#ffffff');
    line(c, 'M4-18L30-25', INK, 3.2);
    c.restore();
  }
  line(c, 'M-3 2C-5 8-5 12 0 13C5 12 5 8 3 2', '#5a7a60', 1.6);
  part(c, 'M-17 22C-8 30 8 30 17 22C10 36-10 36-17 22Z', '#3a1a1a', { lw: 2 });
  part(c, 'M-11 26L-8 33L-5 27Z', '#fbf7ec', { lw: 1 }); part(c, 'M11 26L8 33L5 27Z', '#fbf7ec', { lw: 1 });
  c.restore();
}

// ---- 武器的画面 ----
// 蓄力环：一段随蓄力变长的弧；满了以后整圈发亮，四颗星绕着转
export function chargeRing(c, x, y, r, k, tick) {
  const full = k >= 1;
  ink2(c, () => { c.beginPath(); c.arc(x, y, r, -Math.PI / 2, -Math.PI / 2 + TAU * Math.min(1, k)); }, full ? '#ffe680' : '#ff9a2e', full ? 3.2 + Math.sin(tick * 0.5) : 1.6 + k * 1.6, 2);
  if (full) for (let i = 0; i < 4; i++) { const a = tick * 0.12 + i * TAU / 4; twinkle(c, x + Math.cos(a) * r, y + Math.sin(a) * r, 4.4, '#fffbe8', 0.9, a); }
  else { const a = -Math.PI / 2 + TAU * k; twinkle(c, x + Math.cos(a) * r, y + Math.sin(a) * r, 3.4, '#ffd65a', 0.9, tick * 0.2); }
}
// 天火：一道翻卷的火柱。(ox,oy) 起点，(ux,uy) 方向，L 长度，half 半宽
export function fireBeam(c, ox, oy, ux, uy, L, half, tick, deep) {
  if (half < 0.6) return;
  const n = Math.max(4, Math.ceil(L / 14));
  const band = (k, fill, lw) => {
    c.beginPath(); c.moveTo(ox - ux * half * 0.5, oy - uy * half * 0.5);
    for (let i = 0; i <= n; i++) { const d = (i / n) * L, o = half * k * Math.min(1, 0.35 + i * 0.5) + Math.sin(i * 0.9 - tick * 0.9) * 3 * k; c.lineTo(ox + ux * d - uy * o, oy + uy * d + ux * o); }
    for (let i = n; i >= 0; i--) { const d = (i / n) * L, o = half * k * Math.min(1, 0.35 + i * 0.5) + Math.sin(i * 0.9 + tick * 0.9 + 2) * 3 * k; c.lineTo(ox + ux * d + uy * o, oy + uy * d - ux * o); }
    c.closePath(); c.fillStyle = fill; c.fill(); if (lw) { c.strokeStyle = INK; c.lineWidth = lw; c.lineJoin = 'round'; c.stroke(); }
  };
  band(1.12, deep ? '#b8261a' : '#e2532a', 1.8); band(0.8, deep ? '#ff5a2a' : '#ff9a2e', 0); band(0.5, '#ffd65a', 0); band(0.22, '#fffbe8', 0);
  const ex = ox + ux * L, ey = oy + uy * L;
  halo(c, ex, ey, half * 3, '255,220,140', 0.7);
  burst(c, ex, ey, half * 1.7, 9, 0.55, tick * 0.4, 3, '#ff9a2e', 1.5); burst(c, ex, ey, half * 0.95, 7, 0.5, -tick * 0.3, 8, '#fffbe8', 0);
  burst(c, ox, oy, half * 1.05, 7, 0.55, -tick * 0.35, 5, '#ffd65a', 1.3);
}
// 宝珠和主人之间的牵丝
export function tether(c, x0, y0, x1, y1, tick) {
  c.save(); c.setLineDash([2, 6]); c.lineDashOffset = -tick * 0.4; c.lineCap = 'round';
  c.beginPath(); c.moveTo(x0, y0); c.lineTo(x1, y1); c.strokeStyle = 'rgba(28,22,18,0.5)'; c.lineWidth = 3; c.stroke(); c.strokeStyle = '#a0e6dc'; c.lineWidth = 1.5; c.stroke();
  c.restore();
}
// 陨星的准星：四段弧、四枚朝里的箭头、正中一点红
export function reticle(c, tick) {
  c.save(); c.rotate(tick * 0.04);
  for (let k = 0; k < 4; k++) {
    c.rotate(Math.PI / 2);
    ink2(c, () => { c.beginPath(); c.arc(0, 0, 16, 0.3, Math.PI / 2 - 0.3); }, '#ffd65a', 2.4, 2.2);
    part(c, 'M9 0L21-4.4L18.4 0L21 4.4Z', '#ffd65a', { lw: 1.4 });
  }
  dot(c, 0, 0, 3.2, '#ff5a4a', 1.4); dot(c, -0.9, -0.9, 0.9, '#ffd0c8');
  c.restore();
}
// 天火＋陨星：蓄力时往准星收拢的一圈火环
export function gatherRing(c, x, y, r, k, tick) {
  c.save(); c.setLineDash([10, 7]); c.lineDashOffset = tick * 0.8; c.lineCap = 'round';
  c.beginPath(); c.arc(x, y, r, 0, TAU); c.strokeStyle = `rgba(28,22,18,${0.25 + k * 0.5})`; c.lineWidth = 4.6; c.stroke(); c.strokeStyle = k >= 1 ? '#ffe680' : '#ff7a3a'; c.lineWidth = 2.4; c.globalAlpha = 0.4 + k * 0.6; c.stroke();
  c.restore();
}
// 从天而降的陨星。k：大小（1 是普通的），q：0 刚出现 → 1 落地，fall：还悬在多高
const ROCK = 'M-13-4C-12-12-4-16 4-14C12-13 16-6 14 3C12 11 4 15-4 14C-11 12-15 5-13-4Z';
export function meteor(c, x, y, k, q, fall, tick) {
  // 落点：越近影子越实，外面一圈警示
  const rr = (12 + q * 40) * k;
  c.fillStyle = `rgba(10,8,6,${0.14 + q * 0.3})`; c.beginPath(); c.ellipse(x, y, rr, rr * 0.5, 0, 0, TAU); c.fill();
  c.save(); c.translate(x, y); c.scale(1, 0.5); c.setLineDash([9, 6]); c.lineDashOffset = -tick * 0.7;
  c.beginPath(); c.arc(0, 0, 54 * k, 0, TAU); c.strokeStyle = 'rgba(28,22,18,0.55)'; c.lineWidth = 4.4; c.stroke(); c.strokeStyle = '#ff7a3a'; c.lineWidth = 2.2; c.stroke();
  c.restore();
  c.save(); c.translate(x, y - fall - 14 * k); c.scale(k, k);
  halo(c, 0, -10, 46, '255,150,50', 0.55);
  for (const [dx, s, ph] of [[-7, 2, 3], [7, 2.1, 9], [0, 2.9, 0]]) { c.save(); c.translate(dx, -4); flame(c, tick + ph, s, ['#e2532a', '#ffb040', '#fff1b8'], 1.6 / k); c.restore(); } // 尾焰朝上
  part(c, ROCK, '#8a4a2a', { lw: 2 / k, shade: 'M-16 2C-6 10 8 8 16-6L18 18L-18 18Z', shadeColor: '#4a2414', hi: 'M-10-6C-8-11-3-13 2-12.6C-3-11-7-8-8-4Z', hiColor: '#c9844a' });
  oval(c, -4, 3, 3.4, 2.4, '#4a2414', 0, 0.3); oval(c, 6, -3, 2.4, 1.8, '#4a2414', 0, -0.2); oval(c, 3, 8, 1.8, 1.3, '#4a2414');
  line(c, 'M-11 6L-6 9L-1 13M10 4L7 9M-2-9L2-6', '#ffb040', 1.2);
  c.restore();
}

// ---- 敌方的特殊子弹 ----
// 日轮：一圈尖芒的小太阳
export function sunDisc(c, r, tick) {
  halo(c, 0, 0, r * 2.2, '255,200,60', 0.55);
  burst(c, 0, 0, r * 1.42, 10, 0.68, tick * 0.12, 0.5, '#ff9a2e', 1.5);
  c.beginPath(); c.arc(0, 0, r * 0.86, 0, TAU); c.fillStyle = '#ffd65a'; c.fill();
  c.save(); c.clip(); c.fillStyle = '#e8962a'; c.beginPath(); c.arc(-r * 0.3, -r * 0.35, r * 1.02, 0, TAU); c.rect(r * 2, -r * 2, -r * 4, r * 4); c.fill('evenodd'); c.restore();
  c.beginPath(); c.arc(0, 0, r * 0.86, 0, TAU); c.strokeStyle = INK; c.lineWidth = 1.5; c.stroke();
  oval(c, -r * 0.3, -r * 0.36, r * 0.24, r * 0.14, '#fffbe8', 0, -0.6);
}
// 冰棱：按"半径 9"写
export function iceShard(c, r) {
  c.save(); c.scale(r / 9, r / 9);
  part(c, 'M0-11L7-4L6 6L0 11L-7 5L-6-5Z', '#bfe4ff', { lw: 1.6 * 9 / r, shade: 'M0-11L7-4L6 6L0 11Z', shadeColor: '#6fb0e8', hi: 'M-4-4L0-9L0-2Z', hiColor: '#ffffff' });
  line(c, 'M0-11L0 11M-6-5L6 6', '#3f86c9', 0.8);
  c.restore();
}

// ---- 主角身上的光环 ----
export function auraInvuln(c, x, y, r, tick) { // 金身：一圈金环，六枚菱片绕着转
  halo(c, x, y, r + 10, '255,225,130', 0.5);
  ink2(c, () => { c.beginPath(); c.arc(x, y, r, 0, TAU); }, '#ffe08a', 2.2, 2);
  for (let k = 0; k < 6; k++) { const a = tick * 0.08 + k * TAU / 6; shard(c, x + Math.cos(a) * r, y + Math.sin(a) * r, a + Math.PI / 2, 5, 2.4, '#fffbe8', 1); }
}
export function auraHaste(c, x, y, r, k, tick) { // 疾行：三道甩出去的风痕
  c.save(); c.globalAlpha = k;
  for (let i = 0; i < 3; i++) { const a0 = tick * 0.3 + i * 2.1; ink2(c, () => { c.beginPath(); c.arc(x, y, r + i * 4, a0, a0 + 1.9); }, '#ffe08a', 1.8, 1.8); twinkle(c, x + Math.cos(a0 + 1.9) * (r + i * 4), y + Math.sin(a0 + 1.9) * (r + i * 4), 3, '#fffbe8', 0.8, a0); }
  c.restore();
}
export function auraRage(c, x, y, r, tick) { // 怒：六簇小红焰
  for (let k = 0; k < 6; k++) { const a = tick * 0.05 + k * TAU / 6; c.save(); c.translate(x + Math.cos(a) * r, y + Math.sin(a) * r * 0.9 + 4); flame(c, tick + k * 5, 0.36, ['#c8261e', '#ff5a4a', '#ffd0a0'], 1.3); c.restore(); }
}
const PLATE = 'M0-4.6C2-3.6 3.6-3.6 4.6-4L4.6 0C4.6 2.6 2.6 4.4 0 5.4C-2.6 4.4-4.6 2.6-4.6 0L-4.6-4C-3.6-3.6-2-3.6 0-4.6Z';
export function auraShield(c, x, y, r, n, tick) { // 护盾：一圈虚线，上面挂着和层数一样多的小盾
  c.save(); c.setLineDash([7, 5]); c.lineDashOffset = -tick * 0.4; c.lineCap = 'round';
  c.beginPath(); c.arc(x, y, r, 0, TAU); c.strokeStyle = 'rgba(28,22,18,0.6)'; c.lineWidth = 4.2; c.stroke(); c.strokeStyle = '#a0d7ff'; c.lineWidth = 2.2; c.stroke();
  c.restore();
  for (let k = 0; k < Math.min(n, 6); k++) { const a = -Math.PI / 2 + tick * 0.03 + k * TAU / Math.min(n, 6); c.save(); c.translate(x + Math.cos(a) * r, y + Math.sin(a) * r); part(c, PLATE, '#cfe8ff', { lw: 1.2, shade: 'M0-5L5-5L5 6L0 6Z', shadeColor: '#8fc0e8' }); line(c, 'M0-2.6L0 3', '#5a8ab8', 0.9); c.restore(); }
}
// 魂火：倒下以后升起来的那一缕
export function soulWisp(c, sway) {
  halo(c, 0, -4, 26, '160,215,255', 0.7);
  c.save(); c.transform(1, 0, sway * 0.12, 1, 0, 0);
  part(c, 'M0 9C-7 9-9 3-7-3C-6-8-2-10-1-17C4-12 8-8 7-1C6.6 5 5 9 0 9Z', '#eaf6ff', { lw: 1.5, shade: 'M0 9C4 6 7 2 7-3L9 10Z', shadeColor: '#b4d8f2', hi: 'M-4-2C-4-5-2.4-7-1-8.6C-1.6-6-2.4-4-2.6-1Z', hiColor: '#ffffff' });
  oval(c, -2.4, 1.4, 1, 1.5, INK); oval(c, 2.4, 1.4, 1, 1.5, INK);
  c.restore();
}

// ---- 敌人头上的状态记号 ----
export function markHunt(c) { // 猎印：一枚红色的靶标
  ink2(c, () => { c.beginPath(); c.arc(0, 0, 5.4, 0, TAU); c.moveTo(-8.4, 0); c.lineTo(-3, 0); c.moveTo(3, 0); c.lineTo(8.4, 0); c.moveTo(0, -8.4); c.lineTo(0, -3); c.moveTo(0, 3); c.lineTo(0, 8.4); }, '#ff5a4a', 1.8, 2);
  dot(c, 0, 0, 1.3, '#ff5a4a');
}
export function markStun(c, tick, frozen) { // 眩晕：三颗星绕着头顶转；冻住：三片冰晶
  for (let k = 0; k < 3; k++) {
    const a = tick * 0.16 + k * TAU / 3, x = Math.cos(a) * 9, y = Math.sin(a) * 3.4;
    if (frozen) { c.save(); c.translate(x, y); iceShard(c, 3.6); c.restore(); } else twinkle(c, x, y, 4.4, '#ffe680', 0.9, a);
  }
}
export function markPoison(c, r, tick) { // 中毒：往上冒的绿泡
  for (const [dx, ph, s] of [[0.7, 0, 2.6], [-0.5, 9, 2], [0.1, 15, 1.6]]) { const u = ((tick + ph) % 22) / 22; dot(c, dx * r, -r * 0.9 - u * 9, s * (1 - u * 0.4), '#7ad24a', 1); dot(c, dx * r - s * 0.3, -r * 0.9 - u * 9 - s * 0.3, s * 0.3, '#d8ffb0'); }
}
export function markWeb(c, r) { // 蛛丝缠身
  c.lineCap = 'round';
  const build = () => { c.beginPath(); for (const a of [-0.5, 0.15, 0.8]) { c.moveTo(-r - 3, -r * a - 2); c.lineTo(r + 3, r * a * 0.6 + 2); } c.moveTo(-r * 0.5, -r * 0.7); c.quadraticCurveTo(-r * 0.2, 0, -r * 0.6, r * 0.6); c.moveTo(r * 0.4, -r * 0.6); c.quadraticCurveTo(r * 0.7, 0, r * 0.3, r * 0.7); };
  build(); c.strokeStyle = 'rgba(28,22,18,0.5)'; c.lineWidth = 2.6; c.stroke(); build(); c.strokeStyle = '#eef2f5'; c.lineWidth = 1.2; c.stroke();
}
