// 浏览器入口：键盘输入、主循环、选角界面、侧栏，以及 window.game 调试/自玩接口。
import { Game, ITEM_MAP } from './game.js';
import { draw, mapLayout, mapCellAt, VIEW_W, VIEW_H, setView } from './render.js';
import { drawBackdrop, drawSide, drawPause, drawHold, drawSelect, selectAt, menuAt } from './screens.js';
import { botInput } from './bot.js';
import { CHARACTERS, ITEMS, ALL_BOSSES } from './data.js';

const canvas = document.getElementById('view');
const ctx = canvas.getContext('2d');
// 画布铺满窗口。L：整张画布的逻辑尺寸，和游戏画面在里面的位置。游戏按高度撑满，但两边至少各留一条放栏的地方
let L = { W: VIEW_W, H: VIEW_H, ox: 0, oy: 0, scale: 1 };
const SIDE = 118;
function layout() {
  const w = Math.max(320, innerWidth), h = Math.max(240, innerHeight), dpr = window.devicePixelRatio || 1;
  const scale = Math.min(h / VIEW_H, w / (VIEW_W + SIDE * 2));
  const pr = Math.max(0.5, Math.min(dpr, 3.2 / scale)); // 每个 CSS 像素对应多少画布像素：太大的窗口不再按满密度画，免得拖慢
  canvas.width = Math.round(w * pr); canvas.height = Math.round(h * pr);
  L = { W: w / scale, H: h / scale, ox: Math.round((w / scale - VIEW_W) / 2), oy: Math.round((h / scale - VIEW_H) / 2), scale };
  setView(scale * pr, L.ox, L.oy);
}
layout(); addEventListener('resize', layout);
const mouse = { x: -1, y: -1 };
let sel = 0, now0 = 0, pauseUI = false, menuSel = 0, holdR = 0; // holdR：R 键是从什么时候开始按住的（0 = 没按）
const HOLD_MS = 900;
const holdK = () => (holdR && g && g.state === 'play' && !pauseUI ? Math.min(1, (performance.now() - holdR) / HOLD_MS) : 0);

