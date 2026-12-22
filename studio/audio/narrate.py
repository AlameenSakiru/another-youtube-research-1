"""Turn an episode's narration lines into one voice track plus exact timings.

Input : build/<slug>/narration.json   (written by render.mjs from the episode file)
Output: build/<slug>/voice.wav        48 kHz mono narration
        build/<slug>/timeline.json    start/end of every scene, line, word and {marker}

Use your own voice instead of the generated one: record each line and save it as
episodes/<slug>/voice/<scene>-<line>.wav (for example hook-0.wav). Any line that has
a recording uses it; the rest fall back to the generated voice.
"""
import hashlib, json, os, re, sys
from concurrent.futures import ThreadPoolExecutor
from pathlib import Path

import numpy as np
import soundfile as sf
from scipy.signal import butter, resample_poly, sosfilt, sosfiltfilt

SR = 48000
ROOT = Path(__file__).resolve().parent.parent
MODELS = Path(os.environ.get("KOKORO_DIR", ROOT / "models"))
CACHE = ROOT / "build" / "_voicecache"
TOKEN = re.compile(r"\{([a-z0-9_]+)\}|\[([^|\]]+)\|([^\]]+)\]([^\s\w{\[]*)|([^\s{\[]+)", re.I)


ONES = "zero one two three four five six seven eight nine ten eleven twelve thirteen fourteen fifteen sixteen seventeen eighteen nineteen".split()
TENS = "_ _ twenty thirty forty fifty sixty seventy eighty ninety".split()


