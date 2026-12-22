// Scene kit: the building blocks an episode is assembled from. Each function returns something that draws itself on cue.
import { clamp, lerp, inv, ease, rng, hex, mix, fmt, group, rrect, text, rise, measure, wrap, drawLine, curve, radial, linear, glow, vignette, icon, flag, wobble, createCanvas, Path2D, ROOT, TAU } from './engine.mjs'
import { Camera, Terrain, countries, layer, fillPath, strokePath, highlight, spotlight, label as mapLabel, pin, route, mx, my, kmPerPx, geoCentroid } from './map.mjs'
import { geoAzimuthalEqualArea, geoPath, geoDistance } from 'd3-geo'
import { readFileSync } from 'node:fs'
import path from 'node:path'

export const PAL = { ink: '#0b1220', deep: '#121d31', paper: '#f6f1e7', sun: '#ffcf3f', coral: '#ff6250', teal: '#2fd0b5', sky: '#6cc9ff', mute: '#a9b8c9', sea: '#0e2a42', lake: '#1b4a69' }
const on = (k, at, d = .6, e = 'out') => at === undefined ? 1 : k.p(at, d, e)
const vis = (k, o, d = .6) => on(k, o.at, d) * (o.out !== undefined ? 1 - k.p(o.out, .45, 'io') : 1)

// ---------- backdrops ----------
let CONT
function contours() { // drifting contour lines: the house texture for scenes without a map
  if (CONT) return CONT; const gw = 260, gh = 150, r = rng(41), blobs = Array.from({ length: 26 }, () => [r() * gw, r() * gh, 10 + r() * 34, r() * 2 - .75]), g = new Float32Array(gw * gh)
  for (let y = 0; y < gh; y++) for (let x = 0; x < gw; x++) { let v = 0; for (const [a, b, s, h] of blobs) v += h * Math.exp(-((x - a) ** 2 + (y - b) ** 2) / (2 * s * s)); g[y * gw + x] = v }
  CONT = []; for (let l = -.6; l < 1.6; l += .13) { const p = new Path2D(); for (let y = 0; y < gh - 1; y++) for (let x = 0; x < gw - 1; x++) { const a = g[y * gw + x], b = g[y * gw + x + 1], c = g[(y + 1) * gw + x + 1], d = g[(y + 1) * gw + x], e = []; if (a > l !== b > l) e.push([x + (l - a) / (b - a), y]); if (b > l !== c > l) e.push([x + 1, y + (l - b) / (c - b)]); if (c > l !== d > l) e.push([x + 1 - (l - c) / (d - c), y + 1]); if (d > l !== a > l) e.push([x, y + 1 - (l - d) / (a - d)]); for (let i = 0; i + 1 < e.length; i += 2) { p.moveTo(e[i][0] * 9, e[i][1] * 9); p.lineTo(e[i + 1][0] * 9, e[i + 1][1] * 9) } } CONT.push(p) }
  return CONT
}
export function stage(c, k, { W = 1920, H = 1080, tone = PAL.ink, line = '#8fb4d8', a = .10, light = '#1d3150', seed = 0 } = {}) {
  c.fillStyle = tone; c.fillRect(0, 0, W, H); c.fillStyle = radial(c, W * .5, H * .38, Math.max(W, H) * .75, [[0, hex(light, .95)], [1, hex(light, 0)]]); c.fillRect(0, 0, W, H)
  c.save(); c.globalAlpha = a; c.strokeStyle = line; c.lineWidth = 1.6; c.translate(-190 + Math.sin(k.T * .05 + seed) * 70, -120 + Math.cos(k.T * .043 + seed) * 50); if (H > W) c.scale(1.05, 1.55); contours().forEach((p, i) => { c.lineWidth = i % 4 === 0 ? 2.6 : 1.4; c.stroke(p) }); c.restore(); vignette(c, W, H, .5)
}
export function scrim(c, side, a = .8, W = 1920, H = 1080) { if (a <= 0) return; const g = { left: [0, 0, W * .62, 0], right: [W, 0, W * .38, 0], bottom: [0, H, 0, H * .45], top: [0, 0, 0, H * .42] }[side]; c.save(); c.fillStyle = linear(c, ...g, [[0, hex(PAL.ink, a)], [.55, hex(PAL.ink, a * .62)], [1, hex(PAL.ink, 0)]]); c.fillRect(0, 0, W, H); c.restore() }

