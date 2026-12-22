#!/usr/bin/env node
// Script in, finished video out.
//   node render.mjs <episode>                 full video -> ../videos/<episode>/<episode>-hq.mp4, plus a copy under 100 MB
//   node render.mjs <episode> --sheet 24      contact sheet of 24 frames (quick visual check)
//   node render.mjs <episode> --still 3,12.5  full-size frames at those seconds
//   node render.mjs <episode> --from 10 --to 25   just a slice, for checking motion
// Options: --scale 1.3334 (1440p), --jobs 4, --fps 30, --draft
import { spawn, spawnSync } from 'node:child_process'
import { mkdirSync, writeFileSync, readFileSync, existsSync, rmSync, statSync } from 'node:fs'
import { createHash } from 'node:crypto'
import path from 'node:path'
import os from 'node:os'
import { ROOT, Clock, createCanvas, loadFlags, ease, inv, group, text, rng } from './lib/engine.mjs'

const [slug, ...rest] = process.argv.slice(2)
if (!slug) { console.log('Usage: node render.mjs <episode> [--sheet N | --still s,s | --from s --to s]'); process.exit(1) }
const opt = {}; for (let i = 0; i < rest.length; i++) if (rest[i].startsWith('--')) opt[rest[i].slice(2)] = rest[i + 1]?.startsWith('--') || rest[i + 1] === undefined ? true : rest[++i]
const PY = process.env.STUDIO_PYTHON || (existsSync(path.join(ROOT, 'models/venv/bin/python')) ? path.join(ROOT, 'models/venv/bin/python') : 'python3')
const build = path.join(ROOT, 'build', slug); mkdirSync(build, { recursive: true })
const ep = (await import(path.join(ROOT, 'episodes', slug, 'episode.mjs'))).default
const [W, H] = ep.size || [1920, 1080], fps = +(opt.fps || ep.fps || 30), scale = +(opt.scale || 1), OW = Math.round(W * scale / 2) * 2, OH = Math.round(H * scale / 2) * 2
const run = (cmd, a) => { const r = spawnSync(cmd, a, { stdio: ['ignore', 'inherit', 'inherit'], cwd: ROOT }); if (r.status) { console.error(`${path.basename(cmd)} failed`); process.exit(1) } }
const sha = s => createHash('sha1').update(s).digest('hex')

// ---------- 1. narration and timing ----------
const isWorker = !!opt.worker
if (!isWorker) {
  const spec = { voice: ep.voice || 'am_michael', speed: ep.speed || 1, pause: ep.pause ?? .28, outro: ep.outro || 0,
    scenes: ep.scenes.map(s => ({ id: s.id, lead: s.lead, tail: s.tail, min: s.min, lines: (s.lines || []).map(l => typeof l === 'string' ? { text: l } : l) })) }
  for (const s of spec.scenes) for (const k of ['lead', 'tail', 'min']) if (s[k] === undefined) delete s[k]
  const js = JSON.stringify(spec), own = path.join(ROOT, 'episodes', slug, 'voice'), stamp = sha(js + (existsSync(own) ? statSync(own).mtimeMs : ''))
  const sf = path.join(build, 'narration.stamp')
  if (!existsSync(sf) || readFileSync(sf, 'utf8') !== stamp) { writeFileSync(path.join(build, 'narration.json'), js); run(PY, ['audio/narrate.py', slug]); writeFileSync(sf, stamp) }
}
const tl = JSON.parse(readFileSync(path.join(build, 'timeline.json'), 'utf8')), byId = Object.fromEntries(tl.scenes.map(s => [s.id, s]))
const TOTAL = tl.dur
const abs = (sc, ref) => byId[sc].s + new Clock(byId[sc], byId[sc].s, fps).at(ref)

