// Canvas 渲染：《伪经》——各路神话杂糅的冥界。全部程序化绘制，没有图片资源。只读 Game 状态。
// 五层各有一套主题（配色、地砖、墙饰、石块），见 THEMES。
// 唯一会改动 Game 的地方是取走 g.decals（地面焦痕队列），画进每个房间自己的焦痕层。
import { TILE, COLS, ROWS, RW, RH, DIRS, DOOR_POS, ITEM_MAP, CARD_MAP } from './game.js';
import { ALL_BOSSES, PROPS, REALM } from './data.js';
import { drawItemIcon } from './icons.js';

import { K } from './art/kit.js';
import { drawHeroArt } from './art/heroes.js';
import { drawEnemyArt } from './art/enemies2.js';
import { drawBossArt, bossCast, bossExtras } from './art/boss-index.js';
import { buildGround, buildFrame, drawRockArt, drawDoorArt, drawStandArt, drawExitArt, drawSpikesArt } from './art/world.js';
import { drawPropArt, drawFerryman } from './art/props.js';
import * as TH from './art/things.js';
import * as FX from './art/fx.js';
import * as FL from './art/floor.js';
import * as UI from './art/ui.js';
export const HUD = 60;
export const VIEW_W = RW + TILE * 2, VIEW_H = RH + TILE * 2 + HUD;
const TAU = Math.PI * 2;
const C = { ivory: '#f3ecd8', ink: '#16130f', red: '#c0392b', gold: '#d7b257', bronze: '#8a6a2f', blue: '#2f5a7a',
  soul: '#6fa8d9', hex: '#c02a8a', fire: '#ff9a2e', fireHot: '#fff1b8' };
const FONT = '"Songti SC","STSong","Noto Serif CJK SC","Source Han Serif SC",serif';
const ROMAN = ['', 'I', 'II', 'III', 'IV', 'V', 'VI', 'VII', 'VIII'];

// 每层一种神话的冥界
const THEMES = [
  { key: 'greek', floor: '#5d6672', alt: '#525a66', grout: 'rgba(16,20,26,0.4)', wall: '#1b2027', brick: '#2c343f', trim: '#c9d2dc', glow: '#8fc0e8', dark: true, rock: ['#b4bcc7', '#6d7682', '#272d35'] },
  { key: 'egypt', floor: '#cfae74', alt: '#c19d62', grout: 'rgba(84,54,20,0.32)', wall: '#35250f', brick: '#6e5229', trim: '#2f9a9a', glow: '#f0cf78', dark: false, rock: ['#e8cf9c', '#a98650', '#48331a'] },
  { key: 'norse', floor: '#bccdd8', alt: '#aabfcc', grout: 'rgba(40,70,92,0.3)', wall: '#18232c', brick: '#34495a', trim: '#e8f4fa', glow: '#a5dcff', dark: false, rock: ['#f0f7fb', '#93aebd', '#35505f'] },
  { key: 'naraka', floor: '#7d3e30', alt: '#6c3226', grout: 'rgba(28,6,2,0.45)', wall: '#1f0d09', brick: '#4d2015', trim: '#f2a23a', glow: '#ff7a3a', dark: true, rock: ['#bd7252', '#6e3424', '#28100a'] },
  { key: 'yomi', floor: '#4a3d4f', alt: '#42364a', grout: 'rgba(14,6,18,0.4)', wall: '#150f1a', brick: '#3a2a3f', trim: '#d94a4a', glow: '#e58aa0', dark: true, rock: ['#9a8aa0', '#5a4a62', '#231a2a'] },
  { key: 'buzhou', floor: '#6f7a6a', alt: '#657060', grout: 'rgba(16,24,14,0.38)', wall: '#1a2018', brick: '#3a4636', trim: '#d9c27a', glow: '#9fd8c0', dark: true, rock: ['#b8c2ae', '#6f7a66', '#2a3226'] },
  { key: 'mictlan', floor: '#8a5a3a', alt: '#7c4f31', grout: 'rgba(30,12,4,0.42)', wall: '#24120a', brick: '#5a2f1a', trim: '#3fb89a', glow: '#ffc24a', dark: true, rock: ['#c99a6a', '#7a5236', '#2f1a0e'] },
  { key: 'kur', floor: '#3f5a7a', alt: '#38516f', grout: 'rgba(6,14,26,0.42)', wall: '#0e1622', brick: '#24384f', trim: '#d7b257', glow: '#6fb0e8', dark: true, rock: ['#8fb0d0', '#4a6a8a', '#182636'] },
  { key: 'sumeru', floor: '#e0d2a8', alt: '#d4c498', grout: 'rgba(120,90,30,0.28)', wall: '#3a2a10', brick: '#7a5a22', trim: '#f0cf78', glow: '#fff1b8', dark: false, rock: ['#f3e8c8', '#b8a070', '#5a4420'] },
  { key: 'hongmeng', floor: '#3a3a36', alt: '#31312e', grout: 'rgba(255,220,150,0.12)', wall: '#0c0c0b', brick: '#26241f', trim: '#e8d9a8', glow: '#ffd98a', dark: true, rock: ['#8a8678', '#4a473f', '#1a1915'] },
  { key: 'butian', floor: '#5a6f8a', alt: '#52667f', grout: 'rgba(10,18,32,0.36)', wall: '#141c28', brick: '#2f4058', trim: '#f0a0c0', glow: '#a0e0ff', dark: true, rock: ['#d0c0e0', '#7a80a8', '#2a3048'] },
  { key: 'void', floor: '#261f38', alt: '#1e182d', grout: 'rgba(170,150,235,0.14)', wall: '#0a0811', brick: '#211a36', trim: '#b9a6ff', glow: '#8f7bff', dark: true, rock: ['#7468a8', '#3d3466', '#140f28'] },
];
const themeIdx = key => Math.max(0, THEMES.findIndex(t => t.key === key));
const realmOf = g => REALM[g.realm] || REALM.hades;
const themeOf = g => THEMES[themeIdx(realmOf(g).theme)];

const h = n => { const v = Math.sin(n * 127.1 + 311.7) * 43758.5453; return v - Math.floor(v); };
function lcg(seed) { let s = seed >>> 0; return () => (s = (Math.imul(s, 1664525) + 1013904223) >>> 0) / 4294967296; }
// 超采样：所有画布（主画面和离屏缓存）都按屏幕的像素密度放大，线条在高分屏上才是锐的
export let SS = 1;
export function setSS(v) { SS = v; built.clear(); vignette = null; ghostLayer = null; }
// 游戏画面在整张画布里的位置（逻辑像素）：画布铺满窗口，游戏居中，两边留给属性和道具栏
let OX = 0, OY = 0;
export function setView(ss, ox, oy) { if (ss !== SS) setSS(ss); OX = ox; OY = oy; }
export const themeFor = g => themeOf(g);
export const FONT_UI = () => FONT;
function mk(w, hh) { const c = document.createElement('canvas'); c.width = Math.round(w * SS); c.height = Math.round(hh * SS); c.lw = w; c.lh = hh; c.getContext('2d').scale(SS, SS); return c; }
const blit = (ctx, c, x, y) => ctx.drawImage(c, x, y, c.lw, c.lh);
function circle(ctx, x, y, r) { ctx.beginPath(); ctx.arc(x, y, Math.max(0, r), 0, TAU); }
function txt(ctx, s, x, y, size, color, align = 'center') {
  ctx.font = `bold ${size}px ${FONT}`; ctx.textAlign = align; ctx.textBaseline = 'middle'; ctx.fillStyle = color;
  ctx.fillText(s, x, y + size * 0.04);
}
// 直接画在地面上的字：象牙色加深色描边，在五种地面上都看得清
function label(ctx, s, x, y, size, color = C.ivory) {
  ctx.font = `bold ${size}px ${FONT}`; ctx.textAlign = 'center'; ctx.textBaseline = 'middle'; ctx.lineJoin = 'round';
  ctx.lineWidth = 4; ctx.strokeStyle = 'rgba(12,10,8,0.85)'; ctx.strokeText(s, x, y); ctx.fillStyle = color; ctx.fillText(s, x, y);
}
function shadow(ctx, x, y, rx) { ctx.fillStyle = 'rgba(8,6,4,0.3)'; ctx.beginPath(); ctx.ellipse(x, y, rx, rx * 0.36, 0, 0, TAU); ctx.fill(); }
function glow(ctx, x, y, r, color, a = 0.5) {
  const g = ctx.createRadialGradient(x, y, 0, x, y, r);
  g.addColorStop(0, color); g.addColorStop(1, 'rgba(0,0,0,0)');
  const keep = ctx.globalAlpha;
  ctx.globalAlpha = keep * a; ctx.fillStyle = g; circle(ctx, x, y, r); ctx.fill(); ctx.globalAlpha = keep;
}
// ---------- 每层预渲染：地面、围墙、石块 ----------
const built = new Map();
let vignette;
function assets(key) {
  const idx = themeIdx(key);
  if (built.has(idx)) return built.get(idx);
  const T = THEMES[idx], R = lcg(9001 + idx * 77);
  const ground = mk(RW, RH);
  let x = ground.getContext('2d');
  buildGround(x, T, R); // 地砖、刻纹、饰带：画法在 art/world.js

  // 围墙
  const FW = RW + TILE * 2, FH = RH + TILE * 2, frame = mk(FW, FH);
  x = frame.getContext('2d');
  buildFrame(x, T, R, FW, FH);

  const rocks = [];
  for (let v = 0; v < 4; v++) { // 石块
    const c = mk(TILE + 8, TILE + 8), r = c.getContext('2d'), cx = TILE / 2 + 4, cy = TILE / 2 + 2;
    r.save(); r.translate(cx, cy); drawRockArt(r, v, T, R); r.restore();
    rocks.push(c);
  }
  if (!vignette) {
    vignette = mk(RW, RH); x = vignette.getContext('2d');
    const vg = x.createRadialGradient(RW / 2, RH / 2, RH * 0.45, RW / 2, RH / 2, RW * 0.72);
    vg.addColorStop(0, 'rgba(0,0,0,0)'); vg.addColorStop(1, 'rgba(0,0,0,0.5)');
    x.fillStyle = vg; x.fillRect(0, 0, RW, RH);
  }
  const A = { ground, frame, rocks, T };
  built.set(idx, A);
  return A;
}

