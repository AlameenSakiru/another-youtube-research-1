// Original vector props. Everything here is drawn by code, so there are no stock images to license.
// Each prop draws around (0,0) at its natural size: use group(c,{x,y,s,r}) to place it.
import { rrect, linear, radial, hex, mix, lerp, clamp, TAU, text, rng, glow, ease } from './engine.mjs'

const poly = (c, pts, fill) => { c.beginPath(); pts.forEach(([x, y], i) => i ? c.lineTo(x, y) : c.moveTo(x, y)); c.closePath(); if (fill) { c.fillStyle = fill; c.fill() } }
const tube = (c, x, y, w, h, col, { hi = .55, lo = .62 } = {}) => linear(c, 0, y - h / 2, 0, y + h / 2, [[0, mix(col, '#000000', lo * .8)], [.28, mix(col, '#ffffff', hi)], [.5, col], [1, mix(col, '#000000', lo)]])

// ---------- undersea cable ----------
export const FIBRES = ['#5ad1ff', '#ffb347', '#7ee787', '#c58b5a', '#b9c2cc', '#ffffff', '#ff6b6b', '#4a5568', '#ffe066', '#b388ff', '#ff9ecf', '#66e0d0', '#9be7ff', '#ffd3a1', '#c7f5c4', '#e3b5ff']
/** Deep-sea cable, peeled back in steps. show = 0..1 per layer, from the outside in. Tip points right. Natural size about 1100 x 190 */
export const LAYERS = [['Polyethylene', '#3a4657', 178, 0], ['Copper tube', '#d98841', 104, 250], ['Steel wires', '#aeb9c6', 88, 440], ['Steel tube', '#8794a3', 44, 640], ['Glass fibres', '#dff6ff', 30, 800]]
export function cutaway(c, { show = [1, 1, 1, 1, 1], len = 1100, pulse = 0, t = 0 } = {}) {
  for (let i = LAYERS.length - 1; i >= 0; i--) {
    const [, col, d, back] = LAYERS[i], x1 = lerp(len - 180, len - 180 - (LAYERS.length - 1 - i) * 175 + 90, clamp(show[i])), a = i === 4 ? clamp(show[3] * 3) : 1; if (a <= 0) continue
    c.save(); c.globalAlpha *= a; c.translate(-len / 2, 0)
    if (i === 4) { // fibres fan out at the tip
      const n = 16; for (let k = 0; k < n; k++) { const f = (k - (n - 1) / 2) / n, spread = clamp(show[4]) * 130, x0 = 160, y0 = f * 24, xe = len - 20 - Math.abs(f) * 90, ye = f * (30 + spread); c.strokeStyle = FIBRES[k]; c.lineWidth = 4.4; c.lineCap = 'round'; const xt = len - 262; c.beginPath(); c.moveTo(x0, y0); c.lineTo(xt, y0); c.bezierCurveTo(xt + 70, y0, xt + 90, ye * .8, xe, ye); c.stroke(); if (pulse) { const u = (t * .9 + k * .37) % 1, px = lerp(xt, xe, u), py = lerp(y0, ye, ease.sine(u)); glow(c, px, py, 34, '#fff2b0', .9 * pulse * clamp(show[4])) } glow(c, xe, ye, 26, '#fff2b0', .75 * clamp(show[4]) * (.7 + .3 * Math.sin(t * 5 + k))) }
    } else {
      c.beginPath(); c.rect(0, -d / 2, x1, d); c.fillStyle = tube(c, 0, 0, x1, d, col); c.fill()
      if (i === 2) { c.save(); c.beginPath(); c.rect(0, -d / 2, x1, d); c.clip(); c.lineWidth = 3; for (let x = -100; x < x1 + 100; x += 19) { c.strokeStyle = 'rgba(20,28,40,.55)'; c.beginPath(); c.moveTo(x, -d / 2); c.quadraticCurveTo(x + 26, 0, x + 78, d / 2); c.stroke(); c.strokeStyle = 'rgba(255,255,255,.28)'; c.beginPath(); c.moveTo(x + 6, -d / 2); c.quadraticCurveTo(x + 32, 0, x + 84, d / 2); c.stroke() } c.restore() }
      if (i === 0) { c.save(); c.globalAlpha = .5; c.fillStyle = '#ffcf3f'; c.fillRect(0, -d * .1, x1, 5); c.restore() }
      c.save(); c.translate(x1, 0); c.scale(.2, 1); c.beginPath(); c.arc(0, 0, d / 2, 0, TAU); c.fillStyle = mix(col, '#ffffff', .16); c.fill(); c.lineWidth = 4; c.strokeStyle = mix(col, '#000000', .35); c.stroke(); c.restore()
    }
    c.restore()
  }
}
/** The same cable seen end-on. r = outer radius. show = 0..1 grows from the centre outwards */
export function crossSection(c, r, { show = 1, t = 0, lit = 1 } = {}) {
  const q = (a, b) => clamp((show - a) / (b - a)), R = f => r * f
  if (q(.7, 1) > 0) { c.save(); c.globalAlpha *= q(.7, 1); c.beginPath(); c.arc(0, 0, r, 0, TAU); c.fillStyle = radial(c, -r * .3, -r * .35, r * 1.5, [[0, '#56657a'], [.6, '#333f50'], [1, '#1b2430']]); c.fill(); c.lineWidth = r * .012; c.strokeStyle = 'rgba(255,255,255,.35)'; c.stroke(); c.restore() }
  if (q(.55, .75) > 0) { c.save(); c.globalAlpha *= q(.55, .75); c.beginPath(); c.arc(0, 0, R(.56), 0, TAU); c.fillStyle = radial(c, -R(.2), -R(.2), R(.8), [[0, '#ffbf80'], [.6, '#d98841'], [1, '#8a4b1c']]); c.fill(); c.restore() }
  if (q(.3, .6) > 0) { c.save(); c.globalAlpha *= q(.3, .6); c.beginPath(); c.arc(0, 0, R(.52), 0, TAU); c.fillStyle = '#26303d'; c.fill(); for (const [n, d, s] of [[16, .455, .066], [8, .315, .098]]) for (let i = 0; i < n; i++) { const a = i / n * TAU + (n === 8 ? .39 : 0), x = Math.cos(a) * R(d), y = Math.sin(a) * R(d); c.beginPath(); c.arc(x, y, R(s) * .96, 0, TAU); c.fillStyle = radial(c, x - R(s) * .35, y - R(s) * .4, R(s) * 1.5, [[0, '#f3f7fb'], [.5, '#a5b1bf'], [1, '#4c5866']]); c.fill() } c.restore() }
  if (q(.12, .4) > 0) { c.save(); c.globalAlpha *= q(.12, .4); c.beginPath(); c.arc(0, 0, R(.2), 0, TAU); c.fillStyle = '#93a1b1'; c.fill(); c.beginPath(); c.arc(0, 0, R(.168), 0, TAU); c.fillStyle = '#0d2233'; c.fill(); c.restore() }
  const n = 16; for (let i = 0; i < n; i++) { const inner = i < 5, a = (inner ? i / 5 : (i - 5) / 11) * TAU + .2, d = inner ? .052 : .122, x = Math.cos(a) * R(d), y = Math.sin(a) * R(d), k = clamp(show * 6 - i * .25); if (k <= 0) continue; if (lit) glow(c, x, y, R(.066), FIBRES[i], .75 * k * lit * (.75 + .25 * Math.sin(t * 6 + i * 2))); c.beginPath(); c.arc(x, y, R(.017) * k, 0, TAU); c.fillStyle = mix(FIBRES[i], '#ffffff', .55); c.fill() }
}
/** Shore-end cable: the thin deep-sea cable inside rings of steel armour. r = outer radius, core = radius of the thin cable inside */
export function armoured(c, r, core, { show = 1, fly = 0, t = 0 } = {}) {
  const q = (a, b) => clamp((show - a) / (b - a)), disc = (R, f) => { c.beginPath(); c.arc(0, 0, R, 0, TAU); c.fillStyle = f; c.fill() }, rings = [[core + (r - core) * .26, 20], [core + (r - core) * .66, 28]]
  if (q(.75, 1) > 0 && !fly) { c.save(); c.globalAlpha *= q(.75, 1); disc(r, radial(c, -r * .3, -r * .35, r * 1.5, [[0, '#4d4438'], [.6, '#2b251e'], [1, '#14110d']])); c.lineWidth = 3; c.strokeStyle = 'rgba(255,255,255,.25)'; c.stroke(); c.restore() }
  rings.forEach(([R, n], j) => { const w = Math.PI * R / n * .98; for (let i = 0; i < n; i++) { const k = clamp(show * 2.6 - .35 - j * .5 - i / n * .8), out = fly * (260 + (i * 53 % 90) * 5); if (k <= 0 || fly >= 1) continue; const a = i / n * TAU + j * .1 + fly * .5, D = R + (1 - ease.out(k)) * 130 + out, x = Math.cos(a) * D, y = Math.sin(a) * D + fly * fly * 300; c.save(); c.globalAlpha *= k * (1 - fly); c.beginPath(); c.arc(x, y, w, 0, TAU); c.fillStyle = radial(c, x - w * .35, y - w * .4, w * 1.6, [[0, '#f3f7fb'], [.5, '#97a4b3'], [1, '#414c59']]); c.fill(); c.restore() } })
  crossSection(c, core, { show: 1, t })
}
/** Optical amplifier housing with cable tails. Natural width about 760 */
export function repeater(c, { on = 1, t = 0, len = 1600 } = {}) {
  c.fillStyle = tube(c, 0, 0, len, 34, '#3a4657'); c.fillRect(-len / 2, -17, len, 34)
  poly(c, [[-300, -17], [-200, -58], [-200, 58], [-300, 17]], linear(c, 0, -58, 0, 58, [[0, '#20262f'], [.3, '#6f7b8a'], [1, '#141920']])); poly(c, [[300, -17], [200, -58], [200, 58], [300, 17]], linear(c, 0, -58, 0, 58, [[0, '#20262f'], [.3, '#6f7b8a'], [1, '#141920']]))
  rrect(c, -206, -64, 412, 128, 16); c.fillStyle = tube(c, 0, 0, 412, 128, '#e8b13a'); c.fill(); for (const x of [-178, 178]) { rrect(c, x - 9, -68, 18, 136, 6); c.fillStyle = tube(c, 0, 0, 18, 136, '#8c97a5'); c.fill() }
  rrect(c, -120, -30, 240, 60, 30); c.fillStyle = '#0b1220'; c.fill(); if (on) { c.save(); rrect(c, -120, -30, 240, 60, 30); c.clip(); for (let i = 0; i < 7; i++) { const x = -120 + ((t * 190 + i * 40) % 280); glow(c, x, 0, 34 + x * .1, '#7dffb0', .9 * on) } c.restore() }
}

