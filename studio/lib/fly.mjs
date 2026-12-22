// Flights over real landscapes: a software 3D renderer for elevation data (no graphics card needed).
import { createCanvas, loadImage, clamp, lerp, ROOT, TAU, hex } from './engine.mjs'
import { mx, my } from './map.mjs'
import { readFileSync } from 'node:fs'
import path from 'node:path'

export class Fly {
  static async load(name) {
    const b = path.join(ROOT, 'data', name), f = new Fly(); Object.assign(f, JSON.parse(readFileSync(b + '.json', 'utf8'))); const [w, h] = f.px; f.w = w; f.h = h
    const im = await loadImage(b + '.jpg'), cv = createCanvas(w, h), q = cv.getContext('2d'); q.drawImage(im, 0, 0); f.col = q.getImageData(0, 0, w, h).data
    const e = readFileSync(b + '.elev'); f.el = new Int16Array(e.buffer, e.byteOffset, w * h)
    const lat = Math.atan(Math.sinh(Math.PI * (1 - (f.y0 + f.y1)))); f.mpp = 40075017 * Math.cos(lat) * (f.x1 - f.x0) / w; return f // metres per pixel
  }
  xy(lon, lat) { return [(mx(lon) - this.x0) / (this.x1 - this.x0) * this.w, (my(lat) - this.y0) / (this.y1 - this.y0) * this.h] }
  height(x, y) { x = clamp(x, 0, this.w - 1.001); y = clamp(y, 0, this.h - 1.001); const i = x | 0, j = y | 0, u = x - i, v = y - j, k = j * this.w + i, e = this.el; return (e[k] * (1 - u) + e[k + 1] * u) * (1 - v) + (e[k + this.w] * (1 - u) + e[k + this.w + 1] * u) * v }
  /**
   * v = {lon, lat, alt (m above sea level), heading (deg, 0 = north), pitch (deg below horizon), fov, exag, far (km)}
   * Returns a projector: project(lon, lat, metresAboveGround) -> {x, y, seen}
   */
  draw(c, v, { W = 1920, H = 1080, q = .9, haze = '#9db9d0', sky = ['#0a1830', '#2f6296', '#bcd3e2'], fog = 1, a = 1 } = {}) {
    const w = Math.round(W * q), h = Math.round(H * q), cv = this._cv && this._cv.width === w ? this._cv : (this._cv = createCanvas(w, h)), x2 = cv.getContext('2d')
    const F = (w / 2) / Math.tan((v.fov || 55) * Math.PI / 360), hor = h / 2 - Math.tan((v.pitch || 12) * Math.PI / 180) * F, g = x2.createLinearGradient(0, Math.min(0, hor - h * .8), 0, Math.max(10, hor + h * .06)); sky.forEach((s, i) => g.addColorStop(i / (sky.length - 1), s)); x2.fillStyle = g; x2.fillRect(0, 0, w, h)
    const id = x2.getImageData(0, 0, w, h), o = id.data, ex = v.exag || 1.6, [px, py] = this.xy(v.lon, v.lat), hd = (v.heading || 0) * Math.PI / 180, sn = Math.sin(hd), cs = Math.cos(hd), mpp = this.mpp, far = (v.far || 260) * 1000, hz = parseInt(haze.slice(1), 16), hr = hz >> 16, hg = hz >> 8 & 255, hb = hz & 255
    const { w: mw, h: mh, el, col } = this, cam = v.alt * ex, near = Math.max(300, v.alt * .25)
    for (let i = 0; i < w; i++) {
      const sx = (i + .5 - w / 2) / F, dx = (sn + cs * sx) / mpp, dy = (-cs + sn * sx) / mpp // map pixels per metre of forward distance
      let yb = h, z = near, dz = Math.max(30, mpp * .3), pr = 0, pg = 0, pb = 0, first = true
      while (z < far && yb > 0) {
        const X = px + dx * z, Y = py + dy * z
        if (X >= 1 && Y >= 1 && X < mw - 2 && Y < mh - 2) {
          const ix = X | 0, iy = Y | 0, u = X - ix, t = Y - iy, k = iy * mw + ix, H0 = (el[k] * (1 - u) + el[k + 1] * u) * (1 - t) + (el[k + mw] * (1 - u) + el[k + mw + 1] * u) * t, ys = hor + (cam - H0 * ex) * F / z
          if (ys < yb) {
            const A = k * 4, B = A + 4, C = A + mw * 4, D = C + 4, a0 = (1 - u) * (1 - t), a1 = u * (1 - t), a2 = (1 - u) * t, a3 = u * t, f = clamp(1 - Math.exp(-Math.pow(z / far * 1.75, 2.1) * fog))
            const r = (col[A] * a0 + col[B] * a1 + col[C] * a2 + col[D] * a3) * (1 - f) + hr * f, gg = (col[A + 1] * a0 + col[B + 1] * a1 + col[C + 1] * a2 + col[D + 1] * a3) * (1 - f) + hg * f, b = (col[A + 2] * a0 + col[B + 2] * a1 + col[C + 2] * a2 + col[D + 2] * a3) * (1 - f) + hb * f
            const top = Math.max(0, Math.ceil(ys)), span = yb - ys; if (first) { pr = r; pg = gg; pb = b; first = false }
            for (let y = Math.min(h - 1, Math.ceil(yb) - 1); y >= top; y--) { const m = clamp((yb - y) / span), n = (y * w + i) * 4; o[n] = pr + (r - pr) * m; o[n + 1] = pg + (gg - pg) * m; o[n + 2] = pb + (b - pb) * m }
            if (top > 0) { const cov = top - ys, n = ((top - 1) * w + i) * 4; o[n] = o[n] * (1 - cov) + r * cov; o[n + 1] = o[n + 1] * (1 - cov) + gg * cov; o[n + 2] = o[n + 2] * (1 - cov) + b * cov } // soft edge
            yb = ys; pr = r; pg = gg; pb = b
          }
        }
        z += dz; dz = Math.max(mpp * .3, z * .0026)
      }
    }
    x2.putImageData(id, 0, 0); c.save(); c.globalAlpha *= a; c.imageSmoothingEnabled = true; c.imageSmoothingQuality = 'high'; c.drawImage(cv, 0, 0, W, H); c.restore()
    return (lon, lat, up = 0) => { const [X, Y] = this.xy(lon, lat), ex2 = (X - px) * mpp, ny = -(Y - py) * mpp, d = ex2 * sn + ny * cs, s = ex2 * cs - ny * sn, hh = this.height(X, Y) + up; if (d < near) return { x: -999, y: -999, seen: false, d }
      const x = (s / d * F + w / 2) / q, y = (hor + (cam - hh * ex) * F / d) / q; let seen = true; for (let i = 1; i < 60; i++) { const f = i / 60, H1 = this.height(lerp(px, X, f), lerp(py, Y, f)) * ex, line = lerp(cam, (hh + 60) * ex, f); if (H1 > line + 30 + d * .0022) { seen = false; break } } return { x, y, seen, d } }
  }
}