// ---------- 每个房间的焦痕层 ----------
const decalLayers = new WeakMap();
function decalLayer(g) {
  let c = decalLayers.get(g.room);
  if (c) return c;
  c = mk(RW, RH); decalLayers.set(g.room, c);
  const x = c.getContext('2d'), t = g.room.type, T = themeOf(g);
  if (t === 'start' && g.floor === 1) FL.drawKeyHints(x, RW / 2, RH / 2 + 104, T.dark, FONT); // 开局：地上三组键帽
  else FL.drawSigil(x, t, T, RW, RH); // 各种房间地上的大图案：画法在 art/floor.js
  return c;
}
const stampDecal = FL.stampDecalArt;

// ---------- 图标 ----------
// 小物件的画法在 art/things.js，这里只负责摆位置和缩放
const at = (ctx, x, y, k, fn, rot = 0) => { ctx.save(); ctx.translate(x, y); if (rot) ctx.rotate(rot); ctx.scale(k, k); fn(); ctx.restore(); };
function drawHeart(ctx, x, y, s, fill, color = C.red) { at(ctx, x, y + s * 0.6, s / 10, () => TH.heart(ctx, fill, color)); } // fill: 0 空, 1 半, 2 满
function drawCoin(ctx, x, y, r, big) { at(ctx, x, y, r / 10, () => TH.coin(ctx, big)); } // 银币；大的是金币
function drawKey(ctx, x, y, s) { at(ctx, x, y, s / 8, () => TH.key(ctx)); }
function drawBomb(ctx, x, y, r, tick, lit) { at(ctx, x, y, r / 10, () => TH.bomb(ctx, tick, lit)); }
function drawChest(ctx, x, y, locked) { at(ctx, x, y, 1, () => TH.chest(ctx, locked)); }
function itemMedal(ctx, x, y, s, id, rot = 0) { drawItemIcon(ctx, id, x, y, s, rot); }
// 泥板：黏土板上刻一个字；灵药：小烧瓶，颜色由外观编号决定
const POTION = ['#d2452f', '#3f86c9', '#58a36a', '#e0b23a', '#9a5cc9', '#e8e2d0', '#e07a3a'];
function drawPocketIcon(ctx, k, x, y, s = 1) {
  ctx.save(); ctx.translate(x, y); ctx.scale(s, s);
  if (k.type === 'card') { ctx.rotate(-0.08); TH.tablet(ctx); txt(ctx, CARD_MAP[k.id].glyph, 0, 0, 12, '#4a2a12'); }
  else TH.potion(ctx, POTION[k.id % 7], k.id < 7 ? '#a9793e' : POTION[(k.id + 3) % 7]);
  ctx.restore();
}
function drawPickup(ctx, pk, tick) {
  const age = tick - pk.born, pop = age < 12 ? 0.4 + (age / 12) * 0.6 : 1, bob = Math.sin((tick + pk.x) * 0.08) * 2;
  ctx.save(); ctx.translate(pk.x, pk.y); ctx.scale(pop, pop);
  shadow(ctx, 0, 11, 9);
  switch (pk.type) {
    case 'heart': drawHeart(ctx, 0, -8 + bob, 9, 2); break;
    case 'half': drawHeart(ctx, 0, -8 + bob, 9, 1); break;
    case 'ink': drawHeart(ctx, 0, -8 + bob, 9, 2, C.soul); break;
    case 'coin': drawCoin(ctx, 0, bob, 7.5, false); break;
    case 'coin5': drawCoin(ctx, 0, bob, 11, true); break;
    case 'key': drawKey(ctx, 0, bob, 8); break;
    case 'bomb': drawBomb(ctx, -2, 1 + bob, 8, tick, false); break;
    case 'chest': drawChest(ctx, 0, 0, false); break;
    case 'lchest': drawChest(ctx, 0, 0, true); break;
    case 'card': case 'pill': drawPocketIcon(ctx, pk, 0, -2 + bob); break;
  }
  ctx.restore();
}

// ---------- 主角：十个神话人物的小人 ----------
// 角色的画法在 art/heroes.js
export function drawHero(ctx, char, x, y, r, tick, fx, fy, moving, flying) { drawHeroArt(ctx, char.id, x, y, r, tick, fx, fy, moving, flying); }
function drawPlayer(ctx, g) {
  const p = g.player, s = g.stats, t = g.tick;
  if (g.state === 'dying' || g.state === 'dead') { // 倒下，魂火升起
    const q = g.state === 'dead' ? 1 : 1 - g.deathT / 95, fall = Math.min(1, q * 2.2);
    ctx.save(); ctx.translate(p.x, p.y + fall * 6); ctx.rotate(fall * fall * Math.PI / 2); ctx.globalAlpha = 1 - Math.max(0, q - 0.5) * 1.2;
    drawHero(ctx, g.char, 0, 0, p.r, 0, p.face[0], p.face[1], false, false); ctx.restore();
    if (q > 0.25 && q < 1) {
      const u = (q - 0.25) / 0.75, sx = p.x + Math.sin(u * 9) * 6, sy = p.y - 10 - u * 90;
      ctx.globalAlpha = 1 - u * u; at(ctx, sx, sy, 1, () => FX.soulWisp(ctx, Math.sin(u * 20)));
      ctx.globalAlpha = 1;
    }
    return;
  }
  if (s.lamp) { // 神灯
    const x = p.x + Math.cos(p.lampA) * 58, y = p.y + Math.sin(p.lampA) * 58;
    at(ctx, x, y, 1, () => TH.lamp(ctx, t));
  }
  for (let k = 0; k < s.orbit; k++) { // 法轮
    const a = p.orbitA + (k * TAU) / s.orbit, x = p.x + Math.cos(a) * 48, y = p.y + Math.sin(a) * 48;
    at(ctx, x, y, 1, () => TH.wheel(ctx), t * 0.35);
  }
  if (s.familiar) { // 渡鸦
    const fy = p.famY + Math.sin(t * 0.1) * 2, flap = Math.sin(t * 0.3) * 6;
    shadow(ctx, p.famX, p.famY + 18, 7);
    at(ctx, p.famX, fy, 1, () => TH.raven(ctx, flap * 0.6));
  }
  if (p.invuln > 0 && (p.invuln > 90 || p.invuln % 10 < 5)) FX.auraInvuln(ctx, p.x, p.y - 4, p.r + 13, t);
  if (p.haste > 0) FX.auraHaste(ctx, p.x, p.y - 4, p.r + 8, Math.min(1, p.haste / 60), t);
  if (p.rage) FX.auraRage(ctx, p.x, p.y - 4, p.r + 12, t);
  if (p.iframes > 0 && Math.floor(p.iframes / 4) % 2) return;
  drawHero(ctx, g.char, p.x, p.y, p.r, t, p.face[0], p.face[1], Math.hypot(p.vx, p.vy) > 0.5, s.flying);
  if (s.chargeShot && p.shotCharge > 6) FX.chargeRing(ctx, p.x, p.y - 4, p.r + 10, p.shotCharge / 90, t);
  if (p.shield > 0) FX.auraShield(ctx, p.x, p.y - 4, p.r + 11, p.shield, t); // 埃癸斯
}

