// Look and shared parts for the January Sun film: warm light on deep violet, a big Sun, and real numbers behind every picture
import { readFileSync } from 'node:fs'
import path from 'node:path'
import { createCanvas, loadImage, clamp, lerp, inv, ease, rng, hex, mix, fmt, TAU, ROOT, group, rrect, text, measure, drawLine, radial, linear, glow, vignette, icon, curve, Path2D } from '../../lib/engine.mjs'
import { Camera, Globe, Terrain, layer, countries, fillPath, strokePath, mx, my } from '../../lib/map.mjs'
import { geoEquirectangular, geoPath } from 'd3-geo'
import { feature } from 'topojson-client'
import * as S from '../../lib/story.mjs'
export { S }
export const W = 1920, H = 1080, NIGHT = '#140b2c', PLUM = '#2a1350', SUN = '#ffc53a', HOT = '#ff7038', ICE = '#9fdcff', COLD = '#4c86ea', CREAM = '#fff2dc', ROSE = '#ff5d73'
export const DISP = { font: 'Bricolage Grotesque', weight: 800, ls: -.035 }, BODY = { font: 'Bricolage Grotesque', weight: 600, ls: -.012 }, MONO = { font: 'JetBrains Mono', weight: 700, ls: -.03 }
export const J = n => JSON.parse(readFileSync(path.join(ROOT, 'data', n), 'utf8')), RAD = Math.PI / 180
/** A full-screen shot: dissolves in over whatever is there, then holds until the next shot has covered it */
export const shot = (c, k, a, b, fn, fi = .4) => { if (k.t < k.at(a) || k.t > k.at(b) + .65) return; const q = ease.io(clamp((k.t - k.at(a)) / fi)); if (q > 0) group(c, { a: q }, () => fn(q)) }
export const part = (c, k, a, b, fn, fi = .4, fo = .4) => { const q = k.win(a, b, fi, fo); if (q > 0) group(c, { a: q }, () => fn(q)) }

// ---------- words ----------
/** Big statement. Words in *stars* take the accent colour */
export function say(c, k, str, at, { x = 110, y = 540, size = 130, out, col = CREAM, accent = SUN, align = 'left', a = 1, lh = 1.02, font = DISP, shadow = .55 } = {}) {
  const o = out === undefined ? 1 : 1 - k.p(out, .35); if (k.p(at, .01) <= 0 || o <= 0) return
  str.split('\n').forEach((line, i) => { const q = k.p(at, .55, 'out') * o * a, d = ease.out(clamp((k.t - k.at(at) - i * .09) / .5)); if (d <= 0) return
    const sp = measure(c, 'n n', { ...font, size }) - measure(c, 'nn', { ...font, size }), wd = b => measure(c, b.trim(), { ...font, size }) + sp * (b.length - b.trim().length), bits = line.split('*'), w = bits.reduce((s, b) => s + wd(b), 0); let X = align === 'center' ? x - w / 2 : align === 'right' ? x - w : x
    bits.forEach((b, j) => { if (!b) return; text(c, b.trim(), X + sp * (b.length - b.trimStart().length), y + i * size * lh + (1 - d) * size * .28, { ...font, size, color: j % 2 ? accent : col, a: q * d, stroke: shadow ? hex(NIGHT, shadow) : undefined, strokeW: size * .13 }); X += wd(b) }) })
}
export const note = (c, str, x, y, o = {}) => text(c, str, x, y, { ...BODY, size: 40, color: CREAM, stroke: hex(NIGHT, .6), strokeW: 7, ...o })
export const src = (c, k, str, at = 0, out) => text(c, str, 64, H - 34, { size: 22, weight: 500, font: 'Inter', color: hex(CREAM, .62), stroke: hex(NIGHT, .55), strokeW: 5, a: k.p(at, .5) * (out === undefined ? 1 : 1 - k.p(out, .4)) })
/** Number that counts up, with its unit and a line underneath */
export function stat(c, k, v, unit, under, at, { x = 110, y = 560, size = 230, d = 0, from = 0, col = SUN, out, align = 'left', dur = 1, pre = '' } = {}) { const q = k.p(at, .4) * (out === undefined ? 1 : 1 - k.p(out, .35)); if (q <= 0) return; const s = pre + fmt(lerp(from, v, k.p(at, dur, 'out')), d), w = measure(c, s, { ...DISP, size }), u = measure(c, unit, { ...DISP, size: size * .42 }), X = align === 'center' ? x - (w + u + size * .05) / 2 : align === 'right' ? x - w - u - size * .05 : x
  text(c, s, X, y, { ...DISP, size, color: col, a: q, stroke: hex(NIGHT, .5), strokeW: size * .1 }); text(c, unit, X + w + size * .05, y, { ...DISP, size: size * .42, color: col, a: q, stroke: hex(NIGHT, .5), strokeW: size * .06 }); if (under) note(c, under, align === 'center' ? x : align === 'right' ? x : X + size * .02, y + size * .3 + 24, { size: 46, a: q, align }) }

