// 小物件：心、银币、钥匙、炸弹、宝箱、泥板、灵药；火花和敌方子弹；锤子、宝珠、渡鸦、法轮、神灯。
// 每个函数都在原点画，单位是像素，调用的人负责平移和缩放。
import { K, INK, part, flat, inside, strokeIn, line, dot, oval, ground, halo, dark, lite } from './kit.js';

const HEART = 'M0 9C-11 1-13-5-9-9.4C-5-12.6 0-9.6 0-6C0-9.6 5-12.6 9-9.4C13-5 11 1 0 9Z';
// 心：fill 0 空 / 1 半 / 2 满。按"半宽 10"写
export function heart(c, fill, color) {
  part(c, HEART, '#2a2026', { lw: 1.9 });
  if (fill) { c.save(); if (fill === 1) { c.beginPath(); c.rect(-14, -14, 14, 28); c.clip(); }
    part(c, HEART, color, { noStroke: true, shade: 'M-14 2C-4 10 6 8 14-4L14 12L-14 12Z', hi: 'M-7.6-7C-6-9.6-3.4-9.6-2.4-7.6C-4-8-6-7-7-5Z', hiColor: '#ffffff' }); c.restore(); }
  line(c, HEART, INK, 1.9); if (fill === 1) line(c, 'M0-6L0 9', INK, 1.2);
}
// 银币 / 金币：按"半径 10"写。银币上是一只猫头鹰的脸，金币上是一轮太阳
export function coin(c, gold) {
  const m = gold ? '#e8c05a' : '#cfd6de', d = gold ? '#a8802a' : '#8a96a4';
  part(c, 'M-10 0A10 10 0 1 0 10 0A10 10 0 1 0-10 0Z', m, { lw: 1.9, shade: 'M-11 2C-4 9 6 8 11-2L11 11L-11 11Z', shadeColor: d, hi: 'M-7-3C-6-6.6-3-8.4 0-8.6C-3-7-5-5-5.6-2Z', hiColor: '#ffffff' });
  c.strokeStyle = d; c.lineWidth = 1.1; c.beginPath(); c.arc(0, 0, 7, 0, 6.3); c.stroke();
  if (gold) { dot(c, 0, 0, 2.6, d); for (let k = 0; k < 8; k++) { const a = k * .785; line(c, `M${Math.cos(a) * 3.8} ${Math.sin(a) * 3.8}L${Math.cos(a) * 5.6} ${Math.sin(a) * 5.6}`, d, 1.2); } }
  else { line(c, 'M-4-2.6L-1.6-1L0-2.6L1.6-1L4-2.6M0-1L0 1.6', d, 1.2); dot(c, -2.6, .6, 1.5, d); dot(c, 2.6, .6, 1.5, d); line(c, 'M-2 4C-1 5 1 5 2 4', d, 1.1); }
}
// 钥匙：环形匙柄嵌一粒绿松石，两个齿。按"长 22"写，匙柄在左
export function key(c) {
  line(c, 'M-2 0L11 0M6 0L6 4.6M10 0L10 4', INK, 4.6); line(c, 'M-2 0L11 0M6 0L6 4.6M10 0L10 4', '#e8c05a', 2.4); line(c, 'M-1-.8L10-.8', '#fff0b0', .8);
  c.strokeStyle = INK; c.lineWidth = 4.6; c.beginPath(); c.arc(-6.6, 0, 4.6, 0, 6.3); c.stroke(); c.strokeStyle = '#e8c05a'; c.lineWidth = 2.4; c.stroke(); dot(c, -6.6, 0, 1.6, '#2f9a8a', .8);
}
// 炸弹：按"半径 10"写。lit：快炸了，通体发红
export function bomb(c, tick, lit) {
  line(c, 'M4-8C6-13 10-15 13-12', INK, 3.4); line(c, 'M4-8C6-13 10-15 13-12', '#b8946a', 1.6);
  part(c, 'M-10 1A10 10 0 1 0 10 1A10 10 0 1 0-10 1Z', lit ? '#d8452f' : '#2a2a30', { lw: 1.9, shade: 'M-11 3C-4 10 6 9 11-1L11 12L-11 12Z', shadeColor: lit ? '#8a1c14' : '#121216', hi: 'M-6.6-3C-5.6-6-3-7.6-.6-7.8C-3-6.4-4.6-4.6-5.2-2Z', hiColor: lit ? '#ffb0a0' : '#6a6a74' });
  part(c, 'M1-10.6L7-10.6L6.4-6.6L1.6-6.6Z', '#6a6a74', { lw: 1.3 });
  const f = tick % 6 < 3 ? 1 : .7; halo(c, 13.4, -12.4, 7 * f, '255,210,100', .8); part(c, `M13.4 ${-16.4 * f - 12.4 * (1 - f)}L14.6-13.6L17.4-12.4L14.6-11.2L13.4-8.4L12.2-11.2L9.4-12.4L12.2-13.6Z`, '#ffd65a', { lw: .9 }); dot(c, 13.4, -12.4, 1.1, '#fff6d0');
}
// 宝箱：按"宽 32"写。locked：包金、挂锁
export function chest(c, locked) {
  const w = locked ? '#5a3a22' : '#a8683e', band = locked ? '#e8c05a' : '#3a342e';
  part(c, 'M-15-1L15-1L15 11L-15 11Z', w, { lw: 1.9, shade: 'M3-1L16-1L16 12L3 12Z' }); part(c, 'M-16-1C-16-9-10-12 0-12C10-12 16-9 16-1Z', lite(w, .1), { lw: 1.9, shade: 'M3-12C11-11 16-8 16-1L3-1Z', shadeColor: dark(w, .16), hi: 'M-12-4C-11-8-7-10-3-10.4C-7-9-10-7-10.6-3Z' });
  for (const s of [-1, 1]) { flat(c, `M${s * 9 - 1.8}-11L${s * 9 + 1.8}-11L${s * 9 + 1.8} 11L${s * 9 - 1.8} 11Z`, band); dot(c, s * 9, -5, .8, locked ? '#fff0b0' : '#8a8478'); dot(c, s * 9, 6, .8, locked ? '#fff0b0' : '#8a8478'); }
  line(c, 'M-16-1L16-1', INK, 1.7); strokeIn(c, 'M-15-1L15-1L15 11L-15 11Z', 'M-15 5L15 5', dark(w, .3), 1);
  if (locked) { c.strokeStyle = INK; c.lineWidth = 3; c.beginPath(); c.arc(0, -2, 2.8, Math.PI, 0); c.stroke(); c.strokeStyle = '#c9d2dc'; c.lineWidth = 1.4; c.stroke(); part(c, 'M-4-2L4-2L4 5L-4 5Z', '#e8c05a', { lw: 1.4 }); dot(c, 0, 1, 1.1, INK); }
  else part(c, 'M-2.6-3L2.6-3L2.6 3L-2.6 3Z', '#c9d2dc', { lw: 1.3 });
}
// 泥板：一块刻着楔形文字的黏土板。字由调用的人写在正中
export function tablet(c) {
  part(c, 'M-9-11C-9-13-7-14-5-14L6-14C8-14 9.6-12.6 9.4-10.6L8.6 11C8.4 13 7 14 5 14L-6 14C-8 14-9.4 12.6-9.4 10.6Z', '#c9a57a', { lw: 1.8, shade: 'M2-14L10-14L9 14L2 14Z', shadeColor: '#a8845a', hi: 'M-7-10C-6.6-12-5-12.6-3-12.6C-5-11.6-6-10-6.2-8Z' });
  line(c, 'M-6-10L6-10M-6 10L6 10', '#7a5a34', 1); line(c, 'M-6-12L-5-11M-2-12L-1-11M2-12L3-11M-5 11.6L-4 12.6M0 11.6L1 12.6M4 11.6L5 12.6', '#7a5a34', 1); line(c, 'M7-13L8.6-9L7-6', '#7a5a34', .9);
}
// 灵药：细颈烧瓶。liquid 药水的颜色，cork 瓶塞的颜色
export function potion(c, liquid, cork) {
  const FL = 'M-3-10L3-10L3-4C9-1 11 4 9.6 8C8.4 12 4 13.6 0 13.6C-4 13.6-8.4 12-9.6 8C-11 4-9-1-3-4Z';
  part(c, FL, '#e6f0f4', { lw: 1.8 }); inside(c, FL, 'M-12 2C-6 0-2 4 2 2C6 0 9 3 12 2L12 14L-12 14Z', liquid); inside(c, FL, 'M2 2C6 0 9 3 12 2L12 14L4 14Z', dark(liquid, .2));
  dot(c, -3, 7, 1.1, lite(liquid, .5)); dot(c, 2, 9.6, .8, lite(liquid, .5)); dot(c, 0, 4.6, .7, lite(liquid, .5)); line(c, 'M-6.6 4C-7.6 6-7.4 8-6.4 9.6', 'rgba(255,255,255,.8)', 1.2); line(c, FL, INK, 1.8);
  part(c, 'M-4.4-10L4.4-10L4.4-8L-4.4-8Z', '#c9d2dc', { lw: 1.2 }); part(c, 'M-3-14.6L3-14.6L2.6-10L-2.6-10Z', cork, { lw: 1.4 });
}

