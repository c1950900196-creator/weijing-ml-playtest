// 房间里的摆设：陶瓮、七种交互物、摆渡人。坐标系：原点 = 所在格子的中心（48×48），y 向下。
import { K, INK, part, flat, inside, strokeIn, line, dot, oval, ground, halo, eyes, dark, lite } from './kit.js';

const smoke = (c, x, y, t, rgb, n = 3, fast = 1) => { for (let k = 0; k < n; k++) { const q = ((t * fast + k * 27) % 80) / 80; c.globalAlpha *= (1 - q) * .6; oval(c, x + Math.sin(q * 6 + k) * 5, y - q * 24, 2.4 + q * 4.4, 2 + q * 3.6, `rgb(${rgb})`); c.globalAlpha /= (1 - q) * .6 || 1; } };
// 坐着的人：盘腿的袍子 + 头。返回头的中心 y
function sitter(c, robe, skin, bob) {
  part(c, 'M-17 19C-20 12-15 6-8 5L8 5C15 6 20 12 17 19C10 22-10 22-17 19Z', robe, { lw: 1.8, shade: 'M0 5L8 5C15 6 20 12 17 19C10 21 4 21 0 21Z' });
  part(c, `M-10 ${-4 + bob}C-13 2-13 9-10 14L10 14C13 9 13 2 10 ${-4 + bob}Z`, robe, { lw: 1.8, shade: `M2 ${-5 + bob}L14 ${-5 + bob}L14 15L5 15Z` });
  part(c, `M-8.6 ${-12 + bob}C-8.6-18.6-4.6-21.4 0-21.4C4.6-21.4 8.6-18.6 8.6 ${-12 + bob}C8.6 ${-7 + bob} 5 ${-4 + bob} 0 ${-4 + bob}C-5 ${-4 + bob}-8.6 ${-7 + bob}-8.6 ${-12 + bob}Z`, skin, { lw: 1.7, shade: `M-9 ${-9 + bob}C-4 ${-5 + bob} 5 ${-5 + bob} 9 ${-11 + bob}L9 ${-3 + bob}L-9 ${-3 + bob}Z` });
}