let g = null, paused = false, useBot = false, apiInput = null, lastChar = 'motong';
let mapOpen = false, cursor = null;
const ui = () => ({ map: mapOpen, cursor });
const keys = new Set();
// ----- 音效：全部用 WebAudio 现合成，没有音频文件。按 M 静音 -----
// 只用正弦 / 三角波和滤过的噪声，起音都有几毫秒的缓入，整体过一道低通和压缩，所以不刺耳也不会爆音
let actx = null, muted = false, bus = null, noiseBuf = null;
const lastPlay = {};
function unlockAudio() {
  if (!actx) {
    try {
      actx = new (window.AudioContext || window.webkitAudioContext)();
      const comp = actx.createDynamicsCompressor(), lp = actx.createBiquadFilter(), out = actx.createGain();
      comp.threshold.value = -20; comp.ratio.value = 5; comp.attack.value = 0.004; comp.release.value = 0.18;
      lp.type = 'lowpass'; lp.frequency.value = 6200; out.gain.value = 0.85;
      bus = lp; lp.connect(comp).connect(out).connect(actx.destination);
      noiseBuf = actx.createBuffer(1, actx.sampleRate, actx.sampleRate);
      const d = noiseBuf.getChannelData(0); let b = 0;
      for (let k = 0; k < d.length; k++) { b = b * 0.6 + (Math.random() * 2 - 1) * 0.4; d[k] = b; } // 偏暗的噪声
    } catch { actx = null; }
  }
  if (actx && actx.state === 'suspended') actx.resume();
}
function env(t, a, dur, vol) { // 缓入、指数衰减
  const gn = actx.createGain();
  gn.gain.setValueAtTime(0.0001, t); gn.gain.linearRampToValueAtTime(vol, t + a); gn.gain.exponentialRampToValueAtTime(0.0001, t + dur);
  gn.connect(bus); return gn;
}
// 一个音：f 起始频率，to 滑到的频率，at 延后多少秒
function tone(f, dur, vol, { to = f, type = 'sine', at = 0, a = 0.006 } = {}) {
  const t = actx.currentTime + at, o = actx.createOscillator();
  o.type = type; o.frequency.setValueAtTime(f, t); if (to !== f) o.frequency.exponentialRampToValueAtTime(Math.max(20, to), t + dur);
  o.connect(env(t, a, dur, vol)); o.start(t); o.stop(t + dur + 0.03);
}
// 一蓬噪声：过带通 / 低通，cut 是滤波频率，可以滑到 to
function puff(cut, dur, vol, { to = cut, type = 'lowpass', q = 0.8, at = 0, a = 0.004 } = {}) {
  const t = actx.currentTime + at, n = actx.createBufferSource(), fl = actx.createBiquadFilter();
  n.buffer = noiseBuf; n.loop = true; fl.type = type; fl.Q.value = q;
  fl.frequency.setValueAtTime(cut, t); if (to !== cut) fl.frequency.exponentialRampToValueAtTime(Math.max(30, to), t + dur);
  n.connect(fl).connect(env(t, a, dur, vol)); n.start(t, Math.random() * 0.5); n.stop(t + dur + 0.03);
}
const bell = (f, dur, vol, at = 0) => { tone(f, dur, vol, { at }); tone(f * 2.01, dur * 0.6, vol * 0.3, { at }); tone(f * 3.0, dur * 0.3, vol * 0.12, { at }); };
const PENTA = [523.25, 587.33, 659.25, 783.99, 880]; // 五声音阶：怎么连着响都不打架
let pickStep = 0, pickAt = 0;
const rnd = (lo, hi) => lo + Math.random() * (hi - lo);
const SFX = {
  shoot() { const f = rnd(400, 470); tone(f, 0.07, 0.035, { to: f * 0.62, type: 'triangle', a: 0.003 }); puff(1800, 0.03, 0.012, { type: 'bandpass' }); },            // 轻轻的"噗"
  hit() { tone(rnd(190, 230), 0.06, 0.05, { to: 110, a: 0.002 }); puff(1400, 0.045, 0.03, { type: 'bandpass', q: 1.2 }); },                                    // 闷闷的一拍
  kill() { const f = rnd(300, 360); tone(f, 0.16, 0.07, { to: f * 0.4 }); puff(900, 0.14, 0.035, { to: 300 }); },                                               // 泡泡破掉
  hurt() { tone(170, 0.26, 0.16, { to: 62 }); puff(500, 0.2, 0.07, { to: 160 }); },                                                                             // 低沉的一撞
  block() { bell(1318.5, 0.35, 0.05); bell(1975.5, 0.3, 0.025, 0.03); },                                                                                        // 清脆的"叮"
  pick() { const now = performance.now(); pickStep = now - pickAt < 900 ? (pickStep + 1) % PENTA.length : 0; pickAt = now; bell(PENTA[pickStep], 0.28, 0.05); }, // 连着捡会顺着音阶往上走
  item() { [523.25, 659.25, 783.99, 1046.5].forEach((f, k) => bell(f, 0.9 - k * 0.08, 0.05, k * 0.09)); tone(261.6, 1.1, 0.04, { type: 'triangle', a: 0.05 }); }, // 一串上行的和弦
  boom() { tone(92, 0.5, 0.2, { to: 34, a: 0.004 }); puff(1600, 0.55, 0.13, { to: 110 }); },                                                                    // 闷雷，没有尖的那一下
  use() { tone(392, 0.32, 0.05, { to: 784, type: 'triangle', a: 0.02 }); bell(1174.7, 0.4, 0.03, 0.12); puff(2600, 0.3, 0.012, { type: 'bandpass', to: 5200, a: 0.05 }); },
  pay() { bell(1568, 0.16, 0.04); bell(2093, 0.2, 0.03, 0.05); },                                                                                              // 银币落进钵里
  bleed() { tone(220, 0.2, 0.09, { to: 120 }); puff(700, 0.16, 0.05, { to: 240 }); },                                                                           // 一声闷哼
  nope() { tone(196, 0.09, 0.05, { type: 'triangle' }); tone(156, 0.14, 0.05, { type: 'triangle', at: 0.09 }); },                                              // 两声下行：不行
  door() { tone(150, 0.1, 0.07, { to: 82, a: 0.003 }); puff(420, 0.08, 0.03); },                                                                                // 木头轻碰
  bossdie() { tone(110, 1.4, 0.16, { to: 36, a: 0.01 }); puff(900, 1.2, 0.09, { to: 80 }); [392, 493.9, 587.3, 784].forEach((f, k) => bell(f, 1.6, 0.04, 0.35 + k * 0.14)); },
  die() { [440, 392, 329.6, 261.6, 220].forEach((f, k) => tone(f, 0.7, 0.07, { at: k * 0.17, type: 'triangle', a: 0.02 })); tone(110, 1.6, 0.06, { at: 0.5, a: 0.2 }); },
};
const GAP = { shoot: 70, hit: 60, kill: 50, pick: 60 }; // 同一种声音最短间隔（毫秒），免得叠成一片
function play(name) {
  const fn = SFX[name], now = performance.now();
  if (muted || !actx || !fn || now - (lastPlay[name] || 0) < (GAP[name] || 45)) return;
  lastPlay[name] = now; fn();
}
addEventListener('pointerdown', unlockAudio); addEventListener('keydown', unlockAudio);

