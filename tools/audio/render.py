"""Ant Colony Tycoon: renders the game's music loops and sound effects to src/audio/files/*.mp3.

Everything is synthesized here, offline, with instruments a browser can't cheaply make live: plucked strings
(Karplus-Strong), a kalimba and a marimba, a chorused pad, an upright bass, brushed drums, taiko toms, brass, and a
reverb over all of it. Run it again after changing a tune or a sound:  python3 tools/audio/render.py
Needs numpy and ffmpeg (for the mp3s).
"""
import json, math, os, subprocess, sys, wave
import numpy as np

SR = 44100
HERE = os.path.dirname(os.path.abspath(__file__))
OUT = os.path.join(HERE, "..", "..", "src", "audio", "files")
FFMPEG = os.environ.get("FFMPEG", "/opt/homebrew/bin/ffmpeg")
rng = np.random.default_rng(11)


# ---------- building blocks ----------

def t_(d): return np.arange(int(d * SR)) / SR

def env(n, a, d, s=0.0, r=0.0, total=None):
    """Attack, exponential-ish decay to sustain `s`, release over `r` seconds at the end."""
    total = total or n / SR
    t = np.arange(n) / SR
    e = np.where(t < a, t / max(a, 1e-4), s + (1 - s) * np.exp(-(t - a) / max(d, 1e-4)))
    if r > 0: e *= np.clip((total - t) / r, 0, 1)
    return e

def hz(midi): return 440.0 * 2 ** ((midi - 69) / 12)

def lowpass(x, cutoff):
    """One-pole lowpass, vectorised enough for short notes."""
    a = math.exp(-2 * math.pi * cutoff / SR)
    y = np.empty_like(x); acc = 0.0
    for i in range(len(x)): acc = (1 - a) * x[i] + a * acc; y[i] = acc
    return y

def comb(x, d, g):
    """Feedback comb, processed in blocks of its own delay so numpy does the work."""
    y = np.copy(x)
    for k in range(d, len(x), d):
        y[k:k + d] += g * y[k - d:k][: len(y[k:k + d])]
    return y

def allpass(x, d, g):
    y = np.zeros_like(x); xd = np.concatenate([np.zeros(d), x])[: len(x)]
    y[:] = -g * x + xd
    for k in range(d, len(x), d):
        y[k:k + d] += g * y[k - d:k][: len(y[k:k + d])]
    return y

def reverb(x, mix=0.22, size=1.0):
    """A small Schroeder hall: four combs in parallel, two allpasses in series."""
    wet = sum(comb(x, int(d * size), g) for d, g in [(1557, 0.8), (1617, 0.79), (1491, 0.78), (1422, 0.77)]) / 4
    for d, g in [(225, 0.6), (556, 0.6)]: wet = allpass(wet, d, g)
    return x * (1 - mix) + wet * mix

def place(buf, at, sig, gain=1.0):
    i = int(at * SR)
    if i >= len(buf): return
    n = min(len(sig), len(buf) - i); buf[i:i + n] += sig[:n] * gain

def place_loop(buf, at, sig, gain=1.0):
    """Like place, but what runs past the end wraps to the start: the loop's tails ring into its own beginning."""
    i = int(at * SR) % len(buf)
    n = len(sig); first = min(n, len(buf) - i)
    buf[i:i + first] += sig[:first] * gain
    if n > first: buf[: n - first] += sig[first:] * gain


# ---------- instruments ----------

def pluck(f, d=1.6, bright=0.5):
    """Karplus-Strong string: a burst of noise in a delay line that loses its highs each round."""
    n = int(d * SR); p = max(2, int(SR / f))
    buf = rng.uniform(-1, 1, p); out = np.empty(n)
    for i in range(n):
        j = i % p
        out[i] = buf[j]
        buf[j] = 0.996 * (bright * buf[j] + (1 - bright) * buf[(j + 1) % p])
    return out * env(n, 0.002, d * 0.5)

def kalimba(f, d=1.2):
    t = t_(d)
    x = np.sin(2 * np.pi * f * t) * np.exp(-t * 3) + 0.35 * np.sin(2 * np.pi * f * 5.4 * t) * np.exp(-t * 18) + 0.12 * np.sin(2 * np.pi * f * 2.0 * t) * np.exp(-t * 6)
    return x * env(len(t), 0.002, 9)

