// 纯逻辑模拟：不碰 DOM，浏览器和 Node 都能跑。固定步长，每次 step() 是 1/60 秒。
import { EXTRA_ITEMS, ROOM_TEMPLATES, BASE_STATS, CHARACTERS, ITEMS, BOSSES, ENEMIES, SHARED_POOL, PROPS, CARDS, PILLS, ALL_BOSSES, BLESSINGS, STAGES, REALM, REALM_ENEMIES } from './data.js';

export const TILE = 48, COLS = 15, ROWS = 9, RW = COLS * TILE, RH = ROWS * TILE;
export const DIRS = { N: [0, -1], S: [0, 1], W: [-1, 0], E: [1, 0] };
export const OPP = { N: 'S', S: 'N', W: 'E', E: 'W' };
export const DOOR_POS = { N: [RW / 2, 0], S: [RW / 2, RH], W: [0, RH / 2], E: [RW, RH / 2] };
export const ITEM_MAP = Object.fromEntries([...ITEMS, ...EXTRA_ITEMS].map(i => [i.id, i]));
export const CARD_MAP = Object.fromEntries(CARDS.map(c => [c.id, c]));
const D4 = Object.values(DIRS);
const TAU = Math.PI * 2;
const clamp = (v, a, b) => (v < a ? a : v > b ? b : v);

