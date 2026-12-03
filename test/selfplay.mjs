// 无头自玩测试：node test/selfplay.mjs
// 1) 无敌模式下每个角色必须能通关（验证流程走得通）
// 2) 正常模式下统计 AI 能打到第几层（粗看难度）
// 3) 每个 Boss、全道具叠加单独跑一遍，查崩溃和 NaN
import { Game } from '../src/game.js';
import { botInput } from '../src/bot.js';
import { CHARACTERS, ITEMS, BOSSES, ALL_BOSSES, CARDS, PILLS, STAGES, REALM } from '../src/data.js';

function check(g) {
  const p = g.player;
  if (![p.x, p.y, p.hp, g.playerDmg()].every(Number.isFinite)) throw new Error('NaN in player at tick ' + g.tick);
  for (const e of g.enemies) if (!Number.isFinite(e.x + e.y + e.hp)) throw new Error('NaN in enemy ' + e.type);
}

function run(g, maxTicks) {
  const end = g.tick + maxTicks;
  while ((g.state === 'play' || g.state === 'dying') && g.tick < end) {
    Object.assign(g.input, botInput(g));
    g.step();
    if (g.tick % 60 === 0) check(g);
  }
  return g;
}

let failed = 0;
const fail = msg => { failed++; console.log('  ✗ ' + msg); };

console.log('== 无敌通关（流程验证）==');
for (const [ci, c] of CHARACTERS.entries()) {
  const g = run(new Game({ char: c.id, seed: 7, god: true, route: ci % 2 }), 60 * 60 * 60);
  const line = `${c.name}  结果=${g.state}  层=${g.floor}  用时=${(g.tick / 60).toFixed(0)}s  击杀=${g.kills}  道具=${g.player.items.length}  路线=${g.path.map(r => REALM[r].name).join('→')}`;
  if (g.state === 'win') console.log('  ✓ ' + line); else fail(line);
}

console.log('== 正常模式（难度参考，3 个种子）==');
for (const c of CHARACTERS) {
  const res = [1, 2, 3].map(seed => run(new Game({ char: c.id, seed }), 60 * 60 * 20));
  console.log(`  ${c.name}  ` + res.map(g => `${g.state === 'win' ? '通关' : g.state === 'dead' ? '死于' + g.floor + '层' : '超时' + g.floor + '层'}`).join(' / '));
}

console.log('== 各 Boss 单挑（无敌，查卡死）==');
for (const b of ALL_BOSSES) {
  const g = new Game({ seed: 3, god: true });
  g.debugBoss(b.id);
  const arena = g.room;
  while (!arena.cleared && g.tick < 60 * 60 * 6) { Object.assign(g.input, botInput(g)); g.step(); }
  check(g);
  const line = `${b.name}  用时=${(g.tick / 60).toFixed(0)}s`;
  if (arena.cleared) console.log('  ✓ ' + line); else fail(line + '  未击败');
}

console.log('== 全道具叠加 ==');
{
  const g = new Game({ seed: 5 });
  for (const it of ITEMS) g.giveItem(it.id);
  run(g, 60 * 60 * 45);
  const line = `${ITEMS.length} 件道具  结果=${g.state}  层=${g.floor}  用时=${(g.tick / 60).toFixed(0)}s`;
  if (g.state === 'win') console.log('  ✓ ' + line); else fail(line);
}

console.log('== 掉落、商店、炸弹 ==');
{
  let shops = 0, coins = 0, bought = 0, n = 0;
  for (const seed of [11, 12, 13, 14, 15, 16]) {
    const g = new Game({ seed, god: true });
    let prev = 0;
    while (g.state === 'play' && g.floor <= 2 && g.tick < 60 * 60 * 15) {
      Object.assign(g.input, botInput(g)); g.step();
      if (g.player.coins > prev) coins += g.player.coins - prev;
      if (g.player.coins < prev) bought++;
      prev = g.player.coins;
    }
    for (let f = 0; f < 1; f++) if ([...g.rooms.values()].some(r => r.type === 'shop')) shops++;
    n++;
  }
  const line = `${n} 局前两层：共捡到 ${coins} 金币，购物 ${bought} 次，有商店的楼层 ${shops}/${n}`;
  if (coins > 0 && bought > 0 && shops > 0) console.log('  ✓ ' + line); else fail(line);
  const g = new Game({ seed: 2, god: true });
  g.room.rocks = new Set([4 * 15 + 8, 3 * 15 + 7]);
  g.input.bomb = true; for (let i = 0; i < 100; i++) g.step();
  if (g.room.rocks.size === 0 && g.player.bombs === 0) console.log('  ✓ 炸弹炸掉了旁边的石块'); else fail('炸弹没炸掉石块 rocks=' + g.room.rocks.size);
  const h = new Game({ seed: 2 });
  h.nextFloor();
  const tr = [...h.rooms.values()].find(r => r.type === 'treasure');
  if (tr.locked) console.log('  ✓ 第 2 层宝藏房上锁'); else fail('第 2 层宝藏房没上锁');
}

console.log('== 每件道具单独跑 40 秒 + 传送 ==');
{
  let bad = 0;
  for (const it of ITEMS) {
    try {
      const g = new Game({ seed: 21, god: true });
      g.giveItem(it.id);
      if (it.active) { g.gotoRoom('treasure'); if (!g.useActive() && it.id !== 'gaigao') throw new Error('主动道具用不出来'); }
      run(g, 2400); check(g);
      if (it.weapon && g.kills < 5) throw new Error('这种攻击方式 40 秒只杀了 ' + g.kills + ' 个');
    } catch (e) { bad++; fail(it.name + ': ' + e.message); }
  }
  if (!bad) console.log(`  ✓ ${ITEMS.length} 件道具都没有报错`);
  const g = new Game({ seed: 21, god: true });
  run(g, 3000);
  const start = [...g.rooms.values()].find(r => r.type === 'start');
  while (!g.room.cleared || g.room === start) { Object.assign(g.input, botInput(g)); g.step(); }
  const okTp = g.teleport(start.x, start.y) && g.room === start;
  const far = [...g.rooms.values()].find(r => !r.visited);
  const noTp = far ? !g.teleport(far.x, far.y) : true;
  if (okTp && noTp) console.log('  ✓ 能传送回去过的房间，不能传送到没去过的'); else fail('传送 ok=' + okTp + ' 拒绝=' + noTp);
  const h = new Game({ seed: 4 });
  h.giveItem('yimo'); h.player.hp = 1; h.hurtPlayer(2, null);
  if (h.state === 'play' && h.player.hp === h.player.maxHp && !h.player.items.includes('yimo')) console.log('  ✓ 遗墨复活一次后消失'); else fail('遗墨');
}

console.log('== 攻击方式两两组合 + 全叠 ==');
{
  const ws = ITEMS.filter(i => i.weapon);
  const combos = [];
  for (let a = 0; a < ws.length; a++) for (let b = a + 1; b < ws.length; b++) combos.push([ws[a], ws[b]]);
  combos.push(ws);
  let bad = 0;
  for (const c of combos) {
    const name = c.length > 2 ? '七件全叠' : c.map(i => i.name).join('+');
    try {
      const g = new Game({ seed: 33, god: true });
      for (const it of c) g.giveItem(it.id);
      if (Object.keys(g.stats.w).length !== c.length) throw new Error('没有全部生效');
      run(g, 2400); check(g);
      if (g.kills < 5) throw new Error('40 秒只杀了 ' + g.kills + ' 个');
    } catch (e) { bad++; fail(name + ': ' + e.message); }
  }
  if (!bad) console.log(`  ✓ ${combos.length} 种组合全部同时生效且能正常杀敌`);
}

