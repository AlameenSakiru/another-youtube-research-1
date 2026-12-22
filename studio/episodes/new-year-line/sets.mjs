// Look and shared parts for the New Year film: a printed atlas, ink, and a wave of gold that follows midnight round the world
import { readFileSync } from 'node:fs'
import path from 'node:path'
import { createCanvas, clamp, lerp, inv, ease, rng, hex, mix, fmt, TAU, ROOT, group, rrect, text, measure, drawLine, radial, linear, glow, vignette, icon, flag, wrap } from '../../lib/engine.mjs'
import { Camera, layer, countries, fillPath, strokePath, mx, my } from '../../lib/map.mjs'
import * as S from '../../lib/story.mjs'
import * as A from '../../lib/art.mjs'
export { S, A }
const J = n => JSON.parse(readFileSync(path.join(ROOT, 'data', n), 'utf8'))
export const W = 1920, H = 1080, INK = '#2a2118', RED = '#c2342b', GOLD = '#eeb02f', BLUE = '#2f5f80', TEAL = '#2c7a78', PAPER = '#f3ebd6', SOFT = '#7a6a55'
export const SERIF = { font: 'Instrument Serif', weight: 400, ls: -.012 }, MONO = { font: 'JetBrains Mono', weight: 700, ls: -.03 }, SANS = { font: 'Archivo', weight: 700 }
export const part = (c, k, a, b, fn, fi = .35, fo = .35) => { const q = k.win(a, b, fi, fo); if (q > 0) group(c, { a: q }, () => fn(q)) }

// ---------- time ----------
// u = hours since 00:00 London time on 31 December. Midnight reaches a place with offset m minutes at u = 24 - m / 60
const Z = layer('newyear_zones'), SHARE = J('newyear_share.json').map(o => [24 - o.m / 60, o.share])
export const shareAt = u => { let s = 0; for (const [t, v] of SHARE) if (u >= t) s = v; return s }
const shareSoft = u => { let s = 0, prev = 0; for (const [t, v] of SHARE) { s += (v - prev) * ease.io(inv(t, t + .22, u)); prev = v } return s }
export const clockText = u => { const x = ((u % 24) + 24) % 24, h = Math.floor(x + 1e-6), m = Math.floor((x - h) * 60 + 1e-4); return `${String(h).padStart(2, '0')}:${String(m).padStart(2, '0')}` }
/** Every time zone tinted by whether its midnight has passed: cool = still 2026, gold = 2027 */
export function wave(c, m, u, { a = 1, cool = '#a9c3cf', hot = '#f6bf45', lines = .35 } = {}) {
  if (a <= 0) return; c.save(); c.globalCompositeOperation = 'multiply'
  for (const z of Z) { const t0 = 24 - z.props.m / 60, q = ease.io(inv(t0, t0 + .3, u)); fillPath(c, m, z.path, mix(cool, hot, q), a) } c.restore()
  for (const z of Z) { const t0 = 24 - z.props.m / 60, d = u - t0; if (d > 0 && d < .9) strokePath(c, m, z.path, '#fff3c4', 7, a * (1 - d / .9)) ; if (lines) strokePath(c, m, z.path, INK, 1.4, a * lines) }
}
/** Flash one zone (offset in minutes) */
export const zoneGlow = (c, m, off, col, a) => { if (a > 0) for (const z of Z) if (z.props.m === off) { fillPath(c, m, z.path, col, a * .5); strokePath(c, m, z.path, col, 5, a) } }

/** Corner panel that stays through the film: London time and the share of humanity already in 2027 */
export function hud(c, k, u, { a = 1 } = {}) {
  if (a <= 0) return; const s = shareSoft(u), day = u < 24 ? '31 Dec' : '1 Jan'
  group(c, { x: 1290, y: 38, a }, () => {
    c.save(); c.shadowColor = 'rgba(42,33,24,.35)'; c.shadowBlur = 26; c.shadowOffsetY = 8; rrect(c, 0, 0, 580, 124, 14); c.fillStyle = '#fbf6e8'; c.fill(); c.restore(); c.strokeStyle = hex(INK, .5); c.lineWidth = 2; rrect(c, 7, 7, 566, 110, 9); c.stroke()
    text(c, clockText(u), 26, 68, { ...MONO, size: 58, color: INK }); text(c, `${day}, London time`, 28, 100, { ...SANS, size: 22, weight: 600, color: SOFT })
    const x = 262, w = 288; text(c, 'People already in 2027', x, 42, { ...SANS, size: 21, weight: 600, color: SOFT }); text(c, s < 1 ? `${s < .005 ? '0' : s < .1 ? s.toFixed(2) : s.toFixed(1)}%` : `${Math.round(s)}%`, x + w, 100, { ...MONO, size: 34, color: INK, align: 'right' })
    rrect(c, x, 58, w, 14, 7); c.fillStyle = '#c9d8dd'; c.fill(); if (s > .05) { rrect(c, x, 58, Math.max(10, w * s / 100), 14, 7); c.fillStyle = GOLD; c.fill() }
  })
}
export const src = (c, k, str, at = 0, out) => text(c, str, 64, H - 34, { size: 22, weight: 500, font: 'Inter', color: hex(INK, .72), stroke: 'rgba(243,235,214,.8)', strokeW: 6, a: k.p(at, .5) * (out === undefined ? 1 : 1 - k.p(out, .4)) })

