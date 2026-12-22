// The Sahara, then and now: flat map with a moving green front, flights over both landscapes, and the lake that filled a basin
import { createCanvas, clamp, lerp, inv, ease, hex, mix, linear, radial, group, drawLine, text, vignette } from '../../lib/engine.mjs'
import { Camera, W, H, loadImage, J, NIGHT, CREAM, countries, strokePath, mx, my } from './sets.mjs'
import { ROOT } from '../../lib/engine.mjs'
import path from 'node:path'
let GL, GX
/** Draws one of the relief maps with a camera */
export function terrainMap(c, k, e, name, cam) { const m = cam instanceof Camera ? cam : new Camera(k, cam, W, H); c.fillStyle = '#06101f'; c.fillRect(0, 0, W, H); e.terr[name].draw(c, m); return m }
/** g = 0 desert .. 1 fully green. The front runs north as the rains did */
export function greening(c, k, e, g, cam, { borders = 0, vig = .4, north = 34 } = {}) {
  const m = terrainMap(c, k, e, 'sahara', cam); if (g > 0) { if (!GL) { GL = createCanvas(W, H); GX = GL.getContext('2d') } const x = GX; x.globalCompositeOperation = 'source-over'; x.clearRect(0, 0, W, H); e.terr.sahara_green.draw(x, m)
    if (g < 1) { const la = lerp(11, north + 5, g); x.globalCompositeOperation = 'destination-in'; const y = la2y(m, la), y2 = la2y(m, la - 5); x.fillStyle = linear(x, 0, y, 0, Math.max(y + 1, y2), [[0, 'rgba(0,0,0,0)'], [1, 'rgba(0,0,0,1)']]); x.beginPath(); x.moveTo(-10, H + 10); for (let i = 0; i <= 64; i++) { const X = i / 64 * (W + 20) - 10; x.lineTo(X, y + Math.sin(X / 170 + 1) * 34 + Math.sin(X / 61) * 18 + Math.sin(X / 23) * 7) } x.lineTo(W + 10, H + 10); x.fill() } c.drawImage(GL, 0, 0) }
  if (borders) strokePath(c, m, countries('50m').borders, 'rgba(255,255,255,.8)', 1.6, borders); if (vig) vignette(c, W, H, vig); return m }
export const la2y = (m, la) => m.pt(10, la)[1]
// ---------- Lake Chad ----------
let LV, LD, LW, LH, LJ, LC, LQ
export async function loadLake() { LJ = J('chadlake.json');[LW, LH] = LJ.px; const im = await loadImage(path.join(ROOT, 'data/chadlake.png')), cv = createCanvas(LW, LH), q = cv.getContext('2d'); q.drawImage(im, 0, 0); const d = q.getImageData(0, 0, LW, LH).data; LV = new Float32Array(LW * LH); LD = new Uint8Array(LW * LH); for (let i = 0; i < LV.length; i++) { LV[i] = d[i * 4 + 2] > 0 && d[i * 4 + 2] < 255 ? 275 + d[i * 4 + 2] / 4 : 150 + d[i * 4]; LD[i] = d[i * 4 + 1] } LC = createCanvas(LW, LH); LQ = LC.getContext('2d') }
/** Water up to a level in metres above the sea, on the chad relief map */
export function lake(c, m, level, { a = 1 } = {}) { // Today's lake is cut off from the deep basin to its north-east, so water spreads out from it as the level climbs
  const id = LQ.createImageData(LW, LH), o = id.data, top = (325 - level) * 1.4, X0 = (mx(14.2) - LJ.x0) / (LJ.x1 - LJ.x0) * LW, Y0 = (my(13.2) - LJ.y0) / (LJ.y1 - LJ.y0) * LH, R = level > 300 ? 1e9 : 130 + 1500 * inv(282.5, 300, level) ** 1.5; for (let i = 0; i < LV.length; i++) { const d = level - LV[i]; if (d < 0 || (R < 1e8 && Math.hypot(i % LW - X0, (i / LW | 0) - Y0) > R)) continue; const k = i * 4, z = clamp((LD[i] - top) / 150), e = clamp(d * 1.2 + .25); o[k] = lerp(86, 18, z ** .55); o[k + 1] = lerp(176, 74, z ** .55); o[k + 2] = lerp(196, 116, z ** .55); o[k + 3] = 255 * e } LQ.putImageData(id, 0, 0)
  c.save(); c.globalAlpha *= a; c.imageSmoothingEnabled = true; c.imageSmoothingQuality = 'high'; const S = m.S; c.drawImage(LC, (LJ.x0 - m.x) * S + (m.W || W) / 2, (LJ.y0 - m.y) * S + (m.H || H) / 2, (LJ.x1 - LJ.x0) * S, (LJ.y1 - LJ.y0) * S); c.restore() }
