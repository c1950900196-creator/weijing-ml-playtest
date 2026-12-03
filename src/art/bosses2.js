// Boss（中）：尼福尔海姆、那落迦、不周山、米克特兰。画法约定见 bosses.js。
import { K, INK, part, flat, inside, strokeIn, line, dot, oval, ground, halo, eyes, dark, lite } from './kit.js';
import { sub, flame, stars, alert } from './bosses.js';

const HEAD = 'M-14-10C-14-20-8-24.6 0-24.6C8-24.6 14-20 14-10C14-2 8.6 4 0 4C-8.6 4-14-2-14-10Z';
const HEAD_SH = 'M-15-6C-7 3 7 3 15-9L15 5L-15 5Z', HEAD_HI = 'M-9.6-16C-8-20.4-4-22.8 0-23C-4.6-21.4-7.6-18.6-8.8-14Z';
const ROBE = 'M-17 0C-22 12-22 24-18 33L18 33C22 24 22 12 17 0Z';
// 火焰背光：一圈往上窜的火舌
const aureole = (c, t, rx, ry, cy, n = 11) => { for (let k = 0; k < n; k++) { const a = Math.PI * (1 + (k + .5) / n), x = Math.cos(a) * rx, y = cy + Math.sin(a) * ry, f = Math.sin(t * .2 + k * 1.3) * 3; sub(c, x, y, 1, () => { part(c, `M-6 6C-9-2-4-8-1 ${-18 - f}C0-10 5-8 7-2C8 2 7 5 6 6Z`, k % 2 ? '#f08a2a' : '#d8452f', { lw: 1.6, hi: `M-1 3C-3-2-1-6 0 ${-11 - f * .6}C1-6 3-3 2 3Z`, hiColor: '#ffd65a' }); }, a + Math.PI / 2); } };

