#!/usr/bin/env node
// Builds a relief map picture for a region from real elevation data.
//   node data/terrain.mjs <name> <west> <south> <east> <north> <zoom 3-11> [3d] [floor|paper|night] [iso500]
// "3d" also saves the raw heights, which lib/fly.mjs needs for flights over the landscape.
// Looks: default = natural relief, "floor" = the ocean drained, coloured by depth, "paper" = printed atlas, "night" = near black.
// "iso500" prints contour lines every 500 metres into the picture, which gives 3D flights scale.
// East may go past 180 (for example 150 to 215) for maps centred on the Pacific.
// Output: data/<name>.jpg and data/<name>.json (corner coordinates used by map.mjs)
// Elevation: AWS Terrain Tiles (SRTM, GMTED2010, ETOPO1 and others). Land colour: Natural Earth II (public domain).
import { createCanvas, loadImage, clamp, lerp, ROOT } from '../lib/engine.mjs'
import { countries, mx, my } from '../lib/map.mjs'
import { mkdirSync, existsSync, writeFileSync, readFileSync } from 'node:fs'
import path from 'node:path'
const [name, w, s, e, n, z0, ...flags] = process.argv.slice(2), d3 = flags.includes('3d'), iso = +(flags.find(f => /^iso\d+$/.test(f)) || 'iso0').slice(3), look = flags.find(f => !/^(3d|iso\d+)$/.test(f)) || 'natural', z = +z0, N = 2 ** z, T = 256
const x0 = Math.floor(mx(+w) * N), x1 = Math.floor(mx(+e) * N - 1e-9), y0 = Math.floor(my(+n) * N), y1 = Math.floor(my(+s) * N - 1e-9), nx = x1 - x0 + 1, ny = y1 - y0 + 1, W = nx * T, H = ny * T
if (W * H > 90e6) { console.error(`Too large (${W}x${H}). Use a lower zoom or a smaller area.`); process.exit(1) }
const cache = path.join(ROOT, 'build', '_tiles'); mkdirSync(cache, { recursive: true })
const el = new Float32Array(W * H), jobs = []; for (let ty = y0; ty <= y1; ty++) for (let tx = x0; tx <= x1; tx++) jobs.push([tx, ty])
const heights = {} // decoded source tiles
function raw(zz, X, Y) { // one source tile, as metres
  return heights[`${zz}_${X}_${Y}`] ??= (async () => { const f = path.join(cache, `${zz}_${X}_${Y}.png`)
    if (!existsSync(f)) for (let k = 0; ; k++) { try { const r = await fetch(`https://s3.amazonaws.com/elevation-tiles-prod/terrarium/${zz}/${X}/${Y}.png`); if (!r.ok) throw new Error(r.status); writeFileSync(f, Buffer.from(await r.arrayBuffer())); break } catch (er) { if (k > 3) throw er; await new Promise(r => setTimeout(r, 700 * (k + 1))) } }
    const im = await loadImage(f), c = createCanvas(T, T), q = c.getContext('2d'); q.drawImage(im, 0, 0); const d = q.getImageData(0, 0, T, T).data, h = new Float32Array(T * T); for (let i = 0; i < h.length; i++) h[i] = d[i * 4] * 256 + d[i * 4 + 1] + d[i * 4 + 2] / 256 - 32768; return h })()
}
// From zoom 8 up, the source is shifted sideways in the columns that touch 180 degrees. Those are rebuilt from zoom 7, which is intact.
const broken = X => z > 7 && (X < 2 ** (z - 8) || X >= N - 2 ** (z - 8)), cubic = (a, b, c, d, t) => b + .5 * t * (c - a + t * (2 * a - 5 * b + 4 * c - d + t * (3 * (b - c) + d - a)))
async function tile([tx, ty]) {
  const X = ((tx % N) + N) % N, ox = (tx - x0) * T, oy = (ty - y0) * T
  if (!broken(X)) { const h = await raw(z, X, ty); for (let j = 0; j < T; j++) el.set(h.subarray(j * T, j * T + T), (oy + j) * W + ox); return }
  const k = 2 ** (z - 7), px = Math.floor(tx / k), py = Math.floor(ty / k), P = {}; for (const a of [-1, 0, 1]) for (const b of [-1, 0, 1]) P[`${px + a}_${py + b}`] = await raw(7, ((px + a) % 128 + 128) % 128, py + b)
  const at = (gx, gy) => P[`${Math.floor(gx / T)}_${Math.floor(gy / T)}`][(gy - Math.floor(gy / T) * T) * T + gx - Math.floor(gx / T) * T]
  for (let j = 0; j < T; j++) for (let i = 0; i < T; i++) { const gx = (tx * T + i + .5) / k - .5, gy = (ty * T + j + .5) / k - .5, u = Math.floor(gx), v = Math.floor(gy), r = [-1, 0, 1, 2].map(n => cubic(at(u - 1, v + n), at(u, v + n), at(u + 1, v + n), at(u + 2, v + n), gx - u)); el[(oy + j) * W + ox + i] = cubic(...r, gy - v) }
}
await Promise.all(Array.from({ length: 12 }, async () => { while (jobs.length) await tile(jobs.pop()) }))
// land mask from the same coastlines the map shapes use, so edges line up exactly
const mask = createCanvas(W, H), mq = mask.getContext('2d'); { const S = N * T, k = S / 4096; for (const o of [-1, 0, 1]) { mq.setTransform(k, 0, 0, k, (o * N - x0) * T, -y0 * T); mq.fillStyle = '#fff'; mq.fill(countries(z >= 6 ? '10m' : '50m').land) } }
const M = mq.getImageData(0, 0, W, H).data
// the source has blocky, partly missing depths for the Caspian Sea, so it is drawn as one even lake
for (let j = 0; j < H; j++) { const la = Math.atan(Math.sinh(Math.PI * (1 - 2 * (y0 * T + j + .5) / (N * T)))) * 57.2958; if (la < 36 || la > 47.7) continue; for (let i = 0; i < W; i++) { const lo = (((x0 * T + i + .5) / (N * T) % 1 + 1) % 1) * 360 - 180; if (lo > 46 && lo < 55.5 && M[(j * W + i) * 4] < 128) el[j * W + i] = -120 } }
const ci = await loadImage(path.join(ROOT, 'data/landcolour.jpg')), cw = 7200, chh = 3600, cc = createCanvas(cw, chh), cq = cc.getContext('2d'); cq.drawImage(ci, 0, 0); const C = cq.getImageData(0, 0, cw, chh).data
const out = createCanvas(W, H), oq = out.getContext('2d'), id = oq.createImageData(W, H), o = id.data
const exag = clamp(22 / 2 ** (z - 4), 1.6, 22) // flatter zooms need more vertical exaggeration to read
const L = [[-.6, -.6, .53, .6], [-.85, .1, .5, .22], [.1, -.85, .5, .18]] // main light north-west, two soft fills
// permanent snow starts high in the tropics and drops towards the poles (metres, by latitude)
const SNOW = [[0, 4900], [20, 5300], [32, 4900], [40, 3500], [47, 2700], [56, 1700], [64, 1000], [72, 400], [80, 0], [90, 0]]
const snowline = la => { la = Math.abs(la); for (let i = 1; i < SNOW.length; i++) if (la <= SNOW[i][0]) return lerp(SNOW[i - 1][1], SNOW[i][1], (la - SNOW[i - 1][0]) / (SNOW[i][0] - SNOW[i - 1][0])); return 0 }
// depth colours for the drained-ocean look (metres, rgb)
const FLOOR = [[0, 118, 196, 186], [150, 84, 170, 172], [600, 52, 130, 150], [1800, 36, 98, 134], [3200, 28, 74, 114], [4600, 20, 52, 90], [6000, 12, 33, 64], [9000, 6, 16, 38]]
const depthColour = d => { for (let i = 1; i < FLOOR.length; i++) if (d <= FLOOR[i][0]) { const a = FLOOR[i - 1], b = FLOOR[i], t = (d - a[0]) / (b[0] - a[0]); return [1, 2, 3].map(q => lerp(a[q], b[q], t)) } return FLOOR.at(-1).slice(1) }
const hash = (a, b) => { let t = Math.imul(a ^ 0x9E3779B9, 0x85EBCA6B) ^ Math.imul(b + 0x7F4A7C15, 0xC2B2AE35); t ^= t >>> 15; t = Math.imul(t, 0x2C1B3C6D); t ^= t >>> 12; return (t >>> 0) / 4294967296 }
const vnoise = (x, y) => { const i = Math.floor(x), j = Math.floor(y), u = x - i, v = y - j, a = u * u * (3 - 2 * u), b = v * v * (3 - 2 * v); return lerp(lerp(hash(i, j), hash(i + 1, j), a), lerp(hash(i, j + 1), hash(i + 1, j + 1), a), b) }
for (let j = 0; j < H; j++) {
  const Y = (y0 * T + j + .5) / (N * T), lat = Math.atan(Math.sinh(Math.PI * (1 - 2 * Y))), res = 156543.03 * Math.cos(lat) / N, v = clamp((.5 - lat / Math.PI) * chh - .5, 0, chh - 1.001), v0 = v | 0, fv = v - v0
  for (let i = 0; i < W; i++) {
    const k = j * W + i, a = el[k - (i > 0 ? 1 : 0)], b = el[k + (i < W - 1 ? 1 : 0)], c = el[k - (j > 0 ? W : 0)], d = el[k + (j < H - 1 ? W : 0)], land = M[k * 4] / 255, h = el[k]
    const ex = land > .5 ? exag * (look === 'paper' ? .8 : 1) : exag * (look === 'floor' ? 1.15 : look === 'paper' ? .3 : .35), dx = (b - a) / (2 * res) * ex, dy = (d - c) / (2 * res) * ex, l = 1 / Math.hypot(dx, dy, 1)
    let sh = 0; for (const [lx, ly, lz, wt] of L) sh += wt * Math.max(0, (-dx * lx - dy * ly + lz) * l)
    sh = sh / .52
    const u = ((x0 * T + i + .5) / (N * T)) % 1 * cw, u0 = Math.floor(u) % cw, u1 = (u0 + 1) % cw, fu = u - Math.floor(u), A = (v0 * cw + u0) * 4, B = (v0 * cw + u1) * 4, D = ((v0 + 1) * cw + u0) * 4, G = ((v0 + 1) * cw + u1) * 4
    const px = [0, 1, 2].map(q => (C[A + q] * (1 - fu) + C[B + q] * fu) * (1 - fv) + (C[D + q] * (1 - fu) + C[G + q] * fu) * fv), lum = px[0] * .3 + px[1] * .59 + px[2] * .11
    // rock shows on steep ground, snow above the local snowline, and fine texture stops close-ups looking smeared
    const slope = Math.hypot(b - a, d - c) / (2 * res), rock = clamp((slope - .22) / .5) * .55 * clamp((z - 5) / 3), sl = snowline(lat * 57.2958), nz = vnoise(i / 7.3, j / 7.3) * .5 + vnoise(i / 2.6, j / 2.6) * .3 + hash(i, j) * .2
    const snow = clamp((h - sl + (nz - .5) * 500 - slope * 260) / 260), tex = 1 + (nz - .5) * .20 * clamp((z - 6) / 3)
    for (let q = 0; q < 3; q++) px[q] = lerp(lerp(px[q], [142, 126, 110][q], rock), [250, 252, 255][q] * 1.12, snow) * lerp(tex, 1, snow)
    const dep = clamp(-h / 5200), sea = [lerp(24, 7, dep ** .55), lerp(62, 20, dep ** .55), lerp(88, 40, dep ** .55)]
    if (look === 'floor') { const dc = depthColour(Math.max(0, -h)), g = px[0] * .3 + px[1] * .59 + px[2] * .11; for (let q = 0; q < 3; q++) o[k * 4 + q] = clamp((g * [.30, .34, .42][q] + 14) * clamp(.25 + .72 * sh, .2, 1.4) * land + dc[q] * clamp(.12 + .92 * sh ** 1.25, .14, 1.75) * (1 - land), 0, 255) }
    else if (look === 'paper') { const s1 = clamp(.5 + .5 * sh, .42, 1.1), hi = clamp(h / 4500), pl = [lerp(240, 214, hi), lerp(229, 190, hi), lerp(204, 152, hi)], ps = [lerp(214, 178, dep), lerp(226, 203, dep), lerp(219, 202, dep)]; for (let q = 0; q < 3; q++) o[k * 4 + q] = clamp(pl[q] * (1 - (1 - s1) * [1, 1.12, 1.35][q]) * land + ps[q] * clamp(.82 + .18 * sh, .74, 1.06) * (1 - land), 0, 255) }
    else if (look === 'night') { const v = clamp(.10 + .30 * sh, .06, .62); for (let q = 0; q < 3; q++) o[k * 4 + q] = clamp([148, 140, 132][q] * v * land + [9, 11, 17][q] * clamp(.6 + .4 * sh, .5, 1.4) * (1 - land), 0, 255) }
    else for (let q = 0; q < 3; q++) {
      const base = lerp(px[0] * .3 + px[1] * .59 + px[2] * .11, px[q], 1.34) * [.76, .72, .62][q], ld = base * clamp(.18 + .72 * sh, .12, 1.5), sd = sea[q] * clamp(.55 + .45 * sh, .5, 1.25)
      o[k * 4 + q] = clamp(ld * land + sd * (1 - land), 0, 255)
    }
    if (iso && land < .5 && h < -20) { // contour lines of constant width, heavier every fifth line
      const g = Math.max(Math.hypot(b - a, d - c) / 2, .4), line = st => { const f = Math.abs(h / st - Math.round(h / st)) * st / g; return clamp(1.15 - f) }, q1 = line(iso) * .26, q2 = line(iso * 5) * .5, w = Math.max(q1, q2) * clamp(g / (iso * .004)); for (let q = 0; q < 3; q++) o[k * 4 + q] = lerp(o[k * 4 + q], [150, 226, 235][q], w) }
    if (look === 'floor' && d3) { const g = 1 + (vnoise(i / 5.1, j / 5.1) * .5 + vnoise(i / 1.9, j / 1.9) * .5 - .5) * .22; for (let q = 0; q < 3; q++) o[k * 4 + q] *= g } // sediment texture for close flights
    o[k * 4 + 3] = 255
  }
}
oq.putImageData(id, 0, 0)
writeFileSync(path.join(ROOT, 'data', `${name}.jpg`), out.toBuffer('image/jpeg', 90)); writeFileSync(path.join(ROOT, 'data', `${name}.json`), JSON.stringify({ x0: x0 / N, y0: y0 / N, x1: (x1 + 1) / N, y1: (y1 + 1) / N, zoom: z, px: [W, H] }))
if (d3) { const q = new Int16Array(W * H); for (let i = 0; i < q.length; i++) q[i] = Math.round(M[i * 4] > 127 ? Math.max(el[i], -430) : look === 'floor' ? Math.min(el[i], -4) : 0); writeFileSync(path.join(ROOT, 'data', `${name}.elev`), Buffer.from(q.buffer)) }
let lo = 1e9, hi = -1e9; for (const h of el) { if (h < lo) lo = h; if (h > hi) hi = h } console.log(`${name}: ${W}x${H}px, elevation ${Math.round(lo)} to ${Math.round(hi)} m`)
