// Drawing engine: easing, text, shapes, icons and the per-scene clock.
// Every draw function is a pure function of time, so frames can render in any order, in parallel.
import { createCanvas, GlobalFonts, loadImage, Path2D } from '@napi-rs/canvas'
import { readFileSync, existsSync } from 'node:fs'
import { fileURLToPath } from 'node:url'
import path from 'node:path'

export { createCanvas, loadImage, Path2D }
export const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..')
const nm = (...p) => path.join(ROOT, 'node_modules', ...p)

// ---------- fonts (all SIL Open Font License) ----------
const FONTS = [['Archivo', 'archivo', [400, 500, 600, 700, 800, 900]], ['Archivo Black', 'archivo-black', [400]], ['Anton', 'anton', [400]],
  ['Inter', 'inter', [400, 500, 600, 700, 800]], ['Instrument Serif', 'instrument-serif', [400]], ['JetBrains Mono', 'jetbrains-mono', [400, 600, 700]], ['Bricolage Grotesque', 'bricolage-grotesque', [400, 600, 700, 800]]]
for (const [fam, dir, weights] of FONTS) for (const w of weights) for (const set of ['latin', 'latin-ext']) {
  const f = nm('@fontsource', dir, 'files', `${dir}-${set}-${w}-normal.woff2`)
  if (existsSync(f)) GlobalFonts.registerFromPath(f, set === 'latin' ? fam : fam + ' Ext')
}
{ const f = nm('@fontsource', 'instrument-serif', 'files', 'instrument-serif-latin-400-italic.woff2'); if (existsSync(f)) GlobalFonts.registerFromPath(f, 'Instrument Serif Italic') }

// ---------- maths ----------
export const TAU = Math.PI * 2
export const clamp = (x, a = 0, b = 1) => Math.min(b, Math.max(a, x))
export const lerp = (a, b, t) => a + (b - a) * t
export const inv = (a, b, x) => clamp((x - a) / (b - a || 1e-9))
export const ease = {
  lin: t => t, in: t => t * t * t, out: t => 1 - (1 - t) ** 3, io: t => t < .5 ? 4 * t ** 3 : 1 - (-2 * t + 2) ** 3 / 2,
  sine: t => .5 - Math.cos(Math.PI * t) / 2, expo: t => t >= 1 ? 1 : 1 - 2 ** (-10 * t),
  back: t => 1 + 2.35 * (t - 1) ** 3 + 1.35 * (t - 1) ** 2,
}
export const E = e => typeof e === 'function' ? e : ease[e || 'io']
export function rng(seed) { let a = seed >>> 0 || 1; return () => { a = a + 0x6D2B79F5 | 0; let t = Math.imul(a ^ a >>> 15, 1 | a); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296 } }
export const wobble = (t, seed = 0, f = .35) => Math.sin(t * f * TAU + seed * 1.7) * .6 + Math.sin(t * f * 2.31 * TAU + seed * 4.1) * .4
const full = h => h.length === 4 ? '#' + h[1] + h[1] + h[2] + h[2] + h[3] + h[3] : h // '#fff' -> '#ffffff'
export const hex = (h, a = 1) => { const n = parseInt(full(h).slice(1), 16); return `rgba(${n >> 16},${n >> 8 & 255},${n & 255},${a})` }
export const mix = (h1, h2, t) => { const a = parseInt(full(h1).slice(1), 16), b = parseInt(full(h2).slice(1), 16), c = s => Math.round(lerp(a >> s & 255, b >> s & 255, clamp(t))); return '#' + ((1 << 24) + (c(16) << 16) + (c(8) << 8) + c(0)).toString(16).slice(1) }
export const fmt = (n, d = 0) => n.toLocaleString('en-US', { minimumFractionDigits: d, maximumFractionDigits: d })

// ---------- the clock a scene draws with ----------
export class Clock {
  constructor(scene, T, fps) { this.scene = scene; this.T = T; this.t = T - scene.s; this.dur = scene.e - scene.s; this.fps = fps }
  /** Seconds (from scene start) when a {marker}, line number or raw time happens */
  at(ref) {
    if (typeof ref === 'number') return ref
    let off = 0, m; while ((m = /^(.+?)([+-][\d.]+)$/.exec(ref))) { ref = m[1]; off += +m[2] }
    if (ref === 'end') return this.dur + off
    if (/^line\d+$/.test(ref)) return this.scene.lines[+ref.slice(4)].s - this.scene.s + off
    if (/^endline\d+$/.test(ref)) return this.scene.lines[+ref.slice(7)].e - this.scene.s + off
    const v = this.scene.marks[ref]
    if (v === undefined) throw new Error(`Scene "${this.scene.id}" has no marker {${ref}}. It has: ${Object.keys(this.scene.marks).join(', ') || 'none'}`)
    return v - this.scene.s + off
  }
  /** 0 to 1, starting at a marker */
  p(ref, d = .7, e = 'out') { return E(e)(inv(this.at(ref), this.at(ref) + d, this.t)) }
  /** Fades in at a, out at b */
  win(a, b, fi = .4, fo = .4) { return E('out')(inv(this.at(a), this.at(a) + fi, this.t)) * (1 - E('io')(inv(this.at(b) - fo, this.at(b), this.t))) }
  /** Raw progress between two refs */
  span(a, b, e = 'io') { return E(e)(inv(this.at(a), this.at(b), this.t)) }
  /** Animate through keyframes [[ref, value, ease], ...] */
  keys(ks) {
    let prev = ks[0]
    for (const k of ks.slice(1)) { const a = this.at(prev[0]), b = this.at(k[0]); if (this.t < b) return lerp(prev[1], k[1], E(k[2] || 'io')(inv(a, b, this.t))); prev = k }
    return prev[1]
  }
}

