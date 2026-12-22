// Music sections and sound effects. Refs are the {markers} in script.mjs.
const run = (at, n, step, name, gain = 0) => Array.from({ length: n }, (_, i) => [`${at}+${(i * step).toFixed(2)}`, name, gain])
export const MUSIC = [
  ['hook', 'wonder', 0], ['hook', 'tension', -1, 'ice-1.1'], ['hook', 'curious', 0, 'line1'], ['moment', 'wonder', 0], ['oval', 'curious', 0], ['oval', 'silence', 0, 'that-1.2'], ['circle', 'calm', 0], ['circle', 'curious', 0, 'off-.4'],
  ['tilt', 'drive', 0], ['whisper', 'calm', -1], ['whisper', 'tension', 0, 'shout-.3'], ['whisper', 'curious', 0, 'line1'], ['planet', 'tension', -1], ['planet', 'silence', 0, 'no-.4'], ['planet', 'drive', -1, 'july-.6'],
  ['water', 'calm', 0], ['water', 'wonder', 0, 'line1'], ['mars', 'tension', 0], ['mars', 'calm', -1, 'rover-1.6'], ['speed', 'drive', 0], ['speed', 'curious', 0, 'dawdle-1.4'], ['sunset', 'curious', 0], ['sunset', 'wonder', 0, 'line1+3.6'],
  ['drift', 'curious', 0], ['drift', 'wonder', 1, 'line1'], ['sahara', 'drive', 0], ['sahara', 'wonder', 1, 'turned-.8'], ['chad', 'wonder', 0], ['people', 'calm', 0], ['people', 'wonder', 0, 'line1'], ['dry', 'tension', -1], ['dry', 'curious', 0, 'line1'],
  ['again', 'drive', -1], ['again', 'wonder', 0, 'line1'], ['close', 'calm', 0], ['close', 'wonder', 0, 'hand-1.4'], ['close', 'curious', 0, 'line2'], ['close', 'wonder', 0, 'here-.8'],
]
export const SFX = {
  hook: [['close-.6', 'swish', -2], ['five-.2', 'draw', -2], ['ice-1.1', 'whoosh', -1], ...run('ice-.5', 6, .62, 'swish', -5), ['line1+.1', 'whoosh', -3], ['win-.4', 'whoosh', -3], ['win-.2', 'draw', -3], ['green-2.2', 'riser', -5], ['green-.2', 'impact', -4]],
  moment: [['when-.5', 'pop', -2], ['ny-.4', 'pop', -2], ['dist-.2', 'draw', -3], ['dist+3.4', 'whoosh', -2], ['spot-.1', 'chime', -2]],
  oval: [['pict-3', 'draw', -1], ['pict+.9', 'pop', -4], ['pict+2.1', 'pop', -4], ...run('grad+1.6', 8, .24, 'tick', -5), ...run('n21-.2', 7, .15, 'tick', -2), ['n21+.9', 'impact', -6]],
  circle: [['real-.6', 'whoosh', -1], ['metre-.2', 'draw', -3], ['metre+1.7', 'pop', -4], ['paper-.5', 'swish', -3], ['off-.4', 'swish', -4], ['off+.7', 'draw', -4], ['sev-.1', 'chime', -4]],
  tilt: [['tilt-.2', 'draw', -2], ['pew-.3', 'pop', -3], ['line1-.2', 'whoosh', -4], ['lean+3', 'swish', -3], ['a63-.1', 'chime', -5], ['a17-.1', 'chime', -6], ['smear-1.3', 'whoosh', -4], ['half-1.4', 'draw', -4], ['half-.5', 'draw', -4], ['mult-.1', 'impact', -4]],
  whisper: [['add-.1', 'tick', -8], ['shout-.15', 'impact', 1], ['line1+.6', 'swish', -4], ['eq-.2', 'draw', -4], ['only-.6', 'pop', -5], ['dec-.2', 'chime', -5]],
  planet: [['whole-.6', 'swish', -4], ['no-.1', 'impact', 0], ['july-.4', 'whoosh', -3], ['num-1', 'pop', -3], ['jan-.9', 'whoosh', -5], ['jan-.7', 'pop', -3]],
  water: [['under-.3', 'whoosh', -4], ['land-.7', 'pop', -3], ['sea-1.3', 'pop', -3], ['line1+.4', 'whoosh', -5], ['wet-.1', 'chime', -5], ...run('later-2.6', 12, .21, 'tick', -5), ['later', 'chime', -2]],
  mars: [['mars-.3', 'impact', -4], ['m45-.5', 'draw', -4], ['m45+.8', 'pop', -5], ['dust-.2', 'whoosh', -4], ['cover-.4', 'riser', -6], ['cover+.4', 'impact', -5]],
  speed: [['fast-1', 'whoosh', -1], ['v30-.4', 'pop', -3], ['v29-1.8', 'whoosh', -3], ['v29-.8', 'pop', -4], ['d89-1.6', 'draw', -4], ['d94-1', 'draw', -4], ['gift-.5', 'chime', -3], ['south-3', 'swish', -4]],
  sunset: [['before-.4', 'draw', -3], ['ny8-.2', 'pop', -3], ['ny8+1', 'pop', -5], ['t13-1.6', 'pop', -4], ['t13-.3', 'chime', -4], ['morn-1.4', 'whoosh', -4], ['morn-.8', 'draw', -4], ...run('s30-3.2', 8, .4, 'tick', -6), ['s30-.1', 'chime', -2], ['quarter-1.9', 'draw', -4], ['quarter-.2', 'pop', -3]],
  drift: [['y58+.1', 'tick', -4], ['y1246-2.4', 'whoosh', -4], ['y1246-.4', 'chime', -4], ['aut-3', 'whoosh', -4], ['june-2.6', 'riser', -5], ['june-.2', 'chime', -2], ['line1+1.4', 'whoosh', -4], ['both-.2', 'impact', 0]],
  sahara: [['sah+.2', 'pop', -4], ['pull', 'whoosh', -2], ['pull+2.2', 'whoosh', -4], ['turned-2.4', 'riser', -3], ['turned-.4', 'impact', -1], ['turned+1', 'pop', -7], ['trees-.1', 'pop', -7], ['rivers-.1', 'pop', -7], ['rivers+.7', 'pop', -7]],
  chad: [['then-.6', 'whoosh', -1], ['germany-.5', 'draw', -3], ['deep-.7', 'whoosh', -4]],
  people: [['fish-.1', 'swish', -2], ['gob-.1', 'chime', -4], ['gob+1.6', 'whoosh', -5], ['girl-1', 'swish', -6], ['cave-.6', 'draw', -5]],
  dry: [['oct-2', 'whoosh', -4], ['back-.2', 'whoosh', -5], ['sand-.6', 'whoosh', -1], ['croc-.3', 'chime', -3]],
  again: [...run('n230-1.6', 16, .23, 'tick', -7), ['n230+2.2', 'chime', -4], ['beat-1.6', 'whoosh', -3], ['beat-.2', 'draw', -4], ['back2-1', 'whoosh', -4], ['rounder-1', 'draw', -3], ['not-.4', 'pop', -5], ['not', 'pop', -5], ['not+.3', 'pop', -5], ['us-1', 'impact', -4]],
  close: [['big-1.1', 'swish', -4], ['big+2.8', 'pop', -4], ['dont-1.4', 'impact', -6], ['hand-1.4', 'whoosh', -5], ['sliding-.8', 'whoosh', -5], ['paints-2.6', 'whoosh', -4], ['paints-.4', 'chime', -4], ['line2-.2', 'whoosh', -4], ['line-.9', 'draw', -2], ['here-1.1', 'swish', -4]],
}
