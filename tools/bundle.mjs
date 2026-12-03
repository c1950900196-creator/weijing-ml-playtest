// 把整个游戏打包成一个可以直接双击打开的 html：node tools/bundle.mjs   （或 npm run bundle）
// 做法：从 src/main.js 出发找出所有用到的模块，每个模块包成一个函数，import / export 改写成普通的取值，
// 再连同 index.html 的样式一起写进一个文件。没有用任何第三方打包工具。
import { readFileSync, writeFileSync } from 'node:fs';
import { dirname, resolve, relative } from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';

const root = resolve(dirname(fileURLToPath(import.meta.url)), '..');
const entry = resolve(root, 'src/main.js'), out = resolve(root, process.argv[2] || '伪经.html');
const IMPORT = /^import\s+(.+?)\s+from\s+'([^']+)';?[ \t]*$/gm;
const mods = new Map(); // 绝对路径 → { id, src, deps }
function scan(file) {
  if (mods.has(file)) return;
  const src = readFileSync(file, 'utf8'), m = { id: relative(root, file), src, deps: [] };
  mods.set(file, m);
  for (const [, , spec] of src.matchAll(IMPORT)) { const dep = resolve(dirname(file), spec); m.deps.push(dep); scan(dep); }
}
scan(entry);

// 每个模块导出了哪些名字：直接让 Node 把模块加载一遍来问（入口要用到 document，它什么也不导出，跳过）
async function exportNames(file) { if (file === entry) return []; return Object.keys(await import(pathToFileURL(file).href)); }

const parts = [];
for (const [file, m] of mods) {
  let code = m.src;
  const names = await exportNames(file), local = Object.fromEntries(names.map(n => [n, n]));
  const live = new Set([...code.matchAll(/^export\s+let\s+(\w+)/gm)].map(x => x[1])); // 会被重新赋值的导出（别的模块要看到最新的值）
  m.live = live;
  // export { a as b, c }
  code = code.replace(/^export\s*\{([^}]*)\};?[ \t]*$/gm, (_, list) => { for (const it of list.split(',')) { const [a, b] = it.trim().split(/\s+as\s+/); if (a) local[b || a] = a; } return ''; });
  if (/^export\s+default\s/m.test(code)) { code = code.replace(/^export\s+default\s+/m, 'const __default = '); local.default = '__default'; }
  code = code.replace(/^export\s+(?=(const|let|var|function|async\s+function|class)\s)/gm, '');
  if (/^export\s/m.test(code)) throw new Error('没处理到的 export：' + m.id);
  m.code = code; m.local = local;
}
for (const [file, m] of mods) {
  let code = m.code;
  const liveUses = []; // [本地名, 模块变量, 导出名]
  code = code.replace(IMPORT, (_, what, spec) => {
    const dep = resolve(dirname(file), spec), d = mods.get(dep), req = `__req(${JSON.stringify(d.id)})`;
    what = what.trim();
    if (what.startsWith('* as ')) return `const ${what.slice(5).trim()} = ${req};`;
    if (!what.startsWith('{')) return `const ${what} = ${req}.default;`;
    const items = what.slice(1, -1).split(',').map(s => s.trim()).filter(Boolean).map(s => s.split(/\s+as\s+/));
    const fixed = [], mv = '__m' + parts.length + '_' + liveUses.length;
    let needMod = false;
    for (const [a, b] of items) { if (d.live.has(a)) { liveUses.push([b || a, mv, a]); needMod = true; } else fixed.push(b ? `${a}: ${b}` : a); }
    return (needMod ? `const ${mv} = ${req}; ` : '') + (fixed.length ? `const { ${fixed.join(', ')} } = ${req};` : '');
  });
  if (/^import\s/m.test(code)) throw new Error('没处理到的 import：' + m.id);
  for (const [name, mv, exp] of liveUses) code = code.replace(new RegExp(`(?<![\\w$.'"\`])${name}(?![\\w$'"\`:])`, 'g'), (s, off) => (code.slice(Math.max(0, off - 30), off).includes(`const ${mv}`) ? s : `${mv}.${exp}`));
  const getters = Object.entries(m.local).map(([e, l]) => `${JSON.stringify(e)}: { enumerable: true, get() { return ${l}; } }`).join(', ');
  parts.push(`__def(${JSON.stringify(m.id)}, function (__exp, __req) {\nObject.defineProperties(__exp, { ${getters} });\n${code}\n});`);
}
const runtime = `const __mods = {}, __cache = {};
function __def(id, fn) { __mods[id] = fn; }
function __req(id) { if (__cache[id]) return __cache[id]; const e = __cache[id] = {}; __mods[id](e, __req); return e; }`;
const js = `(function () {\n'use strict';\n${runtime}\n${parts.join('\n')}\n__req(${JSON.stringify(mods.get(entry).id)});\n})();`.replace(/<\/script/gi, '<\\/script');
const html = readFileSync(resolve(root, 'index.html'), 'utf8');
const tag = '<script type="module" src="src/main.js"></script>';
if (!html.includes(tag)) throw new Error('index.html 里找不到入口脚本的标签');
writeFileSync(out, html.replace(tag, () => `<script>\n${js}\n</script>`));
console.log(`已写出 ${relative(root, out)}：${mods.size} 个模块，${(Buffer.byteLength(js) / 1024).toFixed(0)} KB`);