// ---------- 敌人 ----------
function statusMarks(ctx, g, e, y) {
  if (e.markT > 0) at(ctx, e.x, y - e.r - 12, 1, () => FX.markHunt(ctx));
  if (e.stunT > 0 || g.freeze > 0) at(ctx, e.x, y - e.r - 8, 1, () => FX.markStun(ctx, g.tick, g.freeze > 0));
}
function drawEnemy(ctx, g, e) {
  const p = g.player, t = g.tick + e.id * 17;
  const dx = p.x - e.x, dy = p.y - e.y, d = Math.hypot(dx, dy) || 1, fx = dx / d, fy = dy / d;
  const flash = e.flash > 0, F = c => (flash ? '#fff' : c);
  ctx.save();
  if (e.dying > 0) { // Boss 死亡动画：凡物越抖越厉害；佛菩萨化作一团光淡去
    const q = 1 - e.dying / (e.trial ? 90 : 75);
    if (e.trial) { glow(ctx, e.x, e.y, e.r * (2 + q * 5), 'rgba(255,240,180,1)', 0.75); ctx.globalAlpha = 1 - q * 0.92; }
    else ctx.translate((h(g.tick) - 0.5) * 10 * (0.4 + q), (h(g.tick + 9) - 0.5) * 10 * (0.4 + q));
  } else if (flash) { ctx.translate(e.x, e.y); ctx.scale(1.1, 0.92); ctx.translate(-e.x, -e.y); } // 挨打时压扁一下
  if (e.spawnT > 0) ctx.globalAlpha = 0.25 + 0.25 * Math.sin(t * 0.5);
  if (e.boss) { drawBoss(ctx, g, e, fx, fy, flash); ctx.globalAlpha = 1; statusMarks(ctx, g, e, e.y); ctx.restore(); return; }
  const air = e.flying ? 5 + Math.sin(t * 0.1) * 1.6 : 0, y = e.y - air, r = e.r;
  if (e.type === 'illusion') { shadow(ctx, e.x, e.y + r, r * 0.7); ctx.globalAlpha *= 0.7; drawBossArt(ctx, { ...e, bossId: 'moluo' }, g.tick, fx, fy, flash, g.player); } // 魔罗幻影：和真身几乎一样
  else drawEnemyArt(ctx, e, g.tick, fx, fy, flash); // 小怪的画法在 art/enemies*.js
  ctx.globalAlpha = 1;
  if (e.slowT > 0) at(ctx, e.x, y, 1, () => FX.markWeb(ctx, r)); // 蛛丝
  statusMarks(ctx, g, e, y);
  if (e.poisonT > 0) at(ctx, e.x, y, 1, () => FX.markPoison(ctx, r, t));
  ctx.restore();
}

// Boss 刚放出子弹的那一帧：最新一颗子弹出现在谁身边，就算谁出的手（给它一个"出手"的动作）
let shotN = 0, shotTick = -1;
function noteBossShots(g) {
  if (g.tick === shotTick) return;
  const n = g.bullets.length;
  if (n > shotN && n) { const b = g.bullets[n - 1]; for (const e of g.enemies) if (e.boss && Math.hypot(b.x - e.x, b.y - e.y) < e.r + 34) bossCast(e, g.tick); }
  shotN = n; shotTick = g.tick;
}
function drawBoss(ctx, g, e, fx, fy, flash) {
  const t = g.tick, r = e.r, wob = Math.sin(t * 0.08) * 2, F = c => (flash ? '#fff' : c), rage = e.hp < e.maxHp / 2;
  if (e.tele > 0) {
    FL.landMark(ctx, e.tx, e.ty, r * (0.4 + e.tele / 32), t);
    ctx.globalAlpha *= 0.3 + 0.2 * Math.sin(e.tele);
  }
  const a0 = ctx.globalAlpha;
  bossExtras(ctx, e, t, true);  // 该压在它身后的：地下的土包、背后的宝珠、吸气的气流
  if (!e.under) {
    shadow(ctx, e.x, e.y + r + 4, r * 1.1);
    if (e.bossId === 'nidhogg' && e.windup > 0) { ctx.save(); ctx.setLineDash([9, 7]); ctx.lineCap = 'round'; ctx.strokeStyle = `rgba(255,90,74,${0.5 + 0.4 * Math.sin(t * 0.6)})`; ctx.lineWidth = 2.6; ctx.beginPath(); ctx.moveTo(e.x, e.y); ctx.lineTo(e.x + Math.cos(e.aimA) * 120, e.y + Math.sin(e.aimA) * 120); ctx.stroke(); ctx.restore(); } // 甩头咬的方向
    if (e.weak) FX.auraHaste(ctx, e.x, e.y, r + 8, 0.9, t); // 撑着了：一圈金线提示"现在打它伤害加倍"
    drawBossArt(ctx, e, g.tick, fx, fy, flash, g.player); // Boss 的画法在 art/bosses*.js
  }
  ctx.globalAlpha = a0;
  bossExtras(ctx, e, t, false); // 该盖在它身前的：光束、身前的宝珠
}

const DOOR_ROT = { N: 0, E: Math.PI / 2, S: Math.PI, W: -Math.PI / 2 };
const ROOM_MARK = { boss: ['魔', '#a3261e'], treasure: ['宝', '#b08a2a'], shop: ['渡', C.blue], dark: ['契', '#5b2a6b'], light: ['圣', '#c9b46a'], hidden: ['密', '#5a544c'] };
function drawDoor(ctx, g, dir, nb, T) {
  const [dx, dy] = DOOR_POS[dir], open = g.room.cleared && !nb.locked, kind = ROOM_MARK[nb.type] ? nb.type : null;
  ctx.save(); ctx.translate(dx, dy); ctx.rotate(DOOR_ROT[dir]);
  K.lw = 2; drawDoorArt(ctx, T, kind && (!open || nb.parent || nb.type === 'boss') ? kind : kind, open, nb.locked, g.tick); K.lw = 1.5;
  ctx.restore();
}

// 陶瓮和各种交互物
function drawProp(ctx, g, pr, x, y) {
  ctx.save(); ctx.translate(x, y);
  const use = g.tick - (pr.useT ?? -99), no = g.tick - (pr.nopeT ?? -99);
  if (use >= 0 && use < 20) { const u = use / 20, s = Math.sin(u * Math.PI * 3) * (1 - u); ctx.translate(0, 22); ctx.scale(1 + s * 0.16, 1 - s * 0.2); ctx.translate(0, -22 - Math.max(0, Math.sin(u * Math.PI)) * 4); } // 收到东西：压一下再弹起来，晃几下才停
  else if (no >= 0 && no < 16) ctx.translate(Math.sin(no * 1.4) * 3.4 * (1 - no / 16), 0);                                                                                                              // 付不起：左右摇头
  drawPropArt(ctx, pr, g.tick, g.room.cleared); ctx.restore(); // 画法在 art/props.js
  if (pr.kind === 'censer' && g.player.bless) label(ctx, g.player.bless.name, x, y - 36, 12, '#ffe680');
  if (pr.kind === 'box') label(ctx, `${g.player.donated % 10}/10`, x, y - 22, 12);
}

