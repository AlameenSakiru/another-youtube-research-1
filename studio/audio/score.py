"""Compose original music and sound effects for an episode and mix them under the voice.

Everything here is synthesised from maths, so there is nothing for Content ID to claim.

Input : build/<slug>/voice.wav, timeline.json, cues.json (music sections + sound effects)
Output: build/<slug>/mix.wav   48 kHz stereo, about -14 LUFS, peaks under -1 dB
"""
import json, subprocess, sys, re
from pathlib import Path

import numpy as np
import soundfile as sf
from scipy.signal import butter, sosfilt, sosfiltfilt

SR = 48000
ROOT = Path(__file__).resolve().parent.parent
TAU = 2 * np.pi

# Chord progressions as semitone offsets from the key (four chords, each a stack of notes)
MOODS = {
    "wonder":  dict(bpm=76,  chords=[[0, 7, 11, 14, 16], [-3, 4, 7, 12, 14], [-7, 5, 9, 12, 16], [-5, 2, 7, 11, 14]], arp=.55, kick=0,   hat=0,   sub=.5,  bright=1.0),
    "curious": dict(bpm=92,  chords=[[0, 7, 10, 14, 15], [-4, 3, 8, 12, 15], [-2, 5, 10, 14, 17], [-5, 2, 7, 10, 14]], arp=.75, kick=.35, hat=.25, sub=.5,  bright=1.0),
    "tension": dict(bpm=84,  chords=[[0, 7, 12, 15, 19], [-4, 3, 8, 12, 19], [0, 7, 12, 14, 19], [-5, 2, 7, 11, 17]], arp=.35, kick=.55, hat=.12, sub=.85, bright=.7),
    "drive":   dict(bpm=104, chords=[[0, 7, 12, 15, 19], [-4, 3, 8, 12, 15], [-9, 3, 7, 10, 15], [-2, 5, 10, 14, 17]], arp=.85, kick=.7,  hat=.4,  sub=.7,  bright=1.1),
    "calm":    dict(bpm=62,  chords=[[0, 7, 11, 14, 19], [-7, 5, 9, 12, 16], [-3, 4, 7, 11, 14], [-7, 5, 7, 12, 16]], arp=.35, kick=0,   hat=0,   sub=.35, bright=.8),
}


def hz(semi, key):
    return 440 * 2 ** ((key + semi - 69) / 12)


def circ_reverb(x, seconds=3.0, mix=.35, seed=1, damp=3800):
    """Seamless (circular) reverb so loops join without a click."""
    n = x.shape[0]
    rng = np.random.default_rng(seed)
    m = min(n, int(seconds * SR))
    ir = rng.standard_normal((m, 2)) * np.exp(-np.linspace(0, 6.5, m))[:, None]
    ir = sosfilt(butter(1, damp, "lowpass", fs=SR, output="sos"), ir, axis=0)
    ir = sosfilt(butter(1, 160, "highpass", fs=SR, output="sos"), ir, axis=0)
    ir /= np.sqrt(np.sum(ir ** 2, axis=0))
    pad = np.zeros((n, 2)); pad[:m] = ir
    wet = np.fft.irfft(np.fft.rfft(x, axis=0) * np.fft.rfft(pad, axis=0), n=n, axis=0)
    return x * (1 - mix) + wet * mix


def add(buf, start, sig, pan=0.0, gain=1.0):
    """Add a mono signal at a sample offset, wrapping round the end of the loop."""
    n = buf.shape[0]
    l, r = np.cos((pan + 1) * np.pi / 4), np.sin((pan + 1) * np.pi / 4)
    idx = (start + np.arange(len(sig))) % n
    np.add.at(buf, (idx, 0), sig * gain * l)
    np.add.at(buf, (idx, 1), sig * gain * r)


