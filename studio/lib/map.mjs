// Animated maps: real terrain, country shapes, rivers, routes, and a rotating globe.
// Map data: Natural Earth (public domain). Elevation: AWS Terrain Tiles.
import { createCanvas, loadImage, Path2D, clamp, lerp, ease, E, hex, text, measure, rrect, drawLine, TAU, ROOT, group } from './engine.mjs'
import { feature, mesh } from 'topojson-client'
import { geoOrthographic, geoPath, geoGraticule10, geoArea, geoCentroid, geoInterpolate } from 'd3-geo'
import { readFileSync, existsSync } from 'node:fs'
import path from 'node:path'

const J = f => JSON.parse(readFileSync(f, 'utf8'))
export { geomPath as geoToPath }
export const mx = lon => (lon + 180) / 360
export const my = lat => { const s = Math.sin(clamp(lat, -85.05, 85.05) * Math.PI / 180); return .5 - Math.log((1 + s) / (1 - s)) / (4 * Math.PI) }
const K = 4096 // path coordinates are stored at this scale so Skia keeps precision

function geomPath(geom, line = false) {
  const p = new Path2D()
  const ring = r => {
    if (line) { let px = null; r.forEach(([lon, lat], i) => { const x = mx(lon) * K, y = my(lat) * K; if (i === 0 || Math.abs(x - px) > K / 2) p.moveTo(x, y); else p.lineTo(x, y); px = x }); return }
    // Shapes that cross 180 degrees are unrolled so they stay in one piece; the camera draws neighbouring copies of the world
    let off = 0, px = null; const P = r.map(([lon, lat]) => { let x = mx(lon) * K + off; if (px !== null) { if (x - px > K / 2) { x -= K; off -= K } else if (px - x > K / 2) { x += K; off += K } } px = x; return [x, my(lat) * K] })
    if (Math.abs(P.at(-1)[0] - P[0][0]) > K / 2) { const y = r[0][1] < 0 ? K : 0; P.push([P.at(-1)[0], y], [P[0][0], y]) } // goes all the way round a pole
    P.forEach((q, i) => i ? p.lineTo(...q) : p.moveTo(...q)); p.closePath()
  }
  const walk = g => { if (!g) return; if (g.type === 'Polygon' || g.type === 'MultiLineString') g.coordinates.forEach(ring); else if (g.type === 'MultiPolygon') g.coordinates.forEach(q => q.forEach(ring)); else if (g.type === 'LineString') ring(g.coordinates); else if (g.type === 'GeometryCollection') g.geometries.forEach(walk) }
  walk(geom); return p
}
const store = {}
export function countries(res = '50m') {
  if (store[res]) return store[res]
  const topo = J(path.join(ROOT, 'node_modules/world-atlas', `countries-${res}.json`)), fc = feature(topo, topo.objects.countries), by = {}
  for (const f of fc.features) { f.path = geomPath(f.geometry); by[f.properties.name] = f; if (f.id) by[f.id] = f }
  return store[res] = { list: fc.features, by, borders: geomPath(mesh(topo, topo.objects.countries, (a, b) => a !== b), true), land: geomPath(feature(topo, topo.objects.land || topo.objects.countries).geometry || { type: 'GeometryCollection', geometries: fc.features.map(f => f.geometry) }) }
}
/** Optional extra layers saved in studio/data as GeoJSON (rivers, lakes, regions) */
export function layer(name) {
  if (store['L' + name]) return store['L' + name]
  const f = path.join(ROOT, 'data', `${name}.geojson`); if (!existsSync(f)) throw new Error(`Missing map layer data/${name}.geojson`)
  const g = J(f); return store['L' + name] = g.features.map(q => ({ props: q.properties, geometry: q.geometry, path: geomPath(q.geometry, /Line/.test(q.geometry?.type)) }))
}

