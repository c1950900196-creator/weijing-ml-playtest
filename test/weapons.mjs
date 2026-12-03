// AI 会不会用各种攻击方式：同一批训练场战斗，分别"不给 / 额外给某一件攻击方式道具"，比较清场率、挨打数和用时。
//   node test/weapons.mjs [多少场=300]
import { makeArena, runArena } from './arena.mjs';
import { botInput } from '../src/bot.js';
import { ITEMS } from '../src/data.js';
const N = Number(process.argv[2] || 300), W = ITEMS.filter(i => i.weapon);
const play = id => { let s = 0, c = 0, h = 0, d = 0, t = 0, st = 0;
  for (let k = 0; k < N; k++) { const g = makeArena(40000 + k); for (const q of W) { const i = g.player.items.indexOf(q.id); if (i >= 0) g.player.items.splice(i, 1); } g.recalc(); // 先把随机发到的攻击方式都拿掉，保证只比这一件
    if (id) g.giveItem(id); const r = runArena(g, botInput); s += r.score; c += r.cleared; h += r.hits; d += r.dead; t += r.ticks; st += g.botStalls || 0; }
  return { s: s / N, c: c / N, h: h / N, d: d / N, t: t / N / 60, st: st / N }; };
const base = play(null), f = r => `得分 ${r.s.toFixed(3)}  清场 ${(r.c * 100).toFixed(0).padStart(3)}%  每场挨打 ${r.h.toFixed(2)}  死亡 ${(r.d * 100).toFixed(0).padStart(2)}%  平均用时 ${r.t.toFixed(1).padStart(4)}s  每场卡住 ${r.st.toFixed(2)}`;
console.log('普通火花'.padEnd(6, '　'), f(base));
for (const w of W) { const r = play(w.id); console.log(w.name.padEnd(6, '　'), f(r), ' 相比普通 ' + (r.s - base.s >= 0 ? '+' : '') + (r.s - base.s).toFixed(3)); }