def make_loop(mood, key, seed, bars_per_chord=2):
    m = MOODS[mood]
    rng = np.random.default_rng(seed)
    beat = 60 / m["bpm"]
    chord_len = int(beat * 4 * bars_per_chord * SR)
    n = chord_len * 4
    pad, plk, low, drm = (np.zeros((n, 2)) for _ in range(4))
    for ci, chord in enumerate(m["chords"]):
        # warm pad, each note three slightly detuned voices
        dur = chord_len + int(1.8 * SR)
        t = np.arange(dur) / SR
        env = np.minimum(1, t / 1.6) * np.minimum(1, (dur / SR - t) / 1.8)
        for ni, semi in enumerate(chord):
            f0 = hz(semi - (12 if ni == 0 else 0), key)
            for v in (-1, 0, 1):
                f = f0 * (1 + v * .0032 + rng.uniform(-.0006, .0006))
                sig = np.zeros(dur)
                for k in range(1, 6):
                    if f * k > 5200: break
                    sig += np.sin(TAU * f * k * t + rng.uniform(0, TAU)) / k ** (2.1 / m["bright"])
                sig *= env * (1 + .12 * np.sin(TAU * (.11 + .05 * ni) * t + ni))
                add(pad, ci * chord_len, sig, pan=v * .75, gain=.032 if ni else .05)
        # sub bass
        td = np.arange(chord_len) / SR
        fb = hz(chord[0] - 24, key)
        be = np.minimum(1, td / .05) * np.minimum(1, (chord_len / SR - td) / .25)
        add(low, ci * chord_len, np.sin(TAU * fb * td) * be, gain=.16 * m["sub"])
        # plucked figure with rests, never identical between seeds
        steps = 8 * bars_per_chord
        order = rng.permutation(len(chord) - 1) + 1
        for st in range(steps):
            if rng.random() > m["arp"]: continue
            semi = chord[order[st % len(order)]] + (12 if rng.random() < .45 else 0)
            f = hz(semi, key); L = int(1.5 * SR); tp = np.arange(L) / SR
            tone = np.sin(TAU * f * tp + 1.4 * np.exp(-tp * 9) * np.sin(TAU * 2 * f * tp)) * np.exp(-tp * 3.4)
            tone[:120] *= np.linspace(0, 1, 120)
            s0 = ci * chord_len + int(st * beat / 2 * SR)
            g = .055 * rng.uniform(.55, 1)
            pn = rng.uniform(-.6, .6)
            add(plk, s0, tone, pn, g); add(plk, s0 + int(beat * .75 * SR), tone, -pn, g * .38); add(plk, s0 + int(beat * 1.5 * SR), tone, pn, g * .15)
        for b in range(4 * bars_per_chord):
            s0 = ci * chord_len + int(b * beat * SR)
            if m["kick"] and b % 2 == 0:
                tk = np.arange(int(.32 * SR)) / SR
                add(drm, s0, np.sin(TAU * (46 * tk + 26 * (1 - np.exp(-tk * 26)) / 26 * 2.2)) * np.exp(-tk * 11), gain=.26 * m["kick"])
            if m["hat"]:
                for h in (.5,) if mood != "drive" else (0, .5):
                    tn = int(.05 * SR); nz = rng.standard_normal(tn) * np.exp(-np.linspace(0, 7, tn))
                    nz = sosfilt(butter(2, 7000, "highpass", fs=SR, output="sos"), nz)
                    add(drm, s0 + int(h * beat * SR), nz, rng.uniform(-.3, .3), .045 * m["hat"])
    pad = circ_reverb(pad, 3.4, .42, seed); plk = circ_reverb(plk, 2.8, .40, seed + 1); drm = circ_reverb(drm, .8, .10, seed + 2)
    loop = pad + plk + low + drm
    return loop / (np.sqrt(np.mean(loop ** 2)) + 1e-9) * .1


