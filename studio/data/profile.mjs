#!/usr/bin/env node
// Samples real ground heights along a line and saves them for a cross-section scene.
//   node data/profile.mjs <name> <lon1> <lat1> <lon2> <lat2> [points] [zoom] [smooth]
import { createCanvas, loadImage, ROOT, clamp } from '../lib/engine.mjs'
import { mx, my, geoInterpolate } from '../lib/map.mjs'
import { geoDistance } from 'd3-geo'
import { writeFileSync, existsSync, mkdirSync } from 'node:fs'
import path from 'node:path'
const [name, a, b, c, d, n0 = 600, z0 = 8, sm = 1] = process.argv.slice(2), n = +n0, z = +z0, N = 2 ** z, it = geoInterpolate([+a, +b], [+c, +d]), cache = path.join(ROOT, 'build', '_tiles'); mkdirSync(cache, { recursive: true })
const tiles = {}; async function tile(x, y) { const f = path.join(cache, `${z}_${x}_${y}.png`); if (!existsSync(f)) writeFileSync(f, Buffer.from(await (await fetch(`https://s3.amazonaws.com/elevation-tiles-prod/terrarium/${z}/${x}/${y}.png`)).arrayBuffer())); const im = await loadImage(f), cv = createCanvas(256, 256), q = cv.getContext('2d'); q.drawImage(im, 0, 0); return q.getImageData(0, 0, 256, 256).data }
const h = []; for (let i = 0; i < n; i++) { const [lo, la] = it(i / (n - 1)), X = mx(lo) * N, Y = my(la) * N, tx = Math.floor(X), ty = Math.floor(Y), key = tx + '_' + ty; const t = tiles[key] ||= await tile(tx, ty), k = (Math.min(255, Math.floor((Y - ty) * 256)) * 256 + Math.min(255, Math.floor((X - tx) * 256))) * 4; h.push(t[k] * 256 + t[k + 1] + t[k + 2] / 256 - 32768) }
const s = +sm, out = h.map((_, i) => { let q = 0, w = 0; for (let j = -s; j <= s; j++) if (h[i + j] !== undefined) { q += h[i + j]; w++ } return Math.round(q / w) }), km = geoDistance([+a, +b], [+c, +d]) * 6371.0088
writeFileSync(path.join(ROOT, 'data', `${name}.profile.json`), JSON.stringify({ km: Math.round(km), from: [+a, +b], to: [+c, +d], h: out })); console.log(`${name}: ${Math.round(km)} km, ${Math.min(...out)} to ${Math.max(...out)} m`)