def two(n):
    return ONES[n] if n < 20 else TENS[n // 10] + ("-" + ONES[n % 10] if n % 10 else "")


def say_year(word):
    """A bare year is said the way people say it: 1929 -> nineteen twenty-nine, 2024 -> twenty twenty-four."""
    m = re.fullmatch(r"(\W*)(1[1-9]\d\d|20\d\d)((?:'s)?\W*)", word)
    if not m:
        return word
    a, b = divmod(int(m.group(2)), 100)
    if a == 20 and b < 10:
        y = "two thousand" + (f" and {ONES[b]}" if b else "")
    else:
        y = two(a) + (" hundred" if b == 0 else f" oh {ONES[b]}" if b < 10 else f" {two(b)}")
    return m.group(1) + y + m.group(3)


def parse(text):
    """Script line -> what the voice says, plus the words shown in captions.

    {name}        marks a moment the animation can react to (the next word)
    [400|four hundred]   captions show 400, the voice says "four hundred"
    """
    spoken, tokens, marks = [], [], {}
    for m in TOKEN.finditer(text):
        if m.group(1):
            marks[m.group(1)] = len(tokens)
            continue
        shown, said = (m.group(2) + m.group(4), m.group(3) + m.group(4)) if m.group(2) else (m.group(5), say_year(m.group(5)))
        spoken.append(said)
        tokens.append({"w": shown, "said": said})
    return " ".join(spoken), tokens, marks


def load_lexicon(slug):
    lex = {}
    for p in (ROOT / "audio" / "lexicon.json", ROOT / "episodes" / slug / "lexicon.json"):
        if p.exists():
            lex.update(json.loads(p.read_text()))
    return lex


def apply_lexicon(text, lex):
    for word, say in lex.items():
        text = re.sub(rf"\b{re.escape(word)}\b", say, text)
    return text


def trim(a, sr, thresh=0.012, pad=0.03):
    idx = np.where(np.abs(a) > thresh)[0]
    if len(idx) == 0:
        return a
    s, e = max(0, idx[0] - int(pad * sr)), min(len(a), idx[-1] + int(pad * 2 * sr))
    return a[s:e]


def pauses(a, sr, min_len=0.11, thresh_db=-38):
    """Middle points of silent gaps inside a line, used to anchor word timing."""
    hop = int(0.01 * sr)
    n = len(a) // hop
    rms = np.sqrt(np.mean(a[: n * hop].reshape(n, hop) ** 2, axis=1) + 1e-12)
    ref = np.percentile(rms, 95)
    quiet = 20 * np.log10(rms / ref + 1e-9) < thresh_db + 10
    gaps, i = [], 0
    while i < n:
        if quiet[i]:
            j = i
            while j < n and quiet[j]:
                j += 1
            if (j - i) * 0.01 >= min_len and i > 3 and j < n - 3:
                gaps.append((i * 0.01, j * 0.01))
            i = j
        else:
            i += 1
    return gaps


def weight(word):
    """Rough spoken length of a word: letters, with digits counting for more."""
    w = re.sub(r"[^\w]", "", word)
    return 1.6 + sum(3.2 if c.isdigit() else 1 for c in w)


def time_words(text, dur, gaps):
    """Give every word a start/end. Commas and full stops are pinned to real pauses."""
    words = [(m.group(0), m.start()) for m in re.finditer(r"\S+", text)]
    breaks = [i for i, (w, _) in enumerate(words[:-1]) if re.search(r"[,.;:?!\u2014]$|^\u2014$", w)]
    chunks, anchors = [], []
    if gaps and breaks:
        total = sum(weight(w) for w, _ in words)
        used = set()
        for b in breaks:                       # match each punctuation break to the closest real pause
            frac = sum(weight(w) for w, _ in words[: b + 1]) / total * dur
            best = min((g for g in gaps if g not in used), key=lambda g: abs((g[0] + g[1]) / 2 - frac), default=None)
            if best and abs((best[0] + best[1]) / 2 - frac) < max(0.9, 0.18 * dur) and (not anchors or best[0] > anchors[-1][1][1]):
                anchors.append((b, best)); used.add(best)
    start_i, start_t = 0, 0.0
    for b, g in anchors + [(len(words) - 1, (dur, dur))]:
        chunks.append((start_i, b + 1, start_t, g[0])); start_i, start_t = b + 1, g[1]
    timed = []
    for i0, i1, t0, t1 in chunks:
        ws = [weight(words[i][0]) for i in range(i0, i1)]
        acc, tot = 0.0, sum(ws) or 1
        for i, wv in zip(range(i0, i1), ws):
            s = t0 + (t1 - t0) * acc / tot
            acc += wv
            timed.append({"w": words[i][0], "c": words[i][1], "s": s, "e": t0 + (t1 - t0) * acc / tot})
    return timed


IPA = {"tʃ": "CH", "dʒ": "JH", "eɪ": "EY", "aɪ": "AY", "ɔɪ": "OY", "aʊ": "AW", "oʊ": "OW", "əʊ": "OW", "ɜː": "ER", "iː": "IY", "uː": "UW", "ɑː": "AA", "ɔː": "AO",
       "A": "EY", "I": "AY", "W": "AW", "O": "OW", "Y": "OY", "ʤ": "JH", "ʧ": "CH", "ɚ": "ER", "ɝ": "ER", "ɜ": "ER", "i": "IY", "u": "UW", "ɑ": "AA", "ɔ": "AO", "ɒ": "AA", "æ": "AE", "a": "AA",
       "ʌ": "AH", "ə": "AH", "ᵊ": "AH", "ɐ": "AH", "ɛ": "EH", "e": "EY", "ɪ": "IH", "ᵻ": "IH", "ʊ": "UH", "o": "OW", "p": "P", "b": "B", "t": "T", "ɾ": "D", "d": "D", "k": "K", "ɡ": "G", "g": "G",
       "f": "F", "v": "V", "θ": "TH", "ð": "DH", "s": "S", "z": "Z", "ʃ": "SH", "ʒ": "ZH", "h": "HH", "x": "K", "m": "M", "n": "N", "ŋ": "NG", "l": "L", "ɫ": "L", "r": "R", "ɹ": "R", "j": "Y", "w": "W"}


class Aligner:
    """Finds exactly when each word is spoken, using a small offline speech model."""

    def __init__(self):
        from pocketsphinx import Decoder
        self.d = Decoder(samprate=16000, loglevel="FATAL")
        from kokoro_onnx.tokenizer import Tokenizer
        self.tok = Tokenizer()

    def known(self, w):
        if w[0].isdigit():                          # numbers: use the pronunciation the voice itself uses, e.g. 2024 -> twenty twenty-four
            w, say = "num" + re.sub(r"\D", "x", w), w
        else:
            say = w
        if self.d.lookup_word(w) is None:
            ipa, out, i = self.tok.phonemize(say, "en-us"), [], 0
            while i < len(ipa):
                hit = ipa[i:i + 2] if ipa[i:i + 2] in IPA else ipa[i]
                if hit in IPA: out.append(IPA[hit])
                i += len(hit)
            self.d.add_word(w, " ".join(out) or "AH", True)
        return w

    def __call__(self, a, tokens):
        pieces = [re.findall(r"[a-z]+(?:'[a-z]+)?|\d+(?:[.,:]\d+)*", t["said"].lower().replace("\u2019", "'")) for t in tokens]
        flat = [self.known(w) for ws in pieces for w in ws]
        pcm = resample_poly(np.pad(a, (0, int(.35 * SR))), 1, 3)  # the silence keeps a short last word from being dropped
        pcm = (np.clip(pcm / (np.max(np.abs(pcm)) + 1e-9) * .8, -1, 1) * 32767).astype(np.int16).tobytes()
        self.d.set_align_text(" ".join(flat)); self.d.start_utt(); self.d.process_raw(pcm, full_utt=True); self.d.end_utt()
        seg = [(g.start_frame / 100, (g.end_frame + 1) / 100) for g in self.d.seg() if g.word[0] not in "<[" and not g.word.startswith("++")]
        if len(seg) != len(flat):
            return None
        out, k = [], 0
        for t, ws in zip(tokens, pieces):
            if ws:
                out.append({"w": t["w"], "s": seg[k][0], "e": seg[k + len(ws) - 1][1]}); k += len(ws)
            else:
                e = out[-1]["e"] if out else 0.0
                out.append({"w": t["w"], "s": e, "e": e})
        return out


def polish(a):
    """Gentle broadcast chain: rumble cut, warmth, presence, soft compression."""
    a = sosfiltfilt(butter(2, 70, "highpass", fs=SR, output="sos"), a)
    low = sosfilt(butter(2, [120, 260], "bandpass", fs=SR, output="sos"), a)
    pres = sosfilt(butter(2, [2800, 5200], "bandpass", fs=SR, output="sos"), a)
    a = a + 0.10 * low + 0.14 * pres
    win = int(0.012 * SR)
    env = np.sqrt(np.convolve(a ** 2, np.ones(win) / win, "same") + 1e-9)
    thr = 0.11
    gain = np.where(env > thr, (thr / env) ** (1 - 1 / 2.4), 1.0)
    k = int(0.04 * SR)
    gain = np.convolve(gain, np.ones(k) / k, "same")
    a = a * gain
    return a / (np.max(np.abs(a)) + 1e-9) * 0.82


def main(slug):
    build = ROOT / "build" / slug
    spec = json.loads((build / "narration.json").read_text())
    CACHE.mkdir(parents=True, exist_ok=True)
    lex = load_lexicon(slug)
    jobs = []
    for sc in spec["scenes"]:
        for i, ln in enumerate(sc["lines"]):
            clean, tokens, marks = parse(ln["text"])
            voice, speed = ln.get("voice", spec["voice"]), ln.get("speed", spec["speed"])
            spoken = apply_lexicon(clean, lex)
            key = hashlib.sha1(f"v1|{voice}|{speed}|{spoken}".encode()).hexdigest()[:20]
            jobs.append(dict(scene=sc["id"], i=i, clean=clean, tokens=tokens, marks=marks, voice=voice, speed=speed,
                             spoken=spoken, path=CACHE / f"{key}.wav",
                             own=ROOT / "episodes" / slug / "voice" / f"{sc['id']}-{i}.wav"))
    todo = [j for j in jobs if not j["own"].exists() and not j["path"].exists()]
    if todo:
        import onnxruntime as ort
        from kokoro_onnx import Kokoro
        workers = min(4, os.cpu_count() or 2, len(todo))
        opts = ort.SessionOptions()
        opts.intra_op_num_threads = max(1, (os.cpu_count() or 2) // workers)
        sess = ort.InferenceSession(str(MODELS / "kokoro-v1.0.onnx"), opts, providers=["CPUExecutionProvider"])
        kok = Kokoro.from_session(sess, str(MODELS / "voices-v1.0.bin"))

        def style(spec):
            """'am_michael' or a blend such as 'am_michael:0.6+bm_george:0.4'"""
            parts = [p.split(":") for p in spec.split("+")]
            ws = [float(p[1]) if len(p) > 1 else 1.0 for p in parts]
            return sum(np.asarray(kok.get_voice_style(p[0])) * w for p, w in zip(parts, ws)) / sum(ws)

        styles = {v: style(v).astype(np.float32) for v in {j["voice"] for j in todo}}  # read once, before the threads start

        def synth(j):
            lang = "en-gb" if j["voice"][0] == "b" else "en-us"
            a, sr = kok.create(j["spoken"], voice=styles[j["voice"]], speed=j["speed"], lang=lang)
            sf.write(j["path"], trim(a, sr), sr)

        with ThreadPoolExecutor(workers) as ex:
            list(ex.map(synth, todo))
    print(f"narration: {len(jobs)} lines, {len(todo)} newly generated")

    by = {(j["scene"], j["i"]): j for j in jobs}
    t, tracks, scenes, align, guessed = 0.0, [], [], Aligner(), 0
    for sc in spec["scenes"]:
        t0 = t
        t += sc.get("lead", 0.35)
        lines = []
        for i, ln in enumerate(sc["lines"]):
            j = by[(sc["id"], i)]
            a, sr = sf.read(j["own"] if j["own"].exists() else j["path"], dtype="float32")
            if a.ndim > 1:
                a = a.mean(axis=1)
            if j["own"].exists():
                a = trim(a, sr)
            if sr != SR:
                from math import gcd
                g = gcd(SR, sr); a = resample_poly(a, SR // g, sr // g)
            dur = len(a) / SR
            words = align(a, j["tokens"])
            if words is None:                       # rare: fall back to an estimate anchored on real pauses
                guessed += 1
                words = time_words(" ".join(k["w"].replace(" ", "_") for k in j["tokens"]), dur, pauses(a, SR))
                for w, k in zip(words, j["tokens"]): w["w"] = k["w"]
            for w in words:
                w["s"] += t; w["e"] += t
            marks = {}
            for name, k in j["marks"].items():
                marks[name] = words[k]["s"] if k < len(words) else t + dur
            lines.append({"text": " ".join(k["w"] for k in j["tokens"]), "s": t, "e": t + dur, "words": words, "marks": marks})
            tracks.append((t, a))
            t += dur + ln.get("pause", spec.get("pause", 0.28))
        t += sc.get("tail", 0.45)
        t = max(t, t0 + sc.get("min", 0))
        scenes.append({"id": sc["id"], "s": t0, "e": t, "lines": lines,
                       "marks": {k: v for l in lines for k, v in l["marks"].items()}})
    total = t + spec.get("outro", 0)
    if scenes:
        scenes[-1]["e"] = total
    mix = np.zeros(int(total * SR) + SR, dtype=np.float64)
    for s, a in tracks:
        k = int(s * SR); mix[k : k + len(a)] += a
    mix = polish(mix)[: int(total * SR)]
    sf.write(build / "voice.wav", mix.astype(np.float32), SR)
    nwords = sum(len(l["words"]) for s in scenes for l in s["lines"])
    (build / "timeline.json").write_text(json.dumps({"slug": slug, "dur": total, "scenes": scenes}))
    print(f"narration: {total/60:.2f} min, {nwords} words, {nwords/total*60:.0f} words/min overall" + (f", {guessed} lines timed by estimate" if guessed else ""))


if __name__ == "__main__":
    main(sys.argv[1])
