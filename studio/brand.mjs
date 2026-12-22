#!/usr/bin/env node
// Draws the channel's logo, banner and watermark:  node brand.mjs   -> ../channel/brand/
import { createCanvas, loadImage, group, text, measure, rrect, hex, TAU, ROOT, radial, linear, glow, drawLine, clamp, lerp } from './lib/engine.mjs'
import { countries, geoInterpolate } from './lib/map.mjs'
import { Fly } from './lib/fly.mjs'
import { Route, TRANSATLANTIC, ride, cable } from './lib/undersea.mjs'
import { geoOrthographic, geoPath } from 'd3-geo'
import { writeFileSync, mkdirSync } from 'node:fs'
import path from 'node:path'
const out = path.join(ROOT, '../channel/brand'), INK = '#0b1220', SUN = '#ffcf3f', PAPER = '#f6f1e7'; mkdirSync(out, { recursive: true })
const land = { type: 'GeometryCollection', geometries: countries('110m').list.filter(f => f.properties.name !== 'Antarctica').map(f => f.geometry) }

/** The mark: Earth as a power button. r = radius of the ring */
export function mark(c, r, { ring = SUN, bar = SUN, sea = INK, earth = PAPER, gap = INK, lon = 14, lat = 6 } = {}) {
  const w = r * .2, ri = r * .74, a0 = -TAU / 4 + .62, a1 = -TAU / 4 - .62 + TAU
  c.save(); c.beginPath(); c.arc(0, 0, ri, 0, TAU); c.fillStyle = sea; c.fill(); c.clip()
  c.beginPath(); geoPath(geoOrthographic().rotate([-lon, -lat]).scale(ri).translate([0, 0]).clipAngle(90), c)(land); c.fillStyle = earth; c.fill(); c.restore()
  c.lineCap = 'round'; c.lineWidth = w; c.strokeStyle = ring; c.beginPath(); c.arc(0, 0, r, a0, a1); c.stroke()
  c.lineWidth = w * 2.1; c.strokeStyle = gap; c.beginPath(); c.moveTo(0, -r * 1.12); c.lineTo(0, -r * .3); c.stroke()
  c.lineWidth = w; c.strokeStyle = bar; c.beginPath(); c.moveTo(0, -r * 1.12); c.lineTo(0, -r * .3); c.stroke()
}
if (process.argv[1].endsWith('brand.mjs')) {
  { // avatar: YouTube shows it as a circle, often at only 48 px
    const c = createCanvas(800, 800), x = c.getContext('2d'); x.fillStyle = INK; x.fillRect(0, 0, 800, 800); x.fillStyle = radial(x, 400, 380, 480, [[0, '#1c3152'], [1, 'rgba(11,18,32,0)']]); x.fillRect(0, 0, 800, 800); group(x, { x: 400, y: 424 }, () => mark(x, 288, { sea: '#13294a', gap: '#13294a' })); writeFileSync(path.join(out, 'avatar.png'), c.toBuffer('image/png'))
  }
  { const c = createCanvas(300, 300), x = c.getContext('2d'); group(x, { x: 150, y: 164 }, () => mark(x, 104, { ring: '#ffffff', bar: '#ffffff', sea: 'rgba(11,18,32,.75)', gap: 'rgba(11,18,32,0)', earth: '#ffffff' })); writeFileSync(path.join(out, 'watermark.png'), c.toBuffer('image/png')) }
  { // banner: only the middle 1546 x 423 is visible on every device
    const W = 2560, H = 1440, c = createCanvas(W, H), x = c.getContext('2d'), f = await Fly.load('atlantic')
    const rt = new Route(TRANSATLANTIC), pr = f.draw(x, { lon: -5.15, lat: 45.05, alt: -250, heading: 137, pitch: 9, exag: 12, far: 420, fov: 74 }, { W, H, q: 1, haze: '#07182c', sky: ['#0b1220', '#0a2440', '#0c3a58'], fog: 1.0 }); cable(x, pr, rt, { from: rt.len - 900, w: 1.5, pulses: 1, t: .3, gap: 22 })
    x.fillStyle = linear(x, 0, 0, W, 0, [[0, hex(INK, .94)], [.5, hex(INK, .72)], [.68, hex(INK, .3)], [1, hex(INK, .05)]]); x.fillRect(0, 0, W, H); x.fillStyle = linear(x, 0, H * .55, 0, H, [[0, hex(INK, 0)], [1, hex(INK, .75)]]); x.fillRect(0, 0, W, H)
    const X = (W - 1546) / 2, Y = H / 2; group(x, { x: X + 158, y: Y + 12 }, () => mark(x, 124, { sea: '#13294a', gap: '#0d1c30' })); text(x, 'How Earth Runs', X + 344, Y + 8, { size: 124, weight: 900, ls: -.02, color: '#fff' }); text(x, 'The hidden systems that keep the planet running', X + 350, Y + 80, { size: 41, weight: 600, color: SUN })
    writeFileSync(path.join(out, 'banner.jpg'), c.toBuffer('image/jpeg', 93))
  }
  { // how it looks at real sizes
    const a = await loadImage(path.join(out, 'avatar.png')), b = await loadImage(path.join(out, 'banner.jpg')), c = createCanvas(1600, 900), x = c.getContext('2d'); x.fillStyle = '#0f0f0f'; x.fillRect(0, 0, 1600, 900); x.imageSmoothingQuality = 'high'; let X = 40; for (const s of [360, 176, 98, 48, 32]) { x.save(); x.beginPath(); x.arc(X + s / 2, 40 + s / 2, s / 2, 0, TAU); x.clip(); x.drawImage(a, X, 40, s, s); x.restore(); X += s + 36 } x.drawImage(b, 40, 430, 800, 450); x.drawImage(b, 507, 508, 1546, 423, 870, 560, 700, 192); writeFileSync(path.join(ROOT, 'build/brand_preview.jpg'), c.toBuffer('image/jpeg', 92))
  }
}
