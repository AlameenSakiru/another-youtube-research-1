// Satellites around the globe: a nominal GPS constellation, signals, and the circles that pin down a position.
import { clamp, lerp, glow, hex, TAU, group, drawLine } from './engine.mjs'
import { geoCircle, geoPath, geoDistance } from 'd3-geo'
const D = Math.PI / 180
export const EARTH = 6371, ORBIT = 26560, OMEGA = 360 / 43082 // km, km, degrees per second (11 h 58 min 2 s)
/** 32 satellites in six tilted planes: right altitude, tilt and period, evenly spread rather than today's exact slots */
export const GPS = Array.from({ length: 32 }, (_, i) => { const plane = i % 6, slot = Math.floor(i / 6), n = plane < 2 ? 6 : 5; return { id: i, plane, node: plane * 60 + 12, u: slot * 360 / n + plane * 27 } })
/** Where a satellite is after t seconds: longitude, latitude and distance in Earth radii */
export function where(s, t, { inc = 55, spin = true } = {}) { const u = (s.u + OMEGA * t) * D, x = Math.cos(u), y = Math.sin(u) * Math.cos(inc * D), z = Math.sin(u) * Math.sin(inc * D), lon = Math.atan2(y, x) / D + s.node - (spin ? t / 239.34 : 0); return { lon: ((lon + 540) % 360 + 360) % 360 - 180, lat: Math.asin(z) / D, d: ORBIT / EARTH } }
/** Screen position of a point at distance d (Earth radii) above lon/lat, seen from above view.lon/view.lat */
export function project({ lon, lat, r, cx = 960, cy = 540 }, p) { const l = (p.lon - lon) * D, a = p.lat * D, b = lat * D, x = Math.cos(a) * Math.sin(l), y = Math.cos(b) * Math.sin(a) - Math.sin(b) * Math.cos(a) * Math.cos(l), z = Math.sin(b) * Math.sin(a) + Math.cos(b) * Math.cos(a) * Math.cos(l), d = p.d || 1; return { x: cx + x * d * r, y: cy - y * d * r, z: z * d, hidden: z < 0 && Math.hypot(x, y) * d < 1 } }
/** One orbital plane drawn as a ring; the far side is fainter */
export function orbit(c, view, plane, t, { color = '#ffb84d', a = .5, w = 2, p = 1 } = {}) { const s = { u: 0, node: plane * 60 + 12 }, n = 120; for (let i = 0; i < n * p; i++) { const A = where({ ...s, u: i / n * 360 }, 0), B = where({ ...s, u: (i + 1) / n * 360 }, 0), sp = t / 239.34; A.lon -= sp; B.lon -= sp; const q = project(view, A), e = project(view, B); if (q.hidden || e.hidden) continue; c.save(); c.globalAlpha *= a * (q.z > 0 ? 1 : .35); c.strokeStyle = color; c.lineWidth = w; c.beginPath(); c.moveTo(q.x, q.y); c.lineTo(e.x, e.y); c.stroke(); c.restore() } }
/** Distance in km between a satellite and a place on the ground */
export function range(sat, lon, lat) { const psi = geoDistance([sat.lon, sat.lat], [lon, lat]); return Math.sqrt(EARTH ** 2 + ORBIT ** 2 - 2 * EARTH * ORBIT * Math.cos(psi)) }
/** Every point on the ground that is `km` from the satellite: a circle */
export function rangeCircle(c, globe, view, sat, km, { color = '#ffb84d', w = 5, a = 1, fill = 0, err = 0 } = {}) {
  const cos = (EARTH ** 2 + ORBIT ** 2 - km * km) / (2 * EARTH * ORBIT); if (Math.abs(cos) > 1 || a <= 0) return; const r = Math.acos(cos) / D, path = geoPath(globe.proj(view), c); c.save(); c.globalAlpha *= a
  if (err) { const d = err; c.beginPath(); path(geoCircle().center([sat.lon, sat.lat]).radius(r).precision(2)()); c.strokeStyle = hex(color, .28); c.lineWidth = d; c.stroke() }
  c.beginPath(); path(geoCircle().center([sat.lon, sat.lat]).radius(r).precision(2)()); if (fill) { c.fillStyle = hex(color, fill); c.fill() } c.strokeStyle = color; c.lineWidth = w; c.stroke(); c.restore()
}
export function stars(c, W, H, { n = 260, seed = 3, a = .8, t = 0 } = {}) { let s = seed * 9301; const r = () => (s = (s * 9301 + 49297) % 233280) / 233280; for (let i = 0; i < n; i++) { const x = r() * W, y = r() * H, m = r(), tw = .75 + .25 * Math.sin(t * (1 + m * 2) + i); c.fillStyle = `rgba(255,${240 + (m * 15 | 0)},${220 + (m * 35 | 0)},${(a * (.15 + m * m * .85) * tw).toFixed(3)})`; const z = .8 + m * m * 2.2; c.fillRect(x, y, z, z) } }
/** Satellites as dots or small drawings. Returns their screen positions */
export function fleet(c, view, t, { size = 6, color = '#ffcf6b', only, label } = {}) { return GPS.map(s => { const w = where(s, t), q = project(view, w); if (!q.hidden && (!only || only.includes(s.id))) { const k = q.z > 0 ? 1 : .4; glow(c, q.x, q.y, size * 5, color, .55 * k); c.globalAlpha = k; c.fillStyle = '#fff4d6'; c.beginPath(); c.arc(q.x, q.y, size * (q.z > 0 ? 1 : .7), 0, TAU); c.fill(); c.globalAlpha = 1 } return { ...s, ...w, ...q } }) }
