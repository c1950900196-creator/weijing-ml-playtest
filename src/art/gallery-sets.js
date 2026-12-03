// 图鉴页用的素材清单
import { ENEMIES } from '../data.js';
import { drawEnemyArt, ENEMY_TYPES } from './enemies2.js';
import { ALL_BOSSES } from '../data.js';
import { drawBossArt, BOSS_IDS } from './boss-index.js';
import { ground } from './kit.js';
import { ITEMS } from '../data.js';
import { drawItemIcon } from '../icons.js';
import { PROPS } from '../data.js';
import { drawPropArt, drawFerryman } from './props.js';
import * as TH from './things.js';
import { drawStandArt, drawSpikesArt, drawDoorArt } from './world.js';
const fake = (type, extra = {}) => ({ type, id: 3, x: 0, y: 4, r: ENEMIES[type].r, ai: ENEMIES[type].ai, flying: !!ENEMIES[type].flying, state: 0, st: 0, t: 0, hp: 10, maxHp: 10, ...extra });
export const SETS = {
  enemies: { cell: [58, 58], cols: 6, items: ENEMY_TYPES.flatMap(t => {
    const base = [{ name: ENEMIES[t].name, draw: (x, tk) => drawEnemyArt(x, fake(t, { t: tk }), tk, 0.6, 0.8, false) }];
    const ai = ENEMIES[t].ai;
    if (ai === 'charger' || ai === 'yaksha') base.push({ name: ENEMIES[t].name + ' 蓄力', draw: (x, tk) => drawEnemyArt(x, fake(t, { t: tk, state: 1 }), tk, -1, 0, false) });
    else if (ai === 'hop') base.push({ name: ENEMIES[t].name + ' 跳', draw: (x, tk) => drawEnemyArt(x, fake(t, { t: tk, state: 1, st: 10 }), tk, -1, 0, false) });
    else base.push({ name: ENEMIES[t].name + ' 开火前', draw: (x, tk) => drawEnemyArt(x, fake(t, { t: 99 + (ENEMIES[t].rate ? ENEMIES[t].rate - 100 : 0) + (t === 'glyph' || t === 'frost' || t === 'mote' ? 10 : 0) + (ENEMIES[t].shot ? ENEMIES[t].shot.rate - 100 : 0), hp: 3 }), tk, -0.7, -0.7, false) });
    return base;
  }) },
  bosses: { cell: [118, 118], cols: 3, items: [] },
  icons: { cell: [40, 38], cols: 11, bg: '#3a332c', items: ITEMS.map(it => ({ name: it.name, draw: x => drawItemIcon(x, it.id, 0, 0, 30) })) },
};
// 每个 Boss 画两张：平常的样子，和它最有代表性的招式状态
const POSE = { cuozi: { state: 1 }, meidusha: { windup: 10, aimA: 0.6 }, minuotao: { state: 1, st: 30, cdx: 1, cdy: 0 }, zhuangding: { hp: 1 }, anubis: {}, khepri: { vx: 1, vy: 0.4 }, shuangzi: { role: 'B' }, izanami: {}, orochi: { windup: 10 },
  duyu: { state: 1, tx: 60, ty: 30 }, fenrir: { state: 1 }, ymir: { st: 100 }, moluo: {}, budong: { pull: 1 }, dizang: {}, gonggong: { state: 1 }, xingtian: { guard: true }, mictlan: {},
  cyclops: { state: 1, st: 20 }, nidhogg: { windup: 10 }, xirang: { slam: 20, gen: 0 }, rahu: { exposed: true }, taotie: { inhale: true },
  quetzal: { state: 1, vx: 1, vy: 0 }, ereshkigal: {}, tiamat: {}, wuzishu: { phase: 3 }, nyx: {}, guanyin: { aimA: 2 }, rulai: { hp: 1 }, pangu: { ph: 3 }, nuwa: {} };