console.log('== 禁室 / 净室 ==');
{
  const g = new Game({ seed: 8, god: true });
  const ok1 = g.debugSecret('dark') && g.room.type === 'dark' && g.room.pedestals.length >= 2 && g.room.pedestals.every(k => k.cost);
  const pd = g.room.pedestals[0], before = g.player.maxHp;
  g.player.x = pd.x; g.player.y = pd.y; for (let i = 0; i < 30; i++) g.step();
  const ok2 = g.player.maxHp === before - pd.cost * 2 && g.player.items.includes(pd.item) && g.player.deals === 1;
  const h = new Game({ seed: 8, god: true });
  h.debugSecret('light');
  const two = h.room.pedestals.length === 3; // 这一局还没受过伤：三选一
  h.player.x = h.room.pedestals[0].x; h.player.y = h.room.pedestals[0].y; for (let i = 0; i < 30; i++) h.step();
  const ok3 = two && h.room.pedestals.length === 0 && h.player.items.length === 1;
  const boss = [...h.rooms.values()].find(r => r.type === 'boss');
  const ok4 = Object.values(h.neighbors(h.room)).length === 1 && Object.values(h.neighbors(h.room))[0] === boss;
  if (ok1 && ok2) console.log('  ✓ 禁室：付出心之容器换到道具'); else fail('禁室 ' + ok1 + ok2);
  if (ok3) console.log('  ✓ 净室：免费三选一，拿了一个其余的消失'); else fail('净室');
  if (ok4) console.log('  ✓ 暗室只和 Boss 房相通'); else fail('暗室连通');
  let dark = 0, light = 0, n = 0;
  for (let seed = 100; seed < 160; seed++) { const q = new Game({ seed }); const b = [...q.rooms.values()].find(r => r.type === 'boss'); const r = q.rollSecret(b); n++; if (r) r.type === 'dark' ? dark++ : light++; }
  console.log(`  · 无伤过层时 60 次抽样：禁室 ${dark} 次，净室 ${light} 次，没开门 ${n - dark - light} 次`);
}

console.log('== 隐藏房、交互物 ==');
{
  let hid = 0, kinds = new Set(), spikes = 0;
  for (let seed = 200; seed < 230; seed++) {
    const g = new Game({ seed }); g.nextFloor();
    for (const r of g.rooms.values()) { if (r.type === 'hidden') hid++; for (const k of r.props.values()) kinds.add(k.kind); spikes += r.spikes.size; }
  }
  if (hid === 30 && kinds.size === 9 && kinds.has('lock') && spikes > 0) console.log('  ✓ 30 个楼层都有隐藏房，9 种物件（含锁闸）和尖刺都会生成'); else fail(`隐藏房 ${hid}/30 物件 ${[...kinds]} 尖刺 ${spikes}`);
  // 找一个贴着隐藏房的房间，在那面墙边放炸弹
  const g = new Game({ seed: 201, god: true });
  const H = [...g.rooms.values()].find(r => r.type === 'hidden');
  let host = null, dir = null;
  for (const [d, [dx, dy]] of Object.entries({ N: [0, 1], S: [0, -1], W: [1, 0], E: [-1, 0] })) { const r = g.rooms.get((H.x + dx) + ',' + (H.y + dy)); if (r && r.type !== 'boss') { host = r; dir = d; break; } }
  g.enterRoom(host, null); g.enemies = []; g.room.cleared = true;
  const before = Object.keys(g.neighbors(host)).length;
  const P = { N: [360, 20], S: [360, 412], W: [20, 216], E: [700, 216] }[dir];
  g.player.x = P[0]; g.player.y = P[1]; g.input = { mx: 0, my: 0, sx: 0, sy: 0, bomb: true }; g.step(); g.input.bomb = false;
  for (let i = 0; i < 100; i++) g.step();
  const opened = H.revealed && Object.keys(g.neighbors(host)).length === before + 1;
  g.enterRoom(H, dir);
  if (opened && g.room.pickups.length >= 3) console.log('  ✓ 炸开墙能进隐藏房，里面有东西'); else fail('隐藏房炸不开 ' + opened);
  // 讨墨人：一直施舍，最终会给道具并离开
  const b = new Game({ seed: 5, god: true });
  b.room.props = new Map(); b.room.rocks = new Set(); b.addProp(b.room, 4 * 15 + 9, 'beggar');
  b.player.coins = 99; b.player.x = 8.5 * 48 - 14; b.player.y = 4.5 * 48; b.input = { mx: 1, my: 0, sx: 0, sy: 0 };
  for (let i = 0; i < 2500 && b.room.props.size; i++) b.step();
  if (!b.room.props.size && b.room.pedestals.length === 1 && b.player.coins < 99) console.log(`  ✓ 讨墨人收了 ${99 - b.player.coins} 枚金币后送出道具并离开`); else fail('讨墨人');
  // 功德箱：投 10 枚幸运 +1
  const c = new Game({ seed: 5, god: true });
  c.addProp(c.room, 4 * 15 + 9, 'box'); c.player.coins = 10; c.player.x = 8.5 * 48 - 14; c.player.y = 4.5 * 48; c.input = { mx: 1, my: 0, sx: 0, sy: 0 };
  for (let i = 0; i < 400; i++) c.step();
  if (c.player.coins === 0 && c.stats.luck === 1) console.log('  ✓ 功德箱投满 10 枚，幸运 +1'); else fail('功德箱 luck=' + c.stats.luck);
  // 陶罐：三发打碎
  const q = new Game({ seed: 5, god: true });
  q.addProp(q.room, 4 * 15 + 10, 'pot'); q.input = { mx: 0, my: 0, sx: 1, sy: 0 };
  for (let i = 0; i < 200; i++) q.step();
  if (!q.room.props.size && !q.room.rocks.size) console.log('  ✓ 陶罐能被墨弹打碎'); else fail('陶罐');
}

console.log('== 字符和丹药 ==');
{
  let bad = 0;
  for (const c of CARDS) {
    try {
      const g = new Game({ seed: 41, god: true });
      g.giveItem('kelou'); g.player.charge = 0; g.player.hp = 1;
      if (c.id === 'dun') g.gotoRoom('shop'); // 回起始房的字符得先离开起始房
      g.spawnPickup('coin', 300, 200, 0);
      g.player.pocket = { type: 'card', id: c.id };
      if (!g.usePocket()) throw new Error('用不出来');
      if (g.player.pocket) throw new Error('用完没消失');
      run(g, 600); check(g);
    } catch (e) { bad++; fail('字符 ' + c.glyph + ': ' + e.message); }
  }
  if (!bad) console.log(`  ✓ ${CARDS.length} 种字符都能用`);
  const g = new Game({ seed: 41 });
  const looks = new Set(g.pillMap);
  for (let look = 0; look < PILLS.length; look++) if (g.describe({ type: 'pill', id: look }).title !== '不明灵药') fail('丹药没吃就认得');
  for (let look = 0; look < PILLS.length; look++) { g.player.pocket = { type: 'pill', id: look }; g.usePocket(); check(g); }
  if (looks.size === PILLS.length && g.pillKnown.size === PILLS.length && g.describe({ type: 'pill', id: 0 }).title !== '不明灵药') console.log(`  ✓ ${PILLS.length} 种丹药：外观随机对应效果，吃过才认得`); else fail('丹药映射');
  const a = new Game({ seed: 1 }).pillMap.join(), b = new Game({ seed: 2 }).pillMap.join();
  if (a !== b) console.log('  ✓ 不同种子的丹药对应关系不同'); else fail('丹药每局一样');
  const h = new Game({ seed: 41 }); h.giveItem('danjing');
  let allGood = true; for (let look = 0; look < PILLS.length; look++) if (h.pillEffect(look) % 2) allGood = false;
  if (allGood) console.log('  ✓ 丹经让所有丹药都变成好效果'); else fail('丹经');
  // 口袋已满时再捡：换下来的掉在脚边，不会立刻换回去
  const q = new Game({ seed: 41 }); q.player.pocket = { type: 'card', id: 'cai' };
  q.spawnPickup('card', q.player.x, q.player.y, 0, { id: 'yao' }); for (let i = 0; i < 80; i++) q.step();
  if (q.player.pocket.id === 'yao' && q.room.pickups.length === 1 && q.room.pickups[0].id === 'cai') console.log('  ✓ 口袋满时再捡会交换，旧的留在地上'); else fail('口袋交换');
}