def marimba(f, d=0.9):
    t = t_(d)
    return (np.sin(2 * np.pi * f * t) * np.exp(-t * 5) + 0.25 * np.sin(2 * np.pi * f * 4 * t) * np.exp(-t * 25) + 0.08 * np.sin(2 * np.pi * f * 10 * t) * np.exp(-t * 60)) * env(len(t), 0.001, 9)

def pad(freqs, d):
    """Detuned saws through a soft lowpass, slow in and out: a warm chord bed."""
    t = t_(d); x = np.zeros(len(t))
    for f in freqs:
        for det in (-0.006, 0.0, 0.007):
            ph = (f * (1 + det) * t + rng.uniform()) % 1
            x += 2 * ph - 1
    x = lowpass(x / (len(freqs) * 3), 900)
    return x * env(len(t), d * 0.25, 99, 1, d * 0.3)

def bass(f, d=0.5):
    t = t_(d)
    x = np.sin(2 * np.pi * f * t) + 0.3 * np.sin(2 * np.pi * 2 * f * t) + 0.1 * np.sin(2 * np.pi * 3 * f * t)
    return x * env(len(t), 0.005, d * 0.6, 0.2, 0.05)

def saw(f, d, cut=2400, a=0.01, r=0.05):
    t = t_(d); x = 2 * ((f * t) % 1) - 1
    return lowpass(x, cut) * env(len(t), a, 9, 1, r)

def brass(f, d):
    t = t_(d); vib = 1 + 0.006 * np.sin(2 * np.pi * 5.5 * t) * np.clip(t * 3, 0, 1)
    x = 2 * ((np.cumsum(f * vib) / SR) % 1) - 1
    bright = lowpass(x, 1800); dull = lowpass(x, 600)
    k = np.clip(t / 0.08, 0, 1)
    return (dull * (1 - k * 0.5) + bright * k * 0.6) * env(len(t), 0.04, 9, 1, 0.1)

def noise(d): return rng.uniform(-1, 1, int(d * SR))

def kick(g=1.0):
    t = t_(0.35); f = 120 * np.exp(-t * 18) + 42
    return np.sin(2 * np.pi * np.cumsum(f) / SR) * np.exp(-t * 9) * g

def brush(d=0.18):
    x = noise(d); x = x - lowpass(x, 2500)
    return x * env(len(x), 0.03, d * 0.4)

def shaker():
    x = noise(0.06); x = x - lowpass(x, 5000)
    return x * env(len(x), 0.004, 0.015)

def snare():
    x = noise(0.2); x = x - lowpass(x, 1200); t = t_(0.2)
    return (x * np.exp(-t * 18) + 0.5 * np.sin(2 * np.pi * 190 * t) * np.exp(-t * 25))

def taiko(f=70):
    t = t_(0.7); fr = f * (1 + 0.6 * np.exp(-t * 20))
    body = np.sin(2 * np.pi * np.cumsum(fr) / SR) * np.exp(-t * 5)
    slap = lowpass(noise(0.7), 800) * np.exp(-t * 30) * 2
    return body + slap

def chime(f, d=1.4):
    t = t_(d)
    return (np.sin(2 * np.pi * f * t) + 0.4 * np.sin(2 * np.pi * f * 2.76 * t) * np.exp(-t * 3) + 0.2 * np.sin(2 * np.pi * f * 5.4 * t) * np.exp(-t * 6)) * np.exp(-t * 2.2) * env(len(t), 0.002, 99)


# ---------- the two tunes ----------

NOTE = {n: i for i, n in enumerate(["C", "C#", "D", "D#", "E", "F", "F#", "G", "G#", "A", "A#", "B"])}
def chord(name, octave=4):
    root = NOTE[name.rstrip("m")] + 12 * (octave + 1); minor = name.endswith("m")
    return [root, root + (3 if minor else 4), root + 7]

