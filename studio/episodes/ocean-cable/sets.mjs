// The world of this film: a drained ocean, one amber cable, and a clock that counts thousandths of a second.
import { clamp, lerp, inv, ease, rng, hex, mix, fmt, TAU, group, rrect, text, rise, measure, drawLine, radial, linear, glow, vignette, icon, Path2D } from '../../lib/engine.mjs'
import * as S from '../../lib/story.mjs'
import * as A from '../../lib/art.mjs'
import { Route, TRANSATLANTIC, ride, cable, progress } from '../../lib/undersea.mjs'
export const W = 1920, H = 1080, MS = 32.4, KM = 6605, P = S.PAL, NAVY = '#07182c', FOAM = '#dff6ff', HOT = '#fff2b0', MONO = { font: 'JetBrains Mono', weight: 700, ls: -.03 }
export const R = new Route(TRANSATLANTIC), sOf = ms => ms / MS * R.len, msOf = s => s / R.len * MS
/** Show something between two moments, with a soft fade at each end */
export const part = (c, k, a, b, fn, fi = .4, fo = .4) => { const q = k.win(a, b, fi, fo); if (q > .002) group(c, { a: q }, () => fn(q)) }
export const src = (str, at = 0, o) => S.src(str, at, o)

/** The clock in the corner: time since "send", distance, and where we are on the sea floor */
export function hud(c, k, e, ms, { a = 1, stop = 0 } = {}) {
  if (a <= 0) return; ms = clamp(ms, 0, MS); const x = W - 712
  group(c, { a }, () => {
    c.fillStyle = 'rgba(4,13,25,.66)'; rrect(c, x, 34, 664, 112, 20); c.fill(); progress(c, e.prof, ms / MS, { x: x + 28, y: 58, w: 330, h: 60 })
    text(c, ms.toFixed(1), W - 142, 92, { ...MONO, size: 56, align: 'right', color: stop > .5 ? P.sun : '#ffffff' }); text(c, 'ms', W - 132, 92, { ...MONO, size: 30, color: P.mute })
    text(c, `${fmt(Math.round(ms / MS * KM))} km`, W - 84, 128, { ...MONO, size: 27, align: 'right', color: P.mute })
    if (stop > 0) group(c, { a: stop }, () => { c.fillStyle = P.sun; rrect(c, x + 384, 60, 9, 32, 3); c.fill(); rrect(c, x + 400, 60, 9, 32, 3); c.fill() })
  })
}
/** Specks drifting past, for a sense of speed and depth */
export function snow(c, T, { n = 80, v = .06, a = .5, cx = W / 2, cy = H * .4, seed = 3 } = {}) {
  const r = rng(seed); c.save(); c.fillStyle = '#cfe9f5'; const g = c.globalAlpha
  for (let i = 0; i < n; i++) { const an = r() * TAU, rad = .2 + r(), ph = r(), sp = .6 + r() * .8, z = 1 - ((T * v * sp + ph) % 1), d = rad / (z + .05) * 200, x = cx + Math.cos(an) * d, y = cy + Math.sin(an) * d * .72, q = 1 - z; if (x < 0 || x > W || y < 0 || y > H) continue; c.globalAlpha = g * a * q * q; c.beginPath(); c.arc(x, y, 1 + q * 3.4, 0, TAU); c.fill() } c.restore()
}
/** Fly along the cable across the real sea floor. s = kilometres along it, msg = where our message is */
export function sea(c, k, e, s, cam = {}, { msg, dark = 0, from = -90, to = 430, pulses = .3, sp = .06, sno = .5, q = .75, w = 1, bright = 0, lift = .42 } = {}) {
  const pr = e.fly.draw(c, ride(e.fly, R, s, cam), { W, H, q, haze: '#0a2036', sky: ['#0e5470', '#0b3350', '#0a2036'], fog: 1.15 })
  c.save(); c.globalCompositeOperation = 'overlay'; c.fillStyle = `rgba(190,232,255,${lift})`; c.fillRect(0, 0, W, H); c.restore()
  if (dark > 0) { c.fillStyle = hex('#020912', dark); c.fillRect(0, 0, W, H) }
  if (bright > 0) { c.save(); c.globalCompositeOperation = 'screen'; c.fillStyle = linear(c, 0, 0, 0, H, [[0, hex('#7fe3ea', .75 * bright)], [.5, hex('#2fa7c0', .4 * bright)], [1, hex('#0b4a66', .15 * bright)]]); c.fillRect(0, 0, W, H); c.restore() }
  if (sno) snow(c, k.T, { a: sno, v: sp }); cable(c, pr, R, { from: Math.max(0, s + from), to: s + to, pulses, t: k.T, speed: 70, gap: 64, w })
  if (msg !== undefined) { c.save(); c.globalCompositeOperation = 'lighter'; for (let i = 12; i >= 0; i--) { const [lo, la] = R.at(clamp(msg - i * 1.6, 0, R.len)), z = pr(lo, la, 40); if (z.d > 0 && z.seen) glow(c, z.x, z.y, clamp(5.4e6 / z.d, 20, 260) * (1 - i * .055), i ? '#ffb020' : '#fff3cf', i ? .2 : 1) } c.restore() }
  vignette(c, W, H, .5); return pr
}
/** Open water, seen from the side */
export function water(c, k, { top = '#0f6480', mid = '#0a3a58', bot = '#051122', rays = .5, specks = .35 } = {}) {
  c.fillStyle = linear(c, 0, 0, 0, H, [[0, top], [.45, mid], [1, bot]]); c.fillRect(0, 0, W, H)
  if (rays) { c.save(); c.globalCompositeOperation = 'screen'; for (let i = 0; i < 6; i++) { const x = 120 + i * 330 + Math.sin(k.T * .23 + i * 1.7) * 60, w = 70 + (i * 47 % 60), a = rays * (.1 + .05 * Math.sin(k.T * .4 + i * 2)); c.fillStyle = linear(c, 0, 0, 0, H * .8, [[0, hex('#8fe9f5', a)], [1, hex('#8fe9f5', 0)]]); c.beginPath(); c.moveTo(x, -10); c.lineTo(x + w, -10); c.lineTo(x + w * 2.6 - 260, H * .8); c.lineTo(x - 330, H * .8); c.closePath(); c.fill() } c.restore() }
  if (specks) { const r = rng(12); c.save(); c.fillStyle = '#d6f1fa'; for (let i = 0; i < 90; i++) { const x = (r() * W + k.T * (4 + r() * 10)) % W, y = (r() * H + k.T * (3 + r() * 6)) % H; c.globalAlpha = specks * (.2 + r() * .6); c.beginPath(); c.arc(x, y, 1 + r() * 2.2, 0, TAU); c.fill() } c.restore() }
}
const bump = (x, s = 0) => Math.sin(x * .0061 + s) * 13 + Math.sin(x * .017 + s * 2.1) * 6 + Math.sin(x * .043 + s) * 2.4
/** Sea bed drawn from the side. y may be a number or a function of x */
export function bed(c, y, { x0 = 0, x1 = W, col = '#3d6372', low = '#0b1c2b', bottom = H + 20, seed = 1, stones = true, edge = '#7fb3c2' } = {}) {
  const f = x => (typeof y === 'function' ? y(x) : y) + bump(x, seed), pts = []; for (let x = x0; x <= x1 + 12; x += 12) pts.push([x, f(x)])
  c.beginPath(); c.moveTo(x0, bottom); pts.forEach(p => c.lineTo(...p)); c.lineTo(x1 + 12, bottom); c.closePath(); const t = Math.min(...pts.map(p => p[1])); c.fillStyle = linear(c, 0, t, 0, Math.max(t + 60, bottom), [[0, col], [1, low]]); c.fill(); drawLine(c, pts, 1, { color: hex(edge, .55), w: 4 })
  if (stones) { const r = rng(seed * 77 + 5); c.save(); for (let i = 0; i < (x1 - x0) / 22; i++) { const x = x0 + r() * (x1 - x0), d = 14 + r() * 190; c.globalAlpha = .5 * (1 - d / 230); c.fillStyle = r() > .5 ? '#8fb9c6' : '#122838'; c.beginPath(); c.ellipse(x, f(x) + d, 2 + r() * 5, 1.5 + r() * 2.6, 0, 0, TAU); c.fill() } c.restore() } return f
}
/** Water surface with moving waves; fills down to y1 with a tint */
export function surface(c, k, y, { x0 = 0, x1 = W, col = '#bdf0fa', amp = 6 } = {}) { const p = [], q = []; for (let x = x0; x <= x1 + 16; x += 16) { p.push([x, y + Math.sin(x * .012 + k.T * 1.3) * amp + Math.sin(x * .031 - k.T * 1.9) * amp * .45]); q.push([x, y + 9 + Math.sin(x * .014 + k.T * 1.1 + 1) * amp]) } drawLine(c, q, 1, { color: hex(col, .28), w: 8 }); drawLine(c, p, 1, { color: hex(col, .85), w: 5 }) }
/** The glowing cable as a line in side views, with light running through it */
export function line(c, k, pts, { a = 1, w = 7, dots = 3, sp = .22, color = P.sun, dead = 0, p = 1 } = {}) {
  if (a <= 0 || p <= 0) return; const col = mix(color, '#5b6472', dead); group(c, { a }, () => { drawLine(c, pts, p, { color: hex('#02060c', .55), w: w + 9 }); drawLine(c, pts, p, { color: hex(col, .25 * (1 - dead)), w: w * 3 }); drawLine(c, pts, p, { color: col, w }); drawLine(c, pts, p, { color: mix(HOT, '#7a8494', dead), w: w * .32 }) })
  if (dead < 1) for (let i = 0; i < dots; i++) { const f = (k.T * sp + i / dots) % 1; if (f < p) { const z = along(pts, f); glow(c, z[0], z[1], w * 5, HOT, .9 * a * (1 - dead)) } }
}
export function along(pts, f) { let L = 0; const d = [0]; for (let i = 1; i < pts.length; i++) d.push(L += Math.hypot(pts[i][0] - pts[i - 1][0], pts[i][1] - pts[i - 1][1])); const t = L * clamp(f); let i = 1; while (i < d.length - 1 && d[i] < t) i++; const u = (t - d[i - 1]) / (d[i] - d[i - 1] || 1); return [lerp(pts[i - 1][0], pts[i][0], u), lerp(pts[i - 1][1], pts[i][1], u)] }
export const bez = (a, b, c2, d, n = 48) => Array.from({ length: n + 1 }, (_, i) => { const t = i / n, u = 1 - t; return [0, 1].map(j => u * u * u * a[j] + 3 * u * u * t * b[j] + 3 * u * t * t * c2[j] + t * t * t * d[j]) })
/** A messaging screen for the phone. msgs: [[words, mine, progress, y]] */
export const chat = (name, time, msgs, { col = P.coral, typing = 0, t = 0 } = {}) => (c, w, h) => {
  c.fillStyle = '#0d1522'; c.fillRect(0, 0, w, h); text(c, time, 30, 40, { size: 19, weight: 700, font: 'Inter' }); icon(c, 'cell-signal-full', w - 70, 34, 22, '#fff'); icon(c, 'battery-high', w - 38, 34, 24, '#fff'); c.fillStyle = '#182336'; c.fillRect(0, 60, w, 72); c.beginPath(); c.arc(44, 96, 22, 0, TAU); c.fillStyle = col; c.fill(); text(c, name[0], 44, 104, { size: 24, weight: 800, align: 'center' }); text(c, name, 80, 104, { size: 24, weight: 700, font: 'Inter' })
  for (const [str, mine, q, y] of msgs) if (q > 0) A.bubble(c, str, mine ? w - 26 : 26, y, { mine, size: 29, a: clamp(q * 2), s: lerp(.6, 1, ease.back(clamp(q))) })
  if (typing > 0) { rrect(c, 26, 470, 104, 50, 25); c.fillStyle = hex('#e8edf3', typing); c.fill(); for (let i = 0; i < 3; i++) { c.beginPath(); c.arc(54 + i * 24, 495 - Math.max(0, Math.sin(t * 7 - i * .8)) * 7, 6.5, 0, TAU); c.fillStyle = hex('#5b6472', typing); c.fill() } }
  rrect(c, 18, h - 66, w - 90, 44, 22); c.fillStyle = '#182336'; c.fill(); c.beginPath(); c.arc(w - 40, h - 44, 22, 0, TAU); c.fillStyle = '#2f8cff'; c.fill(); icon(c, 'paper-plane-right', w - 39, h - 44, 24, '#fff')
}

