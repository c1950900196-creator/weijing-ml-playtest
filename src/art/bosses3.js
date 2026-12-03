// Boss（下）：米克特兰的羽蛇、库尔、太初深渊、须弥山、鸿蒙、补天台。画法约定见 bosses.js。
import { K, INK, part, flat, inside, strokeIn, line, dot, oval, ground, halo, eyes, dark, lite } from './kit.js';
import { sub, flame, stars, alert } from './bosses.js';

const HEAD = 'M-14-10C-14-20-8-24.6 0-24.6C8-24.6 14-20 14-10C14-2 8.6 4 0 4C-8.6 4-14-2-14-10Z';
const HEAD_SH = 'M-15-6C-7 3 7 3 15-9L15 5L-15 5Z', HEAD_HI = 'M-9.6-16C-8-20.4-4-22.8 0-23C-4.6-21.4-7.6-18.6-8.8-14Z';
const ROBE = 'M-17 0C-22 12-22 24-18 33L18 33C22 24 22 12 17 0Z';
// 莲台：两层花瓣
const lotus = (c, y, w, n = 7) => { for (const [row, col] of [[1, '#e88ab0'], [0, '#f8c8d6']]) for (let k = 0; k < n; k++) { const x = (k - (n - 1) / 2) * (w * 2 / n) + (row ? w / n : 0), yy = y + row * 4; if (Math.abs(x) > w) continue; part(c, `M${x - w / n * 1.15} ${yy + 6}C${x - w / n * 1.3} ${yy - 2} ${x - 2} ${yy - 7} ${x} ${yy - 9}C${x + 2} ${yy - 7} ${x + w / n * 1.3} ${yy - 2} ${x + w / n * 1.15} ${yy + 6}Z`, col, { lw: 1.6, shade: `M${x} ${yy - 9}C${x + 2} ${yy - 7} ${x + w / n * 1.3} ${yy - 2} ${x + w / n * 1.15} ${yy + 6}L${x} ${yy + 6}Z` }); } };
const sparkle = (c, x, y, r, col = '#fff6d0') => flat(c, `M${x} ${y - r * 2}L${x + r * .5} ${y - r * .5}L${x + r * 2} ${y}L${x + r * .5} ${y + r * .5}L${x} ${y + r * 2}L${x - r * .5} ${y + r * .5}L${x - r * 2} ${y}L${x - r * .5} ${y - r * .5}Z`, col);