def env_noise(n, lo, hi, rng, sweep=None):
    x = rng.standard_normal(n)
    if sweep is None:
        return sosfilt(butter(2, [lo, hi], "bandpass", fs=SR, output="sos"), x)
    out, seg = np.zeros(n), 12                       # moving band in overlapping slices
    w = n // seg
    win = np.hanning(2 * w)
    for i in range(seg - 1):
        c = lo * (hi / lo) ** sweep(i / (seg - 2))
        out[i * w : (i + 2) * w] += sosfilt(butter(1, [c * .6, min(c * 1.6, 20000)], "bandpass", fs=SR, output="sos"), x[i * w : (i + 2) * w]) * win
    return out


def sfx(name, rng):
    if name == "whoosh":
        n = int(.55 * SR); x = env_noise(n, 300, 5200, rng, lambda p: np.sin(p * np.pi)); e = np.sin(np.linspace(0, np.pi, n)) ** 1.6
        x = x * e; return np.stack([x * np.linspace(1, .35, n), x * np.linspace(.35, 1, n)], 1) * .55
    if name == "swish":
        n = int(.28 * SR); x = env_noise(n, 1200, 7000, rng, lambda p: p); x = x * np.sin(np.linspace(0, np.pi, n)) ** 2
        return np.stack([x, x], 1) * .35
    if name == "pop":
        t = np.arange(int(.12 * SR)) / SR; f = 520 * rng.uniform(.9, 1.12); x = np.sin(TAU * (f * t + 260 * t ** 2 * 3)) * np.exp(-t * 38)
        return np.stack([x, x], 1) * .35
    if name == "tick":
        t = np.arange(int(.035 * SR)) / SR; x = (np.sin(TAU * 2400 * t) + .5 * np.sin(TAU * 3800 * t)) * np.exp(-t * 170)
        return np.stack([x, x], 1) * .16
    if name == "chime":
        t = np.arange(int(1.8 * SR)) / SR; b = 660 * rng.choice([1, 1.122, 1.335, 1.498])
        x = sum(a * np.sin(TAU * b * r * t) * np.exp(-t * d) for r, a, d in ((1, 1, 2.6), (2.01, .45, 4), (3.02, .22, 6), (5.4, .08, 9)))
        return np.stack([x, np.roll(x, 300)], 1) * .16
    if name == "impact":
        t = np.arange(int(1.6 * SR)) / SR; x = np.sin(TAU * (38 * t + 14 * (1 - np.exp(-t * 14)))) * np.exp(-t * 3.2)
        nz = env_noise(len(t), 60, 900, rng) * np.exp(-t * 9) * .5; x = x + nz
        return np.stack([x, x], 1) * .75
    if name == "riser":
        n = int(1.9 * SR); p = np.linspace(0, 1, n); x = env_noise(n, 250, 6500, rng, lambda q: q) * p ** 2.4
        ph = np.cumsum(180 * 2 ** (p * 1.6)) / SR; x = x + .25 * np.sin(TAU * ph) * p ** 3; x[-400:] *= np.linspace(1, 0, 400)
        return np.stack([x, x], 1) * .42
    if name == "draw":
        n = int(.7 * SR); x = env_noise(n, 1800, 4200, rng) * (.6 + .4 * np.sin(np.linspace(0, 40, n))) * np.sin(np.linspace(0, np.pi, n)) ** .7
        return np.stack([x, x], 1) * .10
    raise KeyError(name)


def smooth(x, a, r):
    """Envelope follower on a 200 Hz control signal."""
    y = np.zeros_like(x); s = 0.0
    ca, cr = np.exp(-1 / (a * 200)), np.exp(-1 / (r * 200))
    for i, v in enumerate(x):
        c = ca if v > s else cr
        s = c * s + (1 - c) * v; y[i] = s
    return y


