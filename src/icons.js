// 道具图标：一枚圆章，章面上是这件道具的小画。
// 圆章的边告诉你它是哪一类：金边 = 被动，蓝边 = 主动（按 Q 用），红边 = 改变攻击方式。
// 章底下的小点告诉你它出自哪里：紫 = 禁室，白 = 净室，银 = 商店。
// 每件道具的画法在 art/icons-a.js 和 art/icons-b.js。
import { ITEM_MAP } from './game.js';
import { K, INK } from './art/kit.js';
import { ICONS_A } from './art/icons-a.js';
import { ICONS_B } from './art/icons-b.js';

const TAU = Math.PI * 2, ICONS = { ...ICONS_A, ...ICONS_B };
const RIM = { passive: ['#e8c05a', '#8a6420'], active: ['#5f9ad8', '#1f4a7a'], weapon: ['#e0553f', '#7a1c14'] };
const PIP = { dark: '#9a5cc9', light: '#fff6d0', shop: '#c9d2dc' };

// 画一枚道具章。s 是章的直径
export function drawItemIcon(ctx, id, x, y, s, rot = 0) {
  const it = ITEM_MAP[id], rim = RIM[it.weapon ? 'weapon' : it.active ? 'active' : 'passive'], r = s / 2;
  ctx.save(); ctx.translate(x, y); ctx.rotate(rot);
  ctx.beginPath(); ctx.arc(0, 0, r + 1.5, 0, TAU); ctx.fillStyle = INK; ctx.fill();
  ctx.beginPath(); ctx.arc(0, 0, r, 0, TAU); ctx.fillStyle = rim[0]; ctx.fill();
  ctx.save(); ctx.beginPath(); ctx.arc(0, 0, r, 0, TAU); ctx.clip(); ctx.fillStyle = rim[1]; ctx.beginPath(); ctx.arc(r * .2, r * .3, r * 1.02, 0, TAU); ctx.fill(); ctx.restore(); // 边的暗面
  ctx.beginPath(); ctx.arc(0, 0, r - Math.max(1.6, s * .075), 0, TAU); ctx.fillStyle = '#332b26'; ctx.fill(); ctx.strokeStyle = INK; ctx.lineWidth = Math.max(.8, s * .03); ctx.stroke();
  ctx.save(); ctx.beginPath(); ctx.arc(0, 0, r - Math.max(1.6, s * .075), 0, TAU); ctx.clip(); ctx.fillStyle = '#463c34'; ctx.beginPath(); ctx.arc(-r * .25, -r * .35, r * .95, 0, TAU); ctx.fill(); ctx.restore(); // 章面的亮面
  const draw = ICONS[id];
  if (draw) { const k = s / 27.5; ctx.scale(k, k); const lw = K.lw; K.lw = 1.2; draw(ctx); K.lw = lw; ctx.scale(1 / k, 1 / k); }
  else { ctx.font = `bold ${s * .5}px "Songti SC",serif`; ctx.textAlign = 'center'; ctx.textBaseline = 'middle'; ctx.fillStyle = '#f3ecd8'; ctx.fillText(it.name[0], 0, 1); } // 还没画的先用首字顶着
  if (PIP[it.pool]) { ctx.beginPath(); ctx.arc(0, r - .5, Math.max(1.8, s * .09), 0, TAU); ctx.fillStyle = PIP[it.pool]; ctx.fill(); ctx.strokeStyle = INK; ctx.lineWidth = 1; ctx.stroke(); }
  ctx.restore();
}
export const hasIcon = id => !!ICONS[id];