const tapped = new Set(); // 按下瞬间记一笔，下一帧用掉：再短的一下轻点也不会漏

function start(opts = {}) {
  lastChar = opts.char || lastChar;
  g = new Game({ ...opts, char: lastChar });
  paused = false; pauseUI = false; holdR = 0;
  return brief();
}

function keyboardInput() {
  const k = c => (keys.has(c) || tapped.has(c) ? 1 : 0);
  return { mx: k('KeyD') - k('KeyA'), my: k('KeyS') - k('KeyW'),
    sx: k('ArrowRight') - k('ArrowLeft'), sy: k('ArrowDown') - k('ArrowUp'), bomb: !!(k('KeyE') || k('Space')), use: !!k('KeyQ'), pocket: !!k('KeyF') };
}

function tickOnce(inp, silent) {
  Object.assign(g.input, inp || (useBot ? botInput(g) : apiInput || keyboardInput()));
  g.step();
  tapped.clear();
  if (!silent) for (const name of g.sfx) play(name);
}

function brief() {
  const s = g.snapshot();
  return { tick: s.tick, state: s.state, floor: s.floor, hp: s.player.hp + '/' + s.player.maxHp, items: s.player.items,
    coins: s.player.coins, keys: s.player.keys, bombs: s.player.bombs,
    room: s.room.type + (s.room.cleared ? '(已清)' : ''), enemies: s.enemies.length, bullets: s.bullets, kills: s.kills };
}

let last = performance.now(), acc = 0;
function frame(now) {
  acc = Math.min(acc + (now - last) / 1000, 0.1); last = now;
  while (acc >= 1 / 60) { if (g && !paused && !mapOpen) tickOnce(); acc -= 1 / 60; }
  if (holdK() >= 1) { holdR = 0; start(); } // R 按满了：重开
  now0 = Math.floor(now / 16.7); render();
  requestAnimationFrame(frame);
}
requestAnimationFrame(frame);

// 一整帧：有对局就画石墙、游戏、两边的栏（暂停时再盖一页），没有就画选角界面
function render() {
  if (g) { drawBackdrop(ctx, L, g); draw(ctx, g, ui()); drawSide(ctx, g, L, mapOpen ? null : mouse, now0); if (paused && pauseUI && g.state === 'play') drawPause(ctx, g, L, now0, menuSel); const hk = holdK(); if (hk > 0) drawHold(ctx, L, hk); }
  else drawSelect(ctx, L, sel, now0);
}
function showSelect() { if (g) sel = Math.max(0, CHARACTERS.findIndex(c => c.id === lastChar)); g = null; mapOpen = false; }

