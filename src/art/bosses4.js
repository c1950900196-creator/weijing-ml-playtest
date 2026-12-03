// Boss（四）：靠机制而不是靠弹幕的五个——波吕斐摩斯、尼德霍格、息壤、罗睺、饕餮。
// 坐标系和别的 Boss 一样：原点 = 判定圆圆心，按半径 34 写。
// 光束、地下的鼓包、绕身的宝珠、吸气的气流这些要画在场景坐标里的东西不在这儿，在 bossExtras（本文件末尾）里，由渲染那边单独调用。
import { K, INK, P, part, flat, inside, strokeIn, line, dot, oval, ground, halo, eyes, dark, lite } from './kit.js';
import { sub, stars, alert } from './bosses.js';
import { burstPath, twinkle } from './fx.js';

const TAU = Math.PI * 2;

export const BOSS_D = {
  // ===== 波吕斐摩斯：独眼巨人。披着羊皮，肩膀比头宽得多。扔石头时双手举过头顶；放光束时独眼通红 =====
  cyclops(c, e, v) {
    const lift = e.state === 1 && e.st < 40, beam = e.state === 2, skin = '#c9a074', fur = '#e8dcc0';
    for (const s of [-1, 1]) part(c, `M${s * 10} 26C${s * 9} 32 ${s * 20} 33 ${s * 22} 35C${s * 24} 38 ${s * 8} 38 ${s * 7} 35Z`, dark(skin, .2), { lw: 1.8 });                    // 脚
    for (const s of [-1, 1]) { // 胳膊：平时垂着，扔石头时举起来
      if (lift) { line(c, `M${s * 22}-4C${s * 30}-16 ${s * 26}-30 ${s * 16}-38`, INK, 14); line(c, `M${s * 22}-4C${s * 30}-16 ${s * 26}-30 ${s * 16}-38`, skin, 10.4); }
      else { line(c, `M${s * 24}-2C${s * 34} 4 ${s * 35} 14 ${s * 31} 22`, INK, 14); line(c, `M${s * 24}-2C${s * 34} 4 ${s * 35} 14 ${s * 31} 22`, skin, 10.4); dot(c, s * 31, 23, 6.4, skin, 1.8); }
    }
    part(c, 'M-27 8C-30-10-18-22 0-22C18-22 30-10 27 8C27 24 16 32 0 32C-16 32-27 24-27 8Z', skin, { lw: 2, shade: 'M-30 12C-14 28 16 28 30 4L30 34L-30 34Z', hi: 'M-20-6C-17-13-9-18 0-18.6C-9-16-15-10-17-2Z' });
    part(c, 'M-27 10C-20 6-12 12-6 8C0 12 6 6 12 10C18 6 24 12 27 10C27 25 16 32 0 32C-16 32-27 25-27 10Z', fur, { lw: 1.8, shade: 'M0 8C10 10 20 8 28 10L28 34L0 34Z', shadeColor: '#c2b494' }); // 羊皮
    strokeIn(c, 'M-27 10C-20 6-12 12-6 8C0 12 6 6 12 10C18 6 24 12 27 10C27 25 16 32 0 32C-16 32-27 25-27 10Z', 'M-18 16C-16 19-13 19-11 16M-4 20C-2 23 1 23 3 20M10 15C12 18 15 18 17 15M-10 25C-8 28-5 28-3 25M8 25C10 28 13 28 15 25', '#a89a78', 1.2);
    if (lift) part(c, 'M-15-40C-17-52-6-58 4-56C14-55 19-46 15-38C10-32-10-32-15-40Z', '#8a8f98', { lw: 2, shade: 'M0-58L20-50L16-34L0-34Z', shadeColor: '#5f6670', hi: 'M-11-46C-9-51-4-53 0-53C-5-51-8-48-9-43Z' });   // 举着的巨石
    // 头：一只大眼占了半张脸
    part(c, 'M-17-18C-18-32-10-40 0-40C10-40 18-32 17-18C16-10 9-6 0-6C-9-6-16-10-17-18Z', skin, { lw: 2, shade: 'M2-40C12-38 18-30 17-18C16-10 9-6 2-6Z', hi: 'M-12-28C-11-34-6-37-1-37.4C-6-35-9-32-10-26Z' });
    part(c, 'M-12-36C-9-43-4-44 0-39C4-44 9-43 12-36C6-39-6-39-12-36Z', '#5a4030', { lw: 1.5 });                                                                                  // 乱发
    if (beam) halo(c, 0, -24, 26, '255,70,50', .7);
    oval(c, 0, -24, 9.4, 8, '#fbf7ec', 1.8);
    oval(c, v.lx * 2, -24 + v.ly * 2, 4.6, 5, beam ? '#ff5a3a' : '#c8842a', 1.2); oval(c, v.lx * 2.6, -24 + v.ly * 2.6, 1.9, 2.8, INK); dot(c, v.lx * 2 - 1.6, -26 + v.ly * 2, 1.2, '#ffffff');
    line(c, 'M-11-34C-5-37 5-37 11-34', INK, 3);                                                                                                                                  // 一道横眉
    part(c, 'M-8-13C-3-10 3-10 8-13C6-8-6-8-8-13Z', '#4a1a14', { lw: 1.4 }); flat(c, 'M-6-12.4L-4.6-9.4L-3.2-12ZM6-12.4L4.6-9.4L3.2-12Z', '#fbf7ec');
    if (e.windup > 0) alert(c, -52);
  },
  // ===== 尼德霍格：从地洞里探出来的毒龙。只画露头的样子；钻在地下时渲染那边画一个移动的土包 =====
  nidhogg(c, e, v) {
    if (e.under) return;
    const bite = e.windup > 0 || e.lunge > 0, sway = Math.sin(v.t * .09) * 3, col = '#3f6a4a', belly = '#c9c08a';
    // 地洞和翻出来的土块
    oval(c, 0, 26, 30, 10, '#1c1612'); for (const [x, y, r] of [[-27, 26, 6], [-17, 33, 5.4], [-3, 35, 6], [12, 34, 5.6], [25, 28, 6.4], [31, 22, 4]]) dot(c, x, y, r, '#7a5a3a', 1.6);
    c.save(); c.translate(sway, 0);
    // 脖子：从洞里弯上来
    line(c, 'M2 26C10 12 8 0 0-8', INK, 26); line(c, 'M2 26C10 12 8 0 0-8', col, 22); line(c, 'M-4 24C2 12 0 2-6-6', belly, 8);
    line(c, 'M-8 18L-1 16M-7 10L0 8M-9 2L-2 0', '#a89a5a', 1.3);
    for (const [x, y, a] of [[13, 16, .5], [14, 6, .3], [10, -4, 0]]) sub(c, x, y, 1, () => part(c, 'M-3 3L0-6L3 3Z', dark(col, .25), { lw: 1.3 }), a + 1.1);            // 背鳍
    // 头
    for (const s of [-1, 1]) part(c, `M${s * 9}-22C${s * 14}-30 ${s * 20}-34 ${s * 24}-32C${s * 20}-28 ${s * 17}-24 ${s * 14}-18Z`, '#e8dcc0', { lw: 1.6, shade: `M${s * 14}-18L${s * 24}-32L${s * 16}-20Z`, shadeColor: '#b8a888' }); // 角
    part(c, 'M-17-12C-18-24-10-30 0-30C10-30 18-24 17-12C16-2 10 4 0 4C-10 4-16-2-17-12Z', col, { lw: 2, shade: 'M-18-8C-8 2 10 2 18-12L18 6L-18 6Z', hi: 'M-12-20C-10-25-5-27.6 0-28C-5-26-9-23-10-18Z' });
    strokeIn(c, 'M-17-12C-18-24-10-30 0-30C10-30 18-24 17-12C16-2 10 4 0 4C-10 4-16-2-17-12Z', 'M-6-26C-4-23-4-21-6-19M6-26C4-23 4-21 6-19M0-28L0-22', dark(col, .3), 1.2);
    if (bite) { part(c, 'M-11-4C-6 0 6 0 11-4C10 10 5 15 0 15C-5 15-10 10-11-4Z', '#5a120e', { lw: 1.8 }); flat(c, 'M-9-3L-7 4L-5-2ZM9-3L7 4L5-2ZM-3-1.6L-2 3L-1-1.4ZM3-1.6L2 3L1-1.4Z', '#fbf7ec'); line(c, 'M0 6C0 12 2 16 4 18M0 10C-1 14-3 17-5 18', '#d8452f', 1.6); }
    else { part(c, 'M-10-4C-5-1 5-1 10-4C8 3-8 3-10-4Z', '#2a3a2a', { lw: 1.5 }); flat(c, 'M-8-3.4L-6.6 1L-5.2-2.8ZM8-3.4L6.6 1L5.2-2.8Z', '#fbf7ec'); }
    dot(c, -3, -8, 1.1, INK); dot(c, 3, -8, 1.1, INK);                                                                                                                             // 鼻孔
    for (const s of [-1, 1]) { halo(c, s * 8 + v.lx, -16 + v.ly, 6, '255,220,80', .5); oval(c, s * 8 + v.lx, -16 + v.ly, 3.6, 3, '#ffd65a', 1.3); oval(c, s * 8 + v.lx * 1.5, -16 + v.ly * 1.4, 1, 2.6, INK); }
    line(c, 'M-13-22L-4-18M13-22L4-18', INK, 2.2);
    c.restore();
    if (e.windup > 0) alert(c, -44);
  },
  // ===== 息壤：一团自己会长的黄土，头上冒着草芽。要砸地时先往下一蹲、鼓起来 =====
  xirang(c, e, v) {
    const squat = e.slam > 0 ? Math.min(1, (42 - e.slam) / 12) * (e.slam > 6 ? 1 : e.slam / 6) : 0, col = ['#a8834a', '#b08a52', '#b8925a'][e.gen || 0];
    c.save(); c.translate(0, 34); c.scale(1 + squat * .16, 1 - squat * .2); c.translate(0, -34);
    const BODY = 'M-30 22C-36 6-28-12-16-18C-10-30 8-32 16-20C28-16 36 0 31 20C28 32-26 34-30 22Z';
    part(c, BODY, col, { lw: 2.2, shade: 'M-34 16C-14 30 18 28 34 6L34 36L-34 36Z', hi: 'M-22-6C-18-14-10-19-2-20C-10-17-16-11-18-3Z' });
    strokeIn(c, BODY, 'M-22 8C-16 4-12 10-6 6M8 14C14 10 18 16 24 12M-14 22C-8 18-2 24 4 20M12-8C16-11 20-7 24-9', dark(col, .28), 1.4);                                     // 土层的纹
    for (const [x, y, r] of [[-20, -2, 2.4], [18, 2, 2], [4, 26, 2.2], [-8, 16, 1.6], [24, 20, 1.8]]) dot(c, x, y, r, '#6a5030', .9);                                        // 嵌着的石子
    for (const [x, y, a] of [[-10, -22, -.3], [2, -27, 0], [12, -22, .35]]) sub(c, x, y, 1, () => { line(c, 'M0 2C0-3-1-6-3-9', INK, 3); line(c, 'M0 2C0-3-1-6-3-9', '#5a9a4a', 1.5); part(c, 'M-3-9C-7-11-8-14-6-16C-3-14-2-12-3-9Z', '#6ab85a', { lw: 1.1 }); }, a + Math.sin(v.t * .08 + x) * .1); // 草芽
    for (const s of [-1, 1]) { oval(c, s * 10 + v.lx, -2 + v.ly, 5, 5.6, '#2a1c10', 1.4); dot(c, s * 10 + v.lx * 1.6, -2 + v.ly * 1.5, 2, '#ffd65a'); }
    line(c, e.slam > 0 ? 'M-8 12C-4 8 4 8 8 12' : 'M-9 10L-4 13L0 10L4 13L9 10', INK, 2.2);
    c.restore();
    if (e.slam > 0) alert(c, -44);
  },
  // ===== 罗睺：只有一颗头的魔星，背后一轮被咬掉一口的黑日。宝珠画在 bossExtras 里 =====
  rahu(c, e, v) {
    const bob = Math.sin(v.t * .07) * 2, dazed = e.exposed, glow = e.windup > 0;
    // 黑日：一圈日冕，缺一口
    c.save(); c.translate(0, -4); c.rotate(v.t * .01);
    burstPath(c, 0, 0, 44, 14, .8, 0, 3); c.fillStyle = K.flash ? '#fff' : (glow ? '#ffb040' : '#e8842a'); c.fill(); c.strokeStyle = INK; c.lineWidth = 2; c.lineJoin = 'round'; c.stroke();
    c.restore();
    part(c, 'M-33-4A33 33 0 1 0 33-4A33 33 0 1 0-33-4Z', '#1a1426', { lw: 2, hi: 'M-24-16C-20-26-10-33 0-34C-10-30-17-23-19-13Z', hiColor: '#3a2f52' });
    oval(c, 24, -22, 11, 9, '#e8842a', 1.6, .5);                                                                                                                                  // 咬掉的那一口透出日冕
    c.translate(0, bob);
    // 头：靛青的脸，火焰似的须发，三只眼，满嘴獠牙
    for (let k = 0; k < 7; k++) { const a = Math.PI * (1.1 + k * .133), x = Math.cos(a) * 20, y = -6 + Math.sin(a) * 20, f = Math.sin(v.t * .2 + k) * 2; part(c, `M${x - 5} ${y + 4}C${x - 6} ${y - 4} ${x - 2} ${y - 8} ${x + f * .5} ${y - 14 - f}C${x + 3} ${y - 8} ${x + 6} ${y - 4} ${x + 5} ${y + 4}Z`, k % 2 ? '#d8452f' : '#f08a2a', { lw: 1.5 }); }
    part(c, 'M-21-4C-22-18-12-25 0-25C12-25 22-18 21-4C20 10 12 19 0 19C-12 19-20 10-21-4Z', '#3a3a8a', { lw: 2, shade: 'M-22 0C-10 14 12 14 22-4L22 21L-22 21Z', hi: 'M-15-12C-12-19-6-22 0-22.4C-6-20-11-16-12-9Z' });
    for (const s of [-1, 1]) part(c, `M${s * 20}-8C${s * 27}-10 ${s * 28}-2 ${s * 24} 4C${s * 22} 2 ${s * 21}-2 ${s * 20}-4Z`, '#3a3a8a', { lw: 1.6 });                        // 耳朵
    oval(c, 0, -15, 2.6, 3.8, '#ffd65a', 1.2); oval(c, 0, -15, .9, 2.6, INK);                                                                                                    // 额上的竖眼
    if (dazed) { line(c, 'M-12-6L-6-2M-12-2L-6-6M12-6L6-2M12-2L6-6', INK, 2); stars(c, -32, 16, v.t); }                                                                          // 宝珠不在身边：晕头转向
    else eyes(c, 0, -4, 9, [v.lx, v.ly], { white: true, angry: true, rx: 2, ry: 2.8, color: '#a3261e' });
    part(c, 'M-12 5C-6 9 6 9 12 5C11 15 6 18 0 18C-6 18-11 15-12 5Z', '#5a120e', { lw: 1.8 });
    flat(c, 'M-10 6L-8 13L-6 7ZM10 6L8 13L6 7ZM-4 7.4L-3 11L-2 7.6ZM4 7.4L3 11L2 7.6Z', '#fbf7ec'); line(c, 'M-10 6L-8 13L-6 7M10 6L8 13L6 7', INK, .9);
    if (glow) alert(c, -40);
  },
  // ===== 饕餮：青铜器上那张兽面。吸气时嘴张到最大；撑着了就鼓成一个球、两眼打转 =====
  taotie(c, e, v) {
    const open = e.inhale ? 1 : e.windup > 0 ? .5 : e.state === 2 ? .7 : 0, fat = e.weak ? 1 : 0, br = '#5a8a6a', dk = '#2f5a44', gold = '#e8c05a';
    c.save(); c.translate(0, 34); c.scale(1 + fat * .12 + Math.sin(v.t * .3) * .02 * fat, 1 + fat * .06); c.translate(0, -34);
    for (const s of [-1, 1]) part(c, `M${s * 14} 24C${s * 13} 31 ${s * 24} 32 ${s * 27} 35C${s * 29} 38 ${s * 11} 38 ${s * 10} 35Z`, dk, { lw: 1.8 });                           // 爪
    for (const s of [-1, 1]) { line(c, `M${s * 18}-18C${s * 26}-30 ${s * 38}-28 ${s * 36}-18C${s * 35}-12 ${s * 28}-12 ${s * 29}-18`, INK, 8.4); line(c, `M${s * 18}-18C${s * 26}-30 ${s * 38}-28 ${s * 36}-18C${s * 35}-12 ${s * 28}-12 ${s * 29}-18`, gold, 5); } // 卷角
    const FACE = 'M-31 4C-34-14-22-26 0-26C22-26 34-14 31 4C30 22 18 32 0 32C-18 32-30 22-31 4Z';
    part(c, FACE, br, { lw: 2.2, shade: 'M-34 8C-16 26 18 26 34 0L34 34L-34 34Z', shadeColor: dk, hi: 'M-22-10C-18-18-9-22 0-22.6C-9-20-16-14-18-6Z', hiColor: '#8ab89a' });
    strokeIn(c, FACE, 'M-26-6C-22-10-18-10-16-6C-18-2-22-2-24-5M26-6C22-10 18-10 16-6C18-2 22-2 24-5M-6-22L-6-16L-2-16L-2-20M6-22L6-16L2-16L2-20M-28 12L-22 12L-22 18M28 12L22 12L22 18', gold, 1.5); // 回纹
    for (const s of [-1, 1]) { // 凸出来的圆眼
      oval(c, s * 12, -8, 7.4, 7, '#fbf7ec', 1.8);
      if (fat) { c.save(); c.translate(s * 12, -8); c.rotate(v.t * .3 * s); line(c, 'M-3 0C-3-3 3-3 3 0C3 2-1 2-1 0', INK, 1.5); c.restore(); }
      else { oval(c, s * 12 + v.lx * 1.6, -8 + v.ly * 1.6, 3.2, 3.6, '#a3261e', 1); dot(c, s * 12 + v.lx * 2, -8 + v.ly * 2, 1.4, INK); }
      line(c, `M${s * 4}-17L${s * 20}-14`, INK, 3);
    }
    part(c, 'M-5 0C-5-3 5-3 5 0C5 3 2 4 0 4C-2 4-5 3-5 0Z', dk, { lw: 1.4 });
    // 嘴：open 越大张得越开
    const h = 5 + open * 17;
    if (e.inhale) halo(c, 0, 14, 22, '20,10,10', .5);
    part(c, `M-20 8C-10 ${12 - open * 2} 10 ${12 - open * 2} 20 8C19 ${8 + h} 10 ${10 + h} 0 ${10 + h}C-10 ${10 + h} -19 ${8 + h} -20 8Z`, '#3a0f0c', { lw: 2 });
    for (const x of [-15, -9, -3, 3, 9, 15]) part(c, `M${x - 2.6} ${9 + Math.abs(x) * .04}L${x} ${15 + open * 2}L${x + 2.6} ${9 + Math.abs(x) * .04}Z`, '#fbf7ec', { lw: 1 });
    if (open > .3) for (const x of [-12, -4, 4, 12]) part(c, `M${x - 2.4} ${9 + h}L${x} ${4 + h - open * 2}L${x + 2.4} ${9 + h}Z`, '#fbf7ec', { lw: 1 });
    c.restore();
    if (fat) stars(c, -38, 18, v.t);
    if (e.windup > 0) alert(c, -42);
  },
};

