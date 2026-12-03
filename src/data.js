// 《伪经》内容数据：角色、道具、Boss、小怪。
// 所有数值都集中在这里，方便调平衡。血量单位是"半颗心"。

export const BASE_STATS = () => ({
  dmg: 3.5, dmgMult: 1, fireDelay: 22, speed: 3, range: 330, shotSpeed: 6.5, shotSize: 7,
  multishot: 1, pierce: 0, bounce: 0, homing: 0, explode: 0, slow: 0, poison: 0, split: 0,
  orbit: 0, familiar: 0, lifesteal: 0, shield: 0, luck: 0, crit: 0, knock: 1,
  flying: false, dodge: 0, thorns: 0, berserk: 0, roomDmg: 0, hpLocked: false,
  boomerang: 0, chargeShot: 0, beam: 0, clone: 0, trail: 0, chain: 0, coinDmg: 0, burn: 0, egg: 0,
  w: null, muyu: 0, mala: 0, bossDmg: 0, lotus: 0, discount: 0, karma: 0, samsara: 0, huiyan: 0, pharma: 0, bulletSlow: 0, soul: 0, reflect: 0, lamp: 0, glass: 0, wavy: 0, redMark: 0, backshot: 0, stamp: 0, greed: 0, tiny: 0, revive: 0, goldBurst: 0,
  bodhi: 0, ledger: 0, piggy: 0, powder: 0, skeleton: 0, spring: 0, guardian: 0, bloodlust: 0, youth: 0, manna: 0, halo: 0, fleece: 0,
});

export const CHARACTERS = [
  { id: 'motong', name: '朝圣者', color: '#8a7a5c', hp: 6, startWith: ['gaigao'],
    desc: '均衡。三颗心，没有短板。开局自带主动道具「纺锤」：把房间里的道具换成别的。' },
  { id: 'zhusha', name: '阿喀琉斯', color: '#b8862b', hp: 4,
    desc: '伤害 ×1.5，只有两颗心。',
    apply(s) { s.dmgMult *= 1.5; } },
  { id: 'shiyan', name: '戈仑', color: '#9a8468', hp: 10,
    desc: '泥人：五颗心，移动慢。被怪碰到时反震对方。',
    apply(s) { s.speed *= 0.8; s.shotSpeed *= 0.9; s.thorns += 1; } },
  { id: 'feibai', name: '赫尔墨斯', color: '#d9d2c0', hp: 4,
    desc: '移动和射速极快，伤害低、射程短。',
    apply(s) { s.speed *= 1.25; s.fireDelay *= 0.6; s.dmgMult *= 0.6; s.range *= 0.7; } },
  { id: 'shuanggou', name: '雅努斯', color: '#6b7fa3', hp: 6,
    desc: '两张脸：每次射出两发，单发伤害较低。',
    apply(s) { s.multishot += 1; s.dmgMult *= 0.65; } },
  { id: 'canye', name: '木乃伊', color: '#d8cfae', hp: 2,
    desc: '永远只有一颗心。每个房间自带一层护盾，伤害 ×1.3。',
    apply(s) { s.hpLocked = true; s.shield += 1; s.dmgMult *= 1.3; s.speed *= 1.1; } },
  { id: 'zhenzhi', name: '托尔', color: '#b5462f', hp: 8,
    desc: '射速很慢，火球巨大、穿透、伤害极高。',
    apply(s) { s.fireDelay *= 1.9; s.dmgMult *= 2.4; s.pierce += 2; s.shotSize *= 1.6; s.speed *= 0.9; } },
  { id: 'tayin', name: '潘多拉', color: '#7d5a9a', hp: 4,
    desc: '开局自带两件随机道具，幸运 +1。', startItems: 2,
    apply(s) { s.luck += 1; } },
  { id: 'tuise', name: '阿修罗', color: '#a33a2f', hp: 8,
    desc: '每有一颗空着的心之容器，伤害 +30%（魂心不算；侧栏会写出当前加成）。',
    apply(s) { s.berserk += 1; } },
  { id: 'liubai', name: '迦楼罗', color: '#d9a13a', hp: 4,
    desc: '金翅鸟：飞行（无视石块和尖刺），火花是灵体——穿过石块，只有敌人挡得住。25% 概率闪避伤害，伤害略低。',
    apply(s) { s.flying = true; s.spirit = 1; s.dodge += 0.25; s.dmgMult *= 0.85; } },
  { id: 'xingzhe', name: '行者', color: '#b8643a', hp: 4, startWith: ['yingshu'],
    desc: '拔根毫毛变分身：开局自带「二重身」，移速 +10%。',
    apply(s) { s.speed *= 1.1; } },
  { id: 'luohan', name: '罗汉', color: '#d98a2a', hp: 8, startWith: ['muyu', 'nianzhu'],
    desc: '开局自带「木鱼」和「念珠」，伤害略低。',
    apply(s) { s.dmgMult *= 0.85; } },
];

