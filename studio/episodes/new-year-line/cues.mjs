// Music sections and sound effects. Refs are the {markers} in script.mjs.
const run = (at, n, step, name, gain = 0) => Array.from({ length: n }, (_, i) => [`${at}+${(i * step).toFixed(2)}`, name, gain])
export const MUSIC = [
  ['hook', 'curious', 0], ['hook', 'tension', -1, 'h25-1.2'], ['three', 'curious', 0], ['law', 'calm', 0], ['law', 'drive', -1, 'what-1.6'], ['kiri', 'wonder', 0], ['kiri', 'curious', 0, 'haw-1.5'], ['walk', 'curious', 0], ['magellan', 'wonder', 0], ['line', 'tension', -1], ['line', 'curious', 0, 'didnt'], ['kiri95', 'curious', 0], ['kiri95', 'drive', -1, 'skip-.6'], ['samoa', 'drive', -1], ['samoa', 'calm', 0, 'amsam-1.2'],
  ['diomede', 'wonder', 0], ['wave', 'drive', 0], ['japan', 'drive', 0], ['china', 'tension', 0], ['china', 'calm', 0, 'disagrees-.8'], ['manila', 'curious', 0], ['thailand', 'drive', -1], ['nepal', 'curious', 0], ['nepal', 'silence', 0, 'nothing-.5'], ['india', 'wonder', 1], ['iran', 'calm', 0], ['ethiopia', 'curious', 0], ['why', 'calm', 0], ['london', 'drive', -1], ['americas', 'drive', 0], ['last', 'calm', 1], ['last', 'wonder', 0, 'baker-1'], ['close', 'calm', 1], ['close', 'wonder', 1, 'sky-1.4'],
]
export const SFX = {
  hook: [['y27-.35', 'swish'], ['eth', 'impact', -4], ['nep', 'impact', -4], ['ira', 'impact', -4], ['h25-1.3', 'whoosh', -5]],
  three: [['three-1', 'draw', -2], ['dec-.2', 'pop'], ['jan-.2', 'pop'], ['thirty-.2', 'pop']],
  law: [[3.5, 'pop', -2], [4.7, 'pop', -2], [5.9, 'pop', -2], ['none', 'tick', 3], ['none+.16', 'tick', 3], ['none+.32', 'tick', 3], ['nobody-1', 'draw'], ['moving-.1', 'swish'], ['moving+.6', 'swish', -3]],
  kiri: [['here+.3', 'chime'], ['here+.6', 'impact', -9], ['here+1.0', 'pop', -5], ['xmas-.2', 'swish', -5], ['pop', 'draw', -2], ['haw-.4', 'draw', -3], ['same+1.6', 'pop'], ['same+2.4', 'pop']],
  walk: [['walk', 'draw', 1], ['six', 'tick'], ['all', 'draw'], ['all+2.4', 'chime', -4]],
  magellan: [[1.2, 'whoosh', -8], ['wed-.2', 'pop'], ['thu-.2', 'pop'], ['lost', 'impact', -8]],
  line: [['tomorrow-1.4', 'draw'], ['zero-.3', 'draw'], ['didnt', 'impact', -4], ['ghost-4.2', 'pop', -3], ['ghost-3.8', 'pop', -3], ['ghost', 'whoosh', -5], ['picks-1.2', 'swish', -3]],
  kiri95: [['through-.3', 'draw', -2], ['still-1.2', 'swish', -5], ...run('four', 4, .16, 'tick', 2), ['fri-.3', 'pop'], ['sun-.5', 'draw'], ['sun-.2', 'pop'], ['bulge-.7', 'whoosh', -3], ['bulge+.4', 'impact', -8]],
  samoa: [['samoa-.2', 'pop', -4], ['july-1.6', 'whoosh', -5], ['july-.4', 'pop'], ['july+.5', 'pop'], ['back-.2', 'whoosh', -4], ['thu2-.3', 'pop'], ['sat-.2', 'pop'], ['never', 'impact', -3], ['amsam+1', 'draw']],
  diomede: [['two-1.1', 'whoosh', -8], ['between-.5', 'draw'], ['h21-.5', 'tick'], ['names-.1', 'pop', -4], ['names+.9', 'pop', -4], ['freeze-.7', 'chime', -6]],
  wave: [['move', 'chime', -2], ['fiji', 'chime', -3], ['aus+.3', 'chime', -3], ['aus+1.5', 'chime', -6], ['aus+2', 'chime', -6], ['aus+2.7', 'chime', -6], ['eucla', 'pop', -3], ['n37-1.5', 'draw'], ['n37', 'impact', -7]],
  japan: [['jp+.5', 'chime', -1], ['jp+.7', 'impact', -9], ['reiwa-2.6', 'pop'], ['reiwa', 'impact', -4]],
  china: [['cn+1', 'draw'], ['one', 'pop', -3], ['bn-2.4', 'riser', -8], ['bn-.55', 'impact', -1], ['disagrees-.6', 'swish', -5], ['nine-1.6', 'draw', -4], ['nine', 'pop', -4]],
  manila: [['noeve-.6', 'swish'], ['noeve+.2', 'whoosh', -6], ['d30', 'pop', -3], ['d1-.2', 'chime', -3]],
  thailand: [['th+.7', 'chime', -1], ['y2570', 'impact', -4], ['months-5.2', 'draw'], ['months-1.5', 'swish', -2], ['months-1.2', 'swish', -4], ['months-.9', 'swish', -6]],
  nepal: [['tiny', 'pop', -4], ['m15', 'tick'], ['m15+.2', 'tick'], ['nothing-1.5', 'chime', -4], ...run('nothing+.05', 1, .35, 'tick', 2), ['nothing+.4', 'tick', 2], ['nothing+.75', 'tick', 2]],
  india: [['india-1.4', 'riser', -9], ['india+.3', 'impact', -2], ['india+.3', 'chime'], ['half-.1', 'draw'], ['half+.9', 'pop', -3], ['still2-.4', 'pop']],
  iran: [['iran+.6', 'chime', -2], ['y1405', 'impact', -4], ['second-2.6', 'whoosh', -7], ['five', 'chime', -2]],
  ethiopia: [['eth2-.4', 'chime', -2], ['six-.3', 'swish'], ['thirteen-1.1', 'draw'], ['y2019', 'impact', -4], ['sept', 'pop', -5]],
  why: [[.4, 'pop'], ['why-.4', 'pop'], ['dio-1.2', 'draw', 2], ['ours-1.2', 'draw'], ['ours-.2', 'pop'], ['sum', 'pop'], ['wrong', 'swish'], ['over-.4', 'chime', -5]],
  london: [['ldn+.5', 'chime'], ['ldn+.7', 'impact', -8], ['early-1.9', 'pop'], ['early-.9', 'pop'], ['early+3.4', 'pop'], ['early+5.1', 'pop'], ['m25+.2', 'draw', -2], ['nine2-1.2', 'draw'], ['nine2-.2', 'draw']],
  americas: [['br', 'chime', -3], ['ny-1.4', 'riser', -8], ['ny+.3', 'impact', -3], ['ny+.3', 'chime', -2], ['already+1.7', 'chime', -5], ['already+2.8', 'chime', -5], ['hw', 'chime', -3]],
  last: [['as+.2', 'chime', -2], ['lastones', 'impact', -8], ['over-4.4', 'pop'], ['over-.6', 'pop'], ['baker-1', 'whoosh', -6], ['empty+2.4', 'chime', -8]],
  close: [['hours', 'impact', -7], ['not-1.2', 'pop', -4], ['not-.94', 'pop', -4], ['not-.68', 'pop', -4], ['not-.42', 'pop', -4], ['not-.16', 'pop', -4], ['not+.1', 'pop', -4], ['not+.36', 'pop', -4], ['not+.62', 'pop', -4], ['not+.88', 'pop', -4], ['not+1.14', 'pop', -4], ['agreed', 'chime', -6], ['most', 'pop', -6], ['sky-1.4', 'whoosh', -4], ['close', 'chime', -4], ['cold-.9', 'impact', -8], ['sub', 'pop', -3]],
}