export class Camera {
  /** keys: [[ref, lon, lat, zoom, ease], ...] zoom is like web maps: 2 = continent, 5 = country, 8 = city */
  constructor(k, keys, W = 1920, H = 1080) {
    this.W = W; this.H = H
    const ks = keys.map(q => ({ t: k.at(q[0]), x: mx(q[1]), y: my(q[2]), z: q[3], e: q[4] }))
    let a = ks[0], b = ks[0], f = 0
    for (let i = 1; i < ks.length; i++) { if (k.t >= ks[i - 1].t) { a = ks[i - 1]; b = ks[i]; f = E(b.e || 'io')(clamp((k.t - a.t) / Math.max(.001, b.t - a.t))) } }
    this.z = lerp(a.z, b.z, f); const sa = 2 ** a.z, sb = 2 ** b.z, s = 2 ** this.z
    const g = Math.abs(sa - sb) < 1e-6 ? f : (1 / sa - 1 / s) / (1 / sa - 1 / sb) // keeps the pan matched to the zoom
    this.x = lerp(a.x, b.x, g); this.y = lerp(a.y, b.y, g); this.S = 256 * s
  }
  /** Always picks the copy of the world nearest the middle of the screen, so views across the date line just work */
  pt(lon, lat) { let x = mx(lon); x += Math.round(this.x - x); return [(x - this.x) * this.S + this.W / 2, (my(lat) - this.y) * this.S + this.H / 2] }
  apply(c, off = 0) { const s = this.S / K; c.translate(this.W / 2 - (this.x - off) * this.S, this.H / 2 - this.y * this.S); c.scale(s, s); return s }
  /** Which copies of the world to draw. One extra on each side, because some shapes reach past 180 degrees */
  get copies() { const h = this.W / 2 / this.S, a = Math.floor(this.x - h) - 1, b = Math.floor(this.x + h) + 1, o = []; for (let i = a; i <= b; i++) o.push(i); return o }
}

export class Terrain {
  /** Picture produced by data/terrain.py plus its corner coordinates */
  static async load(name) { const b = path.join(ROOT, 'data', name), t = new Terrain(); Object.assign(t, J(b + '.json')); t.img = await loadImage(b + '.jpg'); return t }
  draw(c, cam, a = 1) { if (a <= 0) return; c.save(); c.globalAlpha *= a; c.imageSmoothingEnabled = true; c.imageSmoothingQuality = 'high'; const y = (this.y0 - cam.y) * cam.S + cam.H / 2, w = (this.x1 - this.x0) * cam.S; for (const o of [-1, 0, 1]) { const x = (this.x0 + o - cam.x) * cam.S + cam.W / 2; if (x < cam.W && x + w > 0) c.drawImage(this.img, x, y, w + (this.x1 - this.x0 > .999 ? 1 : 0), (this.y1 - this.y0) * cam.S) } c.restore() }
}

