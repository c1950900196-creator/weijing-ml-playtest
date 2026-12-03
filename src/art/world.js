// 场景：地砖、围墙、石头、门、台座、下行口、地刺。
// 每个界域一套：地砖上刻的纹样、房间四边的饰带、上墙的装饰物都不一样。颜色来自 render.js 里的主题表 T。
import { K, INK, P, part, flat, inside, strokeIn, line, dot, oval, ground, halo, dark, lite, mix } from './kit.js';

const TILE = 48, COLS = 15, ROWS = 9, RW = COLS * TILE, RH = ROWS * TILE;

// ---------- 地砖上刻的纹样：每个界域三种，画在一格 48×48 的正中（原点 = 格子中心）----------
const MOTIF = {
  greek: ['M-10-10L10-10L10 10L-10 10L-10-4L4-4L4 4L-4 4', 'M-11 6C-6-2-2-8 0-12C2-8 6-2 11 6M-7 3L-3-1M7 3L3-1M-4-3L0-6M4-3L0-6', 'M-9 0A9 9 0 1 0 9 0A9 9 0 1 0-9 0M-5 0A5 5 0 1 0 5 0A5 5 0 1 0-5 0'],
  egypt: ['M0-2L0 12M-6 2L6 2M0-2C-5-4-5-12 0-12C5-12 5-4 0-2', 'M-12 0C-6-7 6-7 12 0C6 6-6 6-12 0M-3 0A3 3 0 1 0 3 0A3 3 0 1 0-3 0M0 6L-3 12M4 5L8 10', 'M0 10L0-2M0-2C-4-4-8-8-9-12C-5-10-2-7 0-2C2-7 5-10 9-12C8-8 4-4 0-2M-8 10L8 10'],
  norse: ['M-4-12L-4 12M-4-8L6-12M-4 0L6-4', 'M-6-12L-6 12M-6-12L6 0L-6 12', 'M0-12L0 12M-7-5L7 5M-7 5L7-5'],
  naraka: ['M0-11C3-7 3-3 0 0C-3-3-3-7 0-11M0 0C7-4 11-2 12 2C7 3 3 3 0 0M0 0C-7-4-11-2-12 2C-7 3-3 3 0 0M0 0C4 5 3 9 0 12C-3 9-4 5 0 0', 'M-10 8C-6 0-6-6-2-12C-1-6 3-4 2 2C5 0 6-4 8-6C10 2 8 8 2 10C-2 11-7 11-10 8', 'M-10 0A10 10 0 1 0 10 0A10 10 0 1 0-10 0M0-10L0 10M-10 0L10 0M-7-7L7 7M-7 7L7-7'],
  yomi: ['M-12 6A6 6 0 0 1 0 6A6 6 0 0 1 12 6M-6 0A6 6 0 0 1 6 0M-12-6A6 6 0 0 1 0-6A6 6 0 0 1 12-6', 'M0-10A10 10 0 1 0 0 10A5 5 0 1 1 0 0A5 5 0 1 0 0-10', 'M-10 10L-10-6M10 10L10-6M-13-6L13-6M-12-10L12-10M-8-2L8-2'],
  buzhou: ['M-11 4C-11-4-3-6-3 0C-3 4-8 4-7 0M0 6C0-6 12-8 12 0C12 6 4 6 5 0M-11 9L12 9', 'M-10-8L-10 8L-4 8L-4-2L4-2L4 8L10 8L10-8M-10-8L-6-11M10-8L6-11M-2 3A2 2 0 1 0 2 3', 'M0-12L3-4L11-4L5 1L7 9L0 4L-7 9L-5 1L-11-4L-3-4Z'],
  mictlan: ['M-12 8L-12-8L-4-8L-4 0L4 0L4-8L12-8M-12 8L12 8', 'M-9 0A9 9 0 1 0 9 0A9 9 0 1 0-9 0M-4 0A4 4 0 1 0 4 0M0-13L0-9M0 9L0 13M-13 0L-9 0M9 0L13 0', 'M-10 10L-10 4L-5 4L-5-2L0-2L0-8L5-8L5-2L10-2L10 10Z'],
  kur: ['M-10-8L-2-8L-6-2ZM2-8L10-8L6-2ZM-6 2L-6 10M6 2L6 10M-2 0L2 0', 'M0-4A4 4 0 1 0 0 4A4 4 0 1 0 0-4M0-12L2-5L0-4L-2-5ZM0 12L2 5L0 4L-2 5ZM-12 0L-5 2L-4 0L-5-2ZM12 0L5 2L4 0L5-2Z', 'M-12 10L-12 4L-7 4L-7-2L-2-2L-2-8L2-8L2-2L7-2L7 4L12 4L12 10Z'],
  sumeru: ['M-10 0A10 10 0 1 0 10 0A10 10 0 1 0-10 0M-3 0A3 3 0 1 0 3 0M0-10L0-3M0 3L0 10M-10 0L-3 0M3 0L10 0M-7-7L-2-2M2 2L7 7M-7 7L-2 2M2-2L7-7', 'M0-12C4-6 4-2 0 2C-4-2-4-6 0-12M0 2C6-2 11 0 12 5C7 6 3 5 0 2M0 2C-6-2-11 0-12 5C-7 6-3 5 0 2M-9 10L9 10', 'M-8-10L8-10L8-4L0-4L0 4L8 4L8 10L-8 10L-8 4L-2 4M-8-4L-8-10'],
  hongmeng: ['M0 0C4-4 10-2 10 4C10 10 0 12-6 8C-12 4-12-8-2-11C6-13 13-8 13 0', 'M-11-6C-5-10 5-2 11-6M-11 0C-5-4 5 4 11 0M-11 6C-5 2 5 10 11 6', 'M0-10A10 10 0 1 0 0 10A5 5 0 1 1 0 0A5 5 0 1 0 0-10M0-6A1 1 0 1 0 0-4M0 4A1 1 0 1 0 0 6'],
  butian: ['M-12 4C-12-2-6-2-6 2C-6-6 6-6 6 2C6-2 12-2 12 4L-12 4', 'M-9-3L0-11L9-3L5 9L-5 9Z', 'M-12 0C-8-6-4 6 0 0C4-6 8 6 12 0M-12 7C-8 1-4 13 0 7C4 1 8 13 12 7'],
  void: ['M0-11L2-2L11 0L2 2L0 11L-2 2L-11 0L-2-2Z', 'M-10-8L-2-3L4-9L10 2L1 9L-8 4ZM-10-8A1.4 1.4 0 1 0-10-7.9M4-9A1.4 1.4 0 1 0 4-8.9M10 2A1.4 1.4 0 1 0 10 2.1M1 9A1.4 1.4 0 1 0 1 9.1', 'M-9 0A9 9 0 1 0 9 0A9 9 0 1 0-9 0M-9 0C-4-5 4-5 9 0M-14 3C-6 9 6 9 14-3'],
};
// 房间四边的饰带：一个重复单元（宽 24，高 12，原点在左上）
const BAND = {
  greek: 'M2 10L2 2L20 2L20 8L8 8L8 5L14 5', egypt: 'M2 10L12 2L22 10M7 10L12 6L17 10', norse: 'M0 6C4 0 8 0 12 6C16 12 20 12 24 6M0 6C4 12 8 12 12 6C16 0 20 0 24 6',
  naraka: 'M2 10C4 4 8 6 8 2C12 5 12 8 12 10M14 10C16 6 19 7 19 4C22 6 22 9 22 10', yomi: 'M0 10A6 6 0 0 1 12 10A6 6 0 0 1 24 10M6 10A3 3 0 0 1 12 10M18 10A3 3 0 0 1 24 10', buzhou: 'M2 9L2 3L10 3L10 7L6 7M14 9L14 3L22 3L22 7L18 7',
  mictlan: 'M0 10L4 10L4 6L8 6L8 2L16 2L16 6L20 6L20 10L24 10', kur: 'M2 10L7 2L12 10M12 10L17 2L22 10M7 10L7 7M17 10L17 7', sumeru: 'M0 10C4 10 6 4 12 2C18 4 20 10 24 10M12 2L12 10M6 8L8 10M18 8L16 10',
  hongmeng: 'M0 8C6 2 10 10 14 6C18 2 20 6 24 4', butian: 'M0 9C3 3 7 3 9 7C11 3 15 3 17 7C19 4 22 4 24 7', void: 'M12 1L13.6 5L18 6L13.6 7L12 11L10.4 7L6 6L10.4 5ZM2 9A.8.8 0 1 0 2 9.1M22 3A.8.8 0 1 0 22 3.1',
};
const CRACKS = ['M-20-6L-10-2L-6 6L4 8L10 16', 'M-14 14L-6 6L2 8L8 0L18-4', 'M-4-20L0-10L-6-2L-2 8', 'M6-18L10-8L4-2M10-8L18-6'];

