// Riding along an undersea cable over the real ocean floor.
import { clamp, lerp, inv, ease, glow, hex, group, text, drawLine, linear, TAU } from './engine.mjs'
import { geoDistance } from 'd3-geo'
const R = 6371.0088, D2R = Math.PI / 180

/** Approximate path of a Virginia Beach to Bilbao cable. Operators do not publish exact positions, so this is simplified. */
export const TRANSATLANTIC = [[-76.02, 36.77], [-75.3, 36.72], [-74.62, 36.78], [-73.6, 37.05], [-71, 37.7], [-66, 38.25], [-60.6, 38.55], [-52, 39.6], [-45, 40.4], [-38, 41.2], [-31, 41.9], [-24, 42.6], [-17, 43.4], [-11.5, 44.35], [-7.5, 44.75], [-4.6, 44.45], [-3.55, 43.85], [-3.02, 43.4]]

export class Route {
  constructor(way, { step = 2, length } = {}) {
    const cr = (a, b, c, d, t) => .5 * ((2 * b) + (-a + c) * t + (2 * a - 5 * b + 4 * c - d) * t * t + (-a + 3 * b - 3 * c + d) * t ** 3), raw = []
    for (let i = 0; i < way.length - 1; i++) { const p0 = way[i - 1] || way[i], p1 = way[i], p2 = way[i + 1], p3 = way[i + 2] || p2, n = Math.max(4, Math.ceil(geoDistance(p1, p2) * R / step)); for (let j = 0; j < n; j++) raw.push([cr(p0[0], p1[0], p2[0], p3[0], j / n), cr(p0[1], p1[1], p2[1], p3[1], j / n)]) }
    raw.push(way.at(-1)); this.p = raw; this.d = [0]; for (let i = 1; i < raw.length; i++) this.d.push(this.d[i - 1] + geoDistance(raw[i - 1], raw[i]) * R); this.len = this.d.at(-1); this.length = length || this.len
  }
  idx(s) { let a = 0, b = this.d.length - 1; s = clamp(s, 0, this.len); while (b - a > 1) { const m = (a + b) >> 1; if (this.d[m] <= s) a = m; else b = m } return a }
  /** Position s km along the drawn path */
  at(s) { if (s < 0 || s > this.len) { const h = this.heading(s < 0 ? 0 : this.len), q = s < 0 ? this.p[0] : this.p.at(-1), k = s < 0 ? s : s - this.len; return [q[0] + Math.sin(h * D2R) * k / (111.2 * Math.cos(q[1] * D2R)), q[1] + Math.cos(h * D2R) * k / 111.2] } const i = this.idx(s), f = (s - this.d[i]) / (this.d[i + 1] - this.d[i] || 1), a = this.p[i], b = this.p[i + 1] || a; return [lerp(a[0], b[0], f), lerp(a[1], b[1], f)] }
  heading(s, w = 45) { const i = this.p[this.idx(clamp(s - w * .4, 0, this.len))], j = this.p[Math.min(this.p.length - 1, this.idx(clamp(s + w, 0, this.len)) + 1)]; return Math.atan2((j[0] - i[0]) * Math.cos((i[1] + j[1]) / 2 * D2R), j[1] - i[1]) / D2R }
}
/** Camera that follows the route. s = km along it, side = km to the right (+) or left (-), up = metres above the floor */
export function ride(fly, route, s, { back = 55, side = 0, up = 700, pitch = 9, turn = 0, exag = 12, fov = 60, far = 460, smooth = 40, dive = 0 } = {}) {
  const h = route.heading(s), [lo, la] = route.at(s - back), sx = Math.cos(h * D2R) * side, sy = -Math.sin(h * D2R) * side, lon = lo + sx / (111.2 * Math.cos(la * D2R)), lat = la + sy / 111.2
  let g = 0, w = 0, mxh = -1e9; for (let k = -3; k <= 5; k++) { const [a, b] = route.at(s - back + k * smooth / 3), [X, Y] = fly.xy(a + sx / (111.2 * Math.cos(b * D2R)), b + sy / 111.2), e = fly.height(X, Y), q = 1 / (1 + k * k * .12); g += e * q; w += q; mxh = Math.max(mxh, e) }
  const alt = Math.max(g / w, mxh - up * .55) + up + dive; return { lon, lat, alt, heading: h + turn, pitch, exag, fov, far }
}
/** Draws the glowing cable between two points of the route, hidden correctly behind ridges */
export function cable(c, pr, route, { from = 0, to = 1e9, color = '#ffcf3f', core = '#fff3c4', w = 1, a = 1, pulses = 0, t = 0, speed = 90, gap = 60, fade = 420, lift = 30 } = {}) {
  if (a <= 0) return; const i0 = route.idx(from), i1 = Math.min(route.p.length - 1, route.idx(Math.min(to, route.len)) + 1), P = []
  for (let i = i0; i <= i1; i++) { const q = pr(route.p[i][0], route.p[i][1], lift); P.push(q.d > 0 && q.d < fade * 1000 && q.x > -4000 && q.x < 6000 ? q : null) }
  c.save(); c.lineCap = c.lineJoin = 'round'
  for (const [m, al, col] of [[5.2, .09, color], [2.5, .28, color], [1, 1, core]]) for (let i = 1; i < P.length; i++) { const p = P[i - 1], q = P[i]; if (!p || !q || !(p.seen && q.seen)) continue; const d = (p.d + q.d) / 2; c.globalAlpha = a * al * clamp(1.5 - d / (fade * 700)); c.strokeStyle = col; c.lineWidth = clamp(150000 / d, 1.6, 26) * w * m; c.beginPath(); c.moveTo(p.x, p.y); c.lineTo(q.x, q.y); c.stroke() }
  c.restore()
  if (pulses) for (let s = (t * speed) % gap + Math.max(0, Math.floor(from / gap)) * gap; s < Math.min(to, route.len); s += gap) { if (s < from) continue; const [lo, la] = route.at(s), q = pr(lo, la, lift); if (q.seen && q.d > 0 && q.d < fade * 900) glow(c, q.x, q.y, clamp(3.4e6 / q.d, 14, 150) * w, '#fff2b0', .95 * a * pulses * clamp(1.6 - q.d / (fade * 700))) }
}
/** Sea-floor cross-section with a dot showing where we are: the film's progress bar */
export function progress(c, prof, f, { x, y, w, h, a = 1, lo = -5600 }) {
  if (a <= 0) return; const n = prof.length, X = i => x + i / (n - 1) * w, Y = v => y + clamp(v / lo, -.08, 1) * h; c.save(); c.globalAlpha *= a
  c.beginPath(); c.moveTo(x, y + h + 10); for (let i = 0; i < n; i++) c.lineTo(X(i), Y(prof[i])); c.lineTo(x + w, y + h + 10); c.closePath(); c.fillStyle = 'rgba(108,201,255,.16)'; c.fill()
  const k = clamp(f) * (n - 1), pts = []; for (let i = 0; i < n; i++) pts.push([X(i), Y(prof[i])]); c.lineJoin = 'round'; c.lineWidth = 3; c.strokeStyle = 'rgba(200,232,255,.4)'; c.beginPath(); pts.forEach((p, i) => i ? c.lineTo(...p) : c.moveTo(...p)); c.stroke()
  const i = Math.floor(k), u = k - i, q = pts[i], r = pts[Math.min(n - 1, i + 1)], px = lerp(q[0], r[0], u), py = lerp(q[1], r[1], u); c.lineWidth = 4.5; c.strokeStyle = '#ffcf3f'; c.beginPath(); for (let j = 0; j <= i; j++) j ? c.lineTo(...pts[j]) : c.moveTo(...pts[j]); c.lineTo(px, py); c.stroke(); glow(c, px, py, 30, '#ffcf3f', .9); c.fillStyle = '#fff'; c.beginPath(); c.arc(px, py, 6, 0, TAU); c.fill(); c.restore()
}
/** Depth profile sampled along the route itself */
export function depths(fly, route, n = 260) { return Array.from({ length: n }, (_, i) => { const [lo, la] = route.at(i / (n - 1) * route.len), [X, Y] = fly.xy(lo, la); return fly.height(X, Y) }) }