// ---------- drawing helpers ----------
export function group(c, { x = 0, y = 0, s = 1, sx = s, sy = s, r = 0, a = 1 }, fn) {
  if (a <= .002) return
  c.save(); c.globalAlpha *= clamp(a); c.translate(x, y); if (r) c.rotate(r); if (sx !== 1 || sy !== 1) c.scale(sx, sy); fn(c); c.restore()
}
export function rrect(c, x, y, w, h, r = 12) { c.beginPath(); c.roundRect(x, y, w, h, Math.max(0, Math.min(r, Math.abs(w) / 2, Math.abs(h) / 2))) }
export function fontOf(o) { const fam = o.font || 'Archivo'; return `${o.weight || 700} ${o.size || 48}px "${fam}", "${fam} Ext", "Inter", "Noto Color Emoji"` }
export function setFont(c, o) { c.font = fontOf(o); c.letterSpacing = `${(o.ls || 0) * (o.size || 48)}px`; c.textBaseline = 'alphabetic' }
export function measure(c, str, o = {}) { c.save(); setFont(c, o); const w = c.measureText(str).width; c.restore(); return w }
export function wrap(c, str, max, o) {
  c.save(); setFont(c, o); const lines = []
  for (const para of String(str).split('\n')) { let cur = ''; for (const w of para.split(' ')) { const t = cur ? cur + ' ' + w : w; if (max && c.measureText(t).width > max && cur) { lines.push(cur); cur = w } else cur = t } lines.push(cur) }
  c.restore(); return lines
}
/** Text with wrapping. Returns {w,h,lines}. y is the first baseline. */
export function text(c, str, x, y, o = {}) {
  const lh = (o.lh || 1.12) * (o.size || 48), lines = wrap(c, str, o.max, o)
  c.save(); setFont(c, o); c.textAlign = o.align || 'left'; c.fillStyle = o.color || '#fff'; if (o.a !== undefined) c.globalAlpha *= clamp(o.a)
  let w = 0
  lines.forEach((l, i) => {
    if (o.stroke) { c.lineJoin = 'round'; c.lineWidth = o.strokeW || 10; c.strokeStyle = o.stroke; c.strokeText(l, x, y + i * lh) }
    c.fillText(l, x, y + i * lh); w = Math.max(w, c.measureText(l).width)
  })
  c.restore(); return { w, h: lines.length * lh, lines }
}
/** Words rise out of a mask one after another. p runs 0 to 1. Wrap *stars* around words to accent them. */
export function rise(c, str, x, y, p, o = {}) {
  const size = o.size || 48, lh = (o.lh || 1.12) * size, lines = wrap(c, str, o.max, o), align = o.align || 'left'
  c.save(); setFont(c, o); const sp = c.measureText(' ').width; const total = lines.reduce((n, l) => n + l.split(' ').length, 0); let k = 0, hot = false
  lines.forEach((l, i) => {
    const ws = l.split(' '), plain = ws.map(w => w.replace(/\*/g, '')), widths = plain.map(w => c.measureText(w).width)
    const lw = widths.reduce((a, b) => a + b, 0) + sp * (ws.length - 1); let cx = align === 'center' ? x - lw / 2 : align === 'right' ? x - lw : x
    ws.forEach((w, j) => {
      if (w.startsWith('*')) hot = true
      const st = (k / Math.max(1, total)) * .6, q = ease.out(inv(st, st + .4, p)); k++
      if (q > 0) { c.save(); c.beginPath(); c.rect(cx - size, y + i * lh - size * 1.05, widths[j] + size * 2, size * 1.38); c.clip(); c.globalAlpha *= clamp(q * 1.6); c.fillStyle = hot ? (o.accent || '#ffd23f') : (o.color || '#fff'); c.fillText(plain[j], cx, y + i * lh + (1 - q) * size * 1.15); c.restore() }
      if (/\*[.,!?:]?$/.test(w) && (w.length > 1)) { if (!(w.startsWith('*') && w.indexOf('*', 1) < 0)) hot = false }
      cx += widths[j] + sp
    })
  })
  c.restore(); return lines.length * lh
}
/** A line that draws itself. pts [[x,y],...] */
export function drawLine(c, pts, p, { color = '#fff', w = 4, dash, cap = 'round', head = 0, glow } = {}) { if (!pts || pts.length < 2) return;
  if (p <= 0) return
  let L = 0; const seg = []; for (let i = 1; i < pts.length; i++) { const d = Math.hypot(pts[i][0] - pts[i - 1][0], pts[i][1] - pts[i - 1][1]); seg.push(d); L += d }
  let left = L * clamp(p), last = pts[0], ang = 0
  c.save(); c.strokeStyle = color; c.lineWidth = w; c.lineCap = cap; c.lineJoin = 'round'; if (dash) c.setLineDash(dash)
  c.beginPath(); c.moveTo(...pts[0])
  for (let i = 0; i < seg.length && left > 0; i++) { const f = Math.min(1, left / seg[i]); last = [lerp(pts[i][0], pts[i + 1][0], f), lerp(pts[i][1], pts[i + 1][1], f)]; ang = Math.atan2(pts[i + 1][1] - pts[i][1], pts[i + 1][0] - pts[i][0]); c.lineTo(...last); left -= seg[i] }
  if (glow) { c.save(); c.globalAlpha *= .35; c.lineWidth = w * 3.2; c.strokeStyle = glow; c.stroke(); c.restore() }
  c.stroke()
  if (head) { c.setLineDash([]); c.translate(...last); c.rotate(ang); c.fillStyle = color; c.beginPath(); c.moveTo(head, 0); c.lineTo(-head * .55, -head * .62); c.lineTo(-head * .55, head * .62); c.closePath(); c.fill() }
  c.restore(); return last
}
export function curve(x1, y1, x2, y2, bend = .25, n = 40) { const mx = (x1 + x2) / 2 - (y2 - y1) * bend, my = (y1 + y2) / 2 + (x2 - x1) * bend; return Array.from({ length: n + 1 }, (_, i) => { const t = i / n, u = 1 - t; return [u * u * x1 + 2 * u * t * mx + t * t * x2, u * u * y1 + 2 * u * t * my + t * t * y2] }) }
export function radial(c, x, y, r, stops) { const g = c.createRadialGradient(x, y, 0, x, y, r); stops.forEach(([o, col]) => g.addColorStop(o, col)); return g }
export function linear(c, x1, y1, x2, y2, stops) { const g = c.createLinearGradient(x1, y1, x2, y2); stops.forEach(([o, col]) => g.addColorStop(o, col)); return g }
export function glow(c, x, y, r, color, a = .5) { c.save(); c.globalAlpha *= a; c.fillStyle = radial(c, x, y, r, [[0, hex(color, 1)], [.35, hex(color, .42)], [1, hex(color, 0)]]); c.fillRect(x - r, y - r, r * 2, r * 2); c.restore() }
export function vignette(c, w, h, a = .55) { c.fillStyle = radial(c, w / 2, h / 2, Math.hypot(w, h) / 2, [[0, 'rgba(0,0,0,0)'], [.55, 'rgba(0,0,0,0)'], [1, `rgba(0,0,0,${a})`]]); c.fillRect(0, 0, w, h) }

