// 训练估值网络：node test/train-value.mjs [每个角色几局=250]
// 1. 采集：让 AI 带着"探索"打几千整局——道具随机拿、随机换心、纺锤随机转、二选一随机挑，
//    这样各种搭配都有样本。每次拿到道具、每下一层，都记一张快照：
//    （身上的道具、第几层、角色、血量、钱）→ 这一局最后走了多远。
// 2. 训练：普通的监督学习，让网络从快照预测最后的进度。反向传播 + Adam。
// 3. 检验：留 5% 的对局不参与训练，比较网络和"只看层数猜平均值"谁猜得准。
// 4. 输出：把学到的道具价值按前期 / 中期 / 后期列成榜，并写到 test/item-values.json。
// 权重写进 src/value-weights.js，AI 自动用上。
import { Worker, isMainThread, parentPort } from 'node:worker_threads';
import { cpus } from 'node:os';
import { writeFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { Game } from '../src/game.js';
import { botInput, BOT_MODE } from '../src/bot.js';
import { rng } from './arena.mjs';
import { CHARACTERS, ITEMS, STAGES } from '../src/data.js';
import { VIN, VH1, VH2, VPARAM, NI, NF, features, vforward, vh1, vh2 } from '../src/valuenet.js';

if (!isMainThread) {
  parentPort.on('message', ({ id, char, seed, explore }) => {
    BOT_MODE.explore = explore ? rng(seed * 7 + 13) : null;
    const g = new Game({ char, seed }), snaps = [];
    const snap = () => { const p = g.player; snaps.push({ items: p.active ? [...p.items, p.active] : [...p.items], floor: g.floor, maxHp: p.maxHp, armor: p.armor, hp: p.hp, coins: p.coins }); };
    const give = g.giveItem.bind(g), next = g.nextFloor.bind(g);
    g.giveItem = i => { const r = give(i); snap(); return r; };
    g.nextFloor = r => { next(r); if (g.state === 'play') snap(); };
    snap();
    for (let i = 0; i < 60 * 60 * 25 && (g.state === 'play' || g.state === 'dying'); i++) { Object.assign(g.input, botInput(g)); g.step(); }
    const rooms = [...g.rooms.values()], seen = rooms.filter(r => r.visited).length / rooms.length;
    const label = g.state === 'win' ? 1 : Math.min(1, (g.floor - 1 + seen * 0.9) / STAGES.length); // 0 = 第一层刚开始，1 = 通关
    parentPort.postMessage({ id, char, win: g.state === 'win', label, snaps });
  });
} else {
  const N = Number(process.argv[2] || 250);
  const workers = Array.from({ length: Math.max(2, cpus().length - 1) }, () => new Worker(fileURLToPath(import.meta.url)));
  let nextId = 0; const waiting = new Map(), idle = [...workers], queue = [];
  const pump = () => { while (idle.length && queue.length) { const w = idle.pop(), job = queue.shift(); w.once('message', m => { idle.push(w); waiting.get(m.id)(m); waiting.delete(m.id); pump(); }); w.postMessage(job); } };
  const run = job => new Promise(res => { const id = nextId++; waiting.set(id, res); queue.push({ id, ...job }); pump(); });
  const t0 = Date.now(), secs = () => ((Date.now() - t0) / 1000).toFixed(0) + 's';
  const games = await Promise.all(CHARACTERS.flatMap(c => Array.from({ length: N }, (_, k) => run({ char: c.id, seed: 20001 + k, explore: true }))));
  for (const w of workers) w.terminate();
  const wins = games.filter(g => g.win).length;
  console.log(`采集：${games.length} 局（探索模式），通关 ${wins}，快照 ${games.reduce((a, g) => a + g.snaps.length, 0)} 张  ${secs()}`);

  // 按"局"划分训练 / 检验，免得同一局的快照两边都有
  const rnd = rng(7); for (let i = games.length - 1; i > 0; i--) { const j = (rnd() * (i + 1)) | 0; [games[i], games[j]] = [games[j], games[i]]; }
  const nVal = Math.floor(games.length * 0.05), pack = list => { const n = list.reduce((a, g) => a + g.snaps.length, 0), X = new Float32Array(n * VIN), Y = new Float32Array(n), F = new Uint8Array(n); let o = 0;
    for (const g of list) for (const s of g.snaps) { features(s.items, s.floor, g.char, s.maxHp, s.armor, s.hp, s.coins, X.subarray(o * VIN, o * VIN + VIN)); Y[o] = g.label; F[o] = s.floor; o++; } return { n, X, Y, F }; };
  const va = pack(games.slice(0, nVal)), tr = pack(games.slice(nVal));
  // 对照：只看层数，猜"走到这一层的平均结果"
  const fs = Array.from({ length: NF + 1 }, () => [0, 0]); for (let i = 0; i < tr.n; i++) { fs[tr.F[i]][0] += tr.Y[i]; fs[tr.F[i]][1]++; }
  const floorMean = fs.map(([s, n]) => (n ? s / n : 0));
  let baseErr = 0; for (let i = 0; i < va.n; i++) baseErr += (va.Y[i] - floorMean[va.F[i]]) ** 2;

  const th = new Float32Array(VPARAM), gs = (() => { const r = rng(99); return () => { let u = 0, v = 0; while (!u) u = r(); while (!v) v = r(); return Math.sqrt(-2 * Math.log(u)) * Math.cos(2 * Math.PI * v); }; })();
  const O1 = VIN * VH1, O2 = O1 + VH1, O3 = O2 + VH1 * VH2, O4 = O3 + VH2, O5 = O4 + VH2;
  for (let i = 0; i < O1; i++) th[i] = gs() * 0.15; for (let i = O2; i < O3; i++) th[i] = gs() * Math.sqrt(1 / VH1); for (let i = O4; i < O5; i++) th[i] = gs() * Math.sqrt(1 / VH2);
  th[O5] = tr.Y.reduce((a, b) => a + b, 0) / tr.n;
  const grad = new Float32Array(VPARAM), m1 = new Float32Array(VPARAM), m2 = new Float32Array(VPARAM), d1 = new Float32Array(VH1), order = Uint32Array.from({ length: tr.n }, (_, i) => i);
  let step = 0, bestErr = Infinity, best = null; const EPOCHS = 14, WD = 2e-4;
  for (let ep = 0; ep < EPOCHS; ep++) {
    for (let i = tr.n - 1; i > 0; i--) { const j = (rnd() * (i + 1)) | 0; [order[i], order[j]] = [order[j], order[i]]; }
    let loss = 0;
    for (let b = 0; b < tr.n; b += 64) {
      grad.fill(0); const bn = Math.min(64, tr.n - b);
      for (let q = 0; q < bn; q++) {
        const idx = order[b + q], x = tr.X.subarray(idx * VIN, idx * VIN + VIN), e = vforward(th, x) - tr.Y[idx];
        loss += e * e; grad[O5] += e; d1.fill(0);
        for (let j = 0; j < VH2; j++) { grad[O4 + j] += e * vh2[j]; const gj = e * th[O4 + j] * (1 - vh2[j] * vh2[j]), base = O2 + j * VH1; grad[O3 + j] += gj; for (let i = 0; i < VH1; i++) { grad[base + i] += gj * vh1[i]; d1[i] += gj * th[base + i]; } }
        for (let j = 0; j < VH1; j++) { const gj = d1[j] * (1 - vh1[j] * vh1[j]), base = j * VIN; grad[O1 + j] += gj; for (let i = 0; i < VIN; i++) if (x[i]) grad[base + i] += gj * x[i]; }
      }
      step++; const lr = 0.0015 * Math.min(1, step / 300) * (ep >= EPOCHS - 4 ? 0.3 : 1), c1 = 1 - Math.pow(0.9, step), c2 = 1 - Math.pow(0.999, step);
      for (let i = 0; i < VPARAM; i++) { const gi = grad[i] / bn + WD * (i < O1 ? th[i] : 0); m1[i] = 0.9 * m1[i] + 0.1 * gi; m2[i] = 0.999 * m2[i] + 0.001 * gi * gi; th[i] -= lr * (m1[i] / c1) / (Math.sqrt(m2[i] / c2) + 1e-8); }
    }
    let err = 0; for (let i = 0; i < va.n; i++) err += (vforward(th, va.X.subarray(i * VIN, i * VIN + VIN)) - va.Y[i]) ** 2;
    if (err < bestErr) { bestErr = err; best = Float32Array.from(th); }
    console.log(`  第 ${ep + 1} 轮  训练误差 ${Math.sqrt(loss / tr.n).toFixed(4)}  没见过的局上的误差 ${Math.sqrt(err / va.n).toFixed(4)}（只看层数猜：${Math.sqrt(baseErr / va.n).toFixed(4)}）  ${secs()}`);
  }
  const improve = 1 - bestErr / baseErr;
  console.log(`比"只看层数"多解释了 ${(improve * 100).toFixed(1)}% 的结果差异`);
  writeFileSync(new URL('../src/value-weights.js', import.meta.url), `// 估值网络的权重（${VPARAM} 个数，对应 ${NI} 件道具）。由 test/train-value.mjs 训练生成，别手改；道具数量变了它会自动作废，需要重训。\n// 想让 AI 回到"见道具就拿"的老规矩，把最后一行改成 export default null;\nexport default [` + Array.from(best, v => +v.toFixed(4)).join(',') + '];\n');

  // 学到的道具价值：一个"朝圣者、三颗心、空着手"的人在第 1 / 4 / 6 层拿到它，预计多走多远（单位：层）
  const val = (items, floor) => vforward(best, features(items, floor, 'motong', 6, 0, 6, 10)) * STAGES.length;
  const rows = ITEMS.map(it => { const g = [1, 4, 6].map(f => val([it.id], f) - val([], f)); return { id: it.id, name: it.name, pool: it.pool || (it.weapon ? '攻击方式' : it.active ? '主动' : '普通'), early: g[0], mid: g[1], late: g[2], bias: g[0] - g[2] }; });
  const sg = v => (v >= 0 ? '+' : '') + v.toFixed(2), line = r => `${r.name.padEnd(8, '　')} ${r.pool.padEnd(5, '　')} 前期 ${sg(r.early)}  中期 ${sg(r.mid)}  后期 ${sg(r.late)}  偏向 ${sg(r.bias)}`;
  const show = (t, list) => { console.log('—— ' + t + ' ——'); list.forEach(r => console.log(line(r))); };
  show('前期拿到最值钱的 12 件（单位：多走几层）', [...rows].sort((a, b) => b.early - a.early).slice(0, 12));
  show('后期拿到最值钱的 12 件', [...rows].sort((a, b) => b.late - a.late).slice(0, 12));
  show('越早拿越值钱（前期 − 后期 最大）', [...rows].sort((a, b) => b.bias - a.bias).slice(0, 10));
  show('后期才发力（前期 − 后期 最小）', [...rows].sort((a, b) => a.bias - b.bias).slice(0, 10));
  show('网络认为最没用的 10 件（按前期）', [...rows].sort((a, b) => a.early - b.early).slice(0, 10));
  // 搭配：两件一起拿，比各自单拿加起来多出来的部分
  const single = Object.fromEntries(ITEMS.map(it => [it.id, val([it.id], 2) - val([], 2)])), pairs = [];
  for (let a = 0; a < ITEMS.length; a++) for (let b = a + 1; b < ITEMS.length; b++) { const A = ITEMS[a], B = ITEMS[b]; pairs.push({ a: A.name, b: B.name, syn: val([A.id, B.id], 2) - val([], 2) - single[A.id] - single[B.id] }); }
  pairs.sort((x, y) => y.syn - x.syn);
  console.log('—— 网络认为最搭的 10 对（第 2 层，一起拿比分开拿多出来的层数）——'); pairs.slice(0, 10).forEach(q => console.log(`${q.a} + ${q.b}  ${sg(q.syn)}`));
  console.log('—— 最相克的 10 对 ——'); pairs.slice(-10).reverse().forEach(q => console.log(`${q.a} + ${q.b}  ${sg(q.syn)}`));
  writeFileSync(new URL('./item-values.json', import.meta.url), JSON.stringify({ games: games.length, wins, explained: improve, unit: '层', items: rows.sort((a, b) => b.early - a.early), bestPairs: pairs.slice(0, 30), worstPairs: pairs.slice(-30).reverse() }, null, 2));
  console.log('完整表格写到 test/item-values.json  ' + secs());
}
