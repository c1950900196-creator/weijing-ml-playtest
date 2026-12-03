// 训练走位网络：node test/train.mjs [训练几分钟=12]
// 网络是"在规则版推演上打修正分"的结构，最后一层从 0 开始，所以起点就是规则版。
// 训练用进化策略（OpenAI-ES）：每一代给权重加几十组随机扰动，各自去训练场打十几场，
// 按得分名次把权重往好的方向挪。得分里含"清场、少挨打、别磨蹭、别卡住"。
// 每 5 代在一批固定的考题上考一次，只有比现有最好成绩高才存档；最后再用一批从没用过的题复核。
// 全程无头模拟、多线程。结果写进 src/policy-weights.js，游戏里的 AI 代打会自动用上。
import { Worker, isMainThread, parentPort } from 'node:worker_threads';
import { cpus } from 'node:os';
import { writeFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { makeArena, runArena, rng } from './arena.mjs';
import { botInput, BOT_MODE } from '../src/bot.js';
import { OBS, H1, NPARAM, LAST } from '../src/policy.js';

const gaussFrom = rnd => () => { let u = 0, v = 0; while (!u) u = rnd(); while (!v) v = rnd(); return Math.sqrt(-2 * Math.log(u)) * Math.cos(2 * Math.PI * v); };
const noiseVec = seed => { const g = gaussFrom(rng(seed)), v = new Float32Array(NPARAM); for (let i = 0; i < NPARAM; i++) v[i] = g(); return v; };

if (!isMainThread) {
  let theta = null;
  parentPort.on('message', m => {
    if (m.type === 'theta') { theta = m.theta; return; }
    let w = theta; // noise 为 0 表示不加扰动；rule 表示只用规则版
    if (m.noise) { const eps = noiseVec(m.noise); w = new Float32Array(NPARAM); for (let i = 0; i < NPARAM; i++) w[i] = theta[i] + m.sign * m.sigma * eps[i]; }
    BOT_MODE.net = m.rule ? null : w;
    let s = 0, cl = 0, hits = 0, dead = 0;
    for (const seed of m.seeds) { const r = runArena(makeArena(seed), botInput); s += r.score; cl += r.cleared; hits += r.hits; dead += r.dead; }
    parentPort.postMessage({ id: m.id, score: s / m.seeds.length, cleared: cl, hits, dead });
  });
} else {
  const MINUTES = Number(process.argv[2] || 12);
  const workers = Array.from({ length: Math.max(2, cpus().length - 1) }, () => new Worker(fileURLToPath(import.meta.url)));
  let nextId = 0; const waiting = new Map(), idle = [...workers], queue = [];
  const pump = () => { while (idle.length && queue.length) { const w = idle.pop(), job = queue.shift(); w.once('message', m => { idle.push(w); waiting.get(m.id)(m); waiting.delete(m.id); pump(); }); w.postMessage(job); } };
  const run = job => new Promise(res => { const id = nextId++; waiting.set(id, res); queue.push({ id, ...job }); pump(); });
  const setTheta = th => { for (const w of workers) w.postMessage({ type: 'theta', theta: th }); };
  const chunk = (arr, n) => { const out = []; const sz = Math.ceil(arr.length / n); for (let i = 0; i < arr.length; i += sz) out.push(arr.slice(i, i + sz)); return out; };
  const evalOn = async (seeds, extra = {}) => { const rs = await Promise.all(chunk(seeds, workers.length * 2).map(s => run({ type: 'eval', seeds: s, ...extra }).then(r => ({ ...r, n: s.length })))); const n = seeds.length;
    return { score: rs.reduce((a, r) => a + r.score * r.n, 0) / n, cleared: rs.reduce((a, r) => a + r.cleared, 0) / n, hits: rs.reduce((a, r) => a + r.hits, 0) / n, dead: rs.reduce((a, r) => a + r.dead, 0) / n }; };
  const fmt = r => `得分 ${r.score.toFixed(3)}  清场 ${(r.cleared * 100).toFixed(0)}%  每场挨打 ${r.hits.toFixed(2)}  死亡 ${(r.dead * 100).toFixed(0)}%`;
  const save = th => writeFileSync(new URL('../src/policy-weights.js', import.meta.url), '// 走位网络的权重（' + NPARAM + ' 个数）。由 test/train.mjs 训练生成，别手改；想回到纯规则版就把最后一行改成 export default null;\nexport default [' + Array.from(th, v => +v.toFixed(4)).join(',') + '];\n');
  const t0 = Date.now(), secs = () => ((Date.now() - t0) / 1000).toFixed(0) + 's';
  const VAL = Array.from({ length: 330 }, (_, i) => 900001 + i), TEST = Array.from({ length: 660 }, (_, i) => 700001 + i); // 考题和复核题：训练时从不用这些种子

  const gs = gaussFrom(rng(42)), th = new Float32Array(NPARAM);
  { const sc = Math.sqrt(1 / OBS); for (let i = 0; i < OBS * H1; i++) th[i] = gs() * sc; } // 第一层随机，最后一层全 0：起点 = 规则版
  setTheta(th);
  const ruleVal = await evalOn(VAL, { rule: true });
  console.log(`考题 ${VAL.length} 场  规则版：${fmt(ruleVal)}  ${secs()}`);
  let best = Float32Array.from(th), bestVal = ruleVal, saved = false;

  const PAIRS = 22, K = 16, SIGMA = 0.03, LR = 0.01;
  const a1 = new Float32Array(NPARAM), a2 = new Float32Array(NPARAM), g = new Float32Array(NPARAM);
  const deadline = Date.now() + MINUTES * 60000;
  for (let gen = 1; Date.now() < deadline; gen++) {
    setTheta(th);
    const seeds = Array.from({ length: K }, (_, i) => 100000 + gen * 100 + i); // 每代换一批题，同一代里所有候选做同一批
    const jobs = []; for (let k = 0; k < PAIRS; k++) for (const sign of [1, -1]) jobs.push(run({ type: 'eval', seeds, noise: gen * 1000 + k + 1, sign, sigma: SIGMA }));
    const fs = (await Promise.all(jobs)).map(r => r.score);
    // 名次归一化：只看谁比谁好，不看好多少，免得被一两场极端的分数带偏
    const rank = fs.map((f, i) => [f, i]).sort((a, b) => a[0] - b[0]), u = new Float32Array(fs.length); rank.forEach(([, i], r) => { u[i] = r / (fs.length - 1) - 0.5; });
    g.fill(0);
    for (let k = 0; k < PAIRS; k++) { const eps = noiseVec(gen * 1000 + k + 1), c = u[2 * k] - u[2 * k + 1]; for (let i = 0; i < NPARAM; i++) g[i] += c * eps[i]; }
    const c1 = 1 - Math.pow(0.9, gen), c2 = 1 - Math.pow(0.999, gen);
    for (let i = 0; i < NPARAM; i++) { const gi = g[i] / (2 * PAIRS * SIGMA); a1[i] = 0.9 * a1[i] + 0.1 * gi; a2[i] = 0.999 * a2[i] + 0.001 * gi * gi; th[i] += LR * (a1[i] / c1) / (Math.sqrt(a2[i] / c2) + 1e-8); }
    if (gen % 5 === 0) {
      setTheta(th); const v = await evalOn(VAL);
      const better = v.score > bestVal.score; if (better) { best = Float32Array.from(th); bestVal = v; }
      let res = 0; for (let i = LAST; i < NPARAM; i++) res += Math.abs(th[i]);
      console.log(`第 ${gen} 代  本代平均 ${(fs.reduce((a, b) => a + b, 0) / fs.length).toFixed(3)}  考试：${fmt(v)}${better ? '  ↑ 目前最好' : ''}  修正幅度 ${(res / (NPARAM - LAST)).toFixed(3)}  ${secs()}`);
    }
  }
  // 复核：在一批训练和考试都没用过的题上，规则版和训练结果各打一遍
  setTheta(best);
  const ruleTest = await evalOn(TEST, { rule: true }), netTest = await evalOn(TEST);
  console.log(`复核 ${TEST.length} 场  规则版：${fmt(ruleTest)}`);
  console.log(`              网络  ：${fmt(netTest)}`);
  if (netTest.score > ruleTest.score + 0.01) { save(best); console.log('网络更好，已存档到 src/policy-weights.js'); }
  else console.log('网络没有明显超过规则版，不存档，游戏继续用规则版');
  console.log('用时 ' + secs());
  for (const w of workers) w.terminate();
}
