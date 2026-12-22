#!/usr/bin/env node
// Paints the Sahara as it may have looked about 9,000 years ago, from data/sahara (relief + heights).
//   node data/greensahara.mjs   ->  data/sahara_green.jpg/.json/.elev  and  data/chadlake.png/.json
// Rivers follow today's terrain: rain is poured over the elevation map and collected downhill. Lakes stand where that water would pool,
// kept shallow, except Lake Chad, which fills to 325 m, the height at which it spills over towards the sea. It is an illustration, not a survey.
import { createCanvas, loadImage, clamp, lerp, ROOT } from '../lib/engine.mjs'
import { countries, mx, my } from '../lib/map.mjs'
import { readFileSync, writeFileSync } from 'node:fs'
import path from 'node:path'
const D = f => path.join(ROOT, 'data', f)
async function load(name) { const j = JSON.parse(readFileSync(D(name + '.json'), 'utf8')), [w, h] = j.px, im = await loadImage(D(name + '.jpg')), cv = createCanvas(w, h), q = cv.getContext('2d'); q.drawImage(im, 0, 0); const e = readFileSync(D(name + '.elev')), el = Float32Array.from(new Int16Array(e.buffer, e.byteOffset, w * h))
  const mc = createCanvas(w, h), mq = mc.getContext('2d'), k = w / ((j.x1 - j.x0) * 4096); mq.setTransform(k, 0, 0, k, -j.x0 * 4096 * k, -j.y0 * 4096 * k); mq.fillStyle = '#fff'; mq.fill(countries('10m').land); const M = mq.getImageData(0, 0, w, h).data, land = new Uint8Array(w * h); for (let i = 0; i < land.length; i++) land[i] = M[i * 4] > 127 ? 1 : 0
  return { j, w, h, cv, q, el, land } }
/** Smallest-first queue over cell numbers */
class Heap { constructor(n) { this.k = new Float32Array(n); this.v = new Int32Array(n); this.n = 0 }
  push(k, v) { let i = this.n++; while (i) { const p = i - 1 >> 1; if (this.k[p] <= k) break; this.k[i] = this.k[p]; this.v[i] = this.v[p]; i = p } this.k[i] = k; this.v[i] = v }
  pop() { const v = this.v[0], n = --this.n, k = this.k[n], x = this.v[n]; let i = 0; for (;;) { let c = 2 * i + 1; if (c >= n) break; if (c + 1 < n && this.k[c + 1] < this.k[c]) c++; if (this.k[c] >= k) break; this.k[i] = this.k[c]; this.v[i] = this.v[c]; i = c } this.k[i] = k; this.v[i] = x; return v } }
/** Floods inwards from the seeds. level = height water must reach to get there; from = the neighbour it came from; order = the sequence */
function flood(w, h, el, seeds) { const n = w * h, level = new Float32Array(n).fill(1e9), from = new Int32Array(n).fill(-1), order = new Int32Array(n), hp = new Heap(n + 8), done = new Uint8Array(n); let m = 0
  for (const s of seeds) { level[s] = el[s]; hp.push(el[s], s) }
  while (hp.n) { const i = hp.pop(); if (done[i]) continue; done[i] = 1; order[m++] = i; const x = i % w, y = i / w | 0
    for (let dy = -1; dy <= 1; dy++) for (let dx = -1; dx <= 1; dx++) { if (!dx && !dy) continue; const X = x + dx, Y = y + dy; if (X < 0 || Y < 0 || X >= w || Y >= h) continue; const o = Y * w + X; if (done[o]) continue; const L = Math.max(level[i] + 1e-3, el[o]); if (L < level[o]) { level[o] = L; from[o] = i; hp.push(L, o) } } }
  return { level, from, order, m } }
const hash = (a, b) => { let t = Math.imul(a ^ 0x9E3779B9, 0x85EBCA6B) ^ Math.imul(b + 0x7F4A7C15, 0xC2B2AE35); t ^= t >>> 15; t = Math.imul(t, 0x2C1B3C6D); t ^= t >>> 12; return (t >>> 0) / 4294967296 }
const vn = (x, y) => { const i = Math.floor(x), j = Math.floor(y), u = x - i, v = y - j, a = u * u * (3 - 2 * u), b = v * v * (3 - 2 * v); return lerp(lerp(hash(i, j), hash(i + 1, j), a), lerp(hash(i, j + 1), hash(i + 1, j + 1), a), b) }
const latOf = (j, y, h) => Math.atan(Math.sinh(Math.PI * (1 - 2 * (j.y0 + (y + .5) / h * (j.y1 - j.y0))))) * 57.29578, lonOf = (j, x, w) => (j.x0 + (x + .5) / w * (j.x1 - j.x0)) * 360 - 180

