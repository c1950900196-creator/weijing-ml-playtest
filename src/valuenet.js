// 估值网络：给一个"身上有什么、在第几层、是谁、多少血"的状态打分，分数 = 预计这一局最后能走多远（0 = 开局就死，1 = 通关）。
// 一件道具值多少 = 拿了之后的分数 − 拿之前的分数。因为输入是整套道具，所以它能学到搭配：
// 同一件道具，在不同的层、配不同的已有道具，估出来的价值不一样。
// AI 用它决定：纺锤要不要重抽、净室二选一拿哪件、禁室值不值得换心、商店先买哪件。
// 网络很小（约 110 → 48 → 24 → 1），权重由 test/train-value.mjs 从几千局对局里训练出来，存在 src/value-weights.js。
import { ITEMS, CHARACTERS, STAGES } from './data.js';

const IDX = Object.fromEntries(ITEMS.map((it, i) => [it.id, i])), CIDX = Object.fromEntries(CHARACTERS.map((c, i) => [c.id, i]));
export const NI = ITEMS.length, NF = STAGES.length, NC = CHARACTERS.length;
export const VIN = NI + NF + NC + 4, VH1 = 48, VH2 = 24;
export const VPARAM = VIN * VH1 + VH1 + VH1 * VH2 + VH2 + VH2 + 1;

// 状态 → 输入向量。items 是道具 id 的数组（主动道具也算在里面）
export function features(items, floor, charId, maxHp, armor, hp, coins, out = new Float32Array(VIN)) {
  out.fill(0);
  for (const id of items) { const i = IDX[id]; if (i !== undefined) out[i] = 1; }
  out[NI + Math.max(0, Math.min(NF - 1, floor - 1))] = 1;
  out[NI + NF + (CIDX[charId] || 0)] = 1;
  const o = NI + NF + NC;
  out[o] = maxHp / 24; out[o + 1] = armor / 24; out[o + 2] = hp / 24; out[o + 3] = Math.min(50, coins) / 50;
  return out;
}

export const vh1 = new Float32Array(VH1), vh2 = new Float32Array(VH2);
export function vforward(w, x) {
  for (let j = 0; j < VH1; j++) { let a = w[VIN * VH1 + j]; const base = j * VIN; for (let i = 0; i < VIN; i++) if (x[i]) a += w[base + i] * x[i]; vh1[j] = Math.tanh(a); }
  let o = VIN * VH1 + VH1;
  for (let j = 0; j < VH2; j++) { let a = w[o + VH1 * VH2 + j]; const base = o + j * VH1; for (let i = 0; i < VH1; i++) a += w[base + i] * vh1[i]; vh2[j] = Math.tanh(a); }
  o += VH1 * VH2 + VH2;
  let a = w[o + VH2]; for (let i = 0; i < VH2; i++) a += w[o + i] * vh2[i];
  return a;
}

const buf = new Float32Array(VIN);
// 当前局面的分数；add 是假设多拿的一件道具，lostHearts 是假设为它付掉几颗心之容器
export function stateValue(w, g, add = null, lostHearts = 0, alt = null) { // alt：假设血量 / 钱变成这样（献血换钱时用）
  const p = g.player, items = p.active ? [...p.items, p.active] : [...p.items];
  if (add) items.push(add);
  const maxHp = Math.max(0, p.maxHp - lostHearts * 2);
  return vforward(w, features(items, g.floor, g.char.id, maxHp, p.armor, Math.min(alt?.hp ?? p.hp, maxHp), alt?.coins ?? p.coins, buf));
}