function drawStand(ctx, x, y) { ctx.save(); ctx.translate(x, y); drawStandArt(ctx); ctx.restore(); }

function drawRoom(ctx, g, A) {
  const room = g.room, T = A.T;
  blit(ctx, A.frame, -TILE, -TILE);
  blit(ctx, A.ground, 0, 0);
  const layer = decalLayer(g);
  if (g.decals.length) { const lx = layer.getContext('2d'); for (const d of g.decals) stampDecal(lx, d); g.decals.length = 0; }
  blit(ctx, layer, 0, 0);
  for (const q of g.puddles) {
    const a = Math.min(1, q.t / 40);
    if (q.fire) FL.karmaFire(ctx, q.x, q.y, a, g.tick); // 业火
    else FL.puddleArt(ctx, q.x, q.y, a, g.tick); // 冥河水
  }
  for (const [dir, nb] of Object.entries(g.neighbors(room))) drawDoor(ctx, g, dir, nb, T);
  for (const z of g.zones) { // Boss 的预警圈和留下的火
    if (z.fire) FL.fireZone(ctx, z.x, z.y, z.r, Math.min(1, z.t / 30), g.tick);
    else FL.warnZone(ctx, z.x, z.y, z.r, 1 - z.t / z.max, g.tick);
  }
  for (const [dir, [dx, dy]] of Object.entries(DIRS)) { // 没炸开的密室：墙上一道不起眼的裂缝
    const nb = g.rooms.get((room.x + dx) + ',' + (room.y + dy));
    if (!nb || !nb.hidden || nb.revealed) continue;
    const [wx, wy] = DOOR_POS[dir];
    ctx.save(); ctx.translate(wx, wy); ctx.rotate(DOOR_ROT[dir]); FL.wallCrack(ctx); ctx.restore();
  }
  for (const i of room.spikes) { // 尖刺
    const x = (i % COLS) * TILE, y = ((i / COLS) | 0) * TILE;
    ctx.save(); ctx.translate(x + TILE / 2, y + TILE / 2); drawSpikesArt(ctx); ctx.restore();
  }
  for (const i of room.rocks) {
    const x = (i % COLS) * TILE, y = ((i / COLS) | 0) * TILE, pr = room.props.get(i);
    if (pr) { drawProp(ctx, g, pr, x + TILE / 2, y + TILE / 2); continue; }
    blit(ctx, A.rocks[(i * 7 + room.x * 3 + room.y) % 4], x - 4, y - 4);
    if (room.marked.has(i)) { // 符文石：刻着发光的符文
      ctx.save(); ctx.translate(x, y); FL.runeGlow(ctx, 0.75 + Math.sin(g.tick * 0.1) * 0.25); ctx.restore();
    }
  }
  for (const t of room.exits || (room.trapdoor ? [room.trapdoor] : [])) { // 通往下一层的深坑；岔路时有两个，各写着去处
    const idle = t.armed === false, grow = idle ? Math.min(1, (g.tick - t.born) / 40) : 1; // 刚开出来：从小到大张开，没激活时是半透明的
    ctx.save(); ctx.translate(t.x, t.y); ctx.scale(0.4 + grow * 0.6, 0.4 + grow * 0.6); if (idle) ctx.globalAlpha = 0.55; drawExitArt(ctx, T, g.tick); ctx.restore();
    if (idle && Math.hypot(g.player.x - t.x, g.player.y - t.y) < 46 && g.tick - t.born >= 30) label(ctx, '走开再踩上来', t.x, t.y - 30, 13, '#ffe680'); // 你正站在上面：提示要先走开
    const to = REALM[t.realm];
    if (!to) label(ctx, '出口', t.x, t.y + 42, 14);
    else { label(ctx, to.name, t.x, t.y + 44, 17); label(ctx, to.from, t.x, t.y + 63, 12, T.glow); }
  }
  if (room.type === 'shop') { // 摆渡人卡戎
    const x = RW / 2, y = RH / 2 - 120;
    ctx.save(); ctx.translate(x, y); K.lw = 2; drawFerryman(ctx, g.tick); K.lw = 1.5; ctx.restore();
    txt(ctx, '渡口', x + 102, y - 14, 19, C.ivory);
  }
  for (const pk of room.pickups) drawPickup(ctx, pk, g.tick);
  const bobAt = x => Math.sin(g.tick * 0.06 + x) * 3;
  for (const pd of room.pedestals) {
    const it = ITEM_MAP[pd.item], b = bobAt(pd.x);
    drawStand(ctx, pd.x, pd.y);
    glow(ctx, pd.x, pd.y - 14 + b, 30 + Math.sin(g.tick * 0.1) * 3, 'rgba(255,225,130,0.9)', 0.5);
    itemMedal(ctx, pd.x, pd.y - 14 + b, 30, pd.item, Math.sin(g.tick * 0.04) * 0.08);
    label(ctx, it.name, pd.x, pd.y + 36, 14);
    if (pd.cost) { for (let k = 0; k < pd.cost; k++) drawHeart(ctx, pd.x + (k - (pd.cost - 1) / 2) * 20 - 8, pd.y + 50, 7, 2); label(ctx, '换', pd.x + pd.cost * 10 + 6, pd.y + 58, 13, '#ff8a7a'); }
    if (pd.group && pd === room.pedestals[0]) label(ctx, room.pedestals.filter(q => q.group).length >= 3 ? '三选一' : '二选一', RW / 2, pd.y - 72, 18, '#ffe680');
  }
  for (const gd of room.goods) {
    const b = bobAt(gd.x), y = gd.y - 10 + b, can = g.player.coins >= g.price(gd);
    shadow(ctx, gd.x, gd.y + 14, 13);
    if (gd.kind === 'item') itemMedal(ctx, gd.x, y, 30, gd.item);
    else if (gd.kind === 'heart') drawHeart(ctx, gd.x, y - 10, 11, 2);
    else if (gd.kind === 'key') drawKey(ctx, gd.x, y, 10);
    else if (gd.kind === 'ink') drawHeart(ctx, gd.x, y - 10, 11, 2, C.soul);
    else if (gd.kind === 'pocket') drawPocketIcon(ctx, gd.pk, gd.x, y, 1.3);
    else drawBomb(ctx, gd.x - 2, y, 10, g.tick, false);
    UI.priceTag(ctx, gd.x, gd.y + 32);
    drawCoin(ctx, gd.x - 9, gd.y + 32, 5.5, false);
    txt(ctx, String(g.price(gd)), gd.x + 8, gd.y + 32, 15, can ? C.ink : C.red);
    if (gd.kind === 'item') label(ctx, ITEM_MAP[gd.item].name, gd.x, gd.y - 46, 14);
    if (gd.sale) label(ctx, '半价', gd.x + 30, gd.y + 14, 12, '#ffe680');
  }
  for (const b of g.bombs) {
    const pulse = 1 + Math.sin((90 - b.t) * (0.15 + (90 - b.t) * 0.006)) * 0.12;
    shadow(ctx, b.x, b.y + 12, 11);
    drawBomb(ctx, b.x, b.y, 10 * pulse, g.tick, b.t < 45 && b.t % 10 < 5);
  }
}

// 玩家的火花
function drawShot(ctx, b) {
  ctx.globalAlpha = b.ghost ? 0.45 : 1;
  if (b.lob) at(ctx, b.x, b.y, 1, () => TH.firepot(ctx, b.r, b.life)); // 希腊火：一只着火的陶罐
  else if (b.spirit && !b.gold) { ctx.globalAlpha *= 0.82; FX.twinkle(ctx, b.x - b.vx * 1.6, b.y - b.vy * 1.6, b.r * 0.9, '#d6f4ff', 0, b.life * 0.3); at(ctx, b.x, b.y, 1, () => TH.spark(ctx, b.r, b.crit || b.mark ? '#ff9ab0' : '#8fe0ff', '#f4fdff'), Math.atan2(b.vy, b.vx)); } // 灵体火花：青白色、半透明，身后拖一点星
  else { const col = b.gold ? '#ffd65a' : b.crit || b.mark ? '#ff5a4a' : b.fam ? '#9fb0c9' : C.fire; at(ctx, b.x, b.y, 1, () => TH.spark(ctx, b.r, col, C.fireHot), Math.atan2(b.vy, b.vx)); }
  ctx.globalAlpha = 1;
}

