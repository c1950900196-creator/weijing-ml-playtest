// 给 AI 打分：每个角色跑若干个种子的正常模式，看平均走到第几层、通关几局、每清一间房掉多少血。
//   node test/bench.mjs [每个角色几局=6] [AI 模块=../src/bot.js]
import { Game } from '../src/game.js';
import { CHARACTERS, STAGES } from '../src/data.js';
import { fileURLToPath } from 'node:url';

export function playOne(botInput, char, seed, minutes = 25) {
  const g = new Game({ char, seed });
  for (let i = 0; i < 60 * 60 * minutes && (g.state === 'play' || g.state === 'dying'); i++) { Object.assign(g.input, botInput(g)); g.step(); }
  // 进度分：每层 1 分，本层探索过的房间按比例加小数；通关 = 层数 + 1
  const rooms = [...g.rooms.values()], seen = rooms.filter(r => r.visited).length / rooms.length;
  // 扣分：每触发一次防卡死扣 0.05；没死也没通关（耗到超时）再扣 0.5。调参时会朝"不卡、不磨蹭"的方向走
  const stalls = g.botStalls || 0, timeout = g.state === 'play';
  const score = (g.state === 'win' ? STAGES.length + 1 : g.floor + seen * 0.9) - Math.min(1, stalls * 0.05) - (timeout ? 0.5 : 0);
  return { g, win: g.state === 'win', score, stalls, timeout, hits: g.hitsTaken, items: g.player.items.length };
}

if (fileURLToPath(import.meta.url) === process.argv[1]) {
  const N = Number(process.argv[2] || 6), mod = await import(process.argv[3] || '../src/bot.js'), { botInput } = mod;
  if (process.env.NO_VALUE && mod.BOT_MODE) mod.BOT_MODE.value = null; // NO_VALUE=1：关掉估值网络，对照用
  let tot = 0, wins = 0, allStalls = 0, t0 = Date.now();
  for (const c of CHARACTERS) {
    let s = 0, w = 0, it = 0, st = 0;
    for (let k = 0; k < N; k++) { const r = playOne(botInput, c.id, 101 + k); s += r.score; w += r.win; it += r.items; st += r.stalls; allStalls += r.stalls; }
    tot += s; wins += w;
    console.log(c.name.padEnd(5, '　'), '进度', (s / N).toFixed(2), '通关', w + '/' + N, '道具', (it / N).toFixed(1), '卡住', st);
  }
  console.log('合计  进度', (tot / N / CHARACTERS.length).toFixed(2), '通关', wins + '/' + N * CHARACTERS.length, '卡住', allStalls, '次  用时', ((Date.now() - t0) / 1000).toFixed(0) + 's');
}
