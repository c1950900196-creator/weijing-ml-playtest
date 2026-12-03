// 统计每件道具在不同时期拿到分别有多强：node test/items.mjs [每个角色几局=40]
// 结果打印出来，并写到 test/item-stats.json。
//
// 要回答的问题：同一件道具，前期拿到和后期拿到，价值差多少？有的道具早拿滚雪球，晚拿就没用了；有的反过来。
// 算法：
//   1. 基线 E[f] = 所有活着走到第 f 层的局，最后的平均进度分（每层 1 分，通关 = 8 分）。
//   2. 一件道具在第 f 层被拿到、这一局最后得 s 分，它的"超额" = s − E[f]：
//      比同样走到这一层的平均水平多走了多远。这样不同层拿到的可以放在一起比。
//   3. 按拿到的时期分三段各算各的：前期（1–2 层）、中期（3–4 层）、后期（5–7 层）。
//      每段的强度 = Σ超额 / (局数 + 3)，分母里的 3 是向 0 收缩，免得只出现一两次的道具冲到榜首。
//   4. 综合强度 = 三段强度按"这一段在整局里占多少层"加权：前期 2/7、中期 2/7、后期 3/7。
//      这样综合分不受"它碰巧多在哪一段被拿到"影响。
//   5. 时期偏向 = 前期强度 − 后期强度。正得多是"越早越值钱"，负得多是"后期才发力"。
// 开局自带的道具（朝圣者的纺锤等）不算，因为那是角色强度，不是道具强度。
// 来源分开算：白拿的（宝库、宝箱、赠送、净室）才反映道具本身的强弱，上面几张榜只用这一类。
// 花钱买的和拿心换的另外列：它们的数字是"扣掉代价之后的净值"——同样一件道具，白拿是赚，花 15 银币买可能就亏了（那些钱本来能买心）。
import { Worker, isMainThread, parentPort } from 'node:worker_threads';
import { cpus } from 'node:os';
import { writeFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { playOne } from './bench.mjs';
import { botInput } from '../src/bot.js';
import { CHARACTERS, ITEMS, STAGES } from '../src/data.js';

if (!isMainThread) {
  parentPort.on('message', ({ id, char, seed }) => {
    const r = playOne(botInput, char, seed);
    const rooms = [...r.g.rooms.values()], seen = rooms.filter(q => q.visited).length / rooms.length; // 进度分：每层 1 分，本层探索比例算小数，通关 8 分
    parentPort.postMessage({ id, char, win: r.win, floor: r.g.floor, score: r.win ? STAGES.length + 1 : r.g.floor + seen * 0.9, log: r.g.itemLog || [] });
  });
} else {
  const N = Number(process.argv[2] || 40), TOP = STAGES.length + 1;
  const workers = Array.from({ length: Math.max(2, cpus().length - 1) }, () => new Worker(fileURLToPath(import.meta.url)));
  let nextId = 0; const waiting = new Map(), idle = [...workers], queue = [];
  const pump = () => { while (idle.length && queue.length) { const w = idle.pop(), job = queue.shift(); w.once('message', m => { idle.push(w); waiting.get(m.id)(m); waiting.delete(m.id); pump(); }); w.postMessage(job); } };
  const run = job => new Promise(res => { const id = nextId++; waiting.set(id, res); queue.push({ id, ...job }); pump(); });
  const t0 = Date.now();
  const games = await Promise.all(CHARACTERS.flatMap(c => Array.from({ length: N }, (_, k) => run({ char: c.id, seed: 5001 + k }))));
  for (const w of workers) w.terminate();

  // 基线：走到第 f 层的局，最后平均多少分、多少通关
  const base = [], baseWin = [];
  for (let f = 1; f <= STAGES.length; f++) { const reach = games.filter(g => g.floor >= f); base[f] = reach.reduce((a, g) => a + g.score, 0) / (reach.length || 1); baseWin[f] = reach.filter(g => g.win).length / (reach.length || 1); }
  const NAME = Object.fromEntries(ITEMS.map(i => [i.id, i])), stat = {}, paid = {};
  const SEG = [['前期', 1, 2, 2 / 7], ['中期', 3, 4, 2 / 7], ['后期', 5, 7, 3 / 7]], segOf = f => (f <= 2 ? 0 : f <= 4 ? 1 : 2);
  for (const g of games) {
    const seen = new Set();
    for (const { id, floor, via } of g.log) {
      if (!floor || seen.has(id) || !NAME[id]) continue; seen.add(id); // 一局里同一件只算第一次拿到
      if (via === 'shop' || via === 'deal') { const q = (paid[id] ||= { shop: { n: 0, x: 0 }, deal: { n: 0, x: 0 } })[via]; q.n++; q.x += g.score - base[floor]; continue; }
      const s = stat[id] ||= { n: 0, wins: 0, seg: SEG.map(() => ({ n: 0, x: 0, wins: 0 })) }, q = s.seg[segOf(floor)];
      s.n++; s.wins += g.win; q.n++; q.wins += g.win; q.x += g.score - base[floor];
    }
  }
  const rows = Object.entries(stat).map(([id, s]) => {
    const seg = s.seg.map(q => ({ n: q.n, winRate: q.n ? q.wins / q.n : null, strength: q.x / (q.n + 3) }));
    return { id, name: NAME[id].name, pool: NAME[id].pool || (NAME[id].weapon ? '攻击方式' : NAME[id].active ? '主动' : '普通'), n: s.n, winRate: s.wins / s.n,
      early: seg[0], mid: seg[1], late: seg[2], overall: seg.reduce((a, q, k) => a + q.strength * SEG[k][3], 0), bias: seg[0].strength - seg[2].strength };
  });
  const total = games.length, wins = games.filter(g => g.win).length, sg = v => (v >= 0 ? '+' : '') + v.toFixed(2);
  console.log(`${total} 局，通关 ${wins}（${(wins / total * 100).toFixed(0)}%）  用时 ${((Date.now() - t0) / 1000).toFixed(0)}s`);
  console.log('基线（走到第 f 层的局，最后平均进度 / 通关率）：' + base.slice(1).map((b, i) => `${i + 1}层 ${b.toFixed(1)}/${(baseWin[i + 1] * 100).toFixed(0)}%`).join('  '));
  const line = r => `${r.name.padEnd(8, '　')} ${r.pool.padEnd(5, '　')} 综合 ${sg(r.overall)}  前期 ${sg(r.early.strength)}（${String(r.early.n).padStart(3)} 局） 中期 ${sg(r.mid.strength)}（${String(r.mid.n).padStart(3)} 局） 后期 ${sg(r.late.strength)}（${String(r.late.n).padStart(3)} 局）  偏向 ${sg(r.bias)}`;
  const show = (title, list) => { console.log('—— ' + title + ' ——'); list.forEach(r => console.log(line(r))); };
  show('综合最强的 12 件', [...rows].sort((a, b) => b.overall - a.overall).slice(0, 12));
  show('综合最弱的 12 件', [...rows].sort((a, b) => a.overall - b.overall).slice(0, 12));
  const both = rows.filter(r => r.early.n >= 8 && r.late.n >= 8); // 前后期都有足够样本才谈得上偏向
  show('越早拿越值钱（前期 − 后期 最大）', [...both].sort((a, b) => b.bias - a.bias).slice(0, 10));
  show('后期拿才发力（前期 − 后期 最小）', [...both].sort((a, b) => a.bias - b.bias).slice(0, 10));
  rows.sort((a, b) => b.overall - a.overall);
  // 花了代价的：净值 = 买 / 换了之后比同层平均多走多远（已经含"钱或心花掉了"的后果）。旁边列出白拿时的强度作对照
  const free = Object.fromEntries(rows.map(r => [r.id, r]));
  const paidRows = via => Object.entries(paid).filter(([, v]) => v[via].n >= 8).map(([id, v]) => ({ id, name: NAME[id].name, n: v[via].n, net: v[via].x / (v[via].n + 3), free: free[id] ? (free[id].early.strength * free[id].early.n + free[id].mid.strength * free[id].mid.n) / Math.max(1, free[id].early.n + free[id].mid.n) : null })).sort((a, b) => a.net - b.net);
  const pl = r => `${r.name.padEnd(8, '　')} ${String(r.n).padStart(3)} 局  净值 ${sg(r.net)}` + (r.free === null ? '  （没有白拿的样本）' : `  白拿时 ${sg(r.free)}`);
  const shopRows = paidRows('shop'), dealRows = paidRows('deal');
  console.log('—— 商店里花钱买：最亏的 10 件 ——'); shopRows.slice(0, 10).forEach(r => console.log(pl(r)));
  console.log('—— 商店里花钱买：最值的 10 件 ——'); shopRows.slice(-10).reverse().forEach(r => console.log(pl(r)));
  console.log('—— 禁室拿心换：从最亏到最值 ——'); dealRows.forEach(r => console.log(pl(r)));
  const never = ITEMS.filter(i => !stat[i.id] && !paid[i.id]).map(i => i.name);
  if (never.length) console.log('一次都没被拿到：' + never.join('、'));
  writeFileSync(new URL('./item-stats.json', import.meta.url), JSON.stringify({ games: total, wins, base: base.slice(1), baseWin: baseWin.slice(1), note: 'items 只统计白拿的；shop / deal 是扣掉代价后的净值', items: rows, shop: shopRows, deal: dealRows, never }, null, 2));
  console.log('完整表格写到 test/item-stats.json');
}
