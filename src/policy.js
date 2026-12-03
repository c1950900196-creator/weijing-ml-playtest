// 走位网络：战斗时"往哪个方向走"（九选一）。它不是从零学走位，而是给规则版的推演打"修正分"：
//   最终得分 = −(推演算出的这个方向的代价) + 网络给这个方向的修正
// 网络的最后一层初始是 0，所以没训练时它和规则版一模一样；训练只会让它在规则版的基础上变好。
// 输入里有手里的攻击方式和几项关键属性，所以它能学会"拿着不同的道具该怎么站"。
// 网络很小（111 → 48 → 9，约 5800 个参数），纯 JS，浏览器和 Node 都能跑。权重由 test/train.mjs 训练，存在 src/policy-weights.js。
import { TILE, COLS, ROWS, RW, RH } from './game.js';

export const OBS = 111, H1 = 48, ACT = 9;
export const NPARAM = OBS * H1 + H1 + H1 * ACT + ACT, LAST = OBS * H1 + H1; // LAST：最后一层从这个下标开始
export const DIR9 = [[0, 0], [1, 0], [-1, 0], [0, 1], [0, -1], [0.707, 0.707], [-0.707, 0.707], [0.707, -0.707], [-0.707, -0.707]];
const c15 = v => (v < -1.5 ? -1.5 : v > 1.5 ? 1.5 : v);
const RUSH = { charger: 1, yaksha: 1 }, RUSH_BOSS = { minuotao: 1, gonggong: 1, fenrir: 1 };
const rushOf = e => ((RUSH[e.ai] || RUSH_BOSS[e.bossId]) ? (e.state === 1 ? 0.5 : e.state === 2 ? 1 : 0) : 0);

