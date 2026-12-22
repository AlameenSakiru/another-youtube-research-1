// Thumbnails for the cable film. One clear picture, one short surprise, readable at the size of a postage stamp.
import { clamp, lerp, hex, text, group, glow, linear, radial, drawLine, rrect, vignette, TAU } from '../../lib/engine.mjs'
import { Fly } from '../../lib/fly.mjs'
import { W, H, P, S, A, R, sea, water, bed, line, snow, bez } from './sets.mjs'
const K = (t = 6) => ({ t, T: t, dur: 12, p: () => 1, at: () => 0, win: () => 1, span: () => 1, keys: a => a.at(-1)[1] })
const big = (c, s, x, y, size, o = {}) => text(c, s, x, y, { size, weight: 900, font: 'Archivo Black', ls: -.035, stroke: 'rgba(2,8,18,.92)', strokeW: size * .16, ...o })
function arrow(c, pts, { col = P.sun, w = 26, head = 78 } = {}) { const a = pts.at(-1), b = pts.at(-4), r = Math.atan2(a[1] - b[1], a[0] - b[0]); for (const [cl, ww, hh] of [['rgba(2,8,18,.92)', w + 22, head + 26], [col, w, head]]) { drawLine(c, pts.slice(0, -2), 1, { color: cl, w: ww }); group(c, { x: a[0], y: a[1], r }, () => { c.fillStyle = cl; c.beginPath(); c.moveTo(hh * .55, 0); c.lineTo(-hh * .7, -hh * .72); c.lineTo(-hh * .7, hh * .72); c.closePath(); c.fill() }) } }
/** The ocean floor with a thick glowing cable. Returns the projector so things can sit on the line */
function floor(c, e, s, cam, { w = 3.2, bright = .25 } = {}) {
  const pr = sea(c, K(), e, s, cam, { pulses: 0, sno: .5, q: 1, w, lift: .5, bright, to: 620 }), pts = []
  for (let d = -60; d < 620; d += 3) { const [lo, la] = R.at(clamp(s + d, 0, R.len)), z = pr(lo, la, 40); pts.push(z.d > 0 && z.seen ? [z.x, z.y, z.d] : null) }
  const px = d => clamp(1.15e6 / d, 7, 40), seg = (col, k, a = 1) => { c.save(); c.globalAlpha = a; c.strokeStyle = col; c.lineCap = 'round'; for (let i = 1; i < pts.length; i++) if (pts[i] && pts[i - 1]) { c.lineWidth = px(pts[i][2]) * k; c.beginPath(); c.moveTo(pts[i - 1][0], pts[i - 1][1]); c.lineTo(pts[i][0], pts[i][1]); c.stroke() } c.restore() }
  c.save(); c.globalCompositeOperation = 'lighter'; pts.forEach((p, i) => { if (p && i % 3 === 0) glow(c, p[0], p[1], px(p[2]) * 5, '#ffae1a', .2) }); c.restore(); seg('#3a2600', 1.35, .55); seg(P.sun, 1); seg('#fff4cf', .38)
  return pts
}
export default {
  setup: async () => ({ fly: await Fly.load('atlantic') }),
  versions: {
    'a-down-here': (c, e) => { floor(c, e, 3700, { up: 1100, side: -20, back: 46, pitch: 11, fov: 58 }, { bright: .32, w: 1 }); S.scrim(c, 'left', .5); big(c, 'THE INTERNET', 80, 270, 186); big(c, 'IS DOWN HERE', 80, 476, 186, { color: P.sun }); arrow(c, bez([520, 560], [600, 800], [980, 860], [1440, 720], 30), { w: 32, head: 96 }) },
    'b-message': (c, e) => { floor(c, e, 3700, { up: 1100, side: -20, back: 46, pitch: 11, fov: 58 }, { bright: .3, w: 1 }); S.scrim(c, 'left', .5); big(c, '5 KM', 80, 330, 300, { color: P.sun }); big(c, 'DOWN', 80, 600, 300); glow(c, 1500, 560, 420, '#ffcf3f', .45); group(c, { x: 1060, y: 700, r: -.05 }, () => A.bubble(c, 'You awake?', 0, 0, { mine: false, size: 112, col: '#2f8cff', ink: '#ffffff' })) },
    'c-hook': (c, e) => { water(c, K(), { top: '#1484a3', mid: '#0a4365', bot: '#031022', rays: .9, specks: .6 }); const f = bed(c, 900, { col: '#3f7385', low: '#081624', seed: 9 }), pts = []; for (let x = -20; x <= W + 20; x += 14) pts.push([x, f(x) - 16 - 120 * Math.exp(-(((x - 1370) / 130) ** 2))]); drawLine(c, pts, 1, { color: hex(P.sun, .3), w: 74 }); drawLine(c, pts, 1, { color: '#2a1d00', w: 40 }); drawLine(c, pts, 1, { color: P.sun, w: 26 }); drawLine(c, pts, 1, { color: '#fff3cf', w: 8 }); drawLine(c, [[1370, -20], [1370, 330]], 1, { color: '#f2f6fa', w: 16 }); group(c, { x: 1370, y: 640, s: 3.1 }, () => A.grapnel(c)); vignette(c, W, H, .35); big(c, 'STILL', 84, 300, 232); big(c, 'FIXED WITH', 84, 480, 150); big(c, 'A HOOK', 84, 690, 232, { color: P.sun }) },
    'd-not-satellite': (c, e) => { floor(c, e, 3700, { up: 1100, side: -20, back: 46, pitch: 3, fov: 62 }, { bright: .3, w: 1 }); c.fillStyle = linear(c, 0, 0, 0, 470, [[0, 'rgba(4,8,22,1)'], [.7, 'rgba(4,8,22,.85)'], [1, 'rgba(4,8,22,0)']]); c.fillRect(0, 0, W, 470); group(c, { x: 1560, y: 250, s: 2, r: -.25 }, () => A.satellite(c)); for (const g of [1, -1]) { drawLine(c, [[1380, 250 - 170 * g], [1740, 250 + 170 * g]], 1, { color: 'rgba(2,8,18,.9)', w: 78 }) } for (const g of [1, -1]) drawLine(c, [[1380, 250 - 170 * g], [1740, 250 + 170 * g]], 1, { color: P.coral, w: 52 }); big(c, 'YOUR TEXT', 84, 240, 168); big(c, 'GOES DOWN', 84, 430, 168, { color: P.sun }) },
  },
}