export function buildGround(x, T, R) {
  const tone = [T.floor, T.alt, mix(T.floor, T.alt, .5), dark(T.alt, .06), lite(T.floor, .05)], motifs = MOTIF[T.key] || MOTIF.greek;
  const eng = T.dark ? 'rgba(0,0,0,.34)' : 'rgba(60,40,20,.28)', engHi = T.dark ? 'rgba(255,255,255,.1)' : 'rgba(255,255,255,.4)';
  for (let r = 0; r < ROWS; r++) for (let c = 0; c < COLS; c++) {
    const px = c * TILE, py = r * TILE;
    x.fillStyle = tone[((r + c) % 2 ? 1 : 0) + (R() < .3 ? 2 + ((R() * 3) | 0) : 0)] || tone[(r + c) % 2]; x.fillRect(px, py, TILE, TILE);
    // 石板的倒角：左上亮、右下暗
    x.fillStyle = 'rgba(255,255,255,.07)'; x.fillRect(px + 2, py + 2, TILE - 4, 2); x.fillRect(px + 2, py + 2, 2, TILE - 4);
    x.fillStyle = 'rgba(0,0,0,.16)'; x.fillRect(px + 2, py + TILE - 4, TILE - 4, 2); x.fillRect(px + TILE - 4, py + 2, 2, TILE - 4);
    x.save(); x.translate(px + TILE / 2, py + TILE / 2);
    const edge = r === 0 || r === ROWS - 1 || c === 0 || c === COLS - 1;
    if (!edge && R() < .075) { const d = motifs[(R() * motifs.length) | 0]; x.translate(.8, .8); line(x, d, engHi, 1.6); x.translate(-.8, -.8); line(x, d, eng, 1.6); } // 刻纹：一道暗线，右下错开一道亮线，看着像凿进去的
    else if (R() < .08) { x.rotate(((R() * 4) | 0) * Math.PI / 2); line(x, CRACKS[(R() * CRACKS.length) | 0], 'rgba(0,0,0,.3)', 1.1); }
    else if (R() < .05) { for (let k = 0; k < 3; k++) { const qx = (R() - .5) * 30, qy = (R() - .5) * 30, s = 1 + R() * 1.6; oval(x, qx, qy, s * 1.6, s, 'rgba(0,0,0,.2)'); oval(x, qx - .5, qy - .6, s * 1.2, s * .6, 'rgba(255,255,255,.1)'); } }
    x.restore();
  }
  x.strokeStyle = T.grout; x.lineWidth = 2; x.beginPath();
  for (let c = 1; c < COLS; c++) { x.moveTo(c * TILE, 0); x.lineTo(c * TILE, RH); } for (let r = 1; r < ROWS; r++) { x.moveTo(0, r * TILE); x.lineTo(RW, r * TILE); } x.stroke();
  // 四边的饰带
  const band = BAND[T.key] || BAND.greek, bc = T.dark ? `${T.trim}` : dark(T.floor, .45);
  x.save(); x.globalAlpha = T.dark ? .42 : .55;
  for (let px = 12; px < RW - 30; px += 24) { for (const py of [5, RH - 17]) { x.save(); x.translate(px, py); line(x, band, bc, 1.6); x.restore(); } }
  for (let py = 30; py < RH - 44; py += 24) { for (const [px, rot] of [[17, Math.PI / 2], [RW - 17, -Math.PI / 2]]) { x.save(); x.translate(px, py + (rot > 0 ? 0 : 24)); x.rotate(rot); line(x, band, bc, 1.6); x.restore(); } }
  x.restore();
  // 界域特有的地面气氛
  if (T.key === 'norse') for (let i = 0; i < 22; i++) { const px = R() * RW, py = R() * RH, r = 18 + R() * 46, g = x.createRadialGradient(px, py, 0, px, py, r); g.addColorStop(0, 'rgba(255,255,255,.36)'); g.addColorStop(1, 'rgba(255,255,255,0)'); x.fillStyle = g; x.fillRect(px - r, py - r, r * 2, r * 2); }
  if (T.key === 'naraka' || T.key === 'hongmeng' || T.key === 'butian') { const glow = T.key === 'naraka' ? ['255,140,50', '255,230,150'] : T.key === 'hongmeng' ? ['255,220,150', '255,250,220'] : ['160,220,255', '255,255,255'];
    for (let i = 0; i < 11; i++) { let px = R() * RW, py = R() * RH, d = `M${px} ${py}`; for (let k = 0; k < 5; k++) { px += (R() - .5) * 54; py += (R() - .5) * 54; d += `L${px} ${py}`; } line(x, d, `rgba(${glow[0]},.5)`, 2.6); line(x, d, `rgba(${glow[1]},.55)`, 1); } }
  if (T.key === 'egypt' || T.key === 'sumeru') for (let i = 0; i < 700; i++) { x.fillStyle = `rgba(255,240,190,${R() * .22})`; x.fillRect(R() * RW, R() * RH, 2, 1); }
  if (T.key === 'void' || T.key === 'hongmeng') { for (let i = 0; i < 7; i++) { const px = R() * RW, py = R() * RH, r = 60 + R() * 110, g = x.createRadialGradient(px, py, 0, px, py, r); g.addColorStop(0, `rgba(${R() < .5 ? '143,123,255' : '210,90,200'},.2)`); g.addColorStop(1, 'rgba(0,0,0,0)'); x.fillStyle = g; x.fillRect(px - r, py - r, r * 2, r * 2); }
    for (let i = 0; i < 220; i++) { x.fillStyle = `rgba(255,255,255,${.2 + R() * .7})`; const s = R() < .1 ? 2 : 1; x.fillRect(R() * RW, R() * RH, s, s); } }
  if (T.key === 'kur' || T.key === 'yomi') for (let i = 0; i < 9; i++) { const px = R() * RW, py = R() * RH; oval(x, px, py, 20 + R() * 26, 8 + R() * 8, T.key === 'kur' ? 'rgba(20,50,90,.22)' : 'rgba(40,10,50,.22)'); }
  if (T.key === 'buzhou' || T.key === 'mictlan') for (let i = 0; i < 26; i++) { const px = R() * RW, py = R() * RH; x.save(); x.translate(px, py); x.rotate(R() * 6); const col = T.key === 'buzhou' ? '#5a7a4a' : '#6a8a3a'; line(x, 'M0 0C1-3 0-6 2-8M0 0C-2-3-2-5-4-6M0 0C3-1 5-3 7-3', col, 1.2); x.restore(); } // 砖缝里的草
  for (const [gx0, gy0, gx1, gy1] of [[0, 0, 0, 38], [0, RH, 0, RH - 38], [0, 0, 38, 0], [RW, 0, RW - 38, 0]]) { const g = x.createLinearGradient(gx0, gy0, gx1, gy1); g.addColorStop(0, 'rgba(0,0,0,.4)'); g.addColorStop(1, 'rgba(0,0,0,0)'); x.fillStyle = g; x.fillRect(0, 0, RW, RH); } // 墙根的阴影
}