// ---------- maps ----------
/** Loads terrain pictures and softens the edges of regional ones so they melt into the world map underneath */
export async function loadTerrain(names) {
  const out = {}; for (const n of names) { const t = await Terrain.load(n); if (!n.startsWith('world')) { const { width: w, height: h } = t.img, cv = createCanvas(w, h), x = cv.getContext('2d'); x.drawImage(t.img, 0, 0); x.globalCompositeOperation = 'destination-in'; const f = Math.min(w, h) * .09
    for (const [a, b, c2, d] of [[0, 0, f, 0], [w, 0, w - f, 0], [0, 0, 0, f], [0, h, 0, h - f]]) { x.fillStyle = linear(x, a, b, c2, d, [[0, 'rgba(0,0,0,0)'], [1, 'rgba(0,0,0,1)']]); x.fillRect(0, 0, w, h) } t.img = cv } out[n] = t } return out
}
/** A relief map scene. cam: [[when, lon, lat, zoom, ease], ...]. els draw on the map, hud draws on the screen. */
export function map({ terrain = [], cam, els = [], hud = [], borders = .34, res = '50m', lakes = 'ne_50m_lakes', dim = 0, vig = .5, under = [] }) {
  return (c, k, env) => {
    const W = env.W, H = env.H, m = new Camera(k, cam, W, H), cs = countries(res); c.fillStyle = '#071b2e'; c.fillRect(0, 0, W, H)
    for (const n of terrain) env.terr[n].draw(c, m)
    if (lakes) for (const f of layer(lakes)) if ((f.props.scalerank ?? 0) <= (m.z > 5 ? 3 : 1)) fillPath(c, m, f.path, PAL.lake, .95)
    const D = typeof dim === 'function' ? dim(k) : dim; if (D) { c.fillStyle = hex(PAL.ink, D); c.fillRect(0, 0, W, H) }
    under.forEach(f => f(c, k, env, m)); if (borders) strokePath(c, m, cs.borders, '#ffffff', clamp(1 + (m.z - 3) * .35, 1, 2.4), borders)
    els.forEach(f => f(c, k, env, m)); vignette(c, W, H, vig); hud.forEach(f => f(c, k, env))
  }
}
const get = (res, n) => { const f = countries(res).by[n]; if (!f) throw new Error(`No country "${n}" in the map data`); return f }
const arr = v => Array.isArray(v) ? v : [v]
export const hl = (names, at, { color = PAL.sun, out, fill = .4, w = 5, res = '50m', d = 1.1 } = {}) => (c, k, e, m) => { const q = on(k, at, d, 'io') * (out !== undefined ? 1 - k.p(out, .5) : 1); if (q > 0) arr(names).forEach(n => highlight(c, m, get(res, n), color, q, { fill, w })) }
export const tint = (names, at, { color = PAL.coral, a = .5, out, res = '50m', edge = true, stagger = 0 } = {}) => (c, k, e, m) => arr(names).forEach((n, i) => { const q = on(k, at === undefined ? undefined : k.at(at) + i * stagger, .5) * (out !== undefined ? 1 - k.p(out, .5) : 1); if (q > 0) { const f = get(res, n); fillPath(c, m, f.path, color, a * q); if (edge) strokePath(c, m, f.path, color, 2.5, q) } })
export const spot = (names, at, { a = .6, out, res = '50m' } = {}) => (c, k, e, m) => { const q = on(k, at, .9, 'io') * (out !== undefined ? 1 - k.p(out, .6) : 1); if (q > 0) spotlight(c, m, arr(names).map(n => get(res, n)), a * q) }
export const lab = (str, lon, lat, at, o = {}) => (c, k, e, m) => { const q = vis(k, { at, out: o.out }); if (q > 0) mapLabel(c, m, str, lon, lat, { size: 44, weight: 800, ls: .1, ...o, a: q }) }
export const city = (name, lon, lat, at, o = {}) => (c, k, e, m) => { const q = vis(k, { at, out: o.out }, .5); if (q > 0) pin(c, m, lon, lat, q, { name, t: k.t, ...o }) }
export const way = (pts, at, { d = 1.6, color = PAL.sun, w = 7, head = 0, dash, out, shadow = true, e: ez = 'io' } = {}) => (c, k, e, m) => { const q = on(k, at, d, ez), a = out !== undefined ? 1 - k.p(out, .5) : 1; if (q <= 0 || a <= 0) return; const s = pts.map(p => m.pt(...p)); c.save(); c.globalAlpha *= a; if (shadow) drawLine(c, s.map(([x, y]) => [x, y + 3]), q, { color: 'rgba(5,9,16,.6)', w: w + 6, dash, head: head && head + 4 }); drawLine(c, s, q, { color, w, head, dash }); c.restore() }
export const arc = (a, b, at, o = {}) => (c, k, e, m) => { const q = on(k, at, o.d || 1.2, 'io') * 1; if (q > 0) route(c, m, a, b, q, { head: 18, w: 7, lift: 70, ...o }) }
/** Named rivers from the map data, drawn on from source to mouth */
export const river = (names, at, { color = PAL.sky, w = 5, d = 2, out, file = 'ne_50m_rivers_lake_centerlines', a = 1 } = {}) => (c, k, e, m) => { const q = on(k, at, d, 'io'), al = out !== undefined ? 1 - k.p(out, .5) : 1; if (q <= 0 || al <= 0) return; for (const f of layer(file)) { if (names !== '*' && !arr(names).includes(f.props.name)) continue; c.save(); c.globalAlpha *= al * a; const s = m.apply(c), L = 60 * 4096 / 360; c.lineCap = c.lineJoin = 'round'; c.setLineDash([L * q, 1e6]); c.strokeStyle = 'rgba(5,16,30,.55)'; c.lineWidth = (w + 5) / s; c.stroke(f.path); c.strokeStyle = color; c.lineWidth = w / s; c.stroke(f.path); c.restore() } }
export const allRivers = (a = .5, w = 2) => (c, k, e, m) => { for (const f of layer('ne_50m_rivers_lake_centerlines')) if (f.props.scalerank <= (m.z > 4.5 ? 6 : 4)) strokePath(c, m, f.path, '#5fb0dc', w, a) }
export const km = (a, b) => geoDistance(a, b) * 6371.0088
/** Dimension line whose number is computed from the coordinates, never typed by hand */
export const gauge = (a, b, at, { color = '#fff', size = 34, out, note = '', miles = false, dy = -22 } = {}) => (c, k, e, m) => { const q = on(k, at, .9, 'io') * (out !== undefined ? 1 - k.p(out, .4) : 1); if (q <= 0) return; const A = m.pt(...a), B = m.pt(...b), an = Math.atan2(B[1] - A[1], B[0] - A[0]), n = [Math.cos(an + Math.PI / 2) * 16, Math.sin(an + Math.PI / 2) * 16], E1 = [lerp(A[0], B[0], q), lerp(A[1], B[1], q)]; for (const [p, o] of [[A, 1], [E1, 1]]) drawLine(c, [[p[0] - n[0], p[1] - n[1]], [p[0] + n[0], p[1] + n[1]]], o, { color, w: 5 }); drawLine(c, [A, E1], 1, { color, w: 5 }); const v = km(a, b) * q; text(c, `${fmt(Math.round(v / 10) * 10)} km${miles ? ` (${fmt(Math.round(v * .621371 / 10) * 10)} mi)` : ''}${note}`, (A[0] + B[0]) / 2, (A[1] + B[1]) / 2 + dy, { size, weight: 800, align: 'center', color, stroke: 'rgba(6,9,16,.85)', strokeW: 9 }) }
export const zone = (lon, lat, radiusKm, at, { color = PAL.coral, out, a = .28, d = .9 } = {}) => (c, k, e, m) => { const q = on(k, at, d, 'back') * (out !== undefined ? 1 - k.p(out, .4) : 1); if (q <= 0) return; const [x, y] = m.pt(lon, lat), r = radiusKm / kmPerPx({ ...m, y: my(lat) }) * q; c.save(); c.fillStyle = hex(color, a); c.strokeStyle = color; c.lineWidth = 5; c.beginPath(); c.arc(x, y, Math.max(0, r), 0, TAU); c.fill(); c.stroke(); c.restore() }
/** A freehand area given as [[lon,lat],...] */
export const area = (pts, at, { color = PAL.coral, a = .34, out, w = 4, dash } = {}) => (c, k, e, m) => { const q = on(k, at, .9) * (out !== undefined ? 1 - k.p(out, .5) : 1); if (q <= 0) return; const s = pts.map(p => m.pt(...p)); c.save(); c.globalAlpha *= q; c.beginPath(); const n = s.length; for (let i = 0; i < n; i++) { const p = s[i], r = s[(i + 1) % n], mxy = [(p[0] + r[0]) / 2, (p[1] + r[1]) / 2]; i ? c.quadraticCurveTo(...p, ...mxy) : c.moveTo(...mxy) } c.quadraticCurveTo(...s[0], (s[0][0] + s[1][0]) / 2, (s[0][1] + s[1][1]) / 2); c.closePath(); c.fillStyle = hex(color, a); c.fill(); c.strokeStyle = color; c.lineWidth = w; if (dash) c.setLineDash(dash); c.stroke(); c.restore() }
/** Boxed note with a leader line to a place */
export const callout = (str, lon, lat, dx, dy, at, { color = PAL.sun, size = 34, out, max = 420 } = {}) => (c, k, e, m) => { const q = vis(k, { at, out }, .7); if (q <= 0) return; const [x, y] = m.pt(lon, lat), bx = x + dx, by = y + dy, o = { size, weight: 700, max, lh: 1.16 }, L = wrap(c, str, max, o), w = Math.max(...L.map(l => measure(c, l, o))) + 48, h = L.length * size * 1.16 + 34; drawLine(c, [[x, y], [bx, by]], q, { color, w: 4 }); c.fillStyle = color; c.beginPath(); c.arc(x, y, 9 * q, 0, TAU); c.fill(); group(c, { x: bx, y: by, a: inv(.35, 1, q), s: lerp(.92, 1, q) }, () => { c.fillStyle = hex(PAL.ink, .93); rrect(c, dx > 0 ? 0 : -w, -h / 2, w, h, 14); c.fill(); c.strokeStyle = color; c.lineWidth = 3; c.stroke(); text(c, str, (dx > 0 ? 0 : -w) + 24, -h / 2 + 17 + size * .86, o) }) }