export function fillPath(c, cam, p, color, a = 1) { if (a <= 0) return; for (const o of cam.copies) { c.save(); c.globalAlpha *= clamp(a); cam.apply(c, o); c.fillStyle = color; c.fill(p); c.restore() } }
export function strokePath(c, cam, p, color, w = 2, a = 1, dash) { if (a <= 0) return; for (const o of cam.copies) { c.save(); c.globalAlpha *= clamp(a); const s = cam.apply(c, o); c.strokeStyle = color; c.lineWidth = w / s; c.lineJoin = c.lineCap = 'round'; if (dash) c.setLineDash(dash.map(d => d / s)); c.stroke(p); c.restore() } }
/** Highlight a country: tinted fill, glowing edge, and an outline that draws itself */
export function highlight(c, cam, f, color, p = 1, { fill = .42, w = 5 } = {}) {
  if (p <= 0) return; fillPath(c, cam, f.path, color, fill * p); strokePath(c, cam, f.path, color, w * 3.4, .22 * p)
  for (const o of cam.copies) { c.save(); const s = cam.apply(c, o); c.strokeStyle = color; c.lineWidth = w / s; c.lineJoin = 'round'; const L = 9000 / s; c.setLineDash([L * p, L]); c.stroke(f.path); c.restore() }
}
/** Darken everything except the given shapes */
export function spotlight(c, cam, feats, a = .55) { if (a <= 0) return; c.save(); c.globalAlpha *= a; const o = createSpot(cam, feats); c.drawImage(o, 0, 0, cam.W, cam.H); c.restore() }
function createSpot(cam, feats) { const o = createCanvas(cam.W / 2, cam.H / 2), q = o.getContext('2d'); q.scale(.5, .5); q.fillStyle = '#05070c'; q.fillRect(0, 0, cam.W, cam.H); q.globalCompositeOperation = 'destination-out'; for (const w of cam.copies) { q.save(); cam.apply(q, w); feats.forEach(f => q.fill(f.path)); q.restore() } return o }
export function label(c, cam, str, lon, lat, o = {}) { const [x, y] = cam.pt(lon, lat); text(c, str, x + (o.dx || 0), y + (o.dy || 0), { size: 30, weight: 700, align: 'center', stroke: 'rgba(6,9,16,.82)', strokeW: 8, ...o }) }
export function pin(c, cam, lon, lat, p, { color = '#ffd23f', name, size = 11, side = 1, fs = 32, t = 0 } = {}) {
  if (p <= 0) return; const [x, y] = cam.pt(lon, lat), q = ease.back(clamp(p)), pulse = (t * .55) % 1
  c.save(); c.globalAlpha *= (1 - pulse) * .5 * clamp(p); c.strokeStyle = color; c.lineWidth = 3; c.beginPath(); c.arc(x, y, size * (1 + pulse * 3), 0, TAU); c.stroke(); c.restore()
  c.save(); c.fillStyle = '#0b0f18'; c.beginPath(); c.arc(x, y, size * 1.5 * q, 0, TAU); c.fill(); c.fillStyle = color; c.beginPath(); c.arc(x, y, size * q, 0, TAU); c.fill(); c.restore()
  if (name) text(c, name, x + side * (size + 16), y + fs * .35, { size: fs, weight: 800, align: side > 0 ? 'left' : 'right', stroke: 'rgba(6,9,16,.85)', strokeW: 9, a: p })
}
/** Great-circle style route between two places */
export function route(c, cam, a, b, p, o = {}) { const it = geoInterpolate(a, b), pts = Array.from({ length: 65 }, (_, i) => cam.pt(...it(i / 64))); if (o.lift) pts.forEach((q, i) => { q[1] -= Math.sin(i / 64 * Math.PI) * o.lift }); return drawLine(c, pts, p, { color: '#ffd23f', w: 5, ...o }) }

/** Scale bar that always shows an honest distance at the current zoom */
export function kmPerPx(cam) { const lat = Math.atan(Math.sinh(Math.PI * (1 - 2 * cam.y))) ; return 40075.017 * Math.cos(lat) / cam.S }