// ---------- 上墙的装饰：每个界域一种，画在 48 宽的一格里（原点 = 这一格的底边中点，y 向上为负）----------
const DECOR = {
  greek(x, T, R) { // 带凹槽的石柱
    part(x, 'M-13-6L13-6L13 0L-13 0Z', '#c9d2dc', { lw: 1.5 }); part(x, 'M-9-38L9-38L9-6L-9-6Z', '#dfe6ec', { lw: 1.5, shade: 'M3-38L10-38L10-6L3-6Z', shadeColor: '#aab4c0' }); line(x, 'M-5-37L-5-7M-1-37L-1-7M3-37L3-7', '#8a96a4', 1);
    part(x, 'M-14-44L14-44L11-38L-11-38Z', '#dfe6ec', { lw: 1.5 }); line(x, 'M-11-41.4C-13-41.4-13-44-10-44M11-41.4C13-41.4 13-44 10-44', INK, 1.1); },
  egypt(x, T, R) { // 莲花柱 + 圣书字
    part(x, 'M-8-34L8-34L8 0L-8 0Z', '#e0c48a', { lw: 1.5, shade: 'M3-34L9-34L9 0L3 0Z', shadeColor: '#b8975a' }); for (const [y, c] of [[-30, '#2f9a9a'], [-25, '#d8452f'], [-4, '#2f9a9a']]) { flat(x, `M-8 ${y}L8 ${y}L8 ${y + 3}L-8 ${y + 3}Z`, c); }
    const g = [['M-3-20L3-20M0-20L0-10M-3-14L3-14'], ['M-4-16C-2-19 2-19 4-16C2-13-2-13-4-16M0-16A1 1 0 1 0 0-15.9'], ['M0-21L4-10L-4-10Z']][(R() * 3) | 0][0]; line(x, g, '#6a4a1c', 1.3);
    part(x, 'M-8-34C-14-36-16-42-14-46C-9-44-5-44 0-46C5-44 9-44 14-46C16-42 14-36 8-34Z', '#2f9a9a', { lw: 1.5, shade: 'M0-46L16-46L16-34L0-34Z', shadeColor: '#e8c05a' }); line(x, 'M-8-36L-6-44M0-35L0-45M8-36L6-44', INK, 1); },
  norse(x, T, R) { // 雕着结绳纹的木柱，挂一面圆盾，檐下垂着冰凌
    part(x, 'M-7-44L7-44L7 0L-7 0Z', '#6a4e36', { lw: 1.5, shade: 'M2-44L8-44L8 0L2 0Z', shadeColor: '#4a3424' }); line(x, 'M-4-40C4-36-4-32 4-28C-4-24 4-20-4-16M4-40C-4-36 4-32-4-28', '#c9a878', 1.2);
    dot(x, 0, -12, 9, '#8a3a2a', 1.5); dot(x, 0, -12, 3, '#c9d2dc', 1.1); line(x, 'M-9-12L9-12M0-21L0-3', '#e8c05a', 1.2);
    for (const k of [-16, -11, 12, 17]) part(x, `M${k - 2.2}-46L${k} ${-38 - R() * 6}L${k + 2.2}-46Z`, '#eaf7fd', { lw: 1.1 }); },
  naraka(x, T, R) { // 火盆
    for (const s of [-1, 1]) line(x, `M${s * 5}-12L${s * 9} 0`, INK, 3.6); for (const s of [-1, 1]) line(x, `M${s * 5}-12L${s * 9} 0`, '#8a6a2f', 1.8);
    part(x, 'M-13-20C-13-10 13-10 13-20Z', '#3a2a22', { lw: 1.6, shade: 'M0-20L14-20L14-10L0-10Z' }); line(x, 'M-13-20L13-20', '#e8c05a', 2);
    part(x, 'M-9-20C-13-28-7-34-4-42C-2-36 2-34 2-30C4-34 4-38 7-41C9-34 12-28 9-20Z', '#d8452f', { lw: 1.5 }); flat(x, 'M-5-20C-7-26-3-30-2-35C0-31 2-29 2-26C4-28 4-30 5-32C6-28 7-24 5-20Z', '#f2a23a'); flat(x, 'M-2-20C-3-24-1-26 0-29C1-26 2-24 2-20Z', '#ffe7a0'); },
  yomi(x, T, R) { // 朱红的鸟居柱 + 注连绳上垂下的纸垂
    part(x, 'M-5-40L5-40L6 0L-6 0Z', '#b8322a', { lw: 1.5, shade: 'M1-40L6-40L7 0L2 0Z', shadeColor: '#7a1c18' }); part(x, 'M-7-6L7-6L7 0L-7 0Z', '#16130f', { lw: 1.3 });
    part(x, 'M-22-46C-10-43 10-43 22-46L22-41C10-38-10-38-22-41Z', '#b8322a', { lw: 1.5 }); part(x, 'M-20-36L20-36L20-33L-20-33Z', '#b8322a', { lw: 1.3 });
    line(x, 'M-22-30C-10-26 10-26 22-30', '#e6d8a8', 2.4); for (const k of [-14, 0, 14]) part(x, `M${k - 2}-28L${k + 2}-28L${k + 1}-24L${k + 3}-24L${k + 1}-18L${k - 3}-18L${k - 1}-22L${k - 3}-22Z`, '#f6f1e4', { lw: 1 }); },
  buzhou(x, T, R) { // 青铜鼎
    for (const s of [-1, 1]) { line(x, `M${s * 8}-12L${s * 10} 0`, INK, 4); line(x, `M${s * 8}-12L${s * 10} 0`, '#4a7a6a', 2); part(x, `M${s * 9}-30L${s * 9}-38L${s * 13}-38L${s * 13}-30Z`, '#4a7a6a', { lw: 1.3 }); }
    part(x, 'M-14-30L14-30L12-12L-12-12Z', '#5a8a7a', { lw: 1.6, shade: 'M2-30L15-30L13-12L2-12Z', shadeColor: '#3a6a5a' }); part(x, 'M-16-33L16-33L16-29L-16-29Z', '#6a9a8a', { lw: 1.4 });
    line(x, 'M-9-25L-9-19L-4-19L-4-23L-7-23M9-25L9-19L4-19L4-23L7-23M-2-17L2-17', '#2a4a3e', 1.2); line(x, 'M-12-15L12-15', '#8ab8a8', 1); },
  mictlan(x, T, R) { // 骷髅架：横木上串着头骨
    line(x, 'M-20-34L20-34M-20-16L20-16', INK, 4.4); line(x, 'M-20-34L20-34M-20-16L20-16', '#7a5236', 2.4); for (const s of [-1, 1]) { line(x, `M${s * 20}-44L${s * 20} 0`, INK, 5); line(x, `M${s * 20}-44L${s * 20} 0`, '#8a5a3a', 2.8); }
    for (const [px, py] of [[-10, -34], [2, -34], [12, -34], [-6, -16], [7, -16]]) { x.save(); x.translate(px, py + 2); part(x, 'M-4.4-2C-4.4-6 4.4-6 4.4-2C4.4 0 3.4 1 3 1.6L3 3.6L-3 3.6L-3 1.6C-3.4 1-4.4 0-4.4-2Z', '#f1ecdc', { lw: 1.2 }); flat(x, 'M-2.8-2.6A1.2 1.2 0 1 0-2.8-2.5ZM1.2-2.6A1.2 1.2 0 1 0 1.2-2.5Z', INK); dot(x, -1.8, -2, 1.1, INK); dot(x, 1.8, -2, 1.1, INK); line(x, 'M-1.4 2L-1.4 3.4M0 2L0 3.4M1.4 2L1.4 3.4', INK, .7); x.restore(); } },
  kur(x, T, R) { // 釉砖壁龛：青金石蓝的砖，中间一朵玫瑰纹
    part(x, 'M-17-44L17-44L17 0L-17 0Z', '#2a4a7a', { lw: 1.5, shade: 'M4-44L18-44L18 0L4 0Z', shadeColor: '#1a3258' }); for (let r = 0; r < 5; r++) line(x, `M-17 ${-9 * r - 4}L17 ${-9 * r - 4}`, '#16243f', 1); for (let r = 0; r < 5; r++) for (let c = 0; c < 3; c++) line(x, `M${-11 + c * 11 + (r % 2) * 5} ${-9 * r - 4}L${-11 + c * 11 + (r % 2) * 5} ${-9 * r - 13}`, '#16243f', 1);
    dot(x, 0, -24, 8.4, '#e8c05a', 1.4); for (let k = 0; k < 8; k++) { const a = k * .785; oval(x, Math.cos(a) * 4.6, -24 + Math.sin(a) * 4.6, 2.6, 1.3, '#f6f1e4', .8, a); } dot(x, 0, -24, 1.8, '#d8452f', .7);
    for (let c = -2; c <= 2; c++) part(x, `M${c * 7 - 3.5}-44L${c * 7 - 3.5}-48L${c * 7 + 3.5}-48L${c * 7 + 3.5}-44Z`, c % 2 ? '#e8c05a' : '#2a4a7a', { lw: 1.1 }); },
  sumeru(x, T, R) { // 小佛塔
    part(x, 'M-14-6L14-6L14 0L-14 0Z', '#e6d8a8', { lw: 1.4 }); part(x, 'M-11-12L11-12L11-6L-11-6Z', '#f3e8c8', { lw: 1.4 });
    part(x, 'M-10-12C-10-26 10-26 10-12Z', '#fbf7ec', { lw: 1.6, shade: 'M2-26C8-22 10-16 10-12L2-12Z', shadeColor: '#d6cdb8' }); part(x, 'M-4-30L4-30L4-23L-4-23Z', '#e8c05a', { lw: 1.3 }); dot(x, -1.6, -27, .8, INK); dot(x, 1.6, -27, .8, INK);
    part(x, 'M-3-30L0-44L3-30Z', '#e8c05a', { lw: 1.3 }); line(x, 'M-2.4-34L2.4-34M-1.6-38L1.6-38', '#9a6a1c', 1); dot(x, 0, -45.6, 1.7, '#d8452f', .9);
    line(x, 'M0-44C8-40 14-40 22-44M0-44C-8-40-14-40-22-44', INK, 1); for (const [k, c] of [[-16, '#3f86c9'], [-9, '#f6f1e4'], [9, '#d8452f'], [16, '#58a36a']]) part(x, `M${k - 2}${-41.6 + Math.abs(k) * .06}L${k + 2}${-41.6 + Math.abs(k) * .06}L${k + 2}-36L${k - 2}-36Z`, c, { lw: .9 }); },
  hongmeng(x, T, R) { // 还没孵开的蛋壳：混沌里浮着的碎片
    x.translate(0, -22 + (R() - .5) * 8); x.rotate((R() - .5) * .5);
    part(x, 'M-12 8C-16-6-8-18 0-18C8-18 16-6 12 8C8 14-8 14-12 8Z', '#4a473f', { lw: 1.6, shade: 'M0-18C8-18 16-6 12 8C8 12 4 13 0 13Z', shadeColor: '#2a2824' });
    line(x, 'M-3-18L-1-10L-6-4L-2 2L-5 8', '#ffd98a', 2.2); line(x, 'M-3-18L-1-10L-6-4L-2 2L-5 8', '#fff6d0', .8); line(x, 'M-1-10L5-7L8-1', '#ffd98a', 1.6); halo(x, -3, -6, 12, '255,220,150', .35); },
  butian(x, T, R) { // 天上的一道裂口，边上已经补了几块五色石
    line(x, 'M-18-40L-10-30L-14-22L-4-14L-8-6L2-2', '#0a0d16', 6); line(x, 'M-18-40L-10-30L-14-22L-4-14L-8-6L2-2', '#a0e0ff', 1.4); halo(x, -9, -22, 16, '160,220,255', .3);
    const cols = ['#d8452f', '#e8c05a', '#3f86c9', '#f6f1e4', '#2a2a30']; [[-12, -34, 0], [-8, -18, 1], [-2, -8, 2], [6, -26, 3], [10, -12, 4]].forEach(([px, py, k]) => part(x, `M${px - 4} ${py - 1}L${px - 1} ${py - 5}L${px + 4} ${py - 3}L${px + 5} ${py + 2}L${px + 1} ${py + 5}L${px - 3} ${py + 3}Z`, cols[k], { lw: 1.2 })); },
  void(x, T, R) { // 浮着的晶簇
    x.translate(0, -22 + (R() - .5) * 10); x.rotate((R() - .5) * .6);
    part(x, 'M-4 12L-9-2L-4-14L1-2Z', '#5a4a9a', { lw: 1.4, shade: 'M-4-14L1-2L-4 12Z', shadeColor: '#3a2f72' }); part(x, 'M2 12L-1-6L6-20L11-4Z', '#7a68c8', { lw: 1.5, shade: 'M6-20L11-4L2 12Z', shadeColor: '#4a3f8a' }); part(x, 'M9 12L7 2L12-6L15 4Z', '#5a4a9a', { lw: 1.3 });
    line(x, 'M4-12L3 4', 'rgba(255,255,255,.6)', 1); halo(x, 4, -6, 14, '143,123,255', .35); },
};

