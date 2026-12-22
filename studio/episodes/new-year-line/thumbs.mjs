// Thumbnails for the New Year film
import { hex, text, group, drawLine, glow, linear, rrect, vignette } from '../../lib/engine.mjs'
import { countries, fillPath, strokePath } from '../../lib/map.mjs'
import { W, H, INK, RED, GOLD, BLUE, TEAL, S, atlas, page, dateline, cross, wave } from './sets.mjs'
const K = { t: 0, T: 0, dur: 1, p: () => 1, at: () => 0, win: () => 1, span: () => 1, keys: a => a.at(-1)[1] }
const big = (c, s, x, y, size, o = {}) => text(c, s, x, y, { size, weight: 900, font: 'Archivo Black', ls: -.035, color: '#fff', stroke: INK, strokeW: size * .17, ...o })
const paint = (c, m, n, col) => { const f = countries('50m').by[n]; fillPath(c, m, f.path, col, .92); strokePath(c, m, f.path, INK, 7, 1) }
export default {
  setup: async () => ({ terr: await S.loadTerrain(['world_paper']) }),
  versions: {
    'a-not-2027': (c, e) => { atlas(c, K, e, [[0, 62, 20, 3.5]], { borders: .25, vig: .35 }); [['ETHIOPIA', '2019', RED], ['NEPAL', '2083', BLUE], ['IRAN', '1405', TEAL], ['THAILAND', '2570', RED]].forEach(([n, y, col], i) => page(c, { x: 258 + i * 468, y: 335 + (i % 2 ? 26 : 0), w: 438, top: n, big: y, bigSize: 190, col, r: (i % 2 ? 1 : -1) * .035 })); big(c, 'NOT', 100, 960, 300); big(c, '2027', 870, 960, 300, { color: '#ffc93c' }) },
    'b-two-years': (c, e) => { atlas(c, K, e, [[0, 20, 16, 2.9]], { u: 17.5, lines: .12, borders: .2, vig: .15 }); c.fillStyle = linear(c, 0, 0, W, 0, [[0, 'rgba(20,52,84,.5)'], [.62, 'rgba(20,52,84,.25)'], [.7, 'rgba(20,52,84,0)']]); c.fillRect(0, 0, W, H); big(c, '2026', 60, 500, 312); big(c, '2027', 1060, 500, 312, { color: '#ffc93c' }); big(c, 'AT THE SAME TIME', 960, 960, 168, { align: 'center' }) },
    'c-bent-line': (c, e) => { const m = atlas(c, K, e, [[0, 185, 3, 4.4]], { borders: 0, vig: .25 }); dateline(c, m, { w: 60, col: INK }); dateline(c, m, { w: 40, col: '#ff3b2f' }); big(c, 'TODAY', 1000, 260, 190); big(c, 'TOMORROW', 40, 260, 122, { color: '#ffd35c' }); big(c, 'WHY IS IT BENT?', 960, 1000, 190, { align: 'center' }) },
    'd-three-dates': (c, e) => { atlas(c, K, e, [[0, -96, 14, 2.9]], { u: 10.52, lines: .1, borders: .15, vig: .3 }); [['30 Dec', BLUE, 'SAMOA'], ['31 Dec', INK, 'LONDON'], ['1 Jan', RED, 'KIRITIMATI']].forEach(([b, col], i) => page(c, { x: 350 + i * 610, y: 410, w: 540, top: ['WEDNESDAY', 'THURSDAY', 'FRIDAY'][i], big: b, col, r: (i - 1) * .04 })); big(c, 'ALL RIGHT NOW', 960, 960, 200, { align: 'center', color: '#ffd35c' }) },
  },
}