export const ITEMS = [
  { id: 'nongmo', name: '火种', desc: '伤害 +1.2', apply(s) { s.dmg += 1.2; } },
  { id: 'langhao', name: '风袋', desc: '风神的口袋：射速提高', apply(s) { s.fireDelay *= 0.75; } },
  { id: 'changfeng', name: '鹰眼', desc: '射程和弹速提高', apply(s) { s.range *= 1.4; s.shotSpeed *= 1.2; } },
  { id: 'zhiyuan', name: '飞翼鞋', desc: '移动速度提高', apply(s) { s.speed *= 1.2; } },
  { id: 'zhuyin', name: '蟠桃', desc: '心之容器 +1，并回满血',
    onPickup(g) { const p = g.player; g.addContainer(1); p.hp = p.maxHp; } },
  { id: 'fencha', name: '三叉戟', desc: '额外射出两发，射速略降', apply(s) { s.multishot += 2; s.fireDelay *= 1.35; } },
  { id: 'tougu', name: '冈格尼尔', desc: '永恒之枪：火花穿透两个敌人', apply(s) { s.pierce += 2; } },
  { id: 'tanmo', name: '回声', desc: '火花碰墙反弹两次', apply(s) { s.bounce += 2; } },
  { id: 'xunzi', name: '丘比特箭', desc: '火花追踪敌人', apply(s) { s.homing += 1; } },
  { id: 'pomo', name: '宙斯之雷', desc: '火花落点炸开，造成范围伤害', apply(s) { s.explode += 1; } },
  { id: 'jiaomo', name: '蛛丝', desc: '命中使敌人减速', apply(s) { s.slow += 1; } },
  { id: 'shizi', name: '蛇毒', desc: '命中使敌人持续掉血', apply(s) { s.poison += 1; } },
  { id: 'caizhi', name: '法轮', desc: '一只环绕你的飞轮，伤敌并挡子弹', apply(s) { s.orbit += 1; } },
  { id: 'ximo', name: '圣杯', desc: '击杀有概率回半颗心', apply(s) { s.lifesteal += 1; } },
  { id: 'zhenchi', name: '巨人之力', desc: '火花变大，伤害 +0.8，击退更强', apply(s) { s.shotSize *= 1.5; s.dmg += 0.8; s.knock += 1.5; } },
  { id: 'zhihe', name: '渡鸦', desc: '一只跟着你一起射击的渡鸦', apply(s) { s.familiar += 1; } },
  { id: 'tugai', name: '埃癸斯', desc: '神盾：每个房间抵挡一次伤害（护盾最多一层，不叠加）', apply(s) { s.shield += 1; } },
  { id: 'suimo', name: '九头蛇', desc: '火花命中后分裂成两发', apply(s) { s.split += 1; } },
  { id: 'motou', name: '洛基骰子', desc: '幸运 +2，15% 概率暴击', apply(s) { s.luck += 2; s.crit += 0.15; } },
  { id: 'tuibi', name: '滚石', desc: '西西弗斯的石头：每清空一个房间，伤害永久 +0.15', apply(s) { s.roomDmg += 0.15; } },

  // ---- 第二批：改变玩法的道具 ----
  { id: 'huiwen', name: '衔尾蛇', desc: '火花飞到尽头会原路飞回，回程还能再打一次', apply(s) { s.boomerang += 1; } },
  { id: 'baozhan', name: '蓄雷', desc: '停手时蓄力，下一发最多 4 倍伤害', apply(s) { s.chargeShot += 1; } },
  { id: 'feiliu', name: '拉之眼', weapon: true, desc: '火花变成一道瞬发的光柱，贯穿一整排敌人，射速略降', mode: 'beam', tune(s) { s.fireDelay *= 1.5; } },
  { id: 'yingshu', name: '二重身', desc: '一个影子重复你一秒前的走位和射击', apply(s) { s.clone += 1; } },
  { id: 'moji', name: '冥河', desc: '走过的地方留下冥河水，踩上去的敌人持续受伤', apply(s) { s.trail += 1; } },
  { id: 'leiwen', name: '雷鼓', desc: '命中时有概率放出电弧，跳向附近两个敌人', apply(s) { s.chain += 1; } },
  { id: 'zhuji', name: '点金手', desc: '迈达斯的手：每有一枚银币，伤害 +0.05（最多算 50 枚）', apply(s) { s.coinDmg += 1; } },
  { id: 'fengao', name: '凤凰羽', desc: '受伤时烈焰烧掉全屏敌方子弹，并灼伤房间里所有敌人', apply(s) { s.burn += 1; } },
  { id: 'duluan', name: '甲虫卵', desc: '每清一个房间孵出一只圣甲虫帮你咬人（最多 5 只）', apply(s) { s.egg += 1; } },
  { id: 'tiehan', name: '金羊毛', desc: '立刻得三颗魂心；此后每清空三个房间，羊毛再长出一颗魂心', apply(s) { s.fleece += 1; }, onPickup(g) { g.addSoul(6); } },
  { id: 'duanzhang', name: '酒神狂', desc: '伤害 ×1.8，但你受到的伤害翻倍', apply(s) { s.dmgMult *= 1.8; s.glass += 1; } },
  { id: 'kuangcao', name: '羽蛇', desc: '火花走蛇形，更难躲也更难瞄，伤害 +30%', apply(s) { s.wavy += 1; s.dmgMult *= 1.3; } },
  { id: 'pihong', name: '命线', desc: '每第四发是命运一击：3 倍伤害，并让目标 5 秒内多受 50% 伤害', apply(s) { s.redMark += 1; } },
  { id: 'jinghua', name: '阿耳戈斯', desc: '百眼巨人：同时向身后射出一发', apply(s) { s.backshot += 1; } },
  { id: 'luokuan', name: '美杜莎', desc: '进入有敌人的房间时亮出蛇发女首：全体受伤并石化片刻', apply(s) { s.stamp += 1; } },
  { id: 'tanmo2', name: '丰饶角', desc: '敌人掉银币的概率变成三倍，捡银币偶尔回血', apply(s) { s.greed += 1; } },
  { id: 'suoyin', name: '缩身术', desc: '体型缩小，更容易从弹幕缝里钻过去，移速 +10%', apply(s) { s.tiny += 1; s.speed *= 1.1; } },
  { id: 'yimo', name: '安卡', desc: '生命之符：死亡时满血复活一次，之后此道具消失', apply(s) { s.revive += 1; } },
  { id: 'sajin', name: '魂爆', desc: '敌人死亡时迸出六发金色小弹', apply(s) { s.goldBurst += 1; } },

  // ---- 攻击方式：彻底换掉"射墨弹"。多件可以同时生效并互相组合（规则见 game.js 的 updateWeapon / fire）----
  { id: 'bifeng', name: '妙尔尼尔', weapon: true, desc: '不再射火花：手里握着雷神之锤，贴身砸伤敌人；按住射击键蓄力，松开把它掷出去再飞回',
    mode: 'blade' },
  { id: 'qingyan', name: '天火', weapon: true, desc: '不再射火花：按住射击键蓄力，蓄满后松开，降下一道贯穿全屋、无视石块的天火',
    mode: 'brim' },
  { id: 'zhinang', name: '希腊火', weapon: true, desc: '火花变成会爆炸的火罐：伤害 ×3、范围爆炸、能炸石块，但射速很慢，离太近会炸到自己',
    mode: 'lob', tune(s) { s.fireDelay *= 2.2; } },
  { id: 'xuanzhen', name: '宝珠', weapon: true, desc: '不再射火花：一颗悬浮的如意宝珠，用射击键操控它飞来飞去，碰到敌人持续造成伤害',
    mode: 'orb' },
  { id: 'dianjing', name: '陨星', weapon: true, desc: '不再射火花：射击键移动一个准星，陨星从天而降砸在准星处，无视一切遮挡',
    mode: 'aim' },
  { id: 'kubi', name: '龙息', weapon: true, desc: '火花变成近距离的连续喷吐：射速极快、散射、射程短，贴脸伤害爆炸',
    mode: 'spray', tune(s) { s.fireDelay *= 0.28; s.dmgMult *= 0.42; s.range *= 0.45; } },

  { id: 'danjing', name: '百草', desc: '神农尝百草：认得所有灵药，而且坏灵药到你嘴里都变成对应的好灵药', apply(s) { s.pharma += 1; } },

  // ---- 佛教题材 ----
  { id: 'muyu', name: '木鱼', desc: '房间里有敌人时，每 2.5 秒自己敲一下：震伤并推开身边的敌人，震碎附近的敌方子弹', apply(s) { s.muyu += 1; } },
  { id: 'nianzhu', name: '念珠', desc: '每击杀 18 个敌人念完一圈，护盾重新长回来（护盾最多一层）', apply(s) { s.mala += 1; } },
  { id: 'xiangmo', name: '降魔杵', desc: '伤害 +1，对 Boss 的伤害再 +25%', apply(s) { s.dmg += 1; s.bossDmg += 1; } },
  { id: 'lianhua', name: '莲花', desc: '出淤泥而不染：无伤清完一个房间，回半颗心', apply(s) { s.lotus += 1; } },
  { id: 'boyu', name: '钵盂', desc: '化缘：商店里所有东西便宜三成，托钵僧更容易回赠', apply(s) { s.discount += 1; } },
  { id: 'yehuo', name: '业火', desc: '被你杀死的敌人原地留下一团业火，烧伤踩上去的敌人', apply(s) { s.karma += 1; } },
  { id: 'lunhui', name: '轮回', desc: '死亡时在本层起点转生：满血、保留道具，但银币、钥匙、炸弹和口袋全部清零。只有一次', apply(s) { s.samsara += 1; } },
  { id: 'huiyan', name: '慧眼', desc: '每到一层就看清整层地图，连密室在哪也看得见（墙还得自己炸）', apply(s) { s.huiyan += 1; },
    onPickup(g) { g.revealMap(); } },
  { id: 'zhuanjing', name: '转经筒', active: true, charge: 2, desc: '转一圈：10 秒内射速翻倍、伤害 +50%（什么攻击方式都吃得到伤害加成）',
    use(g) { g.player.haste = 600; return true; } },

  // ---- 加血量上限的（普通池）----
  { id: 'shenzhuan', name: '神馔', desc: '众神的食物：心之容器 +1，并回一颗心', onPickup(g) { g.addContainer(1, 2); } },
  { id: 'putizi', name: '菩提子', desc: '每下一层，心之容器 +1（最多长三次）', apply(s) { s.bodhi += 1; } },
  { id: 'taitan', name: '泰坦之心', desc: '心之容器 +1，伤害 +0.5，但身子重了，移速 -5%', apply(s) { s.dmg += 0.5; s.speed *= 0.95; }, onPickup(g) { g.addContainer(1, 2); } },

  // ---- 禁室专属（pool: 'dark'）：要用心之容器换 ----
  { id: 'shiliu', name: '冥府石榴', pool: 'dark', desc: '吃了就属于冥府：心之容器 +2，并回满血', onPickup(g) { g.addContainer(2); g.player.hp = g.player.maxHp; } },
  { id: 'jiali', name: '迦梨之舌', pool: 'dark', desc: '嗜血：伤害 +0.8；向血祭坛和饿鬼献血时，回报翻倍', apply(s) { s.dmg += 0.8; s.bloodlust += 1; } },
  { id: 'abadun', name: '亚巴顿', pool: 'dark', desc: '深渊的使者：所有心之容器化成魂心，伤害 ×1.4，移速 +10%。从此只靠魂心活着',
    apply(s) { s.dmgMult *= 1.4; s.speed *= 1.1; },
    onPickup(g) { const p = g.player; if (g.stats.hpLocked) { g.addSoul(4); return; } const n = p.maxHp; p.maxHp = 0; p.hp = 0; p.armor = Math.min(24, p.armor + Math.max(4, n)); } },
  { id: 'quanya', name: '冥犬牙', pool: 'dark', desc: '伤害 +0.5，10% 概率暴击，命中使敌人持续掉血', apply(s) { s.dmg += 0.5; s.crit += 0.1; s.poison += 1; } },
  { id: 'heiyang', name: '潘神之角', pool: 'dark', desc: '伤害 +1.5，击杀有概率回半颗心', apply(s) { s.dmg += 1.5; s.lifesteal += 1; } },
  { id: 'xueshu', name: '血契', pool: 'dark', desc: '伤害 ×1.5，火花多穿透一个敌人', apply(s) { s.dmgMult *= 1.5; s.pierce += 1; } },
  { id: 'heiyue', name: '罗睺', pool: 'dark', desc: '吞月的魔星：所有敌方子弹飞得更慢（速度 -35%）', apply(s) { s.bulletSlow += 1; } },
  { id: 'duopo', name: '镰刀', pool: 'dark', desc: '击杀敌人有 10% 概率掉落一颗魂心', apply(s) { s.soul += 1; } },
  // ---- 净室专属（pool: 'light'）：免费，二选一 ----
  { id: 'jinpingguo', name: '金苹果', pool: 'light', desc: '伊登的青春苹果：心之容器 +2 并回满血；青春永驻——每清空一个房间回半颗心，移速 +10%', apply(s) { s.youth += 1; s.speed *= 1.1; }, onPickup(g) { g.addContainer(2); g.player.hp = g.player.maxHp; } },
  { id: 'mana', name: '吗哪', pool: 'light', desc: '天降的食粮：心之容器 +1，再加两颗魂心；此后每下一层，天上再降两颗魂心。身上每有一颗魂心，伤害 +0.3（最多算六颗）', apply(s) { s.manna += 1; }, onPickup(g) { g.addContainer(1, 2); g.addSoul(4); } },
  { id: 'shengguang', name: '光轮', pool: 'light', desc: '每个房间一层护盾，幸运 +1；护盾被打掉后，十秒不受伤就自己长回来；护盾每挡下一击都迸出圣光：清空敌方子弹，灼伤全屋敌人', apply(s) { s.shield += 1; s.luck += 1; s.halo += 1; } },
  { id: 'shipian', name: '诗篇', pool: 'light', desc: '射速大幅提高，伤害 +1，射程 +20%', apply(s) { s.fireDelay *= 0.7; s.dmg += 1; s.range *= 1.2; } },
  { id: 'shouhu', name: '守护天使', pool: 'light', desc: '每一层替你挡下一次致命伤：留一颗心、清空敌方子弹，接着三秒不会受伤，护盾补上', apply(s) { s.guardian += 1; } },
  { id: 'mingjing', name: '八咫镜', pool: 'light', desc: '打中你的敌方子弹有 30% 概率被弹回去，变成你的金色火花', apply(s) { s.reflect += 1; } },
  { id: 'gudeng', name: '神灯', pool: 'light', desc: '一盏绕着你转的灯：灯光里的敌方子弹会被净化，被灯光照着的敌人受到的伤害 +30%', apply(s) { s.lamp += 1; } },
  { id: 'yuhua', name: '六翼', pool: 'light', desc: '获得飞行（无视石块和尖刺），火花变成灵体、穿过石块，移速 +15%', apply(s) { s.flying = true; s.spirit = 1; s.speed *= 1.15; } },

  // ---- 商店专属（pool: 'shop'）：只在商店的第二个货架上卖 ----
  { id: 'suma', name: '苏摩酒', pool: 'shop', desc: '心之容器 +1，并回满血', onPickup(g) { g.addContainer(1); g.player.hp = g.player.maxHp; } },
  { id: 'zhangbu', name: '赫尔墨斯的账簿', pool: 'shop', desc: '每下一层，白得 5 枚银币', apply(s) { s.ledger += 1; } },
  { id: 'jubao', name: '聚宝盆', pool: 'shop', desc: '每清空一个房间，多得 1 枚银币', apply(s) { s.piggy += 1; } },
  { id: 'huoyao', name: '火药桶', pool: 'shop', desc: '立刻得 5 颗炸弹，以后每下一层再送 2 颗', apply(s) { s.powder += 1; }, onPickup(g) { g.player.bombs = Math.min(99, g.player.bombs + 5); } },
  { id: 'yaoshi', name: '圣彼得的钥匙', pool: 'shop', desc: '立刻得 3 把钥匙；开上锁的宝箱不再消耗钥匙', apply(s) { s.skeleton += 1; }, onPickup(g) { g.player.keys = Math.min(99, g.player.keys + 3); } },
  { id: 'modao', name: '磨剑石', pool: 'shop', desc: '伤害 +0.7，射速略微提高', apply(s) { s.dmg += 0.7; s.fireDelay *= 0.92; } },
  { id: 'buquan', name: '不老泉', pool: 'shop', desc: '每下一层，红心回满', apply(s) { s.spring += 1; } },

  // ---- 主动道具：按 Q 使用，清房间充能，一次只能带一个 ----
  { id: 'jingtang', name: '末日号角', active: true, charge: 2, desc: '一吹：全房敌人受到重创并眩晕 4 秒（Boss 2 秒），敌方子弹全部清空',
    use(g) { const dmg = 30 + 12 * g.floor + g.playerDmg() * 4; for (const e of [...g.enemies]) { e.stunT = e.boss ? 120 : 240; g.damageEnemy(e, dmg); } g.bullets = []; g.zones = []; g.shake = 12;
      g.fx.push({ k: 'boom', x: g.player.x, y: g.player.y, r: 260, t: 20, max: 20, big: true }); return true; } },
  { id: 'kelou', name: '时之沙', active: true, charge: 3, desc: '时间停 6 秒：敌人静止，你照常行动；场上的敌方子弹当场化成沙',
    use(g) { g.freeze = 360; g.bullets = []; return true; } },
  { id: 'qianzi', name: '千手', active: true, charge: 3, desc: '向四面八方喷出五圈火花，每发 2.5 倍伤害、穿透三个敌人；出手的一秒内你不会受伤',
    use(g) { const p = g.player, dmg = g.playerDmg() * 2.5;
      for (const sp of [4.5, 5.5, 6.5, 7.5, 8.5]) for (let k = 0; k < 12; k++) { const a = (k * Math.PI) / 6 + sp;
        g.shots.push({ x: p.x, y: p.y, vx: Math.cos(a) * sp, vy: Math.sin(a) * sp, r: 8, dmg, life: 70, maxLife: 70, pierce: 3, bounce: 0, hit: [], child: true }); }
      p.iframes = Math.max(p.iframes, 60); g.shake = 8; return true; } },
  { id: 'jingang', name: '金刚杵', active: true, charge: 3, desc: '因陀罗的雷：一道雷劈在每个敌人头上，造成 8 倍伤害并眩晕 1.5 秒',
    use(g) { const dmg = g.playerDmg() * 8;
      for (const e of [...g.enemies]) { g.fx.push({ k: 'pillar', x: e.x, y: e.y, t: 18, max: 18 }); e.stunT = Math.max(e.stunT || 0, e.boss ? 45 : 90); g.damageEnemy(e, dmg); }
      g.shake = 10; g.sfx.push('boom'); return true; } },
  { id: 'ganlu', name: '甘露瓶', active: true, charge: 4, desc: '观音的净瓶：回一颗红心并得一层护盾；红心是满的就改得半颗魂心',
    use(g) { const p = g.player; if (p.hp < p.maxHp) p.hp = Math.min(p.maxHp, p.hp + 2); else g.addSoul(1); p.shield = 1;
      g.fx.push({ k: 'ring', x: p.x, y: p.y, r: 40, t: 14, max: 14 }); return true; } },
  { id: 'gaigao', name: '纺锤', active: true, charge: 4, desc: '命运的纺锤：把房间里所有待拾取、待出售的道具换成别的',
    use(g) { const list = [...g.room.pedestals, ...g.room.goods.filter(k => k.kind === 'item')];
      if (!list.length) return false;
      for (const k of list) { k.item = g.rollItem(k.pool || 'main');/* 房里摆着的（包括它自己原来那件）都不会再抽到 */ if (k.cost) k.cost = ITEMS.find(i => i.id === k.item).weapon ? 2 : 1; g.fx.push({ k: 'boom', x: k.x, y: k.y - 10, r: 30, t: 12, max: 12 }); }
      return true; } },
];