// ---------- on-screen text ----------
export const src = (str, at = 0, o = {}) => (c, k, e) => text(c, str, 64, e.H - 40, { size: 23, weight: 500, font: 'Inter', color: hex('#ffffff', .66), a: vis(k, { at, ...o }) })
export const title = (str, at, { x = 110, y = 500, size = 104, max = 1150, out, align = 'left', color = '#fff', accent = PAL.sun, weight = 800, side, d = 1.2, lh = 1.04, sa = .82 } = {}) => (c, k, e) => { const q = on(k, at, d, 'lin'), a = out !== undefined ? 1 - k.p(out, .4) : 1; if (q <= 0 || a <= 0) return; c.save(); c.globalAlpha *= a; if (side) scrim(c, side, sa * inv(0, .3, q), e.W, e.H); rise(c, str, x, y, q, { size, max, align, color, accent, weight, lh, ls: -.015 }); c.restore() }
/** Large number that counts up, with a caption below. text may hold {n} for the number */
export const big = (value, caption, at, { x = 110, y = 780, size = 170, out, color = PAL.sun, from = 0, f = v => fmt(v), t = '{n}', align = 'left', cap = 44, max = 900, side, d = 1.1, sa = .82 } = {}) => (c, k, e) => { const q = on(k, at, .5), a = out !== undefined ? 1 - k.p(out, .4) : 1; if (q <= 0 || a <= 0) return; c.save(); c.globalAlpha *= a; if (side) scrim(c, side, sa * q, e.W, e.H); const v = typeof value === 'number' ? t.replace('{n}', f(lerp(from, value, on(k, at, d, 'expo')))) : value; group(c, { x, y: y + (1 - q) * 40, a: q }, () => { text(c, v, 0, 0, { size, weight: 900, color, align, ls: -.02 }); if (caption) text(c, caption, 4, cap * 1.45, { size: cap, weight: 600, align, max, lh: 1.2, color: '#fff' }) }); c.restore() }
export const chip = (str, at, { x = 64, y = 74, color = PAL.sun, ink = PAL.ink, size = 28, out, ic } = {}) => (c, k) => { const q = vis(k, { at, out }, .5); if (q <= 0) return; const o = { size, weight: 800, ls: .06 }, w = measure(c, str, o) + 44 + (ic ? size * 1.5 : 0), h = size * 1.75; group(c, { x: x - (1 - q) * 30, y, a: q }, () => { c.fillStyle = color; rrect(c, 0, -h / 2, w, h, h / 2); c.fill(); if (ic) icon(c, ic, 22 + size * .55, 0, size * 1.3, ink); text(c, str, 22 + (ic ? size * 1.5 : 0), size * .36, { ...o, color: ink }) }) }
export const flagTag = (code, name, at, { x, y, w = 150, size = 46, out } = {}) => (c, k) => { const q = vis(k, { at, out }); if (q <= 0) return; group(c, { x, y, a: q, s: lerp(.9, 1, q) }, () => { flag(c, code, 0, 0, w); if (name) text(c, name, 0, w * .375 + size * 1.25, { size, weight: 800, align: 'center' }) }) }
export const lines3 = (rows, { x = 110, y = 300, gap = 150, size = 54, ic = 84, max = 1300, color = PAL.sun } = {}) => (c, k) => rows.forEach(([at, ico, str, sub], i) => { const q = on(k, at, .6, 'out'); if (q <= 0) return; group(c, { x: x + (1 - q) * -40, y: y + i * gap, a: q }, () => { c.fillStyle = hex(color, .16); rrect(c, 0, -ic / 2 - 18, ic + 36, ic + 36, 24); c.fill(); icon(c, ico, ic / 2 + 18, 0, ic, color); text(c, str, ic + 76, sub ? -2 : size * .35, { size, weight: 800, max }); if (sub) text(c, sub, ic + 76, size * .86, { size: size * .6, weight: 500, color: PAL.mute, max }) }) })