console.log('== 佛教题材的新内容 ==');
{
  const g = new Game({ seed: 4 }); g.giveItem('lunhui'); g.gotoRoom('shop'); g.player.coins = 9; g.player.hp = 1; g.hurtPlayer(2, null); for (let i = 0; i < 8; i++) g.step(); // 受击会顿几帧
  if (g.state === 'play' && g.room.type === 'start' && g.player.hp === g.player.maxHp && g.player.coins === 0 && !g.player.items.includes('lunhui')) console.log('  ✓ 轮回：在起点转生，银币清零，只生效一次'); else fail('轮回');
  const h = new Game({ seed: 4 }); h.gotoRoom('shop'); const before = h.price(h.room.goods[0]); h.giveItem('boyu');
  if (before === 15 && h.price(h.room.goods[0]) === 11) console.log('  ✓ 钵盂：商店便宜三成（15 → 11）'); else fail('钵盂 ' + before + '→' + h.price(h.room.goods[0]));
  const c = new Game({ seed: 5, god: true }); c.addProp(c.room, 4 * 15 + 9, 'censer'); c.player.coins = 3; c.player.x = 8.5 * 48 - 14; c.player.y = 4.5 * 48; c.input = { mx: 1, my: 0, sx: 0, sy: 0 };
  for (let i = 0; i < 60; i++) c.step();
  const had = !!c.player.bless; c.nextFloor();
  { // 乞丐：站在旁边、贴着他横着走过都不扣钱；正对着顶住才给
    const run = (px, py, mx, my, n) => { const b = new Game({ seed: 5, god: true }); b.addProp(b.room, 4 * 15 + 9, 'beggar'); b.player.coins = 9; b.player.x = px; b.player.y = py; b.input = { mx, my, sx: 0, sy: 0 }; for (let i = 0; i < n; i++) b.step(); return 9 - b.player.coins; };
    const X = 9.5 * 48, Y = 4.5 * 48;
    const stand = run(X - 38, Y, 0, 0, 200), graze = run(X - 40, Y - 60, 0, 1, 120), tap = run(X - 38, Y, 1, 0, 6), push = run(X - 38, Y, 1, 0, 60);
    if (!stand && !graze && !tap && push >= 1 && push <= 2) console.log('  ✓ 托钵僧：站在旁边、擦身走过、轻碰一下都不扣钱；顶住 1 秒只给了 ' + push + ' 枚'); else fail('乞丐判定 ' + [stand, graze, tap, push]);
  }
  if (had && c.player.coins === 0 && !c.player.bless) console.log('  ✓ 香炉：花 3 枚银币求得祈福，下一层失效'); else fail('香炉');
  const q = new Game({ seed: 6 }); q.giveItem('huiyan'); const hid = [...q.rooms.values()].find(r => r.hidden);
  if (hid.seen && !hid.revealed) console.log('  ✓ 慧眼：密室位置可见，但墙没打通'); else fail('慧眼');
  const seen = {}, wrong = [];
  for (let seed = 300; seed < 420; seed++) {
    const m = new Game({ seed, god: true });
    for (let f = 1; f <= STAGES.length; f++) {
      m.gotoRoom('boss'); const id = m.enemies.find(e => e.boss).bossId; (seen[m.realm] ??= new Set()).add(id);
      if (ALL_BOSSES.find(b => b.id === id).realm !== m.realm || !STAGES[f - 1].includes(m.realm)) wrong.push(id + '@' + m.realm);
      if (f < STAGES.length) m.nextFloor(STAGES[f][(seed + f) % STAGES[f].length]);
    }
  }
  const total = Object.values(seen).reduce((a, x) => a + x.size, 0), single = Object.keys(REALM).filter(r => (seen[r]?.size || 0) < 2 && !REALM[r].end);
  if (!wrong.length && total === ALL_BOSSES.length && !single.length && Object.keys(seen).length === Object.keys(REALM).length) console.log(`  ✓ ${STAGES.length} 层 ${Object.keys(REALM).length} 个界域：${ALL_BOSSES.length} 个 Boss 都在自己神话的那一层出场，除决战外每个界域至少 2 个`); else fail('Boss 归属 ' + wrong.slice(0, 5) + ' 共 ' + total + ' 单 Boss 界域 ' + single);
  { // 岔路：Boss 房清掉后开两个下行口，走哪个进哪个
    const m = new Game({ seed: 9, god: true }); m.gotoRoom('boss'); m.killAll(); for (let i = 0; i < 300 && !m.room.exits; i++) m.step();
    const ex = m.room.exits || [], pick = ex[1];
    if (pick) { m.player.x = 360; m.player.y = 100; for (let i = 0; i < 70; i++) m.step(); m.player.x = pick.x; m.player.y = pick.y; m.step(); } // 先在远处等下行口激活，再踩上去
    if (ex.length === 2 && m.floor === 2 && m.realm === 'yomi') console.log('  ✓ 岔路：第一层 Boss 房开出两个下行口，走右边那个进了黄泉'); else fail('岔路 ' + ex.length + ' ' + m.floor + ' ' + m.realm);
  }
  { // 契约室付账：容器不够时用魂心补
    { // 心共 12 格：容器扣掉后，空出来的格子能装魂心
      const k = new Game({ seed: 3 }), r = k.player; r.maxHp = 12; r.hp = 12; r.armor = 12;
      const full = k.addSoul(2); k.payHearts(2); const after = k.addSoul(2) + k.addSoul(2) + k.addSoul(2);
      k.addContainer(1);
      if (full === 0 && after === 4 && r.maxHp === 10 && r.armor === 14) console.log('  ✓ 心共 12 格：满格捡不起魂心，付掉 2 颗容器后能多装 2 颗魂心，再加容器会顶掉一颗魂心'); else fail('心格 ' + [full, after, r.maxHp, r.armor]);
    }
    { // 一颗容器 + 一颗魂心也能付 1 颗的价，付完只剩魂心，还活着
      const k = new Game({ seed: 4 }), r = k.player; r.maxHp = 2; r.hp = 2; r.armor = 2;
      const ok = k.payHearts(1), mid = [r.maxHp, r.hp, r.armor].join('/');
      k.hurtPlayer(1); const alive = k.state === 'play' && r.armor === 1;
      r.iframes = 0; k.hurtPlayer(1);
      const b = new Game({ seed: 4 }); b.player.maxHp = 2; b.player.hp = 2; const no = b.payHearts(1);
      if (ok && mid === '0/0/2' && alive && k.state !== 'play' && !no) console.log('  ✓ 一颗容器 + 一颗魂心：能换 1 颗的道具，换完只剩一颗魂心；魂心打光才死；只有一颗容器没魂心时不成交'); else fail('末颗容器 ' + [ok, mid, alive, k.state, no]);
    }
    const m = new Game({ seed: 9 }), p = m.player; p.maxHp = 2; p.hp = 2; p.armor = 6;
    const ok = m.payHearts(2), a = [p.maxHp, p.hp, p.armor].join('/');
    const n = new Game({ seed: 9 }), q = n.player; q.maxHp = 2; q.hp = 2; q.armor = 2; const no = n.payHearts(2);
    if (ok && a === '0/0/2' && !no && q.maxHp === 2 && q.armor === 2) console.log('  ✓ 契约付账：1 颗容器 + 3 颗魂心付 2 颗的价，扣 1 颗容器和 2 颗魂心；凑不够就不成交、什么都不扣'); else fail('契约付账 ' + ok + ' ' + a + ' ' + no);
  }
}