def main(slug):
    build = ROOT / "build" / slug
    cues = json.loads((build / "cues.json").read_text())
    voice, sr = sf.read(build / "voice.wav"); assert sr == SR
    n = len(voice)
    # --- music -------------------------------------------------------------
    music = np.zeros((n, 2))
    secs = cues.get("music") or [dict(t=0, mood="curious")]
    key, seed = cues.get("key", 57), cues.get("seed", 7)
    loops, fade = {}, int(1.6 * SR)
    for i, s in enumerate(secs):
        a = int(s["t"] * SR); b = int(secs[i + 1]["t"] * SR) + fade if i + 1 < len(secs) else n
        b = min(b, n)
        if b <= a or s["mood"] == "silence": continue
        k = (s["mood"], s.get("key", key), s.get("seed", seed))
        if k not in loops: loops[k] = make_loop(*k)
        lp = loops[k]; seg = np.take(lp, np.arange(b - a) % len(lp), axis=0) * 10 ** (s.get("gain", 0) / 20)
        f = min(fade, (b - a) // 2)
        seg[:f] *= np.sin(np.linspace(0, np.pi / 2, f))[:, None]; seg[-f:] *= np.cos(np.linspace(0, np.pi / 2, f))[:, None]
        music[a:b] += seg
    # duck under the voice, breathe back up in the gaps
    hop = SR // 200
    lvl = np.sqrt(np.convolve(voice ** 2, np.ones(hop) / hop, "same")[::hop])
    act = smooth(np.clip(lvl / .05, 0, 1), .05, .55)
    duck = np.interp(np.arange(n), np.arange(len(act)) * hop, 10 ** (-(cues.get("duck", 8.5)) * act / 20))
    music *= duck[:, None] * 10 ** (cues.get("music_db", -7.5) / 20)
    # carve a small pocket where speech intelligibility lives
    band = sosfiltfilt(butter(1, [1400, 4200], "bandpass", fs=SR, output="sos"), music, axis=0)
    music -= band * .35 * np.interp(np.arange(n), np.arange(len(act)) * hop, act)[:, None]
    # --- effects -----------------------------------------------------------
    fx = np.zeros((n + 4 * SR, 2)); rng = np.random.default_rng(seed)
    for c in cues.get("sfx", []):
        x = sfx(c["name"], rng); a = max(0, int((c["t"] - (1.9 if c["name"] == "riser" else .12 if c["name"] == "whoosh" else 0)) * SR))
        if a < n: fx[a : a + len(x)] += x * 10 ** (c.get("gain", 0) / 20)
    fx = fx[:n] * 10 ** (cues.get("sfx_db", -11) / 20)
    mix = voice[:, None] * .9 + music + fx
    f = int(1.2 * SR); mix[-f:] *= np.linspace(1, 0, f)[:, None]
    raw = build / "mix_raw.wav"; sf.write(raw, (mix / max(1, np.max(np.abs(mix)))).astype(np.float32), SR)
    # --- two-pass loudness to YouTube's playback target -------------------
    flt = "loudnorm=I=-14:TP=-1.2:LRA=9"
    p = subprocess.run(["ffmpeg", "-hide_banner", "-i", raw, "-af", flt + ":print_format=json", "-f", "null", "-"], capture_output=True, text=True)
    m = json.loads(re.search(r"\{[^{}]*input_i[^{}]*\}", p.stderr, re.S).group(0))
    second = (f"{flt}:measured_I={m['input_i']}:measured_TP={m['input_tp']}:measured_LRA={m['input_lra']}"
              f":measured_thresh={m['input_thresh']}:offset={m['target_offset']}:linear=true")
    subprocess.run(["ffmpeg", "-hide_banner", "-loglevel", "error", "-y", "-i", raw, "-af", second, "-ar", str(SR), build / "mix.wav"], check=True)
    raw.unlink()
    vr, mr = (20 * np.log10(np.sqrt(np.mean(x[act.repeat(hop)[:n] > .6 if len(act) * hop >= n else slice(None)] ** 2)) + 1e-9) for x in (voice, music))
    print(f"score: {len(secs)} music sections, {len(cues.get('sfx', []))} effects, voice sits {vr - mr:.0f} dB above music")


if __name__ == "__main__":
    main(sys.argv[1])