// 按层数顺序出场
// 禁室 / 净室除了专属道具，还会出这些普通池里的道具
export const SHARED_POOL = {
  dark: ['duanzhang', 'qingyan', 'bifeng', 'fengao', 'sajin', 'leiwen'],
  light: [], // 净室只出净室专属的道具：进来的门槛高，不拿普通池的东西充数
  shop: ['boyu', 'tanmo2', 'zhuji', 'huiyan'],
};

// 房间里的交互物：顶着它走就会触发（房间清空后才能用）
export const PROPS = {
  pot: { name: '陶瓮', desc: '打几下就碎，偶尔掉出东西' },
  beggar: { name: '托钵僧', cost: '1 银币', desc: '顶着他走，每次施舍 1 枚银币。偶尔回赠小东西，给得够多会送你一件道具然后离开' },
  smith: { name: '守门人', cost: '1 钥匙', desc: '顶着他走，每次给 1 把钥匙。可能回赠宝箱，运气好直接给一件道具' },
  ghoul: { name: '饿鬼', cost: '半颗红心', desc: '顶着它走，每次喂它半颗心：先扣红心，红心扣光了扣魂心，不会喂到死。可能吐出魂心，喂够了给一件契约室的道具' },
  slot: { name: '神谕', cost: '1 银币', desc: '顶着三脚鼎走，每次投 1 枚银币求一次神谕：可能落空，可能出心、钥匙、炸弹、银币、泥板或灵药，极小概率出道具' },
  altar: { name: '血祭坛', cost: '半颗红心', desc: '献够四次以后，祭坛每次都有可能碎裂，碎出一块血晶（心之容器 +1、移速 +10%）或一把祭刀（随身献血的主动道具）。顶着它走，每次献出半颗心（先扣红心，红心扣光了扣魂心，总会给你留半颗），换 1 到 3 枚银币。酒神狂和迦梨之舌让回报翻倍' },
  censer: { name: '香炉', cost: '3 银币', desc: '顶着它走，花 3 枚银币上一炷香，随机求得一个祈福，持续到离开这一层。再上一炷会换成新的' },
  lock: { name: '锁闸', cost: '1 钥匙', desc: '一道上了锁的石闸，后面围着东西。顶着它走，用 1 把钥匙打开；也可以用炸弹把旁边的石头炸开' },
  box: { name: '奉纳箱', cost: '1 银币', desc: '顶着它走，每次投 1 枚银币。本局每累计投满 10 枚，幸运永久 +1' },
};