// 画在场景坐标里的那些：dustUnder（地下的土包）、cyclops 的预警线和光束、rahu 的宝珠、taotie 的气流。
// behind = true 时画该压在 Boss 身后的，false 画该盖在身前的
export function bossExtras(c, e, tick, behind) {
  const id = e.bossId;
  if (id === 'nidhogg' && e.under && behind) { // 土包：一道隆起的土，往前拱，后面留一串碎土
    const r = e.r;
    for (let k = 3; k >= 1; k--) dot(c, e.x - (e.vx || 0) * k * 5 + Math.sin(k * 2.1) * 6, e.y + r * .5 + Math.cos(k * 3.3) * 3, 3.4 - k * .6, '#6a5030', 1.2);
    ground(c, e.x, e.y + r * .7, r * 1.1, .3);
    c.save(); c.translate(e.x, e.y + r * .5 + Math.sin(tick * .5) * 1.2);
    part(c, 'M-26 8C-24-4-12-12 0-12C12-12 24-4 26 8C14 12-14 12-26 8Z', '#8a6a44', { lw: 2, shade: 'M0-12C12-12 24-4 26 8L0 12Z', shadeColor: '#5a4028', hi: 'M-16-2C-12-7-6-9-1-9.4C-6-8-11-5-13 0Z', hiColor: '#b89a6a' });
    line(c, 'M-10 2L-6-3L-2 3L4-4L8 2', '#3a2a18', 1.6);
    for (const [x, y] of [[-20, 10], [-6, 13], [10, 12], [22, 9]]) dot(c, x, y, 3, '#7a5a3a', 1.3);
    c.restore();
  }
  if (id === 'cyclops' && !behind) {
    const ox = e.x, oy = e.y - e.r * .3;
    if (e.windup > 0 && e.beamA != null) { // 预警：光束起始的那条线，加一道弧和箭头指着要扫的方向
      const a0 = e.beamA, dir = e.sweepDir || 1, bl = .4 + .4 * Math.sin(tick * .5);
      c.save(); c.setLineDash([12, 9]); c.lineCap = 'round'; c.strokeStyle = `rgba(255,90,74,${bl})`; c.lineWidth = 2.6; c.beginPath(); c.moveTo(ox, oy); c.lineTo(ox + Math.cos(a0) * 900, oy + Math.sin(a0) * 900); c.stroke(); c.setLineDash([]);
      c.beginPath(); c.arc(ox, oy, 120, a0, a0 + dir * 1.0, dir < 0); c.strokeStyle = INK; c.lineWidth = 5.4; c.stroke(); c.strokeStyle = '#ff6a4a'; c.lineWidth = 2.8; c.stroke();
      const a1 = a0 + dir * 1.0; c.translate(ox + Math.cos(a1) * 120, oy + Math.sin(a1) * 120); c.rotate(a1 + dir * Math.PI / 2); part(c, 'M9 0L-5-7L-2 0L-5 7Z', '#ff6a4a', { lw: 1.6 });
      c.restore();
    } else if (e.beamL > 0) { // 光束：红、橙、白三层，打在石头或墙上迸一枚爆星
      const ux = Math.cos(e.beamA), uy = Math.sin(e.beamA), ex = ox + ux * e.beamL, ey = oy + uy * e.beamL, w = 9 + Math.sin(tick * .9) * 1.4;
      c.lineCap = 'round';
      for (const [k, col] of [[1.9, INK], [1.5, '#e2532a'], [.95, '#ffb040'], [.4, '#fffbe8']]) { c.beginPath(); c.moveTo(ox, oy); c.lineTo(ex, ey); c.strokeStyle = col; c.lineWidth = w * k; c.stroke(); }
      halo(c, ex, ey, 30, '255,200,120', .7);
      burstPath(c, ex, ey, 16, 8, .5, tick * .4, 2); c.fillStyle = '#ffb040'; c.fill(); c.strokeStyle = INK; c.lineWidth = 1.5; c.lineJoin = 'round'; c.stroke();
      burstPath(c, ex, ey, 8, 7, .5, -tick * .3, 5); c.fillStyle = '#fffbe8'; c.fill();
    }
  }
  if (id === 'rahu' && e.orbs) { // 宝珠：在他身后半圈的先画，身前半圈的后画
    const hot = e.windup > 0 && tick % 6 < 3;
    for (const o of e.orbs) {
      if ((o.y < e.y) !== behind) continue;
      if (e.exposed) { c.strokeStyle = 'rgba(180,140,255,.35)'; c.lineWidth = 1.4; c.setLineDash([3, 6]); c.beginPath(); c.moveTo(e.x, e.y); c.lineTo(o.x, o.y); c.stroke(); c.setLineDash([]); }
      ground(c, o.x, o.y + 16, 9, .25); halo(c, o.x, o.y, 20, hot ? '255,240,180' : '170,120,255', .5);
      c.save(); c.translate(o.x, o.y);
      part(c, 'M-12 0A12 12 0 1 0 12 0A12 12 0 1 0-12 0Z', hot ? '#fff1b8' : '#7a4ac9', { lw: 1.9, shade: 'M-13 3C-5 11 7 9 13-3L13 14L-13 14Z', shadeColor: hot ? '#e8a83a' : '#3f2478', hi: 'M-8-3C-7-7.6-3.6-9.6 0-10C-3.6-8.4-6-6-6.6-2Z', hiColor: '#ffffff' });
      c.rotate(tick * .1); line(c, 'M-6 0C-3-4 3-4 6 0C3 4-3 4-6 0', hot ? '#a8641a' : '#d6c4ff', 1.2);
      c.restore();
    }
  }
  if (id === 'taotie' && e.inhale && behind) { // 吸气：一圈圈往嘴里收的气流线
    c.save(); c.translate(e.x, e.y + e.r * .3); c.lineCap = 'round';
    for (let k = 0; k < 14; k++) {
      const u = ((tick * .035 + k / 14) % 1), a = k * 2.4 + u * 2.2, r0 = 230 * (1 - u) + 24, r1 = r0 - 34;
      c.beginPath(); c.moveTo(Math.cos(a) * r0, Math.sin(a) * r0 * .8); c.quadraticCurveTo(Math.cos(a + .25) * (r0 + r1) / 2, Math.sin(a + .25) * (r0 + r1) / 2 * .8, Math.cos(a + .4) * r1, Math.sin(a + .4) * r1 * .8);
      c.strokeStyle = `rgba(28,22,18,${.5 * u + .1})`; c.lineWidth = 3.6; c.stroke(); c.strokeStyle = `rgba(240,236,220,${.75 * u + .15})`; c.lineWidth = 1.6; c.stroke();
    }
    c.restore();
  }
}
