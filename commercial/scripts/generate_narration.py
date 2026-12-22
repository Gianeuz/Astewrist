"""Synthesize studio-paced English voiceover narration for the 104s Astewrist commercial.
Uses edge-tts neural voice (en-US-AndrewMultilingualNeural), trims silence, fits each cue
cleanly inside its scene window, writes public/narration.wav (48 kHz stereo, exact 104.0 s),
and updates src/narration.json with exact cue start/end seconds for audio ducking and SRT captions.
"""
import asyncio
import json
import os
import subprocess
import tempfile
import wave
import numpy as np
import edge_tts

VOICE = "en-US-AndrewMultilingualNeural"
SAMPLE_RATE = 48000
TOTAL_SECONDS = 104.0

# (target_start, max_end, display_text, spoken_override)
SCRIPT = [
    (0.45, 3.85, "Your exam is at eight. Your training run is still crawling.", None),
    (4.20, 7.65, "Twenty minutes later, it’s moved one percent.", None),
    (8.30, 11.75, "With Astewrist, turn waiting time into focused study time.", "With Aster-wrist, turn waiting time into focused study time."),
    (12.35, 17.20, "Start from one dashboard. Pick your time, launch quick focus, and see what to study next.", None),
    (17.85, 21.70, "Pair your laptop CLI so long builds alert you when they finish or crash.", None),
    (22.35, 27.20, "No wristband yet? Choose phone vibration, rhythmic earbud chimes, or both in sync.", None),
    (27.85, 33.15, "Have a compatible Bluetooth wristband or smartwatch? Pair it right in Astewrist over BLE.", "Have a compatible Bluetooth wristband or smartwatch? Pair it right in Aster-wrist over B L E."),
    (33.90, 42.15, "Taking a power nap? Stay undisturbed until wake time, feel escalating wrist vibrations, and tap your band to confirm you’re awake.", None),
    (42.85, 48.65, "Four tailored modes: Deep Work, strictly silent Quiz and Exam, Overnight naps, and Build monitoring.", None),
    (49.30, 53.20, "Start a fifty-minute deep work block, and open your reviewer while the timer runs.", None),
    (53.85, 60.15, "Search any concept like Big O across seven subjects and jump right into practice without losing your timer.", None),
    (60.85, 66.65, "Check your recall with real explanations, rate each card, or unlock lecture PDFs with a verified account.", None),
    (67.35, 73.65, "Turn review into momentum with Lesson Quest, six study puzzles, and Boss Battles against Loop Warden.", None),
    (74.35, 81.15, "Build custom exams across ten formats, including live bar charts and graphs with instant step-by-step checks.", None),
    (81.85, 86.70, "Track daily insights, plan tomorrow’s review, and watch your study streak climb.", None),
    (87.35, 91.70, "Switch between English and Filipino, or Midnight Navy Dark and crisp Light mode anytime.", None),
    (92.35, 97.65, "And when your training job wraps up, Activity Log confirms both your code and your review are done.", None),
    (98.55, 99.75, "Astewrist.", "Aster-wrist."),
    (100.15, 102.40, "Focus on what matters.", None),
]


import hashlib

async def synth_mp3(text: str, out_mp3: str, rate: str = "+2%"):
    if os.path.exists(out_mp3) and os.path.getsize(out_mp3) > 512:
        return
    for attempt in range(5):
        try:
            comm = edge_tts.Communicate(text, VOICE, rate=rate, pitch="-1Hz")
            await comm.save(out_mp3)
            if os.path.exists(out_mp3) and os.path.getsize(out_mp3) > 512:
                return
        except Exception as e:
            if attempt == 4:
                raise
            print(f"  retry {attempt+1} after TTS hiccup: {type(e).__name__}")
            await asyncio.sleep(1.5 * (attempt + 1))