def colony():
    """The colony at work: a cozy 96 bpm tune in G, 16 bars. Kalimba melody, plucked arpeggios, pad, upright bass, brushes."""
    bpm = 96; beat = 60 / bpm; bars = ["G", "Em", "C", "D", "G", "Em", "C", "D", "Em", "C", "G", "D", "C", "D", "G", "G"]
    total = len(bars) * 4 * beat; buf = np.zeros(int(total * SR))
    # Melody as (bar, beat offset, semitone above the bar's root octave, length in beats): an A A' B A'' phrase.
    phrase_a = [(0, 0, 11, 1), (0, 1, 14, 0.5), (0, 1.5, 12, 0.5), (0, 2, 11, 1.5), (1, 0, 7, 1), (1, 1, 9, 1), (1, 2, 11, 2),
                (2, 0, 12, 1), (2, 1, 11, 0.5), (2, 1.5, 9, 0.5), (2, 2, 7, 1.5), (3, 0, 9, 1), (3, 1, 6, 1), (3, 2, 9, 2)]
    phrase_a2 = phrase_a[:10] + [(3, 0, 14, 1), (3, 1, 12, 1), (3, 2, 14, 2)]
    phrase_b = [(0, 0, 16, 1.5), (0, 1.5, 14, 0.5), (0, 2, 11, 2), (1, 0, 12, 1), (1, 1, 16, 1), (1, 2, 19, 2),
                (2, 0, 18, 1), (2, 1, 16, 1), (2, 2, 14, 1), (2, 3, 11, 1), (3, 0, 14, 2), (3, 2, 18, 2)]
    phrase_a3 = phrase_a[:10] + [(3, 0, 11, 1), (3, 1, 9, 1), (3, 2, 7, 2)]
    for start, ph in [(0, phrase_a), (4, phrase_a2), (8, phrase_b), (12, phrase_a3)]:
        for b, off, semi, ln in ph:
            at = ((start + b) * 4 + off) * beat
            place_loop(buf, at, kalimba(hz(67 + semi - 7 + 12), ln * beat + 0.8), 0.32)
    for i, name in enumerate(bars):
        bar_at = i * 4 * beat; ch = chord(name, 3)
        place_loop(buf, bar_at, pad([hz(n) for n in ch], 4 * beat + 0.4), 0.18)
        # Plucked arpeggio, eighths: root, fifth, third, octave, fifth, third, root, fifth.
        pattern = [0, 2, 1, 3, 2, 1, 0, 2]
        notes = ch + [ch[0] + 12]
        for k, p in enumerate(pattern):
            place_loop(buf, bar_at + k * beat / 2 + (0.012 if k % 2 else 0), pluck(hz(notes[p] + 12), 1.2, 0.5), 0.2)
        root = chord(name, 2)[0]
        for k, (step, semi) in enumerate([(0, 0), (1.5, 7), (2, 0), (3, 12 if i % 2 else 7)]):
            place_loop(buf, bar_at + step * beat, bass(hz(root + semi), beat * 0.9), 0.42)
        for k in range(4):
            if k % 2 == 0: place_loop(buf, bar_at + k * beat, kick(0.5))
            else: place_loop(buf, bar_at + k * beat, brush(0.22), 0.25)
            place_loop(buf, bar_at + (k + 0.5) * beat + 0.015, shaker(), 0.12)
    # Ant chatter: two tiny chirps now and then.
    for at in [5.3, 17.8, 26.1, 35.4]:
        for j, f in enumerate([2600, 3100]): place_loop(buf, at + j * 0.06, chime(f, 0.08), 0.05)
    return reverb(buf, 0.2), total