// ---------- light ----------
export const SKY = { night: ['#0b061c', '#1a0f3a', '#2c1657'], dusk: ['#150b30', '#47195e', '#b8375f', '#ff7d44', '#ffc65a'], dawn: ['#16284f', '#4a5f93', '#d99a8f', '#ffd9a0'], day: ['#1f6fb8', '#5aaee0', '#cfeaf5'], winter: ['#5d7ea6', '#a9c3da', '#f3e3d3'] }
export function sky(c, stops = SKY.night, { y1 = H, stars = 0, t = 0, seed = 4 } = {}) { c.fillStyle = linear(c, 0, 0, 0, y1, stops.map((s, i) => [i / (stops.length - 1), s])); c.fillRect(0, 0, W, H); if (stars) dots(c, stars, t, seed) }
const DOTS = {}
export function dots(c, a = 1, t = 0, seed = 4) { const P = DOTS[seed] ??= (() => { const r = rng(seed * 77 + 5); return Array.from({ length: 330 }, () => [r() * W, r() * H, r(), r() * 9]) })(); for (const [x, y, m, f] of P) { c.fillStyle = `rgba(255,${226 + (m * 29 | 0)},${205 + (m * 50 | 0)},${(a * (.12 + m * m * .8) * (.8 + .2 * Math.sin(t * 1.4 + f))).toFixed(3)})`; const z = .9 + m * m * 2; c.fillRect(x, y, z, z) } }
let GRAN
/** The Sun: hot disc, darker edge, slow boiling surface and soft rays */
export function sun(c, x, y, r, { t = 0, a = 1, rays = 1, halo = 1, col = SUN } = {}) {
  if (a <= 0 || r <= 0) return
  if (!GRAN) { GRAN = createCanvas(700, 700); const g = GRAN.getContext('2d'), z = rng(8); for (let i = 0; i < 2600; i++) { g.fillStyle = z() > .5 ? `rgba(255,255,255,${z() * .10})` : `rgba(190,60,0,${z() * .09})`; g.beginPath(); g.arc(z() * 700, z() * 700, 5 + z() * 22, 0, TAU); g.fill() } }
  c.save(); c.globalAlpha *= a; c.globalCompositeOperation = 'lighter'
  if (halo) { c.fillStyle = radial(c, x, y, r * 4.6, [[0, hex(HOT, .55 * halo)], [.2, hex(HOT, .34 * halo)], [.45, hex('#c63a6a', .13 * halo)], [1, hex('#c63a6a', 0)]]); c.beginPath(); c.arc(x, y, r * 4.6, 0, TAU); c.fill(); c.fillStyle = radial(c, x, y, r * 1.7, [[0, hex(col, .9 * halo)], [.58, hex(col, .5 * halo)], [1, hex(col, 0)]]); c.beginPath(); c.arc(x, y, r * 1.7, 0, TAU); c.fill() }
  if (rays) for (let i = 0; i < 26; i++) { const an = i / 26 * TAU + t * .035 * (i % 2 ? 1 : -1.3), l = r * (1.7 + .55 * Math.sin(i * 2.4 + t * .8)), w = .045 + .02 * Math.sin(i * 5.1); c.fillStyle = radial(c, x, y, l, [[0, hex(col, .22 * rays)], [.55, hex(col, .16 * rays)], [1, hex(col, 0)]]); c.beginPath(); c.moveTo(x, y); c.arc(x, y, l, an - w, an + w); c.closePath(); c.fill() }
  c.restore(); c.save(); c.globalAlpha *= a; c.beginPath(); c.arc(x, y, r, 0, TAU); c.fillStyle = radial(c, x, y, r, [[0, '#fffbe4'], [.45, '#ffeaa0'], [.78, '#ffc949'], [.94, '#ff9d2e'], [1, '#ff7a26']]); c.fill(); c.clip()
  if (r > 60) { c.globalAlpha *= .8; const z = r * 2.9 / 700; c.translate(x, y); c.rotate(t * .012); c.scale(z, z); c.drawImage(GRAN, -350, -350) } c.restore()
}
/** Earth lit from the direction of the Sun. lean tips the axis on screen (degrees, + = top to the right) */
export function earth(c, e, { cx, cy, r, lon = 0, lat = 0, lean = 0, from = [-1, 0], a = 1, tex = 'globe', q, front = .12, axis = 0, eq = 0, gain = 2.15, halo = [120, 190, 255], flat = 0, tint, over } = {}) {
  if (a <= 0 || r < 1) return; const A = lean * RAD, n = Math.hypot(...from) || 1, sx = from[0] / n, sy = -from[1] / n, lx = sx * Math.cos(A) - sy * Math.sin(A), ly = sx * Math.sin(A) + sy * Math.cos(A), light = [lx, ly, front]
  group(c, { x: cx, y: cy, r: A, a }, () => {
    if (axis) { c.lineCap = 'round'; drawLine(c, [[0, -r * 1.42], [0, r * 1.42]], 1, { color: hex(CREAM, .9 * axis), w: Math.max(3, r * .022) }) }
    e[tex].draw(c, { lon, lat, r, cx: 0, cy: 0, light, gain, flat, halo, tint, q: q ?? clamp(420 / r, .35, 1) }); if (over) over(c, { lon, lat, r, cx: 0, cy: 0 })
    if (axis) { drawLine(c, [[0, -r * 1.42], [0, -r * .985 * Math.max(.2, Math.cos(lat * RAD))]], 1, { color: CREAM, w: Math.max(3, r * .022) }); if (lat < 0 || lat > 0) 0 }
    if (eq) { c.strokeStyle = hex(CREAM, .85 * eq); c.lineWidth = Math.max(2.5, r * .014); c.beginPath(); const yy = r * Math.sin(lat * RAD); c.ellipse(0, 0, r, Math.max(.5, Math.abs(yy)), 0, 0, Math.PI); c.stroke() } })
}