def decode_and_trim(mp3_path: str) -> np.ndarray:
    raw = subprocess.check_output(
        [
            "ffmpeg",
            "-v",
            "error",
            "-i",
            mp3_path,
            "-ac",
            "1",
            "-ar",
            str(SAMPLE_RATE),
            "-af",
            "highpass=f=75,loudnorm=I=-16:TP=-2:LRA=7",
            "-f",
            "f32le",
            "pipe:1",
        ]
    )
    arr = np.frombuffer(raw, dtype=np.float32).copy()
    # Trim leading/trailing near-silence
    thresh = 0.008
    idx = np.where(np.abs(arr) > thresh)[0]
    if len(idx) > 0:
        pad = int(0.03 * SAMPLE_RATE)
        lo = max(0, int(idx[0]) - pad)
        hi = min(len(arr), int(idx[-1]) + pad)
        arr = arr[lo:hi]
    return arr


def speed_fit(samples: np.ndarray, max_sec: float) -> np.ndarray:
    dur = len(samples) / SAMPLE_RATE
    if dur <= max_sec:
        return samples
    factor = min(1.30, (dur / max_sec) * 1.03)
    raw = subprocess.check_output(
        [
            "ffmpeg",
            "-v",
            "error",
            "-f",
            "f32le",
            "-ar",
            str(SAMPLE_RATE),
            "-ac",
            "1",
            "-i",
            "pipe:0",
            "-af",
            f"atempo={factor:.4f}",
            "-f",
            "f32le",
            "pipe:1",
        ],
        input=samples.tobytes(),
    )
    return np.frombuffer(raw, dtype=np.float32).copy()


async def main():
    commercial_dir = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
    os.chdir(commercial_dir)
    total_samples = int(round(TOTAL_SECONDS * SAMPLE_RATE))
    track = np.zeros((total_samples, 2), dtype=np.float32)
    cues = []

    cache_dir = os.path.join("out", "tts-cache")
    os.makedirs(cache_dir, exist_ok=True)
    for idx, (start, max_end, text, spoken) in enumerate(SCRIPT):
        spoken_text = spoken or text
        rate = "-4%" if idx >= len(SCRIPT) - 2 else "+5%"
        key = hashlib.sha256(f"{VOICE}|{rate}|{spoken_text}".encode()).hexdigest()[:16]
        mp3 = os.path.join(cache_dir, f"cue_{idx:02d}_{key}.mp3")
        await synth_mp3(spoken_text, mp3, rate=rate)
        await asyncio.sleep(0.25)
        mono = decode_and_trim(mp3)
        window = max_end - start
        mono = speed_fit(mono, window)
        # Gentle 8ms fade in/out to prevent clicks
        fade = min(int(0.008 * SAMPLE_RATE), len(mono) // 4)
        if fade > 0:
            mono[:fade] *= np.linspace(0.0, 1.0, fade, dtype=np.float32)
            mono[-fade:] *= np.linspace(1.0, 0.0, fade, dtype=np.float32)

        i0 = int(round(start * SAMPLE_RATE))
        i1 = min(total_samples, i0 + len(mono))
        seg = mono[: i1 - i0]
        track[i0:i1, 0] += seg
        track[i0:i1, 1] += seg

        actual_end = round(i1 / SAMPLE_RATE, 3)
        cues.append({"start": round(start, 3), "end": actual_end, "text": text})
        print(f"[{idx+1:02d}] {start:6.2f}s -> {actual_end:6.2f}s (max {max_end:6.2f}s): {text}")

    # Normalize voice cleanly to -1.5 dBFS peak
    peak = float(np.max(np.abs(track))) or 1.0
    track = track * (0.84 / peak)

    os.makedirs("public", exist_ok=True)
    with wave.open("public/narration.wav", "wb") as wf:
        wf.setparams((2, 2, SAMPLE_RATE, 0, "NONE", ""))
        wf.writeframes((np.clip(track, -1.0, 1.0) * 32767.0).astype("<i2").tobytes())

    os.makedirs("src", exist_ok=True)
    with open(os.path.join("src", "narration.json"), "w", encoding="utf-8") as f:
        json.dump(cues, f, indent=2, ensure_ascii=False)
        f.write("\n")

    print(f"Wrote public/narration.wav ({TOTAL_SECONDS}s, 48kHz stereo) and src/narration.json ({len(cues)} cues).")


if __name__ == "__main__":
    asyncio.run(main())
