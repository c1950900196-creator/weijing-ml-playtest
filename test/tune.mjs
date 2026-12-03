// 用进化策略给 AI 调参：node test/tune.mjs [代数=8] [每代几个候选=7] [每个角色几个种子=2]
// 做法：(1+λ)。每代在当前最好的参数上做随机扰动，生成 λ 个候选，每个候选用同一批（角色 × 种子）各打一整局，
// 平均进度分最高的留下；有进步就把扰动幅度放大，没进步就收小。所有局都是无头模拟，多线程并行。
// 调完把结果打印出来并写到 test/bot-params.json，再抄进 src/bot.js 的 BOT_PARAMS。
import { Worker, isMainThread, parentPort } from 'node:worker_threads';
import { cpus } from 'node:os';
import { writeFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { playOne } from './bench.mjs';
import { botInput, BOT_PARAMS } from '../src/bot.js';
import { CHARACTERS } from '../src/data.js';

if (!isMainThread) {
  parentPort.on('message', ({ id, params, char, seed }) => {
    Object.assign(BOT_PARAMS, params);
    const r = playOne(botInput, char, seed);
    parentPort.postMessage({ id, score: r.score, win: r.win });
  });
} else {
  const GEN = Number(process.argv[2] || 8), LAMBDA = Number(process.argv[3] || 7), SEEDS = Number(process.argv[4] || 2);
  const games = CHARACTERS.flatMap(c => Array.from({ length: SEEDS }, (_, k) => ({ char: c.id, seed: 301 + k })));
  const workers = Array.from({ length: Math.max(2, cpus().length - 1) }, () => new Worker(fileURLToPath(import.meta.url)));
  let nextId = 0; const waiting = new Map(), idle = [...workers], queue = [];
  const pump = () => { while (idle.length && queue.length) { const w = idle.pop(), job = queue.shift(); w.once('message', m => { idle.push(w); waiting.get(m.id)(m); waiting.delete(m.id); pump(); }); w.postMessage(job); } };
  const play = job => new Promise(res => { const id = nextId++; waiting.set(id, res); queue.push({ id, ...job }); pump(); });
  const evaluate = async params => { const rs = await Promise.all(games.map(gm => play({ params, ...gm }))); return { score: rs.reduce((a, r) => a + r.score, 0) / rs.length, wins: rs.filter(r => r.win).length }; };

  const keys = Object.keys(BOT_PARAMS), gauss = () => { let u = 0, v = 0; while (!u) u = Math.random(); while (!v) v = Math.random(); return Math.sqrt(-2 * Math.log(u)) * Math.cos(2 * Math.PI * v); };
  const mutate = (base, sigma) => { const o = {}; for (const k of keys) { let v = base[k] * Math.exp(gauss() * sigma); if (k === 'horizon') v = Math.max(8, Math.min(30, Math.round(v / 2) * 2)); if (k === 'dealKeep') v = Math.max(1, Math.min(4, Math.round(v))); o[k] = Number(v.toFixed(3)); } return o; };

  let best = { ...BOT_PARAMS }, sigma = 0.22, t0 = Date.now();
  let bestFit = await evaluate(best);
  console.log(`起点  进度 ${bestFit.score.toFixed(3)}  通关 ${bestFit.wins}/${games.length}`);
  for (let gen = 1; gen <= GEN; gen++) {
    const cands = Array.from({ length: LAMBDA }, () => mutate(best, sigma));
    const fits = await Promise.all(cands.map(evaluate));
    let top = 0; for (let k = 1; k < LAMBDA; k++) if (fits[k].score > fits[top].score) top = k;
    const improved = fits[top].score > bestFit.score;
    if (improved) { best = cands[top]; bestFit = fits[top]; }
    sigma = Math.max(0.05, Math.min(0.4, sigma * (improved ? 1.2 : 0.8)));
    console.log(`第 ${gen} 代  本代最好 ${fits[top].score.toFixed(3)}  ${improved ? '↑ 采用' : '  不如现有'}  现有 ${bestFit.score.toFixed(3)}（通关 ${bestFit.wins}/${games.length}）  扰动 ${sigma.toFixed(2)}  已用 ${((Date.now() - t0) / 1000).toFixed(0)}s`);
  }
  writeFileSync(new URL('./bot-params.json', import.meta.url), JSON.stringify(best, null, 2));
  console.log(JSON.stringify(best));
  for (const w of workers) w.terminate();
}
