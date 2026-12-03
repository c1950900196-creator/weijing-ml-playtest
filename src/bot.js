// 自动试玩 AI：读 Game 状态，返回一帧的输入 {mx,my,sx,sy}。
// 浏览器里按 B 开关，Node 里 test/selfplay.mjs 用它无头跑完整局。
import { TILE, COLS, ROWS, RW, RH, DIRS, DOOR_POS, ITEM_MAP } from './game.js';
import { observe, forward, DIR9 as NET_DIRS } from './policy.js';
import trained from './policy-weights.js';
import { stateValue, VPARAM } from './valuenet.js';
import valueTrained from './value-weights.js';
import { ITEMS, SHARED_POOL } from './data.js';

// 战斗走位用谁：net 有权重就让走位网络在规则版推演上加修正，没有就只用规则版
// value：估值网络的权重（道具数变了、长度对不上就作废）。explore：训练估值网络时用的随机数——让 AI 乱拿乱换，数据才覆盖得到各种搭配
export const BOT_MODE = { net: trained ? Float32Array.from(trained) : null, value: valueTrained && valueTrained.length === VPARAM ? Float32Array.from(valueTrained) : null, explore: null };

// ---------- 道具决策：拿不拿、换不换、买不买、要不要重抽 ----------
const verdicts = new WeakMap(); // 每个台座 / 货架记一次结论，道具变了才重想，免得每帧变卦
// 这件道具现在值多少（拿了之后的局面分 − 现在的局面分）。没有估值网络时返回 null
function gainOf(g, id, lostHearts = 0) { return BOT_MODE.value && !ITEM_MAP[id].extra ? stateValue(BOT_MODE.value, g, id, lostHearts) - stateValue(BOT_MODE.value, g) : null; }
function canPay(g, n) { // 和游戏里禁室付账的规则一致
  const p = g.player, red = g.stats.hpLocked ? 0 : Math.min(n, p.maxHp / 2), soul = (n - red) * 4;
  return p.armor >= soul && !(p.maxHp - red * 2 <= 0 && p.armor - soul <= 0);
}
function verdict(g, k) { // k：台座或货架上的道具。返回 { want, score }
  const old = verdicts.get(k);
  if (old && old.item === k.item && old.floor === g.floor && old.n === g.player.items.length) return old;
  const p = g.player, ex = BOT_MODE.explore, cost = k.cost || 0, gain = gainOf(g, k.item, cost);
  let want, score = gain ?? 0;
  if (ex) { want = ex() < (cost ? 0.5 : 0.9); score = ex(); } // 探索：九成拿免费的，一半概率换心，二选一随便挑
  else if (gain !== null) want = gain > (cost ? 0.008 : -0.01); // 换心要确实划算才换；免费的只要不是明显有害就拿
  else want = !cost || (p.maxHp / 2 - cost >= P.dealKeep || (p.maxHp / 2 - cost >= 1 && p.armor >= 4)); // 没有估值网络：老规矩
  if (cost && !canPay(g, cost)) want = false;
  const v = { item: k.item, floor: g.floor, n: p.items.length, want, score };
  verdicts.set(k, v); return v;
}
// 纺锤要不要转：房里摆着的道具，最好的那件还不如"这个池子里随便抽一件"的平均水平，就重抽
function shouldReroll(g, cands) {
  const p = g.player;
  if (p.active !== 'gaigao' || p.charge < ITEM_MAP.gaigao.charge || !cands.length) return false;
  if (BOT_MODE.explore) { if (g.room._botRoll === undefined) g.room._botRoll = BOT_MODE.explore() < 0.35; return g.room._botRoll && g.tick % 30 === 0; }
  if (!BOT_MODE.value || g.tick % 30) return false;
  const base = stateValue(BOT_MODE.value, g), own = new Set(p.items), shown = new Set(cands.map(k => k.item));
  let best = -Infinity; for (const k of cands) best = Math.max(best, gainOf(g, k.item, k.cost || 0));
  const pool = cands[0].pool || 'main', inPool = i => (pool === 'main' ? !i.pool : i.pool === pool || (SHARED_POOL[pool] || []).includes(i.id));
  let sum = 0, n = 0;
  for (const it of ITEMS) { if (it.active || own.has(it.id) || shown.has(it.id) || !inPool(it)) continue; sum += stateValue(BOT_MODE.value, g, it.id, cands[0].cost || 0) - base; n++; }
  return n > 0 && best < sum / n - 0.004;
}
const obsBuf = new Float32Array(111), costBuf = new Float32Array(9), velBuf = [0, 0];