// ---------- icons (Phosphor, MIT) and flags (flag-icons, MIT) ----------
const iconCache = new Map()
export function icon(c, name, x, y, size, color = '#fff', style = 'fill', a = 1) {
  const key = style + name
  if (!iconCache.has(key)) {
    const f = nm('@phosphor-icons', 'core', 'assets', style, `${name}${style === 'regular' ? '' : '-' + style}.svg`)
    if (!existsSync(f)) throw new Error(`No icon called "${name}" (${style})`)
    const svg = readFileSync(f, 'utf8'); iconCache.set(key, [...svg.matchAll(/<path d="([^"]+)"(?: opacity="([\d.]+)")?/g)].map(m => [new Path2D(m[1]), +(m[2] || 1)]))
  }
  if (a <= 0) return
  c.save(); c.globalAlpha *= clamp(a); c.translate(x - size / 2, y - size / 2); c.scale(size / 256, size / 256); c.fillStyle = color
  for (const [p, o] of iconCache.get(key)) { c.save(); c.globalAlpha *= o; c.fill(p); c.restore() } c.restore()
}
const flags = new Map()
export async function loadFlags(codes) { for (const k of codes) if (!flags.has(k)) { const svg = readFileSync(nm('flag-icons', 'flags', '4x3', `${k}.svg`), 'utf8').replace('<svg', '<svg width="960" height="720"'); flags.set(k, await loadImage(Buffer.from(svg))) } }
export function flag(c, code, x, y, w, { a = 1, r = 10, shadow = true } = {}) {
  const im = flags.get(code); if (!im) throw new Error(`Flag "${code}" was not loaded: add it to the episode's flags list`)
  if (a <= 0) return; const h = w * .75; c.save(); c.globalAlpha *= clamp(a)
  if (shadow) { c.fillStyle = 'rgba(0,0,0,.35)'; rrect(c, x - w / 2 + 2, y - h / 2 + 7, w, h, r); c.fill() }
  rrect(c, x - w / 2, y - h / 2, w, h, r); c.clip(); c.drawImage(im, x - w / 2, y - h / 2, w, h); c.restore()
}
