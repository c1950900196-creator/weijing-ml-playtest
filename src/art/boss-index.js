// Boss 画法的总入口，外加一套"动作"：
// 各个 Boss 的造型在 bosses*.js 里是按站姿画的；这里根据它这一帧在干什么，给整个身体加上动作——
//   呼吸、走路时一颠一颠地左右晃、朝行进方向前倾、冲刺时拉长并拖出风痕、
//   出招前下蹲后仰并发抖、放出子弹的一瞬间往后一坐再弹回来、换招时一跳、
//   落地时压扁并溅起一圈尘土、半血发怒时仰身暴涨并震出一圈红光。
// 只读游戏状态：上一帧的位置之类的记在 WeakMap 里，不往 Boss 身上写东西。
import { K, INK } from './kit.js';
import { BOSS_A } from './bosses.js';
import { BOSS_B } from './bosses2.js';
import { BOSS_C } from './bosses3.js';
import { BOSS_D, bossExtras } from './bosses4.js';
export { bossExtras };
const ALL = { ...BOSS_A, ...BOSS_B, ...BOSS_C, ...BOSS_D };
export function registerBosses(more) { Object.assign(ALL, more); }
export const hasBossArt = id => !!ALL[id];
export const BOSS_IDS = () => Object.keys(ALL);

// 三种体态：飘着的（神佛、亡灵）、蛇身的（贴地游走）、其余都是用脚走的
const FLOAT = new Set(['moluo', 'dizang', 'nyx', 'guanyin', 'rulai', 'wuzishu', 'quetzal', 'ereshkigal', 'shuangzi', 'izanami', 'rahu']);
const SNAKE = new Set(['meidusha', 'orochi', 'gonggong', 'nuwa', 'tiamat', 'nidhogg']);
const HEAVY = new Set(['minuotao', 'ymir', 'pangu', 'xingtian', 'budong', 'cuozi', 'fenrir', 'cyclops', 'taotie', 'xirang']); // 分量重的：落脚更沉，尘土更大

const mem = new WeakMap();
const fresh = (e, tick) => ({ tick, x: e.x, y: e.y, vx: 0, vy: 0, sp: 0, phase: 0, state: e.state, rage: e.hp < e.maxHp / 2, wind: 0, cast: -99, land: -99, roar: -99, hop: -99, step: -99, stepX: 0, stepY: 0, fast: 0 });
// 渲染那边看到它身边冒出新子弹时调用：记一次"出手"
export function bossCast(e, tick) { const m = mem.get(e); if (m && tick - m.cast > 6) m.cast = tick; }
const pulse = (tick, at, len) => { const u = (tick - at) / len; return u >= 0 && u < 1 ? 1 - u : 0; };
const clamp = (v, a, b) => Math.max(a, Math.min(b, v));

function track(e, tick) {
  let m = mem.get(e);
  if (!m) { m = fresh(e, tick); mem.set(e, m); return m; }
  const dt = tick - m.tick;
  if (dt <= 0) return m;
  if (dt > 8) { const keep = fresh(e, tick); mem.set(e, keep); return keep; }
  const dx = e.x - m.x, dy = e.y - m.y, jump = Math.hypot(dx, dy) > 60 * dt;
  if (jump) { m.vx = m.vy = 0; m.land = tick; } // 瞬移 / 跳落
  else { m.vx += (dx / dt - m.vx) * 0.4; m.vy += (dy / dt - m.vy) * 0.4; }
  const sp = Math.hypot(m.vx, m.vy);
  if (m.fast > 3.4 && sp < 1.2 && !jump) m.land = tick; // 冲刺后急停（撞墙、刹住）
  m.fast = Math.max(sp, m.fast * 0.8);
  const before = Math.floor(m.phase / Math.PI);
  m.phase += Math.min(sp, 3) * 0.16 * dt;
  if (Math.floor(m.phase / Math.PI) !== before && sp > 0.3) { m.step = tick; m.stepX = e.x; m.stepY = e.y; } // 落了一脚
  if (e.state !== m.state) { m.state = e.state; m.hop = tick; }
  const rage = e.hp < e.maxHp / 2; if (rage && !m.rage) m.roar = tick; m.rage = rage;
  const winding = e.windup > 0 || e.tele > 0 || (e.state === 1 && sp < 0.6);
  m.wind += ((winding ? 1 : 0) - m.wind) * Math.min(1, 0.22 * dt);
  m.x = e.x; m.y = e.y; m.sp = sp; m.tick = tick;
  return m;
}

