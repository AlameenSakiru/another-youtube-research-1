// Thumbnails for the closest-to-the-Sun film
import path from 'node:path'
import { hex, mix, text, group, drawLine, glow, linear, radial, rrect, vignette, rng, clamp, lerp, TAU, ROOT, curve, createCanvas } from '../../lib/engine.mjs'
import { Globe } from '../../lib/map.mjs'
import { Fly } from '../../lib/fly.mjs'
import { W, H, NIGHT, SUN, ICE, CREAM, DISP, SKY, sky, sun, earth, dots } from './sets.mjs'
import { windscreen } from './props.mjs'
const INK = '#120726'
const big = (c, s, x, y, size, o = {}) => text(c, s, x, y, { ...DISP, size, color: '#fff', stroke: INK, strokeW: size * .19, ...o })
/** Feathered ice crystals growing inwards from an edge point */
function crystal(c, x, y, a, l, w, r, depth = 0) { if (l < 9) return; const bx = x + Math.cos(a) * l, by = y + Math.sin(a) * l; c.lineWidth = w; c.beginPath(); c.moveTo(x, y); c.lineTo(bx, by); c.stroke(); if (depth > 2) return; for (let i = 1; i < 7; i++) { const f = i / 7, z = l * .42 * (1 - f * .6) * (.7 + r() * .5); for (const s of [-1, 1]) crystal(c, x + Math.cos(a) * l * f, y + Math.sin(a) * l * f, a + s * 1.02, z, w * .62, r, depth + 1) } }
export default {
  setup: async () => ({ globe: await Globe.fromTerrain('world'), fly: await Fly.load('sahara'), flyg: await Fly.load('sahara_green') }),
  versions: {
    'a-closer-colder': (c, e) => {
      sky(c, ['#12062a', '#2a1056', '#120a34']); dots(c, 1, 0, 4); c.fillStyle = linear(c, 700, 0, W, 0, [[0, 'rgba(20,60,120,0)'], [1, 'rgba(60,150,220,.42)']]); c.fillRect(0, 0, W, H)
      sun(c, 130, 420, 560, { t: 2, halo: 1.1 }); const cx = 1400, cy = 420, r = 372, q = rng(5); glow(c, cx, cy, r * 1.6, '#8fd8ff', .55); earth(c, e, { cx, cy, r, lon: -96, lat: 34, lean: 23.4, from: [-1, -.2], front: 1.1, gain: 1.9, tint: [.72, .95, 1.25], halo: [170, 225, 255], q: 1.2 })
      c.save(); c.beginPath(); c.arc(cx, cy, r, 0, TAU); c.clip(); c.fillStyle = radial(c, cx - 60, cy + 30, r * 1.12, [[0, 'rgba(225,244,255,0)'], [.52, 'rgba(225,244,255,.12)'], [.86, 'rgba(232,247,255,.8)'], [1, 'rgba(255,255,255,1)']]); c.fillRect(cx - r, cy - r, r * 2, r * 2); c.strokeStyle = 'rgba(255,255,255,.86)'; c.lineCap = 'round'; for (let i = 0; i < 13; i++) { const a = i / 13 * TAU + q() * .2; crystal(c, cx + Math.cos(a) * r, cy + Math.sin(a) * r, a + Math.PI + (q() - .5) * .5, 105 + q() * 80, 9, q) } c.restore()
      for (let i = 0; i < 15; i++) { const a = Math.PI * (.16 + .68 * i / 14), x = cx + Math.cos(a) * r * .985, y = cy + Math.sin(a) * r * .985, l = 46 + (i * 53 % 90) + (i % 3 ? 0 : 58), w = 17 + (i * 7 % 12); c.fillStyle = linear(c, 0, y, 0, y + l, [[0, '#f4fcff'], [.6, '#bfe8ff'], [1, '#8fd0fb']]); c.beginPath(); c.moveTo(x - w, y - 10); c.quadraticCurveTo(x - w * .4, y + l * .4, x, y + l); c.quadraticCurveTo(x + w * .4, y + l * .4, x + w, y - 10); c.fill() }
      big(c, 'CLOSER', 48, 1010, 236, { color: SUN }); big(c, 'COLDER', 1872, 1010, 236, { color: '#a9e4ff', align: 'right' }) },
    'b-windscreen': (c, e) => { group(c, { x: 960, y: 500, s: 1.24 }, () => { c.translate(-960, -500); windscreen(c, 1.7, .58, { sunAt: [980, 420], hand: 1 }) }); sun(c, 1010, 405, 122, { t: 1 }); big(c, 'CLOSEST TO', 960, 860, 190, { align: 'center' }); big(c, 'THE SUN', 960, 1034, 190, { align: 'center', color: SUN }) },
    'c-green-sahara': (c, e) => { const v = { lon: 12.6, lat: 13.2, alt: 15000, heading: 32, pitch: 19, fov: 62, exag: 11, far: 1300 }, o = { q: 1, sky: ['#0f4680', '#3a86bf', '#a4d0e2'], haze: '#b4d2cd', fog: .35 }; e.flyg.draw(c, v, o); c.save(); c.beginPath(); c.moveTo(0, 0); c.lineTo(1010, 0); c.lineTo(850, H); c.lineTo(0, H); c.clip(); e.fly.draw(c, v, { ...o, sky: ['#2a5f8c', '#a8a48c', '#e6bd84'], haze: '#d8ae78' }); c.globalCompositeOperation = 'multiply'; c.fillStyle = 'rgba(255,190,118,.7)'; c.fillRect(0, 0, W, H); c.restore(); drawLine(c, [[1012, -10], [848, H + 10]], 1, { color: '#fff', w: 14 }); big(c, 'SAHARA', 60, 240, 220); big(c, 'ALSO THE SAHARA', 1866, 1010, 150, { align: 'right', color: '#c8ff9a' }) },
  },
}
