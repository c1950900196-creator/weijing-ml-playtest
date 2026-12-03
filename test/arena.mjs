// 战斗训练场：随机一个角色、一层、几件道具，扔进一间还没清的房间或一场 Boss 战，打到清场 / 死亡 / 超时为止。
// 一整局要十几分钟游戏时间，其中大半在走路；训练走位只需要战斗的那几十秒，所以单独抽出来练。
import { Game, RW, RH } from '../src/game.js';
import { CHARACTERS, STAGES } from '../src/data.js';

export function rng(seed) { let a = seed >>> 0; return () => { a = (a + 0x6D2B79F5) | 0; let t = Math.imul(a ^ (a >>> 15), 1 | a); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; }; }

export function makeArena(seed) {
  const rnd = rng(seed * 2654435761), int = n => (rnd() * n) | 0;
  const g = new Game({ char: CHARACTERS[int(CHARACTERS.length)].id, seed });
  const floor = 1 + int(STAGES.length);
  for (let k = 1; k < floor; k++) { const opts = STAGES[g.floor]; g.nextFloor(opts[int(opts.length)]); }
  for (let n = Math.round((floor - 1) * 2 + rnd() * 2); n > 0; n--) g.giveItem(g.rollItem());
  g.player.hp = g.player.maxHp;
  if (rnd() < 0.3) { const bs = g.realmBosses(); g.debugBoss(bs[int(bs.length)].id); }
  else {
    const rooms = [...g.rooms.values()].filter(r => r.type === 'normal' && !r.visited);
    if (!rooms.length) return makeArena(seed + 7919);
    g.enterRoom(rooms[int(rooms.length)], null); g.player.x = RW / 2; g.player.y = RH - 40;
  }
  return g;
}

// 打一场，返回得分。清场 +1；没清按打掉的血量给一部分；每挨一下扣 0.2；死了再扣 0.6；拖得越久扣得越多；每卡住一次扣 0.1
export function runArena(g, botInput, maxTicks = 60 * 45) {
  const hits0 = g.hitsTaken; let hpMax = 0, t = 0;
  for (; t < maxTicks && g.state === 'play' && !(g.room.cleared && t > 30); t++) {
    Object.assign(g.input, botInput(g)); g.step();
    let hp = 0; for (const e of g.enemies) hp += e.maxHp; if (hp > hpMax) hpMax = hp;
  }
  let left = 0; for (const e of g.enemies) left += Math.max(0, e.hp);
  const cleared = g.room.cleared && g.state === 'play', dead = g.state !== 'play', hits = g.hitsTaken - hits0;
  const score = (cleared ? 1 : 0.6 * (hpMax ? 1 - Math.min(1, left / hpMax) : 0)) - 0.2 * hits - (dead ? 0.6 : 0) - 0.25 * (t / maxTicks) - 0.1 * (g.botStalls || 0);
  return { score, cleared, dead, hits, ticks: t };
}