console.log('== 卖血与魂心掉落 ==');
{
  const g = new Game({ seed: 5 }); g.addProp(g.room, 4 * 15 + 9, 'altar'); g.player.x = 8.5 * 48 - 14; g.player.y = 4.5 * 48; g.input = { mx: 1, my: 0, sx: 0, sy: 0 };
  for (let i = 0; i < 60; i++) g.step();
  if (g.player.hp < g.player.maxHp && !g.player.floorHurt) console.log('  ✓ 在血祭坛献心不算受伤，不影响暗门概率'); else fail('卖血 hp=' + g.player.hp + ' floorHurt=' + g.player.floorHurt);
  const h = new Game({ seed: 5 }); h.hurtPlayer(1, null);
  if (h.player.floorHurt) console.log('  ✓ 被打掉红心仍然算'); else fail('受伤没记');
  const q = new Game({ seed: 9 }); let soul = 0, n = 4000;
  for (let i = 0; i < n; i++) { q.room.pickups = []; q.dropLoot(300, 200); soul += q.room.pickups.filter(k => k.type === 'ink').length; }
  if (soul > n * 0.04 && soul < n * 0.12) console.log(`  ✓ 清房奖励里魂心约占 ${(soul / n * 100).toFixed(1)}%`); else fail('魂心掉率 ' + soul + '/' + n);
}

console.log('== 反馈与死亡动画 ==');
{
  const { hasIcon } = await import('../src/icons.js');
  const missing = ITEMS.filter(i => !hasIcon(i.id)).map(i => i.name);
  if (!missing.length) console.log(`  ✓ ${ITEMS.length} 件道具都有自己的图标`); else fail('缺图标：' + missing.join('、'));
  const g = new Game({ seed: 3, god: true }); g.debugBoss('cuozi'); const boss = g.enemies[0];
  g.damageEnemy(boss, 1e9);
  const stillThere = !boss.dead && boss.dying > 0 && !g.room.cleared;
  let n = 0; while (!boss.dead && n++ < 400) g.step();
  for (let i = 0; i < 5; i++) g.step();
  if (stillThere && boss.dead && n > 60 && g.room.cleared) console.log(`  ✓ Boss 死亡动画演了 ${n} 帧才算击杀，之后房间清空`); else fail('Boss 死亡动画 ' + stillThere + ' ' + n);
  const h = new Game({ seed: 3 }); h.player.hp = 1; h.hurtPlayer(2, null);
  const dying = h.state === 'dying'; let m = 0; while (h.state === 'dying' && m++ < 400) h.step();
  if (dying && h.state === 'dead' && m > 60) console.log(`  ✓ 人物死亡动画演了 ${m} 帧才进结算`); else fail('人物死亡动画 ' + dying + ' ' + m);
  const q = new Game({ seed: 3 }); q.hurtPlayer(1, null); const t0 = q.tick; for (let i = 0; i < 5; i++) q.step();
  if (q.tick === t0 && q.hurtFlash > 0) console.log('  ✓ 受击有顿帧和闪红'); else fail('受击反馈');
  const w = new Game({ seed: 3, god: true }); w.giveItem('bifeng'); w.giveItem('qingyan'); w.input = { mx: 0, my: 0, sx: 1, sy: 0 };
  for (let i = 0; i < 70; i++) w.step(); w.input.sx = 0; w.step();
  if (w.player.blade.mode === 'fly' && w.player.blade.fire && w.player.beamT === 0) console.log('  ✓ 锤子 + 天火：蓄满掷出燃烧的锤子，不再另外喷一道'); else fail('锤子天火 ' + JSON.stringify(w.player.blade) + w.player.beamT);
  const c = new Game({ seed: 3 }); c.giveItem('nianzhu'); c.player.shield = 1; c.gotoRoom('shop');
  const cap = new Game({ seed: 3 }); for (const id of ['tugai', 'shengguang', 'nianzhu']) cap.giveItem(id); cap.player.shield = 3; cap.gotoRoom('shop');
  if (c.player.shield === 1 && cap.stats.shield === 1 && cap.player.shield === 1) console.log('  ✓ 念珠念回来的护盾换房间不丢；埃癸斯、光轮、念珠一起带，护盾也只有一层'); else fail('护盾上限 ' + [c.player.shield, cap.stats.shield, cap.player.shield]);
}

console.log('== 每种攻击方式都能打碎陶罐 ==');
{
  const bad = [];
  const tryPot = (label, ids, extra) => {
    const g = new Game({ seed: 5, god: true }); for (const id of ids) g.giveItem(id);
    const p = g.player, c = Math.floor(p.x / 48) + 2, r = Math.floor(p.y / 48), idx = r * 15 + c;
    g.room.rocks.delete(idx); g.room.props.delete(idx); g.addProp(g.room, idx, 'pot');
    for (let i = 0; i < 600 && g.room.props.has(idx); i++) { const ctl = p.aim || p.orb, px = (c + 0.5) * 48; // 能操控的（准星、宝珠）就对着罐子来回瞄
      g.input = { mx: 0, my: 0, sx: i % 150 >= 135 ? 0 : ctl && ctl.x > px ? -1 : 1, sy: 0 }; g.step(); }
    if (g.room.props.has(idx)) bad.push(label);
  };
  const NAME = Object.fromEntries(ITEMS.map(i => [i.id, i]));
  const W = ['feiliu', 'bifeng', 'qingyan', 'zhinang', 'xuanzhen', 'dianjing', 'kubi'];
  tryPot('普通火花', []);
  for (const a of W) tryPot(NAME[a].name, [a]);
  for (let i = 0; i < W.length; i++) for (let j = i + 1; j < W.length; j++) tryPot(NAME[W[i]].name + '+' + NAME[W[j]].name, [W[i], W[j]]);
  tryPot('七种全叠', W);
  if (!bad.length) console.log(`  ✓ 单件 ${W.length} 种、两两 21 种、全叠，都能把面前的陶罐打碎`); else fail('打不碎罐子：' + bad.join('、'));
}