export const BOSS_C = {
  // ===== 羽蛇神：长着羽毛的大蛇。蜿蜒着横飞、一路抖落羽毛；停下来张开颈羽就是要刮旋风 =====
  quetzal(c, e, v) {
    const a = Math.atan2(e.vy || 0, e.vx || 1), spin = e.state === 1; c.rotate(a);
    for (let k = 7; k >= 1; k--) { const x = -k * 13, y = Math.sin(v.t * .22 - k * .7) * (6 + k), s = 1 - k * .07; part(c, `M${x - 9 * s} ${y}C${x - 9 * s} ${y - 11 * s} ${x + 9 * s} ${y - 11 * s} ${x + 9 * s} ${y}C${x + 9 * s} ${y + 11 * s} ${x - 9 * s} ${y + 11 * s} ${x - 9 * s} ${y}Z`, k % 2 ? '#2f9a6a' : '#3fb87a', { lw: 1.8, shade: `M${x - 10} ${y + 1}L${x + 10} ${y + 1}L${x + 10} ${y + 13}L${x - 10} ${y + 13}Z` });
      for (const s2 of [-1, 1]) part(c, `M${x - 3} ${y + s2 * 8 * s}L${x - 8} ${y + s2 * 17 * s}L${x + 3} ${y + s2 * 9 * s}Z`, ['#d8452f', '#e8c05a', '#3f86c9'][k % 3], { lw: 1.3 }); }
    part(c, `M-96 ${Math.sin(v.t * .22 - 5.6) * 14}L-112 ${Math.sin(v.t * .22 - 6.3) * 16 - 7}L-108 ${Math.sin(v.t * .22 - 6.3) * 16}L-112 ${Math.sin(v.t * .22 - 6.3) * 16 + 7}Z`, '#d8452f', { lw: 1.5 });
    for (let k = 0; k < 9; k++) { const b = Math.PI * (.55 + k * .1125), L = spin ? 30 : 23, cols = ['#d8452f', '#e8c05a', '#3f86c9', '#f3ecd8']; sub(c, 0, 0, 1, () => part(c, `M-3 -10C-5-${L - 6}-3-${L} 0-${L + 4}C3-${L} 5-${L - 6} 3-10Z`, cols[k % 4], { lw: 1.5, shade: `M0-${L + 4}C3-${L} 5-${L - 6} 3-10L0-10Z` }), b - Math.PI / 2 + Math.sin(v.t * .1 + k) * .05); }
    part(c, 'M-12-14C0-18 16-14 24-6C27-3 27 3 24 6C16 14 0 18-12 14C-17 9-17-9-12-14Z', '#3fb87a', { lw: 2.1, shade: 'M-14 2C2 7 18 7 26 1L26 18L-14 18Z', hi: 'M-7-11C0-13.6 10-12 16-8C8-10 1-10-5-8Z' });
    part(c, 'M12-5L27-9L27 9L12 5Z', '#3a0f0c', { lw: 1.5 }); flat(c, 'M16-5.6L18 0L20-6.6ZM16 5.6L18 0L20 6.6ZM22.6-7.6L24-3L25.4-8.2ZM22.6 7.6L24 3L25.4 8.2Z', '#fbf7ec'); line(c, 'M18 0L33 0M33 0L36-2.6M33 0L36 2.6', '#c23a2b', 1.7);
    for (const s of [-1, 1]) { halo(c, 6, s * 8, 7, '255,200,80', .6); oval(c, 6, s * 8, 3.6, 3, '#ffc24a', 1.3); oval(c, 6.8, s * 8, 1.1, 2.6, INK); line(c, `M1 ${s * 12}L11 ${s * 11}`, INK, spin ? 2.6 : 1.4); }
    if (spin) { c.rotate(-a); for (let k = 0; k < 3; k++) { c.strokeStyle = `rgba(200,255,220,${.55 - k * .15})`; c.lineWidth = 2.6; c.beginPath(); c.arc(0, 0, 44 + k * 9, v.t * .2 + k, v.t * .2 + k + 2.2); c.stroke(); } alert(c, -50); }
  },
  // ===== 埃列什基伽勒：苏美尔的冥后。层层牛角的高冠、青金石的项饰、一袭长袍；弹墙从四面压过来，每堵只留一个缺口 =====
  ereshkigal(c, e, v) {
    const bob = Math.sin(v.t * .05) * 1.3, w = Math.sin(v.t * .08) * 1.6;
    for (const s of [-1, 1]) part(c, `M${s * 12} 2C${s * 26}-8 ${s * 40}-4 ${s * 44} 8C${s * 40} 9 ${s * 39} 14 ${s * 40} 18C${s * 35} 17 ${s * 33} 22 ${s * 34} 26C${s * 28} 24 ${s * 22} 26 ${s * 14} 30Z`, '#24384f', { lw: 1.9, shade: `M${s * 12} 12C${s * 24} 4 ${s * 36} 4 ${s * 45} 8L${s * 45} 32L${s * 12} 32Z`, shadeColor: '#16243a' });
    for (const s of [-1, 1]) line(c, `M${s * 16} 6C${s * 26}-1 ${s * 34} 0 ${s * 40} 6M${s * 17} 14C${s * 24} 9 ${s * 30} 9 ${s * 35} 13`, '#6fb0e8', 1.1);
    sub(c, -27, 2, 1, () => { line(c, 'M0 32L0-30', INK, 4.8); line(c, 'M0 32L0-30', '#8a6a3a', 2.6); c.strokeStyle = INK; c.lineWidth = 4.6; c.beginPath(); c.arc(0, -36, 6.4, 0, 6.3); c.stroke(); c.strokeStyle = '#e8c05a'; c.lineWidth = 2.4; c.stroke(); dot(c, 0, -36, 2.4, '#3f6ac9', 1); line(c, 'M-5-29L5-29', INK, 3.4); line(c, 'M-5-29L5-29', '#e8c05a', 1.6); });
    c.translate(0, bob);
    part(c, `M-17 0C-24 12-25 24 ${-23 + w} 34L${23 - w} 34C25 24 24 12 17 0Z`, '#2a3f6a', { lw: 2.1, shade: 'M3-2L26-2L26 36L10 36Z', shadeColor: '#1a2a4a' });
    for (const y of [10, 18, 26]) { strokeIn(c, 'M-17 0C-24 12-25 24-23 34L23 34C25 24 24 12 17 0Z', `M-26 ${y}C-10 ${y + 4} 10 ${y + 4} 26 ${y}`, '#e8c05a', 1.6); for (let k = -4; k <= 4; k++) inside(c, 'M-17 0C-24 12-25 24-23 34L23 34C25 24 24 12 17 0Z', `M${k * 5.4 - 1.6} ${y + 3.4}L${k * 5.4} ${y + 7}L${k * 5.4 + 1.6} ${y + 3.4}Z`, '#6fb0e8'); }
    part(c, 'M-14 0C-9 9 9 9 14 0C11-4 6-6 0-6C-6-6-11-4-14 0Z', '#e8c05a', { lw: 1.7 }); strokeIn(c, 'M-14 0C-9 9 9 9 14 0C11-4 6-6 0-6C-6-6-11-4-14 0Z', 'M-11 0C-6 5 6 5 11 0', '#3f6ac9', 2.4); for (let k = -2; k <= 2; k++) dot(c, k * 4.4, 3.6 - k * k * .4, 1.3, '#3f6ac9', .7);
    dot(c, -21, 12, 4.8, '#d9c4a8', 1.7); dot(c, 21, 12, 4.8, '#d9c4a8', 1.7); c.strokeStyle = '#e8c05a'; c.lineWidth = 1.8; for (const s of [-1, 1]) { c.beginPath(); c.arc(s * 21, 12, 4.8, 3.4, 6); c.stroke(); }
    part(c, 'M-15-10C-18 0-18 10-15 18C-12 12-11 4-11-4L11-4C11 4 12 12 15 18C18 10 18 0 15-10Z', '#16130f', { lw: 1.8 });
    part(c, HEAD, '#d9c4a8', { lw: 2, shade: HEAD_SH, hi: HEAD_HI });
    part(c, 'M-14.4-12C-15-22-8.6-25.4 0-25.4C8.6-25.4 15-22 14.4-12C10-16 4-17 0-17C-4-17-10-16-14.4-12Z', '#16130f', { lw: 1.7 });
    for (let k = 0; k < 3; k++) { const y = -24 - k * 6.4, wd = 12 - k * 2.6; part(c, `M${-wd}${y + 4}L${-wd} ${y}L${wd} ${y}L${wd} ${y + 4}Z`, k % 2 ? '#3f6ac9' : '#e8c05a', { lw: 1.5 }); for (const s of [-1, 1]) part(c, `M${s * wd} ${y + 3}C${s * (wd + 7)} ${y + 2} ${s * (wd + 9)} ${y - 5} ${s * (wd + 6)} ${y - 9}C${s * (wd + 5)} ${y - 4} ${s * (wd + 2)} ${y - 2} ${s * wd} ${y - 1}Z`, '#f1e8d0', { lw: 1.4 }); }
    part(c, 'M-3-43C-3-48 3-48 3-43Z', '#e8c05a', { lw: 1.3 }); dot(c, 0, -47, 2, '#3f6ac9', 1);
    eyes(c, 0, -10, 5.6, [v.lx * 1.3, v.ly * 1.2], { white: true, rx: 1.7, ry: 2.3, color: '#1f3a7a' }); line(c, 'M-9.6-14.6L-2.4-14M9.6-14.6L2.4-14', INK, 1.7); line(c, 'M-8.6-10L-12-9M8.6-10L12-9', INK, 1.4); line(c, 'M-3.4-3C-1-2 1-2 3.4-3', '#8a1c14', 1.7);
    for (const s of [-1, 1]) { dot(c, s * 14.6, -3, 2.4, '#e8c05a', 1); dot(c, s * 14.6, 1, 1.6, '#3f6ac9', .8); }
  },
  // ===== 提亚马特：咸水之母，盘成一圈的海龙。盘在中央甩出螺旋的咸水，掀潮，生出怪物 =====
  tiamat(c, e, v) {
    const a0 = v.t * .012;
    for (let k = 0; k < 3; k++) { c.strokeStyle = `rgba(120,190,230,${.35 - k * .09})`; c.lineWidth = 2.4; c.beginPath(); c.ellipse(0, 22, 44 + k * 7 + Math.sin(v.t * .06 + k) * 2, 12 + k * 2, 0, 0, 6.3); c.stroke(); }
    for (let k = 15; k >= 0; k--) { const a = a0 + k * .39, rr = 27 - k * .2, x = Math.cos(a) * rr, y = 6 + Math.sin(a) * rr * .72, s = 1 - k * .034, col = k % 2 ? '#2f7a8a' : '#3a94a4';
      part(c, `M${x - 10 * s} ${y}C${x - 10 * s} ${y - 12 * s} ${x + 10 * s} ${y - 12 * s} ${x + 10 * s} ${y}C${x + 10 * s} ${y + 12 * s} ${x - 10 * s} ${y + 12 * s} ${x - 10 * s} ${y}Z`, col, { lw: 1.8, shade: `M${x - 11} ${y + 1}L${x + 11} ${y + 1}L${x + 11} ${y + 14}L${x - 11} ${y + 14}Z` });
      if (k % 2 === 0) part(c, `M${x - 3 * s} ${y - 10 * s}L${x} ${y - 19 * s}L${x + 3 * s} ${y - 10 * s}Z`, '#d8e6c8', { lw: 1.3 }); c.strokeStyle = '#1f5a6a'; c.lineWidth = 1.1; c.beginPath(); c.arc(x, y + 2, 5 * s, .3, 2.84); c.stroke(); }
    const hx = Math.cos(a0 - .5) * 20, hy = -6 + Math.sin(a0 - .5) * 8;
    sub(c, hx * .3, -16, 1.1, () => {
      for (const s of [-1, 1]) part(c, `M${s * 8}-14C${s * 14}-22 ${s * 20}-26 ${s * 24}-34C${s * 25}-25 ${s * 22}-17 ${s * 15}-10Z`, '#d8e6c8', { lw: 1.8, shade: `M${s * 14}-13C${s * 19}-20 ${s * 23}-26 ${s * 24}-34L${s * 26}-9Z`, shadeColor: '#9ab8a0' });
      for (const s of [-1, 1]) part(c, `M${s * 14}-4C${s * 22}-8 ${s * 27}-2 ${s * 24} 4C${s * 21} 7 ${s * 16} 6 ${s * 14} 2Z`, '#7fc8d8', { lw: 1.5 });
      part(c, 'M-16-4C-16-15-9-20 0-20C9-20 16-15 16-4C16 2 13 6 9 9C7 14 4 17 0 17C-4 17-7 14-9 9C-13 6-16 2-16-4Z', '#3a94a4', { lw: 2.1, shade: 'M-17 0C-8 9 8 9 17-4L17 19L-17 19Z', hi: 'M-11-11C-9-15.6-4.6-18 0-18.4C-5-16.6-8.6-13.6-9.8-9Z' });
      part(c, 'M-8 2C-8-3-4.6-5 0-5C4.6-5 8-3 8 2C8 8 4.6 11 0 11C-4.6 11-8 8-8 2Z', '#7fc8d8', { lw: 1.5 }); oval(c, -2.4, -1, 1, 1.5, INK); oval(c, 2.4, -1, 1, 1.5, INK);
      part(c, 'M-7 5C-3 7 3 7 7 5C6.4 10 3.4 12.6 0 12.6C-3.4 12.6-6.4 10-7 5Z', '#3a0f0c', { lw: 1.5 }); flat(c, 'M-6 5L-5 9L-3.4 5.8ZM6 5L5 9L3.4 5.8ZM-2 6L-1 8.6L0 6.2ZM2 6L1 8.6L0 6.2Z', '#fbf7ec');
      for (const s of [-1, 1]) { halo(c, s * 7 + v.lx, -8 + v.ly, 6, '255,220,90', .6); oval(c, s * 7 + v.lx, -8 + v.ly, 2.8, 3, '#ffd65a', 1.2); oval(c, s * 7 + v.lx * 1.4, -8 + v.ly * 1.3, 1, 2.3, INK); line(c, `M${s * 12}-13L${s * 3}-10.6`, INK, 2.2); }
      line(c, 'M-6 13C-8 18-7 22-9 26M0 14C0 19 1 23 0 28M6 13C8 18 7 22 9 26', '#d8e6c8', 1.6);
    });
  },
  // ===== 混沌：无面者。传说给它凿开七窍它就死了——每过一个阶段，身上就多开几窍，从窍里漏出光来 =====
  wuzishu(c, e, v) {
    const ph = e.phase || 1, bob = Math.sin(v.t * .07) * 2, p = Math.sin(v.t * .05) * 1.2;
    halo(c, 0, 0, 64, ph >= 3 ? '255,120,80' : ph >= 2 ? '200,150,255' : '150,130,220', .3);
    for (const s of [-1, 1]) for (let k = 0; k < 2; k++) { const f = Math.sin(v.t * .25 + k) * 3 * s; part(c, `M${s * 22} ${-12 + k * 14}C${s * 34} ${-26 + k * 12 - f} ${s * 46} ${-22 + k * 12 - f} ${s * 48} ${-12 + k * 12 - f}C${s * 43} ${-12 + k * 12} ${s * 41} ${-7 + k * 12} ${s * 42} ${-3 + k * 12}C${s * 36} ${-5 + k * 12} ${s * 30} ${-1 + k * 12} ${s * 24} ${2 + k * 12}Z`, '#5a4a8a', { lw: 1.9, shade: `M${s * 22} ${-6 + k * 12}L${s * 50} ${-12 + k * 12}L${s * 50} ${6 + k * 12}L${s * 22} ${6 + k * 12}Z`, shadeColor: '#3a2f66' }); }
    for (let k = 0; k < 6; k++) { const x = (k - 2.5) * 10, w = Math.sin(v.t * .2 + k) * 2; part(c, `M${x - 4} 26C${x - 5} 32 ${x - 6 + w} 36 ${x - 3 + w} 39L${x + 3 + w} 39C${x + 6 + w} 36 ${x + 5} 32 ${x + 4} 26Z`, '#3a2f66', { lw: 1.6 }); }
    c.translate(0, bob);
    part(c, `M-33 ${4 + p}C-35-16-20-32 0-32C20-32 35-16 33 ${4 - p}C33 22 20 33 0 33C-20 33-33 22-33 ${4 + p}Z`, '#2a2444', { lw: 2.2, shade: 'M-35 8C-16 26 18 26 35 2L35 35L-35 35Z', shadeColor: '#16122a', hi: 'M-23-12C-19-21-10-27 0-28C-11-24-18-17-20-8Z', hiColor: '#4a4078' });
    strokeIn(c, 'M-33 4C-35-16-20-32 0-32C20-32 35-16 33 4C33 22 20 33 0 33C-20 33-33 22-33 4Z', 'M-28 4C-18 10-8 0 2 6C12 12 22 2 30 8M-30-8C-20-2-10-12 0-6C10 0 20-10 30-4M-26 16C-16 22-6 12 4 18C14 24 22 16 28 20', '#4a4078', 1.3);
    for (const [x, y, r, k] of [[-20, -18, 1.3, 0], [18, -20, 1.1, 1], [24, 10, 1.4, 2], [-24, 12, 1.1, 3], [-4, 24, 1, 4], [8, -26, .9, 5]]) sparkle(c, x, y, r * (Math.sin(v.t * .2 + k * 1.7) > .5 ? 1.4 : 1), '#d9c8ff');
    // 七窍：两眼、两耳、两鼻孔、一张嘴。第一阶段一窍不开
    const holes = [[-10, -8, 5, 3.6], [10, -8, 5, 3.6], [0, 12, 9, 4.6], [-3, 2, 1.8, 2.4], [3, 2, 1.8, 2.4], [-27, -2, 2.6, 4.6], [27, -2, 2.6, 4.6]], open = ph >= 3 ? 7 : ph >= 2 ? 3 : 0, glow = ph >= 3 ? '255,120,80' : '220,190,255', core = ph >= 3 ? '#ffb08a' : '#f0e6ff';
    if (!open) { line(c, 'M-14-8C-11-10-9-10-6-8M6-8C9-10 11-10 14-8', '#4a4078', 1.6); line(c, 'M-8 12C-3 14 3 14 8 12', '#4a4078', 1.6); }
    holes.slice(0, open).forEach(([x, y, rx, ry], k) => { halo(c, x, y, rx * 2.6, glow, .7); oval(c, x, y, rx, ry, INK); oval(c, x + (k < 2 ? v.lx : 0), y + (k < 2 ? v.ly : 0), rx * .62, ry * .62, core); if (k < 2) oval(c, x + v.lx * 1.8, y + v.ly * 1.6, 1.4, 2, INK); line(c, `M${x - rx - 1.6} ${y - ry - .6}L${x - rx + 1} ${y - ry + 1.6}M${x + rx + 1.6} ${y + ry + .6}L${x + rx - 1} ${y + ry - 1.6}`, '#8a7ad8', 1.2); });
    if (ph >= 3) for (let k = 0; k < 5; k++) { const a = k * 1.257 + .4; line(c, `M${Math.cos(a) * 20} ${Math.sin(a) * 20}L${Math.cos(a + .1) * 27} ${Math.sin(a + .1) * 27}L${Math.cos(a - .06) * 32} ${Math.sin(a - .06) * 31}`, '#ffb08a', 1.6); }
  },
  // ===== 倪克斯：夜的女神。一袭缀满星星的夜幕，隐进黑暗里再从别处现身；星星成片落下 =====
  nyx(c, e, v) {
    const bob = Math.sin(v.t * .06) * 2, w = Math.sin(v.t * .07) * 3, VEIL = `M-18-14C-34 0-40 20 ${-44 + w} 36L-22 30L-10 37L0 31L10 37L22 30L${44 - w} 36C40 20 34 0 18-14Z`;
    halo(c, 0, -4, 66, '90,70,180', .35); c.translate(0, bob);
    part(c, VEIL, '#1c1840', { lw: 2.1, shade: 'M2-16C12 4 14 22 8 38L46 38L22-16Z', shadeColor: '#0e0b26' });
    for (const [x, y, r, k] of [[-28, 14, 1.3, 0], [-18, 26, 1, 1], [-32, 28, .9, 2], [26, 10, 1.2, 3], [30, 26, 1.1, 4], [16, 28, .9, 5], [-12, 8, .8, 6], [34, 18, .7, 7], [-36, 20, .7, 8], [10, 20, .8, 9]]) { c.save(); c.clip(new Path2D(VEIL)); sparkle(c, x, y, r * (Math.sin(v.t * .18 + k * 1.9) > .4 ? 1.5 : 1)); c.restore(); }
    c.save(); c.clip(new Path2D(VEIL)); c.strokeStyle = 'rgba(160,140,255,.35)'; c.lineWidth = 1.2; c.beginPath(); c.moveTo(-28, 14); c.lineTo(-18, 26); c.lineTo(-32, 28); c.moveTo(26, 10); c.lineTo(30, 26); c.lineTo(16, 28); c.stroke(); c.restore();
    part(c, 'M-12 0C-15 10-14 22-10 30L10 30C14 22 15 10 12 0Z', '#3a3272', { lw: 1.9, shade: 'M2-2L16-2L16 32L6 32Z', shadeColor: '#262052' }); line(c, 'M-12.6 13C-4 16 4 16 12.6 13', '#c9d2dc', 2.2); dot(c, 0, 14.6, 2.2, '#bfeaff', 1);
    dot(c, -16, 10, 4.4, '#d6d2ea', 1.6); dot(c, 16, 10, 4.4, '#d6d2ea', 1.6);
    part(c, HEAD, '#d6d2ea', { lw: 2, shade: HEAD_SH, shadeColor: '#aaa4cc', hi: HEAD_HI });
    part(c, `M-14.4-10C-16-22-9-27 0-27C9-27 16-22 14.4-10C${17 + w * .3} 0 16 12 19 22L13 18C12 8 12-2 11-9C9-15 5-18 0-18C-5-18-9-15-11-9C-12-2-12 8-13 18L-19 22C-16 12 ${-17 - w * .3} 0-14.4-10Z`, '#0e0b26', { lw: 1.9, hi: 'M-8-22C-5-25.4-1-26.4 2-26.2C-2-24.6-5-22.4-6.6-19Z', hiColor: '#3a3272' });
    part(c, 'M-9-26C-5-34 5-34 9-26C5-29-5-29-9-26Z', '#f3ecd8', { lw: 1.6 }); for (const [x, y] of [[-6, -20], [7, -22], [-10, -12], [11, -10]]) sparkle(c, x, y, .8);
    for (const s of [-1, 1]) { halo(c, s * 5.6 + v.lx, -10 + v.ly, 6, '200,180,255', .6); } eyes(c, 0, -10, 5.6, [v.lx * 1.3, v.ly * 1.2], { rx: 1.8, ry: 2.5, color: '#3a2a8a' }); line(c, 'M-9-14.4C-7-15.8-4.6-15.8-3-15M9-14.4C7-15.8 4.6-15.8 3-15', INK, 1.4); line(c, 'M-2.6-3C-1-2.2 1-2.2 2.6-3', '#6a4aa8', 1.6);
  },
  // ===== 千手观音：背后一轮手臂缓缓转着放出弹幕，手里托着净瓶，脚下是莲台。这是一场考验，不是一场厮杀 =====
  guanyin(c, e, v) {
    const bob = Math.sin(v.t * .05) * 1.2, n = 14;
    halo(c, 0, -8, 70, '255,240,180', .35);
    for (let k = 0; k < n; k++) { const an = (e.aimA || 0) * .6 + k * 6.2832 / n, len = 44 + (k % 2) * 7; sub(c, 0, -6 + bob, 1, () => { line(c, `M0-14L0-${len}`, INK, 6.4); line(c, `M0-14L0-${len}`, '#f1d9a8', 4); part(c, `M-4-${len}C-5-${len + 6}-3-${len + 9} 0-${len + 10}C3-${len + 9} 5-${len + 6} 4-${len}Z`, '#f6e2c8', { lw: 1.4 }); line(c, `M-1.6-${len + 3}L-1.6-${len + 8}M1.6-${len + 3}L1.6-${len + 8}`, INK, .8); c.strokeStyle = '#e8c05a'; c.lineWidth = 1.6; c.beginPath(); c.arc(0, -len + 3, 3.6, .3, 2.84); c.stroke(); }, an); }
    c.strokeStyle = INK; c.lineWidth = 5; c.beginPath(); c.arc(0, -10 + bob, 24, 0, 6.3); c.stroke(); c.strokeStyle = '#e8c05a'; c.lineWidth = 2.6; c.stroke();
    lotus(c, 30, 26);
    c.translate(0, bob);
    part(c, 'M-18 0C-24 12-24 22-22 30L22 30C24 22 24 12 18 0Z', '#f6f1e4', { lw: 2.1, shade: 'M3-2L26-2L26 32L10 32Z', shadeColor: '#d6cdb8' }); strokeIn(c, 'M-18 0C-24 12-24 22-22 30L22 30C24 22 24 12 18 0Z', 'M-12 4C-14 14-14 24-13 31M0 6L0 31M12 4C14 14 14 24 13 31M-6 5C-7 15-7 24-6.4 31', '#b8ac8c', 1.1); line(c, 'M-19 13C-6 16.6 6 16.6 19 13', '#e8c05a', 2.2);
    line(c, 'M-9 0C-4 7 4 7 9 0', '#e8c05a', 2.2); for (const x of [-6, -3, 0, 3, 6]) dot(c, x, 4.4 - Math.abs(x) * .4, 1.3, x ? '#e8c05a' : '#d8452f', .7);
    dot(c, -10, 15, 4.4, '#f6e2c8', 1.6); dot(c, 10, 15, 4.4, '#f6e2c8', 1.6); part(c, 'M-3 8C-3 5 3 5 3 8L4.6 12C6 15 4.6 20 0 20C-4.6 20-6 15-4.6 12Z', '#bfeaff', { lw: 1.6, shade: 'M0 5L6 5L6 21L0 21Z', shadeColor: '#8fc8e6' }); line(c, 'M0 5C2 0 5-3 8-4', '#3f8a4a', 1.8); for (const [x, y] of [[4, -1], [7, -4], [9, -2]]) oval(c, x, y, 2, 1, '#58a36a', .7, -.5);
    part(c, HEAD, '#f6e2c8', { lw: 2, shade: HEAD_SH, hi: HEAD_HI });
    part(c, 'M-14.4-12C-15-22-8.6-25.6 0-25.6C8.6-25.6 15-22 14.4-12C11-16 5-18 0-18C-5-18-11-16-14.4-12Z', '#16130f', { lw: 1.7 }); part(c, 'M-5-25C-6-33 6-33 5-25Z', '#16130f', { lw: 1.6 });
    part(c, 'M-11-20L-9-30L-4-25L0-35L4-25L9-30L11-20C5-23-5-23-11-20Z', '#e8c05a', { lw: 1.6, shade: 'M1-35L9-30L11-20C7-22 3-22.6 1-22.6Z' }); dot(c, 0, -26, 2.2, '#d8452f', 1); part(c, 'M-2-30C-2-33 2-33 2-30C2-28-2-28-2-30Z', '#f6e2c8', { lw: 1 });
    for (const s of [-1, 1]) part(c, `M${s * 13}-12C${s * 16.6}-13 ${s * 17.6}-6 ${s * 16.4} 1C${s * 15.6} 4 ${s * 13.6} 3.6 ${s * 13} 1Z`, '#f6e2c8', { lw: 1.5 });
    c.strokeStyle = INK; c.lineWidth = 1.7; c.lineCap = 'round'; for (const s of [-1, 1]) { c.beginPath(); c.moveTo(s * 5.6 - 2.8, -10.6); c.quadraticCurveTo(s * 5.6, -8.4, s * 5.6 + 2.8, -10.6); c.stroke(); } line(c, 'M-9-15C-7-16.4-4.6-16.4-3-15.6M9-15C7-16.4 4.6-16.4 3-15.6', INK, 1.3);
    dot(c, 0, -15.6, 1.4, '#d8452f', .7); line(c, 'M-2.6-3C-1-2 1-2 2.6-3', '#c23a2b', 1.6);
  },
  // ===== 如来：金身端坐莲台，两重圆光。五指连按、金轮、佛光——半血后佛光更盛。这也是一场考验 =====
  rulai(c, e, v) {
    const bob = Math.sin(v.t * .04) * 1, rage = v.rage;
    halo(c, 0, -6, rage ? 96 : 78, '255,230,140', rage ? .55 : .38);
    for (let k = 0; k < 24; k++) { const a = k * .2618 + v.t * .004, r0 = 46, r1 = k % 2 ? 62 : 54 + (rage ? 8 : 0); c.strokeStyle = `rgba(255,220,120,${rage ? .7 : .45})`; c.lineWidth = k % 2 ? 2.4 : 1.4; c.beginPath(); c.moveTo(Math.cos(a) * r0, -8 + Math.sin(a) * r0); c.lineTo(Math.cos(a) * r1, -8 + Math.sin(a) * r1); c.stroke(); }
    c.strokeStyle = INK; c.lineWidth = 5.4; c.beginPath(); c.arc(0, -2, 42, 0, 6.3); c.stroke(); c.strokeStyle = '#e8c05a'; c.lineWidth = 3; c.stroke(); c.fillStyle = 'rgba(255,236,170,.28)'; c.beginPath(); c.arc(0, -2, 40, 0, 6.3); c.fill();
    for (let k = 0; k < 10; k++) { const a = k * .628 + v.t * .01; flame(c, Math.cos(a) * 42, -2 + Math.sin(a) * 42, .5, v.t + k * 7, '#e8c05a', '#fff6d0'); }
    c.strokeStyle = INK; c.lineWidth = 4.6; c.beginPath(); c.arc(0, -14 + bob, 23, 0, 6.3); c.stroke(); c.strokeStyle = '#f6d98a'; c.lineWidth = 2.4; c.stroke(); c.fillStyle = 'rgba(255,246,208,.5)'; c.beginPath(); c.arc(0, -14 + bob, 21.6, 0, 6.3); c.fill();
    lotus(c, 31, 32, 9);
    c.translate(0, bob);
    part(c, 'M-30 22C-32 14-20 10 0 10C20 10 32 14 30 22C28 30-28 30-30 22Z', '#c9742a', { lw: 2.1, shade: 'M-31 22C-14 28 14 28 31 20L31 31L-31 31Z', shadeColor: '#9a5418' }); line(c, 'M-18 18C-8 22 8 22 18 18M-24 21C-12 26 12 26 24 21', '#9a5418', 1.3);
    part(c, 'M-19-2C-24 8-23 18-18 24L18 24C23 18 24 8 19-2Z', '#e8b84a', { lw: 2.1, shade: 'M3-4L26-4L26 26L10 26Z', shadeColor: '#c9942a', hi: 'M-14 3C-12-1-7-3-3-3C-8-1-11 3-12 9Z', hiColor: '#fff0b0' });
    inside(c, 'M-19-2C-24 8-23 18-18 24L18 24C23 18 24 8 19-2Z', 'M-6-4L24-4L24 26L-22 26C-18 14-12 4-6-4Z', '#c9742a'); line(c, 'M-6-3C-12 5-18 15-21 25', INK, 1.5); strokeIn(c, 'M-19-2C-24 8-23 18-18 24L18 24C23 18 24 8 19-2Z', 'M2 0C-4 8-8 17-10 25M10 0C5 8 2 17 1 25M17 4C13 11 11 18 10 25', '#9a5418', 1.2);
    part(c, 'M-9 14C-9 10 9 10 9 14C9 19 5 21 0 21C-5 21-9 19-9 14Z', '#e8b84a', { lw: 1.7 }); line(c, 'M-4 13L-4 18M-1.4 12.6L-1.4 18.6M1.4 12.6L1.4 18.6M4 13L4 18', '#c9942a', 1);
    for (const s of [-1, 1]) part(c, `M${s * 14}-14C${s * 18.6}-15 ${s * 19.6}-7 ${s * 18} 1C${s * 17} 4.6 ${s * 14.6} 4 ${s * 14} 1Z`, '#e8b84a', { lw: 1.6 });
    part(c, HEAD, '#e8b84a', { lw: 2.1, shade: HEAD_SH, shadeColor: '#c9942a', hi: HEAD_HI, hiColor: '#fff0b0' });
    part(c, 'M-14.4-13C-15-23-8.6-26 0-26C8.6-26 15-23 14.4-13C10-17 4-18.6 0-18.6C-4-18.6-10-17-14.4-13Z', '#2a3a6a', { lw: 1.7 }); part(c, 'M-6-25C-6-32 6-32 6-25Z', '#2a3a6a', { lw: 1.6 });
    for (const [x, y] of [[-9, -19.6], [-4.6, -21.6], [0, -22.4], [4.6, -21.6], [9, -19.6], [-6.6, -24], [-2.2, -25], [2.2, -25], [6.6, -24], [-2.4, -28.4], [2.4, -28.4], [0, -30.6]]) { c.strokeStyle = '#16243f'; c.lineWidth = 1; c.beginPath(); c.arc(x, y, 1.7, 0, 5); c.stroke(); }
    dot(c, 0, -31.6, 1.8, '#d8452f', 1);
    c.strokeStyle = INK; c.lineWidth = 1.8; c.lineCap = 'round'; for (const s of [-1, 1]) { c.beginPath(); c.moveTo(s * 5.8 - 3, -10.4); c.quadraticCurveTo(s * 5.8, -8, s * 5.8 + 3, -10.4); c.stroke(); } line(c, 'M-9.6-14.6C-7.4-16.2-4.6-16.2-3-15.4M9.6-14.6C7.4-16.2 4.6-16.2 3-15.4', INK, 1.4);
    dot(c, 0, -15.6, 1.6, '#f3ecd8', .8); line(c, 'M0-9L-1.4-5.6L1-5.6', '#9a6a1c', 1.3); line(c, 'M-3-2.6C-1-1.6 1-1.6 3-2.6', '#8a3a14', 1.7);
  },
  // ===== 盘古：开天辟地的巨人。头生双角、须发如草、手提巨斧；每过一个阶段，身上就多裂开几道光——他正在化成天地万物 =====
  pangu(c, e, v) {
    const ph = e.ph || 1, bob = Math.sin(v.t * .05) * 1.4, sw = Math.sin(v.t * .05) * .1, light = ph >= 3 ? '255,240,180' : '255,200,120';
    if (ph >= 2) halo(c, 0, 0, 70, light, ph >= 3 ? .45 : .28);
    for (const s of [-1, 1]) part(c, `M${s * 7} 28C${s * 6} 33 ${s * 21} 34 ${s * 22} 37C${s * 22} 39 ${s * 3} 39 ${s * 3} 37Z`, '#6a5a3a', { lw: 1.9 });
    c.translate(0, bob);
    sub(c, 32, 0, 1, () => { line(c, 'M0 30L0-34', INK, 6.4); line(c, 'M0 30L0-34', '#7a5a34', 3.8); for (const s of [-1, 1]) part(c, `M${s * 1.8}-36C${s * 12}-40 ${s * 20}-34 ${s * 21}-25C${s * 22}-16 ${s * 14}-10 ${s * 1.8}-13Z`, '#9aa6b0', { lw: 2, shade: `M${s * 2}-24C${s * 10}-21 ${s * 17}-21 ${s * 22}-24L${s * 22}-9L${s * 2}-9Z`, hi: `M${s * 5}-33C${s * 10}-35 ${s * 15}-33 ${s * 17}-28C${s * 12}-30 ${s * 8}-30.6 ${s * 5}-30Z` }); dot(c, 0, -25, 3, '#e8c05a', 1.2); }, sw);
    part(c, 'M-26-10C-32 2-31 22-22 32L22 32C31 22 32 2 26-10C16-16-16-16-26-10Z', '#b89a6a', { lw: 2.2, shade: 'M3-16L34-16L34 34L12 34Z', shadeColor: '#8a6e44', hi: 'M-21-6C-17-11-9-13-3-13C-10-11-15-6-17 0Z' });
    inside(c, 'M-26-10C-32 2-31 22-22 32L22 32C31 22 32 2 26-10C16-16-16-16-26-10Z', 'M-34 18L34 18L34 34L-34 34Z', '#3f6a3a'); for (let k = -5; k <= 5; k++) inside(c, 'M-26-10C-32 2-31 22-22 32L22 32C31 22 32 2 26-10C16-16-16-16-26-10Z', `M${k * 5.4 - 3} 18L${k * 5.4} ${27 + (k % 2) * 4}L${k * 5.4 + 3} 18Z`, k % 2 ? '#58a36a' : '#2f5a2a'); line(c, 'M-29 18C-10 21.6 10 21.6 29 18', INK, 1.6);
    line(c, 'M-10 0C-6 4-2 4 0 2C2 4 6 4 10 0M0 2L0 14', dark('#b89a6a', .35), 1.5);
    const cracks = ['M-18-4L-12 2L-16 8L-9 13', 'M14-8L9-1L15 5L10 12', 'M-4 6L2 11L-2 16', 'M20 8L16 14L21 18', 'M-22 10L-18 15'];
    cracks.slice(0, ph >= 3 ? 5 : ph >= 2 ? 3 : 1).forEach(d => { strokeIn(c, 'M-26-10C-32 2-31 22-22 32L22 32C31 22 32 2 26-10C16-16-16-16-26-10Z', d, `rgba(${light},.9)`, ph >= 2 ? 3.4 : 2); strokeIn(c, 'M-26-10C-32 2-31 22-22 32L22 32C31 22 32 2 26-10C16-16-16-16-26-10Z', d, '#ffffff', 1.1); });
    for (const s of [-1, 1]) { part(c, `M${s * 24}-8C${s * 34}-6 ${s * 38} 4 ${s * 35} 14C${s * 31} 17 ${s * 26} 15 ${s * 24} 10Z`, '#b89a6a', { lw: 1.9, shade: `M${s * 28}-8L${s * 39}-8L${s * 39} 18L${s * 30} 18Z`, shadeColor: '#8a6e44' }); dot(c, s * 31, 16, 6.4, '#c9ae7e', 1.9); }
    for (const s of [-1, 1]) part(c, `M${s * 8}-34C${s * 12}-42 ${s * 20}-46 ${s * 25}-52C${s * 26}-43 ${s * 22}-35 ${s * 15}-30Z`, '#f1e8d0', { lw: 1.9, shade: `M${s * 14}-33C${s * 19}-40 ${s * 23}-46 ${s * 25}-52L${s * 27}-29Z`, shadeColor: '#c4b896' });
    part(c, 'M-17-22C-17-33-10-38 0-38C10-38 17-33 17-22C17-13 11-6 0-6C-11-6-17-13-17-22Z', '#c9ae7e', { lw: 2.1, shade: 'M-18-17C-9-7 9-7 18-20L18-5L-18-5Z', shadeColor: '#a08a5e', hi: 'M-12-28C-10-33-5-35.8 0-36C-5.6-34.4-9.4-31.2-10.8-26Z' });
    part(c, 'M-17.4-24C-19-34-10-39.6 0-39.6C10-39.6 19-34 17.4-24C13-29 7-31 0-31C-7-31-13-29-17.4-24Z', '#4a3a26', { lw: 1.8 }); for (let k = -3; k <= 3; k++) part(c, `M${k * 5 - 2.6}-36L${k * 5.4} ${-44 - (3 - Math.abs(k)) * 1.6}L${k * 5 + 2.6}-36Z`, '#4a3a26', { lw: 1.4 });
    if (ph >= 2) for (const s of [-1, 1]) halo(c, s * 6.6 + v.lx, -22 + v.ly, 8, light, .7);
    eyes(c, 0, -22, 6.6, [v.lx * 1.4, v.ly * 1.3], { white: true, angry: true, rx: 2, ry: 2.4, color: ph >= 3 ? '#e8a020' : '#3a2a1a' });
    part(c, 'M-13-14C-9-12-4-13.6 0-13.6C4-13.6 9-12 13-14C14-2 9 6 5 14C4 9 2 7 0 7C-2 7-4 9-5 14C-9 6-14-2-13-14Z', '#4a3a26', { lw: 1.9, shade: 'M1-14C6-6 6 4 4 14L15 0L15-14Z', shadeColor: '#2e2416' }); line(c, 'M-7-9C-6-3-5 2-4 6M7-9C6-3 5 2 4 6M0-10L0 3', '#6a5638', 1.2); line(c, 'M-4.6-13C-2-11 2-11 4.6-13', INK, 1.6);
  },
  // ===== 女娲：人首蛇身，五色石绕着她转。五色石连珠 → 抟土造人 + 蛇尾横扫 → 天漏。最后的考验 =====
  nuwa(c, e, v) {
    const bob = Math.sin(v.t * .06) * 1.6, w = Math.sin(v.t * .09) * 3, cols = ['#d8452f', '#e8c05a', '#3f86c9', '#f6f1e4', '#2a2a30'];
    halo(c, 0, -4, 66, '160,220,255', .3);
    part(c, `M-8 10C-26 10-38 20-36 28C-34 37 28 39 36 30C${42 + w} 24 40 14 30 13C${34 + w} 18 32 25 24 27C12 30-18 30-22 25C-24 21-16 19-6 20Z`, '#3f9a8a', { lw: 2.1, shade: 'M-38 28C-10 36 18 36 40 22L40 40L-38 40Z' }); strokeIn(c, `M-8 10C-26 10-38 20-36 28C-34 37 28 39 36 30C42 24 40 14 30 13C34 18 32 25 24 27C12 30-18 30-22 25C-24 21-16 19-6 20Z`, 'M-30 19C-27 22-27 28-30 31M-20 28C-17 30-17 33-20 35M-6 30C-3 32-3 35-6 37M10 30C13 32 13 35 10 37M26 28C29 30 29 33 26 35M34 16C37 18 37 22 34 25', '#1f6a5a', 1.3);
    inside(c, `M-8 10C-26 10-38 20-36 28C-34 37 28 39 36 30C42 24 40 14 30 13C34 18 32 25 24 27C12 30-18 30-22 25C-24 21-16 19-6 20Z`, 'M-30 33C-10 38 18 38 34 31L34 40L-30 40Z', '#e8dcb0');
    part(c, `M30 13C36 10 40 4 ${38 + w * .5}-4C${34 + w * .3} 0 31 3 28 5Z`, '#3f9a8a', { lw: 1.8 });
    for (let k = 0; k < 5; k++) { const a = v.t * .03 + k * 1.2566, x = Math.cos(a) * 42, y = -6 + Math.sin(a) * 22, behind = Math.sin(a) < 0; if (!behind) continue; halo(c, x, y, 10, '255,255,255', .35); part(c, `M${x} ${y - 6}L${x + 5} ${y - 2}L${x + 4} ${y + 4}L${x - 2} ${y + 6}L${x - 6} ${y + 1}L${x - 4} ${y - 4}Z`, cols[k], { lw: 1.5, hi: `M${x - 3} ${y - 3}L${x} ${y - 5}L${x + 1} ${y - 2}L${x - 3} ${y}Z` }); }
    c.translate(0, bob);
    part(c, 'M-14 0C-18 8-17 16-11 22L11 22C17 16 18 8 14 0Z', '#e88a5a', { lw: 2, shade: 'M2-2L19-2L19 24L8 24Z', shadeColor: '#c0603a' }); line(c, 'M-8 0L3 12L3 22M8 0L-1 9', INK, 1.4); line(c, 'M-15 12C-5 15 5 15 15 12', '#e8c05a', 2.6); for (const x of [-9, -3, 3, 9]) dot(c, x, 13.6 - Math.abs(x) * .1, 1.3, cols[(x + 9) / 6 | 0], .7);
    for (const s of [-1, 1]) { part(c, `M${s * 13} 2C${s * 21} 2 ${s * 26} 8 ${s * 25} 16C${s * 22} 19 ${s * 17} 17 ${s * 15} 13Z`, '#e88a5a', { lw: 1.8 }); dot(c, s * 24, 17, 4.6, '#f6e2c8', 1.7); }
    part(c, 'M-15-10C-18 0-19 10-17 20C-13 14-12 6-11-4L11-4C12 6 13 14 17 20C19 10 18 0 15-10Z', '#16130f', { lw: 1.8 });
    part(c, HEAD, '#f6e2c8', { lw: 2, shade: HEAD_SH, hi: HEAD_HI });
    part(c, 'M-14.4-11C-15-22-8.6-25.6 0-25.6C8.6-25.6 15-22 14.4-11C11-16 6-17 3-16C2-14-2-14-3-16C-6-17-11-16-14.4-11Z', '#16130f', { lw: 1.7 });
    for (const s of [-1, 1]) { c.strokeStyle = INK; c.lineWidth = 6; c.beginPath(); c.arc(s * 7, -27, 5, 0, 6.3); c.stroke(); c.strokeStyle = '#16130f'; c.lineWidth = 3.4; c.stroke(); } line(c, 'M-12-24L12-24', INK, 3.4); line(c, 'M-12-24L12-24', '#e8c05a', 1.6); dot(c, 0, -24, 2.2, cols[2], 1);
    eyes(c, 0, -10, 5.6, [v.lx * 1.3, v.ly * 1.2], { white: true, rx: 1.7, ry: 2.4, color: '#1f6a5a' }); line(c, 'M-9.4-14.6C-7.4-16-4.6-16-3-15.2M9.4-14.6C7.4-16 4.6-16 3-15.2', INK, 1.4); line(c, 'M-8-10L-11-11M8-10L11-11', INK, 1.2);
    oval(c, -8, -5.6, 2.2, 1.3, 'rgba(232,120,130,.45)'); oval(c, 8, -5.6, 2.2, 1.3, 'rgba(232,120,130,.45)'); line(c, 'M-2.6-3.2C-1-2 1-2 2.6-3.2', '#c23a2b', 1.6);
    c.translate(0, -bob);
    for (let k = 0; k < 5; k++) { const a = v.t * .03 + k * 1.2566, x = Math.cos(a) * 42, y = -6 + Math.sin(a) * 22; if (Math.sin(a) < 0) continue; halo(c, x, y, 11, '255,255,255', .4); part(c, `M${x} ${y - 7}L${x + 6} ${y - 2}L${x + 5} ${y + 5}L${x - 2} ${y + 7}L${x - 7} ${y + 1}L${x - 5} ${y - 5}Z`, cols[k], { lw: 1.6, hi: `M${x - 3.6} ${y - 3.6}L${x} ${y - 6}L${x + 1} ${y - 2.4}L${x - 3.6} ${y}Z` }); }
  },
};