export function buildFrame(x, T, R, FW, FH) {
  x.fillStyle = T.wall; x.fillRect(0, 0, FW, FH);
  const brick = (bx, by, w, h) => { x.fillStyle = [T.brick, dark(T.brick, .12), lite(T.brick, .07)][(R() * 3) | 0]; x.fillRect(bx + 1, by + 1, w - 2, h - 2); x.fillStyle = 'rgba(255,255,255,.07)'; x.fillRect(bx + 1, by + 1, w - 2, 1.5); x.fillStyle = 'rgba(0,0,0,.22)'; x.fillRect(bx + 1, by + h - 2.5, w - 2, 1.5); if (R() < .08) { x.strokeStyle = 'rgba(0,0,0,.35)'; x.lineWidth = 1; x.beginPath(); x.moveTo(bx + 4 + R() * 8, by + 1); x.lineTo(bx + 8 + R() * 10, by + h - 2); x.stroke(); } };
  for (let row = 0; row * 16 < FH; row++) for (let bx = -(row % 2) * 16; bx < FW; bx += 32) brick(bx, row * 16, 32, 16);
  x.fillStyle = 'rgba(0,0,0,.32)'; x.fillRect(0, FH - TILE, FW, TILE); // 下墙背光
  for (let px = TILE; px < FW - TILE; px += 48) { // 上墙的装饰
    const cx = px + 24; if (Math.abs(cx - FW / 2) < 60) continue; // 给门让位
    x.save(); x.translate(cx, TILE - 3); K.lw = 1.5; (DECOR[T.key] || DECOR.greek)(x, T, R); x.restore();
  }
  // 房间口的镶边：一道粗黑线，里面一道主题色的细线
  x.strokeStyle = INK; x.lineWidth = 6; x.strokeRect(TILE - 4, TILE - 4, RW + 8, RH + 8);
  x.strokeStyle = T.trim; x.globalAlpha = .7; x.lineWidth = 2; x.strokeRect(TILE - 1, TILE - 1, RW + 2, RH + 2); x.globalAlpha = 1;
  for (const [cx, cy] of [[TILE - 4, TILE - 4], [TILE + RW + 4, TILE - 4], [TILE - 4, TILE + RH + 4], [TILE + RW + 4, TILE + RH + 4]]) { x.save(); x.translate(cx, cy); part(x, 'M-6-6L6-6L6 6L-6 6Z', T.trim, { lw: 1.6 }); dot(x, 0, 0, 2, T.wall); x.restore(); } // 四角的包角
}