// 一圈贴地的尘土：几朵小云往两边散开
function dust(c, x, y, u, size) {
  const n = 5, a = 1 - u;
  for (let k = 0; k < n; k++) {
    const s = (k - (n - 1) / 2) / ((n - 1) / 2), px = x + s * size * (0.5 + u * 1.3), py = y - Math.sin(u * Math.PI) * size * 0.16 * (1 - Math.abs(s) * 0.5), r = size * 0.2 * a * (1 - Math.abs(s) * 0.3);
    if (r < 0.6) continue;
    c.beginPath(); c.arc(px, py, r + 1.3, 0, 6.2832); c.fillStyle = INK; c.fill();
    c.beginPath(); c.arc(px, py, r, 0, 6.2832); c.fillStyle = '#d8cdb4'; c.fill();
    c.beginPath(); c.arc(px - r * 0.3, py - r * 0.3, r * 0.4, 0, 6.2832); c.fillStyle = '#f6efdc'; c.fill();
  }
}

export function drawBossArt(ctx, e, tick, fx, fy, flash, player) {
  const fn = ALL[e.bossId]; if (!fn) return false;
  const k = e.r / 34, id = e.bossId, v = { t: tick + (e.id || 0) * 13, lx: fx * 1.5, ly: fy * 1.1, fx, fy, rage: e.hp < e.maxHp / 2, p: player ? { x: (player.x - e.x) / k, y: (player.y - e.y) / k } : { x: 0, y: 100 } };
  const dying = e.dying > 0, m = dying ? (mem.get(e) || fresh(e, tick)) : track(e, tick);
  const float = FLOAT.has(id), snake = SNAKE.has(id), heavy = HEAVY.has(id), t = v.t, sp = m.sp;
  const cast = pulse(tick, m.cast, 14), land = pulse(tick, m.land, 16), roar = pulse(tick, m.roar, 44), hop = pulse(tick, m.hop, 12), wind = m.wind;
  const aiming = e.windup > 0 || e.burst > 0 || e.beamL > 0 || (id === 'cuozi' && e.state === 1); // 正在用预警线瞄你：身子不能歪，否则线就不准了
  const footY = e.y + e.r + 3;

  // —— 身体之外、贴着地面的东西：脚步的尘土、落地的一圈土、冲刺的风痕、怒吼的红圈 ——
  if (!float && !dying) {
    const st = pulse(tick, m.step, 14);
    if (st > 0 && sp > 0.5 && !snake) dust(ctx, m.stepX - Math.sign(m.vx || 1) * e.r * 0.3, m.stepY + e.r + 4, 1 - st, e.r * (heavy ? 0.62 : 0.4));
    if (land > 0) dust(ctx, e.x, footY + 2, 1 - land, e.r * (heavy ? 1.9 : 1.4));
  }
  if (sp > 3.4 && !dying) { // 风痕：身后几道长短不一的细线
    const ux = m.vx / sp, uy = m.vy / sp, n = 5;
    ctx.lineCap = 'round';
    for (let i = 0; i < n; i++) {
      const o = (i - (n - 1) / 2) * e.r * 0.42, len = e.r * (0.7 + ((i * 7 + tick) % 5) * 0.16) * Math.min(1.6, sp / 4), bx = e.x - ux * e.r * 0.9 - uy * o, by = e.y - uy * e.r * 0.9 + ux * o;
      ctx.beginPath(); ctx.moveTo(bx, by); ctx.lineTo(bx - ux * len, by - uy * len);
      ctx.strokeStyle = 'rgba(28,22,18,0.55)'; ctx.lineWidth = 3.4; ctx.stroke(); ctx.strokeStyle = 'rgba(255,246,220,0.9)'; ctx.lineWidth = 1.5; ctx.stroke();
    }
  }
  if (roar > 0) { // 怒吼：两圈往外荡的红环，外加一圈短促的尖刺
    const u = 1 - roar;
    for (const [d, lw] of [[0, 4], [0.25, 2.4]]) { const uu = u - d; if (uu <= 0) continue; ctx.beginPath(); ctx.arc(e.x, e.y, e.r * (1 + uu * 3.4), 0, 6.2832); ctx.globalAlpha = Math.min(1, roar * 2); ctx.strokeStyle = INK; ctx.lineWidth = lw + 2.2; ctx.stroke(); ctx.strokeStyle = '#ff5a4a'; ctx.lineWidth = lw; ctx.stroke(); ctx.globalAlpha = 1; }
    if (u < 0.5) for (let i = 0; i < 12; i++) { const a = i * 0.5236 + 0.2, r0 = e.r * (1.25 + u * 1.2), r1 = r0 + e.r * 0.4 * (1 - u * 2); ctx.beginPath(); ctx.moveTo(e.x + Math.cos(a) * r0, e.y + Math.sin(a) * r0); ctx.lineTo(e.x + Math.cos(a) * r1, e.y + Math.sin(a) * r1); ctx.strokeStyle = INK; ctx.lineWidth = 4.6; ctx.lineCap = 'round'; ctx.stroke(); ctx.strokeStyle = '#ffd65a'; ctx.lineWidth = 2.2; ctx.stroke(); }
  }

  // —— 身体的动作：一组叠加起来的位移、倾斜和挤压拉伸 ——
  let dx = 0, dy = 0, rot = 0, sx = 1, sy = 1;
  if (!dying) {
    const br = Math.sin(t * 0.07 + (e.id || 0)); sy += br * 0.022; sx -= br * 0.014;                     // 呼吸
    const walk = clamp(sp / 1.2, 0, 1) * (sp < 3.4 ? 1 : 0.3);
    if (float) { dy += Math.sin(t * 0.06) * 3; rot += Math.sin(t * 0.043) * 0.03; rot += clamp(m.vx * 0.03, -0.14, 0.14); } // 飘：上下浮、慢慢摆，移动时身子带一点斜
    else if (snake) { dx += Math.sin(m.phase * 1.4) * 2.4 * walk; rot += Math.sin(m.phase * 1.4 + 0.8) * 0.06 * walk + clamp(m.vx * 0.03, -0.12, 0.12); } // 蛇：左右扭着游
    else { dy -= Math.abs(Math.sin(m.phase)) * (heavy ? 3.4 : 2.6) * walk; rot += Math.sin(m.phase) * (heavy ? 0.07 : 0.055) * walk + clamp(m.vx * 0.04, -0.2, 0.2); // 走：一步一颠，左右晃，朝前倾
      const st = pulse(tick, m.step, 7); if (st > 0 && walk > 0.3) { sy -= 0.05 * st * (heavy ? 1.5 : 1); sx += 0.035 * st * (heavy ? 1.5 : 1); } }               // 每落一脚，身子往下一沉
    if (wind > 0.02 && !(id === 'cuozi' && e.state === 1)) { sy -= 0.09 * wind; sx += 0.06 * wind; dx -= fx * 4 * wind; dy -= fy * 3 * wind; dx += Math.sin(t * 1.9) * 0.9 * wind; if (!aiming) rot -= fx * 0.07 * wind; } // 前摇：下蹲、后仰、发抖
    if (cast > 0) { const s = Math.sin(cast * Math.PI); dx -= fx * 5 * cast; dy -= fy * 5 * cast; sx += 0.09 * s; sy += 0.07 * s - 0.05 * cast; }                  // 出手：往后一坐，身子一鼓再弹回
    if (hop > 0 && !float && !snake) dy -= Math.sin((1 - hop) * Math.PI) * 5;                                                                                   // 换招：原地一跳
    if (land > 0) { const s = land * land; sy -= 0.2 * s; sx += 0.15 * s; }                                                                                     // 落地 / 急停：压扁
    if (roar > 0) { const s = Math.sin(Math.min(1, (1 - roar) * 2.2) * Math.PI); sx += 0.16 * s; sy += 0.2 * s; rot += Math.sin(t * 2.3) * 0.05 * roar; dx += Math.sin(t * 3.1) * 2 * roar; } // 发怒：仰身暴涨，浑身乱颤
    if (aiming) rot = 0;
  }
  ctx.save(); ctx.translate(e.x + dx, e.y + dy); ctx.scale(k, k);
  ctx.translate(0, 34); ctx.rotate(rot); ctx.scale(sx, sy); ctx.translate(0, -34);          // 以脚底为轴
  if (sp > 3.4 && !dying) { const a = Math.atan2(m.vy, m.vx), q = Math.min(0.2, (sp - 3.4) * 0.05); ctx.rotate(a); ctx.scale(1 + q, 1 - q * 0.55); ctx.rotate(-a); } // 冲刺：顺着方向拉长
  K.flash = !!flash; K.lw = 2; fn(ctx, e, v); K.lw = 1.5; K.flash = false;
  ctx.restore();
  return true;
}