// ---------- 2. drawing one frame ----------
const env = { W, H, fps, tl, ep, cache: {} }
if (ep.flags) await loadFlags(ep.flags)
if (ep.setup) Object.assign(env, await ep.setup(env))
function drawScene(c, i, T) { const s = tl.scenes[i], def = ep.scenes[i]; c.save(); def.draw(c, new Clock(s, T, fps), env); c.restore() }
const off = createCanvas(OW, OH), oc = off.getContext('2d')
export function frame(c, T) {
  T = Math.min(T, TOTAL - 1e-4); let i = tl.scenes.findIndex(s => T < s.e); if (i < 0) i = tl.scenes.length - 1
  const s = tl.scenes[i], def = ep.scenes[i], d = def.enterDur ?? .5, kind = i === 0 ? 'cut' : def.enter || 'fade', p = inv(s.s, s.s + d, T)
  c.setTransform(scale, 0, 0, scale, 0, 0); c.globalAlpha = 1; c.fillStyle = '#000'; c.fillRect(0, 0, W, H) // every frame starts empty, so it depends on nothing but the time
  if (kind === 'cut' || p >= 1) drawScene(c, i, T)
  else {
    drawScene(c, i - 1, T); oc.setTransform(scale, 0, 0, scale, 0, 0); oc.clearRect(0, 0, W, H); drawScene(oc, i, T)
    c.save(); c.setTransform(1, 0, 0, 1, 0, 0); const q = ease.io(p)
    if (kind === 'fade') { c.globalAlpha = q; c.drawImage(off, 0, 0) }
    if (kind === 'wipe') { c.beginPath(); const x = q * (OW + OH * .35); c.moveTo(0, 0); c.lineTo(x, 0); c.lineTo(x - OH * .35, OH); c.lineTo(0, OH); c.clip(); c.drawImage(off, 0, 0) }
    if (kind === 'zoom') { c.globalAlpha = q; const z = 1.18 - .18 * q; c.translate(OW / 2, OH / 2); c.scale(z, z); c.drawImage(off, -OW / 2, -OH / 2) }
    if (kind === 'push') { c.drawImage(off, 0, OH * (1 - q)) }
    c.restore()
  }
  c.setTransform(scale, 0, 0, scale, 0, 0); if (ep.overlay) { c.save(); ep.overlay(c, { T, TOTAL, scene: s, i, W, H }, env); c.restore() }
  grain(c)
}
// A fixed, very light film grain hides the banding that dark gradients get after video compression
const gt = createCanvas(256, 256), gx = gt.getContext('2d'), gi = gx.createImageData(256, 256); { const r = rng(99); for (let i = 0; i < gi.data.length; i += 4) { const v = 128 + (r() + r() - 1) * 118; gi.data[i] = gi.data[i + 1] = gi.data[i + 2] = v; gi.data[i + 3] = 255 } gx.putImageData(gi, 0, 0) }
function grain(c) { const a = ep.grain ?? .055; if (!a) return; c.save(); c.setTransform(1, 0, 0, 1, 0, 0); c.globalCompositeOperation = 'overlay'; c.globalAlpha = a; c.fillStyle = c.createPattern(gt, 'repeat'); c.fillRect(0, 0, OW, OH); c.restore() }
const cv = createCanvas(OW, OH), ctx = cv.getContext('2d')

async function encode(a, b, out) {
  const ff = spawn('ffmpeg', ['-hide_banner', '-loglevel', 'error', '-y', '-f', 'rawvideo', '-pix_fmt', 'rgba', '-s', `${OW}x${OH}`, '-r', String(fps), '-i', '-', '-vf', 'scale=out_color_matrix=bt709:out_range=tv,format=yuv420p',
    '-c:v', 'libx264', '-preset', opt.draft ? 'ultrafast' : 'veryfast', '-crf', opt.draft ? '26' : '15', '-profile:v', 'high', '-bf', '2', '-g', String(fps), '-threads', '2',
    '-colorspace', 'bt709', '-color_primaries', 'bt709', '-color_trc', 'bt709', out], { stdio: ['pipe', 'inherit', 'inherit'] })
  const done = new Promise((r, j) => ff.on('close', code => code ? j(new Error('ffmpeg ' + code)) : r()))
  for (let i = a; i < b; i++) { frame(ctx, i / fps); if (!ff.stdin.write(Buffer.from(cv.data()))) await new Promise(r => ff.stdin.once('drain', r)); if ((i - a) % 150 === 149 && process.send) process.send(150) }
  ff.stdin.end(); await done
}
if (isWorker) { const [a, b] = opt.worker.split('-').map(Number); await encode(a, b, opt.out); process.exit(0) }