// ---------- 石头：四种轮廓，带切面、裂纹和青苔（原点 = 格子中心）----------
const ROCKS = [
  ['M-19 9C-22-3-15-15-5-19C4-22 13-17 18-8C22 0 20 11 13 16C4 21-12 20-19 9Z', 'M-5-19L-1-6L-12 4M-1-6L10-2L13 16M10-2L18-8', 'M-13-6C-11-12-6-16-2-17C-6-13-9-9-10-3Z'],
  ['M-17 12C-23 2-18-12-8-17C-2-21 9-19 15-13C21-6 22 6 16 13C8 20-10 20-17 12Z', 'M-8-17L-3-5L8-8L15-13M-3-5L-6 8L-17 12M-6 8L6 12L16 13', 'M-14-4C-12-10-8-14-4-15C-8-11-10-7-11-1Z'],
  ['M-20 10C-20-2-12-10-6-18C2-22 10-14 14-8C19-2 21 8 17 14C8 20-14 19-20 10Z', 'M-6-18L0-8L-10 0L-20 10M0-8L9 0L17 14M9 0L14-8', 'M-12-4C-10-9-7-13-4-16C-6-11-8-7-9-2Z'],
  ['M-18 11C-22 0-16-10-9-16C-2-22 8-20 14-16C21-10 21 4 17 12C9 20-11 20-18 11Z', 'M-9-16L-2-4L7-10L14-16M-2-4L2 8L-18 11M2 8L17 12', 'M-14-2C-13-8-9-13-5-15C-8-10-10-6-11 0Z'],
];
export function drawRockArt(x, v, T, R) {
  const [shape, facets, hi] = ROCKS[v % 4], mid = T.rock[1];
  ground(x, 0, 19, 21, .32);
  part(x, shape, mid, { lw: 2, shade: 'M-24 8C-8 18 10 16 24 2L24 24L-24 24Z', shadeColor: T.rock[2], hi, hiColor: T.rock[0] });
  inside(x, shape, 'M-24-24L24-24L24-4C8-10-8-10-24-2Z', mix(mid, T.rock[0], .45)); inside(x, shape, hi, T.rock[0]);
  strokeIn(x, shape, facets, mix(T.rock[2], '#000000', .25), 1.3); line(x, shape, INK, 2);
  if (R() < .6) { const gx = -10 + R() * 14, col = T.key === 'norse' ? '#eaf7fd' : T.key === 'naraka' ? '#ff9a3a' : T.dark ? '#5a8a5a' : '#8aa85a'; x.save(); x.clip(P(shape)); oval(x, gx, 15, 9, 4, col); oval(x, gx + 9, 17, 6, 3, col); x.restore(); } // 石根的苔 / 霜 / 余烬
}