// 你的火花：一颗拖着尾焰的火星，朝飞行方向。按"半径 r"画在原点，+x 是前方
export function spark(c, r, col, hot) {
  halo(c, 0, 0, r * 2.6, col === '#ffd65a' ? '255,214,90' : col === '#ff5a4a' ? '255,90,74' : col === '#9fb0c9' ? '159,176,201' : '255,154,46', .5);
  part(c, `M${r} 0C${r} ${r * .9} ${r * .2} ${r} ${-r * .6} ${r * .8}C${-r * 1.6} ${r * .6} ${-r * 2.6} ${r * .2} ${-r * 3.4} 0C${-r * 2.6} ${-r * .2} ${-r * 1.6} ${-r * .6} ${-r * .6} ${-r * .8}C${r * .2} ${-r} ${r} ${-r * .9} ${r} 0Z`, col, { lw: 1.3 });
  flat(c, `M${r * .6} 0C${r * .6} ${r * .5} 0 ${r * .6} ${-r * .6} ${r * .4}C${-r * 1.2} ${r * .2} ${-r * 1.6} 0 ${-r * 1.6} 0C${-r * 1.6} 0 ${-r * 1.2} ${-r * .2} ${-r * .6} ${-r * .4}C0 ${-r * .6} ${r * .6} ${-r * .5} ${r * .6} 0Z`, hot);
}
// 希腊火：一只口上冒火的小陶罐
export function firepot(c, r, t) {
  halo(c, 0, 0, r * 2.4, '255,150,40', .55); c.save(); c.scale(r / 10, r / 10);
  part(c, 'M-5-8L5-8C4-5 9-3 9 3C9 8 5 11 0 11C-5 11-9 8-9 3C-9-3-4-5-5-8Z', '#b8643a', { lw: 1.8, shade: 'M1-8L10-8L10 12L1 12Z' }); line(c, 'M-8 2C-3 4 3 4 8 2', '#2a1a12', 1.6);
  const f = t % 8 < 4 ? 1 : .8; part(c, `M-3-8C-5-12-1-14 0 ${-19 * f}C1-14 5-12 3-8Z`, '#f08a2a', { lw: 1.2 }); flat(c, `M-1.4-8C-2-11 0-12 0 ${-15 * f}C0-12 2-11 1.4-8Z`, '#ffe680'); c.restore();
}
// 敌方子弹：一颗品红的珠子，里面一道旋纹。和你的橙色火花在十二种地面上都分得清
export function hexOrb(c, r, t) {
  halo(c, 0, 0, r * 2.4, '230,60,170', .5);
  dot(c, 0, 0, r, '#c02a8a', 1.6); c.save(); c.beginPath(); c.arc(0, 0, r - .8, 0, 6.3); c.clip(); oval(c, r * .3, r * .5, r * 1.1, r * .7, '#8a1c64'); c.strokeStyle = '#ff9ad8'; c.lineWidth = 1.2; c.beginPath(); c.arc(0, 0, r * .5, t * .2, t * .2 + 3.4); c.stroke(); c.restore();
  dot(c, -r * .32, -r * .36, r * .26, '#ffe3f4');
}
// 妙尔尼尔：短柄方锤，锤面刻着雷纹。原点 = 手握的位置，锤头在 +x
export function hammer(c, fire, charged) {
  if (fire) halo(c, 9, 0, 40, '255,150,40', .8); else if (charged) halo(c, 9, 0, 26, '160,215,255', .55);
  line(c, 'M-22 0L1 0', INK, 6.6); line(c, 'M-22 0L1 0', '#8a5a34', 4); line(c, 'M-18-1L-18 1M-14-1L-14 1M-10-1L-10 1', '#5a3a1e', 1.2); dot(c, -23, 0, 3, '#e8c05a', 1.4);
  part(c, 'M0-12C0-13.6 1.4-14 3-14L17-14C18.6-14 20-13.6 20-12L20 12C20 13.6 18.6 14 17 14L3 14C1.4 14 0 13.6 0 12Z', '#9aa6b0', { lw: 2, shade: 'M0 3L20 3L20 14L0 14Z', shadeColor: '#5e6a74', hi: 'M2.6-11L16-11L16-8.6L2.6-8.6Z', hiColor: '#dfe6ec' });
  line(c, 'M4-14L4 14M16-14L16 14', '#5e6a74', 1.3); line(c, 'M7-7L13 0L7 7', fire ? '#ffb05a' : '#9fd8ff', 2); line(c, 'M7-7L13 0L7 7', '#ffffff', .7);
}
// 宝珠：按"半径 r"画在原点。fireCol：叠了希腊火就是橙红的；bladed：叠了锤子，外面一圈刃
export function orb(c, r, t, fireCol, bladed) {
  halo(c, 0, 0, r * 2.4, fireCol ? '255,140,60' : '140,235,220', .5);
  if (bladed) for (let k = 0; k < 6; k++) { const a = t * .25 + k * 1.047; c.save(); c.rotate(a); part(c, `M${r * .7}-3L${r * 1.7} 0L${r * .7} 3Z`, '#dfe6ec', { lw: 1.2 }); c.restore(); }
  const col = fireCol ? '#d8603a' : '#2f9a8a';
  part(c, `M${-r} 0A${r} ${r} 0 1 0 ${r} 0A${r} ${r} 0 1 0 ${-r} 0Z`, col, { lw: 1.9, shade: `M${-r * 1.1} ${r * .2}C${-r * .4} ${r * .9} ${r * .6} ${r * .8} ${r * 1.1} ${-r * .2}L${r * 1.1} ${r * 1.1}L${-r * 1.1} ${r * 1.1}Z`, hi: `M${-r * .6} ${-r * .3}C${-r * .5} ${-r * .7} ${-r * .2} ${-r * .8} ${r * .1} ${-r * .8}C${-r * .2} ${-r * .6} ${-r * .4} ${-r * .4} ${-r * .45} ${-r * .1}Z`, hiColor: '#f4fffb' });
  c.strokeStyle = 'rgba(255,255,255,.5)'; c.lineWidth = 1.1; c.beginPath(); c.arc(0, 0, r * .55, t * .1, t * .1 + 2.6); c.stroke();
  const f = Math.sin(t * .3) * 2; part(c, `M-3 ${-r + 1}C-4 ${-r - 4}-1 ${-r - 6} 0 ${-r - 10 - f}C1 ${-r - 6} 4 ${-r - 4} 3 ${-r + 1}Z`, '#ffd65a', { lw: 1.2 });
}
// 渡鸦：展翅的黑鸟。flap：翅膀的摆幅
export function raven(c, flap) {
  for (const s of [-1, 1]) part(c, `M${s * 2} 0C${s * 6} ${-6 - flap} ${s * 12} ${-8 - flap} ${s * 15} ${-4 - flap}C${s * 13} ${-3 - flap * .6} ${s * 13}-1 ${s * 13.6} 1C${s * 11} .4 ${s * 9} 2 ${s * 9} 4C${s * 6} 3 ${s * 3} 3.6 ${s * 2} 4.6Z`, '#22202a', { lw: 1.3, shade: `M${s * 2} 1L${s * 16} ${-4 - flap}L${s * 16} 6L${s * 2} 6Z`, shadeColor: '#12101a' });
  part(c, 'M-4.6-1C-4.6-5-2.4-7 0-7C2.4-7 4.6-5 4.6-1C4.6 4 2.6 7.6 0 8.6C-2.6 7.6-4.6 4-4.6-1Z', '#2a2832', { lw: 1.4, hi: 'M-2.6-4C-2-5.6-1-6 0-6C-1-5-1.6-3.6-1.8-2Z', hiColor: '#5a5868' });
  part(c, 'M-1.6-1L1.6-1L0 4Z', '#e8b84a', { lw: 1 }); dot(c, -2, -2.6, .9, '#d8452f'); dot(c, 2, -2.6, .9, '#d8452f'); part(c, 'M-2 8L0 12L2 8Z', '#22202a', { lw: 1.1 });
}
// 法轮：八辐金轮，外圈八个尖
export function wheel(c) {
  for (let k = 0; k < 8; k++) { c.save(); c.rotate(k * .785); part(c, 'M-2.4-10L0-15.6L2.4-10Z', '#e8c05a', { lw: 1.2 }); c.restore(); }
  c.strokeStyle = INK; c.lineWidth = 6; c.beginPath(); c.arc(0, 0, 9.6, 0, 6.3); c.stroke(); c.strokeStyle = '#e8c05a'; c.lineWidth = 3.4; c.stroke(); c.strokeStyle = '#fff0b0'; c.lineWidth = .8; c.beginPath(); c.arc(0, 0, 10.6, 3.4, 5); c.stroke();
  for (let k = 0; k < 4; k++) { c.save(); c.rotate(k * .785); line(c, 'M-8 0L8 0', INK, 2.8); line(c, 'M-8 0L8 0', '#e8c05a', 1.3); c.restore(); } dot(c, 0, 0, 2.6, '#d8452f', 1.2);
}
// 神灯：阿拉丁式的油灯，灯嘴上一朵火
export function lamp(c, t) {
  halo(c, 0, 0, 32, '255,230,140', .55);
  part(c, 'M-10 1C-10-3-5-4 0-4C5-4 9-3 13-5C16-6 17-3 15-1C12 2 9 6 3 6.6L-4 6.6C-8 6-10 4-10 1Z', '#e8c05a', { lw: 1.7, shade: 'M-11 2C-4 6 6 5 16-2L16 8L-11 8Z', shadeColor: '#b8862b' }); part(c, 'M-4 6.6L4 6.6L5.6 9.6L-5.6 9.6Z', '#c9942a', { lw: 1.3 }); part(c, 'M-3-4C-3-7 3-7 3-4Z', '#e8c05a', { lw: 1.3 }); dot(c, 0, -7.6, 1.4, '#d8452f', .8);
  c.strokeStyle = INK; c.lineWidth = 3.4; c.beginPath(); c.arc(-11, 1, 3.6, .8, 5.2); c.stroke(); c.strokeStyle = '#e8c05a'; c.lineWidth = 1.6; c.stroke();
  const f = Math.sin(t * .3) * 1.6; part(c, `M14-5C12-9 15-11 16 ${-15 - f}C17-11 20-9 18-5Z`, '#ffb05a', { lw: 1.1 }); flat(c, `M15.4-5C14.8-8 16-9 16 ${-11.6 - f * .6}C16-9 17.2-8 16.6-5Z`, '#fff6d0');
}
// 帮你咬人的圣甲虫：头朝 +x
export function beetle(c) {
  line(c, 'M-3-4L-6-8M0-4.6L0-9M3-4L6-8M-3 4L-6 8M0 4.6L0 9M3 4L6 8', INK, 1.2);
  part(c, 'M-7 0C-7-4.6-3-5.6 1-5.6C5-5.6 7-3 7 0C7 3 5 5.6 1 5.6C-3 5.6-7 4.6-7 0Z', '#1f8a7a', { lw: 1.4, shade: 'M-7 .6L7 .6L7 6L-7 6Z', shadeColor: '#16685c', hi: 'M-4-3C-2-4.6 1-4.6 3-4C0-4-2-3.4-3.6-2Z', hiColor: '#7fe0c8' }); line(c, 'M-6 0L5 0', INK, .9); line(c, 'M3-5L3 5', '#e8c05a', 1.1);
  part(c, 'M5-3C8-3 9-1.4 9 0C9 1.4 8 3 5 3Z', '#2a2a30', { lw: 1.2 });
}
