import { LINES } from './script.mjs'
import * as S from '../../lib/story.mjs'
import { Globe } from '../../lib/map.mjs'
import * as D from './scenes.mjs'
import { MUSIC, SFX } from './cues.mjs'
// id: [chapter, how it enters, extra timing]
const PLAN = { hook: ['It won\'t be 2027 everywhere'], three: ['Three dates at once', 'fade'], law: ['Who decides?', 'fade'], kiri: ['The first midnight', 'fade', { lead: .5 }], walk: ['Why a day goes missing', 'fade'], magellan: [, 'fade'], line: ['The line nobody drew', 'fade'], kiri95: ['The country that was split in two', 'fade'], samoa: ['The day Samoa deleted', 'fade'], diomede: ['Tomorrow Island', 'fade'], wave: ['Thirty-seven midnights', 'fade', { lead: .5 }], japan: [, 'fade'], china: ['The biggest midnight', 'fade'], manila: [, 'fade'], thailand: ['Thailand: 2570', 'fade'], nepal: ['Nepal: 2083', 'fade'], india: ['Half of humanity', 'fade'], iran: ['Iran: 1405', 'fade'], ethiopia: ['Ethiopia: 2019', 'fade'], why: ['Why is it 2027 at all?', 'fade'], london: ['When New Year was in March', 'fade'], americas: ['The Americas', 'fade'], last: ['The last people in 2026', 'fade'], close: ['Something we agreed on', 'fade', { tail: 9 }] }
export default {
  title: 'It\'s not 2027 everywhere', voice: 'am_michael:0.75+af_heart:0.25', pause: .3, key: 60, seed: 23, crf: 21, grain: .03, music: MUSIC, flags: ['ki', 'ws', 'as', 'jp', 'cn', 'th', 'np', 'in', 'ir', 'et', 'gb', 'ru', 'us'],
  setup: async () => ({ terr: await S.loadTerrain(['world_paper']), globe: await Globe.fromTerrain('world_paper') }),
  scenes: Object.entries(LINES).map(([id, lines]) => { const [chapter, enter, x = {}] = PLAN[id] || []; return { id, chapter, enter, lines, ...x, sfx: SFX[id], draw: D[id] || ((c, k) => D.blank(c, k)) } }),
}