for (const id of BOSS_IDS()) {
  const d = ALL_BOSSES.find(b => b.id === id), mk = extra => ({ bossId: id, id: 1, x: 0, y: 6, r: d.r, hp: 100, maxHp: 100, state: 0, st: 0, t: 0, role: 'A', vx: 0, vy: 1, ...extra });
  const one = (name, extra) => ({ name, draw: (x, tk) => { const e = mk({ ...extra, st: (extra && extra.st) || tk }); ground(x, e.x, e.y + e.r + 4, e.r * 1.1); drawBossArt(x, e, tk, 0.5, 0.86, false, { x: 60, y: 80 }); } });
  SETS.bosses.items.push(one(d.name), one(d.name + ' · 出招', POSE[id] || {}));
}
// 摆设、掉落物和门
const DOOR_T = { key: 'greek', floor: '#5d6672', brick: '#2c343f', glow: '#8fc0e8', trim: '#c9d2dc' };
SETS.props = { cell: [64, 64], cols: 6, items: [
  ...['pot', 'beggar', 'smith', 'ghoul', 'slot', 'altar', 'censer', 'box'].map(k => ({ name: PROPS[k].name, draw: (x, t) => drawPropArt(x, { kind: k, hp: 3 }, t, true) })),
  { name: '台座', draw: x => drawStandArt(x) }, { name: '地刺', draw: x => drawSpikesArt(x) },
  ...[[null, '门'], ['boss', 'Boss 门'], ['treasure', '宝库门'], ['shop', '商店门'], ['dark', '禁室门'], ['light', '净室门'], ['hidden', '密室'], [null, '上锁', true]].map(([k, n, lock]) => ({ name: n, draw: (x, t) => { x.translate(0, 22); drawDoorArt(x, DOOR_T, k, false, !!lock, t); } })),
  { name: '摆渡人', draw: (x, t) => { x.scale(.6, .6); x.translate(-30, 0); drawFerryman(x, t); } },
] };
SETS.things = { cell: [44, 44], cols: 8, items: [
  { name: '红心', draw: x => TH.heart(x, 2, '#c0392b') }, { name: '半心', draw: x => TH.heart(x, 1, '#c0392b') }, { name: '空心', draw: x => TH.heart(x, 0, '#c0392b') }, { name: '魂心', draw: x => TH.heart(x, 2, '#6fa8d9') },
  { name: '银币', draw: x => TH.coin(x, false) }, { name: '金币', draw: x => TH.coin(x, true) }, { name: '钥匙', draw: x => TH.key(x) }, { name: '炸弹', draw: (x, t) => TH.bomb(x, t, false) },
  { name: '宝箱', draw: x => TH.chest(x, false) }, { name: '金宝箱', draw: x => TH.chest(x, true) }, { name: '泥板', draw: x => TH.tablet(x) }, { name: '灵药', draw: x => TH.potion(x, '#58a36a', '#a9793e') },
  { name: '火花', draw: x => TH.spark(x, 7, '#ff9a2e', '#fff1b8') }, { name: '火罐', draw: (x, t) => TH.firepot(x, 10, t) }, { name: '敌弹', draw: (x, t) => TH.hexOrb(x, 7, t) }, { name: '锤子', draw: x => { x.translate(-2, 0); x.scale(.8, .8); TH.hammer(x, false, true); } },
  { name: '宝珠', draw: (x, t) => TH.orb(x, 11, t, false, false) }, { name: '渡鸦', draw: (x, t) => TH.raven(x, Math.sin(t * .3) * 3) }, { name: '法轮', draw: (x, t) => { x.rotate(t * .1); TH.wheel(x); } }, { name: '神灯', draw: (x, t) => TH.lamp(x, t) }, { name: '圣甲虫', draw: x => { x.scale(1.6, 1.6); TH.beetle(x); } },
] };

