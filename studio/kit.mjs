#!/usr/bin/env node
// Writes the copy-and-paste upload sheet for a finished video:  node kit.mjs <episode>  ->  ../videos/<episode>/upload.md
import { ROOT } from './lib/engine.mjs'
import { readFileSync, writeFileSync, existsSync } from 'node:fs'
import path from 'node:path'
const slug = process.argv[2]; if (!slug) { console.log('Usage: node kit.mjs <episode>'); process.exit(1) }
const m = (await import(path.join(ROOT, 'episodes', slug, 'meta.mjs'))).default, ch = path.join(ROOT, 'build', slug, 'chapters.txt'), chapters = existsSync(ch) ? readFileSync(ch, 'utf8').trim() : ''
const desc = [m.intro.trim(), chapters && 'CHAPTERS\n' + chapters, m.about && 'HOW THIS WAS MADE\n' + m.about.trim(), m.sources && 'SOURCES\n' + m.sources.map(([n, u]) => `${n}: ${u}`).join('\n'), m.credits && 'CREDITS\n' + m.credits.trim(), m.hashtags].filter(Boolean).join('\n\n')
const warn = []; for (const t of m.titles) if (t.length > 100) warn.push(`Title over 100 characters: ${t}`); if (desc.length > 5000) warn.push(`Description is ${desc.length} characters; the limit is 5,000`); if ((m.tags || []).join(',').length > 480) warn.push('Tags are close to or over the 500-character limit'); const ct = chapters.split('\n').filter(Boolean).map(l => l.split(' ')[0].split(':').reduce((a, b) => a * 60 + +b, 0)); if (ct.length && (ct[0] !== 0 || ct.length < 3 || ct.some((t, i) => i && t - ct[i - 1] < 10))) warn.push('Chapters need to start at 0:00, number at least 3 and last at least 10 seconds each')
writeFileSync(path.join(ROOT, '../videos', slug, 'upload.md'), `# Upload sheet: ${m.titles[0]}

## Title
\`\`\`text
${m.titles[0]}
\`\`\`
${m.titles.length > 1 ? `Backups to test if clicks are weak:\n${m.titles.slice(1).map(t => `- ${t}`).join('\n')}\n` : ''}
## Description
\`\`\`text
${desc}
\`\`\`

## Tags
\`\`\`text
${(m.tags || []).join(', ')}
\`\`\`

## Pinned comment
\`\`\`text
${m.pinned}
\`\`\`

## Settings
${m.settings.map(s => `- ${s}`).join('\n')}
`)
console.log(`videos/${slug}/upload.md  (description ${desc.length}/5000 characters)`); warn.forEach(w => console.log('CHECK: ' + w))