const clamp = (v, a, b) => (v < a ? a : v > b ? b : v);
const D4 = Object.values(DIRS);

function stepToward(g, tx, ty) {
  const p = g.player;
  if (!g.stats.flying && g.room.rocks.size) {
    const c = clamp((p.x / TILE) | 0, 0, COLS - 1), r = clamp((p.y / TILE) | 0, 0, ROWS - 1);
    let f = g.flowField((tx / TILE) | 0, (ty / TILE) | 0, g.room.spikes);
    if (f[r * COLS + c] < 0) f = g.flowField((tx / TILE) | 0, (ty / TILE) | 0); // 被石头和地刺围死了：只好踩着地刺出去
    let best = f[r * COLS + c];
    if (best > 0) {
      for (const [dx, dy] of D4) {
        const nc = c + dx, nr = r + dy;
        if (nc < 0 || nr < 0 || nc >= COLS || nr >= ROWS) continue;
        const nd = f[nr * COLS + nc];
        if (nd >= 0 && nd < best) { best = nd; tx = (nc + 0.5) * TILE; ty = (nr + 0.5) * TILE; }
      }
    }
  }
  const dx = tx - p.x, dy = ty - p.y, l = Math.hypot(dx, dy);
  return l < 1 ? [0, 0] : [dx / l, dy / l];
}

// 找一个能直线打到目标的站位：和目标同行或同列、中间没有石块、离自己最近
function firingSpot(g, e) {
  const p = g.player;
  const f = g.flowField((p.x / TILE) | 0, (p.y / TILE) | 0, g.room.spikes);
  const ec = clamp((e.x / TILE) | 0, 0, COLS - 1), er = clamp((e.y / TILE) | 0, 0, ROWS - 1);
  const maxK = Math.max(2, Math.floor((g.reach() * 0.85) / TILE));
  let best = null, bs = Infinity;
  for (const d of D4) {
    for (let k = 1; k <= maxK; k++) {
      const c = ec + d[0] * k, r = er + d[1] * k;
      if (c < 0 || r < 0 || c >= COLS || r >= ROWS || g.room.rocks.has(r * COLS + c)) break;
      const fd = f[r * COLS + c];
      if (fd < 0) continue;
      const score = fd + (k < 3 ? (3 - k) * 5 : 0);
      if (score < bs) { bs = score; best = { c, r, d }; }
    }
  }
  return best;
}

// 在楼层图上找最近的没去过的房间，返回第一步该走的门。Boss 房放到最后。
function nextDoor(g) {
  const seen = new Set([g.room]), q = [[g.room, null]];
  let bossDir = null;
  for (let h = 0; h < q.length; h++) {
    const [room, first] = q[h];
    if (!room.visited) {
      if (room.locked && g.player.keys <= 0) continue;
      if (room.type !== 'boss') return first;
      if (!bossDir) bossDir = first;
      continue;
    }
    for (const [dir, nb] of Object.entries(g.neighbors(room))) {
      if (seen.has(nb)) continue;
      seen.add(nb); q.push([nb, first || dir]);
    }
  }
  return bossDir;
}