// ---------- 1. the whole desert ----------
{ const { j, w, h, cv, q, el, land } = await load('sahara'), n = w * h, seeds = []
  for (let i = 0; i < n; i++) { const x = i % w, y = i / w | 0; if (!land[i] || x === 0 || y === 0 || x === w - 1 || y === h - 1) seeds.push(i) }
  // a light blur stops single noisy cells from steering rivers
  const sm = el.slice(); for (let y = 1; y < h - 1; y++) for (let x = 1; x < w - 1; x++) { const i = y * w + x; if (land[i]) sm[i] = (el[i] * 4 + (el[i - 1] + el[i + 1] + el[i - w] + el[i + w]) * 2 + el[i - w - 1] + el[i - w + 1] + el[i + w - 1] + el[i + w + 1]) / 16 }
  const { level, from, order, m } = flood(w, h, sm, seeds), LAT = Float32Array.from({ length: h }, (_, y) => latOf(j, y, h)), LON = Float32Array.from({ length: w }, (_, x) => lonOf(j, x, w))
  const rain = (la, e) => clamp(1.05 - (la - 13) / 19) * (1 + clamp((e - 600) / 1800) * 1.6) // more in the south and on mountains
  const acc = new Float32Array(n); for (let i = 0; i < n; i++) if (land[i]) acc[i] = rain(LAT[i / w | 0], el[i]); for (let a = m - 1; a >= 0; a--) { const i = order[a], f = from[i]; if (f >= 0) acc[f] += acc[i] }
  // lakes: hollows that would hold water
  const lake = new Float32Array(n), seen = new Uint8Array(n); let lakes = 0
  for (let s = 0; s < n; s++) { if (seen[s] || !land[s] || level[s] - sm[s] < 5) continue; const st = [s], cells = []; seen[s] = 1; let lo = 1e9, hi = -1e9; while (st.length) { const i = st.pop(); cells.push(i); if (sm[i] < lo) lo = sm[i]; if (level[i] > hi) hi = level[i]; const x = i % w; for (const o of [i - 1, i + 1, i - w, i + w]) if (o >= 0 && o < n && !seen[o] && land[o] && Math.abs(o % w - x) < 2 && level[o] - sm[o] >= 5) { seen[o] = 1; st.push(o) } }
    const la = LAT[s / w | 0], lo2 = LON[s % w], chad = cells.length > 6000 && la > 9 && la < 20 && lo2 > 9 && lo2 < 26; if (cells.length < 26 || lo < -20 || la > 30 || lo2 > 34 || lo2 < -16) continue; const top = chad ? hi : lo + Math.min(9, (hi - lo) * .45), k = cells.filter(i => sm[i] < top); if (k.length < 16) continue; for (const i of k) lake[i] = top; lakes++; if (chad) console.log(`Lake Chad fills to ${hi.toFixed(0)} m, ${k.length} cells`) }
  // paint
  const id = q.getImageData(0, 0, w, h), o = id.data, PAL = [[0, 172, 152, 96], [.3, 158, 154, 84], [.62, 122, 146, 72], [1, 84, 124, 60]], pal = t => { for (let i = 1; i < PAL.length; i++) if (t <= PAL[i][0]) { const a = PAL[i - 1], b = PAL[i], u = (t - a[0]) / (b[0] - a[0]); return [1, 2, 3].map(z => lerp(a[z], b[z], u)) } return PAL.at(-1).slice(1) }
  // moist strips: blurred distance to rivers
  const wet = createCanvas(w, h), wq = wet.getContext('2d'); wq.lineCap = wq.lineJoin = 'round'; const heads = [], T0 = 430
  const child = new Uint8Array(n); for (let a = 0; a < m; a++) { const i = order[a], f = from[i]; if (f >= 0 && acc[i] > T0 && land[i]) child[f] = 1 } for (let i = 0; i < n; i++) if (acc[i] > T0 && land[i] && !child[i]) heads.push(i)
  const lines = [], used = new Uint8Array(n); heads.sort((a, b) => acc[b] - acc[a]); for (const s of heads) { let i = s, P = []; while (i >= 0 && land[i]) { P.push([i % w, i / w | 0, acc[i], i]); if (used[i]) break; used[i] = 1; i = from[i] } if (P.length > 14 && !(LON[P[0][0]] > 35.2 && LAT[P[0][1]] > 12.4)) lines.push(P) }
  const smooth = P => { let Q = P.filter((_, i) => i % 4 === 0 || i === P.length - 1); for (let r = 0; r < 2; r++) { const R = [Q[0]]; for (let i = 0; i < Q.length - 1; i++) { const a = Q[i], b = Q[i + 1]; R.push([lerp(a[0], b[0], .25), lerp(a[1], b[1], .25), a[2]], [lerp(a[0], b[0], .75), lerp(a[1], b[1], .75), b[2]]) } R.push(Q.at(-1)); Q = R } return Q }
  const L = lines.map(smooth), width = a => clamp(Math.sqrt(a / T0) * .68, .6, 4.6)
  for (const [ww, al] of [[26, .10], [15, .16], [7, .26]]) for (const P of L) { wq.strokeStyle = `rgba(255,255,255,${al})`; wq.lineWidth = ww * clamp(.5 + width(P.at(-1)[2]) / 5); wq.beginPath(); P.forEach((p, i) => i ? wq.lineTo(p[0], p[1]) : wq.moveTo(p[0], p[1])); wq.stroke() }
  const WET = wq.getImageData(0, 0, w, h).data
  for (let y = 0; y < h; y++) { const la = LAT[y]; for (let x = 0; x < w; x++) { const i = y * w + x, k = i * 4; if (!land[i]) continue; const lo = LON[x], R = o[k], G = o[k + 1], B = o[k + 2], lum = R * .3 + G * .59 + B * .11, sand = clamp((R - G + 12) / 26), nz = vn(x / 90, y / 90) * .5 + vn(x / 27, y / 27) * .3 + vn(x / 8, y / 8) * .2, edge = clamp((34.2 - la + (nz - .5) * 5) / 4.5) * clamp((42 - lo) / 5 + (la < 30 ? 0 : -1))
    if (edge <= 0) continue; let t = clamp(1.12 - (la - 12) / 21 + (nz - .5) * .55 + clamp((el[i] - 500) / 1500) * .28 + WET[k + 3] / 255 * .75), c = pal(t), sh = clamp(lum / 148, .34, 1.32), a = edge * Math.max(lerp(.25, 1, sand), clamp((15 - la) / 5) * .8) * clamp(.35 + t * 1.3)
    for (let z = 0; z < 3; z++) o[k + z] = lerp(o[k + z], c[z] * sh * (1 + (nz - .5) * .12), a) } }
  q.putImageData(id, 0, 0)
  for (const [dw, col, al] of [[2.4, '#0d3a4a', .35], [0, '#3f93ad', .95]]) for (const P of L) { if (latOf(j, P[0][1], h) > 33) continue; q.strokeStyle = col; q.lineCap = q.lineJoin = 'round'; for (let i = 0; i < P.length - 3; i += 3) { if (latOf(j, P[i][1], h) > 33.5) continue; q.globalAlpha = al; q.lineWidth = width(P[i][2]) + dw; q.beginPath(); q.moveTo(P[i][0], P[i][1]); for (let z = 1; z <= 3; z++) q.lineTo(P[i + z][0], P[i + z][1]); q.stroke() } } q.globalAlpha = 1
  const im = q.getImageData(0, 0, w, h), p = im.data; for (let i = 0; i < n; i++) if (lake[i]) { const d = clamp((lake[i] - sm[i]) / 90), k = i * 4, near = (i % w && !lake[i - 1]) || !lake[i + 1] || !lake[i - w] || !lake[i + w]; for (let z = 0; z < 3; z++) p[k + z] = near ? lerp(p[k + z], [58, 134, 150][z], .7) : lerp([64, 148, 168][z], [16, 74, 108][z], d ** .6); el[i] = Math.max(el[i], lake[i]) }
  q.putImageData(im, 0, 0); writeFileSync(D('sahara_green.jpg'), cv.toBuffer('image/jpeg', 90)); writeFileSync(D('sahara_green.json'), JSON.stringify(j)); writeFileSync(D('sahara_green.elev'), Buffer.from(Int16Array.from(el, Math.round).buffer)); console.log(`sahara_green: ${lines.length} rivers, ${lakes} lakes`) }

