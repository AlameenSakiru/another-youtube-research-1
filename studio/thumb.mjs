#!/usr/bin/env node
// Makes the thumbnails for an episode from episodes/<name>/thumbs.mjs
//   node thumb.mjs <episode>
// Saves each version to videos/<episode>/ plus a "phone size" preview sheet, because most people see it 4 cm wide.
import { createCanvas, loadFlags, ROOT, text, loadImage } from './lib/engine.mjs'
import { mkdirSync, writeFileSync } from 'node:fs'
import path from 'node:path'
const slug = process.argv[2]; if (!slug) { console.log('Usage: node thumb.mjs <episode>'); process.exit(1) }
const mod = (await import(path.join(ROOT, 'episodes', slug, 'thumbs.mjs'))).default, [W, H] = mod.size || [1920, 1080], S = mod.scale || (W > H ? 4 / 3 : 1)
if (mod.flags) await loadFlags(mod.flags)
const env = { W, H, ...(mod.setup ? await mod.setup() : {}) }, out = path.join(ROOT, '..', 'videos', slug), shots = []; mkdirSync(out, { recursive: true })
for (const [name, draw] of Object.entries(mod.versions)) {
  const c = createCanvas(Math.round(W * S), Math.round(H * S)), x = c.getContext('2d'); x.scale(S, S); x.imageSmoothingQuality = 'high'; draw(x, env)
  let q = 93, b; do { b = c.toBuffer('image/jpeg', q); q -= 4 } while (b.length > 1.95e6 && q > 60) // stays under 2 MB so it also uploads from a phone
  writeFileSync(path.join(out, `thumbnail-${name}.jpg`), b); shots.push([name, c]); console.log(`thumbnail-${name}.jpg  ${c.width}x${c.height}  ${(b.length / 1024).toFixed(0)} KB`)
}
{ const w = W > H ? 336 : 180, h = Math.round(w * H / W), big = W > H ? 720 : 360, bh = Math.round(big * H / W), c = createCanvas(shots.length * (big + 24) + 24, bh + h + 96), x = c.getContext('2d'); x.fillStyle = '#0f0f0f'; x.fillRect(0, 0, c.width, c.height); x.imageSmoothingQuality = 'high'
  shots.forEach(([n, s], i) => { const X = 24 + i * (big + 24); x.drawImage(s, X, 24, big, bh); x.drawImage(s, X, bh + 48, w, h); text(x, n, X + w + 20, bh + 90, { size: 30, weight: 700, color: '#aaa' }) }); mkdirSync(path.join(ROOT, 'build', slug), { recursive: true }); writeFileSync(path.join(ROOT, 'build', slug, 'thumbs_preview.jpg'), c.toBuffer('image/jpeg', 88)) }
