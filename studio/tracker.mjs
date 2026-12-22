#!/usr/bin/env node
// Copies the channel setup steps and every video's upload text into the launch tracker, so each can be pasted with one tap:  node tracker.mjs
import { ROOT } from './lib/engine.mjs'
import { readFileSync, writeFileSync, existsSync } from 'node:fs'
import path from 'node:path'
const JOBS = { f1: 'ocean-cable', f2: 'new-year-line', f3: 'closest-sun', s1: 'short-sharks', s2: 'short-samoa', s3: 'short-sahara' } // tracker job -> video folder; add new films here
// the few bits of markdown the sheets use, turned into safe HTML
const html1 = s => s.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/\[([^\]]+)\]\((https:[^)\s]+)\)/g, '<a href="$2">$1</a>').replace(/\*\*([^*]+)\*\*/g, '<b>$1</b>').replace(/\*([^*]+)\*/g, '<i>$1</i>').replace(/`([^`]+)`/g, '$1')
const page = path.join(ROOT, '../channel/tracker/index.html'), kits = {}
for (const [job, slug] of Object.entries(JOBS)) {
  const f = path.join(ROOT, '../videos', slug, 'upload.md'); if (!existsSync(f)) { console.log(`${slug}: no upload.md yet, skipped`); continue }
  const md = readFileSync(f, 'utf8'), part = h => (md.split(`\n## ${h}\n`)[1] || '').split('\n## ')[0], code = h => /```text\n([\s\S]*?)\n```/.exec(part(h))?.[1] || ''
  kits[job] = { parts: [['title', code('Title')], ['description', code('Description')], ['tags', code('Tags')], ['pinned comment', code('Pinned comment')]].filter(p => p[1]), list: 'Settings for this upload', items: part('Settings').split('\n').filter(l => l.startsWith('- ')).map(l => html1(l.slice(2))) }
}
kits.t2 = { parts: [['title', 'It Isn\'t 2027 Everywhere. Here\'s Where the Year Really Starts']] }
const setup = readFileSync(path.join(ROOT, '../channel/setup.md'), 'utf8'), box = h => new RegExp(`\\*\\*${h}[\\s\\S]*?\`\`\`text\\n([\\s\\S]*?)\\n\`\`\``).exec(setup)[1]
kits.setup = { parts: [['name', box('Name')], ['handle', box('Handle')], ['description', box('Description')], ['keywords', box('Channel keywords')]], list: 'The nine steps', ordered: true, items: [...setup.split('## Day-0 checklist')[1].split('\n## ')[0].matchAll(/^\d+\. (.*)$/gm)].map(m => html1(m[1])) }
const html = readFileSync(page, 'utf8'), re = /\/\*kits\*\/[\s\S]*?\/\*end kits\*\//; if (!re.test(html)) throw new Error('The tracker page has no place for the upload texts')
writeFileSync(page, html.replace(re, () => `/*kits*/${JSON.stringify(kits).replace(/</g, '\\u003c')}/*end kits*/`))
console.log(Object.entries(kits).map(([k, v]) => `${k}: ${[...v.parts.map(([a, b]) => `${a} ${b.length}`), v.items && `${v.items.length} ${v.ordered ? 'steps' : 'settings'}`].filter(Boolean).join(', ')}`).join('\n'))