// ---------- map ----------
/** A paper map. els(c, m) draws in map space on top of the zones */
export function atlas(c, k, e, cam, { u, els = [], wash = 1, lines = .3, borders = .4, terr = ['world_paper'], vig = .32, fade = 0, dl } = {}) {
  const m = new Camera(k, cam, W, H); c.fillStyle = '#cfdcd6'; c.fillRect(0, 0, W, H); for (const n of terr) e.terr[n].draw(c, m)
  if (u !== undefined && wash) wave(c, m, u, { a: wash, lines }); if (borders) strokePath(c, m, countries('50m').borders, INK, 1.3, borders)
  if (fade) { c.fillStyle = hex(PAPER, fade); c.fillRect(0, 0, W, H) } if (dl) dateline(c, m, dl); for (const f of els) f(c, m); vignette(c, W, H, vig); return m
}
export function lab(c, m, str, lon, lat, { size = 42, col = INK, a = 1, dx = 0, dy = 0, font = SERIF, align = 'center' } = {}) { if (a <= 0) return; const [x, y] = m.pt(lon, lat); text(c, str, x + dx, y + dy, { ...font, size, color: col, align, stroke: 'rgba(249,243,226,.92)', strokeW: size * .2, a }) }
export function dot(c, m, lon, lat, name, { q = 1, side = 1, size = 44, col = RED, r = 11, t = 0, font = SERIF } = {}) {
  if (q <= 0) return; const [x, y] = m.pt(lon, lat), b = ease.back(clamp(q)), z = (t * .6) % 1; c.save(); c.globalAlpha *= (1 - z) * .55 * clamp(q); c.strokeStyle = col; c.lineWidth = 4; c.beginPath(); c.arc(x, y, r * (1 + z * 3.4), 0, TAU); c.stroke(); c.restore()
  c.fillStyle = '#fbf6e8'; c.beginPath(); c.arc(x, y, r * 1.5 * b, 0, TAU); c.fill(); c.fillStyle = col; c.beginPath(); c.arc(x, y, r * b, 0, TAU); c.fill(); if (name) text(c, name, x + side * (r + 16), y + size * .32, { ...font, size, color: INK, align: side > 0 ? 'left' : 'right', stroke: 'rgba(249,243,226,.92)', strokeW: size * .2, a: q })
}
const DL = J('dateline.json'), oldX = y => y > -5 || y < -51.5 ? 180 : y > -15.5 ? 180 + (-5 - y) / 10.5 * 7.5 : y > -45 ? 187.5 : 187.5 - (-45 - y) / 6.5 * 7.5
/** The date line. kiri and samoa run from 0 (before each country moved) to 1 (today). p draws it on from north to south */
export function dateline(c, m, { p = 1, kiri = 1, samoa = 1, w = 9, col = RED, a = 1, dash } = {}) {
  if (a <= 0 || p <= 0) return; const P = []; DL.forEach(([x, y]) => { const q = y < 8 && y > -11.7 ? kiri : y <= -11.7 && y > -15.2 ? samoa : 1; P.push(m.pt(lerp(y < 40 && y > -45.1 ? oldX(y) : x, x, q), y)) })
  // vertices of the bulge collapse onto the old line when it is not there yet
  c.save(); c.globalAlpha *= a; drawLine(c, P, p, { color: 'rgba(251,246,232,.75)', w: w * 2.1 }); drawLine(c, P, p, { color: col, w, dash }); c.restore()
}
// ---------- props ----------
/** A page from a wall calendar */
export function page(c, { x, y, s = 1, r = 0, a = 1, top = '', big = '', sub = '', col = RED, w = 380, bigSize = 170, fl } = {}) {
  if (a <= 0) return; group(c, { x, y, s, r, a }, () => { const h = w * 1.02; c.save(); c.shadowColor = 'rgba(42,33,24,.45)'; c.shadowBlur = 34; c.shadowOffsetY = 14; rrect(c, -w / 2, -h / 2, w, h, 14); c.fillStyle = '#fdf9ee'; c.fill(); c.restore()
    c.save(); rrect(c, -w / 2, -h / 2, w, h, 14); c.clip(); c.fillStyle = col; c.fillRect(-w / 2, -h / 2, w, h * .235); c.fillStyle = 'rgba(42,33,24,.07)'; for (let i = 0; i < 3; i++) c.fillRect(-w / 2, h / 2 - 5 - i * 5, w, 1.6); c.restore()
    for (const d of [-1, 1]) { c.fillStyle = '#5b5046'; rrect(c, d * w * .26 - 8, -h / 2 - 22, 16, 44, 8); c.fill() }
    const ts = Math.min(w * .125, w * .84 / Math.max(1, measure(c, top, { ...SANS, size: 1, weight: 800, ls: .04 }))); text(c, top, fl ? 24 : 0, -h * .355 + ts * .12, { ...SANS, size: ts, weight: 800, ls: .04, color: '#fff', align: 'center' })
    const bs = Math.min(w * bigSize / 380, w * .9 / measure(c, big, { ...SERIF, size: 1 })); text(c, big, 0, h * .13 + bs * .22, { ...SERIF, size: bs, color: INK, align: 'center' }); if (sub) text(c, sub, 0, h * .425, { ...SANS, size: Math.min(w * .072, w * .88 / measure(c, sub, { ...SANS, size: 1, weight: 600 })), weight: 600, color: SOFT, align: 'center' }) })
}
/** Rubber stamp that thumps down */
const stamps = {}
export function stamp(c, k, at, { x, y, top, big, sub, col = RED, r = -.06, s = 1, out } = {}) {
  const q = k.p(at, .22, 'in'), o = out === undefined ? 1 : 1 - k.p(out, .4); if (q <= 0 || o <= 0) return; const id = top + big + sub + col
  if (!stamps[id]) { const cv = createCanvas(900, 520), t = cv.getContext('2d'); t.translate(450, 260); t.strokeStyle = col; t.lineWidth = 14; rrect(t, -400, -215, 800, 430, 34); t.stroke(); t.lineWidth = 5; rrect(t, -378, -193, 756, 386, 22); t.stroke(); text(t, top, 0, -98, { ...SANS, size: Math.min(74, 640 / measure(t, top, { ...SANS, size: 1, weight: 800, ls: .1 })), weight: 800, ls: .1, color: col, align: 'center' }); text(t, big, 0, 96, { ...SERIF, size: Math.min(260, 660 / measure(t, big, { ...SERIF, size: 1 })), color: col, align: 'center' }); if (sub) text(t, sub, 0, 164, { ...SANS, size: Math.min(44, 660 / measure(t, sub, { ...SANS, size: 1, weight: 600 })), weight: 600, color: col, align: 'center' })
    t.globalCompositeOperation = 'destination-out'; const g = rng(id.length * 31 + 7); for (let i = 0; i < 2600; i++) { t.globalAlpha = .25 + g() * .6; t.beginPath(); t.arc((g() - .5) * 860, (g() - .5) * 480, g() * 3.2, 0, TAU); t.fill() } stamps[id] = cv }
  group(c, { x, y, r, s: s * lerp(1.7, 1, q), a: Math.min(1, q * 1.4) * o * .95 }, () => { c.save(); c.globalCompositeOperation = 'multiply'; c.drawImage(stamps[id], -450, -260); c.restore() })
}
/** Heading in the film's serif, with an optional small line above */
export function head(c, k, str, at, { x = 110, y = 860, size = 118, out, col = INK, max = 1200, over, a = 1, align = 'left', shade = 0 } = {}) {
  const q = k.p(at, .5) * (out === undefined ? 1 : 1 - k.p(out, .35)) * a; if (q <= 0) return; if (shade) { c.fillStyle = linear(c, 0, H, 0, H * .5, [[0, `rgba(246,239,220,${shade * q})`], [1, 'rgba(246,239,220,0)']]); c.fillRect(0, 0, W, H) }
  const dy = (1 - ease.out(q)) * 24; if (over) text(c, over, x, y - size * 1.02 + dy, { ...SANS, size: size * .3, weight: 800, ls: .08, color: RED, a: q, align }); text(c, str, x, y + dy, { ...SERIF, size, color: col, a: q, max, lh: 1, align, stroke: 'rgba(249,243,226,.85)', strokeW: size * .12 })
}
/** Blank paper with faint fibres, for scenes without a map */
let SHEET
export function sheet(c, k, { tone = '#efe4cb' } = {}) {
  if (!SHEET) { SHEET = createCanvas(W, H); const x = SHEET.getContext('2d'), r = rng(5); for (let i = 0; i < 2600; i++) { x.strokeStyle = `rgba(${r() > .5 ? '120,96,60' : '255,250,235'},${.03 + r() * .07})`; x.lineWidth = .6 + r() * 1.4; const a = r() * TAU, l = 6 + r() * 30, X = r() * W, Y = r() * H; x.beginPath(); x.moveTo(X, Y); x.quadraticCurveTo(X + Math.cos(a) * l, Y + Math.sin(a) * l, X + Math.cos(a + .5) * l * 1.8, Y + Math.sin(a + .5) * l * 1.8); x.stroke() } }
  c.fillStyle = tone; c.fillRect(0, 0, W, H); c.fillStyle = radial(c, W * .5, H * .4, W * .7, [[0, 'rgba(255,252,240,.75)'], [1, 'rgba(255,252,240,0)']]); c.fillRect(0, 0, W, H); c.drawImage(SHEET, 0, 0); vignette(c, W, H, .28)
}
export function face(c, x, y, r, hours, { ink = INK, rim = '#8a7a63' } = {}) { group(c, { x, y }, () => A.clock(c, r, hours * 3600, { face: '#fdf9ee', ink, hand: RED, rim, second: false })) }