// 各种攻击方式的武器本体（可以同时存在多种）
// 画一个出手者名下的东西：蓄力环、锤子、火柱、宝珠、准星。本体和影子用的是同一份画法
let ghostLayer = null;
function drawGhostWeapons(ctx, g) { // 影子的那份先画到一张离屏图上，再整体半透明贴回来
  const c = g.player.clone;
  if (!c) return;
  ghostLayer ||= mk(RW, RH);
  const gc = ghostLayer.getContext('2d');
  gc.clearRect(0, 0, RW, RH);
  drawWeapons(gc, g, c);
  ctx.globalAlpha = 0.45; blit(ctx, ghostLayer, 0, 0); ctx.globalAlpha = 1;
}
function drawWeapons(ctx, g, p = g.player) {
  const s = g.stats, w = s.w, t = g.tick;
  if ((w.brim || w.blade) && p.wCharge > 0) { // 蓄力环
    FX.chargeRing(ctx, p.x, p.y - 4, p.r + 12, p.wCharge / g.chargeNeed(), t);
  }
  if (p.blade) { // 妙尔尼尔：雷神之锤
    const b = p.blade, hold = b.mode === 'hold', jit = hold && p.wCharge > 0 ? (h(t) - 0.5) * Math.min(4, p.wCharge / 12) : 0;
    ctx.save(); ctx.translate(b.x + jit, b.y - 3 - jit); ctx.rotate(hold ? Math.atan2(b.dy, b.dx) : t * 0.7);
    TH.hammer(ctx, b.fire, !hold || p.wCharge > 20);
    ctx.restore();
  }
  if (p.beamT > 0 && w.brim) { // 天火（可能有多道）
    const max = p.beamMax || 32, env = Math.min(1, p.beamT / 6) * Math.min(1, (max + 1 - p.beamT) / 3);
    for (const ray of g.beamRays(p)) {
      const { x: ox, y: oy, ux, uy } = ray, half = (22 + 5 * (s.multishot - 1)) * env * (0.55 + Math.min(1, ray.k) * 0.45);
      let L = 2000;
      if (ux > 1e-6) L = Math.min(L, (RW - ox) / ux); else if (ux < -1e-6) L = Math.min(L, -ox / ux);
      if (uy > 1e-6) L = Math.min(L, (RH - oy) / uy); else if (uy < -1e-6) L = Math.min(L, -oy / uy);
      FX.fireBeam(ctx, ox, oy, ux, uy, L, half, t, w.lob);
    }
  }
  if (p.orb) { // 宝珠
    const o = p.orb;
    FX.tether(ctx, p.x, p.y, o.x, o.y - 6, t);
    shadow(ctx, o.x, o.y + o.r, o.r * 0.9);
    at(ctx, o.x, o.y - 6, 1, () => TH.orb(ctx, o.r, t, w.lob, w.blade));
  }
  if (p.aim) { // 陨星的准星
    const a = p.aim;
    at(ctx, a.x, a.y, 1, () => FX.reticle(ctx, t));
    if (w.brim && p.wCharge > 0) { const c = Math.min(1, p.wCharge / g.chargeNeed()); FX.gatherRing(ctx, a.x, a.y, 115 - c * 85, c, t); }
  }
  for (const d of g.drops) { // 从天而降的陨星
    FX.meteor(ctx, d.x, d.y, d.r / 58, 1 - d.t / d.max, d.t * 15, t);
  }
}

function drawFx(ctx, f, tick) { // 画法在 art/fx.js；飘字留在这里
  if (f.k === 'text') { const a = f.t / f.max; ctx.globalAlpha = Math.min(1, a * 2); label(ctx, f.text, f.x, f.y - (1 - a) * 20, 17, '#ffe680'); ctx.globalAlpha = 1; }
  else FX.drawFxArt(ctx, f, tick);
}

// 说明面板：羊皮纸底、青铜边
function drawPanel(ctx, x, y, w, hh) { UI.panel(ctx, x, y, w, hh); }

// ---------- 介绍：走近道具、货架、交互物、消耗品就显示 ----------
function wrap(ctx, s, maxW) {
  const lines = []; let cur = '';
  for (const ch of s) { if (ctx.measureText(cur + ch).width > maxW && cur) { lines.push(cur); cur = ch; } else cur += ch; }
  if (cur) lines.push(cur);
  return lines;
}
const GOODS_TIP = { ink: ['魂心', '一颗魂心：先于红心扣除，和心之容器共用 12 格'], heart: ['红心', '回复一颗心'], key: ['钥匙', '打开上锁的宝库或宝箱'], bomb: ['炸弹', '按 E 放下，炸怪也炸石块，还能炸开密室的墙'] };
function drawTip(ctx, g) {
  if (g.state !== 'play') return false;
  const p = g.player;
  let best = null, bd = 86, prop = null;
  for (const k of [...g.room.pedestals, ...g.room.goods]) { const d = Math.hypot(k.x - p.x, k.y - p.y); if (d < bd) { bd = d; best = k; } }
  for (const k of g.room.pickups) { // 地上的泥板和灵药
    if (k.type !== 'card' && k.type !== 'pill') continue;
    const d = Math.hypot(k.x - p.x, k.y - p.y);
    if (d < Math.min(bd, 64)) { bd = d; best = k; prop = { ...g.describe(k), pocket: true }; }
  }
  if (best && best.kind === 'pocket') prop = { ...g.describe(best.pk), pocket: true };
  for (const [i, pr] of g.room.props) { // 交互物
    if (pr.kind === 'pot') continue;
    const x = (i % COLS + 0.5) * TILE, y = (((i / COLS) | 0) + 0.5) * TILE, d = Math.hypot(x - p.x, y - p.y);
    if (d < bd) { bd = d; best = { x, y }; prop = PROPS[pr.kind]; }
  }
  if (!best) return false;
  const it = best.item ? ITEM_MAP[best.item] : null;
  const title = prop ? prop.name || prop.title : it ? it.name : GOODS_TIP[best.kind][0];
  let desc = prop ? prop.desc : it ? it.desc : GOODS_TIP[best.kind][1];
  const tag = prop ? (prop.pocket ? prop.tag : `交互 · 每次 ${prop.cost}`) : it ? (it.active ? (it.charge ? `主动 · 按 Q · 充能 ${it.charge} 房` : '主动 · 按 Q · 随时可用') : it.weapon ? '攻击方式 · 可叠加' : '被动') : '消耗品';
  if (prop && prop.pocket && p.pocket) desc += `（会换下口袋里的「${g.describe(p.pocket).title}」）`;
  if (it && it.active && p.active && p.active !== best.item) desc += `（会换下「${ITEM_MAP[p.active].name}」）`;
  if (best.cost) desc += `　代价：${best.cost} 颗心之容器（永久）`;
  if (best.group) desc += '　（只能拿一件，拿了这个其余的就消失）';
  const w = 340, icon = !!it; // 道具的介绍左上角带它的图标
  ctx.font = `15px ${FONT}`;
  const lines = wrap(ctx, desc, w - 44), hh = 62 + lines.length * 20;
  const x = Math.min(RW - w / 2 - 10, Math.max(w / 2 + 10, best.x));
  let y = best.y - 62 - hh / 2; if (y - hh / 2 < 8) y = best.y + 64 + hh / 2;
  drawPanel(ctx, x, y, w, hh);
  const l = x - w / 2 + 22, top = y - hh / 2;
  if (icon) itemMedal(ctx, l + 11, top + 25, 26, best.item);
  txt(ctx, title, l + (icon ? 30 : 0), top + 25, 20, C.ink, 'left');
  UI.tagPill(ctx, x + w / 2 - 20, top + 25, tag, it && it.active ? C.blue : it && it.weapon ? '#8a5a1f' : prop ? '#5a544c' : '#a3261e', FONT);
  UI.rule(ctx, x, top + 44, w - 44);
  ctx.font = `15px ${FONT}`; ctx.textAlign = 'left'; ctx.textBaseline = 'middle'; ctx.fillStyle = '#3a2f22';
  lines.forEach((ln, i) => ctx.fillText(ln, l, top + 62 + i * 20));
  return true;
}