// ---------- the orbit ----------
export const ECC = .0167
/** Points of an orbit seen at an angle. flat 1 = from above, .3 = nearly edge-on. ecc exaggerates the stretch. M = 0..1 round the year from the closest pass */
export function orbit({ cx = 960, cy = 540, R = 380, flat = 1, ecc = ECC, turn = 180 } = {}) { const b = R * Math.sqrt(1 - ecc * ecc), f = R * ecc, w = turn * RAD
  const raw = E => { const x = R * Math.cos(E), y = b * Math.sin(E); return [cx + x * Math.cos(w) - y * Math.sin(w), cy + (x * Math.sin(w) + y * Math.cos(w)) * flat] }
  const kep = M => { let E = M * TAU; for (let i = 0; i < 12; i++) E -= (E - ecc * Math.sin(E) - M * TAU) / (1 - ecc * Math.cos(E)); return E }
  return { at: M => raw(kep(M)), ring: Array.from({ length: 181 }, (_, i) => raw(i / 180 * TAU)), sun: [cx + f * Math.cos(w), cy + f * Math.sin(w) * flat], mid: [cx, cy], seg: (m0, m1, n = 60) => Array.from({ length: n + 1 }, (_, i) => raw(kep(lerp(m0, m1, i / n)))) } }

// ---------- the whole planet's temperature, day by day (ERA5) ----------
const CL = J('climate.json'), CB = (() => { const b = readFileSync(path.join(ROOT, 'data/climate.bin')); return new Int16Array(b.buffer, b.byteOffset, b.length / 2) })()
export const globalT = day => { const d = ((day % 366) + 366) % 366, i = Math.floor(d), f = d - i; return lerp(CL.global[i], CL.global[(i + 1) % 366], f) }
const HEAT = [[-55, 30, 22, 92], [-35, 44, 60, 170], [-18, 76, 134, 234], [-5, 159, 214, 250], [3, 238, 234, 228], [12, 255, 214, 130], [21, 255, 158, 66], [29, 240, 84, 48], [38, 150, 22, 44]]
export const heat = T => { for (let i = 1; i < HEAT.length; i++) if (T <= HEAT[i][0]) { const a = HEAT[i - 1], b = HEAT[i], u = clamp((T - a[0]) / (b[0] - a[0])); return [1, 2, 3].map(q => lerp(a[q], b[q], u)) } return HEAT.at(-1).slice(1) }
const LUT = Array.from({ length: 1101 }, (_, i) => heat(i / 10 - 60))
/** Temperature picture for a day of the year (0 = 1 January), one pixel per 1.5 degrees, west edge at 180 W */
export function climate(day) { const n = CL.frames, u = ((day + .5) * n / 366 - .5 + n) % n, i = Math.floor(u), f = u - i, g = [i - 1, i, i + 1, i + 2].map(v => ((v % n) + n) % n), w = [-.5 * f + f * f - .5 * f ** 3, 1 - 2.5 * f * f + 1.5 * f ** 3, .5 * f + 2 * f * f - 1.5 * f ** 3, -.5 * f * f + .5 * f ** 3], cv = createCanvas(CL.cols, CL.rows), q = cv.getContext('2d'), id = q.createImageData(CL.cols, CL.rows), L = CL.rows * CL.cols
  for (let y = 0; y < CL.rows; y++) for (let x = 0; x < CL.cols; x++) { const s = y * CL.cols + (x + CL.cols / 2) % CL.cols; let v = 0; for (let z = 0; z < 4; z++) v += w[z] * CB[g[z] * L + s]; const p = LUT[clamp(Math.round(v + 600), 0, 1100)], k = (y * CL.cols + x) * 4; id.data[k] = p[0]; id.data[k + 1] = p[1]; id.data[k + 2] = p[2]; id.data[k + 3] = 255 } q.putImageData(id, 0, 0); return cv }