export const BOSS_B = {
  // ===== 耶梦加得：环绕世界的巨蟒。身子盘成几圈，头总是朝着它要去的方向 =====
  duyu(c, e, v) {
    const a = e.state === 1 ? Math.atan2(e.ty - e.y, e.tx - e.x) : Math.atan2(v.fy, v.fx), w = Math.sin(v.t * .08);
    for (let k = 0; k < 3; k++) { const rx = 38 - k * 9, ry = 20 - k * 4.6, y = 14 - k * 9; c.beginPath(); c.ellipse(w * (k + 1), y, rx, ry, 0, 0, 6.3); c.strokeStyle = INK; c.lineWidth = 16 - k * 2; c.stroke(); c.strokeStyle = k % 2 ? '#3f8a7a' : '#2f6a6a'; c.lineWidth = 12 - k * 2; c.stroke(); c.setLineDash([2, 9]); c.strokeStyle = '#bfe0c8'; c.lineWidth = 3; c.beginPath(); c.ellipse(w * (k + 1), y + 3, rx, ry, 0, .2, 2.9); c.stroke(); c.setLineDash([]); c.strokeStyle = '#1f4a4a'; c.lineWidth = 1.2; for (let q = 0; q < 12; q++) { const b = q * .524 + k; c.beginPath(); c.arc(w * (k + 1) + Math.cos(b) * rx, y + Math.sin(b) * ry - 2, 2.6, 0, Math.PI); c.stroke(); } }
    c.save(); c.translate(0, -18); c.rotate(a);
    line(c, 'M-26 0C-16-3-8-2 0 0', INK, 21); line(c, 'M-26 0C-16-3-8-2 0 0', '#2f6a6a', 17);
    for (const s of [-1, 1]) part(c, `M-6 ${s * 9}C-12 ${s * 16}-20 ${s * 19}-27 ${s * 16}C-22 ${s * 13}-19 ${s * 10}-18 ${s * 6}Z`, '#bfe0c8', { lw: 1.6, shade: `M-8 ${s * 9}C-14 ${s * 12}-20 ${s * 13}-27 ${s * 16}L-18 ${s * 5}Z`, shadeColor: '#7fb09a' });
    part(c, 'M-8-13C2-16 14-13 22-6C25-3 25 3 22 6C14 13 2 16-8 13C-13 8-13-8-8-13Z', '#3f8a7a', { lw: 2, shade: 'M-10 2C4 6 16 6 24 1L24 16L-10 16Z', hi: 'M-4-10C2-12.6 10-11 15-7C8-9 1-9-3-7Z' });
    part(c, 'M10-4L24-8L24 8L10 4Z', '#3a0f0c', { lw: 1.4 }); flat(c, 'M14-4.8L16 0L18-6ZM14 4.8L16 0L18 6ZM20-6.6L21.4-2L22.6-7.2ZM20 6.6L21.4 2L22.6 7.2Z', '#fbf7ec'); line(c, 'M16 0L30 0M30 0L33-2.4M30 0L33 2.4', '#c23a2b', 1.6);
    for (const s of [-1, 1]) { part(c, `M-2 ${s * 7}L4 ${s * 12}L6 ${s * 6}Z`, '#bfe0c8', { lw: 1.2 }); halo(c, 6, s * 7, 6, '255,220,90', .6); oval(c, 6, s * 7, 3, 2.6, '#ffd65a', 1.2); oval(c, 6.6, s * 7, 1, 2.2, INK); }
    c.restore();
  },
  // ===== 芬里尔：挣断了锁链的巨狼。绕圈 → 伏低身子（头顶冒叹号）→ 猛扑 =====
  fenrir(c, e, v) {
    const crouch = e.state === 1, leap = e.state === 2, j = crouch ? Math.sin(v.t * 2.4) * 1.2 : 0, col = '#5a6068';
    c.translate(j, crouch ? 4 : leap ? -5 : 0); if (leap) { c.rotate(Math.atan2(e.vy, e.vx) * .12); }
    const tw = Math.sin(v.t * .16) * 4; part(c, `M22 12C34 12 42 ${4 + tw} 44 ${-8 + tw}C40 ${-4 + tw} 36 ${-2 + tw} 33 ${-3 + tw}C34 2 28 6 22 6Z`, col, { lw: 1.9, shade: `M24 12C34 12 42 4 44-8L46 14L24 14Z` });
    for (const s of [-1, 1]) { part(c, `M${s * 11} 22C${s * 10} 28 ${s * 20} 30 ${s * 22} 34C${s * 23} 37 ${s * 8} 37 ${s * 7} 34Z`, col, { lw: 1.8 }); line(c, `M${s * 12} 34.6L${s * 12} 36.6M${s * 16} 34.8L${s * 16} 36.8`, INK, 1.2); c.strokeStyle = INK; c.lineWidth = 4.6; c.beginPath(); c.arc(s * 14, 26, 6.4, 3.6, 5.8); c.stroke(); c.strokeStyle = '#9aa6b0'; c.lineWidth = 2.6; c.stroke();
      for (let k = 0; k < 3; k++) { c.beginPath(); c.ellipse(s * (21 + k * 3), 28 + k * 2.6 + Math.sin(v.t * .2 + k) * 1.2, 2.2, 1.6, .6 * s, 0, 6.3); c.strokeStyle = INK; c.lineWidth = 2.6; c.stroke(); c.strokeStyle = '#c9d2dc'; c.lineWidth = 1.2; c.stroke(); } }
    part(c, 'M-28 8C-31-8-18-20 0-20C18-20 31-8 28 8C29 24 16 34 0 34C-16 34-29 24-28 8Z', col, { lw: 2.1, shade: 'M-30 12C-14 28 16 28 30 4L30 36L-30 36Z', hi: 'M-20-6C-16-13-8-17.6 0-18C-9-15.6-15-10.6-17-3Z' });
    for (const [x, y] of [[-24, 6], [-27, 14], [-22, 22], [24, 6], [27, 14], [22, 22], [-8, 30], [8, 30]]) { const s = Math.sign(x); part(c, `M${x} ${y - 3}L${x + s * 7} ${y + 1}L${x} ${y + 4}Z`, col, { lw: 1.5 }); }
    inside(c, 'M-28 8C-31-8-18-20 0-20C18-20 31-8 28 8C29 24 16 34 0 34C-16 34-29 24-28 8Z', 'M-13 12C-13 6 13 6 13 12C13 26 8 36 0 36C-8 36-13 26-13 12Z', '#c9d2dc');
    sub(c, 0, -10, 1, () => {
      for (const s of [-1, 1]) { part(c, `M${s * 9}-12C${s * 12}-22 ${s * 17}-28 ${s * 20}-32C${s * 21}-24 ${s * 20}-16 ${s * 16}-9Z`, col, { lw: 1.9, shade: `M${s * 15}-12C${s * 18}-20 ${s * 20}-26 ${s * 21}-32L${s * 22}-8Z` }); flat(c, `M${s * 12}-13C${s * 14}-19 ${s * 16.6}-23 ${s * 18.4}-26C${s * 18.6}-21 ${s * 18}-16 ${s * 15.4}-11.6Z`, '#8a4a4a'); }
      part(c, 'M-17-2C-17-13-10-18 0-18C10-18 17-13 17-2C17 3 14 7 10 9.6C8 15 4.6 18 0 18C-4.6 18-8 15-10 9.6C-14 7-17 3-17-2Z', col, { lw: 2, shade: 'M-18 2C-9 11 9 11 18-2L18 20L-18 20Z', hi: 'M-11-9C-9-13.6-4.6-16 0-16.4C-5-14.6-8.6-11.6-9.8-7Z' });
      part(c, 'M-8 2C-8-3-4.6-5 0-5C4.6-5 8-3 8 2C8 9 4.6 12 0 12C-4.6 12-8 9-8 2Z', '#c9d2dc', { lw: 1.5 }); part(c, 'M-3-3.6C-3-5.4 3-5.4 3-3.6C3-1.6 1.4-.6 0-.6C-1.4-.6-3-1.6-3-3.6Z', '#16130f', { lw: 1.1 });
      part(c, crouch || leap ? 'M-7.4 4C-3.6 6 3.6 6 7.4 4C7.4 11.6 4.4 15.6 0 15.6C-4.4 15.6-7.4 11.6-7.4 4Z' : 'M-7.4 5.4C-3.6 7.4 3.6 7.4 7.4 5.4C6.6 9.6 3.6 11.6 0 11.6C-3.6 11.6-6.6 9.6-7.4 5.4Z', '#3a0f0c', { lw: 1.5 });
      flat(c, 'M-6.4 5L-5.2 9.4L-3.6 5.8ZM6.4 5L5.2 9.4L3.6 5.8ZM-2.2 6L-1.2 8.6L0 6.2ZM2.2 6L1.2 8.6L0 6.2Z', '#fbf7ec');
      for (const s of [-1, 1]) { halo(c, s * 7 + v.lx, -7 + v.ly, 6, '120,220,255', .6); oval(c, s * 7 + v.lx, -7 + v.ly, 2.6, 2.9, crouch ? '#ff5a3a' : '#9fe0ff', 1.2); oval(c, s * 7 + v.lx * 1.4, -7 + v.ly * 1.3, 1, 2.1, INK); } line(c, 'M-12-12L-4-8.6M12-12L4-8.6', INK, 2.2);
      line(c, 'M-15 0L-9-1M-15 3.6L-9 2M15 0L9-1M15 3.6L9 2', '#3a4048', 1.1);
    });
    if (crouch) alert(c, -52);
  },
  // ===== 尤弥尔：霜巨人的始祖。走得很慢，一跺脚地上就炸出一圈冰柱 =====
  ymir(c, e, v) {
    const stomp = e.st % 150 > 118, lift = stomp ? -6 * Math.sin(((e.st % 150) - 118) / 32 * Math.PI) : 0, bob = Math.sin(v.t * .05) * 1.2;
    for (const s of [-1, 1]) { part(c, `M${s * 5} 24C${s * 4} ${32 + (s > 0 ? lift : 0)} ${s * 20} ${32 + (s > 0 ? lift : 0)} ${s * 21} ${36 + (s > 0 ? lift : 0)}C${s * 21} ${39 + (s > 0 ? lift : 0)} ${s * 3} ${39 + (s > 0 ? lift : 0)} ${s * 3} ${36 + (s > 0 ? lift : 0)}Z`, '#8fb8cc', { lw: 1.9 }); }
    c.translate(0, bob);
    part(c, 'M-24 0C-30 10-29 26-20 34L20 34C29 26 30 10 24 0Z', '#a8cfe0', { lw: 2.1, shade: 'M3-2L32-2L32 36L11 36Z', shadeColor: '#6f9cb4', hi: 'M-19 5C-16 1-10-1-5-1C-11 1-15 6-16 12Z' });
    inside(c, 'M-24 0C-30 10-29 26-20 34L20 34C29 26 30 10 24 0Z', 'M-32 22L32 22L32 36L-32 36Z', '#5a4433'); strokeIn(c, 'M-24 0C-30 10-29 26-20 34L20 34C29 26 30 10 24 0Z', 'M-18 23L-20 34M-9 24L-10 34M0 24L0 34M9 24L10 34M18 23L20 34', '#2e2218', 1.6); line(c, 'M-26.6 22C-9 25.6 9 25.6 26.6 22', INK, 1.6);
    strokeIn(c, 'M-24 0C-30 10-29 26-20 34L20 34C29 26 30 10 24 0Z', 'M-10 4L-6 10L-12 15M12 6L8 12L13 17M-2 8L2 14', '#eaf7fd', 1.5);
    for (const s of [-1, 1]) { part(c, `M${s * 22} 2C${s * 32} 4 ${s * 36} 14 ${s * 33} 24C${s * 29} 27 ${s * 24} 25 ${s * 22} 20Z`, '#a8cfe0', { lw: 1.9, shade: `M${s * 26} 2L${s * 37} 2L${s * 37} 28L${s * 28} 28Z`, shadeColor: '#6f9cb4' }); dot(c, s * 29, 26, 6.4, '#bfdfee', 1.8); line(c, `M${s * 26} 25L${s * 26} 29M${s * 29} 26L${s * 29} 30.4M${s * 32} 25L${s * 32} 29`, INK, 1.1); }
    for (const [x, y, s2] of [[-22, 0, 1.1], [22, 0, 1.1], [-27, 8, .8], [27, 8, .8]]) part(c, `M${x - 5 * s2} ${y}L${x} ${y - 13 * s2}L${x + 5 * s2} ${y}Z`, '#eaf7fd', { lw: 1.5, shade: `M${x} ${y - 13 * s2}L${x + 5 * s2} ${y}L${x} ${y}Z`, shadeColor: '#9fd0e6' });
    part(c, 'M-16-12C-16-23-9-28 0-28C9-28 16-23 16-12C16-3 10 4 0 4C-10 4-16-3-16-12Z', '#a8cfe0', { lw: 2, shade: 'M-17-7C-8 3 8 3 17-10L17 5L-17 5Z', shadeColor: '#6f9cb4', hi: 'M-11-18C-9-23-4.6-25.8 0-26C-5-24.4-8.6-21.2-9.8-16Z' });
    for (let k = -3; k <= 3; k++) part(c, `M${k * 4.8 - 3}-25L${k * 5.4} ${-36 - (3 - Math.abs(k)) * 2.4}L${k * 4.8 + 3}-25Z`, '#eaf7fd', { lw: 1.5, shade: `M${k * 5.4} ${-36 - (3 - Math.abs(k)) * 2.4}L${k * 4.8 + 3}-25L${k * 4.8}-25Z`, shadeColor: '#9fd0e6' });
    eyes(c, 0, -13, 6.4, [v.lx * 1.3, v.ly * 1.2], { angry: true, rx: 2, ry: 2.4, color: '#12304a' }); for (const s of [-1, 1]) halo(c, s * 6.4, -13, 6, '160,230,255', .45);
    part(c, 'M-12-5C-8-3-4-4.6 0-4.6C4-4.6 8-3 12-5C13 6 8 14 5 20C4 16 2 14 0 14C-2 14-4 16-5 20C-8 14-13 6-12-5Z', '#eaf7fd', { lw: 1.8, shade: 'M1-5C6 2 6 12 4 20L14 8L14-5Z', shadeColor: '#9fd0e6' }); line(c, 'M-6 0C-5 5-4 9-3 13M6 0C5 5 4 9 3 13M0-2L0 10', '#7fb0c8', 1.1); line(c, 'M-4-4C-2-2 2-2 4-4', INK, 1.5);
    if (stomp) alert(c, -52);
  },
  // ===== 魔罗：欲界的魔王。戴冠、紫袍、手持花弓；幻化出的分身和他一模一样，只是淡一些 =====
  moluo(c, e, v) {
    const bob = Math.sin(v.t * .07) * 2; halo(c, 0, -4, 60, '200,90,220', .3); c.translate(0, bob);
    const w = Math.sin(v.t * .09) * 2; part(c, `M-20-2C-28 12-28 24 ${-32 + w} 34L-12 30L-4 35L4 35L12 30L${32 - w} 34C28 24 28 12 20-2Z`, '#4a1f5e', { lw: 2.1, shade: 'M2-4C10 12 10 26 6 36L34 36L24-4Z', shadeColor: '#2a1038' }); strokeIn(c, `M-20-2C-28 12-28 24-32 34L-12 30L-4 35L4 35L12 30L32 34C28 24 28 12 20-2Z`, 'M-22 8C-24 18-25 26-27 33M22 8C24 18 25 26 27 33', '#7a3a9a', 1.2);
    part(c, 'M-13 0C-16 10-15 22-11 30L11 30C15 22 16 10 13 0Z', '#7a3a9a', { lw: 1.9, shade: 'M2-2L17-2L17 32L7 32Z' }); line(c, 'M-13.6 14C-4 17 4 17 13.6 14', '#e8c05a', 2.6); dot(c, 0, 15.6, 2.4, '#d8452f', 1.1); line(c, 'M-7 2C-3 6 3 6 7 2', '#e8c05a', 2); for (const x of [-5, 0, 5]) dot(c, x, 5 - Math.abs(x) * .3, 1.2, '#e8c05a', .7);
    sub(c, -24, 8, 1, () => { c.strokeStyle = INK; c.lineWidth = 5; c.beginPath(); c.arc(8, 0, 22, 2.2, 4.08); c.stroke(); c.strokeStyle = '#3f8a4a'; c.lineWidth = 2.8; c.stroke(); line(c, 'M-5-17.8L-5 17.8', '#f3ecd8', 1); for (const y of [-14, -5, 5, 14]) { for (let k = 0; k < 5; k++) { const a = k * 1.257 + v.t * .02; oval(c, -13 + Math.cos(a) * 2.4, y + Math.sin(a) * 2.4, 1.9, 1.2, '#e86a9a', .8, a); } dot(c, -13, y, 1.1, '#ffd65a'); } });
    dot(c, -17, 10, 4.4, '#d9b8e6', 1.6); dot(c, 17, 12, 4.4, '#d9b8e6', 1.6);
    part(c, HEAD, '#d9b8e6', { lw: 2, shade: HEAD_SH, hi: HEAD_HI });
    part(c, 'M-14.4-12C-15-22-8.6-25.4 0-25.4C8.6-25.4 15-22 14.4-12C12-17 8-19 4-18C2-15-2-15-4-18C-8-19-12-17-14.4-12Z', '#2a1038', { lw: 1.7 });
    part(c, 'M-12-22L-13-33L-7-27L-4-36L0-28L4-36L7-27L13-33L12-22C6-25-6-25-12-22Z', '#e8c05a', { lw: 1.7, shade: 'M1-36L13-33L12-22C8-24 4-24.6 1-24.6Z' }); dot(c, 0, -26, 2, '#d8452f', 1); dot(c, -7.6, -25, 1.3, '#3fb89a', .8); dot(c, 7.6, -25, 1.3, '#3fb89a', .8);
    eyes(c, 0, -10, 5.6, [v.lx * 1.3, v.ly * 1.2], { white: true, rx: 1.7, ry: 2.3, color: '#7a1c8a' }); line(c, 'M-9-14.6C-7-16.4-4-16.4-2.4-15M9-14.6C7-16.4 4-16.4 2.4-15', INK, 1.5); line(c, 'M-8-10L-11-11.6M8-10L11-11.6', INK, 1.2);
    part(c, 'M0-19.6C1.6-18 1.6-15.6 0-14C-1.6-15.6-1.6-18 0-19.6Z', '#d8452f', { lw: 1 }); line(c, 'M-4.6-2.6C-2-.6 2-.6 4.6-2.6', INK, 1.5); line(c, 'M-4.6-2.6L-5.6-3.6M4.6-2.6L5.6-3.6', INK, 1.2);
  },
  // ===== 不动明王：青黑的身子，背后一轮火焰，右手利剑、左手羂索。他不动——羂索甩出去会把你往他脚下拽 =====
  budong(c, e, v) {
    aureole(c, v.t, 34, 40, 8);
    part(c, 'M-26 30C-20 24 20 24 26 30C24 37-24 37-26 30Z', '#6b7078', { lw: 1.9, shade: 'M-27 31C-12 36 12 36 27 30L27 38L-27 38Z' });
    if (e.pull) { const px = v.p.x, py = v.p.y; c.strokeStyle = INK; c.lineWidth = 5.4; c.beginPath(); c.moveTo(-24, 6); c.quadraticCurveTo((px - 24) / 2, (py + 6) / 2 + 28, px, py); c.stroke(); c.strokeStyle = '#e8c05a'; c.lineWidth = 2.8; c.stroke(); c.setLineDash([3, 5]); c.strokeStyle = '#8a6420'; c.lineWidth = 2.8; c.stroke(); c.setLineDash([]); }
    part(c, ROBE, '#2f4a6a', { lw: 2.1, shade: 'M3-2L24-2L24 35L10 35Z', shadeColor: '#1c3048' }); inside(c, ROBE, 'M-24 18L24 18L24 35L-24 35Z', '#c9742a'); strokeIn(c, ROBE, 'M-12 20C-11 26-12 31-14 34M0 20L0 34M12 20C11 26 12 31 14 34', '#8a4a14', 1.3); line(c, 'M-21 18C-7 21.6 7 21.6 21 18', '#e8c05a', 2.6);
    inside(c, ROBE, 'M-8-2L10-2L20 18L16 18Z', '#c9742a'); line(c, 'M-8-1L16 18M10-1L20 17', INK, 1.3); line(c, 'M-5 5C-2 8 2 8 5 5', '#e8c05a', 2); dot(c, 0, 7.6, 1.8, '#d8452f', .9);
    sub(c, 24, 8, 1, () => { line(c, 'M0 8L0-40', INK, 6.4); line(c, 'M0 4L0-40', '#dfe6ea', 3.8); line(c, 'M-.8 2L-.8-37', '#ffffff', 1); part(c, 'M-2-40L0-46L2-40Z', '#dfe6ea', { lw: 1.4 }); part(c, 'M-6 3L6 3L5 7L-5 7Z', '#e8c05a', { lw: 1.5 }); line(c, 'M0 7L0 15', INK, 5); line(c, 'M0 7L0 15', '#8a2a18', 2.6); dot(c, 0, 16, 2.4, '#e8c05a', 1.1); flame(c, 0, -30, .6, v.t, '#f08a2a'); }, Math.sin(v.t * .05) * .06);
    dot(c, 23, 9, 5.4, '#3f5a7a', 1.8); dot(c, -23, 7, 5.4, '#3f5a7a', 1.8); if (!e.pull) { c.strokeStyle = INK; c.lineWidth = 4.6; c.beginPath(); c.arc(-27, 15, 7, 0, 6.3); c.stroke(); c.strokeStyle = '#e8c05a'; c.lineWidth = 2.4; c.stroke(); }
    part(c, HEAD, '#3f5a7a', { lw: 2, shade: HEAD_SH, shadeColor: '#2a4058', hi: HEAD_HI });
    part(c, 'M-14.4-13C-15-22-8.6-25.6 0-25.6C8.6-25.6 15-22 14.4-13C10-17 4-18 0-18C-4-18-10-17-14.4-13Z', '#16130f', { lw: 1.7 }); for (let k = -3; k <= 3; k++) dot(c, k * 4, -21.6 + k * k * .34, 2.2, '#16130f', 1.1); part(c, 'M-12-14C-15-8-16 0-14 8C-12 4-11-2-11-8Z', '#16130f', { lw: 1.5 }); part(c, 'M-3-25.6C-3.6-30 3.6-30 3-25.6Z', '#e8c05a', { lw: 1.2 });
    oval(c, -5.6 + v.lx, -10 + v.ly, 3.4, 3.6, '#fbf7ec', 1.2); oval(c, -5.6 + v.lx * 1.6, -10 + v.ly * 1.5, 1.7, 2.1, INK); line(c, 'M3-10C5-11.6 8-11.6 10-10', INK, 2.2); line(c, 'M-10-15.6L-2-13M10-14.6L3-13', INK, 2.4);
    part(c, 'M-6-3C-2-1.4 2-1.4 6-3C5 1 2.6 2.6 0 2.6C-2.6 2.6-5 1-6-3Z', '#3a0f0a', { lw: 1.4 }); part(c, 'M-5-2.6L-4.2-7.6L-2.6-2Z', '#fbf7ec', { lw: 1 }); part(c, 'M5-2.4L4.2 3.2L2.6-1.8Z', '#fbf7ec', { lw: 1 });
  },
  // ===== 地藏：僧形，头后圆光，一手锡杖、一手宝珠。锡杖一顿，脚下荡开一圈带缺口的波纹 =====
  dizang(c, e, v) {
    const bob = Math.sin(v.t * .05) * 1.2, tap = e.st % 120 > 100;
    c.strokeStyle = INK; c.lineWidth = 5; c.beginPath(); c.arc(0, -10 + bob, 25, 0, 6.3); c.stroke(); c.strokeStyle = '#e8c05a'; c.lineWidth = 2.6; c.stroke(); halo(c, 0, -10 + bob, 30, '255,230,150', .3); c.strokeStyle = 'rgba(232,192,90,.5)'; c.lineWidth = 1.2; c.beginPath(); c.arc(0, -10 + bob, 20, 0, 6.3); c.stroke();
    for (let k = -3; k <= 3; k++) part(c, `M${k * 9 - 6} 32C${k * 9 - 6} 26 ${k * 9 + 6} 26 ${k * 9 + 6} 32C${k * 9 + 4} 36 ${k * 9 - 4} 36 ${k * 9 - 6} 32Z`, k % 2 ? '#f0a0b8' : '#f8c8d6', { lw: 1.6 });
    sub(c, 25, tap ? 3 : 0, 1, () => { line(c, 'M0 32L0-36', INK, 4.8); line(c, 'M0 32L0-36', '#8a6a3a', 2.6); c.strokeStyle = INK; c.lineWidth = 4.4; c.beginPath(); c.arc(0, -40, 7, 0, 6.3); c.stroke(); c.strokeStyle = '#e8c05a'; c.lineWidth = 2.4; c.stroke(); for (const [x, y] of [[-7, -36], [7, -36], [-9, -42], [9, -42]]) { const sw = Math.sin(v.t * (tap ? .9 : .12) + x) * 1.6; c.strokeStyle = INK; c.lineWidth = 2.8; c.beginPath(); c.arc(x + sw, y + 4, 2.8, 0, 6.3); c.stroke(); c.strokeStyle = '#e8c05a'; c.lineWidth = 1.3; c.stroke(); } part(c, 'M-2-46L0-52L2-46Z', '#e8c05a', { lw: 1.3 }); });
    c.translate(0, bob);
    part(c, ROBE, '#c9742a', { lw: 2.1, shade: 'M3-2L24-2L24 35L10 35Z', shadeColor: '#9a5418' }); inside(c, ROBE, 'M-24-2L-4-2C-12 6-17 16-20 28Z', '#6a4424'); line(c, 'M-4-1C-12 7-17 17-20 28', INK, 1.5); strokeIn(c, ROBE, 'M4 2C-2 12-6 24-7 34M12 2C8 12 6 24 6 34', '#9a5418', 1.2); strokeIn(c, ROBE, 'M-20 10L20 10M-22 22L22 22', 'rgba(255,220,150,.35)', 1);
    dot(c, 22, 10, 5, '#ecc79c', 1.8); dot(c, -14, 16, 5, '#ecc79c', 1.8); halo(c, -14, 9, 12, '160,230,255', .6); dot(c, -14, 9, 5.6, '#bfeaff', 1.7); dot(c, -15.6, 7.4, 1.9, '#ffffff'); part(c, 'M-15.6 3.6L-14-1L-12.4 3.6Z', '#bfeaff', { lw: 1.2 });
    for (const s of [-1, 1]) part(c, `M${s * 13}-13C${s * 16.6}-14 ${s * 17.6}-8 ${s * 16.4}-2C${s * 15.6} .6 ${s * 13.6} .4 ${s * 13}-2Z`, '#ecc79c', { lw: 1.6 });
    part(c, HEAD, '#ecc79c', { lw: 2, shade: HEAD_SH, hi: HEAD_HI }); inside(c, HEAD, 'M-15-25L15-25L15-15C6-18-6-18-15-15Z', 'rgba(60,70,90,.16)');
    c.strokeStyle = INK; c.lineWidth = 1.7; c.lineCap = 'round'; for (const s of [-1, 1]) { c.beginPath(); c.moveTo(s * 5.6 - 2.6, -10); c.quadraticCurveTo(s * 5.6, -12.4, s * 5.6 + 2.6, -10); c.stroke(); } dot(c, 0, -15, 1.3, '#d8452f', .7); line(c, 'M-3-3C-1-1.6 1-1.6 3-3', INK, 1.5); line(c, 'M-9-14.6C-7-15.8-4.6-15.8-3-15M9-14.6C7-15.8 4.6-15.8 3-15', '#8a6038', 1.2);
    if (tap) alert(c, -62);
  },
  // ===== 共工：人面蛇身，一头赤发。先推水墙，再蓄力（通体发红、头顶叹号），一头撞向不周山 =====
  gonggong(c, e, v) {
    const wind = e.state === 1, j = wind ? Math.sin(v.t * 2.4) * 1.4 : 0, w = Math.sin(v.t * .1) * 3, col = wind ? '#b8503c' : '#2f6a8a';
    c.translate(j, 0);
    part(c, `M-10 10C-26 12-36 20-34 28C-32 36 30 38 34 28C36 20 28 14 16 16C${24 + w} 18 26 26 20 28C10 30-16 30-20 26C-22 22-16 20-8 20Z`, col, { lw: 2.1, shade: 'M-36 28C-10 36 16 36 36 24L36 40L-36 40Z' }); strokeIn(c, `M-10 10C-26 12-36 20-34 28C-32 36 30 38 34 28C36 20 28 14 16 16C24 18 26 26 20 28C10 30-16 30-20 26C-22 22-16 20-8 20Z`, 'M-28 20C-25 23-25 28-28 31M-18 28C-15 30-15 33-18 35M-4 30C-1 32-1 35-4 37M12 30C15 32 15 35 12 37M26 22C29 24 29 28 26 31', '#16405a', 1.3);
    part(c, 'M32 26C38 24 43 19 42 12C39 16 36 17 33 18Z', col, { lw: 1.7 });
    part(c, 'M-15 0C-19 8-18 16-12 22L12 22C18 16 19 8 15 0Z', col, { lw: 2, shade: 'M2-2L20-2L20 24L8 24Z' }); inside(c, 'M-15 0C-19 8-18 16-12 22L12 22C18 16 19 8 15 0Z', 'M-9 4C-9 0 9 0 9 4C9 16 6 24 0 24C-6 24-9 16-9 4Z', '#d8e6c8'); strokeIn(c, 'M-15 0C-19 8-18 16-12 22L12 22C18 16 19 8 15 0Z', 'M-9 8C-3 10 3 10 9 8M-9 13C-3 15 3 15 9 13M-8 18C-3 20 3 20 8 18', '#9ab08a', 1.1);
    for (const s of [-1, 1]) { part(c, `M${s * 14} 2C${s * 22} 2 ${s * 27} 8 ${s * 26} 16C${s * 23} 19 ${s * 18} 17 ${s * 16} 13Z`, col, { lw: 1.8 }); dot(c, s * 25, 17, 4.8, '#e0c0a0', 1.7); }
    const f = Math.sin(v.t * .2) * 2; part(c, `M-16-10C-22-18-20-28-15 ${-34 + f}C-14-29-11-27-8-28C-10-34-6-40-1 ${-43 - f}C-1-37 2-34 5-34.6C6-39 10-42 14 ${-41 + f}C12-36 14-32 17-30C18-33 21-34 23 ${-33 - f}C20-28 22-18 16-10Z`, '#c23a2b', { lw: 1.9, shade: 'M-18-12C-8-22 8-22 18-12L18-8L-18-8Z', shadeColor: '#8a1c14', hi: 'M-1-30C0-34-.4-38-1-41C2-37 2-33 .6-29Z', hiColor: '#ff8a5a' });
    part(c, HEAD, '#e0c0a0', { lw: 2, shade: HEAD_SH, hi: HEAD_HI });
    eyes(c, 0, -11, 5.8, [v.lx * 1.3, v.ly * 1.2], { white: true, angry: true, rx: 1.8, ry: 2.2, color: wind ? '#c0392b' : '#16405a' });
    part(c, 'M-6-3C-2-1.4 2-1.4 6-3C5 1.6 2.6 3.2 0 3.2C-2.6 3.2-5 1.6-6-3Z', '#3a0f0a', { lw: 1.4 }); flat(c, 'M-4.6-2.6L-3.6.4L-2.4-2.2ZM4.6-2.6L3.6.4L2.4-2.2Z', '#fbf7ec'); line(c, 'M-12-4C-13 2-12 8-10 12M12-4C13 2 12 8 10 12', '#c23a2b', 2);
    line(c, 'M-10-20C-6-22 6-22 10-20', '#e8c05a', 2.2); dot(c, 0, -21.6, 2, '#3f86c9', 1);
    if (wind) { for (let k = 0; k < 3; k++) { c.strokeStyle = `rgba(120,200,255,${.5 - k * .14})`; c.lineWidth = 2.4; c.beginPath(); c.arc(0, 4, 40 + k * 7 + (v.t % 10), 3.5, 5.9); c.stroke(); } alert(c, -56); }
  },
  // ===== 刑天：被砍了头的巨人，以乳为目、以脐为口，一手持盾、一手持斧。举盾逼近时几乎打不动，抡斧的那一下才是破绽 =====
  xingtian(c, e, v) {
    const guard = !!e.guard, sw = guard ? -.5 : Math.sin(v.t * .5) * .9, bob = Math.sin(v.t * .06) * 1.2;
    for (const s of [-1, 1]) part(c, `M${s * 7} 28C${s * 6} 33 ${s * 19} 34 ${s * 20} 37C${s * 20} 39 ${s * 3} 39 ${s * 3} 37Z`, '#5a3a24', { lw: 1.8 });
    c.translate(0, bob);
    sub(c, 30, -2, 1, () => { line(c, 'M0 26L0-30', INK, 6); line(c, 'M0 26L0-30', '#7a5a34', 3.4); part(c, 'M1.6-30C12-34 20-28 21-18C22-8 15-2 1.6-6Z', '#c9d2dc', { lw: 1.9, shade: 'M2-16C10-13 17-13 22-16L22-2L2-2Z', hi: 'M5-27C10-29 15-27 17-22C12-24 8-24.6 5-24Z' }); part(c, 'M-1.6-28L-9-24L-1.6-12Z', '#9aa6b0', { lw: 1.5 }); line(c, 'M4-18L14-18', '#8a2a18', 2); dot(c, 0, 27, 2.6, '#e8c05a', 1.2); }, sw);
    part(c, 'M-24-12C-30 0-29 22-20 32L20 32C29 22 30 0 24-12C14-18-14-18-24-12Z', '#c98a5a', { lw: 2.1, shade: 'M3-18L32-18L32 34L11 34Z', hi: 'M-19-8C-15-13-8-15-2-15C-9-13-14-8-16-2Z' });
    inside(c, 'M-24-12C-30 0-29 22-20 32L20 32C29 22 30 0 24-12C14-18-14-18-24-12Z', 'M-32 20L32 20L32 34L-32 34Z', '#8a2a18'); strokeIn(c, 'M-24-12C-30 0-29 22-20 32L20 32C29 22 30 0 24-12C14-18-14-18-24-12Z', 'M-14 22L-16 33M-5 22L-6 33M5 22L6 33M14 22L16 33', '#4a120c', 1.4); line(c, 'M-26.6 20C-9 23.6 9 23.6 26.6 20', '#e8c05a', 2.6);
    part(c, 'M-8-17C-8-22 8-22 8-17C8-13-8-13-8-17Z', '#8a2a22', { lw: 1.7 }); flat(c, 'M-5-17.6C-5-20 5-20 5-17.6C5-15.6-5-15.6-5-17.6Z', '#c23a2b'); dot(c, -2, -18, 1.4, '#f3ecd8');
    for (const s of [-1, 1]) { oval(c, s * 10 + v.lx, -4 + v.ly, 6.4, 5.6, '#fbf7ec', 1.8); oval(c, s * 10 + v.lx * 2, -4 + v.ly * 1.8, 2.8, 3.4, guard ? INK : '#c0392b'); dot(c, s * 10 + v.lx * 2 - 1, -5.4 + v.ly * 1.8, 1, '#fff'); line(c, `M${s * 16}-11L${s * 4}-8.6`, INK, 2.6); }
    part(c, guard ? 'M-9 8C-4 10 4 10 9 8C8 12 4 14 0 14C-4 14-8 12-9 8Z' : 'M-9 7C-4 9 4 9 9 7C9 15 5 19 0 19C-5 19-9 15-9 7Z', '#3a0f0a', { lw: 1.7 }); flat(c, 'M-7.6 8L-6.4 12L-5 8.6ZM7.6 8L6.4 12L5 8.6ZM-2.6 9L-1.4 12L0 9.2ZM2.6 9L1.4 12L0 9.2Z', '#fbf7ec');
    dot(c, 28, 6, 6, '#c98a5a', 1.9);
    sub(c, guard ? -14 : -29, guard ? 4 : 6, guard ? 1.25 : 1, () => { part(c, 'M-13 0C-13-12-7-16 0-16C7-16 13-12 13 0C13 10 7 16 0 18C-7 16-13 10-13 0Z', '#8a5a2c', { lw: 2, shade: 'M1-17C9-14 13-6 12 4C10 12 5 16 1 18Z', shadeColor: '#5a3a1a' }); c.strokeStyle = '#e8c05a'; c.lineWidth = 2.2; c.beginPath(); c.ellipse(0, 0, 9, 11, 0, 0, 6.3); c.stroke(); dot(c, 0, 0, 3.6, '#e8c05a', 1.3); line(c, 'M-6-7L6 7M6-7L-6 7', '#5a3a1a', 1.4); if (guard) { c.strokeStyle = 'rgba(190,230,255,.7)'; c.lineWidth = 2.4; c.beginPath(); c.arc(0, 0, 21 + Math.sin(v.t * .3) * 1.5, 0, 6.3); c.stroke(); } });
    if (!guard && sw > .5) alert(c, -40);
  },
  // ===== 米克特兰特库特利：阿兹特克的死神。骷髅脸、一大圈羽冠、脖子上挂着一串眼珠；骨刺顺着你所在的横排竖列破土 =====
  mictlan(c, e, v) {
    const bob = Math.sin(v.t * .06) * 1.4;
    for (let k = 0; k < 11; k++) { const a = Math.PI * (1 + (k + .5) / 11), sw = Math.sin(v.t * .08 + k) * .04, cols = ['#2f9a8a', '#d8452f', '#e8c05a', '#3f86c9']; sub(c, Math.cos(a) * 14, -12 + bob + Math.sin(a) * 12, 1, () => { part(c, 'M-4 0C-6-12-4-24 0-32C4-24 6-12 4 0Z', cols[k % 4], { lw: 1.6, shade: 'M0-32C4-24 6-12 4 0L0 0Z' }); line(c, 'M0-2L0-28', 'rgba(20,16,12,.5)', 1); dot(c, 0, -22, 1.7, '#f3ecd8', .8); }, a + Math.PI / 2 + sw); }
    for (const s of [-1, 1]) part(c, `M${s * 6} 28C${s * 6} 32 ${s * 16} 33 ${s * 17} 36C${s * 17} 38 ${s * 3} 38 ${s * 3} 36Z`, '#e8e2d0', { lw: 1.7 });
    c.translate(0, bob);
    part(c, 'M-16 2C-20 12-19 24-13 31L13 31C19 24 20 12 16 2Z', '#2a2026', { lw: 2.1, shade: 'M2 0L21 0L21 33L8 33Z', shadeColor: '#16101a' });
    line(c, 'M0 4L0 20', '#e8e2d0', 3); for (const y of [7, 11, 15, 19]) { line(c, `M-9 ${y - 1}C-4 ${y + 2} 4 ${y + 2} 9 ${y - 1}`, INK, 3.4); line(c, `M-9 ${y - 1}C-4 ${y + 2} 4 ${y + 2} 9 ${y - 1}`, '#e8e2d0', 1.8); }
    inside(c, 'M-16 2C-20 12-19 24-13 31L13 31C19 24 20 12 16 2Z', 'M-20 22L20 22L20 33L-20 33Z', '#2f9a8a'); strokeIn(c, 'M-16 2C-20 12-19 24-13 31L13 31C19 24 20 12 16 2Z', 'M-14 23L-10 31L-6 23L-2 31L2 23L6 31L10 23L14 31', '#e8c05a', 1.5); line(c, 'M-17.6 22C-6 24.6 6 24.6 17.6 22', INK, 1.5);
    for (let k = -3; k <= 3; k++) { const x = k * 4.6, y = 3.4 - k * k * .3; dot(c, x, y, 2.4, '#fbf7ec', 1.1); dot(c, x + v.lx * .3, y + v.ly * .3, 1, k % 2 ? '#3f86c9' : '#8a5a2c'); }
    for (const s of [-1, 1]) { line(c, `M${s * 15} 5C${s * 21} 6 ${s * 24} 11 ${s * 23} 17`, INK, 5); line(c, `M${s * 15} 5C${s * 21} 6 ${s * 24} 11 ${s * 23} 17`, '#e8e2d0', 2.6); part(c, `M${s * 21} 16L${s * 26} 15L${s * 27} 20L${s * 25} 18.6L${s * 24.6} 22L${s * 22.6} 19L${s * 20.6} 21Z`, '#e8e2d0', { lw: 1.3 }); }
    part(c, 'M-14-9C-14-19-8-23.6 0-23.6C8-23.6 14-19 14-9C14-4 12-1 9 .6L9 5C9 7.6 7 9 4.6 9L-4.6 9C-7 9-9 7.6-9 5L-9 .6C-12-1-14-4-14-9Z', '#f1ecdc', { lw: 2, shade: 'M-15-4C-7 4 7 4 15-7L15 10L-15 10Z', shadeColor: '#cfc7ae', hi: 'M-9.6-15C-8-19.4-4-21.8 0-22C-4.6-20.4-7.6-17.6-8.8-13Z' });
    inside(c, 'M-14-9C-14-19-8-23.6 0-23.6C8-23.6 14-19 14-9C14-4 12-1 9 .6L9 5C9 7.6 7 9 4.6 9L-4.6 9C-7 9-9 7.6-9 5L-9 .6C-12-1-14-4-14-9Z', 'M-15-19L15-19L15-15.4L-15-15.4Z', '#2f9a8a'); line(c, 'M-12-19L12-19M-13.6-15.4L13.6-15.4', INK, 1.1); for (let k = -4; k <= 4; k++) flat(c, `M${k * 3 - 1}-18.2L${k * 3 + 1}-18.2L${k * 3 + 1}-16.2L${k * 3 - 1}-16.2Z`, k % 2 ? '#16130f' : '#7fe0c8');
    flat(c, 'M-10-8C-10-11.6-7.6-12.8-5.6-12.8C-3.6-12.8-2-11.6-2-8C-2-4.8-3.6-3.6-5.6-3.6C-7.6-3.6-10-4.8-10-8ZM2-8C2-11.6 3.6-12.8 5.6-12.8C7.6-12.8 10-11.6 10-8C10-4.8 7.6-3.6 5.6-3.6C3.6-3.6 2-4.8 2-8Z', INK);
    for (const s of [-1, 1]) { halo(c, s * 5.6 + v.lx, -8 + v.ly, 6, '255,200,80', .6); dot(c, s * 5.6 + v.lx, -8 + v.ly, 1.7, '#ffd65a'); }
    flat(c, 'M0-3L-1.8 .8L1.8 .8Z', INK); line(c, 'M-6.6 4.6L6.6 4.6M-4.6 2.6L-4.6 6.8M-1.6 2.6L-1.6 7.2M1.6 2.6L1.6 7.2M4.6 2.6L4.6 6.8', INK, 1.2);
    for (const s of [-1, 1]) { dot(c, s * 15.6, -6, 3.4, '#2f9a8a', 1.4); dot(c, s * 15.6, -6, 1.3, '#e8c05a'); }
  },
};