function mulberry32(a) {
  return function () {
    a |= 0; a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

export class Game {
  constructor(opts = {}) {
    this.seed = (opts.seed ?? Math.floor(Math.random() * 2 ** 31)) >>> 0;
    this.rand = mulberry32(this.seed);
    this.char = CHARACTERS.find(c => c.id === opts.char) || CHARACTERS[0];
    this.input = { mx: 0, my: 0, sx: 0, sy: 0 };
    this.tick = 0; this.state = 'play'; this.god = !!opts.god;
    this.floor = 0; this.realm = null; this.path = []; this.route = opts.route ?? null; this.kills = 0; this.hitsTaken = 0; this.nextId = 1;
    this.fx = []; this.banner = null; this.offered = new Set();
    this.shots = []; this.bullets = []; this.enemies = []; this.spawnQueue = [];
    this.bombs = []; this.decals = []; this.shake = 0; this.puddles = []; this.allies = []; this.freeze = 0; this.drops = []; this.zones = [];
    this.sfx = []; this.hitstop = 0; this.hurtFlash = 0; this.deathT = 0; // 反馈：本帧音效、顿帧、受击闪红、死亡动画倒计时
    this.player = {
      x: RW / 2, y: RH / 2, r: 13, vx: 0, vy: 0, hp: this.char.hp, maxHp: this.char.hp,
      items: [], iframes: 0, fireCd: 0, shield: 0, bonusDmg: 0, orbitA: 0,
      famX: RW / 2, famY: RH / 2, famCd: 0, face: [0, 1], doorLock: 0,
      coins: 0, keys: 0, bombs: 1, bombHeld: false, armor: 0, active: null, charge: 0, useHeld: false,
      shotCharge: 0, shotN: 0, hist: [], clone: null, bugs: 0,
      wCharge: 0, wDir: [0, 1], beamT: 0, beamMax: 32, beamDir: [0, 1], blade: null, orb: null, aim: null,
      deals: 0, floorHurt: false, lampA: 0, donated: 0, luckBonus: 0,
      malaN: 0, roomHurt: false, bless: null, haste: 0,
      pocket: null, pocketHeld: false, mods: { dmg: 0, rate: 1, speed: 1, luck: 0 }, invuln: 0, rage: false,
    };
    // 丹药外观 → 效果：每局洗一次牌
    this.pillMap = PILLS.map((_, i) => i);
    for (let i = this.pillMap.length - 1; i > 0; i--) { const j = this.ri(i + 1); [this.pillMap[i], this.pillMap[j]] = [this.pillMap[j], this.pillMap[i]]; }
    this.pillKnown = new Set();
    this.recalc();
    this.nextFloor();
    for (let i = 0; i < (this.char.startItems || 0); i++) this.giveItem(this.rollItem());
    for (const id of this.char.startWith || []) this.giveItem(id);
    this.banner = { title: this.char.name, desc: this.char.desc, t: 240 };
  }

  ri(n) { return Math.floor(this.rand() * n); }
  pick(arr) { return arr[this.ri(arr.length)]; }

  // ---------- 属性与道具 ----------
  recalc() {
    const s = BASE_STATS();
    s.w = {};
    { const b = this.player.bless; if (b) { s.dmg += b.dmg || 0; s.fireDelay *= b.rate || 1; s.speed *= b.speed || 1; s.luck += b.luck || 0; s.shield += b.shield || 0; } }
    { const m = this.player.mods; s.luck += this.player.luckBonus + m.luck; s.dmg = Math.max(0.5, s.dmg + m.dmg); s.fireDelay *= m.rate; s.speed *= m.speed; }
    if (this.char.apply) this.char.apply(s);
    for (const id of this.player.items) { const it = ITEM_MAP[id]; if (it.apply) it.apply(s); }
    // 攻击方式道具全部生效，各自的数值修正也都算上
    s.w = {};
    for (const id of this.player.items) { const it = ITEM_MAP[id]; if (it.weapon) { s.w[it.mode] = true; if (it.tune) it.tune(s); } }
    s.fireDelay = Math.max(5, s.fireDelay);
    s.shield = Math.min(1, s.shield); // 护盾最多一层：埃癸斯、光轮、祈福、木乃伊的裹布都只是"每间房有一层"，不叠加
    this.stats = s;
  }

  // 空着的心：还在、但没装血的心之容器。被换掉或化掉的容器已经不存在了，不算。阿修罗的怒气按这个数算
  emptyHearts() { const p = this.player; return Math.max(0, Math.floor((p.maxHp - p.hp) / 2)); }
  playerDmg() {
    const p = this.player, s = this.stats;
    const missing = this.emptyHearts();
    return (s.dmg + p.bonusDmg + s.coinDmg * Math.min(p.coins, 50) * 0.05 + (s.manna ? 0.3 * Math.min(6, Math.ceil(p.armor / 2)) : 0)) * s.dmgMult * (s.pure && p.maxHp > 0 && p.hp >= p.maxHp ? 1.3 : 1) * (1 + s.berserk * 0.3 * missing) * (p.rage ? 2 : 1) * (p.haste > 0 ? 1.5 : 1); // 转经筒转着的时候伤害 +50%
  }

  giveItem(id, via = 'free') { // via：怎么来的——free 白拿（宝库、宝箱、赠送）、shop 花钱买、deal 拿心换
    const it = ITEM_MAP[id], p = this.player;
    if (!it) return false;
    (this.itemLog ||= []).push({ id, floor: this.floor || 0, via }); // 记下每件道具是在第几层拿到的（0 = 开局自带），统计道具强度用
    if (it.active) {
      // 主动道具只能带一个：旧的放回脚下，走开再回来才能换回去
      if (p.active) this.room.pedestals.push({ x: p.x, y: p.y, item: p.active, born: this.tick, wait: true });
      p.active = id; p.charge = it.charge;
    } else {
      p.items.push(id);
      this.recalc();
      if (it.onPickup) it.onPickup(this);
    }
    this.banner = { title: it.name, desc: it.desc, t: 200 };
    this.sfx.push('item');
    return true;
  }

  useActive() {
    const p = this.player, it = ITEM_MAP[p.active];
    if (!it) return false;
    p.charge = Math.min(p.charge, it.charge);
    if (p.charge < it.charge) return false;
    if (!it.use(this)) return false;
    p.charge = 0; this.sfx.push('use');
    return true;
  }

  // 传送到去过的房间：当前房间必须已清空
  canTeleport(room) { return this.state === 'play' && this.room.cleared && !!room && room !== this.room && room.visited && room.cleared; }
  teleport(x, y) {
    const room = this.rooms.get(x + ',' + y);
    if (!this.canTeleport(room)) return false;
    this.warp(room);
    return true;
  }
  // 落在目标房间的一扇门边，免得直接踩到道具、下楼口或 Boss
  warp(room) {
    const door = Object.keys(this.neighbors(room))[0];
    this.enterRoom(room, door ? OPP[door] : null);
  }

  // ----- 口袋里的消耗品 -----
  // 丹药实际生效的效果：丹经会把坏丹药换成对应的好丹药
  pillEffect(look) { const e = this.pillMap[look]; return this.stats.pharma && e % 2 === 1 ? e - 1 : e; }
  describe(k) {
    if (!k) return null;
    if (k.type === 'card') { const c = CARD_MAP[k.id]; return { title: `「${c.glyph}」泥板`, desc: c.desc, tag: '泥板 · 按 F 使用' }; }
    const known = this.pillKnown.has(k.id) || this.stats.pharma, e = PILLS[this.pillEffect(k.id)];
    return known ? { title: e.name, desc: e.desc, tag: '灵药 · 按 F 喝下' }
      : { title: '不明灵药', desc: '喝下去才知道是什么。同一种颜色的灵药，这一局里效果都一样', tag: '灵药 · 按 F 喝下' };
  }
  usePocket() {
    const p = this.player, k = p.pocket;
    if (!k) return false;
    if (k.type === 'card') {
      const c = CARD_MAP[k.id];
      if (!c.use(this)) { this.fx.push({ k: 'text', x: p.x, y: p.y - 24, text: '现在用不了', t: 45, max: 45 }); return false; }
      this.banner = { title: `「${c.glyph}」泥板`, desc: c.desc, t: 180 };
    } else {
      const e = PILLS[this.pillEffect(k.id)];
      p.pocket = null; // 先清空：迷丹会换房间
      e.apply(this); this.pillKnown.add(k.id); this.recalc();
      this.banner = { title: e.name, desc: e.desc, t: 180 };
    }
    p.pocket = null;
    return true;
  }
  spawnConsumable(x, y, scatter = 3) {
    if (this.rand() < 0.55) this.spawnPickup('pill', x, y, scatter, { id: this.ri(PILLS.length) });
    else this.spawnPickup('card', x, y, scatter, { id: this.pick(CARDS).id });
  }
  pocketSwap(k) { // 口袋已有东西时，旧的掉在脚边，要走开再回来才会换回去
    const p = this.player, old = p.pocket;
    p.pocket = k;
    if (old) this.spawnPickup(old.type, p.x, p.y, 0, { id: old.id, wait: true });
  }

  // avoid：这次绝不能抽到的（同一间房里已经摆着的、正要被换掉的）。当前房间摆着的自动算进去
  rollItem(pool = 'main', avoid = []) {
    const own = this.player.items, room = this.room;
    const shown = new Set([...avoid, ...(room ? [...room.pedestals.map(k => k.item), ...room.goods.map(k => k.item)] : [])]);
    const inPool = i => (pool === 'main' ? !i.pool : i.pool === pool || SHARED_POOL[pool].includes(i.id));
    const free = i => !own.includes(i.id) && i.id !== this.player.active && !shown.has(i.id);
    const ALL = pool === 'main' ? ITEMS : [...ITEMS, ...EXTRA_ITEMS]; // 后加的专属道具在另一张表里
    let list = ALL.filter(i => inPool(i) && free(i) && !this.offered.has(i.id));
    if (!list.length) list = ALL.filter(i => inPool(i) && free(i));           // 这个池子里没见过的抽完了：见过但没拿的可以再出
    if (!list.length && pool !== 'main') return this.rollItem('main', avoid);  // 这个池子彻底空了：借普通道具
    if (!list.length) list = ITEMS.filter(i => !i.pool && !shown.has(i.id));
    if (!list.length) list = ITEMS.filter(i => !i.pool);
    const it = this.pick(list);
    this.offered.add(it.id);
    return it.id;
  }

  // 用心之容器付账；容器不够就用墨心抵（每颗容器抵两颗墨心）
  // 心一共 12 格：心之容器和魂心共用。容器少了，空出来的格子就能装魂心
  addSoul(half) {
    const p = this.player, got = Math.max(0, Math.min(half, 24 - p.maxHp - p.armor));
    p.armor += got; return got;
  }
  addContainer(n = 1, heal = 2) {
    const p = this.player;
    if (this.stats.hpLocked) return false;
    p.maxHp = Math.min(24, p.maxHp + n * 2); p.armor = Math.min(p.armor, 24 - p.maxHp);
    p.hp = Math.min(p.maxHp, p.hp + heal); return true;
  }
  payHearts(n) {
    const p = this.player;
    // 先扣心之容器，不够的部分每颗容器用两颗魂心补；两样加起来还不够就不成交
    // 最后一颗容器也可以付掉，只要付完身上还剩魂心（之后就只靠魂心活着）
    const red = this.stats.hpLocked ? 0 : Math.min(n, p.maxHp / 2), soul = (n - red) * 4;
    if (p.armor < soul || (p.maxHp - red * 2 <= 0 && p.armor - soul <= 0)) return false;
    p.maxHp -= red * 2; p.hp = Math.min(p.hp, p.maxHp); p.armor -= soul;
    return true;
  }

  // 打完 Boss 后，Boss 房可能开出一扇暗门：禁室（拿心换强力道具）或净室（免费二选一）
  rollSecret(boss, force) {
    const p = this.player;
    const chance = 0.3 + (p.floorHurt ? 0 : 0.4) + 0.05 * this.stats.luck; // 这一层没掉过红心，概率大增
    if (!force && this.rand() >= chance) return null;
    const cells = D4.map(d => [boss.x + d[0], boss.y + d[1]]).filter(([x, y]) => x >= 0 && y >= 0 && x <= 8 && y <= 8 && !this.rooms.has(x + ',' + y));
    if (!cells.length) return null;
    const [x, y] = this.pick(cells);
    const type = force || (p.deals > 0 ? 'dark' : this.rand() < 0.5 ? 'dark' : 'light'); // 做过交易的人，净室不再为他开门
    const room = { x, y, type, cleared: true, visited: false, init: false, rocks: new Set(), props: new Map(), spikes: new Set(), marked: new Set(), pickups: [], pedestals: [], goods: [],
      trapdoor: null, locked: false, parent: boss };
    this.rooms.set(x + ',' + y, room);
    this.banner = { title: type === 'dark' ? '契约室' : '圣所', desc: '墙上开了一扇暗门', t: 220 };
    return room;
  }

  // ---------- 楼层 ----------
  // realm：岔路口选的界域；不传就走这一层的第一个选项
  nextFloor(realm) {
    if (this.floor >= STAGES.length) { this.state = 'win'; return; }
    const opts = STAGES[this.floor];
    this.realm = opts.includes(realm) ? realm : opts[0];
    this.floor++; this.path.push(this.realm);
    this.player.floorHurt = false;
    { // 每下一层结算的道具
      const p = this.player, s = this.stats;
      p.guardUsed = false;
      if (s.bodhi && (p.bodhiN || 0) < 3) { p.bodhiN = (p.bodhiN || 0) + 1; this.addContainer(1, 2); }
      if (s.ledger) p.coins = Math.min(99, p.coins + 5 * s.ledger);
      if (s.powder) p.bombs = Math.min(99, p.bombs + 2 * s.powder);
      if (s.spring) p.hp = p.maxHp;
      if (s.manna) this.addSoul(4 * s.manna);
    }
    if (this.player.bless) { this.player.bless = null; this.recalc(); } // 祈福只管一层
    this.floorTick = this.tick;
    this.genFloor();
  }

  genFloor() {
    const key = (x, y) => x + ',' + y;
    let rooms, start, tries = 0;
    for (;;) {
      rooms = new Map();
      const add = (x, y) => {
        const r = { x, y, type: 'normal', cleared: false, visited: false, init: false,
          rocks: new Set(), props: new Map(), spikes: new Set(), marked: new Set(), pickups: [], pedestals: [], goods: [], trapdoor: null, locked: false };
        rooms.set(key(x, y), r); return r;
      };
      start = add(4, 4);
      const target = this.floor >= STAGES.length ? 11 : Math.min(20, 9 + this.floor * 2); // 每层比原来多三四间；最后一层是决战，路短一些
      let guard = 0;
      while (rooms.size < target && guard++ < 4000) {
        const b = this.pick([...rooms.values()]);
        const d = this.pick(D4);
        const nx = b.x + d[0], ny = b.y + d[1];
        if (nx < 0 || ny < 0 || nx > 8 || ny > 8 || rooms.has(key(nx, ny))) continue;
        let n = 0;
        for (const dd of D4) if (rooms.has(key(nx + dd[0], ny + dd[1]))) n++;
        if (n > 1 && this.rand() < 0.8) continue;
        add(nx, ny);
      }
      this.rooms = rooms;
      // 到起点的距离
      const dist = new Map([[start, 0]]);
      const q = [start];
      while (q.length) {
        const r = q.shift();
        for (const nb of Object.values(this.neighbors(r))) if (!dist.has(nb)) { dist.set(nb, dist.get(r) + 1); q.push(nb); }
      }
      const dead = [...rooms.values()].filter(r => r !== start && Object.keys(this.neighbors(r)).length === 1);
      // 需要三个死胡同：Boss 房（最远）、宝藏房、商店
      if (dead.length < 2 || (dead.length < 3 && tries++ < 300)) continue;
      dead.sort((a, b) => dist.get(b) - dist.get(a));
      dead[0].type = 'boss';
      const rest = dead.slice(1), ti = this.ri(rest.length);
      rest[ti].type = 'treasure'; rest[ti].locked = this.floor >= 2;
      rest.splice(ti, 1);
      if (rest.length) this.pick(rest).type = 'shop';
      break;
    }
    start.type = 'start'; start.cleared = true;
    // 隐藏房（夹层）：贴着尽量多的普通房间，不挨着 Boss 房；要炸开墙才能进
    {
      const key2 = (x, y) => x + ',' + y;
      let best = [], bn = 0;
      for (let x = 0; x <= 8; x++) for (let y = 0; y <= 8; y++) {
        if (rooms.has(key2(x, y))) continue;
        const adj = D4.map(d => rooms.get(key2(x + d[0], y + d[1]))).filter(Boolean);
        if (!adj.length || adj.some(r => r.type === 'boss')) continue;
        if (adj.length > bn) { bn = adj.length; best = [[x, y]]; } else if (adj.length === bn) best.push([x, y]);
      }
      if (best.length) {
        const [x, y] = this.pick(best);
        rooms.set(key2(x, y), { x, y, type: 'hidden', hidden: true, revealed: false, cleared: true, visited: false, init: false,
          rocks: new Set(), props: new Map(), spikes: new Set(), marked: new Set(), pickups: [], pedestals: [], goods: [], trapdoor: null, locked: false });
      }
    }
    // 第三层起：挑一两间离起点远些的普通房间，放一个前面界域的 Boss 的"残魂"（不放考验你的神佛，也不放成对的）
    if (this.floor >= 3 && this.floor < STAGES.length) {
      const old = ALL_BOSSES.filter(b => b.realm !== this.realm && this.path.includes(b.realm) && !b.trial && b.id !== 'shuangzi');
      const far = [...rooms.values()].filter(r => r.type === 'normal' && Math.abs(r.x - 4) + Math.abs(r.y - 4) >= 2);
      for (let n = this.floor >= 5 ? 2 : 1; n > 0 && old.length && far.length; n--) far.splice(this.ri(far.length), 1)[0].mini = this.pick(old).id;
    }
    for (const r of rooms.values()) {
      if (r.type === 'normal' && !r.mini) { this.genRocks(r); this.genProps(r); }
      if (r.type === 'shop') this.addProp(r, 2 * COLS + 12, 'box');
      if (r.type === 'treasure' || r.type === 'shop') r.cleared = true;
    }
    if (this.stats.huiyan) this.revealMap();
    this.enterRoom(start, null);
  }

  // 这一层可能出场的 Boss：主 Boss 加上所有标了这一层的
  realmBosses(r = this.realm) { return ALL_BOSSES.filter(b => b.realm === r); }
  revealMap() { for (const r of this.rooms.values()) r.seen = true; }
  price(gd) { return Math.ceil(gd.price * (this.stats.discount ? 0.7 : 1) * (gd.sale ? 0.5 : 1)); }

  // 中间的横竖两条线永远不放石块，保证四个门互相连通
  genRocks(room) {
    if (this.rand() < 0.78) { this.applyTemplate(room); return; } // 大多数房间用手工设计的模板，其余的还是随机撒石头
    const n = 2 + this.ri(6);
    for (let i = 0; i < n; i++) {
      const c = this.ri(7), r = this.ri(4);
      const mirrorV = this.rand() < 0.5;
      for (const cc of [c, COLS - 1 - c]) {
        room.rocks.add(r * COLS + cc);
        if (mirrorV) room.rocks.add((ROWS - 1 - r) * COLS + cc);
      }
    }
  }

  // 套一张手工设计的房间图（见 data.js 的 ROOM_TEMPLATES）：摆石头、尖刺、陶瓮、围起来的东西，并记下怪的站位
  applyTemplate(room) {
    // 按层数抽难度档：前期多是简单的，越往下越难；有界域专属图时让它们多出一些
    const f = this.floor, TW = f <= 1 ? [1, 0, 0] : f === 2 ? [1, 0.6, 0] : f === 3 ? [0.3, 1, 0] : f === 4 ? [0, 1, 0.6] : f === 5 ? [0, 0.5, 1] : [0, 0.25, 1];
    const wt = t => (t.w || 1) * TW[(t.d || 2) - 1] * (t.realms ? 2.5 : 1);
    const list = ROOM_TEMPLATES.filter(t => (t.min || 1) <= f && wt(t) > 0 && (!t.realms || t.realms.includes(this.realm))), fh = this.rand() < 0.5, fv = this.rand() < 0.5;
    let roll = this.rand() * list.reduce((q, t) => q + wt(t), 0), T = list[0]; // 按权重抽
    for (const t of list) { roll -= wt(t); if (roll <= 0) { T = t; break; } }
    const at = (c, r) => T.map[fv ? ROWS - 1 - r : r][fh ? COLS - 1 - c : c], locked = T.map.some(row => row.includes('L'));
    room.tpl = T.name; room.tier = T.d || 2; room.slots = []; room.vault = new Set();
    for (let r = 0; r < ROWS; r++) for (let c = 0; c < COLS; c++) {
      const ch = at(c, r), i = r * COLS + c;
      if (ch === '#') room.rocks.add(i);
      else if (ch === '^') room.spikes.add(i);
      else if (ch === 'o') this.addProp(room, i, 'pot');
      else if (ch === 'L') this.addProp(room, i, 'lock');
      else if (ch === '$') {
        room.vault.add(i);
        const rocky = [[1, 0], [-1, 0], [0, 1], [0, -1]].filter(([dx, dy]) => c + dx >= 0 && c + dx < COLS && r + dy >= 0 && r + dy < ROWS && at(c + dx, r + dy) === '#').length >= 2;
        this.vaultLoot(room, c, r, locked ? 'rich' : rocky);
      } else if (ch !== '.') { room.slots.push({ role: ch, x: (c + 0.5) * TILE, y: (r + 0.5) * TILE }); room.vault.add(i); }
    }
  }
  // 围起来的那一格里放什么：石头围着的值钱（宝箱、金币、魂心），尖刺围着的是日常补给
  vaultLoot(room, c, r, rocky) {
    const put = (type, dx = 0, dy = 0) => room.pickups.push({ type, x: (c + 0.5) * TILE + dx, y: (r + 0.5) * TILE + dy, r: 9, vx: 0, vy: 0, born: -99, vault: true });
    if (rocky === 'rich') { const t = this.rand(); put(t < 0.5 ? 'chest' : t < 0.7 ? 'coin5' : t < 0.85 ? 'ink' : 'heart'); if (t >= 0.5 && this.rand() < 0.6) put('coin', 0, 14); } // 花了钥匙才进得来：不放还要再花一把钥匙的锁箱
    else if (rocky) { const t = this.rand(); put(t < 0.55 ? 'chest' : t < 0.75 ? 'lchest' : t < 0.9 ? 'coin5' : 'ink'); if (this.rand() < 0.4) put('coin', 0, 14); }
    else { const loot = this.pick([['heart'], ['key'], ['bomb'], ['coin', 'coin'], ['ink'], ['heart', 'coin'], ['key', 'coin']]); loot.forEach((t, k) => put(t, loot.length > 1 ? (k ? 9 : -9) : 0)); }
  }

  addProp(room, idx, kind) { room.rocks.add(idx); room.props.set(idx, kind === 'pot' ? { kind, hp: 3 } : { kind, paid: 0, cd: 0 }); }

  // 普通房间里随机摆陶罐、交互物、尖刺、裂纹石。它们都避开中间的十字通道
  genProps(room) {
    const freeTile = () => {
      for (let t = 0; t < 40; t++) {
        const c = 1 + this.ri(COLS - 2), r = 1 + this.ri(ROWS - 2), i = r * COLS + c;
        if (c === 7 || r === 4 || room.rocks.has(i) || room.spikes.has(i) || (room.vault && room.vault.has(i))) continue;
        return i;
      }
      return -1;
    };
    if (!room.tpl && this.rand() < 0.1) this.genVault(room); // 模板房间自己带着设计好的地形，不再另外塞
    for (let n = this.ri(room.tpl ? 2 : 4); n > 0; n--) { const i = freeTile(); if (i >= 0) this.addProp(room, i, 'pot'); }
    if (this.rand() < 0.26) {
      const i = freeTile(), r = this.rand();
      if (i >= 0) this.addProp(room, i, r < 0.25 ? 'beggar' : r < 0.5 ? 'slot' : r < 0.62 ? 'altar' : r < 0.75 ? 'smith' : r < 0.85 ? 'ghoul' : 'censer');
    }
    if (!room.tpl && this.floor >= 2 && this.rand() < 0.35) for (let n = 2 + this.ri(3); n > 0; n--) { const i = freeTile(); if (i >= 0) room.spikes.add(i); }
    const plain = [...room.rocks].filter(i => !room.props.has(i));
    if (plain.length && this.rand() < 0.3) room.marked.add(this.pick(plain)); // 裂纹石：炸开有奖
  }

  // "只有会飞才好拿"的地形：在房间的一个角区里围出一小格，里面放着东西。
  //   石室：八块石头围死，走路的得用炸弹炸开一块，会飞的直接进去；里面是宝箱或金币
  //   刺环：一圈尖刺，走路的硬闯要挨一下，会飞的白拿；里面是心、钥匙、炸弹之类
  //   石室留一个刺口：七块石头加一格尖刺，走路的只能踩着刺进去
  // 都避开中间的十字通道，不会堵住门之间的路
  genVault(room) {
    const c = (this.rand() < 0.5 ? 2 : 9) + this.ri(4), r = this.rand() < 0.5 ? 1 + this.ri(2) : 6 + this.ri(2), center = r * COLS + c;
    const ring = []; for (let dy = -1; dy <= 1; dy++) for (let dx = -1; dx <= 1; dx++) if (dx || dy) ring.push((r + dy) * COLS + c + dx);
    const kind = this.rand();
    for (const i of [center, ...ring]) { room.rocks.delete(i); room.props.delete(i); room.spikes.delete(i); }
    room.vault = new Set([center]);
    if (kind < 0.4) { // 刺环
      for (const i of ring) room.spikes.add(i);
      this.vaultLoot(room, c, r, false);
    } else {
      for (const i of ring) room.rocks.add(i);
      if (kind > 0.8) { const gap = this.pick([r * COLS + c - 1, r * COLS + c + 1, (r - 1) * COLS + c, (r + 1) * COLS + c]); room.rocks.delete(gap); room.spikes.add(gap); } // 留一个刺口
      this.vaultLoot(room, c, r, true);
    }
  }

  neighbors(room) {
    const out = {};
    for (const [d, [dx, dy]] of Object.entries(DIRS)) {
      const nb = this.rooms.get((room.x + dx) + ',' + (room.y + dy));
      // 暗室只和它所属的 Boss 房相通
      if (nb && nb.hidden && !nb.revealed) continue; // 没炸开的夹层不算相通
      if (nb && !(nb.parent && nb.parent !== room) && !(room.parent && room.parent !== nb)) out[d] = nb;
    }
    return out;
  }

  isRock(c, r) { return c >= 0 && r >= 0 && c < COLS && r < ROWS && this.room.rocks.has(r * COLS + c); }

  // 从某个格子出发的最短步数表（-1 表示走不到）
  flowField(tc, tr, avoid) {
    const dist = new Int16Array(COLS * ROWS).fill(-1);
    tc = clamp(tc, 0, COLS - 1); tr = clamp(tr, 0, ROWS - 1);
    const q = [tr * COLS + tc]; dist[q[0]] = 0;
    for (let h = 0; h < q.length; h++) {
      const i = q[h], c = i % COLS, r = (i / COLS) | 0;
      for (const [dx, dy] of D4) {
        const nc = c + dx, nr = r + dy;
        if (nc < 0 || nr < 0 || nc >= COLS || nr >= ROWS) continue;
        const ni = nr * COLS + nc;
        if (dist[ni] >= 0 || this.room.rocks.has(ni) || (avoid && avoid.has(ni))) continue;
        dist[ni] = dist[i] + 1; q.push(ni);
      }
    }
    return dist;
  }

  getFlow() {
    const t = this.tick >> 3;
    if (this.flowTick !== t) {
      this.flowTick = t;
      this.flow = this.flowField((this.player.x / TILE) | 0, (this.player.y / TILE) | 0);
    }
    return this.flow;
  }

  enterRoom(room, dir) {
    const p = this.player;
    this.room = room; room.visited = true;
    this.roomTick = this.tick;
    this.shots = []; this.bullets = []; this.enemies = []; this.spawnQueue = []; this.flowTick = -1;
    this.bombs = []; this.decals = []; this.puddles = []; p.hist = []; p.clone = null;
    this.zones = [];
    this.drops = []; p.blade = p.orb = p.aim = null; p.beamT = 0; p.wCharge = 0; p.rage = false; p.roomHurt = false;
    p.shield = Math.max(this.stats.shield, Math.min(1, p.shield)); // 每房间自带的护盾补满；念珠念回来的那一层带着走。最多一层
    this.sfx.push('door');
    if (dir) {
      const [dx, dy] = DOOR_POS[OPP[dir]];
      p.x = clamp(dx, p.r + 6, RW - p.r - 6); p.y = clamp(dy, p.r + 6, RH - p.r - 6);
    } else { p.x = RW / 2; p.y = RH / 2; }
    p.vx = p.vy = 0; p.famX = p.x; p.famY = p.y; p.doorLock = 10;
    if (!room.init) {
      room.init = true;
      if (room.type === 'treasure') room.pedestals.push({ x: RW / 2, y: RH / 2, item: this.rollItem() });
      else if (room.type === 'shop') {
        // 上排四件：普通道具、商店专属道具、红心、魂心；下排三件：钥匙、炸弹、泥板或灵药。每家店随机一件半价
        const first = this.rollItem();
        room.goods.push({ kind: 'item', item: first, price: 15, x: RW / 2 - 180, y: RH / 2 - 10 });
        room.goods.push({ kind: 'item', item: this.rollItem('shop', [first]), price: 15, pool: 'shop', x: RW / 2 - 60, y: RH / 2 - 10 });
        room.goods.push({ kind: 'heart', price: 3, x: RW / 2 + 60, y: RH / 2 - 10 });
        room.goods.push({ kind: 'ink', price: 6, x: RW / 2 + 180, y: RH / 2 - 10 });
        room.goods.push({ kind: 'key', price: 5, x: RW / 2 - 120, y: RH / 2 + 104 });
        room.goods.push({ kind: 'bomb', price: 5, x: RW / 2, y: RH / 2 + 104 });
        room.goods.push({ kind: 'pocket', pk: this.rand() < 0.5 ? { type: 'pill', id: this.ri(PILLS.length) } : { type: 'card', id: this.pick(CARDS).id }, price: 4, x: RW / 2 + 120, y: RH / 2 + 104 });
        this.pick(room.goods).sale = true;
      }
      else if (room.type === 'hidden') {
        for (let n = 3 + this.ri(4); n > 0; n--) this.spawnPickup('coin', RW / 2, RH / 2, 6);
        if (this.rand() < 0.5) this.spawnPickup(this.rand() < 0.3 ? 'lchest' : 'chest', RW / 2 - 90, RH / 2, 0);
        if (this.rand() < 0.4) room.pedestals.push({ x: RW / 2 + 90, y: RH / 2, item: this.rollItem() });
        else this.spawnPickup(this.rand() < 0.5 ? 'ink' : 'bomb', RW / 2 + 90, RH / 2, 0);
      }
      else if (room.type === 'dark') {
        const n = this.stats.luck >= 2 ? 3 : 2;
        for (let k = 0; k < n; k++) { const id = this.rollItem('dark', room.pedestals.map(q => q.item)); room.pedestals.push({ x: RW / 2 + (k - (n - 1) / 2) * 140, y: RH / 2, item: id, cost: ITEM_MAP[id].weapon ? 2 : 1, pool: 'dark' }); }
      } else if (room.type === 'light') {
        const n = p.floorHurt ? 2 : 3; // 这一层一滴红心都没掉：三选一
        for (let k = 0; k < n; k++) room.pedestals.push({ x: RW / 2 + (k - (n - 1) / 2) * 150, y: RH / 2, item: this.rollItem('light', room.pedestals.map(q => q.item)), group: 1, pool: 'light' });
      }
      else if (room.type === 'normal') { if (room.mini) this.spawnMini(room.mini); else this.spawnWave(); }
      else if (room.type === 'boss') this.spawnBoss(this.pick(this.realmBosses()).id);
      if (this.stats.hymn) for (const e of this.enemies) e.stunT = Math.max(e.stunT || 0, e.boss ? 60 : 150); // 圣咏：进门先把它们定住
      if (this.stats.stamp && this.enemies.length) { // 落款
        this.fx.push({ k: 'stamp', x: RW / 2, y: RH / 2, t: 50, max: 50 }); this.shake = 10;
        for (const e of this.enemies) { e.spawnT = 0; if (!e.boss) e.stunT = 100; this.damageEnemy(e, (10 + 5 * this.floor) * this.stats.stamp); }
      }
    }
  }

  freeTiles(minDist) {
    const p = this.player, f = this.flowField((p.x / TILE) | 0, (p.y / TILE) | 0), out = [];
    for (let i = 0; i < COLS * ROWS; i++) {
      if (f[i] < 0 || (this.room.vault && this.room.vault.has(i))) continue;
      const x = (i % COLS + 0.5) * TILE, y = (((i / COLS) | 0) + 0.5) * TILE;
      if (Math.hypot(x - p.x, y - p.y) > minDist) out.push([x, y]);
    }
    return out;
  }

  spawnWave() {
    const f = this.floor;
    const pool = REALM_ENEMIES[this.realm] || REALM_ENEMIES.hades; // 每个界域出自己神话里的小怪
    const cheap = pool.find(t => ENEMIES[t].cost === 1) || 'dot';
    let budget = 3 + f * 1.5 + this.rand() * 2 + ((this.room.tier || 1) - 1) * 1.2; // 难度档高的房间多给一点怪
    // 先填这间房设计好的站位：每个站位要一种"角色"，从这个界域的小怪里挑对得上的；没有对得上的就找最接近的
    const p = this.player, okCost = t => ENEMIES[t].cost <= budget && !(f === 1 && ENEMIES[t].cost >= 3);
    const role = t => { const d = ENEMIES[t], ai = d.ai || t; return ai === 'turret' ? 'T' : ai === 'shooter' || ai === 'spitter' || ai === 'blink' ? 'S' : ai === 'charger' || ai === 'yaksha' ? 'C' : ai === 'hop' ? 'H' : d.flying || ai === 'gnat' || ai === 'glyph' ? 'F' : 'M'; };
    const NEAR = { T: 'TSM', S: 'STM', C: 'CHM', H: 'HCM', F: 'FM', M: 'MHC' };
    const slots = [...(this.room.slots || [])]; for (let i = slots.length - 1; i > 0; i--) { const j = this.ri(i + 1); [slots[i], slots[j]] = [slots[j], slots[i]]; } // 打乱：预算不够填满时，空着的站位每次不一样
    for (const sl of slots) {
      if (budget < 1) break;
      if (Math.hypot(sl.x - p.x, sl.y - p.y) < 170) continue; // 就在你进门的地方：不放，免得一进来就挨打
      let t = null;
      for (const want of NEAR[sl.role] || 'M') { const c = pool.filter(q => role(q) === want && okCost(q)); if (c.length) { t = this.pick(c); break; } }
      if (!t) { if (ENEMIES[cheap].cost > budget) break; t = cheap; }
      budget -= ENEMIES[t].cost;
      this.enemies.push(this.makeEnemy(t, sl.x, sl.y));
    }
    const free = this.freeTiles(200);
    while (budget >= 1 && free.length) {
      let t = this.pick(pool);
      if (ENEMIES[t].cost > budget || (f === 1 && ENEMIES[t].cost >= 3)) t = cheap;
      budget -= ENEMIES[t].cost;
      const [x, y] = free.splice(this.ri(free.length), 1)[0];
      this.enemies.push(this.makeEnemy(t, x, y));
    }
  }

  makeEnemy(type, x, y) {
    const d = ENEMIES[type], scale = 1 + 0.25 * (this.floor - 1);
    const e = { id: this.nextId++, type, ai: d.ai, x, y, r: d.r, hp: d.hp * scale, maxHp: d.hp * scale, speed: d.speed,
      flying: !!d.flying, t: this.ri(60), state: 0, st: 0, cd: 0, vx: 0, vy: 0, kx: 0, ky: 0,
      slowT: 0, poisonT: 0, poisonDmg: 0, orbitCd: 0, spawnT: 35, flash: 0, boss: false, dead: false, stunT: 0, markT: 0, puddleCd: 0 };
    if (d.ai === 'glyph') { e.vx = (this.rand() < 0.5 ? -1 : 1) * d.speed; e.vy = (this.rand() < 0.5 ? -1 : 1) * d.speed; }
    return e;
  }

  spawnBoss(id) {
    const d = ALL_BOSSES.find(b => b.id === id);
    if (!d) return false;
    const mk = (x, y, extra) => {
      const e = { id: this.nextId++, type: 'boss', bossId: id, name: d.name, x, y, r: d.r, hp: d.hp, maxHp: d.hp,
        speed: 1, flying: true, t: 0, state: 0, st: 0, cd: 0, cycle: 0, vx: 0, vy: 0, kx: 0, ky: 0, tele: 0, tx: 0, ty: 0, windup: 0, burst: 0, aimA: 0, trial: !!d.trial,
        slowT: 0, poisonT: 0, poisonDmg: 0, orbitCd: 0, spawnT: 50, flash: 0, boss: true, dead: false, dirSign: 1, stunT: 0, markT: 0, puddleCd: 0, ...extra };
      this.enemies.push(e);
    };
    if (id === 'shuangzi') { mk(RW / 2 - 90, RH / 2, { role: 'A' }); mk(RW / 2 + 90, RH / 2, { role: 'B', r: d.r - 4 }); }
    else if (id === 'xirang') mk(RW / 2, RH / 2, { gen: 0, barMax: d.hp + 340 });
    else mk(RW / 2, RH / 2);
    return true;
  }
  // 后期普通房间里的"残魂"：前面界域的 Boss 再出来一次。血量跟着层数涨（第三层和原来一样，每深一层 +40%），但仍比当层的 Boss 薄
  spawnMini(id) {
    const n0 = this.enemies.length; if (!this.spawnBoss(id)) return this.spawnWave();
    for (const e of this.enemies.slice(n0)) { e.hp = e.maxHp = Math.round(e.maxHp * (1 + 0.4 * Math.max(0, this.floor - 3))); e.mini = true; e.name += ' · 残魂'; if (e.barMax) e.barMax = e.maxHp + 340; }
  }
  // 息壤被打碎：裂成两团小一号的，朝两边弹开
  splitXirang(e) {
    e.dead = true; this.shake = Math.max(this.shake, 8); this.sfx.push('boom');
    this.fx.push({ k: 'boom', x: e.x, y: e.y, r: e.r * 1.8, t: 16, max: 16 }, { k: 'splat', x: e.x, y: e.y, r: e.r * 1.6, t: 24, max: 24, stone: true });
    const g = e.gen + 1, a = this.rand() * TAU;
    for (const s of [-1, 1]) {
      const hp = [0, 90, 40][g];
      this.enemies.push({ ...e, id: this.nextId++, gen: g, r: [0, 25, 16][g], hp, maxHp: hp, dead: false, dying: 0, flash: 0, spawnT: 0, st: this.ri(60), slam: 0,
        x: clamp(e.x + Math.cos(a) * s * 22, 30, RW - 30), y: clamp(e.y + Math.sin(a) * s * 22, 30, RH - 30), vx: Math.cos(a + s * 0.6) * s, vy: Math.sin(a + s * 0.6) * s, stunT: 0, markT: 0, slowT: 0, poisonT: 0 });
    }
  }
  // 独眼巨人扔的石头落地：留在那一格当掩体（不落在中间的十字路上，也不压在你身上）；地上最多留九块，多了最早的那块碎掉
  dropRock(z) {
    const c = clamp((z.x / TILE) | 0, 0, COLS - 1), r = clamp((z.y / TILE) | 0, 0, ROWS - 1), i = r * COLS + c, p = this.player, room = this.room;
    if (c === 7 || r === 4 || room.rocks.has(i) || (((p.x / TILE) | 0) === c && ((p.y / TILE) | 0) === r)) return;
    room.rocks.add(i); (room.thrown ||= []).push(i); this.flowTick = -1;
    if (room.thrown.length > 9) { const old = room.thrown.shift(); if (room.rocks.delete(old)) this.fx.push({ k: 'splat', x: (old % COLS + 0.5) * TILE, y: (((old / COLS) | 0) + 0.5) * TILE, r: 26, t: 24, max: 24, stone: true }); }
  }

  // ---------- 每帧 ----------
  step() {
    this.sfx.length = 0;
    if (this.state === 'dying') { // 人物死亡动画：世界定格，只走特效
      this.tick++;
      for (const f of this.fx) f.t--;
      this.fx = this.fx.filter(f => f.t > 0);
      if (this.shake > 0.3) this.shake *= 0.86; else this.shake = 0;
      if (--this.deathT <= 0) this.state = 'dead';
      return;
    }
    if (this.state !== 'play') return;
    if (this.hitstop > 0) { this.hitstop--; return; } // 顿帧：挨打的一瞬间全场停几帧
    if (this.hurtFlash > 0) this.hurtFlash--;
    this.tick++;
    this.updatePlayer();
    this.updateShots();
    this.updateBombs();
    this.updateZones();
    this.updateAllies();
    this.updateEnemies();
    this.updateBullets();
    this.updateRoom();
    if (this.rebirth) { this.rebirth = false; this.warp([...this.rooms.values()].find(r => r.type === 'start')); } // 轮回
    if (this.shake > 0.3) this.shake *= 0.86; else this.shake = 0;
    if (this.freeze > 0) this.freeze--;
    if (this.puddles.length) { for (const q of this.puddles) q.t--; this.puddles = this.puddles.filter(q => q.t > 0); }
    for (const f of this.fx) f.t--;
    if (this.fx.length) this.fx = this.fx.filter(f => f.t > 0);
    if (this.banner && --this.banner.t <= 0) this.banner = null;
  }

  moveCircle(e, dx, dy, flying) {
    let hit = 0;
    e.x += dx; e.y += dy;
    if (e.x < e.r) { e.x = e.r; hit |= 1; } else if (e.x > RW - e.r) { e.x = RW - e.r; hit |= 1; }
    if (e.y < e.r) { e.y = e.r; hit |= 2; } else if (e.y > RH - e.r) { e.y = RH - e.r; hit |= 2; }
    const rocks = this.room.rocks;
    if (!flying && rocks.size) {
      const c0 = Math.max(0, Math.floor((e.x - e.r) / TILE)), c1 = Math.min(COLS - 1, Math.floor((e.x + e.r) / TILE));
      const r0 = Math.max(0, Math.floor((e.y - e.r) / TILE)), r1 = Math.min(ROWS - 1, Math.floor((e.y + e.r) / TILE));
      for (let r = r0; r <= r1; r++) for (let c = c0; c <= c1; c++) {
        if (!rocks.has(r * COLS + c)) continue;
        const nx = clamp(e.x, c * TILE, (c + 1) * TILE), ny = clamp(e.y, r * TILE, (r + 1) * TILE);
        const ddx = e.x - nx, ddy = e.y - ny, d2 = ddx * ddx + ddy * ddy;
        if (d2 >= e.r * e.r) continue;
        if (d2 > 1e-6) {
          const d = Math.sqrt(d2), push = e.r - d;
          e.x += (ddx / d) * push; e.y += (ddy / d) * push;
          hit |= Math.abs(ddx) > Math.abs(ddy) ? 1 : 2;
        } else {
          const l = e.x - c * TILE, rr = (c + 1) * TILE - e.x, t = e.y - r * TILE, b = (r + 1) * TILE - e.y;
          const m = Math.min(l, rr, t, b);
          if (m === l) e.x = c * TILE - e.r; else if (m === rr) e.x = (c + 1) * TILE + e.r;
          else if (m === t) e.y = r * TILE - e.r; else e.y = (r + 1) * TILE + e.r;
          hit |= 3;
        }
      }
    }
    return hit;
  }

  updatePlayer() {
    const p = this.player, s = this.stats, i = this.input, w = s.w;
    p.r = s.tiny ? 9 : 13;
    let mx = i.mx || 0, my = i.my || 0;
    const l = Math.hypot(mx, my);
    if (l > 1) { mx /= l; my /= l; }
    p.vx += (mx * s.speed - p.vx) * 0.25; p.vy += (my * s.speed - p.vy) * 0.25;
    this.moveCircle(p, p.vx, p.vy, s.flying);
    if (p.iframes > 0) p.iframes--;
    if (p.famCd > 0) p.famCd--;
    if (p.doorLock > 0) p.doorLock--;
    if (i.bomb && !p.bombHeld && p.bombs > 0) { p.bombs--; this.bombs.push({ x: p.x, y: p.y, t: 90 }); }
    p.bombHeld = !!i.bomb;
    if (i.use && !p.useHeld) this.useActive();
    p.useHeld = !!i.use;
    if (i.pocket && !p.pocketHeld) this.usePocket();
    p.pocketHeld = !!i.pocket;
    if (p.invuln > 0) p.invuln--;
    if (p.haste > 0) p.haste--;
    if (s.muyu && this.enemies.length && this.tick % 150 === 0) { // 木鱼
      this.fx.push({ k: 'ring', x: p.x, y: p.y, r: 115, t: 16, max: 16 });
      for (const e of this.enemies) {
        const dx = e.x - p.x, dy = e.y - p.y, d = Math.hypot(dx, dy) || 1;
        if (e.dead || d > 115 + e.r) continue;
        if (!e.boss) { e.kx += (dx / d) * 9; e.ky += (dy / d) * 9; }
        this.damageEnemy(e, this.playerDmg() * 0.8 * s.muyu);
      }
      this.bullets = this.bullets.filter(q => Math.hypot(q.x - p.x, q.y - p.y) > 115);
    }
    // 出手：本体用这一帧的输入，影子用一秒前的输入，跑的是同一套武器代码
    if (!(i.sx || i.sy) && (mx || my)) p.face = Math.abs(mx) >= Math.abs(my) ? [Math.sign(mx), 0] : [0, Math.sign(my)];
    this.attack(p, i.sx, i.sy);
    p.orbitA += 0.09; p.lampA += 0.035;
    if (s.halo && p.shield < 1 && this.tick - (p.hurtT ?? -9999) >= 600) { p.shield = 1; this.fx.push({ k: 'ring', x: p.x, y: p.y, r: 40, t: 14, max: 14 }, { k: 'text', x: p.x, y: p.y - 24, text: '光轮重圆', t: 50, max: 50 }); } // 光轮：十秒不挨打，护盾长回来
    p.famX += (p.x - p.face[0] * 30 - p.famX) * 0.12;
    p.famY += (p.y - p.face[1] * 30 - 14 - p.famY) * 0.12;
    // 二重身：一个威力减半的出手者，站在你 50 帧前的位置，按你 50 帧前的键。以后加什么攻击方式它都自动会
    if (s.clone) {
      p.hist.push({ x: p.x, y: p.y, sx: i.sx || 0, sy: i.sy || 0, face: p.face });
      if (p.hist.length > 50) {
        const o = p.hist.shift(), c = p.clone || (p.clone = this.newActor(0.5));
        c.x = o.x; c.y = o.y; c.face = o.face; c.r = p.r;
        this.attack(c, o.sx, o.sy);
      }
    } else if (p.hist.length || p.clone) { p.hist = []; p.clone = null; }
    // 墨迹
    if (s.trail && this.tick % 7 === 0 && Math.hypot(p.vx, p.vy) > 0.8) {
      this.puddles.push({ x: p.x, y: p.y + 6, t: 170 });
      if (this.puddles.length > 45) this.puddles.shift();
    }
  }

  // ===== 攻击方式的组合规则 =====
  // 七种攻击方式分三类，可以任意叠加：
  //   弹型  ：飞流 beam（墨柱）、掷囊 lob（爆炸）、枯笔 spray（散射速射）—— 决定"打出去的是什么"
  //   蓄力  ：倾砚 brim（墨瀑）、笔锋 blade（握持 + 投掷）—— 按住蓄、松开放
  //   操控  ：悬针 orb（墨珠）、点睛 aim（准星）—— 射击键改为操控
  // 弹型会被其他两类"借用"：墨珠会发射当前弹型、笔尖会甩出当前弹型、墨瀑和落墨也会带上爆炸 / 分叉。
  // 当前攻击方式实际够得着多远（AI 站位用）
  reach() { const s = this.stats; return s.w.lob ? s.range * (s.w.spray ? 0.3 : 0.7) : s.range; }
  chargeNeed() {
    const s = this.stats;
    return s.w.brim ? clamp(s.fireDelay * 1.8 * (s.w.beam ? 0.5 : 1), 16, 100) : 50; // 蓄力时间约为普通射击间隔的 1.8 倍
  }

  // 出手者：武器代码只认它，不认"玩家"。本体自己就是一个（倍率 1），影子是另一个（倍率 0.5、ghost）
  newActor(mult) {
    return { x: 0, y: 0, vx: 0, vy: 0, r: 13, face: [0, 1], ghost: true, mult, fireCd: 0, shotCharge: 0, shotN: 0,
      wCharge: 0, wDir: [0, 1], beamT: 0, beamMax: 32, beamDir: [0, 1], blade: null, orb: null, aim: null };
  }
  // 一个出手者按给定的射击输入行动一帧：蓄力 / 开火 / 松手释放，然后更新它名下的锤子、宝珠、准星、火柱
  attack(a, isx, isy) {
    const p = a, s = this.stats, w = s.w, me = this.player, m = p.mult ?? 1;
    let sx = isx || 0, sy = isy || 0;
    const rawX = Math.sign(sx), rawY = Math.sign(sy);
    if (sx || sy) {
      if (Math.abs(sx) >= Math.abs(sy)) { sx = Math.sign(sx); sy = 0; } else { sy = Math.sign(sy); sx = 0; }
      p.face = [sx, sy];
      // 蓄力（天火 / 锤子）：不管射击键此刻还在控制什么，按住就蓄
      if ((w.brim || w.blade) && p.beamT <= 0 && !(p.blade && p.blade.mode !== 'hold')) { p.wCharge++; p.wDir = [sx, sy]; }
      // 直接开火：射击键没被准星 / 宝珠 / 天火接管时。只有锤子时不发射；锤子加上任何弹型，就从锤头甩出去
      const shoots = !w.aim && !w.orb && !w.brim && (!w.blade || w.beam || w.lob || w.spray);
      if (shoots && p.fireCd <= 0) {
        const tip = w.blade && p.blade;
        this.fire(sx, sy, tip ? p.blade.x : p.x, tip ? p.blade.y : p.y, m, !!p.ghost, p);
        p.fireCd = s.fireDelay * (w.blade ? 1.6 : 1) * (me.haste > 0 ? 0.5 : 1) * (s.pure && me.maxHp > 0 && me.hp >= me.maxHp ? 1 / 1.2 : 1); p.shotCharge = 0;
      }
      if (p === me && s.familiar && p.famCd <= 0) {
        p.famCd = Math.max(14, 34 / s.familiar);
        this.shots.push({ x: p.famX, y: p.famY, vx: sx * 7, vy: sy * 7, r: 5, dmg: this.playerDmg() * 0.45,
          life: 45, maxLife: 45, pierce: 0, bounce: 0, hit: [], child: true, fam: true });
      }
    } else {
      if (p.wCharge > 0) this.releaseWeapon(p);
      if (s.chargeShot && p.shotCharge < 90) p.shotCharge++;
    }
    this.updateWeapon(p, rawX, rawY);
  }

  releaseWeapon(a = this.player) {
    const p = a, s = this.stats, w = s.w, c = p.wCharge, full = c >= this.chargeNeed(), m = p.mult ?? 1;
    p.wCharge = 0;
    const hammerFire = w.brim && w.blade && !w.orb && !w.aim; // 妙尔尼尔 + 天火：天火附在掷出的锤子上
    if (w.brim && full && !hammerFire) {
      // 倾砚 + 点睛：蓄满后在准星处砸下一颗巨型墨滴
      if (w.aim && p.aim) this.drops.push({ x: p.aim.x, y: p.aim.y, t: 30, max: 30, dmg: this.playerDmg() * m * 16, r: 115, cluster: w.lob });
      else { p.beamT = p.beamMax = w.beam ? 64 : 32; p.beamDir = p.wDir; this.shake = Math.max(this.shake, 6); } // + 飞流：蓄力减半、持续翻倍
    }
    const b = p.blade;
    if (w.blade && b && b.mode === 'hold' && c >= 8) {
      const k = Math.min(1, c / 50);
      b.mode = 'fly'; b.dist = 0; b.pow = 2 + 2 * k; b.fire = hammerFire && full;
      if (b.fire) { b.pow *= 1.4; this.shake = Math.max(this.shake, 6); }
      if (w.aim && p.aim) { // 笔锋 + 点睛：掷向准星
        const dx = p.aim.x - b.x, dy = p.aim.y - b.y, d = Math.hypot(dx, dy) || 1;
        b.dx = dx / d; b.dy = dy / d; b.max = d;
      } else { b.dx = p.wDir[0]; b.dy = p.wDir[1]; b.max = 70 + k * Math.max(s.range, 200) * 0.9; }
    }
  }

  // 当前墨瀑的所有光路（渲染也用它）：悬针在场就从墨珠向四面喷；枯笔让每道分成三叉
  beamHit(rays, boom) {
    const s = this.stats, band = 22 + 5 * (s.multishot - 1), base = this.playerDmg() * 1.1 * (1 + 0.3 * (s.multishot - 1)); // 天火是禁室里拿两颗心换的，得对得起这个价：火柱更粗、每跳伤害接近翻倍
    const crit = s.crit > 0 && this.rand() < s.crit ? 2.5 : 1; // 每一跳单独掷暴击
    for (const r of rays) {
      for (const [i, pr] of [...this.room.props]) { // 天火扫过的陶罐
        if (pr.kind !== 'pot') continue;
        const qx = (i % COLS + 0.5) * TILE - r.x, qy = (((i / COLS) | 0) + 0.5) * TILE - r.y;
        if (qx * r.ux + qy * r.uy > -24 && Math.abs(qx * r.uy - qy * r.ux) < band + 20 && (pr.hp -= 2) <= 0) this.breakTile(i);
      }
      for (const e of this.enemies) {
        if (e.dead) continue;
        const along = (e.x - r.x) * r.ux + (e.y - r.y) * r.uy, perp = Math.abs((e.x - r.x) * r.uy - (e.y - r.y) * r.ux);
        if (along > -e.r && perp < e.r + band) { this.hitEnemy(e, { vx: r.ux, vy: r.uy, dmg: base * r.k * crit }); if (boom) this.explode(e.x, e.y, base * 0.8, 44); this.sparkSplit(e, base * r.k, r.ux, r.uy); } // + 掷囊 / 宙斯之雷：沿途爆炸；+ 九头蛇：迸出火花
      }
    }
  }
  beamRays(a = this.player) { // k 是这道火的威力系数，已经含出手者的倍率
    const p = a, w = this.stats.w, orb = w.orb && p.orb, o = orb ? p.orb : p, m = p.mult ?? 1, ghost = !!p.ghost;
    const base = orb ? [[1, 0], [-1, 0], [0, 1], [0, -1]] : [p.beamDir];
    const rays = [];
    for (const [ux, uy] of base) {
      if (!w.spray) { rays.push({ x: o.x, y: o.y, ux, uy, k: m, ghost }); continue; }
      const a = Math.atan2(uy, ux);
      for (const off of [-0.3, 0, 0.3]) rays.push({ x: o.x, y: o.y, ux: Math.cos(a + off), uy: Math.sin(a + off), k: 0.6 * m, ghost });
    }
    if (this.stats.bounce) for (const r of [...rays]) { // 回声：火柱打到墙上折一道回来（威力六成）
      let L = 2000;
      if (r.ux > 1e-6) L = Math.min(L, (RW - r.x) / r.ux); else if (r.ux < -1e-6) L = Math.min(L, -r.x / r.ux);
      if (r.uy > 1e-6) L = Math.min(L, (RH - r.y) / r.uy); else if (r.uy < -1e-6) L = Math.min(L, -r.y / r.uy);
      const ex = r.x + r.ux * L, ey = r.y + r.uy * L, side = ex <= 1 || ex >= RW - 1;
      const bx = side ? -r.ux : r.ux || 0.3, by = side ? r.uy || 0.3 : -r.uy, bn = Math.hypot(bx, by); // 正对着墙时让折回来的那道斜一点，不和原来的重叠
      rays.push({ x: clamp(ex, 2, RW - 2), y: clamp(ey, 2, RH - 2), ux: bx / bn, uy: by / bn, k: r.k * 0.6, ghost, echo: true });
    }
    return rays;
  }

  updateWeapon(a, rx, ry) {
    const p = a, s = this.stats, w = s.w, T = this.tick, m = p.mult ?? 1, hk = p.ghost ? 'gHit' : 'wHit'; // 本体和影子各记各的命中间隔
    if (p.fireCd > 0) p.fireCd--;
    // 锤子和宝珠的一次命中：吃暴击、三叉戟（每多一发 +25% 伤害）、宙斯之雷（命中处小爆炸）、九头蛇（迸出两发火花）
    const strike = (e, cd, vx, vy, dmg) => {
      if (e.dead || T - (e[hk] ?? -99) < cd) return; e[hk] = T;
      dmg *= 1 + 0.25 * (s.multishot - 1); if (s.crit > 0 && this.rand() < s.crit) dmg *= 2.5;
      this.hitEnemy(e, { vx, vy, dmg });
      if (s.explode && T - (e.boomT ?? -99) >= 24) { e.boomT = T; this.explode(e.x, e.y, dmg * 0.5, 44); }
      this.sparkSplit(e, dmg, vx, vy);
    };
    if (!w.brim && !w.blade) p.wCharge = 0;

    if (w.blade && !w.orb) { // 笔锋（有悬针时，笔锋改为嵌在墨珠上）
      const b = p.blade || (p.blade = { x: p.x, y: p.y, mode: 'hold', dx: 0, dy: 1, pow: 2 });
      let pow = 1.6, cd = 10;
      if (b.mode === 'hold') {
        const d = p.wCharge > 0 ? p.wDir : p.face;
        b.dx = d[0]; b.dy = d[1]; b.x = p.x + d[0] * 28; b.y = p.y + d[1] * 28;
      } else {
        pow = b.pow; cd = 8;
        if (b.fire && T % 4 === 0) { this.hitExplode(b.x, b.y, this.playerDmg() * m * 1.1, 50); this.fx.push({ k: 'pillar', x: b.x, y: b.y, t: 18, max: 18 }); }
        if (b.mode === 'fly') {
          if (s.homing) { const t = this.nearestEnemy(b.x, b.y, 220); if (t) { const d = Math.hypot(t.x - b.x, t.y - b.y) || 1, nx = b.dx + ((t.x - b.x) / d) * 0.16, ny = b.dy + ((t.y - b.y) / d) * 0.16, n = Math.hypot(nx, ny) || 1; b.dx = nx / n; b.dy = ny / n; } } // 丘比特箭：飞出去的锤子会拐向敌人
          b.x += b.dx * 11; b.y += b.dy * 11; b.dist += 11;
          if (s.bounce && (b.wall || 0) < s.bounce) { // 回声：撞墙弹回来接着飞
            if (b.x < 8 || b.x > RW - 8) { b.dx = -b.dx; b.x = clamp(b.x, 8, RW - 8); b.wall = (b.wall || 0) + 1; b.max += 120; }
            if (b.y < 8 || b.y > RH - 8) { b.dy = -b.dy; b.y = clamp(b.y, 8, RH - 8); b.wall = (b.wall || 0) + 1; b.max += 120; }
          }
          if (b.dist >= b.max || b.x < 6 || b.y < 6 || b.x > RW - 6 || b.y > RH - 6) b.mode = 'back';
        } else {
          const dx = p.x - b.x, dy = p.y - b.y, d = Math.hypot(dx, dy) || 1;
          if (d < 24) { b.mode = 'hold'; b.fire = false; b.wall = 0; } else { b.x += (dx / d) * 12; b.y += (dy / d) * 12; }
        }
      }
      const dmg = this.playerDmg() * m * pow, hold = b.mode === 'hold';
      this.hitPots(b.x, b.y, 14, hold ? 1 : 3, hold ? 10 : 6);
      for (const e of this.enemies) {
        if (Math.hypot(e.x - b.x, e.y - b.y) < e.r + 14 || (hold && Math.hypot(e.x - (p.x + b.x) / 2, e.y - (p.y + b.y) / 2) < e.r + 10)) strike(e, cd, b.dx, b.dy, dmg);
      }
    } else p.blade = null;

    if (w.orb) { // 悬针
      const o = p.orb || (p.orb = { x: p.x, y: p.y - 30, vx: 0, vy: 0, cd: 0 });
      let ax = rx, ay = ry;
      if (w.aim && p.aim) { // + 点睛：墨珠自己追着准星跑
        const dx = p.aim.x - o.x, dy = p.aim.y - o.y, d = Math.hypot(dx, dy);
        ax = d > 8 ? dx / d : 0; ay = d > 8 ? dy / d : 0;
      }
      if (!ax && !ay && s.homing) { const t = this.nearestEnemy(o.x, o.y, 280); if (t) { const d = Math.hypot(t.x - o.x, t.y - o.y) || 1; ax = ((t.x - o.x) / d) * 0.6; ay = ((t.y - o.y) / d) * 0.6; } } // 丘比特箭：松手时宝珠自己去找敌人
      o.vx = (o.vx + ax * 0.75) * 0.92; o.vy = (o.vy + ay * 0.75) * 0.92;
      o.x = clamp(o.x + o.vx, 12, RW - 12); o.y = clamp(o.y + o.vy, 12, RH - 12);
      o.r = 13 * (s.shotSize / 7) * (w.blade ? 1.35 : 1) * (p.ghost ? 0.7 : 1); // + 笔锋：带刃的大墨珠
      const dmg = this.playerDmg() * m * 0.9 * (w.blade ? 1.8 : 1);
      for (const e of this.enemies) if (Math.hypot(e.x - o.x, e.y - o.y) < e.r + o.r) strike(e, 8, o.vx, o.vy, dmg);
      this.hitPots(o.x, o.y, o.r, 3, 8); // 宝珠够沉，碰一下就碎
      // + 任意弹型：墨珠自己朝最近的敌人开火
      if (o.cd > 0) o.cd--;
      if ((w.beam || w.lob || w.spray) && o.cd <= 0) {
        let t = null, td = Math.max(200, s.range * 1.2);
        for (const e of this.enemies) { const d = Math.hypot(e.x - o.x, e.y - o.y); if (!e.dead && d < td && d > 1) { td = d; t = e; } }
        if (t) { this.fire((t.x - o.x) / td, (t.y - o.y) / td, o.x, o.y, 0.7 * m, true, p); o.cd = Math.max(6, s.fireDelay * 1.3); }
      }
    } else p.orb = null;

    if (p.beamT > 0) { // 倾砚的墨瀑
      p.beamT--;
      if (w.brim && s.homing && !(w.orb && p.orb)) { // 丘比特箭：火柱慢慢偏向最近的敌人
        const t = this.nearestEnemy(p.x, p.y, 420);
        if (t) { const cur = Math.atan2(p.beamDir[1], p.beamDir[0]), want = Math.atan2(t.y - p.y, t.x - p.x); let df = want - cur; while (df > Math.PI) df -= TAU; while (df < -Math.PI) df += TAU; const a = cur + clamp(df, -0.035, 0.035); p.beamDir = [Math.cos(a), Math.sin(a)]; }
      }
      if (w.brim && p.beamT % 4 === 0) {
        this.beamHit(this.beamRays(p), (w.lob && p.beamT % 8 === 0) || (s.explode && p.beamT % 12 === 0));
      }
    }

    if (w.aim) { // 点睛
      const a = p.aim || (p.aim = { x: p.x, y: p.y, ghost: !!p.ghost });
      a.x = clamp(a.x + rx * 5.5, 8, RW - 8); a.y = clamp(a.y + ry * 5.5, 8, RH - 8);
      if ((rx || ry) && p.fireCd <= 0) {
        const j = w.spray ? 30 : 0, t = w.beam ? 4 : 26; // + 枯笔：又快又散的小墨滴；+ 飞流：说落就落
        let tx = a.x, ty = a.y;
        if (s.homing) { const e = this.nearestEnemy(a.x, a.y, 80); if (e) { tx = e.x; ty = e.y; } } // 丘比特箭：准星附近有敌人，陨星就直接砸它头上
        const dm = this.playerDmg() * m * 4 * (w.lob ? 1.5 : 1), rr = w.spray ? 38 : 58;
        this.drops.push({ x: clamp(tx + (this.rand() - 0.5) * 2 * j, 8, RW - 8), y: clamp(ty + (this.rand() - 0.5) * 2 * j, 8, RH - 8), t, max: t, dmg: dm, r: rr, cluster: w.lob }); // + 掷囊：落地再炸出四颗小墨囊
        for (let k = 1; k < s.multishot; k++) { const an = (k * TAU) / Math.max(2, s.multishot - 1) + T; this.drops.push({ x: clamp(tx + Math.cos(an) * 44, 8, RW - 8), y: clamp(ty + Math.sin(an) * 44, 8, RH - 8), t: t + 4 * k, max: t + 4 * k, dmg: dm * 0.6, r: rr * 0.8 }); } // 三叉戟：每多一发，旁边多落一颗小的
        p.fireCd = s.fireDelay * 2.2;
      }
    } else p.aim = null;

    if (!p.ghost && this.drops.length) { // 落下的火雨是全场共用的，只在本体这一趟结算
      for (const d of this.drops) {
        if (--d.t > 0) continue;
        this.hitExplode(d.x, d.y, d.dmg, d.r * (s.explode ? 1.2 : 1)); this.decal(d.x, d.y, d.r * 0.5, 1); this.shake = Math.max(this.shake, d.r > 100 ? 12 : 4); // 宙斯之雷：炸得更大
        if (s.split && !d.kid) for (const sg of [-1, 1]) { const a = this.rand() * TAU; this.drops.push({ x: clamp(d.x + Math.cos(a) * 52 * sg, 8, RW - 8), y: clamp(d.y + Math.sin(a) * 52 * sg, 8, RH - 8), t: 16, max: 16, dmg: d.dmg * 0.35, r: d.r * 0.55, kid: true }); } // 九头蛇：落地后再砸下两颗小的
        if (d.cluster) for (let k = 0; k < 4; k++) {
          const a = k * Math.PI / 2 + Math.PI / 4;
          this.shots.push({ x: d.x, y: d.y, vx: Math.cos(a) * 5, vy: Math.sin(a) * 5, r: 7, dmg: d.dmg * 0.3, life: 14, maxLife: 14, pierce: 0, bounce: 0, hit: [], child: true, lob: true, small: true });
        }
      }
      this.drops = this.drops.filter(d => d.t > 0);
    }
  }

  // 掷囊的爆炸：伤敌、炸石块，贴脸会炸到自己（小墨囊不伤自己）
  lobBoom(b) {
    const p = this.player, R = b.small ? 40 : 62;
    this.sfx.push('boom');
    this.hitExplode(b.x, b.y, b.dmg, R); this.decal(b.x, b.y, R * 0.55, 1); this.shake = Math.max(this.shake, b.small ? 2 : 5);
    if (this.stats.split && !b.small && !b.child) for (const off of [-0.8, 0.8]) { const a = Math.atan2(b.vy, b.vx) + off; this.shots.push({ x: b.x, y: b.y, vx: Math.cos(a) * 5, vy: Math.sin(a) * 5, r: 7, dmg: b.dmg * 0.35, life: 14, maxLife: 14, pierce: 0, bounce: 0, hit: [], child: true, lob: true, small: true, ghost: b.ghost }); } // 九头蛇：炸开后再甩出两只小火罐
    if (!b.small && !b.ghost && Math.hypot(p.x - b.x, p.y - b.y) < 38) this.hurtPlayer(1, null);
    this.blastTiles(b.x, b.y, R - 10, !b.small);
  }

  // 发射当前弹型。方向可以是任意单位向量（墨珠朝敌人开火时用）
  fire(sx, sy, ox = this.player.x, oy = this.player.y, mult = 1, ghost = false, a = this.player) {
    const p = a, s = this.stats, w = s.w, lob = !!w.lob, spray = !!w.spray;
    if (!ghost) this.sfx.push('shoot');
    const cm = s.chargeShot ? 1 + (3 * p.shotCharge) / 90 : 1;
    let mark = false;
    if (s.redMark && !ghost && ++p.shotN % 4 === 0) mark = true;
    const power = mult * cm * (mark ? 3 : 1) * (lob ? 3 : 1);
    const dirs = s.backshot ? [[sx, sy], [-sx, -sy]] : [[sx, sy]];
    for (const [ux, uy] of dirs) {
      const base = Math.atan2(uy, ux);
      if (w.beam) { // 飞流；+ 枯笔：乱扫的速射墨柱；+ 掷囊：墨柱沿途爆炸
        const a = base + (spray ? (this.rand() - 0.5) * 0.7 : 0);
        this.fireBeam(ox, oy, Math.cos(a), Math.sin(a), power, mark, lob);
        continue;
      }
      const n = s.multishot;
      for (let k = 0; k < n; k++) {
        const a = base + (k - (n - 1) / 2) * 0.17 + (spray ? (this.rand() - 0.5) * 0.76 : 0);
        const crit = s.crit > 0 && this.rand() < s.crit;
        const sp = (lob ? 5.2 : s.shotSpeed) * (spray ? 0.8 + this.rand() * 0.4 : 1);
        const cs = Math.cos(a), sn = Math.sin(a), life = lob ? (spray ? 22 : clamp((s.range * 0.75) / 5.2, 30, 80)) : s.range / s.shotSpeed; // 火罐飞多远也跟着射程走
        this.shots.push({
          x: ox + cs * 3, y: oy + sn * 3, vx: cs * sp + (ghost ? 0 : p.vx * 0.3), vy: sn * sp + (ghost ? 0 : p.vy * 0.3),
          r: s.shotSize * (crit ? 1.3 : 1) * (1 + (cm - 1) * 0.25) * (lob ? (spray ? 1 : 1.5) : spray ? 0.8 : 1), dmg: this.playerDmg() * power * (crit ? 2.5 : 1),
          life, maxLife: life, pierce: lob ? 0 : s.pierce, bounce: s.bounce, hit: [], child: false, crit, mark, ghost, lob, small: lob && spray, // 掷囊 + 枯笔：一把小墨囊
          wave: s.wavy ? (k % 2 ? -1 : 1) : 0, age: 0, home: Math.floor(oy / TILE) * COLS + Math.floor(ox / TILE), // 出手时脚下那格：是石头也不挡自己
          spirit: !!s.spirit && !lob, // 灵体：穿过石块和摆设，只有敌人和房间的墙挡得住
          gold: !!s.sunfire,          // 金乌：金色的日焰
        });
      }
    }
  }

  // 飞流：瞬发墨柱，打到墙或石块为止
  fireBeam(ox, oy, ux, uy, power, mark, boom, depth = 0) {
    const s = this.stats;
    if (s.homing && !depth) { // 丘比特箭：光柱自动偏向前方夹角四十度以内最近的敌人
      let best = null, bd = Math.max(s.range, 120) * 1.3;
      for (const e of this.enemies) { if (e.dead || e.under) continue; const dx = e.x - ox, dy = e.y - oy, d = Math.hypot(dx, dy) || 1; if (d < bd && (dx * ux + dy * uy) / d > 0.76) { bd = d; best = e; } }
      if (best) { ux = (best.x - ox) / bd; uy = (best.y - oy) / bd; }
    }
    let len = 0;
    const home = Math.floor(oy / TILE) * COLS + Math.floor(ox / TILE); // 会飞的人悬在石头上出手：脚下这块石头不挡自己的光柱
    for (; len < Math.max(s.range, 120) * 1.3; len += 6) {
      const x = ox + ux * len, y = oy + uy * len;
      if (x < 0 || y < 0 || x > RW || y > RH || (!s.spirit && this.isRock(Math.floor(x / TILE), Math.floor(y / TILE)) && Math.floor(y / TILE) * COLS + Math.floor(x / TILE) !== home)) break;
    }
    const w = s.shotSize * 0.9 * (1 + 0.25 * (s.multishot - 1));
    { const ti = Math.floor((oy + uy * len) / TILE) * COLS + Math.floor((ox + ux * len) / TILE), pot = this.room.props.get(ti);
      if (pot && pot.kind === 'pot' && (pot.hp -= 2) <= 0) this.breakTile(ti); }
    const crit = s.crit > 0 && this.rand() < s.crit;
    const dmg = this.playerDmg() * power * 0.9 * (1 + 0.5 * (s.multishot - 1)) * (crit ? 2.5 : 1);
    const ex = ox + ux * len, ey = oy + uy * len;
    let booms = 0;
    for (const e of this.enemies) {
      if (e.dead) continue;
      const along = (e.x - ox) * ux + (e.y - oy) * uy, perp = Math.abs((e.x - ox) * uy - (e.y - oy) * ux);
      if (along > -e.r && along < len + e.r && perp < e.r + w) {
        this.hitEnemy(e, { vx: ux, vy: uy, dmg: boom ? dmg / 3 : dmg, mark });
        if (boom && booms++ < 3) this.explode(e.x, e.y, dmg * 0.5, 48);
        this.sparkSplit(e, dmg, ux, uy); // 九头蛇：被光柱扫中的敌人迸出两发火花
      }
    }
    if (s.explode || boom) this.explode(ex, ey, dmg * 0.6, boom ? 62 : 56);
    this.decal(ex, ey, w * 1.6, 0);
    this.fx.push({ k: 'beam', x: ox, y: oy, x2: ex, y2: ey, w, crit: crit || mark, t: 9, max: 9 });
    if (s.bounce && depth < s.bounce) { // 回声：光柱在尽头折射出去，每折一次威力打七折
      const bx = ex - ux * 8, by = ey - uy * 8, c0 = Math.floor(bx / TILE), r0 = Math.floor(by / TILE), c1 = Math.floor((ex + ux * 4) / TILE), r1 = Math.floor((ey + uy * 4) / TILE);
      const sideHit = ex <= 2 || ex >= RW - 2 || (c1 !== c0 && r1 === r0) || (c1 !== c0 && this.isRock(c1, r0));
      this.fireBeam(bx, by, sideHit ? -ux : ux, sideHit ? uy : -uy, power * 0.7, mark, boom, depth + 1);
    }
  }

  updateShots() {
    const s = this.stats, p = this.player, out = [], born = [];
    for (const b of this.shots) {
      if (b.back) { // 回文：回程追着玩家飞
        const dx = p.x - b.x, dy = p.y - b.y, d = Math.hypot(dx, dy) || 1, sp = Math.hypot(b.vx, b.vy) || 1;
        if (d < 16) continue;
        b.vx = (dx / d) * sp; b.vy = (dy / d) * sp;
      } else if (s.homing && !b.fam) {
        let best = null, bd = 240;
        for (const e of this.enemies) {
          if (e.dead || b.hit.includes(e.id)) continue;
          const d = Math.hypot(e.x - b.x, e.y - b.y);
          if (d < bd) { bd = d; best = e; }
        }
        if (best) {
          const sp = Math.hypot(b.vx, b.vy) || 1;
          b.vx += ((best.x - b.x) / bd) * 0.7; b.vy += ((best.y - b.y) / bd) * 0.7;
          const ns = Math.hypot(b.vx, b.vy) || 1;
          b.vx = (b.vx / ns) * sp; b.vy = (b.vy / ns) * sp;
        }
      }
      const px = b.x, py = b.y;
      b.x += b.vx; b.y += b.vy; b.life--;
      if (b.wave) { // 狂草：左右摆
        const sp = Math.hypot(b.vx, b.vy) || 1, w = Math.cos(++b.age * 0.35) * 2.6 * b.wave;
        b.x += (-b.vy / sp) * w; b.y += (b.vx / sp) * w;
        // 贴着墙飞时，左右摆动不该让它撞墙消失
        if (Math.abs(b.vx) < Math.abs(b.vy)) b.x = clamp(b.x, b.r + 0.5, RW - b.r - 0.5); else b.y = clamp(b.y, b.r + 0.5, RH - b.r - 0.5);
      }
      let dead = b.life <= 0, victim = null;
      if (dead && s.boomerang && !b.back && !b.child && !b.lob) { // 火罐到头就炸，不往回飞
        dead = false; b.back = true; b.life = b.maxLife * 1.6; b.hit = []; b.vx = -b.vx; b.vy = -b.vy;
      }
      if (!dead) for (const e of this.enemies) if (e.orbs && !e.dead) for (const o of e.orbs) if (Math.hypot(o.x - b.x, o.y - b.y) < 13 + b.r) { dead = true; this.fx.push({ k: 'hit', x: o.x, y: o.y, r: 13, a: Math.atan2(b.vy, b.vx), t: 8, max: 8 }); break; } // 罗睺的宝珠替他挡火花
      if (!dead) {
        for (const e of this.enemies) {
          if (e.dead || e.under || b.hit.includes(e.id)) continue;
          if (Math.hypot(e.x - b.x, e.y - b.y) < e.r + b.r) {
            this.hitEnemy(e, b); b.hit.push(e.id); victim = e;
            if (b.pierce > 0 || b.back) b.pierce--; else dead = true;
            break;
          }
        }
      }
      if (!dead && (b.x < b.r || b.x > RW - b.r)) {
        if (b.bounce > 0) { b.bounce--; b.vx = -b.vx; b.x = clamp(b.x, b.r, RW - b.r); }
        else if (b.back) b.x = clamp(b.x, b.r, RW - b.r); else dead = true;
      }
      if (!dead && (b.y < b.r || b.y > RH - b.r)) {
        if (b.bounce > 0) { b.bounce--; b.vy = -b.vy; b.y = clamp(b.y, b.r, RH - b.r); }
        else if (b.back) b.y = clamp(b.y, b.r, RH - b.r); else dead = true;
      }
      if (!dead && (b.back || b.spirit)) this.hitPots(b.x, b.y, b.r, 1, 6); // 往回飞的火花、灵体火花都穿石头，但照样砸罐子
      if (!dead && !b.back && !b.spirit) {
        const c = Math.floor(b.x / TILE), r = Math.floor(b.y / TILE);
        if (this.isRock(c, r) && r * COLS + c !== b.home) {
          const pot = this.room.props.get(r * COLS + c);
          if (pot && pot.kind === 'pot' && --pot.hp <= 0) this.breakTile(r * COLS + c);
          if (b.bounce > 0) {
            b.bounce--;
            if (Math.floor(px / TILE) !== c) b.vx = -b.vx; else b.vy = -b.vy;
            b.x = px; b.y = py;
          } else if (s.boomerang && !b.child && !b.lob) { b.back = true; b.life = b.maxLife * 1.6; b.hit = []; }
          else dead = true;
        }
      }
      if (!dead) { out.push(b); continue; }
      if (b.lob) { this.lobBoom(b); continue; }
      if (!victim) this.decal(b.x, b.y, b.r * 1.3, 0);
      if (b.child) continue;
      if (s.explode) this.explode(b.x, b.y, b.dmg * 0.6, 56);
      if (s.split && victim) {
        const a = Math.atan2(b.vy, b.vx), sp = Math.hypot(b.vx, b.vy);
        for (const off of [-0.65, 0.65]) {
          born.push({ x: b.x, y: b.y, vx: Math.cos(a + off) * sp, vy: Math.sin(a + off) * sp, r: b.r * 0.7,
            dmg: b.dmg * 0.5, life: 22, maxLife: 22, pierce: 0, bounce: 0, hit: [victim.id], child: true });
        }
      }
    }
    this.shots = out.concat(born);
  }

  // 蠹卵孵出的小虫：有敌人就扑上去咬，没有就跟着玩家
  updateAllies() {
    const p = this.player;
    while (this.allies.length < p.bugs) this.allies.push({ x: p.x, y: p.y, cd: 0, a: this.allies.length * 1.3 });
    for (const b of this.allies) {
      if (b.cd > 0) b.cd--;
      let tgt = null, td = Infinity;
      for (const e of this.enemies) { if (e.dead) continue; const d = Math.hypot(e.x - b.x, e.y - b.y); if (d < td) { td = d; tgt = e; } }
      b.a += 0.05;
      const tx = tgt ? tgt.x : p.x + Math.cos(b.a) * 34, ty = tgt ? tgt.y : p.y + Math.sin(b.a) * 34;
      const dx = tx - b.x, dy = ty - b.y, d = Math.hypot(dx, dy) || 1, sp = Math.min(d, tgt ? 3.8 : 4.5);
      b.x += (dx / d) * sp; b.y += (dy / d) * sp; b.fx = dx / d; b.fy = dy / d;
      if (tgt && td < tgt.r + 9 && b.cd <= 0) { b.cd = 20; this.damageEnemy(tgt, 2.5 + this.floor * 0.8); }
    }
  }

  // 非火花类的攻击（锤子、宝珠、天火、陨星、各种爆炸）碰到陶罐：圆形范围内的罐子各掉 n 点耐久；cd 是同一个罐子两次受击的最短间隔
  hitPots(x, y, r, n = 1, cd = 0) {
    const props = this.room.props;
    if (!props.size) return;
    for (const [i, pr] of [...props]) {
      if (pr.kind !== 'pot') continue;
      const cx = (i % COLS + 0.5) * TILE, cy = (((i / COLS) | 0) + 0.5) * TILE;
      if (Math.hypot(clamp(x, cx - TILE / 2, cx + TILE / 2) - x, clamp(y, cy - TILE / 2, cy + TILE / 2) - y) > r) continue;
      if (cd && this.tick - (pr.wHit ?? -99) < cd) continue;
      pr.wHit = this.tick;
      this.fx.push({ k: 'hit', x: cx, y: cy, r: 16, a: 0, t: 8, max: 8 });
      if ((pr.hp -= n) <= 0) this.breakTile(i);
    }
  }

  // 你的武器造成的爆炸（陨星、火罐、燃烧的锤子）：和 explode 一样，但走完整的命中流程——减速、中毒、电弧、击退都算
  hitExplode(x, y, dmg, r) {
    const s = this.stats; if (s.crit > 0 && this.rand() < s.crit) dmg *= 2.5;
    this.fx.push({ k: 'boom', x, y, r, t: 14, max: 14 });
    this.hitPots(x, y, r * 0.8, 3);
    for (const e of [...this.enemies]) if (!e.dead && Math.hypot(e.x - x, e.y - y) < r + e.r) this.hitEnemy(e, { vx: e.x - x, vy: e.y - y, dmg });
  }
  // 九头蛇（分裂）对不发射火花的攻击方式：被打中的敌人身上迸出两发小火花。同一个敌人有间隔，免得持续型的攻击刷出一大片
  sparkSplit(e, dmg, vx, vy) {
    const s = this.stats, T = this.tick;
    if (!s.split || e.dead || T - (e.splitT ?? -99) < 14) return;
    e.splitT = T;
    const a = vx || vy ? Math.atan2(vy, vx) : this.rand() * TAU;
    for (const off of [-0.65, 0.65]) this.shots.push({ x: e.x, y: e.y, vx: Math.cos(a + off) * 7, vy: Math.sin(a + off) * 7, r: 5, dmg: dmg * 0.5, life: 22, maxLife: 22, pierce: 0, bounce: 0, hit: [e.id], child: true });
  }
  nearestEnemy(x, y, max) { let t = null, td = max; for (const e of this.enemies) { if (e.dead || e.under) continue; const d = Math.hypot(e.x - x, e.y - y); if (d < td) { td = d; t = e; } } return t; }

  explode(x, y, dmg, r) {
    this.fx.push({ k: 'boom', x, y, r, t: 14, max: 14 });
    this.hitPots(x, y, r * 0.8, 3);
    for (const e of this.enemies) if (!e.dead && Math.hypot(e.x - x, e.y - y) < r + e.r) this.damageEnemy(e, dmg);
  }

  hitEnemy(e, b) {
    const s = this.stats;
    this.fx.push({ k: 'hit', x: e.x, y: e.y, r: e.r, a: Math.atan2(b.vy || 0, b.vx || 1), t: 9, max: 9 }); this.sfx.push('hit');
    if (!e.boss) {
      const sp = Math.hypot(b.vx, b.vy) || 1;
      e.kx += (b.vx / sp) * s.knock * 2.2; e.ky += (b.vy / sp) * s.knock * 2.2;
    }
    if (s.slow) e.slowT = 100;
    if (s.poison) { e.poisonT = 180; e.poisonDmg = this.playerDmg() * 0.2 * s.poison; }
    if (b.mark) e.markT = 300;
    this.damageEnemy(e, b.dmg);
    if (s.chain && this.rand() < 0.25 + 0.05 * s.luck) { // 雷纹
      const near = this.enemies.filter(o => o !== e && !o.dead && Math.hypot(o.x - e.x, o.y - e.y) < 150)
        .sort((a, c) => Math.hypot(a.x - e.x, a.y - e.y) - Math.hypot(c.x - e.x, c.y - e.y)).slice(0, 2);
      for (const o of near) { this.fx.push({ k: 'arc', x: e.x, y: e.y, x2: o.x, y2: o.y, t: 10, max: 10 }); this.damageEnemy(o, b.dmg * 0.6 * s.chain); }
    }
  }

  damageEnemy(e, dmg) {
    if (e.dead || e.dying) return;
    if (e.under) return;                                                              // 尼德霍格钻在地下：打不到
    if (e.inhale) { e.belly = Math.min(12, (e.belly || 0) + 1); e.flash = 3; return; } // 饕餮在吸气：打过去的全被吞了，待会儿吐还给你
    if (e.weak) dmg *= 2;                                                             // 饕餮撑着了：伤害加倍
    if (this.stats.lamp) { const p = this.player; if (Math.hypot(e.x - (p.x + Math.cos(p.lampA) * 58), e.y - (p.y + Math.sin(p.lampA) * 58)) < 34 + e.r) dmg *= 1.3; } // 神灯照着的敌人
    if (e.markT > 0) dmg *= 1.5;
    if (e.guard) dmg *= 0.2; // 刑天举着盾
    if (e.boss && this.stats.bossDmg) dmg *= 1 + 0.25 * this.stats.bossDmg;
    e.hp -= dmg; e.flash = 5;
    if (e.hp > 0) return;
    if (e.bossId === 'xirang' && e.gen < 2) { this.splitXirang(e); return; }
    if (e.boss) { // Boss 不会当场消失：先演一段死亡动画，演完才算击杀
      e.hp = 0; e.dying = e.trial ? 90 : 75; this.hitstop = 10; this.sfx.push('bossdie');
      if (!this.enemies.some(o => o.boss && o !== e && !o.dead && !o.dying)) { this.bullets = []; this.zones = []; }
      return;
    }
    this.finishKill(e);
  }

  finishKill(e) {
    e.dead = true; e.dying = 0; this.kills++;
    this.sfx.push('kill');
    this.fx.push({ k: 'pop', x: e.x, y: e.y, r: e.r, t: 10, max: 10 });
    if (e.trial) this.banner = { title: '考验通过', desc: e.name + '颔首，让开了路', t: 240 };
    { const dr = !e.boss && ENEMIES[e.type] && ENEMIES[e.type].deathRing; if (dr) this.ring(e, dr, 2.4, e.id); } // 鬼火、冰灵：死时炸开
    if (this.stats.karma) { this.puddles.push({ x: e.x, y: e.y, t: 200, fire: true }); if (this.puddles.length > 60) this.puddles.shift(); } // 业火
    if (this.stats.mala && ++this.player.malaN >= 18) { this.player.malaN = 0; if (this.player.shield < 1) { this.player.shield = 1; this.fx.push({ k: 'text', x: this.player.x, y: this.player.y - 24, text: '念珠一圈', t: 50, max: 50 }); } }
    this.fx.push({ k: 'splat', x: e.x, y: e.y, r: e.r * 1.6, t: 24, max: 24 });
    this.decal(e.x, e.y, e.r * (e.boss ? 2.2 : 1.5), 1);
    if (!e.boss && !e.noDrop && e.type !== 'mini' && this.rand() < (0.12 + this.stats.luck * 0.02) * (this.stats.greed ? 3 : 1)) this.spawnPickup('coin', e.x, e.y, 2);
    if (this.stats.soul && this.rand() < 0.1 * this.stats.soul) this.spawnPickup('ink', e.x, e.y, 2); // 夺魄
    if (this.stats.goldBurst) { // 洒金
      const gd = this.playerDmg() * 0.5 * this.stats.goldBurst;
      for (let k = 0; k < 6; k++) { const a = (k * TAU) / 6 + e.id; this.shots.push({ x: e.x, y: e.y, vx: Math.cos(a) * 6, vy: Math.sin(a) * 6, r: 5, dmg: gd, life: 20, maxLife: 20, pierce: 0, bounce: 0, hit: [e.id], child: true, gold: true }); }
    }
    const sp2 = !e.boss && ENEMIES[e.type] && ENEMIES[e.type].split; // 泥偶、木乃伊、泥人：死后分出小的
    if (sp2) {
      for (let q = 0; q < sp2[1]; q++) { const m = this.makeEnemy(sp2[0], e.x + (q - (sp2[1] - 1) / 2) * 24, e.y); m.spawnT = 12; m.noDrop = true; this.spawnQueue.push(m); }
    }
    const s = this.stats, p = this.player;
    if (s.lifesteal && p.hp < p.maxHp && this.rand() < 0.07 * s.lifesteal * (1 + s.luck * 0.2)) {
      p.hp++; this.fx.push({ k: 'text', x: p.x, y: p.y - 20, text: '+♥', t: 40, max: 40 });
    }
  }

  hurtPlayer(dmg, src) {
    const p = this.player, s = this.stats;
    if (this.god || p.iframes > 0 || p.invuln > 0 || this.state !== 'play') return;
    p.hurtT = this.tick; // 光轮的护盾：从最后一次挨打（挡下的也算）起十秒才长回来
    if (s.dodge && this.rand() < s.dodge) {
      p.iframes = 30; this.fx.push({ k: 'text', x: p.x, y: p.y - 20, text: '闪', t: 40, max: 40 }); this.sfx.push('block'); return;
    }
    if (p.shield > 0) {
      p.shield--; p.iframes = 60; this.fx.push({ k: 'text', x: p.x, y: p.y - 20, text: '挡', t: 40, max: 40 });
      if (s.halo) { this.bullets = []; this.fx.push({ k: 'boom', x: p.x, y: p.y, r: 220, t: 20, max: 20, big: true }); for (const e of this.enemies) this.damageEnemy(e, 15 + 5 * this.floor); } // 光轮
      this.fx.push({ k: 'ring', x: p.x, y: p.y, r: 40, t: 12, max: 12 }); this.sfx.push('block'); return;
    }
    if (s.glass) dmg *= 2;
    const soak = Math.min(p.armor, dmg);
    p.armor -= soak; dmg -= soak;
    p.roomHurt = true;
    if (dmg > 0) p.floorHurt = true;
    p.hp -= dmg; p.iframes = 60; this.hitsTaken++; this.shake = Math.max(this.shake, 9);
    this.hurtFlash = 20; this.hitstop = 5; this.sfx.push('hurt');
    this.fx.push({ k: 'hit', x: p.x, y: p.y, r: p.r + 6, a: 0, t: 12, max: 12, red: true });
    if (s.thorns && src && src.id) this.damageEnemy(src, 10 + 4 * this.floor);
    if (s.burn) { // 焚稿
      this.bullets = [];
      this.fx.push({ k: 'boom', x: p.x, y: p.y, r: 240, t: 20, max: 20, big: true });
      for (const e of this.enemies) this.damageEnemy(e, (20 + 5 * this.floor) * s.burn);
    }
    if (p.hp <= 0 && p.armor <= 0) {
      if (s.guardian && !p.guardUsed) { // 守护天使：每层挡一次致命伤
        p.guardUsed = true; p.hp = Math.min(p.maxHp, 2); if (!p.maxHp) p.armor = 2; p.iframes = 180; p.shield = 1; this.bullets = [];
        this.banner = { title: '守护天使', desc: '替你挡下了这一次——这一层不会再有第二次', t: 200 };
        this.fx.push({ k: 'boom', x: p.x, y: p.y, r: 160, t: 22, max: 22, big: true });
      } else if (s.revive) { // 遗墨
        p.items.splice(p.items.indexOf('yimo'), 1); this.recalc();
        p.hp = p.maxHp; if (!p.maxHp) p.armor = 4; /* 没有容器的人复活成两颗魂心 */ p.iframes = 180; this.bullets = [];
        this.banner = { title: '安卡', desc: '生命之符碎了——满血复活', t: 200 };
        this.fx.push({ k: 'boom', x: p.x, y: p.y, r: 200, t: 24, max: 24, big: true });
      } else if (s.samsara) { // 轮回：回本层起点转生
        p.items.splice(p.items.indexOf('lunhui'), 1); this.recalc();
        p.hp = p.maxHp; if (!p.maxHp) p.armor = 4; /* 没有容器的人复活成两颗魂心 */ p.iframes = 240; p.coins = p.keys = p.bombs = 0; p.pocket = null; this.bullets = [];
        this.rebirth = true;
        this.banner = { title: '轮回', desc: '在本层起点转生——身外之物都留在了前世', t: 240 };
      } else { p.hp = 0; this.state = 'dying'; this.deathT = 95; this.hitstop = 0; this.shake = 16; this.sfx.push('die'); } // 先演倒下的动画，再进结算
    }
  }

  bullet(x, y, a, sp, r = 6) { if (this.stats.bulletSlow) sp *= 0.65; this.bullets.push({ x, y, vx: Math.cos(a) * sp, vy: Math.sin(a) * sp, r, life: 300 }); }
  // 从房间一条边压过来的一堵弹墙，只留一个缺口。side: 0 上 1 下 2 左 3 右
  bulletWall(side, sp, gapW = 4) {
    const horiz = side < 2, n = Math.floor((horiz ? RW : RH) / 24), gap = 2 + this.ri(n - 4 - gapW), a = [Math.PI / 2, -Math.PI / 2, 0, Math.PI][side];
    for (let i = 0; i < n; i++) {
      if (i >= gap && i < gap + gapW) continue;
      const q = (i + 0.5) * 24;
      this.bullet(horiz ? q : side === 2 ? 8 : RW - 8, horiz ? (side === 0 ? 8 : RH - 8) : q, a, sp, 7);
    }
  }
  ring(e, n, sp, off = 0) { for (let i = 0; i < n; i++) this.bullet(e.x, e.y, off + (i * TAU) / n, sp); }
  fan(e, n, spread, sp) {
    const a = Math.atan2(this.player.y - e.y, this.player.x - e.x);
    for (let i = 0; i < n; i++) this.bullet(e.x, e.y, a + (i - (n - 1) / 2) * spread, sp);
  }

  chase(e, sp) {
    const p = this.player;
    let tx = p.x, ty = p.y;
    if (!e.flying && this.room.rocks.size) {
      const f = this.getFlow();
      const c = clamp((e.x / TILE) | 0, 0, COLS - 1), r = clamp((e.y / TILE) | 0, 0, ROWS - 1);
      let best = f[r * COLS + c];
      if (best > 1) {
        for (const [dx, dy] of D4) {
          const nc = c + dx, nr = r + dy;
          if (nc < 0 || nr < 0 || nc >= COLS || nr >= ROWS) continue;
          const nd = f[nr * COLS + nc];
          if (nd >= 0 && nd < best) { best = nd; tx = (nc + 0.5) * TILE; ty = (nr + 0.5) * TILE; }
        }
      }
    }
    const dx = tx - e.x, dy = ty - e.y, l = Math.hypot(dx, dy) || 1;
    return this.moveCircle(e, (dx / l) * sp, (dy / l) * sp, e.flying);
  }

  updateEnemies() {
    const p = this.player, s = this.stats;
    for (const e of this.enemies) {
      if (e.dead) continue;
      if (e.dying > 0) { // Boss 的死亡动画
        e.flash = e.dying % 6 < 3 ? 3 : 0;
        if (!e.trial && e.dying % 9 === 0) { this.fx.push({ k: 'boom', x: e.x + (this.rand() - 0.5) * e.r * 1.8, y: e.y + (this.rand() - 0.5) * e.r * 1.8, r: 24 + this.rand() * 22, t: 12, max: 12 }); this.shake = Math.max(this.shake, 5); this.sfx.push('boom'); }
        if (--e.dying <= 0) {
          if (e.trial) this.fx.push({ k: 'ring', x: e.x, y: e.y, r: e.r * 6, t: 34, max: 34 });
          else { this.fx.push({ k: 'boom', x: e.x, y: e.y, r: e.r * 4, t: 28, max: 28, big: true }); this.shake = 18; this.sfx.push('boom'); }
          this.finishKill(e);
        }
        continue;
      }
      if (e.flash > 0) e.flash--;
      if (e.orbitCd > 0) e.orbitCd--;
      if (e.spawnT > 0) { e.spawnT--; continue; }
      if (e.markT > 0) e.markT--;
      if (e.puddleCd > 0) e.puddleCd--;
      else if ((s.trail || s.karma) && this.puddles.some(q => Math.hypot(q.x - e.x, q.y - e.y) < e.r + 13)) {
        e.puddleCd = 15; this.damageEnemy(e, this.playerDmg() * 0.35 * (s.trail + s.karma)); if (e.dead) continue;
      }
      if (this.freeze > 0) continue;
      if (e.stunT > 0) { e.stunT--; continue; }
      if (e.poisonT > 0) { e.poisonT--; if (e.poisonT % 30 === 0) this.damageEnemy(e, e.poisonDmg); if (e.dead) continue; }
      let sp = e.speed;
      if (e.slowT > 0) { e.slowT--; sp *= e.boss ? 0.75 : 0.5; }
      if (e.kx || e.ky) {
        this.moveCircle(e, e.kx, e.ky, e.flying);
        e.kx *= 0.75; e.ky *= 0.75;
        if (Math.abs(e.kx) < 0.05) e.kx = 0;
        if (Math.abs(e.ky) < 0.05) e.ky = 0;
      }
      e.t++;
      if (e.boss) this.bossAI(e, sp); else this.enemyAI(e, sp);
      if (e.dead) continue;
      // 环绕刀
      for (let k = 0; k < s.orbit; k++) {
        const a = p.orbitA + (k * TAU) / s.orbit;
        if (e.orbitCd <= 0 && Math.hypot(e.x - (p.x + Math.cos(a) * 48), e.y - (p.y + Math.sin(a) * 48)) < e.r + 11) {
          e.orbitCd = 15; this.damageEnemy(e, this.playerDmg() * 0.6);
        }
      }
      if (!e.dead && !(e.tele > 0) && !e.under && Math.hypot(e.x - p.x, e.y - p.y) < e.r + p.r - 4) {
        if (this.stats.qilin && !e.boss) { // 麒麟角：小怪撞上来，被弹开并受伤
          if (this.tick - (e.qilinT ?? -99) >= 20) { e.qilinT = this.tick; const d = Math.hypot(e.x - p.x, e.y - p.y) || 1; e.kx += ((e.x - p.x) / d) * 9; e.ky += ((e.y - p.y) / d) * 9; this.fx.push({ k: 'ring', x: e.x, y: e.y, r: 22, t: 10, max: 10 }); this.damageEnemy(e, this.playerDmg() * 1.5); }
        } else this.hurtPlayer(e.boss ? 2 : 1, e);
      }
    }
    // 小怪互相推开，避免叠在一起
    const es = this.enemies;
    for (let i = 0; i < es.length; i++) for (let j = i + 1; j < es.length; j++) {
      const a = es[i], b = es[j];
      if (a.boss || b.boss || a.dead || b.dead) continue;
      const dx = b.x - a.x, dy = b.y - a.y, d = Math.hypot(dx, dy), min = a.r + b.r;
      if (d < min && d > 0.01) {
        const push = (min - d) / 2, ux = dx / d, uy = dy / d;
        this.moveCircle(a, -ux * push, -uy * push, a.flying); this.moveCircle(b, ux * push, uy * push, b.flying);
      }
    }
    this.enemies = es.filter(e => !e.dead).concat(this.spawnQueue);
    this.spawnQueue = [];
  }

  enemyAI(e, sp) {
    const p = this.player, dx = p.x - e.x, dy = p.y - e.y, d = Math.hypot(dx, dy) || 1, def = ENEMIES[e.type] || {};
    switch (def.ai) {
      case 'dot': case 'mini': case 'blob':
        this.chase(e, sp * (def.enrage && e.hp < e.maxHp / 2 ? 1.9 : 1)); break;
      case 'hop': // 僵尸、河童：站一会儿，朝你蹦一下
        if (e.state === 0) { if (++e.st > 34) { e.state = 1; e.st = 0; e.vx = dx / d; e.vy = dy / d; } }
        else { this.chase(e, sp * 2.6); if (++e.st > 20) { e.state = 0; e.st = 0; } } // 蹦的时候会绕开石头，不会隔着石头原地跳
        break;
      case 'shooter': { // 骷髅兵、眼镜蛇、蝎人、飞天：保持距离，隔一阵射一次
        const [near, far] = def.keep;
        if (e.flying && this.isRock((e.x / TILE) | 0, (e.y / TILE) | 0)) this.moveCircle(e, (dx / d) * sp, (dy / d) * sp, true); // 会飞的不许悬在石头上放冷箭
        else if (e.push > 0) { e.push--; this.moveCircle(e, (-dy / d) * sp, (dx / d) * sp, e.flying); } // 退到墙边了：横着挪开，不在墙角死守
        else if (d < near) { if (this.moveCircle(e, (-dx / d) * sp, (-dy / d) * sp, e.flying)) e.push = 40; } else if (d > far) this.chase(e, sp);
        if (e.t % def.shot.rate === 0 && d < 430) this.fan(e, def.shot.n, def.shot.spread || 0, def.shot.sp);
        break;
      }
      case 'blink': // 迦鲁、虚影：追着追着突然出现在你身边（现身的半秒不伤人）
        if (e.tele > 0) { e.tele--; break; }
        this.chase(e, sp);
        if (++e.st > 170) {
          const a = this.rand() * TAU; e.st = 0; e.tele = 30;
          this.fx.push({ k: 'ring', x: e.x, y: e.y, r: 30, t: 12, max: 12 });
          e.x = clamp(p.x + Math.cos(a) * 110, 20, RW - 20); e.y = clamp(p.y + Math.sin(a) * 110, 20, RH - 20);
          if (!e.flying) this.moveCircle(e, 0, 0, false);
          this.fx.push({ k: 'ring', x: e.x, y: e.y, r: 30, t: 12, max: 12 });
        }
        break;
      case 'turret': // 星胎、五色石灵：不动，定时放一圈
        if (e.t % def.rate === 0) this.ring(e, def.ring, 2.5, e.t * 0.013);
        break;
      case 'gnat': {
        const w = Math.sin(e.t * 0.15) * 0.9;
        this.moveCircle(e, (dx / d - (dy / d) * w) * sp, (dy / d + (dx / d) * w) * sp, true); break;
      }
      case 'spitter':
        if (d < 150) this.moveCircle(e, (-dx / d) * sp, (-dy / d) * sp, false);
        if (e.t % 100 === 0) this.bullet(e.x, e.y, Math.atan2(dy, dx), 3.2);
        break;
      case 'charger':
        if (e.cd > 0) e.cd--;
        if (e.state === 0) {
          this.chase(e, sp);
          if (e.cd <= 0 && (Math.abs(dx) < 22 || Math.abs(dy) < 22)) { e.state = 1; e.st = 0; }
        } else if (e.state === 1) {
          if (++e.st > 20) {
            if (Math.abs(dx) > Math.abs(dy)) { e.vx = Math.sign(dx) * 6.5; e.vy = 0; } else { e.vx = 0; e.vy = Math.sign(dy) * 6.5; }
            e.state = 2; e.st = 0;
          }
        } else {
          const h = this.moveCircle(e, e.vx * (sp / e.speed), e.vy * (sp / e.speed), false);
          if (h || ++e.st > 45) { e.state = 0; e.cd = 55; }
        }
        break;
      case 'wisp': { // 鬼火：晃晃悠悠飘过来
        const w = Math.sin(e.t * 0.08) * 1.2;
        this.moveCircle(e, (dx / d - (dy / d) * w) * sp, (dy / d + (dx / d) * w) * sp, true); break;
      }
      case 'yaksha': // 夜叉：追一会儿，蹲一下，猛扑
        if (e.state === 0) { this.chase(e, sp); if (++e.st > 100 && d < 260) { e.state = 1; e.st = 0; } }
        else if (e.state === 1) { if (++e.st > 16) { e.vx = (dx / d) * 7.5; e.vy = (dy / d) * 7.5; e.state = 2; e.st = 0; } }
        else { this.moveCircle(e, e.vx * (sp / e.speed), e.vy * (sp / e.speed), true); if (++e.st > 18) { e.state = 0; e.st = 0; this.moveCircle(e, 0, 0, false); } }
        break;
      case 'illusion': { // 魔罗幻影：绕着你转，偶尔放一支花箭
        e.dir ||= e.id % 2 ? 1 : -1;
        let vx = (-dy / d) * e.dir, vy = (dx / d) * e.dir;
        if (this.isRock((e.x / TILE) | 0, (e.y / TILE) | 0)) { vx = dx / d; vy = dy / d; } // 不许悬在石头上
        else if (e.push > 0) { e.push--; vx += dx / d; vy += dy / d; } // 刚被墙挡住：先朝你飞一段，免得缩在墙角（那里可能正好有块石头替它挡子弹）
        else if (d < 170) { vx -= dx / d; vy -= dy / d; } else if (d > 260) { vx += dx / d; vy += dy / d; }
        if (this.moveCircle(e, vx * sp, vy * sp, true)) { e.dir = -e.dir; e.push = 50; }
        if (e.t % 110 === 0) this.bullet(e.x, e.y, Math.atan2(dy, dx), 3);
        break;
      }
      case 'glyph': {
        const k = sp / e.speed, h = this.moveCircle(e, e.vx * k, e.vy * k, true);
        if (h & 1) e.vx = -e.vx;
        if (h & 2) e.vy = -e.vy;
        if (def.ring && e.t % 120 === 0) this.ring(e, def.ring, 2.8, 0);
        break;
      }
    }
  }

  summon(e, type, n, cap) {
    for (let i = 0; i < n && this.enemies.length + this.spawnQueue.length < cap; i++) {
      const a = this.rand() * TAU;
      const m = this.makeEnemy(type, clamp(e.x + Math.cos(a) * 50, 20, RW - 20), clamp(e.y + Math.sin(a) * 50, 20, RH - 20));
      m.spawnT = 25; m.noDrop = true; this.spawnQueue.push(m);
    }
  }

  bossAI(e, slow) {
    const p = this.player, dx = p.x - e.x, dy = p.y - e.y, d = Math.hypot(dx, dy) || 1;
    const k = slow; // 被减速时是 0.75，否则 1
    const rage = e.hp < e.maxHp / 2;
    switch (e.bossId) {
      case 'cuozi': // 刻耳柏洛斯：不撞人。绕着你踱步，三个头轮流吐火；站定后喷一道横扫的火舌
        if (e.state === 0) {
          const want = 175, tx = -dy / d * (e.cycle % 2 ? -1 : 1), ty = dx / d * (e.cycle % 2 ? -1 : 1), pull = clamp((d - want) / 60, -1, 1), sp = (rage ? 1.6 : 1.3) * k;
          this.moveCircle(e, (tx + (dx / d) * pull) * sp, (ty + (dy / d) * pull) * sp, true);
          if (++e.st % (rage ? 32 : 40) === 0) this.bullet(e.x, e.y, Math.atan2(dy, dx) + [-0.28, 0, 0.28][(e.st / (rage ? 32 : 40)) % 3 | 0], 2.9);
          if (e.st > 150) { e.state = 1; e.st = 0; }
        } else if (e.state === 1) { // 站定蓄气：身上发红光，这时记下喷的方向
          if (e.st === 0) e.aimA = Math.atan2(dy, dx);
          if (++e.st > 44) { e.state = 2; e.st = 0; } // 蓄气久一点：慢角色也来得及走出火舌要扫的那一片
        } else {
          // 火舌：扫的角度窄了、火星稀了也慢了。半血后反向再扫一道，但那一道更稀，留得出钻过去的缝
          const n = 60, sw = ((e.st / n) * 2 - 1) * 0.55 * (e.cycle % 2 ? -1 : 1);
          if (e.st % 4 === 0) this.bullet(e.x, e.y, e.aimA + sw, 3.0);
          if (rage && e.st % 10 === 0) this.bullet(e.x, e.y, e.aimA - sw, 2.8);
          if (++e.st >= n) { e.state = 0; e.st = 0; if (++e.cycle % 2 === 0) this.summon(e, 'mini', 2, 4); }
        }
        break;
      case 'zhuangding': {
        const cx = RW / 2 - e.x, cy = RH / 2 - e.y, cd = Math.hypot(cx, cy);
        if (cd > 4) this.moveCircle(e, (cx / cd) * 0.6, (cy / cd) * 0.6, true);
        e.st++;
        if (e.st > 0) {
          if (e.state === 0) {
            if (e.st % 50 === 1) this.ring(e, rage ? 14 : 10, 2.3, e.t * 0.013);
            if (e.st >= 135) { e.state = 1; e.st = -40; }
          } else if (e.state === 1) {
            if (e.st % (rage ? 5 : 7) === 0) {
              this.bullet(e.x, e.y, e.st * 0.13, 2.5);
              if (rage) this.bullet(e.x, e.y, e.st * 0.13 + Math.PI, 2.5);
            }
            if (e.st >= 130) { e.state = 2; e.st = -40; }
          } else {
            if (e.st % 44 === 1) this.fan(e, rage ? 5 : 3, 0.3, 2.9);
            if (e.st >= 105) { e.state = 0; e.st = -40; }
          }
        }
        break;
      }
      case 'duyu':
        if (e.state === 0) {
          if (++e.st > (rage ? 26 : 36)) {
            e.tx = 60 + this.rand() * (RW - 120); e.ty = 60 + this.rand() * (RH - 120);
            if (this.rand() < 0.4) { const a = this.rand() * TAU, r = 95 + this.rand() * 50; e.tx = clamp(p.x + Math.cos(a) * r, 60, RW - 60); e.ty = clamp(p.y + Math.sin(a) * r, 60, RH - 60); } // 有时冲到你附近，但落点离你至少两个身位
            e.state = 1;
          }
        } else {
          const tx = e.tx - e.x, ty = e.ty - e.y, td = Math.hypot(tx, ty), sp = (rage ? 5.6 : 4.8) * k;
          if (td <= sp) {
            e.x = e.tx; e.y = e.ty; e.state = 0; e.st = 0;
            this.fan(e, rage ? 5 : 3, 0.28, 3.0);
            if (++e.cycle % 5 === 0) this.summon(e, 'gnat', 2, 4);
          } else this.moveCircle(e, (tx / td) * sp, (ty / td) * sp, true);
        }
        break;
      case 'shuangzi': {
        const alone = !this.enemies.some(o => o !== e && o.boss && !o.dead && !o.dying);
        if (e.role === 'A') {
          // 落单后发狂，但有节奏：追一秒半、喘口气（喘到一半放一圈雷），不再没完没了地贴脸
          const ph = e.t % 150, rest = ph >= (alone ? 90 : 108), // 没落单时也会追一阵歇一阵，不再一路贴到底
                v = (alone ? 1.8 : 1.45) * k;
          if (!rest) this.moveCircle(e, (dx / d) * v, (dy / d) * v, true);
          if (alone && ph === 120) this.ring(e, 8, 2.6, e.t * 0.01);
        } else {
          let vx = (-dy / d) * 0.7 * e.dirSign, vy = (dx / d) * 0.7 * e.dirSign;
          if (d < 180) { vx -= dx / d; vy -= dy / d; } else if (d > 280) { vx += dx / d; vy += dy / d; }
          if (this.moveCircle(e, vx * 1.6 * k, vy * 1.6 * k, true)) e.dirSign = -e.dirSign;
          // 落单后：连射三轮（每轮四发），然后歇两秒
          if (alone ? (e.t % 250 < 150 && e.t % 50 === 0) : e.t % 80 === 0) this.fan(e, 3, 0.28, 2.9);
        }
        break;
      }
      case 'meidusha': // 美杜莎：定身 → 一条直线的石化目光
        e.st++;
        if (e.windup > 0) { if (--e.windup === 0) e.burst = rage ? 20 : 14; }
        else if (e.burst > 0) {
          if (e.burst-- % 2 === 0) { this.bullet(e.x, e.y, e.aimA, 5.6); if (rage) { this.bullet(e.x, e.y, e.aimA + 0.36, 5.6); this.bullet(e.x, e.y, e.aimA - 0.36, 5.6); } }
        } else {
          this.moveCircle(e, (dx / d) * 0.9 * k, (dy / d) * 0.9 * k, true);
          if (e.st % 150 === 60) { e.windup = 36; e.aimA = Math.atan2(dy, dx); }
          if (e.st % 100 === 0) this.fan(e, 3, 0.5, 2.0);
        }
        break;
      case 'minuotao': // 弥诺陶洛斯：劈斧和冲撞轮着来。只冲一次，冲之前地上先亮出冲锋线；撞墙后自己晕一阵
        if (e.state === 0) {
          this.chase(e, (rage ? 1.25 : 1) * k);
          if (++e.st > (rage ? 50 : 70)) { e.st = 0; e.state = e.cycle++ % 2 ? 1 : 4; }
        } else if (e.state === 1) { // 蓄力：方向在这一刻锁死，画面上有一条红色冲锋线
          if (e.st === 0) { if (Math.abs(dx) > Math.abs(dy)) { e.cdx = Math.sign(dx); e.cdy = 0; } else { e.cdx = 0; e.cdy = Math.sign(dy) || 1; } }
          if (++e.st > (rage ? 40 : 50)) { e.vx = e.cdx * 8; e.vy = e.cdy * 8; e.state = 2; e.st = 0; }
        } else if (e.state === 2) {
          if (this.moveCircle(e, e.vx * k, e.vy * k, true) || ++e.st > 70) {
            this.ring(e, rage ? 8 : 6, 2.6, this.rand() * TAU); this.shake = Math.max(this.shake, 8);
            this.fx.push({ k: 'boom', x: e.x, y: e.y, r: 64, t: 14, max: 14 });
            for (let n = 0; n < (rage ? 5 : 3); n++) this.zone(p.x + (this.rand() - 0.5) * 220, p.y + (this.rand() - 0.5) * 220, 40, 44 + n * 8); // 震落的碎石
            this.fx.push({ k: 'text', x: e.x, y: e.y - e.r - 14, text: '晕', t: 60, max: 60 });
            e.state = 3; e.st = 0;
          }
        } else if (e.state === 3) { if (++e.st > (rage ? 60 : 85)) { e.state = 0; e.st = 0; } } // 撞晕：站着不动，放心打
        else { // 劈斧：你脚下先亮圈，斧子落下后甩出三把飞斧
          if (e.st === 0) { this.zone(p.x, p.y, 62, 38); if (rage) { this.zone(p.x + 110, p.y, 44, 50); this.zone(p.x - 110, p.y, 44, 50); } }
          if (++e.st > 44) { this.fan(e, 3, 0.4, 2.8); e.state = 0; e.st = 0; }
        }
        break;
      case 'anubis': { // 阿努比斯：瞬移、落地快弹、唤泥偶
        e.st++;
        if (e.tele > 0) {
          if (--e.tele === 0) { e.x = e.tx; e.y = e.ty; this.fan(e, rage ? 5 : 3, 0.3, 3.3); if (rage) this.ring(e, 8, 2.2, 0); this.fx.push({ k: 'boom', x: e.x, y: e.y, r: 60, t: 14, max: 14 }); e.cd = 50; } // 落地后站定一会儿，给你还手的机会
          break;
        }
        if (e.cd > 0) e.cd--;
        else {
          let vx = (-dy / d) * e.dirSign, vy = (dx / d) * e.dirSign;
          if (d < 160) { vx -= dx / d; vy -= dy / d; }
          if (this.moveCircle(e, vx * 0.9 * k, vy * 0.9 * k, true)) e.dirSign = -e.dirSign;
        }
        if (e.st % (rage ? 170 : 220) === 0) {
          for (let i = 0; i < 20; i++) { e.tx = 70 + this.rand() * (RW - 140); e.ty = 70 + this.rand() * (RH - 140); if (Math.hypot(e.tx - p.x, e.ty - p.y) > 170) break; }
          e.tele = 34;
        }
        if (e.st % 400 === 200) this.summon(e, 'blob', 1, 3);
        break;
      }
      case 'khepri': { // 凯布利：满屋乱爬，滚出会反弹的日轮
        e.st++;
        if (e.st % 50 === 1 || (!e.vx && !e.vy)) { const a = this.rand() * TAU; e.vx = Math.cos(a) * 2.2; e.vy = Math.sin(a) * 2.2; }
        const hit = this.moveCircle(e, e.vx * k, e.vy * k, true);
        if (hit & 1) e.vx = -e.vx;
        if (hit & 2) e.vy = -e.vy;
        if (e.st % 140 === 70 && this.bullets.filter(b => b.sun).length < (rage ? 3 : 2)) {
          this.bullets.push({ x: e.x, y: e.y, vx: (dx / d) * 2.1, vy: (dy / d) * 2.1, r: 14, life: 460, bounce: 6, sun: true });
        }
        if (e.st % 110 === 0) this.fan(e, 3, 0.34, 2.6);
        break;
      }
      case 'fenrir': // 芬里尔：绕圈 → 蹲身 → 猛扑
        if (e.state === 0) {
          let vx = (-dy / d) * e.dirSign, vy = (dx / d) * e.dirSign;
          if (d < 190) { vx -= (dx / d) * 0.8; vy -= (dy / d) * 0.8; } else if (d > 270) { vx += dx / d; vy += dy / d; }
          if (this.moveCircle(e, vx * 2.2 * k, vy * 2.2 * k, true)) e.dirSign = -e.dirSign;
          if (++e.st > (rage ? 55 : 80)) { e.state = 1; e.st = 0; }
        } else if (e.state === 1) { if (e.st === 0) { e.cdx = dx / d; e.cdy = dy / d; } if (++e.st > 26) { e.vx = e.cdx * 7.5; e.vy = e.cdy * 7.5; e.state = 2; e.st = 0; } } // 蹲身：方向在蹲下那一刻就锁死，蹲着的这段时间里走开就扑空
        else if (this.moveCircle(e, e.vx * k, e.vy * k, true) || ++e.st > 26) {
          this.fan(e, rage ? 5 : 3, 0.3, 2.9); e.state = 0; e.st = 0;
          if (++e.cycle % 3 === 0) { this.summon(e, 'dot', 2, 6); this.shake = Math.max(this.shake, 6); }
        }
        break;
      case 'ymir': // 尤弥尔：慢吞吞地走，跺脚炸出一圈冰柱
        e.st++;
        this.moveCircle(e, (dx / d) * 0.7 * k, (dy / d) * 0.7 * k, true);
        if (e.st % 110 === 0) {
          this.shake = Math.max(this.shake, 6);
          for (let i = 0; i < 6; i++) { const a = (i * TAU) / 6 + e.st; this.zone(e.x + Math.cos(a) * 115, e.y + Math.sin(a) * 115, 44, 46); }
          if (rage) for (let i = 0; i < 8; i++) { const a = (i * TAU) / 8; this.zone(e.x + Math.cos(a) * 205, e.y + Math.sin(a) * 205, 40, 60); }
          this.zone(p.x, p.y, 46, 56);
        }
        if (e.st % 170 === 85) { const a = Math.atan2(dy, dx); for (const off of [-0.35, 0, 0.35]) this.bullets.push({ x: e.x, y: e.y, vx: Math.cos(a + off) * 2.1, vy: Math.sin(a + off) * 2.1, r: 11, life: 300, ice: true }); }
        break;
      case 'budong': { // 不动明王：不动。脚下起火、剑扫弹幕、羂索拽人
        e.st++;
        const cx = RW / 2 - e.x, cy = RH / 2 - e.y, cd = Math.hypot(cx, cy);
        if (cd > 3) this.moveCircle(e, (cx / cd) * 0.5, (cy / cd) * 0.5, true);
        if (e.st % 80 === 0) this.zone(p.x, p.y, 42, 42, { stay: 150 });
        const sweep = e.st % 260;
        if (sweep < 90 && sweep % 4 === 0) { this.bullet(e.x, e.y, e.st * 0.07, 3.0); if (rage) this.bullet(e.x, e.y, e.st * 0.07 + Math.PI, 3.0); }
        e.pull = sweep > 200 && sweep < 250;
        if (e.pull && d > e.r + 60) this.moveCircle(p, (-dx / d) * 1.5, (-dy / d) * 1.5, this.stats.flying);
        break;
      }
      case 'dizang': // 地藏：锡杖一顿，一圈带缺口的波纹
        e.st++;
        this.moveCircle(e, (dx / d) * 0.55 * k, (dy / d) * 0.55 * k, true);
        if (e.st % (rage ? 62 : 80) === 0) {
          const n = rage ? 22 : 18, gap = this.rand() * TAU; // 缺口朝向随机，宽度约够你钻过去
          for (let i = 0; i < n; i++) { const a = gap + (i * TAU) / n; if (i >= 2 && i <= n - 2) this.bullet(e.x, e.y, a, 2.5); }
          this.fx.push({ k: 'ring', x: e.x, y: e.y, r: 60, t: 14, max: 14 });
        }
        if (e.st % 150 === 75) this.zone(p.x, p.y, 55, 45);
        if (e.st % 260 === 130) this.summon(e, 'wisp', 2, 5);
        break;
      case 'guanyin': { // 千手观音：多臂旋转弹幕 → 甘露落点 → 莲华双环
        e.st++;
        const cx = RW / 2 - e.x, cy = RH / 2 - 60 - e.y, cd = Math.hypot(cx, cy);
        if (cd > 3) this.moveCircle(e, (cx / cd) * 0.6, (cy / cd) * 0.6, true);
        if (e.st > 0) {
          if (e.state === 0) {
            const arms = rage ? 4 : 3, dir = e.st % 300 < 150 ? 1 : -1; e.aimA += 0.09 * dir;
            if (e.st % 8 === 0) for (let i = 0; i < arms; i++) this.bullet(e.x, e.y, e.aimA + (i * TAU) / arms, 2.9);
            if (e.st >= 220) { e.state = 1; e.st = -50; }
          } else if (e.state === 1) {
            if (e.st % 45 === 1) for (let i = 0; i < (rage ? 5 : 4); i++) this.zone(p.x + (this.rand() - 0.5) * 220, p.y + (this.rand() - 0.5) * 220, 40, 40);
            if (e.st >= 170) { e.state = 2; e.st = -40; }
          } else {
            if (e.st % 70 === 1) { this.ring(e, 18, 2.1, e.t * 0.01); this.ring(e, 18, 3.2, e.t * 0.01 + TAU / 36); }
            if (e.st >= 150) { e.state = 0; e.st = -50; }
          }
        }
        break;
      }
      case 'rulai': { // 如来：端坐不动。五指连按、金轮、佛光
        e.st++;
        const cx = RW / 2 - e.x, cy = RH / 2 - e.y, cd = Math.hypot(cx, cy);
        if (cd > 3) this.moveCircle(e, (cx / cd) * 0.5, (cy / cd) * 0.5, true);
        const c = e.st % 260;
        if (c >= 40 && c < 110 && c % 14 === 0) this.zone(p.x + p.vx * 8, p.y + p.vy * 8, 58, 36); // 五指山：一掌接一掌按在你要去的地方
        if (e.st % 100 === 50) this.ring(e, 20, 2.2, e.st * 0.013);
        if (rage && e.st % 7 === 0) for (let a = 0; a < 2; a++) this.bullet(e.x, e.y, e.st * 0.05 + a * Math.PI, 2.6);
        break;
      }
      case 'moluo': { // 魔罗：游走、花箭、幻化分身
        e.st++;
        let vx = (-dy / d) * e.dirSign, vy = (dx / d) * e.dirSign;
        if (d < 170) { vx -= dx / d; vy -= dy / d; } else if (d > 260) { vx += dx / d; vy += dy / d; }
        if (this.moveCircle(e, vx * 1.3 * k, vy * 1.3 * k, true)) e.dirSign = -e.dirSign;
        if (e.st % 76 === 0) this.fan(e, rage ? 5 : 3, 0.26, 2.9);
        if (rage && e.st % 110 === 55) this.ring(e, 12, 2.6, e.st * 0.02);
        const want = rage ? 4 : 3, have = this.enemies.filter(o => o.type === 'illusion' && !o.dead).length + this.spawnQueue.length;
        if (e.st % 300 === 120 && have < want) { // 真身和幻影一起换位置，让你分不清
          const spot = () => [70 + this.rand() * (RW - 140), 70 + this.rand() * (RH - 140)];
          this.fx.push({ k: 'boom', x: e.x, y: e.y, r: 50, t: 14, max: 14 });
          [e.x, e.y] = spot();
          for (let n = want - have; n > 0; n--) { const [x, y] = spot(); const m = this.makeEnemy('illusion', x, y); m.spawnT = 20; m.noDrop = true; this.spawnQueue.push(m); this.fx.push({ k: 'boom', x, y, r: 50, t: 14, max: 14 }); }
          this.fx.push({ k: 'boom', x: e.x, y: e.y, r: 50, t: 14, max: 14 });
        }
        break;
      }
      case 'izanami': // 伊邪那美：慢追、怨火、黄泉丑女、秽土
        e.st++;
        this.chase(e, (rage ? 0.95 : 0.7) * k);
        if (e.st % 95 === 0) this.fan(e, rage ? 5 : 3, 0.3, 2.2);
        if (e.st % 230 === 120) this.summon(e, 'mini', 3, 6);
        if (rage && e.st % 75 === 40) this.zone(p.x, p.y, 42, 34, { stay: 200 });
        break;
      case 'orochi': { // 八岐大蛇：八个头轮流吐火，隔一阵齐喷
        e.st++;
        const cx = RW / 2 - e.x, cy = 110 - e.y, cd = Math.hypot(cx, cy);
        if (cd > 3) this.moveCircle(e, (cx / cd) * 0.6, (cy / cd) * 0.6, true);
        const head = i => [e.x + (i - 3.5) * 26, e.y + 18 - Math.abs(i - 3.5) * 5], c = e.st % 300;
        if (c < 200 && c % (rage ? 18 : 20) === 0) { const [hx, hy] = head(e.cycle++ % 8); this.bullet(hx, hy, Math.atan2(p.y - hy, p.x - hx), 2.8); }
        e.windup = c > 212 && c < 250 ? 1 : 0;
        if (c === 250) {
          const a0 = Math.atan2(dy, dx);
          for (let i = 0; i < 8; i++) { const [hx, hy] = head(i), a = a0 + (i - 3.5) * 0.25; this.bullet(hx, hy, a, 2.3, 7); if (rage && i % 2) this.bullet(hx, hy, a + 0.125, 2.6); } // 齐喷：八发之间的缝拉宽；半血后只有四个头补第二发
          this.shake = Math.max(this.shake, 6);
        }
        break;
      }
      case 'gonggong': // 共工：水墙 → 蓄力 → 撞墙，天塌落石
        if (e.state === 0) {
          this.chase(e, 0.8 * k);
          if (++e.st === 45) this.bulletWall(this.ri(4), 2.1);
          if (e.st > (rage ? 85 : 115)) { e.state = 1; e.st = 0; }
        } else if (e.state === 1) {
          if (++e.st > 30) { e.vx = (dx / d) * 8; e.vy = (dy / d) * 8; e.state = 2; e.st = 0; }
        } else {
          const hit = this.moveCircle(e, e.vx * k, e.vy * k, true);
          if (hit || ++e.st > 60) {
            if (hit) {
              this.shake = Math.max(this.shake, 10); this.fx.push({ k: 'boom', x: e.x, y: e.y, r: 70, t: 14, max: 14 });
              for (let i = rage ? 9 : 6; i > 0; i--) this.zone(60 + this.rand() * (RW - 120), 60 + this.rand() * (RH - 120), 46, 38 + this.ri(20));
              this.zone(p.x, p.y, 46, 44);
            }
            e.state = 0; e.st = 0;
          }
        }
        break;
      case 'xingtian': { // 刑天：举盾逼近（几乎打不动）→ 站定抡三斧（破绽）
        const c = ++e.st % 240;
        e.guard = c < 140;
        if (e.guard) this.chase(e, (rage ? 1.5 : 1.15) * k);
        else if (c === 160 || c === 185 || c === 210) { this.fan(e, 9, 0.2, 3.2); this.shake = Math.max(this.shake, 4); }
        if (rage && c === 232) this.ring(e, 12, 2.4, this.rand() * TAU);
        break;
      }
      case 'mictlan': { // 米克特兰特库特利：骨刺十字、骨弹环、唤死者
        this.chase(e, 0.5 * k);
        const c = ++e.st % 200;
        if (c === 0 || (rage && c === 100)) {
          for (let i = 0; i < COLS; i++) this.zone((i + 0.5) * TILE, p.y, 26, 40);
          for (let j = 0; j < ROWS; j++) this.zone(p.x, (j + 0.5) * TILE, 26, 40);
        }
        if (c === 90) this.ring(e, rage ? 18 : 14, 2.5, this.rand() * TAU);
        if (c === 150 && e.cycle++ % 2 === 0) this.summon(e, 'dot', 2, 4);
        break;
      }
      case 'quetzal': // 羽蛇神：蜿蜒横飞抖羽毛 → 停下刮旋风
        e.st++;
        if (e.state === 0) {
          e.x += e.dirSign * 3.6 * k; e.y = clamp(RH / 2 + Math.sin(e.st * 0.045) * 130, 50, RH - 50);
          e.vx = e.dirSign; e.vy = Math.cos(e.st * 0.045) * 0.6;
          if (e.x < 55 || e.x > RW - 55) { e.x = clamp(e.x, 55, RW - 55); e.dirSign = -e.dirSign; e.cycle++; }
          if (e.st % (rage ? 7 : 9) === 0) { this.bullet(e.x, e.y, Math.PI / 2, 2.4); this.bullet(e.x, e.y, -Math.PI / 2, 2.4); }
          if (e.cycle >= 2) { e.state = 1; e.st = 0; e.cycle = 0; }
        } else {
          if (e.st === 20 || e.st === 50 || (rage && e.st === 80)) { this.ring(e, e.st === 80 ? 20 : 16, e.st === 80 ? 3.2 : 2.6, e.st * 0.1); this.fx.push({ k: 'ring', x: e.x, y: e.y, r: 60, t: 14, max: 14 }); }
          if (e.st > 170) { e.state = 0; e.st = 0; } // 刮完风喘口气，这是输出的时机
        }
        break;
      case 'ereshkigal': // 埃列什基伽勒：四边压来的弹墙 + 三连弹
        e.st++;
        this.chase(e, 0.45 * k);
        if (e.st % (rage ? 125 : 165) === 0) { const side = e.cycle++ % 4; this.bulletWall(side, 2.0); if (rage) this.bulletWall(side < 2 ? 2 + this.ri(2) : this.ri(2), 1.4); } // 半血后再加一堵垂直方向的慢墙
        if (e.st % 70 === 35) this.fan(e, 3, 0.18, 3.4);
        break;
      case 'tiamat': { // 提亚马特：盘在中央，咸水螺旋、潮涌、生怪物
        const cx = RW / 2 - e.x, cy = RH / 2 - e.y, cd = Math.hypot(cx, cy), c = ++e.st % 420;
        if (cd > 3) this.moveCircle(e, (cx / cd) * 0.5, (cy / cd) * 0.5, true);
        if (c < 160 && c % 5 === 0) { e.aimA += 0.13; const arms = rage ? 3 : 2; for (let i = 0; i < arms; i++) this.bullet(e.x, e.y, e.aimA + (i * TAU) / arms, 2.7); }
        if (c >= 200 && c < 360 && c % 40 === 0) { for (let i = 0; i < 4; i++) this.zone(p.x + (this.rand() - 0.5) * 240, p.y + (this.rand() - 0.5) * 240, 44, 40); this.zone(p.x, p.y, 44, 44); }
        if (c === 380) this.summon(e, this.rand() < 0.5 ? 'blob' : 'gnat', 2, 3);
        break;
      }
      case 'nyx': { // 倪克斯：隐入黑暗 → 别处现身炸星弹；落星
        e.st++;
        if (e.tele > 0) {
          if (--e.tele === 0) { e.x = e.tx; e.y = e.ty; this.ring(e, rage ? 16 : 12, 2.8, this.rand() * TAU); this.fan(e, 3, 0.2, 4); this.fx.push({ k: 'boom', x: e.x, y: e.y, r: 60, t: 14, max: 14 }); e.cd = 45; }
          break;
        }
        if (e.cd > 0) e.cd--;
        else {
          let vx = (-dy / d) * e.dirSign, vy = (dx / d) * e.dirSign;
          if (d < 170) { vx -= dx / d; vy -= dy / d; }
          if (this.moveCircle(e, vx * k, vy * k, true)) e.dirSign = -e.dirSign;
        }
        if (e.st % (rage ? 130 : 170) === 0) {
          for (let i = 0; i < 20; i++) { e.tx = 70 + this.rand() * (RW - 140); e.ty = 70 + this.rand() * (RH - 140); if (Math.hypot(e.tx - p.x, e.ty - p.y) > 170) break; }
          e.tele = 26;
        }
        if (e.st % 200 === 100) { for (let i = rage ? 9 : 6; i > 0; i--) this.zone(60 + this.rand() * (RW - 120), 60 + this.rand() * (RH - 120), 40, 45); this.zone(p.x, p.y, 40, 48); }
        break;
      }
      case 'pangu': { // 盘古：开天（直线裂口）→ 辟地（一圈圈震波）→ 身化万物
        const f = e.hp / e.maxHp, ph = f > 0.66 ? 1 : f > 0.33 ? 2 : 3, inRoom = (x, y) => x > 20 && y > 20 && x < RW - 20 && y < RH - 20;
        if (e.ph !== ph) { if (e.ph) { this.fx.push({ k: 'text', x: e.x, y: e.y - 60, text: ph === 2 ? '辟地' : '身化万物', t: 90, max: 90 }); this.shake = 14; e.st = 0; } e.ph = ph; }
        e.st++;
        this.chase(e, (0.4 + ph * 0.13) * k);
        if (e.st % (ph === 3 ? 100 : 130) === 60) { // 开天
          for (let i = 1; i <= 11; i++) { const x = e.x + (dx / d) * i * 62, y = e.y + (dy / d) * i * 62; if (inRoom(x, y)) this.zone(x, y, 34, 34 + i * 2); }
          if (ph === 1) this.fan(e, 5, 0.3, 2.8);
        }
        if (ph >= 2 && e.st % 150 === 0) { // 辟地
          for (const [R, n, t] of [[95, 8, 34], [190, 13, 50], [285, 18, 66]]) for (let i = 0; i < n; i++) { const a = (i * TAU) / n + R, x = e.x + Math.cos(a) * R, y = e.y + Math.sin(a) * R; if (inRoom(x, y)) this.zone(x, y, 32, t); }
          this.shake = Math.max(this.shake, 8);
        }
        if (ph === 2 && e.st % 150 === 75) this.ring(e, 12, 2.4, this.rand() * TAU);
        if (ph === 3) {
          if (e.st % 7 === 0) { e.aimA += 0.23; this.bullet(e.x, e.y, e.aimA, 2.5); this.bullet(e.x, e.y, e.aimA + Math.PI, 2.5); }
          if (e.st % 60 === 30) for (let i = 0; i < 3; i++) this.zone(60 + this.rand() * (RW - 120), 60 + this.rand() * (RH - 120), 40, 42);
        }
        break;
      }
      case 'nuwa': { // 女娲：五色石 → 抟土造人 + 蛇尾横扫 → 天漏
        const f = e.hp / e.maxHp, ph = f > 0.66 ? 1 : f > 0.33 ? 2 : 3;
        if (e.ph !== ph) { if (e.ph) { this.fx.push({ k: 'text', x: e.x, y: e.y - 60, text: ph === 2 ? '抟土造人' : '天漏了', t: 90, max: 90 }); this.shake = 12; } e.ph = ph; }
        e.st++;
        { const tx = RW / 2 + Math.cos(e.st * 0.006) * 130 - e.x, ty = RH / 2 - 40 + Math.sin(e.st * 0.01) * 50 - e.y, td = Math.hypot(tx, ty); if (td > 3) this.moveCircle(e, (tx / td) * 0.7 * k, (ty / td) * 0.7 * k, true); }
        if (e.st % 120 === 0) e.burst = ph === 3 ? 7 : 5; // 五色石：一颗接一颗
        if (e.burst > 0 && e.st % 8 === 0) { e.burst--; this.bullet(e.x, e.y, Math.atan2(dy, dx) + (this.rand() - 0.5) * 0.16, 3.6, 10); }
        if (e.st % 120 === 60) this.ring(e, 10, 2.2, this.rand() * TAU);
        if (ph >= 2) {
          if (e.st % 340 === 130) this.summon(e, 'blob', 1, 2);
          if (e.st % 320 < 60 && e.st % 3 === 0) this.bullet(e.x, e.y, e.st * 0.075, 3.3);
        }
        if (ph === 3 && e.st % 45 === 20) { for (let i = 0; i < 5; i++) this.zone(60 + this.rand() * (RW - 120), 60 + this.rand() * (RH - 120), 40, 42); this.zone(p.x, p.y, 40, 46); }
        break;
      }
      case 'cyclops': { // 波吕斐摩斯：扔石头（留在地上当掩体）→ 独眼光束横扫（穿不过石头）
        e.st++;
        if (e.state === 0) {
          this.moveCircle(e, (dx / d) * 0.7 * k, (dy / d) * 0.7 * k, true);
          if (e.st > (rage ? 70 : 100)) { e.state = e.cycle++ % 2 ? 2 : 1; e.st = 0; }
        } else if (e.state === 1) {
          if (e.st === 1) for (let n = 0; n < (rage ? 4 : 3); n++) { // 落点在你周围两格以内
            let c = clamp(((p.x / TILE) | 0) + this.ri(5) - 2, 1, COLS - 2), r = clamp(((p.y / TILE) | 0) + this.ri(5) - 2, 1, ROWS - 2);
            if (c === 7) c += this.rand() < 0.5 ? 1 : -1; if (r === 4) r += this.rand() < 0.5 ? 1 : -1;
            this.zone((c + 0.5) * TILE, (r + 0.5) * TILE, 30, 48 + n * 9, { rock: true });
          }
          if (e.st > 90) { e.state = 0; e.st = 0; }
        } else {
          const W = 50, S = rage ? 105 : 135, ox = e.x, oy = e.y - e.r * 0.3;
          if (e.st === 1) { e.aimA = Math.atan2(dy, dx); e.sweepDir = this.rand() < 0.5 ? 1 : -1; }
          if (e.st <= W) { e.windup = W - e.st + 1; e.beamA = e.aimA - 0.8 * e.sweepDir; e.beamL = 0; } // 预警：亮出起始的那条线和扫的方向
          else {
            e.windup = 0; e.beamA = e.aimA + (((e.st - W) / S) * 2 - 1) * 0.8 * e.sweepDir;
            const ux = Math.cos(e.beamA), uy = Math.sin(e.beamA); let L = 0;
            for (; L < 900; L += 6) { const x = ox + ux * L, y = oy + uy * L; if (x < 0 || y < 0 || x > RW || y > RH || this.isRock((x / TILE) | 0, (y / TILE) | 0)) break; }
            e.beamL = L;
            const along = (p.x - ox) * ux + (p.y - oy) * uy, perp = Math.abs((p.x - ox) * uy - (p.y - oy) * ux);
            if (along > 0 && along < L && perp < 9 + p.r * 0.5) this.hurtPlayer(1, null);
          }
          if (e.st > W + S) { e.state = 0; e.st = 0; e.beamL = 0; }
        }
        break;
      }
      case 'nidhogg': { // 尼德霍格：钻地追人（打不到）→ 鼓包预警 → 破土，四周炸地刺 → 露头一阵，甩头咬一口 → 再钻下去
        e.st++;
        if (e.state === 0) {
          e.under = true;
          this.moveCircle(e, (dx / d) * (rage ? 2.3 : 1.9) * k, (dy / d) * (rage ? 2.3 : 1.9) * k, true);
          if (e.st > (rage ? 75 : 105) || (d < 26 && e.st > 45)) { e.state = 1; e.st = 0; this.zone(e.x, e.y, 48, 32); }
        } else if (e.state === 1) {
          if (e.st >= 32) {
            e.under = false; e.state = 2; e.st = 0; this.shake = Math.max(this.shake, 8); this.sfx.push('boom');
            const n = rage ? 8 : 4; for (let i = 0; i < n; i++) { const a = (i * TAU) / n + (rage ? 0 : Math.PI / 4); this.zone(e.x + Math.cos(a) * 96, e.y + Math.sin(a) * 96, 36, 36); }
          }
        } else {
          if (e.st === 60 || (rage && e.st === 110)) { e.windup = 24; e.aimA = Math.atan2(dy, dx); }
          if (e.windup > 0) { if (--e.windup === 0) { e.vx = Math.cos(e.aimA) * 6; e.vy = Math.sin(e.aimA) * 6; e.lunge = 16; } }
          else if (e.lunge > 0) { e.lunge--; this.moveCircle(e, e.vx * k, e.vy * k, true); }
          if (e.st > (rage ? 150 : 170)) { e.state = 0; e.st = 0; e.lunge = 0; this.fx.push({ k: 'splat', x: e.x, y: e.y, r: 34, t: 24, max: 24, stone: true }); }
        }
        break;
      }
      case 'xirang': { // 息壤：满屋弹跳，大的和中的隔一阵砸地；打碎了裂成两团（见 splitXirang）
        e.st++;
        if (!e.vx && !e.vy) { const a = this.rand() * TAU; e.vx = Math.cos(a); e.vy = Math.sin(a); }
        if (e.gen < 2 && e.st % (e.gen ? 160 : 130) === 0) { e.slam = 42; this.zone(e.x, e.y, e.gen ? 54 : 80, 42); }
        if (e.slam > 0) e.slam--;
        else { const sp = [1.5, 2.0, 2.5][e.gen] * k, hit = this.moveCircle(e, e.vx * sp, e.vy * sp, true); if (hit & 1) e.vx = -e.vx; if (hit & 2) e.vy = -e.vy; }
        break;
      }
      case 'rahu': { // 罗睺：宝珠绕身当盾 → 宝珠发亮 → 甩出去再收回来（这时没有遮挡）
        e.st++;
        const N = rage ? 7 : 5, C = 520, c = e.st % C; let R = 54;
        if (!e.orbs || e.orbs.length !== N) e.orbs = Array.from({ length: N }, () => ({ x: e.x, y: e.y }));
        e.orbA = e.orbA || 0;
        if (c < 250) { R = 54 + Math.sin(e.st * 0.05) * 7; e.orbA += 0.05; e.exposed = false; e.windup = 0; this.moveCircle(e, (dx / d) * 0.9 * k, (dy / d) * 0.9 * k, true); }
        else if (c < 290) { e.windup = 290 - c; e.orbA += 0.02; }
        else { const u = (c - 290) / (C - 290); e.windup = 0; e.exposed = true; R = 54 + Math.sin(u * Math.PI) * 225; e.orbA += (rage && u > 0.5 ? -1 : 1) * 0.007; }
        e.orbR = R;
        e.orbs.forEach((o, i) => { const a = e.orbA + (i * TAU) / N; o.x = e.x + Math.cos(a) * R; o.y = e.y + Math.sin(a) * R; if (!e.spawnT && Math.hypot(o.x - p.x, o.y - p.y) < 12 + p.r * 0.6) this.hurtPlayer(1, null); });
        break;
      }
      case 'taotie': { // 饕餮：猛吸（拽你、吞火花）→ 把吞的喷还给你 → 撑得动不了、伤害加倍
        e.st++;
        if (e.state === 0) {
          e.inhale = false; e.weak = false;
          this.moveCircle(e, (dx / d) * 0.45 * k, (dy / d) * 0.45 * k, true);
          if (rage && e.st === 50) this.zone(p.x, p.y, 46, 42);
          if (e.st > 100) { e.state = 1; e.st = 0; e.windup = 26; }
        } else if (e.state === 1) {
          if (e.windup > 0) { e.windup--; break; } // 张嘴的前摇
          e.inhale = true;
          const f = (rage ? 1.7 : 1.4) * (1 + Math.max(0, 1 - d / 220) * 0.4);
          if (d > e.r + 6) this.moveCircle(p, (-dx / d) * f, (-dy / d) * f, this.stats.flying);
          for (const b of this.shots) { const bx = e.x - b.x, by = e.y - b.y, bd = Math.hypot(bx, by) || 1; b.vx += (bx / bd) * 0.5; b.vy += (by / bd) * 0.5; } // 火花也被吸过去
          if (e.st > (rage ? 170 : 150)) { e.state = 2; e.st = 0; e.inhale = false; e.spit = e.belly || 0; e.belly = 0; e.push = 14; this.shake = Math.max(this.shake, 7); this.fx.push({ k: 'ring', x: e.x, y: e.y, r: 120, t: 18, max: 18 }); }
        } else if (e.state === 2) {
          if (e.push > 0) { e.push--; this.moveCircle(p, (dx / d) * 3.2, (dy / d) * 3.2, this.stats.flying); } // 一口气把你喷开
          if (e.spit > 0 && e.st % 4 === 0) { e.spit--; this.bullet(e.x, e.y, Math.atan2(dy, dx) + (this.rand() - 0.5) * 1.1, 2.5 + this.rand() * 0.7); }
          if (e.spit <= 0 && e.st > 22) { e.state = 3; e.st = 0; }
        } else { e.weak = true; if (e.st > (rage ? 105 : 135)) { e.state = 0; e.st = 0; e.weak = false; } }
        break;
      }
      case 'wuzishu': {
        const f = e.hp / e.maxHp, ph = f > 0.66 ? 1 : f > 0.33 ? 2 : 3;
        e.phase = ph; e.st++;
        if (e.tele > 0) {
          if (--e.tele === 0) { e.x = e.tx; e.y = e.ty; this.ring(e, 16, 3, 0); this.fx.push({ k: 'boom', x: e.x, y: e.y, r: 70, t: 14, max: 14 }); }
          break;
        }
        const sp = [0.8, 1.0, 1.3][ph - 1] * k;
        this.moveCircle(e, (dx / d) * sp, (dy / d) * sp, true);
        if (ph === 1) {
          if (e.st % 70 === 0) this.ring(e, 14, 2.6, e.st * 0.02);
          if (e.st % 70 === 35) this.fan(e, 5, 0.2, 3.4);
        } else {
          if (e.st % (ph === 2 ? 200 : 150) === 0) {
            for (let i = 0; i < 20; i++) {
              e.tx = 70 + this.rand() * (RW - 140); e.ty = 70 + this.rand() * (RH - 140);
              if (Math.hypot(e.tx - p.x, e.ty - p.y) > 170) break;
            }
            e.tele = 32;
          }
          if (e.st % (ph === 2 ? 9 : 6) === 0) for (let a = 0; a < ph; a++) this.bullet(e.x, e.y, e.st * 0.07 + (a * TAU) / ph, 2.7);
          if (e.st % 300 === 150) this.summon(e, 'dot', 2, 6);
          if (ph === 3 && e.st % 90 === 45) this.fan(e, 5, 0.22, 3.6);
        }
        break;
      }
    }
  }

  updateBullets() {
    const p = this.player, s = this.stats, out = [];
    if (this.freeze > 0) return;
    for (const b of this.bullets) {
      b.x += b.vx; b.y += b.vy; b.life--;
      if (b.bounce > 0) { // 会反弹的大弹（凯布利的日轮）
        if (b.x < b.r || b.x > RW - b.r) { b.vx = -b.vx; b.x = clamp(b.x, b.r, RW - b.r); b.bounce--; }
        if (b.y < b.r || b.y > RH - b.r) { b.vy = -b.vy; b.y = clamp(b.y, b.r, RH - b.r); b.bounce--; }
      }
      if (b.life <= 0 || b.x < 0 || b.y < 0 || b.x > RW || b.y > RH) continue;
      if (this.isRock(Math.floor(b.x / TILE), Math.floor(b.y / TILE))) continue;
      let blocked = false;
      for (let k = 0; k < s.orbit; k++) {
        const a = p.orbitA + (k * TAU) / s.orbit;
        if (Math.hypot(b.x - (p.x + Math.cos(a) * 48), b.y - (p.y + Math.sin(a) * 48)) < b.r + 11) { blocked = true; break; }
      }
      if (!blocked && s.lamp && Math.hypot(b.x - (p.x + Math.cos(p.lampA) * 58), b.y - (p.y + Math.sin(p.lampA) * 58)) < b.r + 30) blocked = true; // 孤灯
      if (blocked) continue;
      if (Math.hypot(b.x - p.x, b.y - p.y) < b.r + p.r * 0.7) {
        if (s.reflect && p.iframes <= 0 && this.rand() < 0.3 * s.reflect) { // 明镜
          this.shots.push({ x: b.x, y: b.y, vx: -b.vx * 1.8, vy: -b.vy * 1.8, r: 6, dmg: this.playerDmg() * 1.5, life: 70, maxLife: 70, pierce: 0, bounce: 0, hit: [], child: true, gold: true });
          this.fx.push({ k: 'text', x: p.x, y: p.y - 20, text: '镜', t: 30, max: 30 });
        } else this.hurtPlayer(1, null);
        continue;
      }
      out.push(b);
    }
    this.bullets = out;
  }

  decal(x, y, r, kind) { if (this.decals.length < 300) this.decals.push({ x, y, r, kind }); }

  spawnPickup(type, x, y, scatter = 3, extra) {
    let a = this.rand() * TAU; const sp = this.rand() * scatter;
    x = clamp(x, 12, RW - 12); y = clamp(y, 12, RH - 12);
    // 掉落物有体积：不能生在石头或祭坛、托钵僧这类实体里面。出生点被占了就挪到它朝着你的那一侧，并朝外弹开
    const c = (x / TILE) | 0, r = (y / TILE) | 0;
    if (this.isRock(c, r)) {
      const p = this.player, cx = (c + 0.5) * TILE, cy = (r + 0.5) * TILE;
      let best = null, bd = Infinity;
      for (const [dx, dy] of D4) { // 四个邻格里挑一个空的、离你最近的
        if (this.isRock(c + dx, r + dy) || c + dx < 0 || r + dy < 0 || c + dx >= COLS || r + dy >= ROWS) continue;
        const d = Math.hypot(cx + dx * TILE - p.x, cy + dy * TILE - p.y);
        if (d < bd) { bd = d; best = [dx, dy]; }
      }
      if (best) { x = cx + best[0] * (TILE / 2 + 11) + best[1] * (this.rand() - 0.5) * 30; y = cy + best[1] * (TILE / 2 + 11) + best[0] * (this.rand() - 0.5) * 30; a = Math.atan2(best[1], best[0]) + (this.rand() - 0.5) * 1.2; }
    }
    this.room.pickups.push({ type, x: clamp(x, 12, RW - 12), y: clamp(y, 12, RH - 12), r: 9,
      vx: Math.cos(a) * Math.max(sp, 0.6), vy: Math.sin(a) * Math.max(sp, 0.6), born: this.tick, ...extra });
  }

  // 清房奖励
  dropLoot(x, y) {
    const none = Math.max(0.05, 0.22 - 0.04 * this.stats.luck), r = this.rand();
    if (r < none) return;
    const t = (r - none) / (1 - none);
    if (t < 0.32) {
      for (let n = 1 + this.ri(3); n > 0; n--) this.spawnPickup('coin', x, y);
      if (this.rand() < 0.08) this.spawnPickup('coin5', x, y);
    } else if (t < 0.45) this.spawnPickup(this.rand() < 0.4 ? 'heart' : 'half', x, y, 0);
    else if (t < 0.54) this.spawnPickup('ink', x, y, 0); // 魂心
    else if (t < 0.66) this.spawnPickup('key', x, y, 0);
    else if (t < 0.76) this.spawnPickup('bomb', x, y, 0);
    else if (t < 0.87) this.spawnConsumable(x, y, 0);
    else if (t < 0.94) this.spawnPickup('chest', x, y, 0);
    else this.spawnPickup('lchest', x, y, 0);
  }

  openChest(pk) {
    const locked = pk.type === 'lchest';
    this.fx.push({ k: 'boom', x: pk.x, y: pk.y, r: 26, t: 10, max: 10 });
    if (locked && this.rand() < 0.35) { this.room.pedestals.push({ x: pk.x, y: pk.y, item: this.rollItem(), born: this.tick }); return; }
    const table = ['coin', 'coin', 'coin', 'coin', 'half', 'key', 'bomb', 'ink'];
    for (let n = locked ? 5 + this.ri(3) : 2 + this.ri(3); n > 0; n--) this.spawnPickup(this.pick(table), pk.x, pk.y, 4.5);
    if (locked) this.spawnPickup('coin5', pk.x, pk.y, 4.5);
    if (this.rand() < (locked ? 0.6 : 0.3)) this.spawnConsumable(pk.x, pk.y, 4.5);
  }

  // 打碎一格障碍：石块、陶罐、交互物都走这里
  breakTile(i) {
    const room = this.room;
    if (!room.rocks.delete(i)) return;
    this.flowTick = -1;
    const x = (i % COLS + 0.5) * TILE, y = (((i / COLS) | 0) + 0.5) * TILE, pr = room.props.get(i);
    this.fx.push({ k: 'splat', x, y, r: 30, t: 24, max: 24, stone: true });
    if (pr) {
      room.props.delete(i);
      if (pr.kind === 'pot') { if (this.rand() < 0.22 + 0.03 * this.stats.luck) this.spawnPickup(this.pick(['coin', 'coin', 'coin', 'half', 'key', 'bomb', 'ink']), x, y, 2); }
      else if (pr.kind === 'slot' || pr.kind === 'box' || pr.kind === 'altar') for (let n = 2 + this.ri(3); n > 0; n--) this.spawnPickup('coin', x, y, 3);
      else for (let n = 2; n > 0; n--) this.spawnPickup(this.pick(['coin', 'half', 'key']), x, y, 3); // 把人炸了，掉点他身上的东西
    }
    if (room.marked.delete(i)) { this.spawnPickup(this.rand() < 0.5 ? 'chest' : 'key', x, y, 1); this.spawnPickup('coin', x, y, 3); }
  }

  // 爆炸对场地的影响：炸碎范围内的障碍；炸在有夹层的那面墙上，就把墙炸开
  blastTiles(x, y, R, walls) {
    for (const i of [...this.room.rocks]) {
      if (Math.hypot((i % COLS + 0.5) * TILE - x, (((i / COLS) | 0) + 0.5) * TILE - y) < R) this.breakTile(i);
    }
    if (!walls) return;
    for (const [dir, [dx, dy]] of Object.entries(DIRS)) {
      const nb = this.rooms.get((this.room.x + dx) + ',' + (this.room.y + dy));
      if (!nb || !nb.hidden || nb.revealed || Math.hypot(DOOR_POS[dir][0] - x, DOOR_POS[dir][1] - y) > 105) continue;
      nb.revealed = true; this.shake = 16;
      this.fx.push({ k: 'boom', x: DOOR_POS[dir][0], y: DOOR_POS[dir][1], r: 70, t: 20, max: 20, big: true });
      this.banner = { title: '密室', desc: '墙后面是空的——炸出了一间密室', t: 220 };
    }
  }

  // 顶着交互物走时触发一次
  interact(i, pr, x, y) {
    const p = this.player, room = this.room, R = () => this.rand();
    const say = text => this.fx.push({ k: 'text', x, y: y - 30, text, t: 45, max: 45 });
    const gift = pool => { // 道具放在玩家这一侧，要走开再回来才会捡，免得没看介绍就拿了
      const d = Math.hypot(p.x - x, p.y - y) || 1;
      let gx = clamp(x + ((p.x - x) / d) * 56, 30, RW - 30), gy = clamp(y + ((p.y - y) / d) * 56, 30, RH - 30);
      if (this.isRock((gx / TILE) | 0, (gy / TILE) | 0)) { gx = p.x; gy = p.y; } // 那个位置正好是石头：就放在你脚下，免得道具卡在石头里拿不到
      room.pedestals.push({ x: gx, y: gy, item: this.rollItem(pool), born: this.tick, wait: true });
    };
    const leave = text => { say(text); room.rocks.delete(i); room.props.delete(i); this.flowTick = -1; this.fx.push({ k: 'boom', x, y, r: 34, t: 14, max: 14 }); };
    // 动画反馈：付出去的东西从你身上飞向它（paid），它自己弹一下；付不起时它摇摇头（nope）
    const paid = (what, n = 1) => { pr.useT = this.tick; this.fx.push({ k: 'pay', what, n, x: p.x, y: p.y - 8, x2: x, y2: y - 6, t: 20 + n * 3, max: 20 + n * 3 }); this.sfx.push(what === 'blood' ? 'bleed' : 'pay'); };
    const nope = text => { say(text); pr.nopeT = this.tick; this.sfx.push('nope'); return false; };
    const had = room.pickups.length + room.pedestals.length;
    const needCoin = () => { if (p.coins > 0) { p.coins--; paid('coin'); return true; } return nope('没钱'); };
    // 献血：先扣红心（可以扣光），再扣魂心；两样加起来留半颗。护盾不能代付——献血就得真流血。自己献的血不算受伤，不影响暗门概率
    const needBlood = () => {
      if (p.hp + p.armor <= 1) return nope('心不够'); // 红心魂心加起来得给自己留半颗
      const soul = p.hp <= 0;
      if (p.hp > 0) p.hp--; else p.armor--; // 先扣红心，红心可以扣光；扣光了再扣魂心
      paid(soul ? 'soul' : 'blood'); this.fx.push({ k: 'hit', x: p.x, y: p.y, r: p.r + 2, a: 0, t: 10, max: 10, red: true });
      this.shake = Math.max(this.shake, 4); return true;
      say('心不够'); return false;
    };
    const bloodMult = (this.stats.bloodlust ? 2 : 1) * (this.stats.glass ? 2 : 1); // 迦梨之舌、酒神狂：献血的回报翻倍
    switch (pr.kind) {
      case 'beggar':
        if (!needCoin()) break;
        if (R() < 0.08 + 0.025 * pr.paid++ + (this.stats.discount ? 0.08 : 0)) { gift('main'); leave('多谢'); }
        else if (R() < 0.3) this.spawnPickup(this.pick(['half', 'half', 'key', 'bomb', 'ink']), x, y, 3);
        break;
      case 'smith':
        if (p.keys <= 0) { nope('没钥匙'); break; }
        p.keys--; paid('key');
        if (R() < 0.22 + 0.12 * pr.paid++) { gift('main'); leave('拿去'); }
        else if (R() < 0.5) this.spawnPickup('chest', x, y, 3);
        break;
      case 'ghoul':
        if (!needBlood()) break;
        pr.paid += bloodMult;
        if (R() < 0.15 + 0.06 * (pr.paid - 1)) { gift('dark'); leave('……饱了'); }
        else if (R() < 0.5 * bloodMult) this.spawnPickup('ink', x, y, 3);
        break;
      case 'slot': {
        if (!needCoin()) break;
        const r = R();
        if (r < 0.03 + 0.01 * Math.max(0, this.stats.luck)) { gift('main'); leave('大吉'); } // 幸运越高越容易中头奖
        else if (r < 0.18) this.spawnPickup(R() < 0.25 ? 'ink' : R() < 0.4 ? 'heart' : 'half', x, y, 3);
        else if (r < 0.30) this.spawnPickup('key', x, y, 3);
        else if (r < 0.42) this.spawnPickup('bomb', x, y, 3);
        else if (r < 0.56) for (let n = 2 + this.ri(2); n > 0; n--) this.spawnPickup('coin', x, y, 3);
        else if (r < 0.59) this.spawnPickup('coin5', x, y, 3);
        else if (r < 0.69) this.spawnConsumable(x, y, 3);
        else say('落空');
        break;
      }
      case 'altar':
        if (!needBlood()) break;
        for (let n = (1 + this.ri(3)) * bloodMult; n > 0; n--) this.spawnPickup('coin', x, y, 3);
        // 献够四次以后，每献一次都有可能把祭坛献碎（越献越容易）：碎出血晶或祭刀。已经带着祭刀就只出血晶
        if (++pr.paid >= 4 && R() < 0.25 + 0.1 * (pr.paid - 4)) {
          const id = p.active === 'jidao' || R() < 0.5 ? 'xuejing' : 'jidao', d = Math.hypot(p.x - x, p.y - y) || 1;
          let gx = clamp(x + ((p.x - x) / d) * 56, 30, RW - 30), gy = clamp(y + ((p.y - y) / d) * 56, 30, RH - 30);
          if (this.isRock((gx / TILE) | 0, (gy / TILE) | 0)) { gx = p.x; gy = p.y; }
          room.pedestals.push({ x: gx, y: gy, item: id, born: this.tick, wait: true });
          this.shake = Math.max(this.shake, 10); this.sfx.push('boom');
          leave('祭坛碎了');
        }
        break;
      case 'lock': // 锁闸：一把钥匙，闸就开了
        if (p.keys <= 0) { nope('要 1 把钥匙'); break; }
        p.keys--; paid('key');
        room.rocks.delete(i); room.props.delete(i); this.flowTick = -1;
        this.fx.push({ k: 'splat', x, y, r: 26, t: 24, max: 24, stone: true }, { k: 'cheer', kind: 'lock', x, y: y - 8, t: 40, max: 40 }); this.sfx.push('door');
        break;
      case 'censer': {
        if (p.coins < 3) { nope('要 3 枚银币'); break; }
        p.coins -= 3; paid('coin', 3); this.fx.push({ k: 'cheer', kind: 'censer', x, y: y - 8, t: 46, max: 46 });
        const pool = BLESSINGS.filter(b => b !== p.bless);
        p.bless = this.pick(pool); this.recalc();
        if (p.bless.shield) p.shield = Math.max(p.shield, this.stats.shield);
        this.banner = { title: '祈福 · ' + p.bless.name, desc: p.bless.desc + '（只在这一层有效）', t: 220 };
        break;
      }
      case 'box':
        if (!needCoin()) break;
        if (++p.donated % 10 === 0) { p.luckBonus++; this.recalc(); this.banner = { title: '奉纳', desc: '奉纳箱满了一轮：幸运 +1', t: 200 }; this.fx.push({ k: 'cheer', kind: 'box', x, y: y - 8, t: 46, max: 46 }); }
        else say(`${p.donated % 10}/10`);
        break;
    }
    // 有回报（掉了东西、给了道具）：它身上迸出一圈星光；付了却什么都没换到：冒一小股烟
    if (pr.useT === this.tick && pr.kind !== 'censer' && pr.kind !== 'box' && pr.kind !== 'lock') {
      if (room.pickups.length + room.pedestals.length > had) this.fx.push({ k: 'cheer', kind: pr.kind, x, y: y - 8, t: 40, max: 40 });
      else if (room.props.has(i)) this.fx.push({ k: 'dud', x, y: y - 14, t: 30, max: 30 });
    }
  }

  // 祭刀：随身献血。规则和血祭坛一样——先扣红心，红心扣光了扣魂心，两样加起来留半颗；自己献的血不算受伤
  bleedForCoins() {
    const p = this.player;
    if (p.hp + p.armor <= 1) { this.fx.push({ k: 'text', x: p.x, y: p.y - 24, text: '心不够', t: 45, max: 45 }); return false; }
    const soul = p.hp <= 0;
    if (p.hp > 0) p.hp--; else p.armor--;
    const mult = (this.stats.bloodlust ? 2 : 1) * (this.stats.glass ? 2 : 1);
    for (let n = (1 + this.ri(3)) * mult; n > 0; n--) this.spawnPickup('coin', p.x, p.y - 4, 4);
    this.fx.push({ k: 'hit', x: p.x, y: p.y, r: p.r + 2, a: 0, t: 10, max: 10, red: true }, { k: 'cheer', kind: soul ? 'ghoul' : 'altar', x: p.x, y: p.y - 10, t: 34, max: 34 });
    this.shake = Math.max(this.shake, 4); this.sfx.push('bleed');
    return true;
  }

  // 预警圈：倒数结束时炸一下，站在里面就受伤；带 stay 的会留下一片火
  zone(x, y, r, t, extra) { this.zones.push({ x: clamp(x, 10, RW - 10), y: clamp(y, 10, RH - 10), r, t, max: t, ...extra }); }
  updateZones() {
    if (!this.zones.length || this.freeze > 0) return;
    const p = this.player;
    for (const z of this.zones) {
      z.t--;
      const d = Math.hypot(p.x - z.x, p.y - z.y);
      if (z.fire) { if (d < z.r * 0.85) this.hurtPlayer(1, null); }
      else if (z.t <= 0) {
        this.fx.push({ k: 'boom', x: z.x, y: z.y, r: z.r, t: 14, max: 14 }); this.shake = Math.max(this.shake, 3);
        if (d < z.r + p.r * 0.4) this.hurtPlayer(1, null);
        if (z.rock) this.dropRock(z);
        if (z.stay) { z.fire = true; z.t = z.stay; z.max = z.stay; z.r *= 0.7; }
      }
    }
    this.zones = this.zones.filter(z => z.t > 0);
  }

  updateBombs() {
    if (!this.bombs.length) return;
    for (const b of this.bombs) if (--b.t <= 0) this.explodeBomb(b);
    this.bombs = this.bombs.filter(b => b.t > 0);
  }

  explodeBomb(b) {
    const R = 95, p = this.player;
    this.fx.push({ k: 'boom', x: b.x, y: b.y, r: R, t: 18, max: 18, big: true });
    this.shake = 14; this.decal(b.x, b.y, 64, 1); this.sfx.push('boom');
    for (const e of this.enemies) if (!e.dead && Math.hypot(e.x - b.x, e.y - b.y) < R + e.r) this.damageEnemy(e, 60);
    if (Math.hypot(p.x - b.x, p.y - b.y) < 80) this.hurtPlayer(2, null);
    this.blastTiles(b.x, b.y, 88, true);
    this.bullets = this.bullets.filter(q => Math.hypot(q.x - b.x, q.y - b.y) > R);
  }

  updateRoom() {
    const room = this.room, p = this.player, s = this.stats, i = this.input;
    if (this.state !== 'play') return;
    if (!room.cleared && this.enemies.length === 0) {
      room.cleared = true;
      p.bonusDmg += s.roomDmg;
      if (p.active && p.charge < ITEM_MAP[p.active].charge) p.charge++;
      if (s.egg && p.bugs < 5) p.bugs++;
      if (s.piggy) p.coins = Math.min(99, p.coins + s.piggy);
      if (s.youth && p.hp < p.maxHp) p.hp++;
      if (s.fleece && (p.fleeceN = (p.fleeceN || 0) + 1) % 3 === 0 && this.addSoul(2)) this.fx.push({ k: 'text', x: p.x, y: p.y - 24, text: '金羊毛', t: 50, max: 50 });
      if (s.ark && !p.roomHurt) { p.bonusDmg += 0.15; this.fx.push({ k: 'text', x: p.x, y: p.y - 38, text: '约柜 +0.15', t: 50, max: 50 }); }
      if (s.lotus && !p.roomHurt && p.hp < p.maxHp) { p.hp++; this.fx.push({ k: 'text', x: p.x, y: p.y - 24, text: '莲开', t: 50, max: 50 }); }
      if (room.type === 'boss' || room.debugBoss) {
        room.pedestals.push({ x: RW / 2, y: RH / 2 - 70, item: this.rollItem(), born: this.tick });
        if (room.type === 'boss') {
          const opts = STAGES[this.floor] || [null]; // 下一层有两个去处时，开两个下行口
          room.exits = opts.map((realm, i) => ({ x: RW / 2 + (i - (opts.length - 1) / 2) * 200, y: RH / 2 + 60, realm, born: this.tick, armed: false })); // 刚开出来的下行口先不生效，见 updateRoom 里的说明
          room.trapdoor = room.exits[0];
          for (let n = 3 + this.ri(3); n > 0; n--) this.spawnPickup('coin', RW / 2, RH / 2, 5);
          this.spawnPickup('heart', RW / 2, RH / 2, 5);
          this.rollSecret(room);
        }
        room.debugBoss = false;
        this.bullets = []; this.zones = [];
      } else if (room.mini) { this.spawnPickup(this.rand() < 0.3 ? 'lchest' : 'chest', RW / 2, RH / 2, 0); this.spawnPickup('heart', RW / 2 - 40, RH / 2, 2); for (let n = 2 + this.ri(3); n > 0; n--) this.spawnPickup('coin', RW / 2 + 40, RH / 2, 4); this.bullets = []; this.zones = []; } // 打赢残魂：一只宝箱、一颗心、几枚银币
      else this.dropLoot(RW / 2, RH / 2);
    }
    // 掉落物之间互相挤开，不叠成一堆（挤的时候照样被石头和实体挡住）
    for (let a = 0; a < room.pickups.length; a++) for (let b = a + 1; b < room.pickups.length; b++) {
      const A = room.pickups[a], B = room.pickups[b], dx = B.x - A.x, dy = B.y - A.y, d = Math.hypot(dx, dy), min = A.r + B.r + 2;
      if (d >= min) continue;
      const ux = d > 0.01 ? dx / d : Math.cos(a * 2.4 + b), uy = d > 0.01 ? dy / d : Math.sin(a * 2.4 + b), push = Math.min(1.5, (min - d) / 2);
      this.moveCircle(A, -ux * push, -uy * push, false); this.moveCircle(B, ux * push, uy * push, false);
    }
    // 掉落物：滑动、拾取
    for (const pk of room.pickups) {
      if (pk.vx || pk.vy) {
        this.moveCircle(pk, pk.vx, pk.vy, false);
        pk.vx *= 0.88; pk.vy *= 0.88;
        if (Math.abs(pk.vx) + Math.abs(pk.vy) < 0.08) pk.vx = pk.vy = 0;
      }
      const touching = Math.hypot(pk.x - p.x, pk.y - p.y) < p.r + pk.r + 3;
      if (pk.wait && !touching) pk.wait = false;
      if (this.tick - pk.born < 15 || !touching || pk.wait) continue;
      switch (pk.type) {
        case 'half': case 'heart':
          if (p.hp < p.maxHp) { p.hp = Math.min(p.maxHp, p.hp + (pk.type === 'heart' ? 2 : 1)); pk.taken = true; } break;
        case 'coin': p.coins = Math.min(99, p.coins + 1); pk.taken = true;
          if (s.greed && p.hp < p.maxHp && this.rand() < 0.06) p.hp++;
          break;
        case 'ink': if (this.addSoul(2)) pk.taken = true; break;
        case 'card': case 'pill': pk.taken = true; this.pocketSwap({ type: pk.type, id: pk.id }); break;
        case 'coin5': p.coins = Math.min(99, p.coins + 5); pk.taken = true; break;
        case 'key': p.keys = Math.min(99, p.keys + 1); pk.taken = true; break;
        case 'bomb': p.bombs = Math.min(99, p.bombs + 1); pk.taken = true; break;
        case 'chest': pk.taken = true; this.openChest(pk); break;
        case 'lchest': if (s.skeleton || p.keys > 0) { if (!s.skeleton) p.keys--; pk.taken = true; this.openChest(pk); } break;
      }
    }
    if (room.pickups.some(k => k.taken)) { this.sfx.push('pick'); room.pickups = room.pickups.filter(k => !k.taken); }
    // 尖刺
    if (!s.flying && room.spikes.size && room.spikes.has(Math.floor(p.y / TILE) * COLS + Math.floor(p.x / TILE))) this.hurtPlayer(1, null);
    // 交互物：房间清空后，顶住它触发
    if (room.cleared && room.props.size) {
      for (const [idx, pr] of [...room.props]) {
        if (pr.kind === 'pot') continue;
        if (pr.cd > 0) { pr.cd--; continue; }
        const x = (idx % COLS + 0.5) * TILE, y = (((idx / COLS) | 0) + 0.5) * TILE, dx = x - p.x, dy = y - p.y, d = Math.hypot(dx, dy) || 1;
        // 要真的贴着它、正对着它顶住约五分之一秒才算；路过、蹭到、站在旁边都不触发。连续给要一直顶着，间隔也拉长了
        // 会飞的人会直接飘过去、顶不住：悬停在它正上方也算
        const pushing = d < TILE / 2 + p.r + 3 && (((i.mx || 0) * dx + (i.my || 0) * dy) / d > 0.8 || (s.flying && d < 20 && pr.kind !== 'lock')); // 会飞的用不着开锁闸，悬在上面不会白白花掉钥匙
        pr.push = pushing ? (pr.push || 0) + 1 : 0;
        if (pr.push >= 12) { pr.push = 0; pr.cd = 30; this.interact(idx, pr, x, y); }
      }
    }
    // 商店：碰到就买
    for (const gd of room.goods) {
      const cost = this.price(gd);
      if (Math.hypot(gd.x - p.x, gd.y - p.y) >= p.r + 16 || p.coins < cost) continue;
      if (gd.kind === 'heart' && p.hp >= p.maxHp) continue;
      if (gd.kind === 'ink' && p.maxHp + p.armor >= 24) continue;
      p.coins -= cost; gd.sold = true;
      if (gd.kind === 'item') this.giveItem(gd.item, 'shop');
      else if (gd.kind === 'heart') p.hp = Math.min(p.maxHp, p.hp + 2);
      else if (gd.kind === 'key') p.keys++;
      else if (gd.kind === 'ink') this.addSoul(2);
      else if (gd.kind === 'pocket') this.pocketSwap(gd.pk);
      else p.bombs++;
      this.fx.push({ k: 'text', x: gd.x, y: gd.y - 30, text: '-' + cost, t: 45, max: 45 });
    }
    if (room.goods.some(k => k.sold)) room.goods = room.goods.filter(k => !k.sold);
    for (const pd of room.pedestals) {
      const near = Math.hypot(pd.x - p.x, pd.y - p.y) < p.r + 16;
      if (pd.wait) { if (!near) pd.wait = false; continue; }
      if (pd.taken || this.tick - (pd.born || 0) <= 20 || !near) continue;
      if (pd.cost) { // 禁室：拿心之容器换
        if (!this.payHearts(pd.cost)) { if (this.tick % 50 === 0) this.fx.push({ k: 'text', x: pd.x, y: pd.y - 40, text: '心不够', t: 45, max: 45 }); continue; }
        p.deals++; this.shake = 8;
      }
      pd.taken = true; this.giveItem(pd.item, pd.cost ? 'deal' : 'free');
      if (pd.group) for (const o of room.pedestals) if (o !== pd && o.group === pd.group) { o.taken = true; this.fx.push({ k: 'boom', x: o.x, y: o.y - 10, r: 36, t: 14, max: 14 }); } // 净室：二选一
    }
    if (room.pedestals.some(k => k.taken)) room.pedestals = room.pedestals.filter(k => !k.taken);
    if (!room.cleared) return;
    // 下行口防误入：刚出现的一秒内不生效；而且得等你人离开过它（走出一个身位以外），再踩上去才算。
    // 这样 Boss 死的时候你正好站在口子上，也不会被直接带去下一层
    for (const ex of room.exits || []) {
      const d = Math.hypot(ex.x - p.x, ex.y - p.y);
      if (ex.armed === false) { if (this.tick - ex.born >= 60 && d > 46) ex.armed = true; continue; }
      if (d < 22) { this.nextFloor(ex.realm); return; }
    }
    if (p.doorLock > 0) return;
    for (const [dir, nb] of Object.entries(this.neighbors(room))) {
      const [dx, dy] = DOOR_POS[dir], [ux, uy] = DIRS[dir];
      // 必须贴着墙、正对门口、并且往门的方向推，才算进门
      const along = Math.abs((p.x - dx) * ux + (p.y - dy) * uy), perp = Math.abs((p.x - dx) * uy + (p.y - dy) * ux);
      if (along <= p.r + 3 && perp < 24 && (i.mx || 0) * ux + (i.my || 0) * uy > 0.3) {
        if (nb.locked) {
          if (p.keys <= 0) {
            if (this.tick % 50 === 0) this.fx.push({ k: 'text', x: p.x, y: p.y - 24, text: '需要钥匙', t: 45, max: 45 });
            continue;
          }
          p.keys--; nb.locked = false;
        }
        this.enterRoom(nb, dir); return;
      }
    }
  }

  // ---------- 调试 / 自玩用 ----------
  debugBoss(id) {
    this.enemies = []; this.bullets = []; this.spawnQueue = [];
    this.room.rocks = new Set(); this.room.props = new Map(); this.room.spikes = new Set(); this.room.cleared = false; this.room.debugBoss = true;
    this.player.x = RW / 2; this.player.y = RH - 40;
    return this.spawnBoss(id);
  }

  debugSecret(type) {
    const boss = [...this.rooms.values()].find(r => r.type === 'boss');
    const room = this.rollSecret(boss, type);
    if (room) this.enterRoom(room, null);
    return !!room;
  }

  killAll() { for (const e of this.enemies) this.damageEnemy(e, 1e9); }

  gotoRoom(type) {
    const r = [...this.rooms.values()].find(r => r.type === type);
    if (!r) return false;
    this.enterRoom(r, null);
    if (!r.cleared) { this.player.x = RW / 2; this.player.y = RH - 40; }
    return true;
  }

  snapshot() {
    const p = this.player, s = this.stats, r1 = v => Math.round(v * 10) / 10;
    return {
      tick: this.tick, state: this.state, seed: this.seed, floor: this.floor, realm: this.realm, path: [...this.path], char: this.char.id, kills: this.kills,
      player: { x: r1(p.x), y: r1(p.y), hp: p.hp, maxHp: p.maxHp, shield: p.shield, items: [...p.items],
        coins: p.coins, keys: p.keys, bombs: p.bombs, bless: p.bless ? p.bless.name : null, armor: p.armor, active: p.active, charge: p.charge, deals: p.deals, pocket: p.pocket ? p.pocket.type + ':' + p.pocket.id : null, weapons: Object.keys(s.w),
        dmg: r1(this.playerDmg()), fireDelay: r1(s.fireDelay), speed: r1(s.speed), range: r1(s.range) },
      dying: this.enemies.filter(e => e.dying > 0).length, room: { x: this.room.x, y: this.room.y, type: this.room.type, cleared: this.room.cleared,
        doors: Object.keys(this.neighbors(this.room)), rocks: this.room.rocks.size, props: [...this.room.props.values()].map(k => k.kind), spikes: this.room.spikes.size,
        pickups: this.room.pickups.map(k => k.type), goods: this.room.goods.map(k => (k.item || k.kind) + '@' + k.price), pedestals: this.room.pedestals.map(k => k.item + (k.cost ? '@' + k.cost + '心' : '')), trapdoor: !!this.room.trapdoor },
      enemies: this.enemies.map(e => ({ type: e.bossId || e.type, x: r1(e.x), y: r1(e.y), hp: r1(e.hp) })),
      bullets: this.bullets.length, shots: this.shots.length,
      map: [...this.rooms.values()].map(r => ({ x: r.x, y: r.y, type: r.type, visited: r.visited, cleared: r.cleared, locked: r.locked })),
    };
  }
}