// ---------- special scenes ----------
/** A slice through real terrain. data = {km, h:[metres], labels} from data/profile.mjs */
export const loadProfile = n => JSON.parse(readFileSync(path.join(ROOT, 'data', `${n}.profile.json`), 'utf8'))
export function profile(c, k, P, { at = 0, d = 2.6, x = 150, y = 860, w = 1620, h = 520, max, sea = true, marks = [], color = '#c9a66b', top = '#f3e2bd', ticks = [], unit = 'm' } = {}) {
  const M = max || Math.max(...P.h) * 1.12, lo = Math.min(0, ...P.h), q = on(k, at, d, 'sine'), n = P.h.length, X = i => x + i / (n - 1) * w, Y = v => y - v / M * h, m = Math.max(2, Math.floor(q * (n - 1)))
  ticks.forEach(t => { const a = on(k, at, .6); drawLine(c, [[x, Y(t)], [x + w, Y(t)]], a, { color: 'rgba(255,255,255,.12)', w: 2 }); text(c, `${fmt(t)} ${unit}`, x - 16, Y(t) + 9, { size: 25, weight: 600, align: 'right', color: PAL.mute, a }) })
  if (q <= 0) return { X, Y }
  if (sea) { c.fillStyle = hex(PAL.sky, .32); c.fillRect(x, Y(0), w * q, y + 60 - Y(0)) }
  c.save(); c.beginPath(); c.moveTo(X(0), y + 60); for (let i = 0; i <= m; i++) c.lineTo(X(i), Y(P.h[i])); c.lineTo(X(m), y + 60); c.closePath(); c.fillStyle = linear(c, 0, Y(M), 0, y + 60, [[0, top], [.5, color], [1, '#5d4526']]); c.fill(); c.restore()
  drawLine(c, P.h.slice(0, m + 1).map((v, i) => [X(i), Y(v)]), 1, { color: '#fff6df', w: 4 })
  marks.forEach(([f, str, sub, ma, up = 70]) => { const a = on(k, ma, .6); if (a <= 0) return; const i = Math.round(f * (n - 1)), px = X(i), py = Y(P.h[i]); drawLine(c, [[px, py - 8], [px, py - up]], a, { color: '#fff', w: 3 }); text(c, str, px, py - up - (sub ? 46 : 14), { size: 36, weight: 800, align: 'center', a }); if (sub) text(c, sub, px, py - up - 12, { size: 28, weight: 600, align: 'center', color: PAL.sun, a }) })
  return { X, Y, at: i => P.h[i] }
}
/** Countries drawn at true relative size (equal-area), so nothing is stretched by the map projection */
export function trueSize(c, feats, { cx = 960, cy = 560, pxPer1000km = 180, a = 1, fill = PAL.sun, stroke = '#fff', rot = 0, lw = 3 } = {}) {
  for (const f of arr(feats)) { const ce = geoCentroid(f.geometry), pr = geoAzimuthalEqualArea().rotate([-ce[0], -ce[1], rot]).scale(pxPer1000km * 6.371).translate([cx, cy]).precision(.2); c.save(); c.globalAlpha *= a; c.beginPath(); geoPath(pr, c)(f.geometry); if (fill) { c.fillStyle = fill; c.fill() } c.strokeStyle = stroke; c.lineWidth = lw; c.lineJoin = 'round'; c.stroke(); c.restore() }
}
export function timeline(c, k, items, { x = 170, y = 620, w = 1580, from, to, at = 0, size = 34, ticks = [], color = PAL.sun } = {}) {
  const X = v => x + (v - from) / (to - from) * w; drawLine(c, [[x, y], [x + w, y]], on(k, at, 1.1, 'io'), { color: 'rgba(255,255,255,.5)', w: 6 }); ticks.forEach(t => text(c, String(t), X(t), y + 58, { size: 28, weight: 600, align: 'center', color: PAL.mute, a: on(k, at, 1) }))
  items.forEach(([yr, str, sub, ia, up = 1, h = 130]) => { const q = on(k, ia, .7); if (q <= 0) return; const px = X(yr), dir = up ? -1 : 1; drawLine(c, [[px, y], [px, y + dir * h]], q, { color, w: 4 }); c.fillStyle = color; c.beginPath(); c.arc(px, y, 13 * ease.back(q), 0, TAU); c.fill(); const ty = up ? y - h - 20 - (sub ? size * 1.05 : 0) : y + h + size; text(c, str, px, ty, { size: size * 1.12, weight: 800, align: 'center', a: q, color: '#fff' }); if (sub) text(c, sub, px, ty + size * 1.12, { size: size * .84, weight: 500, align: 'center', a: q, color: PAL.mute, max: 380 }) })
}
export { countries, get as country }