// ---------- 大地图（按住 Tab） ----------
export function mapLayout(g) {
  const known = new Set();
  for (const r of g.rooms.values()) { if (r.seen) known.add(r); if (r.visited) { known.add(r); for (const nb of Object.values(g.neighbors(r))) known.add(nb); } }
  let x0 = 99, y0 = 99, x1 = -1, y1 = -1;
  for (const r of known) { x0 = Math.min(x0, r.x); y0 = Math.min(y0, r.y); x1 = Math.max(x1, r.x); y1 = Math.max(y1, r.y); }
  // 格子尽量大（里面要放得下看得清的小图标），地图太大放不下时再整体缩小
  const nx = x1 - x0 + 1, ny = y1 - y0 + 1, k = Math.min(1, (VIEW_W - 130) / (nx * 98 - 12), (VIEW_H - HUD - 236) / (ny * 72 - 12));
  const cw = Math.max(52, 86 * k), ch = Math.max(36, 60 * k), gap = Math.max(8, 12 * k), W = nx * (cw + gap) - gap, H = ny * (ch + gap) - gap;
  const ox = (VIEW_W - W) / 2 - x0 * (cw + gap), oy = HUD + (VIEW_H - HUD - H) / 2 - y0 * (ch + gap);
  return { known, cw, ch, gap, W, H, ox, oy, pos: r => [ox + r.x * (cw + gap), oy + r.y * (ch + gap)] };
}
export function mapCellAt(g, px, py) {
  const L = mapLayout(g);
  for (const r of L.known) { const [x, y] = L.pos(r); if (px >= x - 4 && px <= x + L.cw + 4 && py >= y - 4 && py <= y + L.ch + 4) return r; }
  return null;
}
// 一个房间里还留着的东西：没拿的道具、没买的货、地上的掉落、能互动的实体。每项带名字和一个"在原点画自己"的函数
const PROP_GLYPH = { lock: '锁', beggar: '僧', slot: '签', altar: '血', smith: '匠', ghoul: '鬼', censer: '香', box: '奉' };
const PICK_NAME = { half: '半颗红心', heart: '红心', ink: '魂心', coin: '银币', coin5: '金币', key: '钥匙', bomb: '炸弹', chest: '宝箱', lchest: '上锁的宝箱' };
function roomContents(g, r) {
  const out = [], seen = new Map();
  const add = (key, name, drawFn) => { const o = seen.get(key); if (o) { o.n++; return; } const e = { name, draw: drawFn, n: 1 }; seen.set(key, e); out.push(e); };
  const simple = (type, tag = '') => {
    const name = PICK_NAME[type] + tag;
    if (type === 'half' || type === 'heart' || type === 'ink') add(type + tag, name, c => drawHeart(c, 0, -8, 9, type === 'half' ? 1 : 2, type === 'ink' ? C.soul : C.red));
    else if (type === 'coin' || type === 'coin5') add(type + tag, name, c => drawCoin(c, 0, 0, 9, type === 'coin5'));
    else if (type === 'key') add(type + tag, name, c => drawKey(c, 0, 0, 9));
    else if (type === 'bomb') add(type + tag, name, c => drawBomb(c, -1, 1, 9, 0, false));
    else add(type + tag, name, c => { c.scale(0.8, 0.8); drawChest(c, 0, 0, type === 'lchest'); });
  };
  const pocket = (k, tag = '') => { const d = g.describe(k); add('pk' + k.type + k.id + tag, (d.name || d.title) + tag, c => drawPocketIcon(c, k, 0, 0, 1)); };
  for (const [, pr] of r.props) if (PROP_GLYPH[pr.kind]) add('pr' + pr.kind, PROPS[pr.kind].name, c => { c.translate(0, 2); c.scale(0.56, 0.56); drawPropArt(c, { kind: pr.kind, hp: 3 }, 0, true); }); // 能互动的东西排最前
  for (const pd of r.pedestals) add('it' + pd.item + (pd.cost ? 'c' : ''), ITEM_MAP[pd.item].name + (pd.cost ? '（换心）' : ''), c => itemMedal(c, 0, 0, 24, pd.item));
  for (const gd of r.goods) { if (gd.kind === 'item') add('gd' + gd.item, ITEM_MAP[gd.item].name + '（售）', c => itemMedal(c, 0, 0, 24, gd.item)); else if (gd.kind === 'pocket') pocket(gd.pk, '（售）'); else simple(gd.kind, '（售）'); }
  for (const pk of r.pickups) { if (pk.type === 'card' || pk.type === 'pill') pocket(pk); else if (PICK_NAME[pk.type]) simple(pk.type); }
  return out;
}
function drawMini(ctx, e, x, y, k) { ctx.save(); ctx.translate(x, y); ctx.scale(k, k); e.draw(ctx); ctx.restore(); }
function drawMap(ctx, g, cursor) {
  const L = mapLayout(g), { cw, ch } = L;
  ctx.fillStyle = 'rgba(4,3,2,0.82)'; ctx.fillRect(0, HUD, VIEW_W, VIEW_H - HUD);
  const cx = VIEW_W / 2, cy = HUD + (VIEW_H - HUD) / 2;
  drawPanel(ctx, cx, cy + 6, Math.max(L.W + 90, 560), L.H + 220);
  txt(ctx, `${realmOf(g).name} · 地图`, cx, cy - L.H / 2 - 58, 24, C.ink);
  UI.rule(ctx, cx, cy - L.H / 2 - 36, 300);
  ctx.lineCap = 'round';
  for (const r of L.known) for (const [d, nb] of Object.entries(g.neighbors(r))) {
    if ((d !== 'E' && d !== 'S') || !L.known.has(nb) || (!r.visited && !nb.visited)) continue;
    const [x, y] = L.pos(r), [nx, ny] = L.pos(nb);
    ctx.beginPath(); ctx.moveTo(x + cw / 2, y + ch / 2); ctx.lineTo(nx + cw / 2, ny + ch / 2); ctx.strokeStyle = C.ink; ctx.lineWidth = 9; ctx.stroke(); ctx.strokeStyle = '#c9b88e'; ctx.lineWidth = 5.4; ctx.stroke(); // 走廊：一条带墨边的浅色路
  }
  ctx.lineCap = 'butt';
  let cur = null;
  for (const r of L.known) {
    const [x, y] = L.pos(r);
    UI.mapCell(ctx, x, y, cw, ch, r.visited);
    const kind = ROOM_MARK[r.type] ? r.type : r.type === 'start' ? 'start' : null;
    const ms = ch / 60; // 格子里的东西跟着格子大小缩放
    if (kind) at(ctx, x + cw / 2, y + ch * (r.visited ? 0.34 : 0.5), 0.95 * Math.max(0.8, ms), () => UI.roomBadge(ctx, kind));
    else if (!r.visited) txt(ctx, '？', x + cw / 2, y + ch / 2, 22, 'rgba(22,19,15,0.55)');
    if (r.locked) at(ctx, x + cw - 10, y + 11, 1, () => UI.padlock(ctx));
    if (r.visited) { // 房间里还留着的东西，沿格子下沿排一行小图标，放不下的写 +n
      const list = roomContents(g, r), step = 16.5 * ms, max = Math.max(1, Math.floor((cw - 6 - (r === g.room ? 15 * ms : 0)) / step));
      if (list.length) { ctx.fillStyle = 'rgba(60,40,20,0.14)'; ctx.beginPath(); ctx.roundRect(x + 3, y + ch - 21 * ms, cw - 6, 18 * ms, 3); ctx.fill(); } // 图标底下垫一条浅色的托
      list.slice(0, max).forEach((e, k) => drawMini(ctx, e, x + 4 + step / 2 + k * step, y + ch - 11.5 * ms, 0.66 * ms));
      if (list.length > max) { ctx.font = `bold 10px ${FONT}`; ctx.textAlign = 'left'; ctx.textBaseline = 'middle'; ctx.fillStyle = C.red; ctx.fillText('+' + (list.length - max), x + cw - 16, y + ch - 26 * ms); }
    }
    if (r === g.room) { ctx.save(); ctx.translate(x + cw - 11 * ms, y + ch - 14 * ms); ctx.scale(0.62 * ms, 0.62 * ms); drawHero(ctx, g.char, 0, 0, 13, g.tick, 0, 1, false, false); ctx.restore(); }
    if (cursor && r.x === cursor.x && r.y === cursor.y) cur = r;
  }
  let msg = '方向键 / WASD 选房间';
  if (cur) {
    const [x, y] = L.pos(cur), ok = g.canTeleport(cur);
    ctx.setLineDash(ok ? [] : [6, 5]); ctx.beginPath(); ctx.roundRect(x - 5, y - 5, cw + 10, ch + 10, 7);
    if (ok) { ctx.strokeStyle = C.ink; ctx.lineWidth = 6; ctx.stroke(); }
    ctx.strokeStyle = ok ? '#e2532a' : 'rgba(22,19,15,0.6)'; ctx.lineWidth = ok ? 3.2 : 3; ctx.stroke(); ctx.setLineDash([]);
    if (ok) for (const [sx, sy] of [[-1, -1], [1, -1], [1, 1], [-1, 1]]) FX.twinkle(ctx, x + cw / 2 + sx * (cw / 2 + 5), y + ch / 2 + sy * (ch / 2 + 5), 5, '#ffe680', 1, g.tick * 0.05);
    msg = ok ? '回车 / 空格 / 点击：传送到这里' : cur === g.room ? '你就在这里' : !g.room.cleared ? '战斗中不能传送' : '还没去过，不能传送';
  }
  txt(ctx, msg, cx, cy + L.H / 2 + 34, 18, cur && g.canTeleport(cur) ? '#a3261e' : '#4a3a26');
  // 选中的房间：把里面的东西放大列出来，下面写名字
  const detail = cur && cur.visited ? roomContents(g, cur) : [];
  ctx.font = `13px ${FONT}`; ctx.fillStyle = '#6a5a45'; ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
  if (detail.length) {
    const step = Math.min(34, 500 / detail.length), sx0 = cx - ((detail.length - 1) * step) / 2;
    detail.forEach((e, k) => { drawMini(ctx, e, sx0 + k * step, cy + L.H / 2 + 62, 0.9); if (e.n > 1) { ctx.font = `bold 11px ${FONT}`; ctx.fillStyle = C.ink; ctx.fillText('×' + e.n, sx0 + k * step + 11, cy + L.H / 2 + 71); } });
    let names = detail.map(e => e.name + (e.n > 1 ? '×' + e.n : '')).join('、');
    if (cur.type === 'shop') names = names.replaceAll('（售）', ''); // 商店里全是卖的，不用每件都标
    ctx.font = `13px ${FONT}`; ctx.fillStyle = '#4a3a26';
    while (ctx.measureText(names).width > 520 && names.length > 4) names = names.slice(0, -2) + '…';
    ctx.fillText(names, cx, cy + L.H / 2 + 88);
  } else ctx.fillText(cur && cur.visited ? '这间房里没有留下东西　　松开 Tab 关闭' : '格子里的小图标：没拿的道具、掉落和能互动的东西　　松开 Tab 关闭', cx, cy + L.H / 2 + 64);
}

