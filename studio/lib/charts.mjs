// Animated charts. Every value on screen comes from the numbers you pass in, and scales always start at zero
// unless you say otherwise, so a chart can never exaggerate by accident.
import { clamp, lerp, inv, ease, text, measure, rrect, drawLine, linear, hex, fmt, group, icon, flag, TAU } from './engine.mjs'

/** Horizontal bars. rows: [{name, v, color, flag, note}] p: 0-1 overall progress */
export function hbars(c, rows, { x, y, w, h, p, max, format = fmt, size = 34, labelW = 300, gap = .34, color = '#ffd23f', track = 'rgba(255,255,255,.07)', stagger = .5, ink = '#fff' }) {
  const M = max || Math.max(...rows.map(r => r.v)), rh = h / rows.length, bh = rh * (1 - gap)
  rows.forEach((r, i) => {
    const st = (i / Math.max(1, rows.length)) * stagger, q = ease.out(inv(st, st + 1 - stagger, p)); if (q <= 0) return
    const by = y + i * rh + (rh - bh) / 2, bx = x + labelW, bw = (w - labelW) * (r.v / M) * q
    if (r.flag) flag(c, r.flag, x + 34, by + bh / 2, Math.min(66, bh * 1.25), { a: q, shadow: false, r: 5 })
    text(c, r.name, x + (r.flag ? 84 : 0), by + bh / 2 + size * .35, { size, weight: 700, color: ink, a: q })
    c.save(); c.globalAlpha *= q; c.fillStyle = track; rrect(c, bx, by, w - labelW, bh, 8); c.fill(); c.restore()
    c.save(); c.fillStyle = r.color || color; rrect(c, bx, by, Math.max(8, bw), bh, 8); c.fill(); c.restore()
    const lab = format(r.v * q), lw = measure(c, lab, { size, weight: 800 }), inside = bw > lw + 36
    text(c, lab, inside ? bx + bw - 18 : bx + bw + 16, by + bh / 2 + size * .35, { size, weight: 800, align: inside ? 'right' : 'left', color: inside ? '#0b0f18' : ink, a: q })
    if (r.note) text(c, r.note, bx + bw + (inside ? 16 : lw + 32), by + bh / 2 + size * .3, { size: size * .72, weight: 500, color: hex('#ffffff', .62), a: inv(.6, 1, q) })
  })
}

/** Vertical columns */
export function columns(c, rows, { x, y, w, h, p, max, format = fmt, size = 32, color = '#ffd23f', gap = .3, stagger = .5, ink = '#fff', base = 'rgba(255,255,255,.35)' }) {
  const M = max || Math.max(...rows.map(r => r.v)), cw = w / rows.length, bw = cw * (1 - gap)
  drawLine(c, [[x, y + h], [x + w, y + h]], inv(0, .3, p), { color: base, w: 3 })
  rows.forEach((r, i) => {
    const st = i / Math.max(1, rows.length) * stagger, q = ease.out(inv(st, st + 1 - stagger, p)); if (q <= 0) return
    const bh = h * r.v / M * q, bx = x + i * cw + (cw - bw) / 2
    c.fillStyle = r.color || color; rrect(c, bx, y + h - bh, bw, bh, 8); c.fill()
    text(c, format(r.v * q), bx + bw / 2, y + h - bh - 16, { size, weight: 800, align: 'center', color: ink, a: q })
    text(c, r.name, bx + bw / 2, y + h + size * 1.35, { size: size * .86, weight: 600, align: 'center', color: hex('#ffffff', .8), a: q, max: cw * .96, lh: 1.08 })
  })
}