export const PROP_ART = {
  // ---- 陶瓮：双耳，瓮身一圈回纹。挨打会裂 ----
  pot(c, pr, t) {
    ground(c, 0, 19, 16, .3);
    for (const s of [-1, 1]) { c.strokeStyle = INK; c.lineWidth = 5; c.beginPath(); c.arc(s * 11.6, -6, 5.6, s > 0 ? -1.6 : 1.5, s > 0 ? 1.6 : 4.7, s < 0); c.stroke(); c.strokeStyle = '#b8643a'; c.lineWidth = 2.6; c.stroke(); }
    part(c, 'M-7-17L7-17C6-12 7-10 12-5C17 1 16 13 8 19L-8 19C-16 13-17 1-12-5C-7-10-6-12-7-17Z', '#c9744a', { lw: 1.9, shade: 'M2-18C5-10 10-6 13-2C17 6 13 15 9 20L18 20L18-18Z', hi: 'M-10 0C-10-4-7-8-5-10C-6-6-7-2-7 4Z' });
    part(c, 'M-8.6-20L8.6-20L8-16L-8-16Z', '#d98a5a', { lw: 1.6 });
    inside(c, 'M-7-17L7-17C6-12 7-10 12-5C17 1 16 13 8 19L-8 19C-16 13-17 1-12-5C-7-10-6-12-7-17Z', 'M-18 2L18 2L18 9L-18 9Z', '#2a1a12'); strokeIn(c, 'M-7-17L7-17C6-12 7-10 12-5C17 1 16 13 8 19L-8 19C-16 13-17 1-12-5C-7-10-6-12-7-17Z', 'M-14 7L-14 4L-10 4L-10 6L-12 6M-7 7L-7 4L-3 4L-3 6L-5 6M0 7L0 4L4 4L4 6L2 6M7 7L7 4L11 4L11 6L9 6', '#e8a070', 1.1);
    line(c, 'M-11-4C-4-2 4-2 11-4', '#8a4424', 1.1);
    if (pr.hp <= 2) line(c, 'M-4-13L1-3L-4 2L0 10', INK, 1.5); if (pr.hp <= 1) line(c, 'M8-8L4 0L9 6L6 15', INK, 1.5);
  },
  // ---- 托钵僧：盘腿坐着的苦行僧，橘袍，膝上一只钵 ----
  beggar(c, pr, t) {
    const bob = Math.sin(t * .05) * .8; ground(c, 0, 20, 18, .3);
    line(c, 'M16 20L13-22', INK, 3.6); line(c, 'M16 20L13-22', '#8a6a3a', 1.9); dot(c, 13, -23, 2.2, '#e8c05a', 1.1);
    sitter(c, '#e08a2a', '#ecc79c', bob);
    inside(c, `M-10 ${-4 + bob}C-13 2-13 9-10 14L10 14C13 9 13 2 10 ${-4 + bob}Z`, 'M-14-6L-2-6C-6 0-9 6-11 13Z', '#ecc79c'); line(c, `M-2 ${-4 + bob}C-6 2-9 7-10.6 13`, INK, 1.2);
    for (const s of [-1, 1]) part(c, `M${s * 8.4} ${-14 + bob}C${s * 10.6} ${-14.6 + bob} ${s * 11} ${-10 + bob} ${s * 10.4} ${-7 + bob}C${s * 10} ${-5.6 + bob} ${s * 8.8} ${-5.6 + bob} ${s * 8.4} ${-7 + bob}Z`, '#ecc79c', { lw: 1.2 });
    c.strokeStyle = INK; c.lineWidth = 1.3; c.lineCap = 'round'; for (const s of [-1, 1]) { c.beginPath(); c.moveTo(s * 3.6 - 1.8, -12 + bob); c.quadraticCurveTo(s * 3.6, -13.8 + bob, s * 3.6 + 1.8, -12 + bob); c.stroke(); } line(c, `M-2 ${-7.6 + bob}C-.8 ${-6.6 + bob} .8 ${-6.6 + bob} 2 ${-7.6 + bob}`, INK, 1.1); dot(c, 0, -16 + bob, .8, '#c23a2b');
    part(c, 'M-9 9C-9 16 9 16 9 9Z', '#4a3020', { lw: 1.7, shade: 'M0 9L10 9L10 16L0 16Z' }); oval(c, 0, 9, 9, 2.6, '#2a1a12', 1.4); oval(c, -2, 8.6, 3, 1.3, '#c9d2dc', .8); oval(c, 2.6, 9.2, 2.6, 1.1, '#c9d2dc', .8);
  },
  // ---- 守门人：戴着铁盔的矮个子，腰间一大串钥匙，身前一口上了三道锁的箱子。给他钥匙换东西 ----
  smith(c, pr, t) {
    const bob = Math.sin(t * .05) * .8; ground(c, 0, 20, 18, .3);
    part(c, 'M-13 20C-16 8-12-2-7-4L7-4C12-2 16 8 13 20Z', '#3a424e', { lw: 1.8, shade: 'M1-5L7-4C12-2 16 8 13 21L4 21Z' }); line(c, 'M-12.6 9C-4 12 4 12 12.6 9', '#6a4424', 2.4);
    part(c, 'M-9-11C-9-18-4.8-21 0-21C4.8-21 9-18 9-11C9-6 5.2-3 0-3C-5.2-3-9-6-9-11Z', '#e3c09a', { lw: 1.7, shade: 'M-10-8C-4-4 5-4 10-10L10-2L-10-2Z' });
    part(c, `M-9.4 ${-12 + bob * .3}C-9.6-19.6-5-22.4 0-22.4C5-22.4 9.6-19.6 9.4-12C5.6-14 1.6-14.4 1.2-14.4L1.2-9.6L-1.2-9.6L-1.2-14.4C-1.6-14.4-5.6-14-9.4-12Z`, '#7a8494', { lw: 1.6, shade: 'M2-23C7-20 9-16 9-12.6L11-12L11-23Z', hi: 'M-6.6-17C-5.4-20-2.6-21.2 0-21.4C-3-20-5-18.4-5.8-16Z' });
    eyes(c, 0, -10.4, 4, [0, 0], { rx: 1.2, ry: 1.5, blink: t % 230 < 8 }); part(c, 'M-6-7C-3-5.6 3-5.6 6-7C6-1 3 3 0 4C-3 3-6-1-6-7Z', '#8a5a34', { lw: 1.4, shade: 'M1-7L7-7L7 4L1 4Z' });
    dot(c, -12, 8, 2.8, '#e3c09a', 1.3); dot(c, 12, 8, 2.8, '#e3c09a', 1.3);
    c.strokeStyle = INK; c.lineWidth = 3; c.beginPath(); c.arc(-9, 13, 4.6, 0, 6.3); c.stroke(); c.strokeStyle = '#c9d2dc'; c.lineWidth = 1.4; c.stroke();
    for (const [a, col] of [[.5, '#e8c05a'], [1.2, '#c9d2dc'], [1.9, '#b8862b']]) { c.save(); c.translate(-9, 13); c.rotate(a + Math.sin(t * .08 + a) * .1); line(c, 'M0 4.6L0 12M0 9L2.4 9M0 11.6L2.6 11.6', INK, 2.6); line(c, 'M0 4.6L0 12M0 9L2.4 9M0 11.6L2.6 11.6', col, 1.2); c.restore(); }
  },
  // ---- 饿鬼：坐在地上的大肚子鬼，细脖子，捧着一只空碗等你喂 ----
  ghoul(c, pr, t) {
    const bob = Math.sin(t * .06) * .9; ground(c, 0, 20, 18, .3);
    part(c, 'M-16 12C-16 2-9-3 0-3C9-3 16 2 16 12C16 18 9 21 0 21C-9 21-16 18-16 12Z', '#8fa870', { lw: 1.9, shade: 'M-17 14C-8 20 9 20 17 10L17 22L-17 22Z', hi: 'M-11 5C-9 1-5-1-1-1C-6 1-9 4-10 9Z', hiColor: '#c0d49a' });
    dot(c, 0, 13, 1.1, '#5a6e44'); strokeIn(c, 'M-16 12C-16 2-9-3 0-3C9-3 16 2 16 12C16 18 9 21 0 21C-9 21-16 18-16 12Z', 'M-10 4C-9 7-9 10-10 13M10 4C9 7 9 10 10 13', '#5a6e44', 1);
    line(c, `M0-3L0 ${-9 + bob}`, INK, 4.4); line(c, `M0-3L0 ${-9 + bob}`, '#7a9060', 2.4);
    part(c, `M-7 ${-15 + bob}C-7-21-3.8-23 0-23C3.8-23 7-21 7 ${-15 + bob}C7 ${-11 + bob} 4 ${-9 + bob} 0 ${-9 + bob}C-4 ${-9 + bob}-7 ${-11 + bob}-7 ${-15 + bob}Z`, '#8fa870', { lw: 1.7, shade: `M-8 ${-13 + bob}C-3 ${-9 + bob} 4 ${-9 + bob} 8 ${-14 + bob}L8 ${-8 + bob}L-8 ${-8 + bob}Z` });
    line(c, `M-2 ${-22.6 + bob}L-3 ${-25 + bob}M0 ${-23 + bob}L0 ${-25.6 + bob}M2 ${-22.6 + bob}L3 ${-25 + bob}`, INK, 1);
    eyes(c, 0, -16.4 + bob, 3, [0, .4], { rx: 1.4, ry: 1.7, color: '#ff5a3a' }); oval(c, 0, -11.6 + bob, 1.8, 1.2, '#2a1a12', .9);
    for (const s of [-1, 1]) { line(c, `M${s * 13} 6C${s * 15} 9 ${s * 12} 12 ${s * 8} 12`, INK, 3.6); line(c, `M${s * 13} 6C${s * 15} 9 ${s * 12} 12 ${s * 8} 12`, '#8fa870', 1.9); }
    part(c, 'M-8 9C-8 15 8 15 8 9Z', '#5a3a2a', { lw: 1.6 }); oval(c, 0, 9, 8, 2.2, '#2a1a12', 1.3);
    c.save(); c.translate(0, 1 + Math.sin(t * .1) * 1.2); c.scale(.42, .42); part(c, 'M0 8C-10 0-12-6-8-10C-4-13 0-10 0-7C0-10 4-13 8-10C12-6 10 0 0 8Z', '#d8452f', { lw: 3 }); c.restore();
  },
  // ---- 神谕：德尔斐的三足鼎，鼎里冒着紫烟。投一枚银币，听天由命 ----
  slot(c, pr, t) {
    ground(c, 0, 20, 17, .3);
    for (const s of [-1, 0, 1]) { line(c, `M${s * 7} 2L${s * 13} 20`, INK, 4.4); line(c, `M${s * 7} 2L${s * 13} 20`, '#b8862b', 2.2); } line(c, 'M-10 12L10 12', INK, 3.4); line(c, 'M-10 12L10 12', '#b8862b', 1.6);
    part(c, 'M-16-4C-16 8 16 8 16-4Z', '#c9a14a', { lw: 1.9, shade: 'M0-4L17-4L17 8L0 8Z', shadeColor: '#8a6a2f', hi: 'M-13-2C-12 3-8 5-4 5.6C-8 4-11 1-11.6-2Z' });
    line(c, 'M-12 0L-12 3L-8 3L-8 1L-10 1M-3 0L-3 3L1 3L1 1L-1 1M6 0L6 3L10 3L10 1L8 1', '#6a4a16', 1.1);
    for (const s of [-1, 1]) { c.strokeStyle = INK; c.lineWidth = 3.6; c.beginPath(); c.arc(s * 16, -6, 4, 0, 6.3); c.stroke(); c.strokeStyle = '#c9a14a'; c.lineWidth = 1.8; c.stroke(); }
    oval(c, 0, -4, 16, 4.4, '#2a1a2f', 1.7); halo(c, 0, -6, 14, '190,150,255', .45 + Math.sin(t * .1) * .1);
    smoke(c, 0, -8, t, '200,170,255', 3, pr.cd > 0 ? 3 : 1);
  },
  // ---- 血祭坛：阶梯石台，台面上一道血槽，上方悬着一颗心。献半颗心换银币 ----
  altar(c, pr, t) {
    ground(c, 0, 20, 20, .3);
    part(c, 'M-20 20L-20 9L20 9L20 20Z', '#6a645c', { lw: 1.8, shade: 'M4 9L21 9L21 21L4 21Z', shadeColor: '#4a443e' }); part(c, 'M-14 9L-14-3L14-3L14 9Z', '#8a847a', { lw: 1.8, shade: 'M3-3L15-3L15 9L3 9Z', shadeColor: '#5e5850' }); part(c, 'M-17-3L-17-8L17-8L17-3Z', '#a8a296', { lw: 1.7, shade: 'M4-8L18-8L18-3L4-3Z', shadeColor: '#7a746a' });
    line(c, 'M-10 14L-6 14L-6 17M6 14L10 14L10 17M-9 2L-5 2M5 2L9 2', '#3a342e', 1.2);
    flat(c, 'M-2.4-8L2.4-8L2.4 20L-2.4 20Z', '#a3261e'); flat(c, 'M-6-8C-6-5 6-5 6-8Z', '#a3261e'); line(c, 'M-1-7L-1 19', '#d8452f', 1); oval(c, 0, 20, 5, 1.6, '#a3261e');
    c.save(); c.translate(0, -17 + Math.sin(t * .08) * 1.5); halo(c, 0, 0, 13, '255,90,70', .45); for (let k = 0; k < 8; k++) { const a = k * .785 + t * .012; line(c, `M${Math.cos(a) * 9} ${Math.sin(a) * 9}L${Math.cos(a) * 12.6} ${Math.sin(a) * 12.6}`, '#e8c05a', 1.5); }
    c.scale(.62 + Math.sin(t * .16) * .04, .62 + Math.sin(t * .16) * .04); part(c, 'M0 8C-10 0-12-6-8-10C-4-13 0-10 0-7C0-10 4-13 8-10C12-6 10 0 0 8Z', '#d8452f', { lw: 2.6, shade: 'M0-7C0-10 4-13 8-10C12-6 10 0 0 8Z', shadeColor: '#a3261e' }); oval(c, -4.6, -6, 1.8, 1.2, '#ffb0a0'); c.restore();
  },
  // ---- 香炉：三足铜炉，插着三炷香。花三枚银币求一道只管这一层的祈福 ----
  censer(c, pr, t) {
    ground(c, 0, 20, 17, .3);
    for (const s of [-1, 1]) { line(c, `M${s * 9} 12L${s * 12} 20`, INK, 4.6); line(c, `M${s * 9} 12L${s * 12} 20`, '#b8862b', 2.4); }
    part(c, 'M-15-2C-17 8-10 14 0 14C10 14 17 8 15-2Z', '#c9a14a', { lw: 1.9, shade: 'M0-2L18-2L18 14L0 14Z', shadeColor: '#8a6a2f', hi: 'M-12 0C-12 5-8 9-4 10.6C-8 8-10 4-10 0Z' });
    line(c, 'M-10 3C-10 8-4 8-4 4C-4 2-7 2-7 4M10 3C10 8 4 8 4 4C4 2 7 2 7 4', '#6a4a16', 1.2); dot(c, 0, 5, 2, '#d8452f', .9);
    for (const s of [-1, 1]) { c.strokeStyle = INK; c.lineWidth = 3.6; c.beginPath(); c.arc(s * 16.4, 1, 3.6, 0, 6.3); c.stroke(); c.strokeStyle = '#c9a14a'; c.lineWidth = 1.8; c.stroke(); }
    part(c, 'M-17-6L17-6L16-2L-16-2Z', '#e3bb4c', { lw: 1.7 }); oval(c, 0, -5, 13, 2.2, '#3a342e', 1.1);
    for (const s of [-1, 0, 1]) { line(c, `M${s * 5}-5L${s * 6.4}-21`, '#a3261e', 1.7); halo(c, s * 6.4, -21, 4, '255,150,60', .7); dot(c, s * 6.4, -21, 1.3, '#ff9a2e'); smoke(c, s * 6.4, -22, t + s * 23, '235,235,235', 2); }
  },
  // ---- 奉纳箱：木条格子的赛钱箱，攒满十枚银币幸运 +1 ----
  // ---- 锁闸：一扇包铁的石闸，两道铁箍，正中挂一把金锁 ----
  lock(c, pr, t) {
    ground(c, 0, 21, 21, .3);
    part(c, 'M-20-16C-20-21-16-23-12-23L12-23C16-23 20-21 20-16L20 20L-20 20Z', '#7c8490', { lw: 2, shade: 'M4-23L21-23L21 21L4 21Z', shadeColor: '#565e6a', hi: 'M-16-14C-16-18-13-20-9-20C-12-18-13.4-15-13.6-11Z', hiColor: '#b4bcc7' });
    strokeIn(c, 'M-20-16C-20-21-16-23-12-23L12-23C16-23 20-21 20-16L20 20L-20 20Z', 'M-7-23L-7 20M7-23L7 20', '#4a525e', 1.3);
    for (const y of [-13, 11]) { part(c, `M-21 ${y - 3}L21 ${y - 3}L21 ${y + 3}L-21 ${y + 3}Z`, '#3a342e', { lw: 1.6 }); for (const x of [-15, -1, 13]) dot(c, x + 1, y, 1.3, '#9a9288'); }
    const sway = Math.sin(t * .05) * .06; c.save(); c.translate(0, -3); c.rotate(sway);
    c.strokeStyle = INK; c.lineWidth = 4.6; c.beginPath(); c.arc(0, -1, 5, Math.PI, 0); c.stroke(); c.strokeStyle = '#c9d2dc'; c.lineWidth = 2.2; c.stroke();
    part(c, 'M-8-1L8-1L8 9C8 11 6 12 4 12L-4 12C-6 12-8 11-8 9Z', '#e8c05a', { lw: 1.8, shade: 'M1-1L9-1L9 13L1 13Z', shadeColor: '#b08a2a', hi: 'M-6 1L-3 1L-3 4L-6 4Z', hiColor: '#fff0b0' });
    dot(c, 0, 4, 1.9, INK); line(c, 'M0 5L0 8.6', INK, 1.7);
    c.restore();
  },
  box(c, pr, t) {
    ground(c, 0, 20, 19, .3);
    part(c, 'M-17-6L17-6L17 19L-17 19Z', '#8a5234', { lw: 1.9, shade: 'M3-6L18-6L18 20L3 20Z', shadeColor: '#5a2f1c' }); part(c, 'M-19-10L19-10L17-6L-17-6Z', '#a86a44', { lw: 1.7 });
    for (let k = -2; k <= 2; k++) { line(c, `M${k * 6.4}-9.4L${k * 6.4}-6.4`, INK, 2.2); } flat(c, 'M-15-4L15-4L15 2L-15 2Z', '#2a1a12'); for (let k = -2; k <= 2; k++) flat(c, `M${k * 6 - 1.4}-4L${k * 6 + 1.4}-4L${k * 6 + 1.4} 2L${k * 6 - 1.4} 2Z`, '#a86a44');
    part(c, 'M-17 2L17 2L17 5L-17 5Z', '#e3bb4c', { lw: 1.3 }); part(c, 'M-9 7L9 7L9 17L-9 17Z', '#f1e2c0', { lw: 1.3 }); line(c, 'M-5 9.6L5 9.6M0 9.6L0 14.6M-4 12L4 12M-4.6 14.6L4.6 14.6', '#8a1c14', 1.2);
    for (const s of [-1, 1]) dot(c, s * 14, 12, 1.3, '#e3bb4c', .7);
  },
};
export function drawPropArt(c, pr, t, ready) {
  const fn = PROP_ART[pr.kind]; if (!fn) return false;
  K.lw = 1.7; fn(c, pr, t); K.lw = 1.5;
  if (pr.kind !== 'pot' && !ready) { c.fillStyle = 'rgba(0,0,0,.34)'; c.beginPath(); c.roundRect(-22, -28, 44, 50, 6); c.fill(); } // 战斗中不能交互
  return true;
}