// ---------- 顶栏 ----------
const MINI = { boss: '#d2452f', treasure: '#e0b84a', shop: '#5f9ac9', dark: '#9a5cc9', light: '#fff3bf', hidden: '#9a9288' };
function drawHud(ctx, g, T) {
  const p = g.player;
  UI.hudBar(ctx, VIEW_W, HUD, T.trim);
  // 血条：每个格子的位置是固定的（每行 9 颗，最多两行），多一颗少一颗都不会让别的心挪位置
  // 上排永远是心之容器，下排永远是魂心，都从最左边排起：哪一种变了都不会挤动另一种，受伤时也不抖
  const red = p.maxHp / 2, souls = Math.ceil(p.armor / 2);
  for (let i = 0; i < red; i++) { const v = p.hp - i * 2; drawHeart(ctx, 16 + i * 14.4, 7, 6, v >= 2 ? 2 : v === 1 ? 1 : 0, C.red); }
  for (let i = 0; i < souls; i++) { const v = p.armor - i * 2; drawHeart(ctx, 16 + i * 14.4, 29, 6, v >= 2 ? 2 : 1, C.soul); }
  const cx = 196;
  drawCoin(ctx, cx, 27, 8, false); txt(ctx, String(p.coins).padStart(2, '0'), cx + 14, 27, 18, C.ivory, 'left');
  drawKey(ctx, cx + 62, 27, 7); txt(ctx, String(p.keys).padStart(2, '0'), cx + 78, 27, 18, C.ivory, 'left');
  drawBomb(ctx, cx + 122, 29, 7.5, 0, false); txt(ctx, String(p.bombs).padStart(2, '0'), cx + 138, 27, 18, C.ivory, 'left');
  // 层数圆章 + 冥界名
  const realm = realmOf(g);
  at(ctx, 400, 27, 1, () => UI.floorCrest(ctx, T.brick, T.trim, ROMAN[g.floor] || String(g.floor)));
  txt(ctx, realm.name, 426, 19, 18, C.ivory, 'left');
  ctx.font = `12px ${FONT}`; ctx.fillStyle = '#9a917c'; ctx.textAlign = 'left'; ctx.fillText(`${g.char.name}${g.god ? ' · 无敌' : ''}`, 427, 41);
  // 主动道具栏
  const ax = 566, ay = 27;
  const it = p.active ? ITEM_MAP[p.active] : null, full = it && p.charge >= it.charge;
  UI.slot(ctx, ax, ay, 38, 38, full && Math.sin(g.tick * 0.12) > -0.6);
  if (it) {
    ctx.globalAlpha = full ? 1 : 0.5; itemMedal(ctx, ax, ay, 30, p.active); ctx.globalAlpha = 1;
    UI.chargePips(ctx, ax + 24, ay + 19, 38, it.charge, p.charge);
  }
  UI.keyHint(ctx, ax - 29, ay + 1, 'Q');
  // 口袋栏
  const px = 636;
  UI.slot(ctx, px, ay, 32, 38, false);
  if (p.pocket) drawPocketIcon(ctx, p.pocket, px, ay, 1.15);
  UI.keyHint(ctx, px - 26, ay + 1, 'F');
  // 小地图
  const cw = 13, ch = 8, mw = 9 * (cw + 2) + 8, ox = VIEW_W - mw - 8, oy = 3;
  UI.miniFrame(ctx, ox - 5, oy - 0.5, mw + 2, HUD - 11);
  const known = new Set();
  for (const r of g.rooms.values()) { if (r.seen) known.add(r); if (r.visited) { known.add(r); for (const nb of Object.values(g.neighbors(r))) known.add(nb); } }
  for (const r of known) {
    const ry = r.y - g.room.y + 2;
    if (ry < 0 || ry > 4) continue;
    const x = ox + r.x * (cw + 2), y = oy + 1 + ry * (ch + 2);
    UI.miniCell(ctx, x, y, cw, ch, MINI[r.type] || (r.visited ? '#cfc6b0' : '#5a544a'), r === g.room);
  }
}