// ---------- 3. quick checks ----------
if (opt.still) { for (const s of String(opt.still).split(',')) { frame(ctx, +s); const f = path.join(build, `still_${s}.png`); writeFileSync(f, cv.toBuffer('image/png')); console.log(f) } process.exit(0) }
if (opt.sheet) {
  const n = +opt.sheet === 1 || opt.sheet === true ? 24 : +opt.sheet, A = +(opt.from || 0), B = +(opt.to || TOTAL), cols = +(opt.cols || (W > H ? 4 : 8)), tw = W > H ? 480 : 240, th = Math.round(tw * H / W), rows = Math.ceil(n / cols), sh = createCanvas(cols * tw, rows * th), sc = sh.getContext('2d')
  sc.imageSmoothingQuality = 'high'
  for (let i = 0; i < n; i++) { const T = A + (B - A) * (i + .5) / n; frame(ctx, T); const x = i % cols * tw, y = Math.floor(i / cols) * th; sc.drawImage(cv, x, y, tw, th); sc.fillStyle = 'rgba(0,0,0,.7)'; sc.fillRect(x, y, 62, 20); text(sc, `${Math.floor(T / 60)}:${String(Math.floor(T % 60)).padStart(2, '0')}`, x + 6, y + 15, { size: 14, weight: 700 }) }
  const f = path.join(build, `sheet${opt.from ? '_' + opt.from : ''}.jpg`); writeFileSync(f, sh.toBuffer('image/jpeg', 86)); console.log(f, `(${TOTAL.toFixed(1)}s total)`); process.exit(0)
}

// ---------- 4. music, effects, captions, chapters ----------
const cues = { key: ep.key || 57, seed: ep.seed || 7, music_db: ep.music_db ?? -7.5, sfx_db: ep.sfx_db ?? -11, duck: ep.duck ?? 8.5,
  music: (ep.music || [[ep.scenes[0].id, 'curious']]).map(([id, mood, gain = 0, ref = 0]) => ({ t: abs(id, ref), mood, gain })),
  sfx: ep.scenes.flatMap(s => (s.sfx || []).map(([ref, name, gain = 0]) => ({ t: abs(s.id, ref), name, gain }))).concat(tl.scenes.slice(1).flatMap((s, i) => ['wipe', 'push', 'zoom'].includes(ep.scenes[i + 1].enter) ? [{ t: s.s + .1, name: 'whoosh', gain: -3 }] : [])).filter(c => c.t < TOTAL).sort((a, b) => a.t - b.t) }
const cs = sha(JSON.stringify(cues) + readFileSync(path.join(build, 'narration.stamp'), 'utf8') + readFileSync(path.join(ROOT, 'audio/score.py'), 'utf8')), cf = path.join(build, 'mix.stamp')
const scoreJob = existsSync(cf) && readFileSync(cf, 'utf8') === cs && existsSync(path.join(build, 'mix.wav')) ? Promise.resolve() : new Promise((r, j) => { writeFileSync(path.join(build, 'cues.json'), JSON.stringify(cues)); spawn(PY, ['audio/score.py', slug], { stdio: 'inherit', cwd: ROOT }).on('close', c => c ? j(new Error('score failed')) : (writeFileSync(cf, cs), r())) })

const ts = (t, sep = ',') => { const ms = Math.round(t * 1000), p = (n, l = 2) => String(n).padStart(l, '0'); return `${p(Math.floor(ms / 3600000))}:${p(Math.floor(ms / 60000) % 60)}:${p(Math.floor(ms / 1000) % 60)}${sep}${p(ms % 1000, 3)}` }
function srt() {
  const out = []; for (const s of tl.scenes) for (const l of s.lines) { let cur = []; const push = () => { if (cur.length) out.push([cur[0].s, cur.at(-1).e + .08, cur.map(w => w.w).join(' ')]); cur = [] }
    for (const w of l.words) { cur.push(w); const len = cur.map(x => x.w).join(' ').length; if (len > 62 || (len > 34 && /[,.;:?!]$/.test(w.w))) push() } push() }
  return out.map(([a, b, t], i) => { b = Math.min(b, out[i + 1]?.[0] ?? b); if (t.length > 42) { const m = t.lastIndexOf(' ', Math.ceil(t.length / 2) + 4); t = t.slice(0, m) + '\n' + t.slice(m + 1) } return `${i + 1}\n${ts(a)} --> ${ts(b)}\n${t}\n` }).join('\n')
}
const outDir = path.join(ROOT, '..', 'videos', slug), partial = opt.from !== undefined || opt.to !== undefined
const A = Math.round(+(opt.from || 0) * fps), B = Math.round(+(opt.to || TOTAL) * fps), jobs = +(opt.jobs || Math.min(4, os.cpus().length))
if (!partial) { mkdirSync(outDir, { recursive: true }); writeFileSync(path.join(outDir, `${slug}-captions.srt`), srt())
  const ch = ep.scenes.map((s, i) => s.chapter && [Math.floor(tl.scenes[i].s), s.chapter]).filter(Boolean); if (ch.length) { ch[0][0] = 0; writeFileSync(path.join(build, 'chapters.txt'), ch.map(([t, n]) => `${Math.floor(t / 60)}:${String(t % 60).padStart(2, '0')} ${n}`).join('\n') + '\n') } }