// ---------- 可调的参数：test/tune.mjs 用进化搜索调出来的，别手改 ----------
export const BOT_PARAMS = {
  horizon: 16,      // 往前推演多少帧
  hit: 120,         // 推演里被子弹打中的代价
  graze: 10,        // 擦着子弹过去的代价
  grazeR: 14,       // 多近算"擦着"
  contact: 90,      // 撞到怪的代价
  crowd: 7,         // 离怪太近（还没撞上）的代价
  safe: 85, bossSafe: 135, // 和小怪 / Boss 保持的距离
  zone: 70,         // 站在预警圈里的代价
  zoneLead: 70,     // 圈还有多少帧炸时就开始当回事
  lane: 45,         // 站在冲撞线上的代价
  goal: 1.0,        // 离"想站的位置"每远 50 像素的代价
  align: 1.2, alignCap: 6, // 没和目标对齐成一条直线的代价（每偏 6 像素算一份，封顶）
  wall: 4,          // 贴墙的代价
  still: 0.15,      // 没必要就别乱动
  lead: 0.9, leadCap: 40, // 提前量：按火花飞行时间的几成来估，最多估多少帧
  perch: 120,       // 会飞时，悬在石头上方这个位置值多少像素的绕路
  dealKeep: 2,      // 禁室换心后至少留几颗心之容器
  spare: 18,        // 手里超过这么多银币才拿去施舍 / 抽签
  nearK: 0.55, farK: 0.8, nearCap: 170, farCap: 280, bossFar: 1.15, // 站位距离跟着射程走
};
const P = BOT_PARAMS;
const idleWatch = new WeakMap();
const watch = new WeakMap();  // 每局一份：防卡死用
const seenAt = new WeakMap(); // 每个敌人上一帧的位置，用来估速度
const DIR9 = [[0, 0], [1, 0], [-1, 0], [0, 1], [0, -1], [0.707, 0.707], [-0.707, 0.707], [0.707, -0.707], [-0.707, -0.707]];
const RUSHERS = { charger: 1, yaksha: 1 }, RUSH_BOSS = { minuotao: 1, gonggong: 1, fenrir: 1 }; // 状态 1 是蓄力、状态 2 是冲出去的那些

// 往九个方向各推演 P.horizon 帧，返回代价最低的方向
function safestMove(g, want, line, goalK = 1, costsOut = null) { // line：开火要对齐的那条线（横着打就是目标的 y，竖着打就是目标的 x）
  const p = g.player, s = g.stats, sp = s.speed * 0.92, fly = s.flying, room = g.room, tight = g.reach() * 0.5; // 射程短的打法得贴上去，安全距离跟着缩
  let best = DIR9[0], bestCost = Infinity;
  for (const dir of DIR9) {
    let x = p.x, y = p.y, cost = dir[0] || dir[1] ? 0 : -P.still, blocked = false;
    for (let t = 2; t <= P.horizon; t += 2) {
      if (!blocked) {
        const nx = clamp(x + dir[0] * sp * 2, p.r, RW - p.r), ny = clamp(y + dir[1] * sp * 2, p.r, RH - p.r);
        if (!fly && room.rocks.has(((ny / TILE) | 0) * COLS + ((nx / TILE) | 0))) blocked = true; else { x = nx; y = ny; }
      }
      const fade = 1 - (t / P.horizon) * 0.5; // 越远的事越不确定
      for (const b of g.bullets) {
        const bx = b.x + b.vx * t - x, by = b.y + b.vy * t - y, d = Math.hypot(bx, by), rr = b.r + p.r;
        if (d < rr + 3) cost += P.hit * fade; else if (d < rr + P.grazeR) cost += P.graze * fade * (1 - (d - rr) / P.grazeR);
      }
      for (const e of g.enemies) {
        if (e.dying || e.tele > 0) continue;
        let ex = e.x, ey = e.y, shrink = (e.speed || 0) * t * 0.7; // 普通怪按"朝我走过来"估
        const rush = e.state === 2 && (RUSHERS[e.ai] || RUSH_BOSS[e.bossId]);
        if (rush) { ex += e.vx * t; ey += e.vy * t; shrink = 0; }
        const d = Math.hypot(ex - x, ey - y) - shrink, safe = e.r + Math.min(e.boss ? P.bossSafe : P.safe, tight);
        if (d < e.r + p.r + 4) cost += P.contact * fade; else if (d < safe) cost += P.crowd * fade * (1 - d / safe);
        if (e.state === 1 && (RUSHERS[e.ai] || RUSH_BOSS[e.bossId])) { // 蓄力中：它和我之间的那条线，以及线的延长线，都别站
          let lx = e.cdx ?? (p.x - e.x), ly = e.cdy ?? (p.y - e.y); const l = Math.hypot(lx, ly) || 1; lx /= l; ly /= l;
          const along = (x - e.x) * lx + (y - e.y) * ly, side = Math.abs((x - e.x) * ly - (y - e.y) * lx);
          if (along > -10 && side < e.r + p.r + 14) cost += P.lane * fade * (1 - side / (e.r + p.r + 14)) * 0.5;
        }
      }
      for (const z of g.zones) {
        const d = Math.hypot(z.x - x, z.y - y);
        const R = z.r + p.r + 6;
        if (d < R) { // 圈里越靠中心越糟、越快炸越糟：这样哪怕一时走不出去，也知道该往外挪
          const urgent = z.fire ? 1 : clamp(1 - (z.t - t) / P.zoneLead, 0.1, 1);
          cost += P.zone * fade * urgent * (0.35 + 0.65 * (1 - d / R));
        }
      }
      if (!fly && room.spikes.size && room.spikes.has(((y / TILE) | 0) * COLS + ((x / TILE) | 0))) cost += P.hit * 0.5 * fade;
    }
    cost += (Math.hypot(want.x - x, want.y - y) / 50) * P.goal * goalK;
    if (line) cost += Math.min(P.alignCap, Math.abs(line.y !== undefined ? line.y - y : line.x - x) / 6) * P.align; // 火花只走直线：偏一点就打不中，所以对齐比站位更要紧
    const edge = Math.min(x, y, RW - x, RH - y);
    if (edge < 40 && goalK === 1) cost += P.wall * (1 - edge / 40); // 赶路的时候不嫌贴墙：有的路就是沿着墙根走的
    if (blocked) cost += 1.5;
    if (costsOut) costsOut[DIR9.indexOf(dir)] = cost;
    if (cost < bestCost) { bestCost = cost; best = dir; }
  }
  return best;
}