export function draw(ctx, g, ui = {}) {
  const A = assets(realmOf(g).theme), T = A.T;
  // 转场按游戏帧算，暂停单步时也对得上
  const floorCard = 110 - (g.tick - g.floorTick), fade = Math.max(14 - (g.tick - g.roomTick), g.floorTick ? 26 - (g.tick - g.floorTick) : 0);
  ctx.setTransform(SS, 0, 0, SS, OX * SS, OY * SS);
  ctx.globalAlpha = 1;
  ctx.save(); ctx.beginPath(); ctx.rect(0, 0, VIEW_W, VIEW_H); ctx.clip(); // 震屏时也不画到游戏画面外面去
  ctx.fillStyle = T.wall; ctx.fillRect(0, 0, VIEW_W, VIEW_H);
  noteBossShots(g);
  ctx.save();
  const sh = g.shake || 0;
  ctx.translate(TILE + (h(g.tick) - 0.5) * sh, HUD + TILE + (h(g.tick + 50) - 0.5) * sh);
  drawRoom(ctx, g, A);
  ctx.save(); ctx.beginPath(); ctx.rect(-2, -2, RW + 4, RH + 4); ctx.clip();
  if (g.player.clone) { const c = g.player.clone; ctx.globalAlpha = 0.32; drawHero(ctx, g.char, c.x, c.y, g.player.r, g.tick, c.face[0], c.face[1], true, g.stats.flying); ctx.globalAlpha = 1; } // 二重身
  const actors = g.enemies.map(e => [e.y, e]); actors.push([g.player.y, null]); actors.sort((a, b) => a[0] - b[0]);
  for (const [, e] of actors) e ? drawEnemy(ctx, g, e) : drawPlayer(ctx, g);
  for (const b of g.allies) { // 圣甲虫
    at(ctx, b.x, b.y - 4, 1, () => TH.beetle(ctx), Math.atan2(b.fy || 0, b.fx || 1));
  }
  for (const b of g.shots) drawShot(ctx, b);
  drawGhostWeapons(ctx, g);
  drawWeapons(ctx, g);
  for (const b of g.bullets) { // 敌方子弹：品红，和你的橙色火花在五种地面上都分得清
    if (b.sun) { // 凯布利的日轮
      at(ctx, b.x, b.y, 1, () => FX.sunDisc(ctx, b.r, g.tick));
      continue;
    }
    if (b.ice) { at(ctx, b.x, b.y, 1, () => FX.iceShard(ctx, b.r), Math.atan2(b.vy, b.vx) + Math.PI / 2); continue; }
    at(ctx, b.x, b.y, 1, () => TH.hexOrb(ctx, b.r, g.tick + b.x));
  }
  for (const f of g.fx) drawFx(ctx, f, g.tick);
  if (g.room.type === 'dark') { ctx.fillStyle = `rgba(70,10,60,${0.12 + 0.04 * Math.sin(g.tick * 0.05)})`; ctx.fillRect(0, 0, RW, RH); }
  if (g.freeze > 0) { ctx.fillStyle = `rgba(120,190,255,${0.2 * Math.min(1, g.freeze / 30)})`; ctx.fillRect(0, 0, RW, RH); }
  blit(ctx, vignette, 0, 0);
  if (g.room.type === 'boss' && !g.room.cleared) blit(ctx, vignette, 0, 0);
  if (g.hurtFlash > 0) { const a = g.hurtFlash / 20; ctx.fillStyle = `rgba(220,40,30,${a * 0.26})`; ctx.fillRect(0, 0, RW, RH); ctx.globalAlpha = a; blit(ctx, vignette, 0, 0); blit(ctx, vignette, 0, 0); ctx.globalAlpha = 1; } // 受击：闪红加压暗四角
  if (g.state === 'dying') { const q = 1 - g.deathT / 95; ctx.fillStyle = `rgba(6,4,10,${q * 0.6})`; ctx.fillRect(0, 0, RW, RH); }
  const tipShown = drawTip(ctx, g);
  if (g.player.hp + g.player.armor <= 2 && g.player.maxHp + g.player.armor > 2 && g.state === 'play') { ctx.fillStyle = `rgba(192,57,43,${0.07 + 0.05 * Math.sin(g.tick * 0.12)})`; ctx.fillRect(0, 0, RW, RH); }
  ctx.restore();

  const bosses = g.enemies.filter(e => e.boss);
  if (bosses.length) {
    const REST = [340, 80, 0]; // 息壤：还没裂出来的那些小块的血也算在血条里
    const hp = bosses.reduce((s, e) => s + Math.max(0, e.hp) + (e.bossId === 'xirang' ? REST[e.gen] : 0), 0);
    const b0 = bosses[0], max = b0.barMax || (b0.mini ? b0.maxHp : ALL_BOSSES.find(b => b.id === b0.bossId).hp * (b0.bossId === 'shuangzi' ? 2 : 1)), w = 420;
    // 固定画在房间下方的墙上：不挡战场，也就不用再变透明
    const by = RH + 26;
    UI.bossBar(ctx, RW / 2 - w / 2, by, w, hp / max);
    label(ctx, bosses[0].name, RW / 2, by - 13, 16);
  }
  if (g.banner && g.state === 'play' && !tipShown) { // 正在看介绍时，不让横幅挡住
    ctx.globalAlpha = Math.min(1, g.banner.t / 25);
    drawPanel(ctx, RW / 2, 52, 400, 72);
    txt(ctx, g.banner.title, RW / 2, 38, 22, C.ink); UI.rule(ctx, RW / 2, 54, 240);
    ctx.font = `14px ${FONT}`; ctx.fillStyle = '#4a3a26'; ctx.textAlign = 'center'; ctx.fillText(g.banner.desc.length > 27 ? g.banner.desc.slice(0, 26) + '…' : g.banner.desc, RW / 2, 70);
    ctx.globalAlpha = 1;
  }
  if (floorCard > 0 && g.state === 'play' && !tipShown) { // 进入新一层时的大字（正在看介绍时不显示）
    const a = Math.min(1, floorCard / 30) * Math.min(1, (110 - floorCard) / 12), realm = realmOf(g);
    ctx.globalAlpha = a; label(ctx, realm.name, RW / 2, RH / 2 - 70, 60); UI.flourish(ctx, RW / 2, RH / 2 - 30, 260, T.glow); label(ctx, `第 ${ROMAN[g.floor]} 层 · ${realm.from}`, RW / 2, RH / 2 - 8, 18, T.glow); ctx.globalAlpha = 1;
  }
  if (fade > 0) { ctx.fillStyle = `rgba(0,0,0,${Math.min(1, fade / 14)})`; ctx.fillRect(-TILE, -TILE, RW + TILE * 2, RH + TILE * 2); }
  if (g.state === 'dead' || g.state === 'win') {
    ctx.fillStyle = 'rgba(4,3,2,0.8)'; ctx.fillRect(-TILE, -TILE, RW + TILE * 2, RH + TILE * 2);
    const win = g.state === 'win';
    txt(ctx, win ? realmOf(g).end || '混沌归寂' : '魂归冥土', RW / 2, RH / 2 - 58, 76, win ? '#ffe680' : C.ivory);
    UI.flourish(ctx, RW / 2, RH / 2 - 1, 300, win ? '#d7b257' : '#9a917c');
    if (win) for (let k = 0; k < 7; k++) FX.twinkle(ctx, RW / 2 + (k - 3) * 86, RH / 2 - 118 + Math.abs(k - 3) * 14, 7 + Math.sin(g.tick * 0.08 + k) * 3, '#ffe680', 1.2, g.tick * 0.03 + k);
    txt(ctx, `${win ? '' : '止步于' + realmOf(g).name + '　'}击杀 ${g.kills}　道具 ${g.player.items.length}`, RW / 2, RH / 2 + 22, 20, '#cfc6b0');
    txt(ctx, (g.path || []).map(r => REALM[r].name).join(' → '), RW / 2, RH / 2 + 50, 14, '#9a917c');
    txt(ctx, '按 R 再来一局　　按 Esc 回主菜单', RW / 2, RH / 2 + 74, 17, '#9a917c');
  }
  ctx.restore();
  drawHud(ctx, g, T);
  if (ui.map && g.state === 'play') drawMap(ctx, g, ui.cursor);
  ctx.restore();
}

// 选角界面用的立绘：背景是各自神话那一层的地面
const CHAR_REALM = { xingzhe: 3, luohan: 3, motong: 0, zhusha: 0, feibai: 0, tayin: 0, shuanggou: 0, canye: 1, zhenzhi: 2, tuise: 3, liubai: 3, shiyan: 4 };
export function drawPortrait(ctx, char, w, hh, tick = 0, moving = false) {
  const A = assets(['greek', 'egypt', 'norse', 'naraka', 'void'][CHAR_REALM[char.id] || 0]);
  const sc = hh / 40, z = Math.max(1, sc * 0.62);
  ctx.drawImage(A.ground, 192 * SS, 144 * SS, (w / z) * SS, (hh / z) * SS, 0, 0, w, hh);
  ctx.save(); ctx.translate(w / 2, hh / 2 + 5 * sc); ctx.scale(sc, sc);
  shadow(ctx, 0, 13, 11);
  drawHero(ctx, char, 0, 0, 13, tick, moving ? Math.sin(tick * 0.02) : 0, moving ? 0.4 : 1, moving, char.id === 'liubai');
  ctx.restore();
}