export const BOSSES = [
  { id: 'cuozi', name: '刻耳柏洛斯', hp: 220, r: 34, color: '#3a2f33',
    desc: '冥府的三头犬：不撞人。绕着你踱步，三个头轮流吐火；站定发红后喷出一道横扫的火舌，并召唤小鬼。' },
  { id: 'zhuangding', name: '斯芬克斯', hp: 320, r: 36, color: '#c9a14a',
    desc: '盘踞房间中央出谜题：轮流放环形弹、螺旋弹、扇形弹。' },
  { id: 'duyu', name: '耶梦加得', hp: 400, r: 26, color: '#4f7a5a',
    desc: '尘世巨蟒：高速折线冲刺，每次停下喷出扇形弹，定期召唤蝇魔。' },
  { id: 'shuangzi', name: '风神与雷神', hp: 260, r: 28, color: '#3d6b4f',
    desc: '风神贴身追击，雷神远程放电。打倒一个，另一个狂暴。' },
  { id: 'wuzishu', name: '混沌', hp: 760, r: 40, color: '#1b1b24',
    desc: '太初的无面者，三个阶段：弹幕、瞬移加螺旋弹、全面加速。' },
];

// 每层的 Boss 从"这一层的主 Boss + 下面 floor 相同的"里随机抽一个。
// trial: true 的是佛、菩萨、明王——他们不是敌人，是来考验你的；打赢了显示"考验通过"。
export const EXTRA_BOSSES = [
  { id: 'meidusha', name: '美杜莎', hp: 230, r: 28, color: '#4f8a5a', floor: 1,
    desc: '慢慢游过来，定住身子后沿一条直线喷出石化的目光；半血后目光分成三道。' },
  { id: 'minuotao', name: '弥诺陶洛斯', hp: 260, r: 32, color: '#7a4a2a', floor: 1,
    desc: '劈斧和冲撞轮着来：劈斧前你脚下先亮圈；冲撞只冲一次，先亮出冲锋线，撞墙后震落碎石，自己也晕上一阵。' },
  { id: 'anubis', name: '阿努比斯', hp: 300, r: 28, color: '#1c1a22', floor: 2,
    desc: '在房间里瞬移，落地就朝你打出一排快弹，还会唤起泥偶。' },
  { id: 'khepri', name: '凯布利', hp: 280, r: 26, color: '#1f8a82', floor: 2,
    desc: '推日轮的圣甲虫：滚出会在墙上反弹的大日轮，房间里的日轮越来越多。' },
  { id: 'fenrir', name: '芬里尔', hp: 380, r: 30, color: '#8a9098', floor: 3,
    desc: '绕着你飞奔的巨狼，蹲身之后猛扑过来，落地溅出冰碴；每扑三次长嚎一声唤来小鬼。' },
  { id: 'ymir', name: '尤弥尔', hp: 460, r: 38, color: '#7fb0d0', floor: 3,
    desc: '霜巨人：走得很慢，一跺脚地上就炸开一圈冰柱（红圈预警），还会扔大冰块。' },
  { id: 'moluo', name: '魔罗', hp: 420, r: 30, color: '#6b2a7a', floor: 4,
    desc: '扰乱修行的魔王：绕着你游走放花箭，不断幻化出分身，真身混在其中。' },
  { id: 'budong', name: '不动明王', hp: 440, r: 30, color: '#1f3a6b', floor: 4, trial: true,
    desc: '一步不动：在你脚下点起久久不灭的火，挥剑扫出一道旋转的弹幕，还会甩出羂索把你往他身边拽。' },
  { id: 'dizang', name: '地藏', hp: 400, r: 28, color: '#8a6a2f', floor: 4, trial: true,
    desc: '锡杖一顿，一圈带缺口的波纹荡开，你得从缺口钻过去；他身边跟着地狱里的鬼火。' },
  { id: 'guanyin', name: '千手观音', hp: 620, r: 34, color: '#e8e2d0', floor: 5, trial: true,
    desc: '千手齐出：旋转的多臂弹幕会中途反向；净瓶甘露化作一片落点；最后是内外两圈莲华。' },
  { id: 'rulai', name: '如来', hp: 700, r: 40, color: '#e0b84a', floor: 5, trial: true,
    desc: '端坐莲台不动。五指连按（你跳不出他的手掌心），金轮一圈圈荡开，半血后佛光不断。' },
];
// 岔路和后两层的 Boss
export const NEW_BOSSES = [
  { id: 'izanami', name: '伊邪那美', hp: 330, r: 28, color: '#5a3a5a', realm: 'yomi',
    desc: '黄泉的女主人：拖着腐朽的身子慢慢追你，放出散开的怨火，不断唤来黄泉丑女；半血后你脚下会烂出久久不散的秽土。' },
  { id: 'orochi', name: '八岐大蛇', hp: 380, r: 36, color: '#2f6b4a', realm: 'yomi',
    desc: '八个头轮流朝你吐火，隔一阵八头齐喷，铺满半个房间。它自己几乎不挪窝。' },
  { id: 'gonggong', name: '共工', hp: 480, r: 32, color: '#2a5a8a', realm: 'buzhou',
    desc: '怒触不周山：蓄力后一头撞过来，撞到墙上天就塌一块，落石砸满房间；撞之前先推来一道留着缺口的水墙。' },
  { id: 'xingtian', name: '刑天', hp: 460, r: 30, color: '#8a4a2a', realm: 'buzhou',
    desc: '没有头，以乳为目、以脐为口。举盾逼近时几乎打不动他，抡斧时才露出破绽；斧风是一大片扇形弹。' },
  { id: 'mictlan', name: '米克特兰特库特利', hp: 620, r: 32, color: '#d8d2c0', realm: 'mictlan',
    desc: '骷髅死神：骨刺沿着你所在的横排和竖列破土而出（先亮红圈），再放一圈骨弹，还会唤起死者。' },
  { id: 'quetzal', name: '羽蛇神', hp: 640, r: 28, color: '#2f9a6a', realm: 'mictlan',
    desc: '在房间里蜿蜒横飞，一路朝上下两边抖落羽毛；飞够两趟就停下来，刮起两圈旋风。' },
  { id: 'ereshkigal', name: '埃列什基伽勒', hp: 600, r: 30, color: '#3a2f5a', realm: 'kur',
    desc: '冥界女王：一堵堵弹墙从房间四边压过来，每堵墙只留一个缺口；她自己不紧不慢地朝你放三连弹。' },
  { id: 'tiamat', name: '提亚马特', hp: 700, r: 40, color: '#1f6b7a', realm: 'kur',
    desc: '咸海之母：盘在房间中央，甩出两臂螺旋的咸水，掀起成片的潮涌，并不停地生出怪物。' },
  // ---- 靠机制而不是靠弹幕的 Boss ----
  { id: 'cyclops', name: '波吕斐摩斯', hp: 250, r: 34, color: '#8a6a4a', realm: 'hades',
    desc: '独眼巨人：先朝你扔几块巨石（落点有红圈），石头会留在地上；然后独眼射出一道横扫的光束——光束穿不过石头，躲到他自己扔的石头后面去。' },
  { id: 'nidhogg', name: '尼德霍格', hp: 340, r: 30, color: '#3a4a3a', realm: 'nifl',
    desc: '啃食树根的毒龙：钻在地下追你，这时候打不到它；地面鼓包亮红圈后破土而出，四周跟着炸开一圈地刺。只有露头的这一阵能打，它还会甩头咬你一口。' },
  { id: 'xirang', name: '息壤', hp: 200, r: 36, color: '#8a6a3a', realm: 'buzhou',
    desc: '自己会生长的土：满屋弹跳，隔一阵砸地一次。打碎了不会死，而是裂成两团小的，小的再裂成更小的——越打越多，越小越快。' },
  { id: 'rahu', name: '罗睺', hp: 380, r: 30, color: '#3a2a5a', realm: 'naraka',
    desc: '吞日月的魔星：一圈宝珠绕身飞转，替他挡下你的火花。宝珠发亮后会被他甩出去再收回来，甩出去的这一阵他身边没有遮挡，是下手的时候。' },
  { id: 'taotie', name: '饕餮', hp: 420, r: 36, color: '#6a4a2a', realm: 'buzhou',
    desc: '什么都吞的凶兽：张嘴猛吸，把你往它嘴里拽，这时候射过去的火花全被它吞掉；吸完把吞下的火花一口喷还给你，然后撑得动不了、受到的伤害加倍。它吸气时别开火。' },
  { id: 'nyx', name: '倪克斯', hp: 680, r: 30, color: '#1a1a3a', realm: 'void',
    desc: '夜之女神：没入黑暗又在别处现身，现身时炸开一圈星弹；星星会从天上成片落下。' },
  { id: 'pangu', name: '盘古', hp: 1150, r: 42, color: '#6b5a3a', realm: 'hongmeng',
    desc: '开天辟地的巨人，三个阶段：抡斧开天（一条直线的裂口）、踏足辟地（一圈圈向外的震波）、身化万物（风雷日月一齐压来）。' },
  { id: 'nuwa', name: '女娲', hp: 1050, r: 36, color: '#c9824a', realm: 'butian', trial: true,
    desc: '人首蛇身的造物者，三个阶段：五色石连珠、抟土造人加蛇尾横扫、最后天漏了——碎石如雨。' },
];
export const ALL_BOSSES = [...BOSSES, ...EXTRA_BOSSES, ...NEW_BOSSES];