def raid():
    """A raid: a tense 132 bpm march in E minor, 8 bars. Taiko toms, driving low strings, brass stabs, snare rolls."""
    bpm = 132; beat = 60 / bpm; bars = ["Em", "Em", "C", "D", "Em", "Em", "C", "B"]
    total = len(bars) * 4 * beat; buf = np.zeros(int(total * SR))
    for i, name in enumerate(bars):
        bar_at = i * 4 * beat; root = chord(name if name != "B" else "B", 2)[0]
        for k in range(8):
            place_loop(buf, bar_at + k * beat / 2, saw(hz(root + (12 if k % 4 == 3 else 0)), beat * 0.4, 1400, 0.005, 0.03), 0.22)
        for k, g in [(0, 1.0), (1.5, 0.6), (2, 0.9), (3, 0.5), (3.5, 0.5)]:
            place_loop(buf, bar_at + k * beat, taiko(70 if k == 0 else 95), 0.5 * g)
        place_loop(buf, bar_at + 1 * beat, snare(), 0.25); place_loop(buf, bar_at + 3 * beat, snare(), 0.25)
        if i % 2 == 1:
            for k in range(6): place_loop(buf, bar_at + 3 * beat + k * beat / 6, snare(), 0.08 + k * 0.03)
        ch = chord(name, 3)
        if i % 2 == 0:
            for n in ch: place_loop(buf, bar_at, brass(hz(n), beat * 1.4), 0.12)
            for n in ch: place_loop(buf, bar_at + 2.5 * beat, brass(hz(n + 12 if n == ch[0] else n), beat * 0.6), 0.1)
    # A horn line over the top.
    for at, semi, ln in [(0, 64, 2), (2, 67, 1), (3, 71, 1), (4, 69, 3), (8, 72, 2), (10, 71, 2), (12, 74, 3), (15, 71, 1),
                         (16, 64, 2), (18, 67, 1), (19, 71, 1), (20, 76, 3), (24, 72, 2), (26, 74, 2), (28, 71, 4)]:
        place_loop(buf, at * beat, brass(hz(semi), ln * beat * 0.95), 0.16)
    return reverb(buf, 0.18, 0.9), total


# ---------- sound effects ----------

def sfx():
    s = {}
    def mix(*parts):
        n = max(len(p) for p in parts); out = np.zeros(n)
        for p in parts: out[:len(p)] += p
        return out
    def at(d, sig): return np.concatenate([np.zeros(int(d * SR)), sig])
    # Digging: crunchy grains of soil and a soft thump.
    grains = np.zeros(int(0.32 * SR))
    for k in range(9):
        g = noise(0.03) * env(int(0.03 * SR), 0.001, 0.008); g = lowpass(g, 1500 + rng.uniform() * 2500)
        place(grains, k * 0.03 + rng.uniform() * 0.01, g, 0.8 - k * 0.06)
    t = t_(0.15)
    s["dig"] = mix(grains, np.sin(2 * np.pi * np.cumsum(110 * np.exp(-t * 8) + 50) / SR) * np.exp(-t * 20) * 0.6)
    s["food"] = mix(s["dig"], at(0.08, chime(1319, 0.5) * 0.25), at(0.15, chime(1760, 0.5) * 0.22))
    # Hatching: a little shell crack and a bubbly rising pop.
    t = t_(0.25); pop = np.sin(2 * np.pi * np.cumsum(400 + 900 * t / 0.25) / SR) * np.exp(-t * 14)
    s["hatch"] = mix(lowpass(noise(0.04), 4000) * env(int(0.04 * SR), 0.001, 0.01) * 0.5, at(0.04, pop * 0.7), at(0.1, marimba(1047, 0.4) * 0.3))
    # Building: three wooden knocks, then a bright chime.
    knock = lambda f: (np.sin(2 * np.pi * f * t_(0.12)) * np.exp(-t_(0.12) * 40) + lowpass(noise(0.12), 1200) * np.exp(-t_(0.12) * 60))
    s["build"] = mix(knock(320) * 0.6, at(0.12, knock(360) * 0.6), at(0.24, knock(300) * 0.6), at(0.38, chime(784) * 0.3), at(0.46, chime(1175) * 0.25))
    # Treasure: a sparkling run up.
    s["treasure"] = mix(*[at(i * 0.06, chime(f, 1.0) * 0.28) for i, f in enumerate([1047, 1319, 1568, 2093, 2637])], at(0.2, (noise(0.6) - lowpass(noise(0.6), 6000)) * env(int(0.6 * SR), 0.05, 0.2) * 0.2))
    # Colony level: a small fanfare of brass and bells.
    s["level"] = mix(*[at(i * 0.11, brass(hz(n), 0.3 if i < 3 else 0.9) * 0.4) for i, n in enumerate([67, 71, 74, 79])], at(0.33, chime(1568, 1.5) * 0.3), at(0.33, kick(0.6)))
    s["quest"] = mix(at(0, chime(1175) * 0.3), at(0.1, chime(1568) * 0.3), at(0.2, chime(2093) * 0.25))
    # A raid: a low war horn over two taiko hits.
    s["raid"] = mix(brass(hz(40), 0.9) * 0.55, brass(hz(47), 0.9) * 0.35, taiko(60) * 0.6, at(0.45, taiko(60) * 0.7), at(0.95, brass(hz(40), 0.8) * 0.5))
    s["won"] = mix(*[at(i * 0.1, brass(hz(n), 0.25 if i < 4 else 1.0) * 0.4) for i, n in enumerate([60, 64, 67, 72, 76])], at(0.4, taiko(90) * 0.5), at(0.45, chime(2093, 1.6) * 0.25))
    s["lost"] = mix(*[at(i * 0.28, brass(hz(n), 0.5 if i < 2 else 1.1) * 0.4) for i, n in enumerate([55, 52, 48])], at(0.6, taiko(55) * 0.4))
    s["no"] = (np.sin(2 * np.pi * 190 * t_(0.12)) * np.exp(-t_(0.12) * 30) + lowpass(noise(0.12), 700) * np.exp(-t_(0.12) * 50)) * 0.5
    s["tap"] = np.sin(2 * np.pi * 1100 * t_(0.04)) * np.exp(-t_(0.04) * 90) * 0.35
    # A trap: a rock thuds down and cracks.
    s["trap"] = mix(kick(0.9), lowpass(noise(0.3), 900) * env(int(0.3 * SR), 0.002, 0.06) * 0.7, at(0.05, (noise(0.1) - lowpass(noise(0.1), 3000)) * env(int(0.1 * SR), 0.001, 0.02) * 0.5))
    # The queen's call: a rising royal horn with a shimmer.
    t = t_(0.9); fr = hz(62) * (1 + 0.5 * np.clip(t / 0.5, 0, 1))
    horn = lowpass(2 * ((np.cumsum(fr) / SR) % 1) - 1, 1600) * env(len(t), 0.05, 9, 1, 0.2)
    s["call"] = mix(horn * 0.5, at(0.4, chime(1568, 1.0) * 0.25), at(0.5, chime(2093, 1.0) * 0.2))
    s["unlock"] = mix(*[at(i * 0.05, chime(f, 1.2) * 0.22) for i, f in enumerate([784, 988, 1175, 1568, 1976, 2349])])
    t = t_(0.3); s["jelly"] = np.sin(2 * np.pi * np.cumsum(500 + 500 * np.sin(t * 20)) / SR) * np.exp(-t * 10) * 0.4
    s["hit"] = mix(lowpass(noise(0.12), 2500) * env(int(0.12 * SR), 0.001, 0.025) * 0.5, np.sin(2 * np.pi * 160 * t_(0.1)) * np.exp(-t_(0.1) * 40) * 0.4)
    return {k: reverb(v, 0.12, 0.6) for k, v in s.items()}