/** Line chart that draws itself. series: [{name, color, pts: [[xval, yval], ...]}] */
export function lines(c, series, { x, y, w, h, p, xr, yr, xt = [], yt = [], xf = String, yf = fmt, size = 26, lw = 7, area = true, endLabels = true, grid = 'rgba(255,255,255,.10)', ink = 'rgba(255,255,255,.62)' }) {
  const [x0, x1] = xr || [Math.min(...series.flatMap(s => s.pts.map(q => q[0]))), Math.max(...series.flatMap(s => s.pts.map(q => q[0])))], [y0, y1] = yr || [0, Math.max(...series.flatMap(s => s.pts.map(q => q[1]))) * 1.1]
  const X = v => x + (v - x0) / (x1 - x0) * w, Y = v => y + h - (v - y0) / (y1 - y0) * h, a0 = inv(0, .15, p)
  yt.forEach(v => { drawLine(c, [[x, Y(v)], [x + w, Y(v)]], a0, { color: grid, w: 2 }); text(c, yf(v), x - 18, Y(v) + size * .35, { size, weight: 600, align: 'right', color: ink, a: a0 }) })
  xt.forEach(v => text(c, xf(v), X(v), y + h + size * 1.7, { size, weight: 600, align: 'center', color: ink, a: a0 }))
  const heads = []
  series.forEach(s => {
    const lim = lerp(x0, x1, ease.sine(inv(.1, 1, p))), pts = []
    for (let i = 0; i < s.pts.length; i++) { const [a, b] = s.pts[i]; if (a <= lim) pts.push([X(a), Y(b), b]); else { if (i) { const [pa, pb] = s.pts[i - 1], f = (lim - pa) / (a - pa), v = lerp(pb, b, f); pts.push([X(lim), Y(v), v]) } break } }
    if (pts.length < 2) return
    if (area) { c.save(); c.beginPath(); c.moveTo(pts[0][0], y + h); pts.forEach(q => c.lineTo(q[0], q[1])); c.lineTo(pts.at(-1)[0], y + h); c.closePath(); c.fillStyle = linear(c, 0, y, 0, y + h, [[0, hex(s.color, .32)], [1, hex(s.color, 0)]]); c.fill(); c.restore() }
    drawLine(c, pts.map(q => [q[0], q[1]]), 1, { color: s.color, w: lw, dash: s.dash })
    const e = pts.at(-1); c.fillStyle = s.color; c.beginPath(); c.arc(e[0], e[1], lw * 1.7, 0, TAU); c.fill(); heads.push({ x: e[0], y: e[1], v: e[2], s })
  })
  if (endLabels) heads.sort((a, b) => a.y - b.y).forEach((q, i) => { if (i && q.y - heads[i - 1].ly < size * 2.3) q.ly = heads[i - 1].ly + size * 2.3; else q.ly = q.y; text(c, q.s.name, q.x + 24, q.ly - 2, { size: size * 1.12, weight: 800, color: q.s.color }); text(c, yf(q.v), q.x + 24, q.ly + size * 1.1, { size, weight: 700, color: '#fff' }) })
  return { X, Y }
}

/** A grid of units where n of total are lit. Good for "7 out of 10 people" */
export function units(c, { x, y, cols, rows, size, lit, p, color = '#ffd23f', off = 'rgba(255,255,255,.13)', name = 'user', style = 'fill' }) {
  const n = cols * rows; for (let i = 0; i < n; i++) { const q = ease.back(inv(i / n * .55, i / n * .55 + .3, p)); if (q <= 0) continue; const on = i < lit && inv(.5 + i / Math.max(1, lit) * .35, .62 + i / Math.max(1, lit) * .35, p); const cx = x + (i % cols + .5) * size, cy = y + (Math.floor(i / cols) + .5) * size
    group(c, { x: cx, y: cy, s: q }, () => { icon(c, name, 0, 0, size * .84, off, style); if (on) icon(c, name, 0, 0, size * .84, color, style, on) }) }
}

/** Ring that fills to a share of 100% */
export function ring(c, { x, y, r, w = 34, v, p, color = '#ffd23f', track = 'rgba(255,255,255,.10)' }) { c.save(); c.lineWidth = w; c.lineCap = 'round'; c.strokeStyle = track; c.beginPath(); c.arc(x, y, r, 0, TAU); c.stroke(); const q = ease.io(clamp(p)) * v; if (q > .001) { c.strokeStyle = color; c.beginPath(); c.arc(x, y, r, -TAU / 4, -TAU / 4 + TAU * q); c.stroke() } c.restore() }

/** Two or more circles or squares whose AREAS (not widths) match the numbers */
export function areas(c, rows, { x, y, w, p, max, maxSize = 420, format = fmt, size = 34, shape = 'circle', gap = 70 }) {
  const M = max || Math.max(...rows.map(r => r.v)), ds = rows.map(r => Math.sqrt(r.v / M) * maxSize), tot = ds.reduce((a, b) => a + b, 0) + gap * (rows.length - 1); let cx = x + (w - tot) / 2
  rows.forEach((r, i) => { const d = ds[i], q = ease.back(inv(i / rows.length * .5, i / rows.length * .5 + .5, p)); if (q > 0) { c.fillStyle = r.color; const s = d * q; if (shape === 'circle') { c.beginPath(); c.arc(cx + d / 2, y - d / 2, s / 2, 0, TAU); c.fill() } else { rrect(c, cx + d / 2 - s / 2, y - d / 2 - s / 2, s, s, 10); c.fill() } text(c, format(r.v), cx + d / 2, y - d / 2 + size * .35, { size: Math.min(size * 1.3, Math.max(size * .8, d * .2)), weight: 800, align: 'center', color: '#0b0f18', a: inv(.6, 1, q) }); text(c, r.name, cx + d / 2, y + size * 1.4, { size, weight: 700, align: 'center', a: inv(.4, 1, q) }) } cx += d + gap })
}
