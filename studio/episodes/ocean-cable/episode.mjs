import { LINES } from './script.mjs'
import * as S from '../../lib/story.mjs'
import { Fly } from '../../lib/fly.mjs'
import { Globe } from '../../lib/map.mjs'
import { depths } from '../../lib/undersea.mjs'
import { R } from './sets.mjs'
import * as A1 from './scenes1.mjs'
import * as A2 from './scenes2.mjs'
import * as A3 from './scenes3.mjs'
import { MUSIC, SFX } from './cues.mjs'
const DRAW = { ...A1, network: A1.net, ...A2, ...A3 }
// id: [chapter, how it enters, extra timing]
const PLAN = { hook: ['One flicker of light'], dive: [, 'push', { enterDur: .6, lead: .15 }], send: ['You press send', 'fade'], network: ['The cables under everything', 'fade'], shelf: ['What really breaks the internet', 'cut', { lead: .6 }], armour: [, 'fade'], edge: ['The edge of America', 'fade', { lead: .6 }], quake: ['The 13-hour earthquake', 'fade'], plain: ['Five kilometres down', 'fade', { lead: .9 }], hose: [, 'fade'], inside: ['Inside the cable', 'fade'], amp: ['Why the light never runs out', 'fade'], lay: ['How you lay a cable', 'fade'], queen: ['The first message, 1858', 'fade', { tail: .9 }], growth: [, 'fade'], ridge: ['The hidden mountains', 'fade', { lead: 1 }], sats: ['Why not satellites?', 'fade'], tonga: ['When you only have one', 'fade'], repair: ['How to mend it', 'fade'], hook1866: [, 'fade'], choke: ['Who owns the ocean floor', 'fade'], why: ['Why you never notice', 'fade'], climb: ['The climb to Spain', 'fade', { lead: .8 }], arrive: ['"I am now"', 'fade'], back: [, 'cut'], outro: ['A ship with a hook', 'fade', { tail: 8 }] }
export default {
  title: 'How a flicker of light crosses the ocean', voice: 'am_michael:0.75+af_heart:0.25', pause: .3, key: 57, seed: 11, crf: 21, grain: .03, music: MUSIC,
  setup: async () => { const fly = await Fly.load('atlantic'); return { fly, prof: depths(fly, R), terr: await S.loadTerrain(['world_floor', 'atlantic', 'tonga', 'redsea', 'baltic', 'world_paper']), floorGlobe: await Globe.fromTerrain('world_floor'), nightGlobe: await Globe.fromTerrain('world_night') } },
  scenes: Object.entries(LINES).map(([id, lines]) => { const [chapter, enter, x = {}] = PLAN[id] || []; return { id, chapter, enter, lines, ...x, sfx: SFX[id], draw: DRAW[id] } }),
}
