import path from 'node:path'
import { ROOT } from '../../lib/engine.mjs'
import { LINES } from './script.mjs'
import * as S from '../../lib/story.mjs'
import { Globe } from '../../lib/map.mjs'
import { Fly } from '../../lib/fly.mjs'
import { loadLake } from './sahara.mjs'
import { MUSIC, SFX } from './cues.mjs'
import * as D1 from './scenes.mjs'
import * as D2 from './scenes2.mjs'
import * as D3 from './scenes3.mjs'
const D = { ...D1, ...D2, ...D3 }
const PLAN = { hook: ['Closest to the Sun, and freezing'], moment: ['The exact moment'], oval: ['The wrong picture'], circle: ['The real orbit'], tilt: ['The tilt'], whisper: ['The whisper and the shout'], planet: ['Earth is hottest when it\'s farthest'], water: ['Land and water'], mars: ['Where distance wins: Mars'], speed: ['The orbit steals days from winter'], sunset: ['Your sunset is moving'], drift: ['When the closest pass came in June'], sahara: ['The Sahara turns green'], chad: ['A lake the size of Germany'], people: ['The people of the green Sahara'], dry: ['The sand comes back'], again: ['Will it happen again?'], close: ['Look up (but not at the Sun)', 'fade', { tail: 9 }] }
export default {
  title: 'Closest to the Sun, and freezing', voice: 'am_michael:0.75+af_heart:0.25', pause: .3, key: 62, seed: 41, crf: 21, grain: .035, music: MUSIC,
  setup: async () => { await loadLake(); return { terr: await S.loadTerrain(['sahara', 'sahara_green', 'chad']), globe: await Globe.fromTerrain('world'), mars: await Globe.load(path.join(ROOT, 'data/mars.jpg')), dust: await Globe.load(path.join(ROOT, 'data/mars_dust.jpg')), fly: await Fly.load('sahara'), flyg: await Fly.load('sahara_green') } },
  scenes: Object.entries(LINES).map(([id, lines]) => { const [chapter, enter, x = {}] = PLAN[id] || []; return { id, chapter, enter: enter || 'fade', lines, ...x, sfx: SFX[id], draw: D[id] || ((c, k) => { c.fillStyle = '#140b2c'; c.fillRect(0, 0, 1920, 1080) }) } }),
}