// 拿半颗真血去祭坛换一两枚银币值不值：有估值网络就让它比"少半颗血、多两枚钱"和现在哪个局面好；没有就按老规矩——血厚而且缺钱才献
function bloodWorth(g) {
  const p = g.player;
  if (p.hp + p.armor < 5 || p.hp < 2) return false; // 至少留两颗心
  if (BOT_MODE.explore) { // 采集训练数据时：每间房随机决定献不献、献到剩几颗，这样"拿血换钱"之后的各种局面都有样本
    const r = g.room; if (r._botBlood === undefined) r._botBlood = BOT_MODE.explore() < 0.5 ? 4 + ((BOT_MODE.explore() * 6) | 0) : 99;
    return p.hp + p.armor > r._botBlood;
  }
  if (!BOT_MODE.value) return p.coins < 15 && p.hp + p.armor >= 6;
  const gainCoins = 2 * (g.stats.bloodlust ? 2 : 1) * (g.stats.glass ? 2 : 1);
  return stateValue(BOT_MODE.value, g, null, 0, { hp: p.hp - 1, coins: p.coins + gainCoins }) > stateValue(BOT_MODE.value, g) + 0.002;
}

// 运营：房间里有没有值得去顶一下的东西。返回该站的格子和该顶的方向
function usefulProp(g, reach) {
  const p = g.player, room = g.room;
  for (const [i, pr] of room.props) {
    const worth =
      pr.kind === 'altar' ? bloodWorth(g)                                           // 献血：看拿血换钱划不划算
      : pr.kind === 'ghoul' ? p.hp + p.armor >= 7 && p.hp >= 3                      // 饿鬼给的是禁室道具，血厚才喂
      : pr.kind === 'beggar' ? p.coins > P.spare                                    // 闲钱才施舍
      : pr.kind === 'slot' ? p.coins > P.spare + 6
      : pr.kind === 'smith' ? p.keys >= 2                                           // 留一把钥匙开宝库
      : pr.kind === 'censer' ? p.coins >= P.spare + 3 && !p.bless
      : false;
    if (!worth) continue;
    const c = i % COLS, r = (i / COLS) | 0;
    if (g.stats.flying) return { stand: { x: (c + 0.5) * TILE, y: (r + 0.5) * TILE }, dir: [0, 0] }; // 会飞的顶不住它：悬在正上方就算
    let best = null, bd = Infinity;
    for (const d of D4) {
      const nc = c + d[0], nr = r + d[1];
      if (nc < 0 || nr < 0 || nc >= COLS || nr >= ROWS || room.rocks.has(nr * COLS + nc)) continue;
      const fd = g.stats.flying ? Math.abs(nc * TILE - p.x) + Math.abs(nr * TILE - p.y) : reach[nr * COLS + nc];
      if (fd >= 0 && fd < bd) { bd = fd; best = { stand: { x: (nc + 0.5) * TILE, y: (nr + 0.5) * TILE }, dir: [-d[0], -d[1]] }; }
    }
    if (best) return best;
  }
  return null;
}