let COAST
/** Flat world coloured by temperature */
export function heatmap(c, day, { x = 0, y = 60, w = 1920, a = 1, line = .55 } = {}) { const im = climate(day), h = w / 2; c.save(); c.globalAlpha *= a; c.imageSmoothingEnabled = true; c.imageSmoothingQuality = 'high'; c.drawImage(im, x, y, w, h * CL.rows / (CL.rows - 1)); if (!COAST) { COAST = new Path2D(); const pr = geoEquirectangular().scale(1000 / TAU).translate([500, 250]); geoPath(pr, COAST)(landGeo()) } c.translate(x, y); c.scale(w / 1000, w / 1000); c.strokeStyle = hex('#1a0f33', line); c.lineWidth = 1.5 / (w / 1000); c.lineJoin = 'round'; c.stroke(COAST); c.restore() }
let LG; function landGeo() { if (!LG) { const t = JSON.parse(readFileSync(path.join(ROOT, 'node_modules/world-atlas/land-50m.json'), 'utf8')); LG = feature(t, t.objects.land) } return LG }
/** A globe coloured by temperature */
export function heatGlobe(day) { const g = new Globe(), w = 1024, h = 512, cv = createCanvas(w, h), q = cv.getContext('2d'); q.imageSmoothingEnabled = true; q.imageSmoothingQuality = 'high'; q.drawImage(climate(day), 0, 0, w, h); q.save(); if (!COAST) heatmap(createCanvas(8, 8).getContext('2d'), 0); q.scale(w / 1000, w / 1000); q.strokeStyle = 'rgba(26,15,51,.6)'; q.lineWidth = 1.6; q.stroke(COAST); q.restore(); g.tex = q.getImageData(0, 0, w, h).data; g.w = w; g.h = h; return g }
export { loadImage, layer, Camera, Globe, Terrain, countries, fillPath, strokePath, mx, my }