// 特效、地面、界面
import * as FX from './fx.js';
import * as FL from './floor.js';
import * as UI from './ui.js';
const loop = (k, max, extra) => ({ name: extra.name, draw: (x, t) => FX.drawFxArt(x, { k, x: extra.x || 0, y: extra.y || 0, max, t: max - (Math.floor(t / (extra.slow || 3)) % max), ...extra }, t) });
const still = (k, max, at, extra) => ({ name: extra.name, draw: (x, t) => FX.drawFxArt(x, { k, x: 0, y: 0, max, t: max * (1 - at), ...extra }, 0) });
SETS.fx = { cell: [84, 84], cols: 6, items: [
  still('hit', 9, 0.25, { name: '命中', r: 12, a: 0.5 }), loop('hit', 9, { name: '命中（动）', r: 12, a: 0.5 }), still('hit', 12, 0.3, { name: '受击', r: 19, red: true }),
  still('pop', 10, 0.2, { name: '打散 早', r: 13 }), still('pop', 10, 0.6, { name: '打散 晚', r: 13 }), still('splat', 24, 0.4, { name: '余烬', r: 20 }), still('splat', 24, 0.4, { name: '碎石', r: 24, stone: true }),
  still('boom', 14, 0.12, { name: '爆炸 起', r: 34 }), still('boom', 14, 0.35, { name: '爆炸 盛', r: 34 }), still('boom', 14, 0.65, { name: '爆炸 烟', r: 34 }), loop('boom', 18, { name: '大爆炸（动）', r: 36, big: true, slow: 4 }), still('boom', 18, 0.3, { name: '大爆炸', r: 36, big: true }),
  { name: '火柱', draw: (x, t) => { x.scale(.5, .5); FX.drawFxArt(x, { k: 'pillar', x: 0, y: 70, t: 14, max: 18 }, t); } }, still('ring', 16, 0.5, { name: '声波', r: 30 }),
  { name: '光矛', draw: (x, t) => FX.drawFxArt(x, { k: 'beam', x: -34, y: 20, x2: 30, y2: -16, w: 4, t: 7, max: 9 }, t) }, { name: '闪电', draw: (x, t) => FX.drawFxArt(x, { k: 'arc', x: -32, y: 18, x2: 30, y2: -20, t: 9, max: 10 }, Math.floor(t / 6)) },
  { name: '凝视', draw: (x, t) => { x.scale(.36, .36); FX.drawFxArt(x, { k: 'stamp', x: 0, y: 16, t: 5, max: 50 }, t); } },
  { name: '蓄力', draw: (x, t) => FX.chargeRing(x, 0, 0, 24, (t % 120) / 100, t) }, { name: '蓄满', draw: (x, t) => FX.chargeRing(x, 0, 0, 24, 1, t) },
  { name: '天火', draw: (x, t) => FX.fireBeam(x, -36, 14, 0.94, -0.34, 68, 11, t, false) }, { name: '天火·希腊火', draw: (x, t) => FX.fireBeam(x, -36, 14, 0.94, -0.34, 68, 11, t, true) },
  { name: '准星', draw: (x, t) => FX.reticle(x, t) }, { name: '陨星', draw: (x, t) => { x.scale(.7, .7); FX.meteor(x, 0, 40, 1, 0.5, 44, t); } }, { name: '大陨星', draw: (x, t) => { x.scale(.36, .36); FX.meteor(x, 0, 80, 2.4, 0.8, 60, t); } },
  { name: '日轮', draw: (x, t) => FX.sunDisc(x, 13, t) }, { name: '冰棱', draw: x => FX.iceShard(x, 12) }, { name: '火舌', draw: (x, t) => { x.translate(0, 26); FX.flame(x, t, 1.7); } },
  { name: '金身', draw: (x, t) => FX.auraInvuln(x, 0, 0, 26, t) }, { name: '疾行', draw: (x, t) => FX.auraHaste(x, 0, 0, 21, 1, t) }, { name: '怒', draw: (x, t) => FX.auraRage(x, 0, 0, 25, t) }, { name: '护盾×3', draw: (x, t) => FX.auraShield(x, 0, 0, 24, 3, t) },
  { name: '魂火', draw: (x, t) => { x.scale(2.4, 2.4); FX.soulWisp(x, Math.sin(t * .1)); } }, { name: '猎印', draw: x => { x.scale(2.4, 2.4); FX.markHunt(x); } }, { name: '眩晕', draw: (x, t) => { x.scale(2.4, 2.4); FX.markStun(x, t, false); } }, { name: '冻结', draw: (x, t) => { x.scale(2.4, 2.4); FX.markStun(x, t, true); } },
  { name: '中毒', draw: (x, t) => { x.translate(0, 20); x.scale(1.6, 1.6); FX.markPoison(x, 13, t); } }, { name: '蛛丝', draw: x => { x.scale(1.6, 1.6); FX.markWeb(x, 13); } },
] };
const GT = { greek: { dark: true }, sand: { dark: false } };
const sig = (name, type, k = 0.2) => ({ name, draw: x => { x.scale(k, k); x.translate(-360, -216); FL.drawSigil(x, type, GT.greek, 720, 432); } });
SETS.floor = { cell: [150, 96], cols: 4, items: [
  sig('Boss 法阵', 'boss'), sig('宝库莲座', 'treasure'), sig('渡船甲板', 'shop'), sig('禁室', 'dark'), sig('净室', 'light'),
  sig('Boss 法阵（局部）', 'boss', 0.42), sig('渡船甲板（局部）', 'shop', 0.3), sig('禁室（局部）', 'dark', 0.36),
  { name: '按键提示', draw: x => { x.scale(.3, .3); FL.drawKeyHints(x, 0, 0, true, '"Songti SC",serif'); } }, { name: '按键提示（亮地面）', bg: '#cfae74', draw: x => { x.scale(.3, .3); FL.drawKeyHints(x, 0, 0, false, '"Songti SC",serif'); } },
  { name: '爆炸焦痕', draw: x => { FL.stampDecalArt(x, { x: -30, y: 0, r: 30, kind: 1 }); FL.stampDecalArt(x, { x: 40, y: 4, r: 22, kind: 1 }); } }, { name: '灰痕', draw: x => { for (let k = 0; k < 4; k++) FL.stampDecalArt(x, { x: -45 + k * 30, y: (k % 2) * 12 - 6, r: 12, kind: 0 }); } },
  { name: '冥河水 / 业火', draw: (x, t) => { x.scale(2, 2); FL.puddleArt(x, -18, 2, 1, t); FL.karmaFire(x, 18, 4, 1, t); } },
  { name: '预警圈', draw: (x, t) => FL.warnZone(x, 0, 0, 40, (t % 90) / 90, t) }, { name: '火场', draw: (x, t) => FL.fireZone(x, 0, 0, 38, 1, t) }, { name: '落点', draw: (x, t) => FL.landMark(x, 0, 0, 30, t) },
] };
SETS.ui = { cell: [150, 80], cols: 4, bg: '#3a332c', items: [
  { name: '面板', draw: x => { UI.panel(x, 0, 0, 130, 62); UI.rule(x, 0, -6, 90); UI.tagPill(x, 56, -20, '被动', '#a3261e', '"Songti SC",serif'); } },
  { name: 'Boss 血条', draw: x => UI.bossBar(x, -56, -6, 112, 0.62) }, { name: '顶栏', draw: x => { x.translate(-75, -30); x.beginPath(); x.rect(0, 0, 150, 60); x.clip(); UI.hudBar(x, 150, 60, '#c9d2dc'); } },
  { name: '栏位', draw: x => { UI.slot(x, -30, 0, 38, 38, false); UI.slot(x, 26, 0, 38, 38, true); UI.chargePips(x, 50, 19, 38, 4, 3); UI.keyHint(x, -58, 1, 'Q'); } },
  ...['boss', 'treasure', 'shop', 'dark', 'light', 'hidden', 'start'].map(k => ({ name: '徽记 ' + k, draw: x => { x.scale(2.2, 2.2); UI.roomBadge(x, k); } })),
  { name: '层徽', draw: x => { x.scale(1.6, 1.6); UI.floorCrest(x, '#2c343f', '#c9d2dc', 'IV'); } }, { name: '价签 / 锁', draw: x => { x.scale(1.6, 1.6); UI.priceTag(x, -14, 0); x.translate(32, 0); UI.padlock(x); } },
  { name: '地图格', draw: x => { UI.mapCell(x, -66, -20, 60, 40, true); UI.mapCell(x, 6, -20, 60, 40, false); } }, { name: '花饰', draw: x => UI.flourish(x, 0, 4, 90, '#d7b257') },
  { name: '小地图', draw: x => { UI.miniFrame(x, -40, -16, 80, 32); for (let k = 0; k < 4; k++) UI.miniCell(x, -32 + k * 15, -4, 13, 8, ['#cfc6b0', '#d2452f', '#e0b84a', '#5a544a'][k], k === 0); } },
] };