{ // 行者的影子要跟着每一种攻击方式出手
  console.log('== 二重身跟随攻击方式 ==');
  const run = (items, hold) => {
    const g = new Game({ seed: 11, char: 'xingzhe', god: true });
    for (const id of items) g.giveItem(id);
    g.enemies = []; g.bullets = [];
    const p = g.player; p.x = 200; p.y = 300;
    let beam = 0, drops = 0, ghost = 0;
    for (let k = 0; k < 400; k++) {
      Object.assign(g.input, { mx: 0, my: 0, sx: k % 200 < hold ? 1 : 0, sy: 0 });
      const before = g.drops.length;
      g.step();
      if (p.clone && p.clone.beamT > 0 && p.beamT <= 0) beam++;
      if (g.drops.length > before) drops += g.drops.length - before;
      if (p.clone && p.clone.blade && p.clone.blade.mode === 'fly') ghost++;
    }
    return { beam, drops, ghost };
  };
  const NAME = Object.fromEntries(ITEMS.map(i => [i.name, i.id]));
  const a = run([NAME['天火']], 150), b = run([NAME['妙尔尼尔']], 60);
  if (a.beam > 10) console.log('  ✓ 天火：本体的火柱熄了之后，影子还在喷它那一道（' + a.beam + ' 帧）'); else fail('影子天火 ' + JSON.stringify(a));
  { // 宝珠：影子带一颗小的；天火 + 宝珠时小宝珠也向四面喷
    const g = new Game({ seed: 11, char: 'xingzhe', god: true });
    g.giveItem(NAME['宝珠'] || ITEMS.find(i => /宝珠/.test(i.name)).id); g.giveItem(NAME['天火']);
    g.enemies = []; let orb = 0, rays = 0;
    for (let k = 0; k < 400; k++) { Object.assign(g.input, { mx: 0, my: 0, sx: k % 200 < 150 ? 1 : 0, sy: 0 }); g.step(); const c = g.player.clone; if (c && c.orb && c.orb.r < g.player.orb.r) orb++; if (c && c.beamT > 0) rays = Math.max(rays, g.beamRays(c).length); }
    if (orb > 200 && rays === 4) console.log('  ✓ 宝珠：影子带着一颗小宝珠；叠天火时小宝珠也向四面喷'); else fail('影子宝珠 ' + orb + '/' + rays);
  }
  { // 禁室不出重复道具；纺锤一定换成别的；池子抽干了借普通道具
    const g = new Game({ seed: 21, god: true }); let dup = 0, same = 0, n = 0;
    const DARK = ITEMS.filter(i => i.pool === 'dark').map(i => i.id);
    for (let r = 0; r < 12; r++) {
      const room = { pedestals: [], goods: [] }; g.room = room;
      for (let k = 0; k < 3; k++) room.pedestals.push({ item: g.rollItem('dark', room.pedestals.map(q => q.item)), pool: 'dark', cost: 1, x: 0, y: 0 });
      const before = room.pedestals.map(q => q.item);
      if (new Set(before).size < 3) dup++;
      ITEMS.find(i => i.id === 'gaigao').use(g);
      const after = room.pedestals.map(q => q.item);
      if (new Set(after).size < 3) dup++;
      same += after.filter((id, k) => id === before[k]).length; n++;
      g.player.items.push(after[0]);
    }
    if (!dup && !same) console.log('  ✓ 禁室：连开 12 间都没有重复道具，纺锤每次都换成了别的'); else fail('禁室重复 ' + dup + ' 没换 ' + same);
  }
  if (b.ghost > 0) console.log('  ✓ 妙尔尼尔：影子握着自己的锤子，你掷出一秒后它也掷出、再飞回手里'); else fail('影子锤 ' + JSON.stringify(b));
  { // 所有攻击方式的组合：影子都要真的打出伤害（以后加新方式，这条会自动覆盖到）
    const W = ITEMS.filter(i => i.weapon).map(i => i.id), sets = [...W.map(x => [x]), ...W.flatMap((x, i) => W.slice(i + 1).map(y => [x, y])), W];
    const bad = [];
    for (const set of sets) {
      const g = new Game({ seed: 5, char: 'xingzhe', god: true });
      for (const id of set) g.giveItem(id);
      g.enemies = []; g.bullets = [];
      const p = g.player; p.x = 200; p.y = 300;
      // 让本体打不出伤害：把本体倍率压成 0，只剩影子的那一半
      p.mult = 0;
      g.enemies.push({ id: 9999, type: 'dummy', x: 330, y: 300, r: 40, hp: 1e9, maxHp: 1e9, speed: 0, kx: 0, ky: 0, vx: 0, vy: 0, boss: false, dead: false, t: 0, flash: 0 });
      const e = g.enemies[0];
      for (let k = 0; k < 700 && e.hp >= 1e9; k++) {
        const ctl = p.aim || p.orb; let sx = 1, sy = 0;
        if (ctl) { sx = Math.sign(Math.round((e.x - ctl.x) / 12)); sy = Math.sign(Math.round((e.y - ctl.y) / 12)); if (!sx && !sy) sx = k % 2 ? 1 : -1; }
        const hold = k % 160 < 130;
        Object.assign(g.input, { mx: 0, my: 0, sx: hold ? sx : 0, sy: hold ? sy : 0 });
        g.enemies = [e]; e.x = 330; e.y = 300; e.dead = false; g.bullets = [];
        g.step();
      }
      if (e.hp >= 1e9) bad.push(set.map(id => ITEMS.find(i => i.id === id).name).join('+'));
    }
    if (!bad.length) console.log('  ✓ ' + sets.length + ' 种攻击方式组合：影子都打出了伤害'); else fail('影子没出手：' + bad.join('、'));
  }
}
{
  console.log('== 新道具、商店、献血联动 ==');
  const X = 9.5 * 48, Y = 4.5 * 48;
  const altar = items => { const b = new Game({ seed: 5, god: false }); for (const id of items) b.giveItem(id); b.addProp(b.room, 4 * 15 + 9, 'altar'); b.player.shield = b.stats.shield; b.player.x = X - 38; b.player.y = Y; b.input = { mx: 1, my: 0, sx: 0, sy: 0 }; const hp = b.player.hp; for (let i = 0; i < 20; i++) b.step(); return { lost: hp - b.player.hp, shield: b.player.shield, coins: b.room.pickups.filter(k => k.type === 'coin').length + b.player.coins }; };
  const plain = altar([]), aegis = altar(['tugai']);
  if (plain.lost === 1 && aegis.lost === 1 && aegis.shield === 1 && aegis.coins >= 1) console.log('  ✓ 血祭坛：有埃癸斯也照样扣半颗血，护盾不代付、也不消耗'); else fail('护盾献血 ' + JSON.stringify([plain, aegis]));
  { const b = new Game({ seed: 5 }), q = b.player; b.addProp(b.room, 4 * 15 + 9, 'altar'); q.maxHp = 4; q.hp = 2; q.armor = 3; const log = [];
    for (let k = 0; k < 6; k++) { const pr = b.room.props.get(4 * 15 + 9); pr.paid = 0; b.interact(4 * 15 + 9, pr, X, Y); log.push(q.hp + '/' + q.armor); } // 这条只测扣血顺序：每次把献血次数清零，不让祭坛中途碎掉
    if (log.join(' ') === '1/3 0/3 0/2 0/1 0/1 0/1' && b.state === 'play') console.log('  ✓ 献血顺序：先把红心扣光，再扣魂心，最后留半颗（' + log.join(' → ') + '）'); else fail('献血顺序 ' + log.join(' ')); }
  let sum1 = 0, sum2 = 0; for (let k = 0; k < 40; k++) { const m = new Game({ seed: 100 + k }), n = new Game({ seed: 100 + k }); n.giveItem('jiali'); for (const [gm, add] of [[m, v => sum1 += v], [n, v => sum2 += v]]) { gm.addProp(gm.room, 4 * 15 + 9, 'altar'); gm.player.hp = 6; gm.interact(4 * 15 + 9, gm.room.props.get(4 * 15 + 9), X, Y); add(gm.room.pickups.filter(q => q.type === 'coin').length); } }
  if (sum2 === sum1 * 2) console.log('  ✓ 迦梨之舌：血祭坛的银币翻倍（40 次 ' + sum1 + ' → ' + sum2 + '）'); else fail('迦梨 ' + sum1 + '/' + sum2);
  { const g = new Game({ seed: 4 }); g.gotoRoom('shop'); const gs = g.room.goods, kinds = gs.map(k => k.kind).join(',');
    const second = ITEMS.find(i => i.id === gs[1].item), okPool = second.pool === 'shop' || ['boyu', 'tanmo2', 'zhuji', 'huiyan'].includes(second.id);
    if (gs.length === 7 && kinds === 'item,item,heart,ink,key,bomb,pocket' && okPool && gs.filter(k => k.sale).length === 1 && gs[0].item !== gs[1].item) console.log('  ✓ 商店：7 件货（两件道具，第二件出自商店池「' + second.name + '」），其中一件半价'); else fail('商店 ' + kinds + ' ' + second.name);
    const ink = gs.find(k => k.kind === 'ink'); g.player.coins = 20; g.player.x = ink.x; g.player.y = ink.y; const a0 = g.player.armor; g.step();
    if (g.player.armor === a0 + 2) console.log('  ✓ 商店：买到一颗魂心'); else fail('买魂心'); }
  { const up = id => { const g = new Game({ seed: 2 }); const m = g.player.maxHp; g.giveItem(id); return (g.player.maxHp - m) / 2; };
    const r = ['shenzhuan', 'taitan', 'shiliu', 'jinpingguo', 'mana', 'suma', 'zhuyin'].map(up).join('');
    const g = new Game({ seed: 2 }); g.giveItem('putizi'); const m = g.player.maxHp; for (let k = 0; k < 5; k++) g.nextFloor();
    if (r === '1122111' && g.player.maxHp === m + 6) console.log('  ✓ 加血量上限：神馔/泰坦之心/苏摩酒/蟠桃/吗哪各 +1，石榴/金苹果各 +2，菩提子下三层共 +3'); else fail('血上限 ' + r + ' ' + (g.player.maxHp - m)); }
  { const g = new Game({ seed: 2 }); g.giveItem('shouhu'); g.player.hp = 1; g.hurtPlayer(4, null); const saved = g.state === 'play' && g.player.hp === 2 && g.player.shield === 1; g.player.iframes = 0; g.player.shield = 0; g.player.hp = 1; g.hurtPlayer(4, null); // 救完会补一层护盾：把它拿掉再打第二下 for (let k = 0; k < 8; k++) g.step();
    const died = g.state !== 'play'; const h = new Game({ seed: 2 }); h.giveItem('abadun');
    if (saved && died && h.player.maxHp === 0 && h.player.armor >= 4 && h.state === 'play') console.log('  ✓ 守护天使每层只救一次、救完补一层护盾；亚巴顿把容器全换成魂心'); else fail('守护/亚巴顿 ' + [saved, died, h.player.maxHp, h.player.armor]); }
  { const g = new Game({ seed: 2 }); g.giveItem('mana'); const a0 = g.player.armor; g.nextFloor(); const mannaOk = g.player.armor === a0 + 4;
    const h = new Game({ seed: 2 }); h.giveItem('shengguang'); h.player.shield = h.stats.shield; h.bullets.push({ x: 1, y: 1, vx: 0, vy: 0, r: 5, life: 99 }); const hp = h.player.hp; h.hurtPlayer(1, null);
    const pool = ITEMS.filter(i => i.pool === 'light' || ['tugai', 'yimo', 'xunzi', 'zhihe', 'lianhua', 'nianzhu'].includes(i.id)), plain = pool.filter(i => !i.apply);
    if (mannaOk && h.player.hp === hp && h.bullets.length === 0 && !plain.length) console.log('  ✓ 净室 ' + pool.length + ' 件道具都带持续效果：吗哪每层再降魂心，光轮挡下一击时清屏'); else fail('净室强化 ' + [mannaOk, h.bullets.length, plain.map(i => i.name)]); }
  { const g = new Game({ seed: 2 }); for (const id of ['zhangbu', 'huoyao', 'buquan']) g.giveItem(id); const c = g.player.coins, b = g.player.bombs; g.player.hp = 1; g.nextFloor();
    if (g.player.coins === c + 5 && g.player.bombs === b + 2 && g.player.hp === g.player.maxHp) console.log('  ✓ 下一层：账簿 +5 银币，火药桶 +2 炸弹，不老泉回满'); else fail('下层结算'); }
}
{
  console.log('== 各界域的小怪 ==');
  const { ENEMIES, REALM_ENEMIES } = await import('../src/data.js');
  const bad = [], used = new Set();
  for (const [realm, pool] of Object.entries(REALM_ENEMIES)) { if (!REALM[realm]) bad.push(realm); for (const k of pool) { used.add(k); if (!ENEMIES[k]) bad.push(realm + ':' + k); } }
  const unused = Object.keys(ENEMIES).filter(k => !used.has(k) && !['mini', 'illusion'].includes(k));
  // 每种小怪单独放进房间跑 20 秒：不能出 NaN、不能跑出房间，无敌的机器人要能打死它
  const stuck = [];
  for (const k of Object.keys(ENEMIES)) {
    const g = new Game({ seed: 8, god: true }); g.room.cleared = false; g.enemies = [g.makeEnemy(k, 500, 150), g.makeEnemy(k, 200, 300)];
    for (let i = 0; i < 60 * 40 && g.enemies.length; i++) { Object.assign(g.input, botInput(g)); g.step(); for (const e of g.enemies) if (!Number.isFinite(e.x + e.y + e.hp) || e.x < 0 || e.y < 0 || e.x > 720 || e.y > 432) { stuck.push(k + ' 出界'); g.enemies = []; } }
    if (g.enemies.length) stuck.push(k + ' 没打死');
  }
  if (!bad.length && !unused.length && !stuck.length) console.log('  ✓ ' + Object.keys(ENEMIES).length + ' 种小怪：12 个界域的池子都有效，每种都有地方出场，单独放出来都正常、能被打死'); else fail('小怪 ' + JSON.stringify({ bad, unused, stuck }));
}
{
  console.log('== 主动道具 ==');
  const mk = id => { const g = new Game({ seed: 6 }); g.giveItem(id); g.room.cleared = false; g.enemies = [g.makeEnemy('blob', 500, 150), g.makeEnemy('dot', 200, 300)]; for (const e of g.enemies) e.spawnT = 0; return g; };
  const horn = mk('jingtang'); const h0 = horn.enemies[0].hp; horn.bullets.push({ x: 1, y: 1, vx: 0, vy: 0, r: 5, life: 99 }); horn.useActive();
  const vajra = mk('jingang'); vajra.useActive();
  const wheel = mk('zhuanjing'); const d0 = wheel.playerDmg(); wheel.useActive();
  const hands = mk('qianzi'); hands.useActive();
  const vase = mk('ganlu'); vase.player.hp = 2; vase.useActive();
  const sand = mk('kelou'); sand.bullets.push({ x: 1, y: 1, vx: 0, vy: 0, r: 5, life: 99 }); sand.useActive();
  const ok = [horn.enemies.every(e => e.dead || e.hp < h0) && !horn.bullets.length, vajra.enemies.every(e => e.dead || e.stunT > 0), Math.abs(wheel.playerDmg() / d0 - 1.5) < 1e-9, hands.shots.length === 60 && hands.player.iframes >= 60, vase.player.hp === 4 && vase.player.shield === 1, sand.freeze === 360 && !sand.bullets.length];
  if (ok.every(Boolean)) console.log('  ✓ 号角重创并清弹、金刚杵劈遍全屋、转经筒伤害 ×1.5、千手 60 发并无敌一秒、甘露瓶回心加护盾、时之沙停 6 秒并清弹'); else fail('主动道具 ' + ok);
}
{
  const g = new Game({ char: 'tuise', seed: 1 }), p = g.player, base = g.playerDmg();
  p.hp = 2; const low = g.playerDmg(); p.hp = p.maxHp; g.addContainer(2, 4); const six = g.playerDmg(); g.giveItem('abadun'); const aba = g.playerDmg();
  if (Math.abs(low / base - 1.9) < 1e-9 && six === base && Math.abs(aba / base - 1.4) < 1e-9) console.log('  ✓ 阿修罗：空三颗心 ×1.9；六颗全满没有加成；拿亚巴顿后容器没了，不算空心，只剩亚巴顿自己的 ×1.4'); else fail('阿修罗 ' + [base, low, six, aba]);
}
{
  console.log('== 掉落物的体积 ==');
  const g = new Game({ seed: 5 }), X = 9.5 * 48, Y = 4.5 * 48; g.addProp(g.room, 4 * 15 + 9, 'altar'); g.player.x = X - 38; g.player.y = Y; g.player.hp = g.player.maxHp = 12;
  let gave = 0; for (let k = 0; k < 9; k++) { const pr = g.room.props.get(4 * 15 + 9); if (!pr) break; g.interact(4 * 15 + 9, pr, X, Y); gave++; } // 献够四次以后祭坛可能碎：碎了就停
  g.input = { mx: 0, my: -1, sx: 0, sy: 0 }; for (let k = 0; k < 14; k++) g.step(); g.input = { mx: 0, my: 0, sx: 0, sy: 0 }; // 走开一点，别把钱捡了
  const n0 = g.room.pickups.length; for (let k = 0; k < 120; k++) g.step();
  const pk = g.room.pickups, inAltar = g.room.props.has(4 * 15 + 9) ? pk.filter(q => Math.abs(q.x - X) < 24 + q.r - 1 && Math.abs(q.y - Y) < 24 + q.r - 1).length : 0; // 祭坛碎了那一格就空了，压上去不算错
  let overlap = 0; for (let a = 0; a < pk.length; a++) for (let b = a + 1; b < pk.length; b++) if (Math.hypot(pk[a].x - pk[b].x, pk[a].y - pk[b].y) < pk[a].r + pk[b].r - 1) overlap++;
  if (pk.length >= 4 && !inAltar && !overlap) console.log('  ✓ 献了 ' + gave + ' 次血，地上 ' + pk.length + ' 枚银币：没有一枚压在祭坛上，也没有互相叠着'); else fail('掉落物 ' + [n0, pk.length, inAltar, overlap]);
}
{
  console.log('== 血祭坛碎裂 ==');
  let min = 99, kinds = new Set(), bad = 0;
  for (let seed = 1; seed <= 60; seed++) {
    const g = new Game({ seed }), i = 4 * 15 + 10; g.addProp(g.room, i, 'altar');
    let n = 0; while (g.room.props.has(i) && n < 60) { g.player.hp = 10; g.interact(i, g.room.props.get(i), 10.5 * 48, 4.5 * 48); n++; }
    const pd = g.room.pedestals.at(-1);
    if (g.room.props.has(i) || !pd || !['xuejing', 'jidao'].includes(pd.item)) bad++; else { min = Math.min(min, n); kinds.add(pd.item); }
  }
  const g = new Game({ seed: 3 }); g.giveItem('jidao'); const h = g.player.hp, used = g.useActive() && g.useActive() && g.player.hp === h - 2, hp2 = (g.player.hp = 0), coins = g.room.pickups.filter(k => k.type === 'coin').length;
  g.player.hp = 0; g.player.armor = 1; const refused = !g.useActive() && g.player.armor === 1;
  const g2 = new Game({ seed: 3 }), m0 = g2.player.maxHp, s0 = g2.stats.speed; g2.giveItem('xuejing');
  if (!bad && min === 4 && kinds.size === 2 && used && g.player.hp === 0 && h - 1 >= 0 && coins >= 1 && refused && g2.player.maxHp === m0 + 2 && Math.abs(g2.stats.speed / s0 - 1.1) < 1e-9)
    console.log('  ✓ 祭坛最早第 4 次献血时碎，碎出血晶或祭刀；祭刀不用充能、连按两次扣两个半颗心换银币、只剩半颗时不让用；血晶 +1 容器、移速 +10%');
  else fail('血祭坛 ' + [bad, min, [...kinds], used, coins, refused, g2.player.maxHp - m0]);
}
{
  console.log('== 机制型 Boss、残魂、房间难度档 ==');
  const mk = id => { const g = new Game({ seed: 2 }); g.debugBoss(id); const e = g.enemies[0]; e.spawnT = 0; return [g, e]; };
  let [g, e] = mk('nidhogg'); g.step(); const h0 = e.hp; g.damageEnemy(e, 50); const under = e.under && e.hp === h0;
  [g, e] = mk('taotie'); e.inhale = true; g.damageEnemy(e, 50); const ate = e.hp === e.maxHp && e.belly === 1; e.inhale = false; e.weak = true; g.damageEnemy(e, 10); const dbl = e.maxHp - e.hp === 20;
  [g, e] = mk('xirang'); g.damageEnemy(e, 1e6); const two = g.enemies.filter(q => !q.dead && q.gen === 1).length === 2; for (const q of [...g.enemies]) g.damageEnemy(q, 1e6); const four = g.enemies.filter(q => !q.dead && q.gen === 2).length === 4;
  [g, e] = mk('rahu'); g.step(); const o = e.orbs[0]; g.shots.push({ x: o.x, y: o.y, vx: 0, vy: 0, r: 6, dmg: 99, life: 30, maxLife: 30, pierce: 0, bounce: 0, hit: [], age: 0 }); g.step(); const blocked = e.hp === e.maxHp && e.orbs.length === 5;
  [g, e] = mk('cyclops'); g.zone(2.5 * 48, 2.5 * 48, 30, 1, { rock: true }); g.step(); const rock = g.room.rocks.has(2 * 15 + 2);
  let mini = 0, tiers = [0, 0, 0]; for (let seed = 1; seed <= 8; seed++) { const q = new Game({ seed }); for (const r of q.rooms.values()) if (r.tier) tiers[r.tier - 1]++; q.nextFloor(); q.nextFloor(); for (const r of q.rooms.values()) if (r.mini) mini++; }
  if (under && ate && dbl && two && four && blocked && rock && mini === 8 && tiers[0] > 0 && tiers[1] === 0 && tiers[2] === 0)
    console.log('  ✓ 尼德霍格钻地时打不到；饕餮吸气时吞火花、撑着时伤害加倍；息壤一裂二、二裂四；罗睺的宝珠挡火花；独眼巨人的石头留在地上；第三层每层有一个残魂；第一层只出简单档的房间');
  else fail('机制型 Boss ' + [under, ate, dbl, two, four, blocked, rock, mini, tiers]);
}
{
  console.log('== 攻击方式和弹道类道具的兼容 ==');
  // 一个空房间、一个打不死的靶子，放在 (ex,ey)；玩家在房间正中
  const mk = (items, ex = 500, ey = 216) => { const g = new Game({ seed: 3 }); g.debugBoss('cuozi'); g.enemies.length = 0; g.player.x = 360; g.player.y = 216; for (const id of items) g.giveItem(id);
    const e = g.makeEnemy('dot', ex, ey); e.hp = e.maxHp = 1e6; e.spawnT = 0; e.speed = 0; g.enemies.push(e); return [g, e]; };
  const lost = e => 1e6 - e.hp, bad = [];
  let [g, e] = mk(['feiliu', 'xunzi'], 480, 290); g.fire(1, 0); if (!(lost(e) > 0)) bad.push('拉之眼+追踪');            // 靶子偏在斜下方，直射打不到
  [g, e] = mk(['feiliu'], 480, 290); g.fire(1, 0); if (lost(e) > 0) bad.push('对照：没有追踪时不该打到');
  [g, e] = mk(['feiliu', 'suimo']); g.fire(1, 0); if (g.shots.filter(b => b.child).length !== 2) bad.push('拉之眼+分裂');
  [g, e] = mk(['feiliu', 'tanmo'], 500, 100); g.fire(1, 0); if (g.fx.filter(f => f.k === 'beam').length !== 3) bad.push('拉之眼+回声');
  [g, e] = mk(['xuanzhen', 'suimo']); g.player.orb = { x: 500, y: 216, vx: 0, vy: 0, cd: 0 }; g.updateWeapon(g.player, 0, 0); if (g.shots.filter(b => b.child).length !== 2 || !(lost(e) > 0)) bad.push('宝珠+分裂');
  [g, e] = mk(['xuanzhen', 'xunzi'], 520, 216); g.player.orb = { x: 380, y: 216, vx: 0, vy: 0, cd: 0 }; for (let k = 0; k < 90; k++) g.updateWeapon(g.player, 0, 0); if (!(lost(e) > 0)) bad.push('宝珠+追踪');
  const hammer = items => { const [q, t] = mk(['bifeng', ...items]); q.stats.crit = items.includes('motou') ? 1 : 0; q.player.blade = { x: 500, y: 216, mode: 'hold', dx: 1, dy: 0, pow: 2 }; q.player.face = [1, 0]; q.player.x = 472; q.updateWeapon(q.player, 0, 0); return [q, lost(t)]; };
  const h0 = hammer([])[1], hc = hammer(['motou'])[1], hm = hammer(['fencha'])[1], hs = hammer(['suimo'])[0].shots.filter(b => b.child).length;
  if (!(Math.abs(hc / h0 - 2.5) < 1e-6)) bad.push('锤子+暴击 ' + hc / h0); if (!(Math.abs(hm / h0 - 1.5) < 1e-6)) bad.push('锤子+三叉戟 ' + hm / h0); if (hs !== 2) bad.push('锤子+分裂');
  const sky = items => { const [q, t] = mk(['qingyan', ...items], 500, 300); const p = q.player; p.beamT = 5; p.beamMax = 32; p.beamDir = [1, 0]; for (let k = 0; k < 40 && p.beamT > 0; k++) { p.beamT = Math.max(p.beamT, 5); q.updateWeapon(p, 0, 0); if (k > 30) p.beamT = 0; } return [q, lost(t)]; };
  if (sky([])[1] > 0) bad.push('对照：天火不追踪时不该打到'); if (!(sky(['xunzi'])[1] > 0)) bad.push('天火+追踪');
  { const [q] = mk(['qingyan', 'tanmo']); q.player.beamDir = [1, 0]; if (q.beamRays(q.player).length !== 2) bad.push('天火+回声'); }
  const star = items => { const [q, t] = mk(['dianjing', ...items], 500, 216); const p = q.player; p.aim = { x: 470, y: 230 }; p.fireCd = 0; q.updateWeapon(p, 0.001, 0); const n = q.drops.length; for (let k = 0; k < 80; k++) q.updateWeapon(p, 0, 0); return [q, t, n]; };
  { const [, t0, n0] = star([]); const [, t1] = star(['shizi']); const [q2, , n2] = star(['fencha']); const [q3] = star(['suimo']);
    if (!(lost(t0) > 0) || n0 !== 1) bad.push('陨星基础'); if (!(t1.poisonT > 0)) bad.push('陨星+蛇毒'); if (n2 !== 3) bad.push('陨星+三叉戟 ' + n2); if (!q3.fx.some(f => f.k === 'boom' && f.r < 40)) bad.push('陨星+分裂'); }
  { const [q, t] = mk(['zhinang', 'jiaomo', 'suimo']); q.fire(1, 0); for (let k = 0; k < 60; k++) q.updateShots(); if (!(t.slowT > 0)) bad.push('火罐+蛛丝'); }
  if (!bad.length) console.log('  ✓ 拉之眼吃追踪 / 分裂 / 回声；宝珠吃追踪 / 分裂；锤子吃暴击 / 三叉戟 / 分裂；天火吃追踪 / 回声；陨星吃蛇毒 / 三叉戟 / 分裂；火罐吃蛛丝');
  else fail('攻击方式兼容 ' + bad.join('、'));
}
{
  console.log('== 净室 ==');
  const bad = [], LIGHT = new Set(['jinpingguo', 'mana', 'shengguang', 'shipian', 'shouhu', 'mingjing', 'gudeng', 'yuhua', 'jinwu', 'qilin', 'yuegui', 'wugou', 'shengyong']);
  let three = 0, two = 0, foreign = 0, sun = 0;
  for (let seed = 1; seed <= 60; seed++) { const g = new Game({ seed }); g.player.floorHurt = seed % 2 === 0; g.debugSecret('light'); const ids = g.room.pedestals.map(k => k.item);
    if (ids.length === 3) three++; else if (ids.length === 2) two++; foreign += ids.filter(id => !LIGHT.has(id)).length; if (ids.includes('jinwu')) sun++; if (new Set(ids).size !== ids.length) bad.push('重复'); }
  if (three !== 30 || two !== 30) bad.push('无伤三选一 ' + three + '/' + two); if (foreign) bad.push('混进了别的池子 ' + foreign); if (!sun) bad.push('金乌从没出现');
  let g = new Game({ seed: 2 }); const d0 = g.playerDmg(), f0 = g.stats.fireDelay, m0 = g.player.maxHp; g.giveItem('jinwu');
  if (Math.abs(g.playerDmg() / d0 - 2) > 1e-9 || !g.stats.homing || Math.abs(g.stats.fireDelay / f0 - 1.25) > 1e-9 || g.player.maxHp !== m0 + 2 || g.player.hp !== g.player.maxHp) bad.push('金乌');
  g = new Game({ seed: 2 }); g.giveItem('wugou'); const full = g.playerDmg(); g.player.hp--; if (Math.abs(full / g.playerDmg() - 1.3) > 1e-9) bad.push('无垢');
  g = new Game({ seed: 2 }); g.giveItem('mana'); const a4 = g.playerDmg(); g.player.armor = 0; if (Math.abs(a4 - g.playerDmg() - 0.6) > 1e-9) bad.push('吗哪 ' + (a4 - g.playerDmg()));
  g = new Game({ seed: 2, god: false }); g.giveItem('qilin'); g.debugBoss('cuozi'); g.enemies.length = 0; { const e = g.makeEnemy('dot', g.player.x + 4, g.player.y); e.spawnT = 0; g.enemies.push(e); const hp = g.player.hp, eh = e.hp; for (let k = 0; k < 5; k++) g.step(); if (g.player.hp !== hp || !(e.hp < eh)) bad.push('麒麟角'); }
  g = new Game({ seed: 2, god: false }); g.giveItem('shengguang'); g.player.shield = 1; g.hurtPlayer(1, null); const gone = g.player.shield === 0; g.player.iframes = 0; for (let k = 0; k < 610; k++) g.step(); if (!gone || g.player.shield !== 1) bad.push('光轮回盾');
  g = new Game({ seed: 2 }); g.giveItem('yuegui'); const b0 = g.player.bonusDmg; g.debugBoss('cuozi'); g.enemies.length = 0; g.room.debugBoss = false; g.step(); if (Math.abs(g.player.bonusDmg - b0 - 0.15) > 1e-9) bad.push('约柜');
  if (!bad.length) console.log('  ✓ 净室只出专属道具；这一层没受伤三选一、受过伤二选一；金乌伤害 ×2 并追踪；无垢、吗哪、麒麟角、光轮回盾、约柜都按说明生效');
  else fail('净室 ' + bad.join('、'));
}
{
  console.log('== 下行口防误入 ==');
  const g = new Game({ seed: 4, god: true }); g.gotoRoom('boss'); g.player.x = 260; g.player.y = 216 + 60; // 就站在左边那个下行口会开出来的位置
  for (const e of g.enemies) e.dying = 1, e.hp = 0; for (let k = 0; k < 200; k++) g.step(); // Boss 死了，站着不动三秒多
  const stay = g.floor === 1 && !!g.room.exits && g.room.exits[0].armed === false;
  g.input = { mx: 0, my: -1, sx: 0, sy: 0 }; for (let k = 0; k < 40; k++) g.step(); const armed = g.room.exits.some(ex => ex.armed); // 走开
  const ex = g.room.exits[0]; g.input = { mx: 0, my: 0, sx: 0, sy: 0 }; g.player.x = ex.x; g.player.y = ex.y; g.step(); g.step();
  if (stay && armed && g.floor === 2) console.log('  ✓ Boss 死时站在下行口上不会被直接带走；走开再踩上去才下楼'); else fail('下行口 ' + [stay, armed, g.floor]);
}
console.log('== 同种子可复现 ==');
{
  const a = run(new Game({ seed: 42 }), 3000).snapshot(), b = run(new Game({ seed: 42 }), 3000).snapshot();
  if (JSON.stringify(a) === JSON.stringify(b)) console.log('  ✓ 两次结果一致'); else fail('同种子结果不同');
}

console.log(failed ? `\n${failed} 项失败` : '\n全部通过');
process.exit(failed ? 1 : 0);