// ---------- 5. render in parallel, then join ----------
const t0 = Date.now(), per = Math.ceil((B - A) / jobs / fps) * fps, segs = []; for (let i = 0; i < jobs && A + i * per < B; i++) segs.push([A + i * per, Math.min(B, A + (i + 1) * per), path.join(build, `seg${i}.mp4`)])
let doneF = 0
const { fork } = await import('node:child_process')
await Promise.all([scoreJob, ...segs.map(([a, b, out]) => new Promise((r, j) => { const w = fork(path.join(ROOT, 'render.mjs'), [slug, '--worker', `${a}-${b}`, '--out', out, '--scale', String(scale), '--fps', String(fps), ...(opt.draft ? ['--draft'] : [])], { stdio: ['ignore', 'inherit', 'inherit', 'ipc'] }); w.on('message', n => { doneF += n; if (doneF % 3000 < 150) console.log(`  ${Math.round(doneF / (B - A) * 100)}%`) }); w.on('close', c => c ? j(new Error('render worker failed')) : r()) }))])
writeFileSync(path.join(build, 'segs.txt'), segs.map(s => `file '${s[2]}'`).join('\n'))
const final = path.join(build, partial ? 'slice.mp4' : 'master.mp4')
run('ffmpeg', ['-hide_banner', '-loglevel', 'error', '-y', '-f', 'concat', '-safe', '0', '-i', path.join(build, 'segs.txt'), '-ss', String(A / fps), '-i', path.join(build, 'mix.wav'), '-map', '0:v', '-map', '1:a', '-c:v', 'copy', '-c:a', 'aac', '-b:a', '320k', '-t', String((B - A) / fps), '-movflags', '+faststart', final])
segs.forEach(s => rmSync(s[2]))
console.log(`${path.relative(process.cwd(), final)}  ${((B - A) / fps / 60).toFixed(2)} min  ${(statSync(final).size / 1048576).toFixed(1)} MB  rendered in ${Math.round((Date.now() - t0) / 1000)}s`)

// ---------- 6. two files to keep: the best one to upload, and one under GitHub's 100 MB limit for safe storage ----------
if (!partial && !opt.draft) {
  const t1 = Date.now(), MB = 1048576, LIMIT = 94 * MB, hq = path.join(outDir, `${slug}-hq.mp4`), small = path.join(outDir, `${slug}.mp4`), base = ['-hide_banner', '-loglevel', 'error', '-y', '-i', final], tags = ['-pix_fmt', 'yuv420p', '-profile:v', 'high', '-g', String(fps * 2), '-colorspace', 'bt709', '-color_primaries', 'bt709', '-color_trc', 'bt709', '-movflags', '+faststart']
  run('ffmpeg', [...base, '-c:v', 'libx264', '-preset', 'slow', '-crf', String(ep.crf || 21), ...tags, '-c:a', 'copy', hq])
  if (statSync(hq).size <= LIMIT) { run('cp', [hq, small]); rmSync(hq) } else {
    const vb = Math.floor((LIMIT * 8 / TOTAL - 165000) / 1000), log = path.join(build, 'pass'), v = ['-vf', 'hqdn3d=1.2:1.2:4:4', '-c:v', 'libx264', '-preset', 'slow', '-b:v', `${vb}k`, '-maxrate', `${vb * 4}k`, '-bufsize', `${vb * 8}k`, '-passlogfile', log, ...tags]
    run('ffmpeg', [...base, ...v, '-pass', '1', '-an', '-f', 'null', '-']); run('ffmpeg', [...base, ...v, '-pass', '2', '-af', 'alimiter=limit=0.7:level=false:attack=2:release=40', '-ar', '48000', '-c:a', 'aac', '-b:a', '160k', small]) }
  for (const f of [hq, small]) if (existsSync(f)) console.log(`${path.relative(process.cwd(), f)}  ${(statSync(f).size / MB).toFixed(1)} MB`); console.log(`encoded in ${Math.round((Date.now() - t1) / 1000)}s`)
}