export const ENEMIES = {
  dot: { name: '小鬼', hp: 10, speed: 1.3, r: 13, cost: 1 },
  mini: { name: '鬼仔', hp: 5, speed: 1.6, r: 9, cost: 1 },
  gnat: { name: '蝇魔', hp: 5, speed: 2.0, r: 9, cost: 1, flying: true },
  spitter: { name: '石像鬼', hp: 14, speed: 0.6, r: 14, cost: 2 },
  charger: { name: '牛头怪', hp: 18, speed: 0.7, r: 14, cost: 2 },
  blob: { name: '泥偶', hp: 22, speed: 1.0, r: 17, cost: 2 },
  glyph: { name: '邪眼', hp: 16, speed: 1.4, r: 14, cost: 2, flying: true },
  wisp: { name: '鬼火', hp: 8, speed: 0.9, r: 10, cost: 1, flying: true },   // 第三层起：死时炸出一圈子弹
  yaksha: { name: '夜叉', hp: 20, speed: 1.2, r: 14, cost: 2 },              // 第四层起：会朝你猛扑
  illusion: { name: '魔罗幻影', hp: 6, speed: 1.2, r: 22, cost: 99, flying: true },

  // ---- 各界域自己的小怪 ----
  // ai：复用哪一套行为（dot 追人 / gnat 蛇行 / charger 直线冲撞 / yaksha 蹲身猛扑 / glyph 满屋弹跳 / illusion 绕圈射击 / hop 一跳一跳 / shooter 保持距离射击 / blink 瞬移 / turret 原地放环）
  // 冥府（希腊）
  skeleton: { name: '骷髅兵', hp: 14, speed: 1.0, r: 13, cost: 2, ai: 'shooter', shot: { rate: 130, n: 1, sp: 3.4 }, keep: [110, 240] },
  harpy: { name: '鹰身女妖', hp: 12, speed: 1.5, r: 12, cost: 2, flying: true, ai: 'yaksha' },
  // 杜阿特（埃及）
  mummy: { name: '木乃伊', hp: 30, speed: 0.75, r: 15, cost: 3, ai: 'dot', split: ['scarab', 2] },   // 死后爬出两只圣甲虫
  scarab: { name: '圣甲虫', hp: 4, speed: 2.3, r: 8, cost: 1, ai: 'gnat' },
  cobra: { name: '眼镜蛇', hp: 14, speed: 0.5, r: 13, cost: 2, ai: 'shooter', shot: { rate: 120, n: 3, spread: 0.45, sp: 3 }, keep: [90, 320] },
  // 黄泉（日本）
  kappa: { name: '河童', hp: 18, speed: 1.1, r: 13, cost: 2, ai: 'hop' },
  chochin: { name: '提灯妖', hp: 10, speed: 1.1, r: 12, cost: 2, flying: true, ai: 'illusion' },
  // 尼福尔海姆（北欧）
  draugr: { name: '尸鬼', hp: 28, speed: 0.9, r: 15, cost: 3, ai: 'dot', enrage: true },              // 半血后发狂，跑得飞快
  frost: { name: '冰灵', hp: 12, speed: 1.3, r: 12, cost: 2, flying: true, ai: 'glyph', ring: 3, deathRing: 4 },
  // 那落迦（印度）
  preta: { name: '饿鬼', hp: 8, speed: 1.9, r: 10, cost: 1, ai: 'dot' },
  firewheel: { name: '火轮', hp: 14, speed: 1.6, r: 13, cost: 2, flying: true, ai: 'glyph', ring: 0 },   // 只管横冲直撞
  // 不周山（华夏）
  jiangshi: { name: '僵尸', hp: 22, speed: 1.2, r: 14, cost: 2, ai: 'hop' },
  stonelion: { name: '石狮', hp: 26, speed: 0.7, r: 15, cost: 3, ai: 'charger' },
  // 米克特兰（阿兹特克）
  skull: { name: '飞颅', hp: 10, speed: 1.4, r: 11, cost: 2, flying: true, ai: 'illusion' },
  jaguar: { name: '豹武士', hp: 22, speed: 1.35, r: 14, cost: 2, ai: 'yaksha' },
  // 库尔（苏美尔）
  scorpion: { name: '蝎人', hp: 20, speed: 0.8, r: 14, cost: 2, ai: 'shooter', shot: { rate: 115, n: 3, spread: 0.3, sp: 3.3 }, keep: [130, 300] },
  gallu: { name: '迦鲁', hp: 16, speed: 1.2, r: 13, cost: 2, ai: 'blink' },                            // 冥界的拘魂鬼：会突然出现在你身边
  // 太初深渊
  shade: { name: '虚影', hp: 14, speed: 1.3, r: 13, cost: 2, flying: true, ai: 'blink' },
  starspawn: { name: '星胎', hp: 24, speed: 0, r: 15, cost: 3, ai: 'turret', ring: 8, rate: 130 },
  // 须弥山（佛国）
  guardian: { name: '护法力士', hp: 28, speed: 0.75, r: 15, cost: 3, ai: 'charger' },
  apsara: { name: '飞天', hp: 12, speed: 1.2, r: 12, cost: 2, flying: true, ai: 'shooter', shot: { rate: 110, n: 2, spread: 0.35, sp: 2.8 }, keep: [150, 300] },
  // 鸿蒙 / 补天台
  mote: { name: '混沌之气', hp: 16, speed: 1.5, r: 13, cost: 2, flying: true, ai: 'glyph', ring: 4 },
  clay: { name: '泥人', hp: 20, speed: 1.0, r: 15, cost: 2, ai: 'dot', split: ['mini', 2] },           // 女娲抟土造的人
  stonespirit: { name: '五色石灵', hp: 22, speed: 0, r: 14, cost: 3, ai: 'turret', ring: 5, rate: 110 },
};
for (const [k, d] of Object.entries(ENEMIES)) d.ai ||= k;
ENEMIES.wisp.deathRing = 6; ENEMIES.blob.split = ['mini', 2]; ENEMIES.glyph.ring = 4;

// 每个界域出哪些小怪：通用的小鬼之外，主要是自己神话里的东西
export const REALM_ENEMIES = {
  hades: ['dot', 'gnat', 'spitter', 'charger', 'skeleton', 'harpy'],
  duat: ['dot', 'mummy', 'scarab', 'cobra', 'blob', 'scarab'],
  yomi: ['dot', 'kappa', 'chochin', 'wisp', 'kappa', 'gnat'],
  nifl: ['dot', 'draugr', 'frost', 'glyph', 'wisp', 'charger'],
  naraka: ['preta', 'preta', 'firewheel', 'yaksha', 'spitter', 'wisp'],
  buzhou: ['dot', 'jiangshi', 'jiangshi', 'stonelion', 'blob', 'glyph'],
  mictlan: ['skull', 'jaguar', 'skeleton', 'scarab', 'wisp', 'jaguar'],
  kur: ['scorpion', 'gallu', 'mummy', 'blob', 'glyph', 'gallu'],
  void: ['shade', 'starspawn', 'glyph', 'wisp', 'gnat', 'shade'],
  sumeru: ['guardian', 'apsara', 'yaksha', 'firewheel', 'preta', 'apsara'],
  hongmeng: ['mote', 'shade', 'starspawn', 'draugr', 'mote', 'jiangshi'],
  butian: ['clay', 'stonespirit', 'mote', 'apsara', 'clay', 'jiangshi'],
};

// ===== 一次性消耗品：口袋里只能放一个，按 F 使用 =====

