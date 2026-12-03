// 统计 AI 是被什么打中的：node test/hits.mjs [AI 模块] [局数]
import { Game } from '../src/game.js';
import { CHARACTERS } from '../src/data.js';
const { botInput } = await import(process.argv[2] || '../src/bot.js'), N = Number(process.argv[3] || 2);
const by = {}; let total = 0;
for (const c of CHARACTERS) for (let k = 0; k < N; k++) {
  const g = new Game({ char: c.id, seed: 201 + k }), orig = g.hurtPlayer.bind(g);
  g.hurtPlayer = (dmg, src) => {
    const before = g.hitsTaken; orig(dmg, src);
    if (g.hitsTaken > before) { const ln = Number(((new Error().stack.split('\n')[2] || '').match(/game\.js:(\d+)/) || [])[1] || 0), what = ln > 1890 ? '地刺' : ln > 1835 ? '自己的炸弹' : ln > 1800 ? '预警圈' : ln > 1600 ? '子弹' : '自己的火罐', boss = g.enemies.find(e => e.boss); const key = src ? (src.boss ? 'Boss 撞:' + src.name : '怪撞:' + src.type) : what + (boss ? ' @' + boss.name : ''); by[key] = (by[key] || 0) + 1; total++; }
  };
  for (let i = 0; i < 60 * 60 * 25 && (g.state === 'play' || g.state === 'dying'); i++) { Object.assign(g.input, botInput(g)); g.step(); }
}
console.log('共挨打', total);
for (const [k, v] of Object.entries(by).sort((a, b) => b[1] - a[1]).slice(0, 18)) console.log(String(v).padStart(4), (v / total * 100).toFixed(0).padStart(3) + '%', k);
