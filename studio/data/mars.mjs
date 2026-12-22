#!/usr/bin/env node
// Draws an invented Mars surface for the globe: rusty plains, dark markings, white poles. An illustration, not a map.
//   node data/mars.mjs  ->  data/mars.jpg (and data/mars_dust.jpg, the same planet under a dust storm)
import { createCanvas, clamp, lerp, ROOT } from '../lib/engine.mjs'
import { writeFileSync } from 'node:fs'
import path from 'node:path'
const W = 2048, H = 1024, hash = (a, b, c) => { let t = Math.imul(a ^ 0x9E3779B9, 0x85EBCA6B) ^ Math.imul(b + 0x7F4A7C15, 0xC2B2AE35) ^ Math.imul(c + 0x165667B1, 0x27D4EB2F); t ^= t >>> 15; t = Math.imul(t, 0x2C1B3C6D); t ^= t >>> 12; t = Math.imul(t, 0x297A2D39); t ^= t >>> 15; return (t >>> 0) / 4294967296 }
const f = t => t * t * (3 - 2 * t), n3 = (x, y, z) => { const i = Math.floor(x), j = Math.floor(y), k = Math.floor(z), u = f(x - i), v = f(y - j), w = f(z - k), g = (a, b, c) => hash(i + a, j + b, k + c); return lerp(lerp(lerp(g(0, 0, 0), g(1, 0, 0), u), lerp(g(0, 1, 0), g(1, 1, 0), u), v), lerp(lerp(g(0, 0, 1), g(1, 0, 1), u), lerp(g(0, 1, 1), g(1, 1, 1), u), v), w) }
const fbm = (x, y, z, o = 6) => { let s = 0, a = .5, t = 0; for (let i = 0; i < o; i++) { s += a * n3(x, y, z); t += a; a *= .52; x = x * 2.07 + 9.1; y = y * 2.07 + 3.7; z = z * 2.07 + 5.3 } return s / t }
const cv = createCanvas(W, H), q = cv.getContext('2d'), A = q.createImageData(W, H), B = q.createImageData(W, H), mixc = (a, b, t) => a.map((v, i) => lerp(v, b[i], t))
for (let j = 0; j < H; j++) { const la = (.5 - (j + .5) / H) * Math.PI, y = Math.sin(la), r = Math.cos(la); for (let i = 0; i < W; i++) { const lo = (i + .5) / W * Math.PI * 2, x = r * Math.cos(lo), z = r * Math.sin(lo), warp = fbm(x * 1.7 + 4, y * 1.7, z * 1.7, 4) - .5, a = fbm(x * 2.2 + warp * 2.4, y * 2.6 + warp, z * 2.2, 6), d = fbm(x * 7 + 20, y * 7, z * 7, 5), m = fbm(x * 1.5 + 31, y * 1.9 + 7, z * 1.5 + 2, 5)
  let c = mixc([196, 108, 62], [232, 164, 108], clamp((a - .36) * 3)); c = mixc(c, [104, 58, 44], clamp((m - .53 + (d - .5) * .18) * 9) * .78 * clamp(1.5 - Math.abs(y + .15) * 1.7)); c = c.map(v => v * (.8 + d * .42)); const cap = clamp((Math.abs(y) - (y > 0 ? .955 : .965) + (d - .5) * .05) * 46); c = mixc(c, [246, 242, 236], cap)
  const s = fbm(x * 2.4 + warp * 5, y * 6 + warp * 2, z * 2.4, 5), dust = mixc([205, 146, 96], [226, 176, 124], clamp((s - .3) * 2.4)), k = (j * W + i) * 4; for (let n = 0; n < 3; n++) { A.data[k + n] = c[n]; B.data[k + n] = lerp(dust[n], c[n], .08) } A.data[k + 3] = B.data[k + 3] = 255 } }
q.putImageData(A, 0, 0); writeFileSync(path.join(ROOT, 'data/mars.jpg'), cv.toBuffer('image/jpeg', 90)); q.putImageData(B, 0, 0); writeFileSync(path.join(ROOT, 'data/mars_dust.jpg'), cv.toBuffer('image/jpeg', 90)); console.log('mars drawn')