// ---------- the coast in cross-section: town, beach, shallow sea ----------
export const SL = 740, ground = x => x < 2300 ? 700 + Math.sin(x * .004) * 5 : 700 + 480 * ease.sine(inv(2300, 4500, x)) + inv(4500, 9000, x) * 46
export const wireY = x => { const g = ground(x), out = inv(5750, 5980, x) * (1 - inv(6900, 7150, x)) + inv(7600, 7820, x); return x < 1180 ? 770 : g + lerp(66, -9, clamp(out)) + bump(x, 1) * clamp(inv(2300, 3000, x)) }
/** cx, cy = top left of the view. night darkens the sky; flip mirrors the whole coast for the Spanish side */
export function coast(c, k, cx, cy, { night = 0, flip = false, under } = {}) {
  const sky = night ? ['#070d1f', '#101b3a', '#26335c'] : ['#1a2550', '#7a4a78', '#f08a5d']; c.fillStyle = linear(c, 0, -cy * .6 - 100, 0, SL - cy, [[0, sky[0]], [.6, sky[1]], [1, sky[2]]]); c.fillRect(0, 0, W, H)
  { const r = rng(5); c.save(); c.fillStyle = '#fff'; for (let i = 0; i < 90; i++) { c.globalAlpha = (night ? .75 : .3) * r(); c.beginPath(); c.arc(r() * W, r() * 460 - cy * .5, 1 + r() * 1.4, 0, TAU); c.fill() } c.restore() }
  c.save(); if (flip) { c.translate(W, 0); c.scale(-1, 1) } c.translate(-cx, -cy); const X0 = cx - 40, X1 = cx + W + 40
  { const r = rng(9); c.fillStyle = night ? '#16224a' : '#4a3a68'; for (let x = -200; x < 2300; x += 86) { const h = 60 + r() * 190; if (x > X0 - 120 && x < X1) c.fillRect(x, 700 - h, 74, h + 20) } } // far skyline
  // sea
  if (X1 > 2350) { c.fillStyle = linear(c, 0, SL, 0, SL + 520, [[0, night ? '#14506e' : '#2b8aa3'], [.4, '#0e4c6c'], [1, '#072338']]); c.fillRect(Math.max(X0, 2350), SL, X1 - Math.max(X0, 2350), 700); surface(c, k, SL, { x0: Math.max(X0, 2420), x1: X1 }) }
  if (under) under(c)
  // land and sea bed
  { const pts = []; for (let x = X0; x <= X1; x += 14) pts.push([x, ground(x) + bump(x, 1) * clamp(inv(2300, 3000, x))]); c.beginPath(); c.moveTo(X0, 2400); pts.forEach(p => c.lineTo(...p)); c.lineTo(X1, 2400); c.closePath(); c.fillStyle = linear(c, 0, 690, 0, 1500, [[0, '#6b5a48'], [.25, '#4a4038'], [.6, '#2d3038'], [1, '#141a24']]); c.fill()
    for (let i = 1; i < pts.length; i++) { const x = pts[i][0], s = inv(2250, 2420, x), d = inv(2900, 3700, x); drawLine(c, [pts[i - 1], pts[i]], 1, { color: x < 2300 ? mix('#5e8f55', '#e8cf9a', s) : mix('#e8cf9a', '#5f97a3', d), w: x < 2300 ? 12 : 10, cap: 'butt' }) }
    const r = rng(31); for (let i = 0; i < 900; i++) { const x = r() * 9000, d = 24 + r() * 420, z = 1.5 + r() * 4, l = r(); if (x < X0 || x > X1) continue; c.fillStyle = l > .5 ? 'rgba(255,236,205,.13)' : 'rgba(0,0,0,.2)'; c.beginPath(); c.ellipse(x, ground(x) + d, z * 1.8, z, 0, 0, TAU); c.fill() } }
  const pts = []; for (let x = Math.max(X0, 1180); x <= X1; x += 16) pts.push([x, wireY(x)]); if (pts.length > 1) { drawLine(c, pts, 1, { color: 'rgba(0,0,0,.4)', w: 18 }); drawLine(c, pts, 1, { color: hex(P.sun, .25), w: 22 }); drawLine(c, pts, 1, { color: P.sun, w: 7 }) }
  // town
  const lit = night ? '#ffd978' : '#ffe2a8'; const see = (x, w) => x + w > X0 && x - w < X1
  const house = (x, w, h, col, roof) => { if (!see(x, w)) return; c.fillStyle = col; c.fillRect(x - w / 2, 698 - h, w, h + 6); c.beginPath(); c.moveTo(x - w / 2 - 14, 698 - h); c.lineTo(x, 698 - h - 62); c.lineTo(x + w / 2 + 14, 698 - h); c.closePath(); c.fillStyle = roof; c.fill(); c.fillStyle = night && flip && x !== 760 ? '#25304a' : lit; c.fillRect(x - w * .3, 698 - h * .72, 34, 34); c.fillRect(x + w * .3 - 34, 698 - h * .72, 34, 34); c.fillStyle = '#2b2430'; c.fillRect(x - 17, 698 - 62, 34, 66) }
  house(760, 190, 130, night ? '#4c5878' : '#c98f77', '#4a3040'); house(1430, 170, 118, night ? '#46587a' : '#a9b39a', '#3c3448'); house(1640, 200, 146, night ? '#55547c' : '#d8a27e', '#4d2f3c')
  for (const x of [900, 1310, 1540, 1790]) if (see(x, 60)) { c.fillStyle = '#3a2c2a'; c.fillRect(x - 5, 640, 10, 62); c.fillStyle = night ? '#234a48' : '#4d7a55'; c.beginPath(); c.arc(x, 618, 40, 0, TAU); c.arc(x - 26, 640, 28, 0, TAU); c.arc(x + 26, 640, 28, 0, TAU); c.fill() }
  if (see(1180, 200)) { group(c, { x: 1180, y: 700 }, () => A.mast(c, { h: 340 })); drawLine(c, [[1180, 690], [1180, 770]], 1, { color: P.sun, w: 7 }) }
  if (see(2060, 240)) { group(c, { x: 2060, y: 700 }, () => A.building(c, { w: 280, h: 130, col: night ? '#77859c' : '#d9dfe6', lit })); if (!flip) text(c, 'LANDING STATION', 2060, 606, { size: 20, weight: 800, align: 'center', color: '#1a2430' }); drawLine(c, [[2060, 700], [2060, wireY(2060)]], 1, { color: P.sun, w: 6 }) }
  c.restore()
}
/** Bright dot for our message at world position x, in the coast view */
export const spark = (c, x, y, r = 70, a = 1) => { glow(c, x, y, r, P.sun, .8 * a); glow(c, x, y, r * .42, '#ffffff', a) }
export function cargo(c, { hull = '#26384d' } = {}) { c.beginPath(); c.moveTo(-330, -58); c.lineTo(286, -58); c.lineTo(338, -86); c.lineTo(300, 26); c.lineTo(-312, 26); c.closePath(); c.fillStyle = linear(c, 0, -86, 0, 26, [[0, mix(hull, '#ffffff', .2)], [.7, hull], [.71, '#8c3228'], [1, '#6e261e']]); c.fill(); const cols = ['#d9443a', '#2f8cff', '#e8b13a', '#2fa58a', '#c9d2dc', '#b05cc4'], r = rng(4); for (let i = 0; i < 9; i++) for (let j = 0; j < 2 + (i % 3 ? 1 : 0); j++) { c.fillStyle = cols[Math.floor(r() * 6)]; c.fillRect(-176 + i * 48, -86 - j * 27, 46, 25) } rrect(c, -300, -158, 96, 100, 5); c.fillStyle = '#eef2f6'; c.fill(); c.fillStyle = '#22415f'; c.fillRect(-292, -146, 80, 14); c.fillStyle = '#d9443a'; c.fillRect(-268, -188, 26, 32) }
/** The Great Eastern, 1858: five funnels, six masts, paddle wheels. Bow to the right, waterline at y = 0 */
export function greatEastern(c, { ink = '#2a2118', rot = 0 } = {}) {
  c.fillStyle = ink; c.beginPath(); c.moveTo(-520, -66); c.lineTo(500, -72); c.quadraticCurveTo(560, -76, 566, -84); c.lineTo(528, 16); c.lineTo(-492, 16); c.quadraticCurveTo(-520, -20, -520, -66); c.fill(); c.strokeStyle = ink; c.lineCap = 'round'
  for (const [x, h] of [[-430, 210], [-290, 236], [-130, 250], [70, 250], [240, 236], [390, 210]]) { c.lineWidth = 7; c.beginPath(); c.moveTo(x, -60); c.lineTo(x, -60 - h); c.stroke(); c.lineWidth = 2; c.beginPath(); c.moveTo(x, -50 - h); c.lineTo(x - 66, -66); c.moveTo(x, -50 - h); c.lineTo(x + 66, -66); c.moveTo(x - 34, -60 - h * .66); c.lineTo(x + 34, -60 - h * .66); c.stroke() }
  for (const x of [-350, -210, -40, 150, 310]) { c.fillRect(x - 17, -176, 34, 112); c.fillStyle = '#efe4cb'; c.fillRect(x - 17, -166, 34, 8); c.fillStyle = ink }
  c.save(); c.translate(20, -22); c.lineWidth = 7; c.beginPath(); c.arc(0, 0, 74, 0, TAU); c.stroke(); c.beginPath(); c.arc(0, 0, 60, Math.PI, TAU); c.lineWidth = 22; c.stroke(); c.lineWidth = 5; for (let i = 0; i < 12; i++) { const a = i / 12 * TAU + rot; c.beginPath(); c.moveTo(0, 0); c.lineTo(Math.cos(a) * 72, Math.sin(a) * 72); c.stroke() } c.restore(); c.fillStyle = '#efe4cb'; for (let i = 0; i < 26; i++) if (Math.abs(-480 + i * 38 - 20) > 90) { c.beginPath(); c.arc(-480 + i * 38, -40, 4.4, 0, TAU); c.fill() }
}
export function paper(c, k, { tone = '#efe4cb' } = {}) { c.fillStyle = tone; c.fillRect(0, 0, W, H); c.fillStyle = radial(c, W / 2, H * .45, W * .72, [[0, 'rgba(255,250,235,.55)'], [1, 'rgba(120,86,40,.34)']]); c.fillRect(0, 0, W, H); const r = rng(8); c.save(); for (let i = 0; i < 260; i++) { c.globalAlpha = .05 + r() * .07; c.fillStyle = r() > .5 ? '#6a4b23' : '#fffaf0'; c.beginPath(); c.arc(r() * W, r() * H, .6 + r() * 2.2, 0, TAU); c.fill() } c.restore() }
export const INK = '#2a2118', SERIF = { font: 'Instrument Serif', weight: 400, ls: -.01 }
export { S, A }
