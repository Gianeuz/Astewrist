"""Original 120 BPM electronic/ambient commercial score (104.0 seconds, 48 kHz stereo).
Synths, Rhodes-style electric keys, warm sub bass, crisp percussion, transition swooshes,
and realistic 151Hz/302Hz haptic motor buzzes synced to the Power Nap wake-up scene (33.5-42.5s).
"""
from pathlib import Path
import wave
import numpy as np

COMMERCIAL_DIR = Path(__file__).resolve().parent.parent

sr = 48000
DURATION = 104
mix = np.zeros((DURATION * sr, 2), np.float32)
rng = np.random.default_rng(42)
tau = 2 * np.pi
sin = np.sin


def place(start, signal, pan=0.0):
    i = round(start * sr)
    if i >= len(mix):
        return
    if i < 0:
        signal = signal[-i:]
        i = 0
    buf = mix[i : i + len(signal)]
    pan_clamped = float(np.clip(pan, -0.95, 0.95))
    buf += signal[: len(buf), None] * np.sqrt([1.0 - pan_clamped, 1.0 + pan_clamped])


def time(n):
    return np.arange(round(sr * n), dtype=np.float64) / sr


def note(start, pitch, length, volume, pan=0.0, kind="keys"):
    t = time(length)
    f = tau * 440.0 * 2.0 ** ((pitch - 69) / 12.0)
    x = t * f
    if kind == "pad":
        tone = (
            (sin(x) + sin(1.003 * x) + 0.35 * sin(2 * x))
            / 2.0
            * np.minimum(1.0, t / 0.28)
            * np.minimum(1.0, (length - t) / 0.72)
        )
    elif kind == "bass":
        tone = (
            (sin(x) + 0.28 * sin(2 * x) + 0.10 * sin(3 * x))
            * np.exp(-1.35 * t)
            * np.minimum(1.0, t * 50.0)
        )
    else:
        tone = sin(x + 0.85 * np.exp(-11 * t) * sin(2 * x)) + 0.14 * sin(2.004 * x)
        tone *= np.exp((-2.9 if kind == "keys" else -5.8) * t) * np.minimum(1.0, t * 200.0)
    place(start, (volume * tone * np.minimum(1.0, (length - t) * 25.0)).astype(np.float32), pan)


def ping(at, n, volume=0.125):
    for delay, level, pan in [(0.0, 1.0, -0.18), (0.375, 0.26, 0.6), (0.75, 0.12, -0.6)]:
        note(at + delay, n, 1.0, volume * level, pan, "bell")


def noise(at, length, volume, pan=0.0, rise=False):
    t = time(length)
    h = rng.normal(0, 1, len(t) + 1)
    env = np.exp(-6.0 * (length - t if rise else t) / length)
    place(at, (np.diff(h) * env * volume).astype(np.float32), pan)


def kick(at):
    t = time(0.46)
    place(at, (0.48 * sin(tau * (53 * t + 3.4 * (1 - np.exp(-t * 33)))) * np.exp(-9 * t)).astype(np.float32))
    noise(at, 0.019, 0.030)


def clap(at):
    t = time(0.16)
    place(at, (0.11 * sin(tau * 188 * t) * np.exp(-30 * t)).astype(np.float32))
    for off in [0.0, 0.011, 0.021]:
        noise(at + off, 0.16, 0.044, off * 42 - 0.45)


# 1) Opening tension (0-8s): late-night clock ticks, keyboard clicks, unresolved minor pad
for i in range(15):
    noise(i / 2.0, 0.045, 0.056, (-1) ** i * 0.25)
    note(i / 2.0, 84 - (i % 2) * 7, 0.06, 0.052, kind="bell")
for n in [38, 57, 60, 64]:
    note(0.0, n, 7.9, 0.056, kind="pad")
for t in [1.0, 1.13, 1.22, 1.39, 1.49, 3.7, 4.05, 4.2, 6.1, 6.22]:
    noise(t, 0.06, 0.068, -0.3)
    note(t, 53, 0.047, 0.052)

# Soft air-swoosh transitions at scene boundaries
for transition in [8.0, 12.0, 17.5, 22.0, 27.5, 33.5, 42.5, 49.0, 53.5, 60.5, 67.0, 74.0, 81.5, 87.0, 92.0, 98.0]:
    noise(transition - 0.50, 0.50, 0.026, 0.12, True)
    noise(transition, 0.50, 0.022, -0.12, False)

