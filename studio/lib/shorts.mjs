// Burned-in captions for vertical videos: a few words at a time, with the word being spoken in colour.
import { clamp, inv, ease, setFont, rrect, hex, text } from './engine.mjs'
const chunks = new WeakMap()
function build(tl, max) { const out = []; for (const s of tl.scenes) for (const l of s.lines) { let cur = []; const push = () => { if (cur.length) out.push({ s: cur[0].s, e: cur.at(-1).e, w: cur }); cur = [] }; for (const w of l.words) { if (cur.length && (cur.map(q => q.w).join(' ') + ' ' + w.w).length > max) push(); cur.push(w); if (/[.,;:?!]$/.test(w.w)) push() } push() } out.forEach((q, i) => { q.e = Math.min(out[i + 1]?.s ?? q.e + .4, q.e + .4) }); return out }
/** Call from an episode's overlay(). y = middle of the caption block */
export function captions(c, T, tl, { W = 1080, y = 1290, size = 82, max = 19, color = '#ffffff', hot = '#ffcf3f', font = 'Archivo', weight = 900 } = {}) {
  if (!chunks.has(tl)) chunks.set(tl, build(tl, max)); const q = chunks.get(tl).find(z => T >= z.s && T < z.e); if (!q) return
  const o = { size, weight, font, ls: -.01 }; c.save(); setFont(c, o); const sp = c.measureText(' ').width * 1.05, ws = q.w.map(w => c.measureText(w.w).width), tot = ws.reduce((a, b) => a + b, 0) + sp * (ws.length - 1), k = Math.min(1, (W - 130) / tot), p = ease.back(inv(q.s, q.s + .14, T)), sc = k * (.9 + .1 * p)
  c.translate(W / 2, y); c.scale(sc, sc); let x = -tot / 2; c.lineJoin = 'round'
  q.w.forEach((w, i) => { const on = T >= w.s - .03 && (i === q.w.length - 1 || T < q.w[i + 1].s - .03); c.lineWidth = size * .24; c.strokeStyle = 'rgba(5,9,16,.92)'; c.strokeText(w.w, x, size * .35); c.fillStyle = on ? hot : color; c.fillText(w.w, x, size * .35); x += ws[i] + sp }); c.restore()
}