# ---------- writing ----------

def write(name, x, loop_seconds=None, peak=0.89):
    x = x / max(1e-6, np.abs(x).max()) * peak
    path_wav = os.path.join(OUT, name + ".wav"); path_mp3 = os.path.join(OUT, name + ".mp3")
    with wave.open(path_wav, "wb") as w:
        w.setnchannels(1); w.setsampwidth(2); w.setframerate(SR); w.writeframes((x * 32767).astype("<i2").tobytes())
    rate = "96k" if loop_seconds else "64k"
    subprocess.run([FFMPEG, "-y", "-loglevel", "error", "-i", path_wav, "-c:a", "libmp3lame", "-b:a", rate, path_mp3], check=True)
    os.remove(path_wav)
    return path_mp3

if __name__ == "__main__":
    os.makedirs(OUT, exist_ok=True)
    meta = {}
    for name, fn in [("colony", colony), ("raid", raid)]:
        x, secs = fn(); write(name, x, secs); meta[name] = round(secs, 4); print(name, f"{secs:.2f}s")
    effects = sfx()
    for name, x in effects.items():
        # Effects sit a bit lower than the music's peak so a busy moment doesn't clip.
        write("sfx-" + name, x, peak={"tap": 0.5, "dig": 0.7, "hit": 0.6}.get(name, 0.85))
    json.dump({"loops": meta, "sfx": sorted(effects)}, open(os.path.join(OUT, "loops.json"), "w"), indent=2)
    print("sounds:", ", ".join(sorted(effects)))