# 2) Main groove (8s-98s, 45 two-second bars at 120 BPM)
harmony = [
    (38, [53, 57, 60, 64]),  # Dm9
    (34, [53, 57, 60, 62]),  # Bbmaj9
    (41, [53, 57, 60, 67]),  # Fadd9
    (36, [52, 55, 60, 62]),  # Cadd9
]
for position in range(45):
    at = 8.0 + 2.0 * position
    bar = position
    root, keys = harmony[bar % 4]
    # Pull drums back during brand reveal, Power Nap calm rest, Active Recall, and closing ramp
    sparse = at < 12.0 or (34.0 <= at < 42.0) or at in [60.0, 62.0, 96.0]
    for j, key in enumerate(keys):
        note(at + j * 0.016, key, 2.52, 0.042, (j - 1.5) * 0.36, "pad")
        for off in ([0.0, 0.76, 1.5] if not sparse else [0.0]):
            note(at + off + j * 0.009, key, 1.37, 0.072 if off == 0 else 0.042, (j - 1.5) * 0.28)
    if not sparse:
        for off in ([0.0, 0.88, 1.5] if bar % 2 else [0.0, 0.75, 1.26]):
            kick(at + off)
            note(at + off + 0.035, root, 0.42, 0.185, kind="bass")
        for off in [0.5, 1.5]:
            clap(at + off)
        for step in range(8):
            noise(
                at + step * 0.25 + 0.01 * (step % 2),
                0.12 if step % 2 else 0.06,
                0.014 if step % 2 else 0.006,
                (-1) ** step * 0.42,
            )
    if 34.0 <= at < 42.0:
        continue
    if bar % 4 in (0, 2) or 67.0 <= at < 81.0:
        for off, k in zip([0.0, 0.38, 0.76, 1.26], ([2, 3, 1, 0] if bar % 4 == 0 else [1, 2, 3, 2])):
            ping(at + off, keys[k] + 12, 0.082)
    elif bar % 4 == 3:
        for off, k in [(0.74, 2), (1.0, 3), (1.5, 1)]:
            ping(at + off, keys[k] + 12, 0.082)

# Gentle Rhodes answer melodies in breath gaps
for start, melody in [
    (10.2, [69, 72, 74]),
    (16.2, [67, 69, 65]),
    (26.2, [69, 72, 76]),
    (47.4, [69, 72, 76]),
    (52.4, [67, 69, 72]),
    (65.4, [72, 69, 67]),
    (72.6, [69, 72, 74]),
    (80.2, [69, 67, 65]),
    (85.8, [65, 67, 69]),
    (96.4, [72, 69, 65]),
]:
    for i, pitch in enumerate(melody):
        beat = start + [0.0, 0.75, 1.25][i]
        note(beat, pitch, 1.45, 0.078, -0.23)
        note(beat + 0.375, pitch, 1.0, 0.024, 0.39)

# 3) Tactile haptic motor buzzes synced to Power Nap wake-up (Scene 7 starts at 33.5s)
# Watch pulses at local t = 3.20, 3.92, 4.95, 5.67, 6.50 -> global t = 36.70, 37.42, 38.45, 39.17, 40.00
for idx, at in enumerate([36.70, 37.42, 38.45, 39.17, 40.00]):
    dur = 0.14 if idx < 2 else 0.19
    amp = 0.22 if idx < 2 else 0.30  # Subtle Stage 1 -> Stage 2 escalation!
    t = time(dur)
    buzz = amp * (sin(tau * 151 * t) + 0.34 * sin(tau * 302 * t)) * (sin(np.pi * t / dur) ** 0.7)
    place(at, buzz.astype(np.float32), 0.0)

# Crisp two-note confirmation chimes at key interactive milestones
for moment in [8.0, 24.5, 30.6, 41.25, 56.8, 70.5, 78.2, 92.6, 98.0]:
    ping(moment, 81, 0.12)
    ping(moment + 0.18, 86, 0.11)

# 4) Warm resolving finale chord (98-104s)
for j, key in enumerate([41, 53, 57, 60, 64, 67]):
    note(98.0 + 0.045 * j, key, 5.95 - 0.05 * j, 0.09, (j - 3) * 0.22, "pad")
    note(98.0 + 0.045 * j, key, 3.1, 0.092)
ping(100.0, 79, 0.115)
ping(100.375, 81, 0.115)
ping(100.75, 84, 0.125)

mix[-2 * sr :] *= np.linspace(1.0, 0.0, 2 * sr, dtype=np.float32)[:, None]

out_wav = COMMERCIAL_DIR / "public" / "score.wav"
out_wav.parent.mkdir(parents=True, exist_ok=True)
with wave.open(str(out_wav), "wb") as audio:
    audio.setparams((2, 2, sr, 0, "NONE", ""))
    audio.writeframes((np.tanh(mix * 1.45) * 28500).astype("<i2").tobytes())
print("Wrote public/score.wav (104.0s, 48kHz stereo).")