// ---------- 2. how high the water must rise to reach each spot around Lake Chad ----------
{ const { j, w, h, el } = await load('chad'), at = (lo, la) => Math.round((my(la) - j.y0) / (j.y1 - j.y0) * h) * w + Math.round((mx(lo) - j.x0) / (j.x1 - j.x0) * w), sm = el.slice(); for (let y = 1; y < h - 1; y++) for (let x = 1; x < w - 1; x++) { const i = y * w + x, a = [el[i - 1], el[i + 1], el[i - w], el[i + w], el[i]].sort((p, r) => p - r); sm[i] = a[2] }
  // two starting points: today's lake, and the deepest hollow of the basin, the Bodele
  const { level } = flood(w, h, sm, [at(14.2, 13.1), at(17.8, 16.9)]), W2 = w / 2, H2 = h / 2, cv = createCanvas(W2, H2), q = cv.getContext('2d'), id = q.createImageData(W2, H2); let km = 0
  for (let y = 0; y < H2; y++) for (let x = 0; x < W2; x++) { const i = y * 2 * w + x * 2, L = Math.max(sm[i], level[i]), v = clamp(Math.round((L - 150) / 1), 0, 255), dep = clamp(Math.round((325 - sm[i]) * 1.4), 0, 255), k = (y * W2 + x) * 4; id.data[k] = v; id.data[k + 1] = dep; id.data[k + 2] = clamp(Math.round((L - 275) * 4), 0, 255); id.data[k + 3] = 255; if (L <= 325) km += (40075 * (j.x1 - j.x0) / W2 * Math.cos(latOf(j, y * 2, h) / 57.29578)) ** 2 }
  q.putImageData(id, 0, 0); writeFileSync(D('chadlake.png'), cv.toBuffer('image/png')); writeFileSync(D('chadlake.json'), JSON.stringify({ ...j, px: [W2, H2], note: 'red = flood level - 150 m, green = depth below 325 m x 1.4, blue = (flood level - 275 m) x 4' })); console.log(`chadlake: ${Math.round(km)} square km at 325 m`) }