// ---------- ships ----------
/** Cable-laying and repair ship, bow to the right. Natural width about 520, waterline at y = 0 */
export function cableShip(c, { hull = '#b8322a', upper = '#f3f5f7', trim = '#0f2740', lit = false } = {}) {
  poly(c, [[-250, -62], [212, -62], [262, -96], [236, 14], [-232, 14], [-250, -20]], linear(c, 0, -96, 0, 14, [[0, mix(trim, '#ffffff', .12)], [1, trim]])); poly(c, [[-248, -10], [242, -10], [236, 14], [-232, 14]], hull)
  c.fillStyle = 'rgba(255,255,255,.75)'; c.fillRect(-250, -54, 470, 4)
  rrect(c, 20, -136, 158, 76, 6); c.fillStyle = upper; c.fill(); rrect(c, 44, -176, 112, 44, 6); c.fill(); rrect(c, 64, -204, 78, 30, 6); c.fillStyle = mix(upper, '#8899aa', .12); c.fill()
  const win = lit ? '#ffd978' : '#22415f'; c.fillStyle = win; for (let i = 0; i < 7; i++) c.fillRect(34 + i * 20, -120, 10, 10), c.fillRect(34 + i * 20, -94, 10, 10); c.fillRect(52, -164, 98, 14); c.fillRect(70, -196, 66, 11)
  c.strokeStyle = '#d8dee5'; c.lineWidth = 5; c.beginPath(); c.moveTo(102, -204); c.lineTo(102, -250); c.moveTo(88, -232); c.lineTo(116, -232); c.stroke(); c.fillStyle = '#ff6250'; c.beginPath(); c.arc(102, -252, 5, 0, TAU); c.fill()
  rrect(c, -4, -168, 26, 108, 4); c.fillStyle = hull; c.fill(); c.fillStyle = '#1a2430'; c.fillRect(-4, -168, 26, 12) // funnel
  for (const x of [-150, -84]) { c.beginPath(); c.ellipse(x, -72, 30, 24, 0, 0, TAU); c.fillStyle = '#263345'; c.fill(); c.strokeStyle = '#ffcf3f'; c.lineWidth = 4; for (let r = 8; r < 24; r += 6) { c.beginPath(); c.ellipse(x, -72, r * 1.25, r, 0, 0, TAU); c.stroke() } } // cable tanks
  c.strokeStyle = '#ffcf3f'; c.lineWidth = 9; c.beginPath(); c.moveTo(-196, -62); c.lineTo(-216, -140); c.lineTo(-268, -118); c.moveTo(-236, -62); c.lineTo(-216, -140); c.stroke() // stern frame
  c.beginPath(); c.arc(-262, -66, 19, 0, TAU); c.fillStyle = '#c9d2dc'; c.fill(); c.beginPath(); c.arc(-262, -66, 8, 0, TAU); c.fillStyle = '#26303d'; c.fill()
}
/** Fishing boat, bow to the right. Natural width about 220 */
export function trawler(c, { hull = '#2f6fa8' } = {}) { poly(c, [[-104, -34], [70, -34], [112, -56], [92, 12], [-96, 12]], hull); poly(c, [[-101, -6], [97, -6], [92, 12], [-96, 12]], '#7c2b24'); rrect(c, 0, -84, 58, 52, 5); c.fillStyle = '#f3f5f7'; c.fill(); c.fillStyle = '#22415f'; c.fillRect(10, -74, 40, 15); c.strokeStyle = '#dbe2ea'; c.lineWidth = 6; c.beginPath(); c.moveTo(-30, -34); c.lineTo(-30, -128); c.lineTo(-98, -58); c.moveTo(-82, -34); c.lineTo(-82, -94); c.stroke() }
export function anchor(c, { col = '#c9d2dc' } = {}) { c.strokeStyle = col; c.lineWidth = 16; c.lineCap = 'round'; c.beginPath(); c.arc(0, -96, 17, 0, TAU); c.stroke(); c.beginPath(); c.moveTo(0, -78); c.lineTo(0, 74); c.moveTo(-36, -50); c.lineTo(36, -50); c.stroke(); c.beginPath(); c.arc(0, -4, 80, .25, Math.PI - .25); c.stroke(); poly(c, [[70, -14], [100, 10], [62, 34]], col); poly(c, [[-70, -14], [-100, 10], [-62, 34]], col) }
/** Grapnel: the hook a repair ship drags along the sea floor */
export function grapnel(c, { col = '#e8b13a' } = {}) { c.strokeStyle = col; c.lineWidth = 11; c.lineCap = 'round'; c.beginPath(); c.moveTo(0, -86); c.lineTo(0, 20); c.stroke(); for (const s of [-1, 1]) { c.beginPath(); c.moveTo(0, 20); c.bezierCurveTo(s * 10, 62, s * 62, 58, s * 62, 8); c.stroke(); poly(c, [[s * 50, 14], [s * 62, -16], [s * 74, 14]], col) } c.lineWidth = 9; c.beginPath(); c.moveTo(0, 20); c.quadraticCurveTo(0, 48, 0, 60); c.stroke(); c.beginPath(); c.arc(0, -96, 11, 0, TAU); c.stroke() }
export function shark(c, { col = '#7f95a8', belly = '#dfe8ef' } = {}) {
  c.beginPath(); c.moveTo(-210, -6); c.bezierCurveTo(-120, -62, 60, -84, 190, -14); c.bezierCurveTo(206, -2, 196, 10, 176, 12); c.bezierCurveTo(60, 52, -90, 40, -210, 6); c.closePath(); c.fillStyle = linear(c, 0, -70, 0, 44, [[0, mix(col, '#000000', .25)], [.5, col], [.62, belly], [1, belly]]); c.fill()
  const d = mix(col, '#000000', .18); poly(c, [[6, -58], [-26, -128], [-62, -50]], d); poly(c, [[-196, 0], [-268, -84], [-240, -6], [-262, 52], [-198, 6]], d); poly(c, [[70, 24], [18, 92], [10, 32]], d); poly(c, [[-124, -34], [-150, -58], [-154, -28]], d)
  c.fillStyle = '#0b1220'; c.beginPath(); c.arc(140, -24, 7, 0, TAU); c.fill(); c.strokeStyle = 'rgba(11,18,32,.55)'; c.lineWidth = 4; for (let i = 0; i < 4; i++) { c.beginPath(); c.moveTo(76 - i * 13, -30); c.quadraticCurveTo(70 - i * 13, -8, 78 - i * 13, 12); c.stroke() } c.beginPath(); c.moveTo(186, 8); c.quadraticCurveTo(160, 16, 134, 6); c.stroke()
}