// 主动道具什么时候按：战斗类在怪多或打 Boss 时用；甘露瓶缺血才用；纺锤不在战斗里乱按
function useActiveNow(g, fighting) {
  const p = g.player, id = p.active;
  if (!id) return false;
  if (id === 'gaigao') return false;
  if (id === 'jidao') return !fighting && p.hp >= 6 && p.coins < 30; // 祭刀：血厚、缺钱、不在打架时才给自己来一刀
  if (id === 'ganlu') return p.hp <= p.maxHp - 2 || (p.hp + p.armor <= 2);
  if (!fighting) return false;
  if (id === 'kelou' || id === 'jingtang') return g.bullets.length > 14 || g.enemies.length >= 4 || (g.enemies.some(e => e.boss) && p.hp + p.armor <= 3);
  return g.enemies.length >= 3 || g.enemies.some(e => e.boss);
}

function decide(g) {
  const p = g.player, out = { mx: 0, my: 0, sx: 0, sy: 0, bomb: false, use: false, pocket: false };
  if (g.state !== 'play') return out;

  // ---------- 战斗 ----------
  // 先定"想站在哪"（能打到目标的位置），再往九个方向各推演十几帧，挑一个既不挨打又离那个位置近的方向走
  let target = null, td = Infinity;
  for (const e of g.enemies) {
    if (e.dying) continue; // 正在演死亡动画的 Boss 不用管
    const d = Math.hypot(p.x - e.x, p.y - e.y) || 1, w = e.boss ? d * 0.45 : d; // 有 Boss 时优先打 Boss，除非小怪已经贴脸
    if (w < td) { td = w; target = e; }
  }
  if (target) {
    out.use = useActiveNow(g, true);
    // 防卡死：4 秒没打掉敌人一点血，说明现在的走法行不通，接下来 5 秒改用最朴素的打法（寻路贴上去、对着打）
    const w = watch.get(g) || watch.set(g, { hp: 0, since: g.tick, until: 0, room: null }).get(g);
    let hpSum = 0; for (const e of g.enemies) hpSum += e.hp;
    if (w.room !== g.room || hpSum < w.hp - 0.01) { w.since = g.tick; w.room = g.room; }
    w.hp = hpSum;
    if (g.tick - w.since > 240 && g.tick > w.until) { w.until = g.tick + 300; w.since = g.tick + 300; g.botStalls = (g.botStalls || 0) + 1; }
    if (g.tick < w.until) {
      const ddx = target.x - p.x, ddy = target.y - p.y;
      if (Math.abs(ddx) > Math.abs(ddy)) out.sx = Math.sign(ddx); else out.sy = Math.sign(ddy) || 1;
      if (Math.hypot(ddx, ddy) > Math.max(60, g.reach() * 0.5)) [out.mx, out.my] = stepToward(g, target.x, target.y);
      else if (out.sx) out.my = clamp(ddy / 24, -1, 1); else out.mx = clamp(ddx / 24, -1, 1);
      return out;
    }
    // 打提前量：按目标这一帧的速度，估它在火花飞到时会在哪，对着那里站位和开火
    const pv = seenAt.get(target), tvx = pv ? target.x - pv.x : 0, tvy = pv ? target.y - pv.y : 0;
    const lead = g.stats.w.beam || g.stats.w.brim ? 4 : Math.min(P.leadCap, Math.hypot(target.x - p.x, target.y - p.y) / g.stats.shotSpeed) * P.lead;
    const aim = { x: clamp(target.x + tvx * lead, 10, RW - 10), y: clamp(target.y + tvy * lead, 10, RH - 10), boss: target.boss };
    const dx = aim.x - p.x, dy = aim.y - p.y;
    let want, walking = false; // walking：还在绕石头往开火点走，这时别管对齐，先走到
    const spot = g.room.rocks.size && !g.stats.flying ? firingSpot(g, target) : null;
    if (spot) { // 有石块的房间：站到和目标同行 / 同列、中间没遮挡的格子上
      const sx = (spot.c + 0.5) * TILE, sy = (spot.r + 0.5) * TILE;
      if (Math.abs(p.x - sx) < TILE * 0.45 && Math.abs(p.y - sy) < TILE * 0.45) {
        out.sx = -spot.d[0]; out.sy = -spot.d[1];
        want = spot.d[0] ? { x: sx, y: aim.y } : { x: aim.x, y: sy };
      } else {
        const [ux, uy] = stepToward(g, sx, sy); want = { x: p.x + ux * 80, y: p.y + uy * 80 }; walking = true;
        if (Math.abs(dx) > Math.abs(dy)) out.sx = Math.sign(dx); else out.sy = Math.sign(dy) || 1; // 敌人和自己完全重叠时也要开火
      }
    } else { // 空旷的房间：和目标对齐一条轴，另一条轴上保持射程内的距离
      const rng = g.reach(), near = Math.min(P.nearCap, rng * P.nearK) * (target.boss ? P.bossFar : 1), far = Math.min(P.farCap, rng * P.farK) * (target.boss ? P.bossFar : 1);
      if (Math.abs(dx) > Math.abs(dy)) { out.sx = Math.sign(dx); want = { x: aim.x - Math.sign(dx) * clamp(Math.abs(dx), near, far), y: aim.y }; }
      else { out.sy = Math.sign(dy) || 1; want = { x: aim.x, y: aim.y - (Math.sign(dy) || 1) * clamp(Math.abs(dy), near * 0.9, far * 0.9) }; }
      // 会飞的：人能越过石头，火花不能。四个方向里挑一个到目标之间没有石头挡着的位置；
      // 都通的话，优先悬在石头上方——地上走的怪够不着，自己脚下那块石头又不挡自己的火花
      if (g.stats.flying && g.room.rocks.size && !g.stats.w.aim && !g.stats.w.orb && !g.stats.w.brim) {
        let best = null, bs = Infinity; const dist0 = clamp(Math.hypot(dx, dy), near, far), groundOnly = !g.enemies.some(e => e.flying || e.boss);
        for (const d of D4) {
          const cx = clamp(aim.x + d[0] * dist0, 20, RW - 20), cy = clamp(aim.y + d[1] * dist0, 20, RH - 20);
          const home = ((cy / TILE) | 0) * COLS + ((cx / TILE) | 0); let clear = true;
          for (let t = 12; t < dist0 - 8 && clear; t += 12) { const i = (((cy - d[1] * t) / TILE) | 0) * COLS + (((cx - d[0] * t) / TILE) | 0); if (i !== home && g.room.rocks.has(i)) clear = false; }
          const score = Math.hypot(cx - p.x, cy - p.y) + (clear ? 0 : 1000) - (groundOnly && g.room.rocks.has(home) && !g.room.props.has(home) ? P.perch : 0);
          if (score < bs) { bs = score; best = { x: cx, y: cy, d }; }
        }
        want = { x: best.x, y: best.y }; out.sx = -best.d[0]; out.sy = -best.d[1];
      }
    }
    want.x = clamp(want.x, 30, RW - 30); want.y = clamp(want.y, 30, RH - 30);
    // 有石头又没找到现成的开火点：直线推演绕不过石头，改成先顺着寻路的方向走
    if (!spot && g.room.rocks.size && !g.stats.flying && Math.hypot(want.x - p.x, want.y - p.y) > 70) {
      const [ux, uy] = stepToward(g, want.x, want.y); want = { x: p.x + ux * 80, y: p.y + uy * 80 }; walking = true;
    }
    const line = walking ? null : out.sx ? { y: aim.y } : { x: aim.x };
    if (BOT_MODE.net) { // 规则版推演出九个方向的代价，网络再给每个方向加一个修正分
      safestMove(g, want, line, walking ? 3 : 1, costBuf);
      const velOf = e => { const o = seenAt.get(e); velBuf[0] = o ? e.x - o.x : 0; velBuf[1] = o ? e.y - o.y : 0; return velBuf; };
      observe(g, target, aim, want, line, velOf, costBuf, obsBuf);
      const d = NET_DIRS[forward(BOT_MODE.net, obsBuf, costBuf)]; out.mx = d[0]; out.my = d[1];
    } else { const d = safestMove(g, want, line, walking ? 3 : 1); out.mx = d[0]; out.my = d[1]; }
    return out;
  }

  // 房间已清：拿道具 → 吃心 → 下楼 → 去下一个房间
  const room = g.room;
  let goal = null, push = null;
  const reach = g.flowField((p.x / TILE) | 0, (p.y / TILE) | 0, g.room.spikes);
  const ok = o => g.stats.flying || reach[clamp((o.y / TILE) | 0, 0, ROWS - 1) * COLS + clamp((o.x / TILE) | 0, 0, COLS - 1)] >= 0;
  // 清完房后也防卡死：朝某个东西走了两秒却一步没挪动，就把它拉黑，这间房里不再惦记
  const idle = idleWatch.get(g) || idleWatch.set(g, { room: null, x: 0, y: 0, since: 0, goal: '', skip: new Set() }).get(g);
  if (idle.room !== room) { idle.room = room; idle.skip.clear(); idle.since = g.tick; }
  if (Math.hypot(p.x - idle.x, p.y - idle.y) > 6) { idle.x = p.x; idle.y = p.y; idle.since = g.tick; }
  else if (g.tick - idle.since > 120 && idle.goal) { idle.skip.add(idle.goal); idle.since = g.tick; g.botStalls = (g.botStalls || 0) + 1; }
  const fresh = o => !idle.skip.has((o.x | 0) + ',' + (o.y | 0));
  const wanted = room.pickups.filter(k => fresh(k) && ok(k) && !(k.vault && !g.stats.flying) && !((k.type === 'half' || k.type === 'heart') && p.hp >= p.maxHp) && !(k.type === 'ink' && p.maxHp + p.armor >= 24) && !(k.type === 'lchest' && p.keys <= 0) && !((k.type === 'card' || k.type === 'pill') && (p.pocket || k.wait)));
  // 已经带着主动道具时，不去换地上的另一个（否则会来回互换）
  const swap = id => ITEM_MAP[id].active && p.active;
  // 禁室拿心换道具：付完还剩至少两颗心之容器，或者身上有两颗以上魂心兜底，才换
  // 道具拿不拿由 verdict 定：有估值网络就看它估的价值，没有就按老规矩。二选一时把估值高的排前面
  const offered = [...room.pedestals, ...room.goods.filter(k => k.kind === 'item')].filter(k => !swap(k.item));
  const peds = room.pedestals.filter(k => fresh(k) && !swap(k.item) && verdict(g, k).want).sort((a, b) => verdict(g, b).score - verdict(g, a).score);
  out.use = useActiveNow(g, false) || shouldReroll(g, offered);
  const buy = room.goods.filter(k => fresh(k) && p.coins >= g.price(k) && ((k.kind === 'item' && !swap(k.item) && verdict(g, k).want) || (k.kind === 'heart' && p.hp <= p.maxHp - 2) || (k.kind === 'key' && p.keys === 0 && p.coins >= 12) || (k.kind === 'pocket' && !p.pocket && p.coins >= 12)
    // 魂心：买得起、而且不耽误买道具（道具都卖完了，或者买完还够一件道具的钱）
    || (k.kind === 'ink' && p.maxHp + p.armor < 24 && (!room.goods.some(q => q.kind === 'item' && !swap(q.item)) || p.coins >= g.price(k) + 15))));
  let prop = buy.length || peds.length ? null : usefulProp(g, reach);
  if (prop && !fresh(prop.stand)) prop = null;
  if (peds.length) {
    goal = peds[0];
    // 别人送的道具要先走开再回来才能捡：站在上面就先挪开
    if (goal.wait && Math.hypot(goal.x - p.x, goal.y - p.y) < 40) { [out.mx, out.my] = stepToward(g, RW / 2, RH / 2); return out; } // 绕着石头走开，不是闷头往中间撞
  }
  else if (wanted.length) goal = wanted.reduce((a, b) => (Math.hypot(a.x - p.x, a.y - p.y) < Math.hypot(b.x - p.x, b.y - p.y) ? a : b));
  else if (buy.length) goal = buy.reduce((a, b) => ((b.kind === 'item' ? verdict(g, b).score + 1 : 0) > (a.kind === 'item' ? verdict(g, a).score + 1 : 0) ? b : a)); // 道具优先，道具里先买估值高的
  else if (prop) { goal = prop.stand; push = prop.dir; }
  else {
    const dir = nextDoor(g);
    if (dir) { goal = { x: DOOR_POS[dir][0], y: DOOR_POS[dir][1] }; push = DIRS[dir]; }
    else if (room.trapdoor) { goal = room.exits ? room.exits[(g.route ?? g.seed + g.floor) % room.exits.length] : room.trapdoor; // 岔路：route 指定走哪边，不指定就按种子挑
      if (goal.armed === false) goal = { x: goal.x, y: goal.y - 84 }; } // 下行口还没激活：先站到旁边等着，激活了再踩上去
    else {
      // 全图都去过了：回 Boss 房找下楼口
      const boss = [...g.rooms.values()].find(r => r.type === 'boss');
      const seen = new Set([room]), q = [[room, null]];
      for (let h = 0; h < q.length && !push; h++) {
        const [r, first] = q[h];
        if (r === boss && first) { goal = { x: DOOR_POS[first][0], y: DOOR_POS[first][1] }; push = DIRS[first]; }
        for (const [d, nb] of Object.entries(g.neighbors(r))) if (!seen.has(nb)) { seen.add(nb); q.push([nb, first || d]); }
      }
    }
  }
  idle.goal = goal && (goal === (prop && prop.stand) || room.pickups.includes(goal) || room.pedestals.includes(goal) || room.goods.includes(goal)) ? (goal.x | 0) + ',' + (goal.y | 0) : '';
  if (!goal) return out;
  const gx = clamp(goal.x, 1, RW - 1), gy = clamp(goal.y, 1, RH - 1);
  const [mx, my] = stepToward(g, gx, gy);
  out.mx = mx; out.my = my;
  // 走到跟前了就朝门（或交互物）顶过去——但得先对正：偏在门旁边就接着往门口挪，不然顶的是墙
  const side = push ? (push[0] ? Math.abs(goal.y - p.y) : Math.abs(goal.x - p.x)) : 0;
  if (push && side < 14 && Math.hypot(goal.x - p.x, goal.y - p.y) < (prop && goal === prop.stand ? 16 : 34)) { out.mx = push[0]; out.my = push[1]; }
  return out;
}