// 字符（卡牌）：效果写在明面上
const warpTo = type => g => {
  if (!g.room.cleared) return false; // 战斗中用不了传送
  const r = [...g.rooms.values()].find(r => r.type === type);
  if (!r || r === g.room) return false;
  r.locked = false; if (r.hidden) r.revealed = true;
  g.warp(r);
  return true;
};
export const CARDS = [
  { id: 'dun', glyph: '遁', desc: '传送回本层的起始房间（战斗中不能用）', use: warpTo('start') },
  { id: 'cang', glyph: '藏', desc: '传送到本层的宝藏房，上了锁也照进（战斗中不能用）', use: warpTo('treasure') },
  { id: 'shi', glyph: '市', desc: '传送到本层的渡口商店（战斗中不能用）', use: warpTo('shop') },
  { id: 'xiong', glyph: '凶', desc: '直接传送到 Boss 房门口（战斗中不能用）', use: warpTo('boss') },
  { id: 'ming', glyph: '明', desc: '看清整层地图，密室的墙也一并打通',
    use(g) { for (const r of g.rooms.values()) { r.seen = true; if (r.hidden) r.revealed = true; } return true; } },
  { id: 'bao', glyph: '爆', desc: '重创房间里的所有敌人，并清空敌方子弹',
    use(g) { for (const e of g.enemies) g.damageEnemy(e, 40 + 10 * g.floor); g.bullets = []; g.shake = 14;
      g.fx.push({ k: 'boom', x: g.player.x, y: g.player.y, r: 300, t: 22, max: 22, big: true }); return true; } },
  { id: 'yu', glyph: '愈', desc: '回满所有红心', use(g) { const p = g.player; if (p.hp >= p.maxHp) return false; p.hp = p.maxHp; return true; } },
  { id: 'cai', glyph: '财', desc: '获得 8 枚银币', use(g) { g.player.coins = Math.min(99, g.player.coins + 8); return true; } },
  { id: 'fu', glyph: '复', desc: '把房间里地上的掉落物全部复制一份（宝箱除外）',
    use(g) { const list = g.room.pickups.filter(k => k.type !== 'chest' && k.type !== 'lchest').slice(0, 12);
      if (!list.length) return false;
      for (const k of list) g.spawnPickup(k.type, k.x, k.y, 4, { id: k.id }); return true; } },
  { id: 'dun2', glyph: '盾', desc: '10 秒内不受任何伤害', use(g) { g.player.invuln = 600; return true; } },
  { id: 'kuang', glyph: '狂', desc: '在离开这个房间之前，伤害翻倍', use(g) { g.player.rage = true; return true; } },
  { id: 'yao', glyph: '钥', desc: '获得 2 把钥匙和 2 个炸弹', use(g) { g.player.keys += 2; g.player.bombs += 2; return true; } },
  { id: 'chong', glyph: '充', desc: '把主动道具立刻充满',
    use(g) { const p = g.player; if (!p.active) return false; p.charge = 99; return true; } },
];

// 丹药：外观和效果的对应关系每局随机，吃过一次才认得。偶数位是好的，紧跟着的奇数位是它对应的坏版本
export const PILLS = [
  { name: '力量灵药', desc: '伤害 +0.6', apply(g) { g.player.mods.dmg += 0.6; } },
  { name: '虚弱灵药', desc: '伤害 -0.4', apply(g) { g.player.mods.dmg -= 0.4; } },
  { name: '疾射灵药', desc: '射速提高', apply(g) { g.player.mods.rate *= 0.88; } },
  { name: '迟缓灵药', desc: '射速降低', apply(g) { g.player.mods.rate *= 1.12; } },
  { name: '轻盈灵药', desc: '移速提高', apply(g) { g.player.mods.speed *= 1.1; } },
  { name: '沉重灵药', desc: '移速降低', apply(g) { g.player.mods.speed *= 0.92; } },
  { name: '生命灵药', desc: '心之容器 +1', apply(g) { const p = g.player; g.addContainer(1); } },
  { name: '枯萎灵药', desc: '心之容器 -1（至少留一颗）', apply(g) { const p = g.player; if (p.maxHp > 2) { p.maxHp -= 2; p.hp = Math.min(p.hp, p.maxHp); } } },
  { name: '幸运灵药', desc: '幸运 +1', apply(g) { g.player.mods.luck += 1; } },
  { name: '厄运灵药', desc: '幸运 -1', apply(g) { g.player.mods.luck -= 1; } },
  { name: '治愈灵药', desc: '回满所有红心', apply(g) { g.player.hp = g.player.maxHp; } },
  { name: '苦涩灵药', desc: '失去半颗红心（不会致死）', apply(g) { if (g.player.hp > 1) g.player.hp--; } },
  { name: '启示灵药', desc: '认出本局所有灵药', apply(g) { for (let i = 0; i < PILLS.length; i++) g.pillKnown.add(i); } },
  { name: '迷途灵药', desc: '一阵眩晕，被随机传送到一个去过的房间', apply(g) {
    if (!g.room.cleared) return;
    const list = [...g.rooms.values()].filter(r => r.visited && r.cleared && r !== g.room);
    if (list.length) g.warp(g.pick(list)); } },
];

// 界域：每一层是某个神话里的一处地方。theme 是画面用的主题。
export const REALM = {
  hades: { name: '冥府', from: '希腊', theme: 'greek' },
  duat: { name: '杜阿特', from: '埃及', theme: 'egypt' },
  yomi: { name: '黄泉', from: '日本', theme: 'yomi' },
  nifl: { name: '尼福尔海姆', from: '北欧', theme: 'norse' },
  naraka: { name: '那落迦', from: '印度', theme: 'naraka' },
  buzhou: { name: '不周山', from: '华夏', theme: 'buzhou' },
  mictlan: { name: '米克特兰', from: '阿兹特克', theme: 'mictlan' },
  kur: { name: '库尔', from: '苏美尔', theme: 'kur' },
  void: { name: '太初深渊', from: '创世之前', theme: 'void' },
  sumeru: { name: '须弥山', from: '佛国', theme: 'sumeru' },
  hongmeng: { name: '鸿蒙', from: '开天之前', theme: 'hongmeng', end: '天地已开' },
  butian: { name: '补天台', from: '华夏', theme: 'butian', end: '苍天已补' },
};
// 一局七层。有两个选项的那一层是岔路：上一层 Boss 房里会开出两个下行口，走哪个由你定。
export const STAGES = [['hades'], ['duat', 'yomi'], ['nifl'], ['naraka', 'buzhou'], ['mictlan', 'kur'], ['void', 'sumeru'], ['hongmeng', 'butian']];
const OLD_REALM = ['hades', 'duat', 'nifl', 'naraka', 'void'];
const MOVED = { shuangzi: 'yomi', guanyin: 'sumeru', rulai: 'sumeru' }; // 风神雷神回日本，佛菩萨上须弥山

// 香炉求来的祈福：只在这一层有效
export const BLESSINGS = [
  { name: '勇猛', desc: '伤害 +1', dmg: 1 },
  { name: '精进', desc: '射速提高', rate: 0.8 },
  { name: '轻安', desc: '移速提高', speed: 1.15 },
  { name: '福报', desc: '幸运 +2', luck: 2 },
  { name: '护持', desc: '每个房间一层护盾（护盾最多一层）', shield: 1 },
];
for (const b of ALL_BOSSES) b.realm = MOVED[b.id] || b.realm || OLD_REALM[(b.floor || BOSSES.indexOf(b) + 1) - 1];

// ---------- 不进任何道具池的道具：只能从特定的地方得到 ----------
// 单独放一张表（不并进 ITEMS），这样道具池、估值网络的输入都不受影响。
export const EXTRA_ITEMS = [
  // ---- 后加的净室专属（pool: 'light'）。净室的路线：不受伤、魂心多，就越来越强 ----
  // 金乌是净室的招牌：整局游戏里最强的单件之一，值得为它忍住不做禁室的交易
  { id: 'jinwu', name: '金乌', pool: 'light', desc: '三足的太阳神鸟住进了你的火种：伤害 ×2，火花变大、变成追着敌人飞的金色日焰，射速略降；心之容器 +1 并回满血',
    apply(s) { s.dmgMult *= 2; s.shotSize *= 1.4; s.homing += 1; s.fireDelay *= 1.25; s.sunfire = 1; }, onPickup(g) { g.addContainer(1); g.player.hp = g.player.maxHp; } },
  { id: 'qilin', name: '麒麟角', pool: 'light', desc: '小怪碰到你不再伤你，而是被撞开并受伤（Boss 的冲撞照旧）。可以放心贴身打了', apply(s) { s.qilin = 1; } },
  { id: 'yuegui', name: '约柜', pool: 'light', desc: '每无伤清完一个房间，伤害永久 +0.15', apply(s) { s.ark = 1; } },
  { id: 'wugou', name: '无垢', pool: 'light', desc: '红心全满的时候：伤害 ×1.3、射速 +20%。掉了红心就失效，补满再生效（魂心替你挨的打不算）', apply(s) { s.pure = 1; } },
  { id: 'shengyong', name: '圣咏', pool: 'light', desc: '每进一个有敌人的房间，所有敌人先被定住两秒半（Boss 一秒）', apply(s) { s.hymn = 1; } },
  // 血祭坛献够四次以后有概率碎裂，碎出下面两件之一
  { id: 'xuejing', name: '血晶', pool: 'altar', desc: '祭坛碎裂后凝出的一块血晶：心之容器 +1 并回一颗心，移速 +10%',
    apply(s) { s.speed *= 1.1; }, onPickup(g) { g.addContainer(1, 2); } },
  { id: 'jidao', name: '祭刀', pool: 'altar', active: true, charge: 0, desc: '随身的血祭，不用充能，随时能用：每按一次献出半颗心（先扣红心，红心扣光了扣魂心，总会留半颗），换 1 到 3 枚银币。迦梨之舌、酒神狂会让回报翻倍',
    use(g) { return g.bleedForCoins(); } },
];