// 把局面压成 111 个数。全部是"以自己为中心"的相对量，所以在房间哪个位置学到的东西都通用。
// velOf(e) 返回敌人这一帧的速度 [vx, vy]。
export function observe(g, target, aim, want, line, velOf, costs, out = new Float32Array(OBS)) {
  const p = g.player, s = g.stats; out.fill(0);
  let k = 0;
  out[k++] = p.x / RW; out[k++] = (RW - p.x) / RW; out[k++] = p.y / RH; out[k++] = (RH - p.y) / RH;      // 离四面墙多远
  out[k++] = s.speed / 5; out[k++] = Math.min(400, g.reach()) / 400; out[k++] = s.flying ? 1 : 0;
  { const dx = want.x - p.x, dy = want.y - p.y, d = Math.hypot(dx, dy) || 1; out[k++] = dx / d; out[k++] = dy / d; out[k++] = Math.min(300, d) / 300; } // 规则层想让它站哪
  { const tv = velOf(target); out[k++] = c15((aim.x - p.x) / 300); out[k++] = c15((aim.y - p.y) / 300); out[k++] = c15(tv[0] / 4); out[k++] = c15(tv[1] / 4);
    out[k++] = target.boss ? 1 : 0; out[k++] = target.r / 40;
    out[k++] = line && line.y !== undefined ? c15((line.y - p.y) / 100) : 0; out[k++] = line && line.x !== undefined ? c15((line.x - p.x) / 100) : 0; // 离开火线偏了多少
    out[k++] = rushOf(target); }
  // 另外三个最近的敌人
  { const near = []; for (const e of g.enemies) { if (e === target || e.dying) continue; near.push([Math.hypot(e.x - p.x, e.y - p.y), e]); }
    near.sort((a, b) => a[0] - b[0]);
    for (let i = 0; i < 3; i++, k += 6) { if (i >= near.length) continue; const e = near[i][1], v = velOf(e);
      out[k] = c15((e.x - p.x) / 300); out[k + 1] = c15((e.y - p.y) / 300); out[k + 2] = c15(v[0] / 4); out[k + 3] = c15(v[1] / 4); out[k + 4] = e.r / 40; out[k + 5] = rushOf(e); } }
  // 最近的八颗子弹：位置和速度
  { const near = []; for (const b of g.bullets) { const d = Math.hypot(b.x - p.x, b.y - p.y); if (d < 260) near.push([d, b]); }
    near.sort((a, b) => a[0] - b[0]);
    for (let i = 0; i < 8; i++, k += 4) { if (i >= near.length) continue; const b = near[i][1];
      out[k] = (b.x - p.x) / 150; out[k + 1] = (b.y - p.y) / 150; out[k + 2] = c15(b.vx / 6); out[k + 3] = c15(b.vy / 6); } }
  // 最近的两个预警圈 / 火圈
  { const near = []; for (const z of g.zones) near.push([Math.hypot(z.x - p.x, z.y - p.y) - z.r, z]);
    near.sort((a, b) => a[0] - b[0]);
    for (let i = 0; i < 2; i++, k += 4) { if (i >= near.length) continue; const z = near[i][1];
      out[k] = c15((z.x - p.x) / 150); out[k + 1] = c15((z.y - p.y) / 150); out[k + 2] = z.r / 100; out[k + 3] = z.fire ? 1 : Math.max(0, 1 - z.t / 70); } }
  // 周围八格是不是石头（会飞就不管）
  { const c = (p.x / TILE) | 0, r = (p.y / TILE) | 0; let i = 0;
    for (let dy = -1; dy <= 1; dy++) for (let dx = -1; dx <= 1; dx++) { if (!dx && !dy) continue; const nc = c + dx, nr = r + dy;
      out[k + i++] = !s.flying && (nc < 0 || nr < 0 || nc >= COLS || nr >= ROWS || g.room.rocks.has(nr * COLS + nc) || g.room.spikes.has(nr * COLS + nc)) ? 1 : 0; }
    k += 8; }
  out[k++] = Math.min(6, p.hp + p.armor) / 6;
  // 推演给九个方向算出的代价（减去最小的那个，封顶 20）
  { let mn = Infinity; for (let i = 0; i < 9; i++) if (costs[i] < mn) mn = costs[i]; for (let i = 0; i < 9; i++) out[k++] = Math.min(20, costs[i] - mn) / 5; }
  // 手里的东西：七种攻击方式 + 九项会影响站位的属性
  { const w = s.w; out[k++] = w.beam ? 1 : 0; out[k++] = w.brim ? 1 : 0; out[k++] = w.blade ? 1 : 0; out[k++] = w.lob ? 1 : 0; out[k++] = w.orb ? 1 : 0; out[k++] = w.aim ? 1 : 0; out[k++] = w.spray ? 1 : 0;
    out[k++] = s.pierce ? 1 : 0; out[k++] = s.bounce ? 1 : 0; out[k++] = s.homing ? 1 : 0; out[k++] = s.boomerang ? 1 : 0; out[k++] = s.orbit ? 1 : 0; out[k++] = s.familiar ? 1 : 0; out[k++] = s.clone ? 1 : 0; out[k++] = p.shield > 0 ? 1 : 0; out[k++] = s.explode ? 1 : 0; }
  return out;
}

const h1 = new Float32Array(H1);
export const logits = new Float32Array(ACT);
// 前向计算：logits 里是网络给九个方向的修正分。返回"−代价 + 修正"最高的方向编号
export function forward(w, x, costs) {
  for (let j = 0; j < H1; j++) { let a = w[OBS * H1 + j]; const base = j * OBS; for (let i = 0; i < OBS; i++) a += w[base + i] * x[i]; h1[j] = Math.tanh(a); }
  let best = 0, bv = -Infinity;
  for (let j = 0; j < ACT; j++) { let a = w[LAST + H1 * ACT + j]; const base = LAST + j * H1; for (let i = 0; i < H1; i++) a += w[base + i] * h1[i]; logits[j] = a; const v = a - costs[j]; if (v > bv) { bv = v; best = j; } }
  return best;
}