// ---------- 门 ----------
// 画在门洞的局部坐标里：原点 = 门槛中点，墙在 -y 方向（上方）。kind：null 普通 / boss / treasure / shop / dark / light / hidden
const DOOR_COL = { boss: '#8f2a22', treasure: '#c9a14a', shop: '#3f6a94', dark: '#5b2a6b', light: '#e6dcc0', hidden: '#5a544c' };
export function drawDoorArt(x, T, kind, open, locked, t) {
  const stone = kind ? DOOR_COL[kind] : lite(T.brick, .22), ARCH = 'M-34 4L-34-22C-34-38-20-45 0-45C20-45 34-38 34-22L34 4Z', HOLE = 'M-24 4L-24-20C-24-31-14-36 0-36C14-36 24-31 24-20L24 4Z';
  part(x, ARCH, stone, { lw: 2.2, shade: 'M2-46C22-44 35-36 35-22L35 5L24 5L24-20C24-30 14-36 2-36Z', hi: 'M-31-22C-31-34-20-41-4-42C-17-39-26-33-27-22Z' });
  strokeIn(x, ARCH, 'M-34-10L-24-10M24-10L34-10M-33-26L-23-22M23-22L33-26M-24-40L-17-32M17-32L24-40M-9-45L-6-36M6-36L9-45', dark(stone, .4), 1.4); // 拱券的石缝
  if (kind === 'hidden') { part(x, 'M-22 4L-25-12L-18-22L-21-30L-8-35L2-31L12-36L22-26L19-14L25-6L22 4Z', '#060504', { lw: 2 }); return; }
  part(x, HOLE, open ? '#0a0806' : '#2a1c12', { lw: 2 });
  if (open) { x.save(); x.clip(P(HOLE)); const g = x.createLinearGradient(0, -36, 0, 6); g.addColorStop(0, 'rgba(0,0,0,.9)'); g.addColorStop(1, 'rgba(0,0,0,0)'); x.fillStyle = T.floor; x.fillRect(-26, -10, 52, 16); x.fillStyle = g; x.fillRect(-26, -38, 52, 44); x.restore(); }
  else if (kind === 'boss' || kind === 'dark') { // 两扇包铁的门
    inside(x, HOLE, 'M-26-38L26-38L26 6L-26 6Z', kind === 'boss' ? '#4a1410' : '#2a1238'); strokeIn(x, HOLE, 'M0-36L0 4M-24-22L24-22M-24-6L24-6', INK, 1.6); for (const [px, py] of [[-12, -22], [12, -22], [-12, -6], [12, -6]]) dot(x, px, py, 1.8, '#c9d2dc', .9); line(x, HOLE, INK, 2);
  } else { // 铁栅
    x.save(); x.clip(P(HOLE)); for (let k = -2; k <= 2; k++) { line(x, `M${k * 9.6}-38L${k * 9.6} 6`, INK, 5); line(x, `M${k * 9.6}-38L${k * 9.6} 6`, '#8a9098', 2.6); line(x, `M${k * 9.6 - .8}-38L${k * 9.6 - .8} 6`, '#c9d2dc', .8); } for (const yy of [-24, -8]) { line(x, `M-26 ${yy}L26 ${yy}`, INK, 4.4); line(x, `M-26 ${yy}L26 ${yy}`, '#8a9098', 2.2); } x.restore(); line(x, HOLE, INK, 2);
  }
  // 拱心石上的徽记
  if (kind === 'boss') { part(x, 'M-8-52C-8-58 8-58 8-52C8-48 6-46 5-45L5-41L-5-41L-5-45C-6-46-8-48-8-52Z', '#f1ecdc', { lw: 1.6 }); flat(x, 'M-5-52.6A2 2 0 1 0-5-52.5ZM1-52.6A2 2 0 1 0 1-52.5Z', INK); dot(x, -3, -52, 1.9, INK); dot(x, 3, -52, 1.9, INK); if (!open) { dot(x, -3, -52, .8, '#ff5a3a'); dot(x, 3, -52, .8, '#ff5a3a'); } line(x, 'M-2-43.6L-2-41.6M0-43.6L0-41.6M2-43.6L2-41.6', INK, .9); for (const s of [-1, 1]) part(x, `M${s * 7}-55C${s * 12}-56 ${s * 15}-60 ${s * 14}-64C${s * 12}-61 ${s * 10}-60 ${s * 8}-59Z`, '#f1ecdc', { lw: 1.3 }); }
  else if (kind === 'treasure') { part(x, 'M-7-48L0-58L7-48L0-42Z', '#ffe680', { lw: 1.6, shade: 'M0-58L7-48L0-42Z', shadeColor: '#c9942a' }); line(x, 'M-3-50L0-54', '#ffffff', 1.1); halo(x, 0, -50, 14, '255,230,130', .4 + Math.sin(t * .1) * .1); }
  else if (kind === 'shop') { dot(x, 0, -50, 7, '#c9d2dc', 1.6); dot(x, 0, -50, 4.4, 'rgba(0,0,0,0)', 0); x.strokeStyle = '#8a9098'; x.lineWidth = 1.1; x.beginPath(); x.arc(0, -50, 4.6, 0, 6.3); x.stroke(); line(x, 'M-1.6-52L1.6-52M0-52L0-48', '#5a6068', 1.2); }
  else if (kind === 'dark') { dot(x, 0, -51, 7.4, '#16101a', 1.6); let d = ''; for (let k = 0; k < 6; k++) { const a = Math.PI / 2 + k * 2.513; d += (k ? 'L' : 'M') + (Math.cos(a) * 5.6).toFixed(1) + ' ' + (-51 + Math.sin(a) * 5.6).toFixed(1); } line(x, d, '#e0423a', 1.2); halo(x, 0, -51, 13, '220,60,50', .3); }
  else if (kind === 'light') { halo(x, 0, -52, 18, '255,246,200', .6); x.strokeStyle = INK; x.lineWidth = 3.6; x.beginPath(); x.ellipse(0, -53, 8, 3.4, 0, 0, 6.3); x.stroke(); x.strokeStyle = '#ffe680'; x.lineWidth = 1.8; x.stroke(); }
  if (locked) { x.strokeStyle = INK; x.lineWidth = 4; x.beginPath(); x.arc(0, -22, 6, Math.PI, 0); x.stroke(); x.strokeStyle = '#c9d2dc'; x.lineWidth = 2; x.stroke(); part(x, 'M-9-22L9-22L9-7C9-5 7-4 5-4L-5-4C-7-4-9-5-9-7Z', '#e8c05a', { lw: 1.8, shade: 'M1-22L10-22L10-4L1-4Z', shadeColor: '#b8862b' }); dot(x, 0, -14.6, 2.2, INK); line(x, 'M0-14L0-9', INK, 1.8); }
}

