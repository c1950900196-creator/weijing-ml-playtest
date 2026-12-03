// 三方对比估值网络：node test/compare-value.mjs <每个角色几局> <权重文件|none>
import { playOne } from './bench.mjs';
import { botInput, BOT_MODE } from '../src/bot.js';
import { CHARACTERS } from '../src/data.js';
import { pathToFileURL } from 'node:url';
const N = Number(process.argv[2] || 24), f = process.argv[3];
BOT_MODE.value = !f || f === 'none' ? null : Float32Array.from((await import(pathToFileURL(f).href)).default);
let s = 0, w = 0; for (const c of CHARACTERS) for (let k = 0; k < N; k++) { const r = playOne(botInput, c.id, 3001 + k); s += r.score; w += r.win; }
console.log(`进度 ${(s / N / CHARACTERS.length).toFixed(2)}  通关 ${w}/${N * CHARACTERS.length}（${(w / N / CHARACTERS.length * 100).toFixed(1)}%）`);