// 不同攻击方式的操作差异：蓄力型要松手，操控型要把墨珠/准星引到敌人身上
export function botInput(g) {
  const out = decide(g), p = g.player, w = g.stats.w;
  for (const e of g.enemies) { const o = seenAt.get(e); if (o) { o.x = e.x; o.y = e.y; } else seenAt.set(e, { x: e.x, y: e.y }); }
  // 口袋：丹药直接吃；战斗类字符在打架时用，补给类在清房后用；传送类字符 AI 不用
  const k = p.pocket;
  if (k) {
    const fight = g.enemies.length >= 2 || g.enemies.some(e => e.boss);
    if (k.type === 'pill') out.pocket = g.tick % 40 === 0;
    else if (['bao', 'dun2', 'kuang', 'chong'].includes(k.id)) out.pocket = fight;
    else if (k.id === 'yu') out.pocket = p.hp <= p.maxHp / 2;
    else if (['cai', 'yao', 'fu', 'ming'].includes(k.id)) out.pocket = g.room.cleared && g.tick % 40 === 0;
  }
  if (!g.enemies.length) return out;
  const from = w.aim ? p.aim : w.orb ? p.orb : null;
  if (w.aim || w.orb) {
    let t = null, td = Infinity;
    const o = from || p;
    for (const e of g.enemies) { const d = Math.hypot(e.x - o.x, e.y - o.y); if (d < td) { td = d; t = e; } }
    out.sx = Math.abs(t.x - o.x) > 6 ? Math.sign(t.x - o.x) : 0;
    out.sy = Math.abs(t.y - o.y) > 6 ? Math.sign(t.y - o.y) : 0;
    if (!out.sx && !out.sy) out.sx = 1;
  }
  if ((w.brim || w.blade) && p.wCharge >= g.chargeNeed()) { out.sx = 0; out.sy = 0; }
  return out;
}