// ---------- 台座：摆道具的石墩 ----------
export function drawStandArt(x) {
  ground(x, 0, 20, 19, .3);
  part(x, 'M-16 20L-18 15L18 15L16 20Z', '#8a8478', { lw: 1.6 }); part(x, 'M-11 15L-9 7L9 7L11 15Z', '#b8b2a6', { lw: 1.7, shade: 'M2 7L12 7L12 15L2 15Z', shadeColor: '#8a8478' });
  part(x, 'M-14 7L-14 3L14 3L14 7Z', '#cfc9bc', { lw: 1.7, shade: 'M3 3L15 3L15 7L3 7Z', shadeColor: '#9a9488' }); line(x, 'M-6 10L-5 13M0 9L0 13M6 10L5 13', '#7a7468', 1);
}

// ---------- 下行口：一圈石栏围着的深坑，里面是往下盘的石阶和从下面透上来的光 ----------
export function drawExitArt(x, T, t) {
  for (let k = 0; k < 10; k++) { const a = k * .628, px = Math.cos(a) * 26, py = Math.sin(a) * 26; x.save(); x.translate(px, py); x.rotate(a + Math.PI / 2); part(x, 'M-7.6-4L7.6-4L6.4 4L-6.4 4Z', k % 2 ? lite(T.brick, .25) : lite(T.brick, .12), { lw: 1.5 }); x.restore(); }
  dot(x, 0, 0, 21.6, '#030302', 2); x.save(); x.beginPath(); x.arc(0, 0, 20.6, 0, 6.3); x.clip();
  halo(x, 0, 4, 22, T.glow === '#fff1b8' ? '255,241,184' : '160,200,255', .35 + Math.sin(t * .06) * .08);
  for (let k = 0; k < 7; k++) { const a = t * .012 + k * .9, r0 = 20 - k * 2.6; x.strokeStyle = `rgba(255,255,255,${.28 - k * .03})`; x.lineWidth = 2.2 - k * .2; x.beginPath(); x.arc(0, k * .8, Math.max(2, r0), a, a + 1.5); x.stroke(); }
  x.restore(); x.strokeStyle = T.glow; x.globalAlpha = .55; x.lineWidth = 1.4; x.beginPath(); x.arc(0, 0, 20, 0, 6.3); x.stroke(); x.globalAlpha = 1;
}

// ---------- 地刺：一格铁板上九根尖刺 ----------
export function drawSpikesArt(x) {
  part(x, 'M-20-20L20-20L20 20L-20 20Z', '#2a2a30', { lw: 1.6, shade: 'M-20 8L20 8L20 20L-20 20Z', shadeColor: '#1a1a20' }); for (const [px, py] of [[-17, -17], [17, -17], [-17, 17], [17, 17]]) dot(x, px, py, 1.3, '#6a7078');
  for (let k = 0; k < 9; k++) { const sx = -12 + (k % 3) * 12, sy = -6 + ((k / 3) | 0) * 12; oval(x, sx, sy + 3, 4, 1.6, 'rgba(0,0,0,.5)'); part(x, `M${sx - 3.6} ${sy + 3}L${sx} ${sy - 9}L${sx + 3.6} ${sy + 3}Z`, '#dfe6ec', { lw: 1.3, shade: `M${sx} ${sy - 9}L${sx + 3.6} ${sy + 3}L${sx} ${sy + 3}Z`, shadeColor: '#8a96a4' }); }
}
