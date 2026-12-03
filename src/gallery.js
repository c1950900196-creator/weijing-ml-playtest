// 美术图鉴：把所有素材放大排在一页上，改画法时对着它检查。?set=heroes|enemies|bosses|world|things|icons  &z=放大倍数  &bg=底色
import { CHARACTERS } from './data.js';
import { drawHeroArt } from './art/heroes.js';
const q = new URLSearchParams(location.search), set = q.get('set') || 'heroes', Z = Number(q.get('z') || 4), BG = q.get('bg') || '#5d6672';
const SETS = {
  heroes: { cell: [64, 66], items: CHARACTERS.flatMap(c => [
    { name: c.name, draw: (x, t) => drawHeroArt(x, c.id, 0, 6, 13, t, 0, 1, false, c.id === 'liubai') },
    { name: c.name + ' 走', draw: (x, t) => drawHeroArt(x, c.id, 0, 6, 13, t, 1, 0, true, c.id === 'liubai') },
    { name: c.name + ' 背', draw: (x, t) => drawHeroArt(x, c.id, 0, 6, 13, t, -1, -1, true, c.id === 'liubai') },
  ]), cols: Number(q.get('cols') || 6) },
};
export function register(name, def) { SETS[name] = def; }
const extra = await Promise.allSettled([import('./art/gallery-sets.js')]);
if (extra[0].status === 'fulfilled') for (const [k, v] of Object.entries(extra[0].value.SETS || {})) SETS[k] = v;
document.getElementById('nav').innerHTML = Object.keys(SETS).map(k => `<a href="?set=${k}&z=${Z}">${k}</a>`).join('');
const S = SETS[set] || SETS.heroes, [cw, ch] = S.cell, cols = S.cols || 6, rows = Math.ceil(S.items.length / cols), from = Number(q.get('from') || 0), n = Number(q.get('n') || 999);
const items = S.items.slice(from, from + n), R = Math.ceil(items.length / cols);
const cv = document.getElementById('c'), dpr = Math.min(3, devicePixelRatio || 1);
cv.width = cols * cw * Z * dpr; cv.height = R * (ch + 10) * Z * dpr; cv.style.width = cols * cw * Z + 'px';
const x = cv.getContext('2d');
let t = Number(q.get('t') || 0);
function frame() {
  x.setTransform(dpr, 0, 0, dpr, 0, 0); x.fillStyle = '#22201d'; x.fillRect(0, 0, cv.width, cv.height);
  items.forEach((it, i) => {
    const cx = (i % cols) * cw * Z, cy = Math.floor(i / cols) * (ch + 10) * Z;
    x.fillStyle = it.bg || S.bg || BG; x.fillRect(cx + 2, cy + 2, cw * Z - 4, ch * Z - 4);
    x.save(); x.translate(cx + cw * Z / 2, cy + ch * Z / 2); x.scale(Z, Z); it.draw(x, t); x.restore();
    x.fillStyle = '#efe6cf'; x.font = `${11 * Z / 3}px "Songti SC",serif`; x.textAlign = 'center'; x.fillText(it.name, cx + cw * Z / 2, cy + (ch + 6.5) * Z);
  });
  if (!q.has('t')) { t++; requestAnimationFrame(frame); }
}
frame();