// ----- 大地图：按住 Tab 展开，选一个去过的房间传送 -----
function moveCursor(dx, dy) {
  const { known } = mapLayout(g);
  let best = null, bs = Infinity;
  for (const r of known) {
    const rx = r.x - cursor.x, ry = r.y - cursor.y, along = rx * dx + ry * dy, side = Math.abs(rx * dy) + Math.abs(ry * dx);
    if (along <= 0) continue;
    const score = along + side * 2.5;
    if (score < bs) { bs = score; best = r; }
  }
  if (best) cursor = { x: best.x, y: best.y };
}
function tryTeleport() { if (g && cursor && g.teleport(cursor.x, cursor.y)) { mapOpen = false; keys.clear(); return true; } return false; }
const fullPos = e => { const b = canvas.getBoundingClientRect(); return [(e.clientX - b.left) * L.W / b.width, (e.clientY - b.top) * L.H / b.height]; }; // 整张画布里的逻辑坐标
function canvasPos(e) { const [x, y] = fullPos(e); return [x - L.ox, y - L.oy]; } // 游戏画面里的坐标
canvas.addEventListener('mousemove', e => { [mouse.x, mouse.y] = fullPos(e); if (!g) { const k = selectAt(L, mouse.x, mouse.y); if (k >= 0) sel = k; canvas.style.cursor = k >= 0 ? 'pointer' : 'default'; } else if (pauseUI) { const k = menuAt(g, L, mouse.x, mouse.y); if (k >= 0) menuSel = k; canvas.style.cursor = k >= 0 ? 'pointer' : 'default'; } else canvas.style.cursor = 'default'; });
canvas.addEventListener('mouseleave', () => { mouse.x = mouse.y = -1; });
const openMenu = v => { pauseUI = paused = v; menuSel = 0; holdR = 0; keys.clear(); };
function menuDo(k) { if (k === 0) openMenu(false); else if (k === 1) { openMenu(false); start(); } else if (k === 2) { openMenu(false); showSelect(); } }
canvas.addEventListener('click', e => { if (g && pauseUI) { const k = menuAt(g, L, ...fullPos(e)); if (k >= 0) menuDo(k); return; } if (g) return; const k = selectAt(L, ...fullPos(e)); if (k >= 0) { sel = k; start({ char: CHARACTERS[k].id }); } });
canvas.addEventListener('mousemove', e => { if (!mapOpen || !g) return; const r = mapCellAt(g, ...canvasPos(e)); if (r) cursor = { x: r.x, y: r.y }; });
canvas.addEventListener('click', e => { if (!mapOpen || !g) return; const r = mapCellAt(g, ...canvasPos(e)); if (r) { cursor = { x: r.x, y: r.y }; tryTeleport(); } });

addEventListener('keydown', e => {
  if (e.code.startsWith('Arrow') || e.code === 'Space' || e.code === 'Tab') e.preventDefault();
  if (e.code === 'Tab' && g && g.state === 'play' && !pauseUI) { if (!mapOpen) { mapOpen = true; cursor = { x: g.room.x, y: g.room.y }; } return; }
  if (!g) { // 选角界面：方向键 / WASD 选，回车或空格开始
    const n = CHARACTERS.length, d = { ArrowLeft: -1, KeyA: -1, ArrowRight: 1, KeyD: 1, ArrowUp: -6, KeyW: -6, ArrowDown: 6, KeyS: 6 }[e.code];
    if (d) sel = Math.abs(d) === 6 ? (sel + d + n) % n : (sel + d + n) % n;
    else if ((e.code === 'Enter' || e.code === 'Space') && !e.repeat) start({ char: CHARACTERS[sel].id });
    return;
  }
  if (pauseUI) { // 菜单开着：左右选按钮，回车确定，Esc / P 继续
    if (e.repeat) return;
    const d = { ArrowLeft: -1, KeyA: -1, ArrowUp: -1, KeyW: -1, ArrowRight: 1, KeyD: 1, ArrowDown: 1, KeyS: 1 }[e.code];
    if (d) menuSel = (menuSel + d + 3) % 3;
    else if (e.code === 'Enter' || e.code === 'Space') menuDo(menuSel);
    else if (e.code === 'Escape' || e.code === 'KeyP') openMenu(false);
    return;
  }
  if (mapOpen) { // 地图打开时，按键只用来选房间
    const d = { ArrowUp: [0, -1], KeyW: [0, -1], ArrowDown: [0, 1], KeyS: [0, 1], ArrowLeft: [-1, 0], KeyA: [-1, 0], ArrowRight: [1, 0], KeyD: [1, 0] }[e.code];
    if (d) moveCursor(...d);
    else if (e.code === 'Enter' || e.code === 'Space' || e.code === 'KeyE') tryTeleport();
    return;
  }
  keys.add(e.code);
  if (e.repeat) return;
  tapped.add(e.code);
  if (e.code === 'KeyR' && g) { if (g.state === 'play') holdR = performance.now(); else start(); } // 对局中要按住才重开；结算画面上按一下就行
  if (e.code === 'KeyP' && g.state === 'play') openMenu(true);
  if (e.code === 'KeyM') muted = !muted;
  if (e.code === 'KeyB') useBot = !useBot;
  if (e.code === 'Escape') { if (g.state === 'play') { mapOpen = false; openMenu(true); } else showSelect(); } // 对局中调出菜单；结算画面上直接回主菜单
});
addEventListener('keyup', e => { keys.delete(e.code); if (e.code === 'KeyR') holdR = 0; if (e.code === 'Tab') mapOpen = false; });
addEventListener('blur', () => { keys.clear(); mapOpen = false; holdR = 0; });