// ---- 摆渡人卡戎：商店的主人。兜帽下一张骷髅似的脸，撑着长篙，脚边一盏鬼火灯。原点 = 他站的位置 ----
export function drawFerryman(c, t) {
  const bob = Math.sin(t * .05) * 1.4; ground(c, 0, 36, 30, .3);
  line(c, 'M-32 38L-20-44', INK, 5.4); line(c, 'M-32 38L-20-44', '#8a5a34', 3); part(c, 'M-24-42C-27-52-20-60-17-58C-14-52-15-46-17-42Z', '#8a5a34', { lw: 1.7 });
  part(c, `M-14 ${-8 + bob}C-30 8-34 24-28 36C-18 33-8 38 0 35C8 38 18 33 28 36C34 24 30 8 14 ${-8 + bob}Z`, '#2a2e3a', { lw: 2.1, shade: `M2 ${-10 + bob}C12 8 14 24 8 38L32 38L20 ${-10 + bob}Z`, shadeColor: '#16181f' });
  strokeIn(c, `M-14-8C-30 8-34 24-28 36C-18 33-8 38 0 35C8 38 18 33 28 36C34 24 30 8 14-8Z`, 'M-18 6C-22 16-24 26-23 34M-8 2C-9 14-9 26-8 35M10 4C12 14 13 26 13 35M20 10C23 18 24 28 23 35', '#4a5060', 1.2);
  dot(c, -22, 8, 4.4, '#d9d2c0', 1.6); line(c, 'M-24 6L-24 10M-22 5.6L-22 10.4M-20 6L-20 10', INK, .8);
  part(c, `M-15 ${-10 + bob}C-17-24-9-31 0-31C9-31 17-24 15 ${-10 + bob}C12 ${-2 + bob} 6 ${2 + bob} 0 ${2 + bob}C-6 ${2 + bob}-12 ${-2 + bob}-15 ${-10 + bob}Z`, '#2a2e3a', { lw: 2, shade: `M2-32C12-28 16-18 14 ${-8 + bob}L18 ${-4 + bob}L18-32Z`, shadeColor: '#16181f', hi: 'M-10-22C-8-27-4-29.6 0-29.8C-5-28-8.4-25-9.6-20Z', hiColor: '#4a5060' });
  part(c, `M-9 ${-12 + bob}C-9-21-5-24 0-24C5-24 9-21 9 ${-12 + bob}C9 ${-6 + bob} 5.4 ${-2 + bob} 0 ${-2 + bob}C-5.4 ${-2 + bob}-9 ${-6 + bob}-9 ${-12 + bob}Z`, '#d9d2c0', { lw: 1.6, shade: `M-10 ${-9 + bob}C-4 ${-3 + bob} 5 ${-3 + bob} 10 ${-11 + bob}L10 ${-1 + bob}L-10 ${-1 + bob}Z`, shadeColor: '#a8a290' });
  flat(c, `M-6.4 ${-13 + bob}C-6.4 ${-16 + bob}-1.6 ${-16 + bob}-1.6 ${-13 + bob}C-1.6 ${-10.6 + bob}-6.4 ${-10.6 + bob}-6.4 ${-13 + bob}ZM1.6 ${-13 + bob}C1.6 ${-16 + bob} 6.4 ${-16 + bob} 6.4 ${-13 + bob}C6.4 ${-10.6 + bob} 1.6 ${-10.6 + bob} 1.6 ${-13 + bob}Z`, INK); dot(c, -4, -13 + bob, 1, '#9fe0d6'); dot(c, 4, -13 + bob, 1, '#9fe0d6'); line(c, `M-3 ${-6 + bob}L3 ${-6 + bob}M-1.6 ${-7.2 + bob}L-1.6 ${-4.8 + bob}M0 ${-7.2 + bob}L0 ${-4.8 + bob}M1.6 ${-7.2 + bob}L1.6 ${-4.8 + bob}`, INK, 1);
  // 灯
  c.save(); c.translate(30, 10 + Math.sin(t * .07) * 1.2); halo(c, 0, 4, 28, '160,230,220', .55); line(c, 'M-8-14C-2-18 2-16 0-8', INK, 2.4); part(c, 'M-6-8L6-8L5-5L-5-5Z', '#3a342e', { lw: 1.4 }); part(c, 'M-5-5L5-5L6 9L-6 9Z', '#9fe0d6', { lw: 1.6, shade: 'M1-5L6-5L7 9L1 9Z', shadeColor: '#5fb0a6' }); line(c, 'M-5.6 2L5.6 2M0-5L0 9', INK, 1.1); part(c, 'M-7 9L7 9L6 12L-6 12Z', '#3a342e', { lw: 1.4 }); flat(c, `M0 ${-1 - Math.sin(t * .3)}C2 2 2 5 0 7C-2 5-2 2 0 ${-1 - Math.sin(t * .3)}Z`, '#f2fffb'); c.restore();
  // 招牌
  c.save(); c.translate(102, -14); line(c, '-20 18L-20 34'.replace(/^/, 'M'), INK, 4.4); line(c, 'M20 18L20 34', INK, 4.4); part(c, 'M-30-16L30-16L28 16L-28 16Z', '#6a4424', { lw: 2, shade: 'M4-16L31-16L29 16L4 16Z', shadeColor: '#4a2f18' }); line(c, 'M-27-8L27-8M-27 8L27 8', '#4a2f18', 1.1); for (const [px, py] of [[-25, -12], [25, -12], [-23.6, 12], [23.6, 12]]) dot(c, px, py, 1.3, '#c9d2dc', .7); c.restore();
}