// ---------- globe ----------
export class Globe {
  static async load(file = 'earth-blue-marble.jpg') {
    const g = new Globe(), im = await loadImage(file.includes('/') ? file : path.join(ROOT, 'node_modules/three-globe/example/img', file)), w = 2048, h = 1024, cv = createCanvas(w, h), x = cv.getContext('2d')
    x.drawImage(im, 0, 0, w, h); g.tex = x.getImageData(0, 0, w, h).data; g.w = w; g.h = h; return g
  }
  /** Wraps one of our own relief maps around the globe */
  static async fromTerrain(name = 'world') {
    const g = new Globe(), t = await Terrain.load(name), W = t.img.width, H = t.img.height, m = createCanvas(W, H), q = m.getContext('2d'); q.drawImage(t.img, 0, 0); const src = q.getImageData(0, 0, W, H).data, w = 3072, h = 1536, tex = new Uint8ClampedArray(w * h * 4)
    for (let j = 0; j < h; j++) { const v = clamp((my(90 - (j + .5) / h * 180) - t.y0) / (t.y1 - t.y0) * H, 0, H - 1.001), v0 = v | 0, f = v - v0; for (let i = 0; i < w; i++) { const u = clamp(((i + .5) / w - t.x0) / (t.x1 - t.x0) * W, 0, W - 1) | 0, a = (v0 * W + u) * 4, b = a + W * 4, k = (j * w + i) * 4; for (let n = 0; n < 3; n++) tex[k + n] = src[a + n] * (1 - f) + src[b + n] * f; tex[k + 3] = 255 } }
    g.tex = tex; g.w = w; g.h = h; return g
  }
  /** flat = 0..1 removes the day-side shading. halo = colour of the thin atmosphere ring, or null */
  draw(c, { lon, lat, r, cx = 960, cy = 540, a = 1, q = .6, tint = [1, 1, 1], light = [-.45, .42, .8], flat = 0, rim: rimC = [70, 130, 255], gain = 1.25, halo = [90, 160, 255] }) {
    if (a <= 0) return; const R = Math.round(r * q), D = R * 2, cv = createCanvas(D, D), x = cv.getContext('2d'), id = x.createImageData(D, D), o = id.data, { tex, w, h } = this
    const f0 = lat * Math.PI / 180, l0 = lon * Math.PI / 180, sf = Math.sin(f0), cf = Math.cos(f0), ln = Math.hypot(...light), [lx, ly, lz] = light.map(v => v / ln)
    for (let j = 0; j < D; j++) { const Y = (R - j - .5) / R; for (let i = 0; i < D; i++) { const X = (i + .5 - R) / R, d2 = X * X + Y * Y; if (d2 > 1) continue
      const Z = Math.sqrt(1 - d2), la = Math.asin(clamp(Z * sf + Y * cf, -1, 1)), lo = l0 + Math.atan2(X, Z * cf - Y * sf)
      let u = (lo / TAU + .5) % 1; if (u < 0) u += 1; const fx = u * w, fy = clamp(.5 - la / Math.PI, 0, .9999) * h, x0 = fx | 0, y0 = fy | 0, x1 = (x0 + 1) % w, y1 = Math.min(h - 1, y0 + 1), ax = fx - x0, ay = fy - y0
      const A = (y0 * w + x0) * 4, B = (y0 * w + x1) * 4, C = (y1 * w + x0) * 4, G = (y1 * w + x1) * 4, k = (j * D + i) * 4
      const sh = lerp(clamp(.2 + 1.05 * Math.max(0, X * lx + Y * ly + Z * lz)), .62 + .38 * Z, flat), rim = (1 - Z) ** 3 * .55
      for (let n = 0; n < 3; n++) { const v = (tex[A + n] * (1 - ax) + tex[B + n] * ax) * (1 - ay) + (tex[C + n] * (1 - ax) + tex[G + n] * ax) * ay; o[k + n] = Math.min(255, v * sh * gain * tint[n] + rim * rimC[n]) }
      o[k + 3] = d2 > .985 ? 255 * (1 - (d2 - .985) / .015) : 255 } }
    x.putImageData(id, 0, 0)
    c.save(); c.globalAlpha *= a; if (halo) { const g = c.createRadialGradient(cx, cy, r * .96, cx, cy, r * 1.22), hc = halo.join(','); g.addColorStop(0, `rgba(${hc},.5)`); g.addColorStop(.35, `rgba(${hc},.15)`); g.addColorStop(1, `rgba(${hc},0)`); c.fillStyle = g; c.beginPath(); c.arc(cx, cy, r * 1.22, 0, TAU); c.fill() }
    c.imageSmoothingEnabled = true; c.imageSmoothingQuality = 'high'; c.drawImage(cv, cx - r, cy - r, r * 2, r * 2); c.restore()
  }
  proj({ lon, lat, r, cx = 960, cy = 540 }) { return geoOrthographic().rotate([-lon, -lat]).scale(r).translate([cx, cy]).clipAngle(90) }
  /** Paint a country on the globe */
  shape(c, view, f, { fill, stroke, w = 3, a = 1 } = {}) { if (a <= 0) return; c.save(); c.globalAlpha *= a; c.beginPath(); geoPath(this.proj(view), c)(f.geometry); if (fill) { c.fillStyle = fill; c.fill() } if (stroke) { c.strokeStyle = stroke; c.lineWidth = w; c.lineJoin = 'round'; c.stroke() } c.restore() }
}
export { geoArea, geoCentroid, geoInterpolate, geoGraticule10 }