for (const it of EXTRA_ITEMS) it.extra = true; // 标一下：估值网络没见过它们

// ---------- 手工设计的房间 ----------
// 每个房间是 15×9 的一张图，地形和怪的站位是配套设计的。
//   .  空地    #  石块    ^  尖刺    o  陶瓮    L  锁闸（用一把钥匙打开）
//   $  围起来的东西：有锁闸的房间里是好东西（宝箱、金币、魂心），四周是石头的放宝箱一类，是尖刺的放心 / 钥匙之类
// w：出现的权重（默认 1）。围着东西的房间权重低一些，免得满地都是
//   怪的站位（进房时按预算从前往后填，离你进门的位置太近的不填）：
//   M 近战追人的   S 远程的   T 不动的炮台   C 冲撞 / 猛扑的   H 跳着走的   F 会飞的
// 中间一横一竖（第 5 行、第 8 列）必须留空：那是四个门之间的路。生成时会随机左右、上下翻转。
// min：从第几层开始出现
export const ROOM_TEMPLATES = [
  { name: '掩体炮台', map: [ // 四个角各一座炮台，背靠一道石墙，从墙后打不到它
    '...............', '.#T.........T#.', '.#...........#.', '...............', '...............', '...............', '.#...........#.', '.#T.........T#.', '...............'] },
  { name: '冲锋走廊', map: [ // 两排石墙夹出长走廊，冲撞的怪守在走廊两头
    '...............', '.####.....####.', '...............', 'C.............C', '...............', 'C.............C', '...............', '.####.....####.', '...............'] },
  { name: '刺环射手', w: 0.6, min: 2, map: [ // 射手站在尖刺围着的小岛上：走过去要挨扎，只能对射，或者飞过去
    '...............', '..^^^.....^^^..', '..^S^.....^S^..', '..^^^.....^^^..', '...............', '...............', '.....M...M.....', '...............', '...............'] },
  { name: '石柱林', map: [ // 规整的石柱，飞怪在柱子之间穿来穿去，你的火花老被柱子挡住
    '...............', '..#..#...#..#..', '.....F...F.....', '..#..#...#..#..', '...............', '..#..#...#..#..', '.....F...F.....', '..#..#...#..#..', '...............'] },
  { name: '四角伏兵', map: [ // 四个角蹲着会跳的怪，陶瓮挡着视线
    'H.o.........o.H', '...............', '..##.......##..', '...............', '...............', '...............', '..##.......##..', '...............', 'H.o.........o.H'] },
  { name: '锁闸石室', w: 0.7, map: [ // 一间上锁的石室和它的守卫：拿钥匙开闸，或者炸开、飞进去
    '...............', '.###...........', '.#$L......M....', '.###...........', '...............', '...............', '..........M....', '...............', '...............'] },
  { name: '钉板阵', min: 2, map: [ // 满地错开的尖刺，一群追人的怪逼着你在钉子之间走位
    '...............', '.^.^.^...^.^.^.', '...............', '.^.^.M...M.^.^.', '...............', '.^.^.M...M.^.^.', '...............', '.^.^.^...^.^.^.', '...............'] },
  { name: '壕沟对射', map: [ // 两道长墙，射手躲在墙后探头
    '...............', '..S.........S..', '.#####...#####.', '...............', '...............', '...............', '.#####...#####.', '..S.........S..', '...............'] },
  { name: '蜂群与炮台', map: [ // 角上的炮台封锁边路，中间一群飞怪
    'T.............T', '.#...........#.', '...............', '......F.F......', '...............', '......F.F......', '...............', '.#...........#.', 'T.............T'] },
  { name: '回廊', map: [ // 一圈断开的围墙，冲撞的怪在墙里兜圈
    '...............', '.##.##...##.##.', '.#...........#.', '.....C...C.....', '...............', '.....C...C.....', '.#...........#.', '.##.##...##.##.', '...............'] },
  { name: '刺环藏宝', w: 0.5, map: [ // 两处尖刺围着的东西，飞怪在上面盘旋：会飞的白拿，走路的拿命换
    '...............', '...........^^^.', '..F........^$^.', '...........^^^.', '...............', '.^^^...........', '.^$^........F..', '.^^^...........', '...............'] },
  { name: '陶瓮仓库', map: [ // 堆满陶瓮的库房，会跳的怪从瓮后面蹦出来
    '...............', '.oo.o.....o.oo.', '.o...........o.', '.....H...H.....', '...............', '...............', '.o...........o.', '.oo.o.....o.oo.', '...............'] },
  { name: '斜石阵', map: [ // 四道斜着的石墙把房间切成菱形，冲撞的怪从上下两头冲进来
    '...............', '.#...........#.', '..#..C...C..#..', '...#.......#...', '...............', '...#.......#...', '..#..C...C..#..', '.#...........#.', '...............'] },
  { name: '刺道', min: 2, map: [ // 中路两侧是尖刺带，射手隔着刺带放冷箭
    '...............', '.....^...^.....', '.S...^...^...S.', '.....^...^.....', '...............', '.....^...^.....', '.S...^...^...S.', '.....^...^.....', '...............'] },
  { name: '锁闸库房', w: 0.7, map: [ // 靠墙一长条库房，里面两样东西，只有一道锁闸
    '...............', '.#####.........', '.#$.$L....S....', '.#####.........', '...............', '...............', '.....M....M....', '...............', '...............'] },
  { name: '金库', w: 0.5, min: 2, map: [ // 角上一间大金库，三样东西，闸门外蹲着冲撞的怪
    '#####..........', '#$.$#..........', '#.$.L...C......', '#####..........', '...............', '...............', '..........C....', '...............', '...............'] },
  { name: '蜂巢', map: [ // 错落的石柱加四只飞怪
    '...............', '...#.......#...', '..F.........F..', '.....#...#.....', '...............', '.....#...#.....', '..F.........F..', '...#.......#...', '...............'] },
  { name: '中庭', map: [ // 四块大石台围出中庭，近战的怪从四条窄道涌进来
    '...............', '.##..M...M..##.', '.##.........##.', '...............', '...............', '...............', '.##.........##.', '.##..M...M..##.', '...............'] },
  { name: '双塔', w: 0.6, min: 2, map: [ // 两座被尖刺护着的炮台，一左一右交叉火力
    '...............', '...............', '..^^.......^^..', '..^T.......T^..', '...............', '..^^.......^^..', '......M.M......', '...............', '...............'] },
];