// ---------- 调试 / 自玩接口 ----------
// 在浏览器控制台里用，例如：
//   game.start({char:'zhusha', seed:1})   开一局
//   game.step(600, 'bot')                 暂停自动循环的情况下，让 AI 同步跑 600 帧
//   game.give('pomo'); game.boss('wuzishu'); game.god(true)
window.game = {
  get sim() { return g; },
  state: () => g.snapshot(),
  brief,
  start,
  pause(v = true) { paused = v; pauseUI = false; return paused; }, // 调试用的暂停不盖暂停页
  bot(v = true) { useBot = v; return useBot; },
  god(v = true) { g.god = v; return v; },
  input(o) { apiInput = o ? { mx: 0, my: 0, sx: 0, sy: 0, bomb: false, use: false, pocket: false, ...o } : null; },
  use() { return g.useActive(); },
  pocket(type, id) { g.player.pocket = type ? { type, id } : null; return g.describe(g.player.pocket); }, // 例如 game.pocket('card','bao')、game.pocket('pill',3)
  usePocket() { return g.usePocket(); },
  secret(type) { const ok = g.debugSecret(type); render(); return ok; }, // 'dark' 禁室 / 'light' 净室
  teleport(x, y) { const ok = g.teleport(x, y); render(); return ok; },
  map(v = true, cx, cy) { mapOpen = v; cursor = v ? { x: cx ?? g.room.x, y: cy ?? g.room.y } : null; render(); return mapOpen; },
  set(o) { Object.assign(g.player, o); return brief(); }, // 例如 game.set({coins:50, keys:3, bombs:9})
  step(n = 1, inp) {
    for (let i = 0; i < n && (g.state === 'play' || g.state === 'dying'); i++) tickOnce(inp === 'bot' ? botInput(g) : inp ? { mx: 0, my: 0, sx: 0, sy: 0, bomb: false, use: false, pocket: false, ...inp } : undefined, true);
    render();
    return brief();
  },
  give(id) { return g.giveItem(id); },
  spawn(type, x, y) { const e = g.makeEnemy(type, x, y); e.spawnT = 0; g.enemies.push(e); g.room.cleared = false; return g.enemies.length; }, // 调试：在当前房间放一只小怪
  boss(id) { return g.debugBoss(id); },
  goto(type) { return g.gotoRoom(type); },
  killAll() { g.killAll(); return brief(); },
  nextFloor(realm) { g.nextFloor(realm); return brief(); },
  list: () => ({ characters: CHARACTERS.map(c => c.id), items: ITEMS.map(i => i.id), bosses: ALL_BOSSES.map(b => b.id) }),
};

const q = new URLSearchParams(location.search);
if (q.has('char') || q.has('seed') || q.has('bot')) {
  start({ char: q.get('char') || undefined, seed: q.has('seed') ? Number(q.get('seed')) : undefined, god: q.get('god') === '1' });
  useBot = q.get('bot') === '1';
}