// ---------- space, phones, buildings ----------
/** Navigation satellite. Natural width about 420 */
export function satellite(c, { panel = '#2b4f8f', body = '#e2b04a', glint = 0 } = {}) {
  for (const s of [-1, 1]) { c.save(); c.scale(s, 1); c.fillStyle = '#9aa6b4'; c.fillRect(44, -5, 34, 10); for (let i = 0; i < 2; i++) { rrect(c, 78 + i * 68, -44, 64, 88, 4); c.fillStyle = linear(c, 78, -44, 210, 44, [[0, mix(panel, '#ffffff', .22 + glint * .4)], [1, mix(panel, '#000000', .3)]]); c.fill(); c.strokeStyle = 'rgba(255,255,255,.28)'; c.lineWidth = 2; for (let j = 1; j < 4; j++) { c.beginPath(); c.moveTo(78 + i * 68 + j * 16, -44); c.lineTo(78 + i * 68 + j * 16, 44); c.stroke() } for (let j = 1; j < 3; j++) { c.beginPath(); c.moveTo(78 + i * 68, -44 + j * 29); c.lineTo(142 + i * 68, -44 + j * 29); c.stroke() } } c.restore() }
  rrect(c, -46, -52, 92, 98, 8); c.fillStyle = linear(c, -46, -52, 46, 46, [[0, mix(body, '#ffffff', .45)], [.5, body], [1, mix(body, '#000000', .45)]]); c.fill(); c.strokeStyle = 'rgba(0,0,0,.25)'; c.lineWidth = 2; for (const y of [-24, 6]) { c.beginPath(); c.moveTo(-46, y); c.lineTo(46, y); c.stroke() }
  rrect(c, -34, 44, 68, 12, 4); c.fillStyle = '#c9d2dc'; c.fill(); for (let i = 0; i < 4; i++) { rrect(c, -30 + i * 16, 54, 11, 20, 4); c.fillStyle = '#eef2f6'; c.fill() }
}
/** Phone; paint(c, w, h) fills the screen. Natural size 300 x 620 */
export function phone(c, { w = 300, h = 620, body = '#10161f', edge = '#8b98a8', paint } = {}) {
  rrect(c, -w / 2 - 8, -h / 2 - 8, w + 16, h + 16, 54); c.fillStyle = linear(c, -w / 2, 0, w / 2, 0, [[0, edge], [.08, '#2a3442'], [.92, '#2a3442'], [1, edge]]); c.fill(); rrect(c, -w / 2, -h / 2, w, h, 46); c.fillStyle = body; c.fill()
  c.save(); rrect(c, -w / 2 + 9, -h / 2 + 9, w - 18, h - 18, 38); c.clip(); c.translate(-w / 2 + 9, -h / 2 + 9); if (paint) paint(c, w - 18, h - 18); c.restore(); rrect(c, -44, -h / 2 + 22, 88, 22, 11); c.fillStyle = '#05080d'; c.fill()
}
/** Chat bubble with a tail. Returns nothing; anchor is the bubble's tail side */
export function bubble(c, str, x, y, { mine = true, size = 30, col = mine ? '#2f8cff' : '#e8edf3', ink = mine ? '#ffffff' : '#101826', a = 1, s = 1 } = {}) {
  c.save(); c.globalAlpha *= a; c.translate(x, y); c.scale(s, s); c.font = `600 ${size}px "Inter"`; const w = c.measureText(str).width + size * 1.5, h = size * 1.9, X = mine ? -w : 0; rrect(c, X, -h, w, h, h * .46); c.fillStyle = col; c.fill(); poly(c, mine ? [[-size * .9, -size * .5], [size * .25, 2], [-size * .3, -size * .95]] : [[size * .9, -size * .5], [-size * .25, 2], [size * .3, -size * .95]], col); text(c, str, X + size * .75, -h / 2 + size * .35, { size, weight: 600, font: 'Inter', color: ink }); c.restore()
}
export function mast(c, { col = '#c9d2dc', h = 300 } = {}) { c.strokeStyle = col; c.lineWidth = 6; c.lineCap = 'round'; c.beginPath(); c.moveTo(-44, 0); c.lineTo(-7, -h); c.moveTo(44, 0); c.lineTo(7, -h); c.stroke(); c.lineWidth = 4; for (let i = 0; i < 7; i++) { const a = i / 7, b = (i + 1) / 7, w0 = lerp(44, 7, a), w1 = lerp(44, 7, b); c.beginPath(); c.moveTo(-w0, -h * a); c.lineTo(w1, -h * b); c.moveTo(w0, -h * a); c.lineTo(-w1, -h * b); c.stroke() } for (const s of [-1, 0, 1]) { rrect(c, s * 24 - 7, -h - 16, 14, 54, 5); c.fillStyle = '#eef2f6'; c.fill() } }
export const waves = (c, t, { r0 = 30, r1 = 170, n = 3, col = '#ffcf3f', w = 7, a0 = -Math.PI * .8, a1 = -Math.PI * .2, sp = .6 } = {}) => { for (let i = 0; i < n; i++) { const q = (t * sp + i / n) % 1; c.save(); c.globalAlpha *= (1 - q) * Math.min(1, q * 6); c.strokeStyle = col; c.lineWidth = w; c.lineCap = 'round'; c.beginPath(); c.arc(0, 0, lerp(r0, r1, q), a0, a1); c.stroke(); c.restore() } }
export function building(c, { w = 300, h = 170, col = '#cfd8e2', door = '#33465c', lit = '#ffd978', sign } = {}) { rrect(c, -w / 2, -h, w, h, 6); c.fillStyle = linear(c, 0, -h, 0, 0, [[0, mix(col, '#ffffff', .3)], [1, mix(col, '#000000', .22)]]); c.fill(); c.fillStyle = mix(col, '#000000', .4); c.fillRect(-w / 2 - 8, -h - 10, w + 16, 16); c.fillStyle = door; c.fillRect(-26, -78, 52, 78); c.fillStyle = lit; for (let i = 0; i < 4; i++) if (i !== 1 && i !== 2) c.fillRect(-w / 2 + 26 + i * (w - 52 - 46) / 3, -h + 44, 46, 30); if (sign) text(c, sign, 0, -h + 34, { size: 22, weight: 800, align: 'center', color: '#1a2430' }) }
export function truck(c, { cab = '#d9443a', box = '#f0f3f6' } = {}) { rrect(c, -150, -112, 196, 96, 6); c.fillStyle = box; c.fill(); c.beginPath(); c.moveTo(52, -16); c.lineTo(52, -92); c.lineTo(104, -92); c.lineTo(134, -52); c.lineTo(134, -16); c.closePath(); c.fillStyle = cab; c.fill(); poly(c, [[66, -82], [100, -82], [122, -52], [66, -52]], '#bfe4ff'); c.fillStyle = '#2a3442'; c.fillRect(-150, -20, 286, 10); for (const x of [-108, -62, 92]) { c.beginPath(); c.arc(x, -8, 21, 0, TAU); c.fillStyle = '#151c26'; c.fill(); c.beginPath(); c.arc(x, -8, 9, 0, TAU); c.fillStyle = '#aab5c2'; c.fill() } }
export function plane(c, { col = '#f3f5f7', tail = '#2f6fa8' } = {}) { c.beginPath(); c.moveTo(-210, -20); c.lineTo(140, -30); c.quadraticCurveTo(214, -22, 222, 4); c.quadraticCurveTo(200, 28, 130, 28); c.lineTo(-130, 24); c.closePath(); c.fillStyle = linear(c, 0, -30, 0, 28, [[0, '#ffffff'], [.6, col], [1, '#aeb9c6']]); c.fill(); poly(c, [[-206, -20], [-246, -104], [-206, -104], [-138, -22]], tail); poly(c, [[30, 8], [-66, 92], [-104, 92], [-46, 8]], mix(col, '#000000', .22)); poly(c, [[-172, -4], [-236, 24], [-256, 24], [-216, -8]], mix(col, '#000000', .25)); c.fillStyle = '#27415c'; for (let i = 0; i < 14; i++) { rrect(c, -100 + i * 17, -12, 8, 11, 3); c.fill() } poly(c, [[176, -20], [204, -8], [166, -8]], '#27415c') }
/** Clock face. secs = time shown, in seconds since midnight. digital reading is up to the scene */
export function clock(c, r, secs, { face = '#f6f1e7', ink = '#1a2230', hand = '#ff6250', rim = '#c9d2dc', ticks = true, second = true } = {}) {
  c.beginPath(); c.arc(0, 0, r * 1.09, 0, TAU); c.fillStyle = linear(c, -r, -r, r, r, [[0, mix(rim, '#ffffff', .5)], [1, mix(rim, '#000000', .45)]]); c.fill(); c.beginPath(); c.arc(0, 0, r, 0, TAU); c.fillStyle = face; c.fill()
  if (ticks) for (let i = 0; i < 60; i++) { const a = i / 60 * TAU, big = i % 5 === 0; c.strokeStyle = ink; c.lineWidth = r * (big ? .035 : .012); c.lineCap = 'butt'; c.beginPath(); c.moveTo(Math.sin(a) * r * .93, -Math.cos(a) * r * .93); c.lineTo(Math.sin(a) * r * (big ? .78 : .87), -Math.cos(a) * r * (big ? .78 : .87)); c.stroke() }
  const h = (a, l, w, col) => { c.strokeStyle = col; c.lineWidth = r * w; c.lineCap = 'round'; c.beginPath(); c.moveTo(-Math.sin(a) * r * .12, Math.cos(a) * r * .12); c.lineTo(Math.sin(a) * r * l, -Math.cos(a) * r * l); c.stroke() }
  h(secs / 43200 * TAU, .5, .06, ink); h(secs / 3600 * TAU, .74, .042, ink); if (second) h(secs / 60 * TAU, .82, .016, hand); c.beginPath(); c.arc(0, 0, r * .05, 0, TAU); c.fillStyle = second ? hand : ink; c.fill()
}
/** Sailing ship of the 1500s, bow right. Natural width about 420 */
export function carrack(c, { hull = '#7a4a2a', sail = '#f4ead2', cross = '#c2342b' } = {}) {
  c.beginPath(); c.moveTo(-190, -96); c.lineTo(-122, -92); c.lineTo(-112, -52); c.lineTo(96, -52); c.lineTo(112, -84); c.lineTo(182, -92); c.quadraticCurveTo(166, -2, 112, 14); c.lineTo(-126, 14); c.quadraticCurveTo(-184, -14, -190, -96); c.fillStyle = linear(c, 0, -96, 0, 14, [[0, mix(hull, '#ffffff', .18)], [1, mix(hull, '#000000', .35)]]); c.fill(); c.strokeStyle = 'rgba(0,0,0,.28)'; c.lineWidth = 3; for (const y of [-36, -18]) { c.beginPath(); c.moveTo(-172, y); c.lineTo(160, y); c.stroke() }
  c.strokeStyle = mix(hull, '#000000', .2); c.lineWidth = 9; for (const [x, h] of [[-112, 214], [6, 296], [108, 226]]) { c.beginPath(); c.moveTo(x, -50); c.lineTo(x, -50 - h); c.stroke() } c.beginPath(); c.moveTo(150, -86); c.lineTo(236, -140); c.stroke()
  const sl = (x, y, w, h, b) => { c.beginPath(); c.moveTo(x - w / 2, y); c.lineTo(x + w / 2, y); c.quadraticCurveTo(x + w / 2 + b, y + h / 2, x + w / 2 - 4, y + h); c.quadraticCurveTo(x + b * .5, y + h - 14, x - w / 2 + 4, y + h); c.quadraticCurveTo(x - w / 2 + b, y + h / 2, x - w / 2, y); c.fillStyle = linear(c, x - w / 2, y, x + w / 2 + b, y + h, [[0, mix(sail, '#000000', .12)], [.5, sail], [1, mix(sail, '#000000', .2)]]); c.fill() }
  sl(6, -330, 118, 84, 20); sl(6, -236, 172, 128, 30); sl(108, -262, 92, 62, 16); sl(108, -192, 116, 92, 22); c.strokeStyle = cross; c.lineWidth = 13; c.beginPath(); c.moveTo(20, -222); c.lineTo(20, -128); c.moveTo(-24, -176); c.lineTo(66, -176); c.stroke(); poly(c, [[-176, -118], [-104, -262], [-66, -112]], linear(c, -176, 0, -66, 0, [[0, mix(sail, '#000000', .15)], [1, sail]])); poly(c, [[6, -346], [60, -336], [6, -324]], cross)
}