// ---- 难度档 ----
// d：1 简单（站位少、地形开阔，第一二层）  2 中等（第二到五层）  3 难（站位多、地形刁，第四层以后）
// realms：只在这些界域出现的专属房间（地形和站位是照着那个界域的小怪设计的）
const TIER = { 掩体炮台: 2, 冲锋走廊: 1, 刺环射手: 2, 石柱林: 1, 四角伏兵: 2, 锁闸石室: 1, 钉板阵: 2, 壕沟对射: 2, 蜂群与炮台: 2, 回廊: 2, 刺环藏宝: 1, 陶瓮仓库: 1, 斜石阵: 2, 刺道: 2, 锁闸库房: 2, 金库: 2, 蜂巢: 2, 中庭: 2, 双塔: 3 };
for (const t of ROOM_TEMPLATES) t.d = TIER[t.name] || 2;
const T = (name, d, rows, opt) => ROOM_TEMPLATES.push({ name, d, map: rows.split('/'), ...opt });
// —— 简单 ——
T('门厅', 1, '.............../.............../...#.......#.../......M.M....../.............../.............../...#.......#.../.............../...............');
T('对角哨', 1, '.............../.S............./..#............/.............../.............../.............../............#../.............S./...............');
T('三只飞虫', 1, '.............../..o.........o../.............../.....F...F...../.............../.............../.......F......./..o.........o../...............');
T('矮墙', 1, '.............../.............../..###.....###../...M.......M.../.............../.............../..###.....###../.............../...............');
T('独冲', 1, '.............../.##.........##./.............../.............../.............../.C...........C./.............../.##.........##./...............');
T('瓮中', 1, '.............../....o.....o..../...o.......o.../.....H........./.............../.........H...../...o.......o.../....o.....o..../...............');
T('双石', 1, '.............../.............../....##...##..../....##...##..../.............../..M.........M../.............../......M.M....../...............');
T('回字角', 1, '.............../.##.........##./.#...........#./....S.....S..../.............../.............../.#...........#./.##.........##./...............');
// —— 中等 ——
T('十字路口', 2, '.............../.###.S...S.###./.###.......###./.............../.............../.............../.###.......###./.###.M...M.###./...............');
T('蛇形墙', 2, '.............../.####........../......C......../..........####./.............../.####........../........C....../..........####./...............');
T('刺田', 2, '.............../..^.^.....^.^../...S.......S.../..^.^.....^.^../.............../..^.^.....^.^../...F.......F.../..^.^.....^.^../...............', { min: 2 });
T('三面炮', 2, '.............../.T...........T./.#...........#./.............../.............../.....M...M...../.............../......#.#....../......T.T......');
T('瓮阵伏击', 2, '.............../.o.o.o...o.o.o./.............../..H.........H../.............../..H.........H../.............../.o.o.o...o.o.o./...............');
T('风车', 2, '.............../...#......##.../...#.........../..##.F...F...../.............../.....F...F.##../...........#.../...##......#.../...............');
T('夹道', 2, '.............../....#.....#..../....#.....#..../.S..#.....#..S./.............../.S..#.....#..S./....#.....#..../....#.....#..../...............');
T('掩护冲锋', 2, '.............../.S.o.......o.S./...o.......o.../.............../.............../.....C...C...../.............../.............../...............');
T('锁闸军械', 2, '.............../..........####./....M.....L$.#./..........####./.............../.............../....S.....M..../.............../...............', { w: 0.6 });
T('散兵坑', 2, '.............../..#...S.S...#../.....#...#...../..#.........#../.............../..#.........#../.....#...#...../..#...M.M...#../...............');
T('刺回廊', 2, '.............../.^^^^^...^^^^^./.^...........^./.^...C...C...^./.............../.^...........^./.^...M...M...^./.^^^^^...^^^^^./...............', { min: 2 });
T('飞岛', 2, '.............../..##.......##../..##.F...F.##../.............../.............../.............../..##.F...F.##../..##.......##../...............');
// —— 难 ——
T('炮台矩阵', 3, '.............../.T..#.....#..T./....#.....#..../.....M...M...../.............../.....M...M...../....#.....#..../.T..#.....#..T./...............');
T('绞肉廊', 3, '.............../.####.^.^.####./C.............C/.............../.............../.............../C.............C/.####.^.^.####./...............');
T('交叉火力', 3, 'S.............S/..#.........#../....^.....^..../......M.M....../.............../......M.M....../....^.....^..../..#.........#../S.............S');
T('蜂房', 3, '.............../.#.F.#...#.F.#./.............../.#.F.#...#.F.#./.............../.#.F.#...#.F.#./.............../.#.F.#...#.F.#./...............');
T('围猎', 3, 'H.............H/...##.....##.../...#.......#.../.....C...C...../.............../.....C...C...../...#.......#.../...##.....##.../H.............H');
T('刺海孤岛', 3, '.............../.^^.^^...^^.^^./.^S.^^...^^.S^./.^^.........^^./.............../.^^.........^^./.^S.^^...^^.S^./.^^.^^...^^.^^./...............');
T('重围', 3, '.............../.M...M...M...M./...##.....##.../.............../.............../.............../...##.....##.../.M...M...M...M./...............');
T('炮台长廊', 3, '.............../.#T#.......#T#./.............../.....C...C...../.............../.....S...S...../.............../.#T#.......#T#./...............');
T('金库守军', 3, '#####........../#$.$#....S...../#.$.L..C......./#####........../.............../.............../.......C..M..../..........M..../...............', { w: 0.5 });
T('乱石滩', 3, '.............../.#..#.....#..#./...#..F.F..#.../.#...#...#...#./.............../.#...#...#...#./...#..H.H..#.../.#..#.....#..#./...............');
// —— 各界域专属 ——
T('冥河渡口', 1, '.............../.#.#.#...#.#.#./.............../...S.......S.../.............../.............../......M.M....../.#.#.#...#.#.#./...............', { realms: ['hades'] });        // 一排排系船的石桩，石像鬼隔着桩子吐火
T('柱廊', 1, '.............../.............../.#.#.#...#.#.#./.............../.............../.............../.#.#.#...#.#.#./....C.....C..../...............', { realms: ['hades'] });           // 两道柱廊，鹰身女妖从柱子后面扑出来
T('墓道', 1, '.............../.o.o.o...o.o.o./.............../...M.......S.../.............../...S.......M.../.............../.o.o.o...o.o.o./...............', { realms: ['duat'] });           // 两排卡诺皮克罐，木乃伊和眼镜蛇守着
T('金字塔', 2, '.............../.....##.##...../....###.###..../..F.........F../.............../..M.........M../....###.###..../.....##.##...../...............', { realms: ['duat'] });         // 上下两座阶梯状的石堆
T('鸟居参道', 1, '.............../..#.#.....#.#../......H.H....../..#.#.....#.#../.............../..#.#.....#.#../......F.F....../..#.#.....#.#../...............', { realms: ['yomi'] });       // 一对对鸟居的柱子，河童和提灯妖在参道上
T('灯笼祭', 2, '.............../..o..F...F..o../.....o...o...../..o.........o../.............../..o.........o../.....o...o...../..o..H...H..o../...............', { realms: ['yomi'] });
T('冰裂', 2, '.............../.^...........^./..^..M...M..^../...^.......^.../.............../...^.......^.../..^..F...F..^../.^...........^./...............', { realms: ['nifl'] });           // 斜着裂开的冰缝（尖刺），尸鬼和冰灵
T('冰柱阵', 2, '.............../.#..#..C..#..#./.............../.#..#.....#..#./.............../.#..#.....#..#./.............../.#..#..C..#..#./...............', { realms: ['nifl'] });
T('刀山', 2, '.............../.^^^^^...^^^^^./.............../..M..M...M..M../.............../.............../.............../.^^^^^...^^^^^./...............', { realms: ['naraka'] });         // 上下两片刀山，一群饿鬼
T('火轮道', 3, '.............../.#S.........S#./.#.....F.....#./.............../.............../.............../.#.....F.....#./.#S.........S#./...............', { realms: ['naraka'] });        // 中间留给火轮横冲直撞，石像鬼缩在石龛里
T('石狮门', 2, '.............../.....#...#...../....C#...#C..../.....#...#...../.............../.....#...#...../....H#...#H..../.....#...#...../...............', { realms: ['buzhou'] });         // 石狮蹲在门柱两侧，僵尸跟在后面
T('残垣', 3, '.............../.##.#.....#.##./.#....H.H....#./....#.....#..../.............../....#.....#..../.#....C.C....#./.##.#.....#.##./...............', { realms: ['buzhou'] });
T('骷髅架', 3, '.............../.###.......###./.....F...F...../.###.......###./.............../.###.......###./.....C...C...../.###.......###./...............', { realms: ['mictlan'] });       // 四排骷髅架，飞颅和豹武士
T('祭台', 3, '.............../..S.........S../.....^^.^^...../.....^...^...../.............../.....^...^...../.....^^.^^...../..C.........C../...............', { realms: ['mictlan'] });
T('重门', 3, '.............../...#.......#.../...#..S.S..#.../...#.......#.../.............../...#.......#.../...#..M.M..#.../...#.......#.../...............', { realms: ['kur'] });             // 冥界的重重门墙，蝎人守在门后
T('蝎穴', 3, '.............../.S.#.......#.S./...#.^...^.#.../.......M......./.............../.......M......./...#.^...^.#.../.S.#.......#.S./...............', { realms: ['kur'] });
T('星图', 3, '.............../.......T......./...#.......#.../.T...F...F...T./.............../.....F...F...../...#.......#.../.......T......./...............', { realms: ['void'] });            // 星胎排成菱形，放出交错的环形弹
T('虚空裂隙', 3, '.............../.^^.........^^./.^S.#.....#.S^./....#.....#..../.............../....#.....#..../.^S.#.....#.S^./.^^.........^^./...............', { realms: ['void'] });
T('须弥座', 3, '.............../..##...C...##../..#.........#../.....M...M...../.............../.....M...M...../..#.........#../..##...C...##../...............', { realms: ['sumeru'] });
T('转轮', 3, '.............../...o.F...F.o.../..o.........o../.....#...#...../.............../.....#...#...../..o.........o../...o.F...F.o.../...............', { realms: ['sumeru'] });
T('混沌初开', 3, '.............../.T.#.......#.T./.............../..#..H...H..#../.............../..#..M...M..#../.............../.T.#.......#.T./...............', { realms: ['hongmeng'] });
T('太初', 3, '.............../.^.#.^...^.#.^./......S.S....../.#.^.#...#.^.#./.............../.#.^.#...#.^.#./......M.M....../.^.#.^...^.#.^./...............', { realms: ['hongmeng'] });
T('五色石', 3, '.............../..#.o.....o.#../.....H...H...../..o.#.....#.o../.............../..o.#.....#.o../.....M...M...../..#.o.....o.#../...............', { realms: ['butian'] });
T('天裂', 3, '.............../.^^..........S./...^^........../.....^^.H....../.............../......H.^^...../..........^^.../.S..........^^./...............', { realms: ['butian'] });         // 一道斜贯全屋的裂缝
