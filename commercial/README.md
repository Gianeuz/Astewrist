# Astewrist Commercial

A 1 minute 44 second (104 s) cover-to-cover product film following a CS student preparing for an 8:00 AM Algorithms exam while a long training job crawls on their laptop. The English voice-over, musical score, and closing card end with **“Focus on what matters.”**

| Local export (`commercial/out/`, gitignored) | Contents |
| --- | --- |
| `out/Astewrist-4K120.mp4` | 3840 × 2160 at 120 fps (12,480 frames), H.264, stereo AAC, selectable English captions (`Astewrist.srt`) |
| `out/Astewrist-instrumental-4K120.mp4` | 4K 120 fps version with original music and haptic/UI sound effects |
| `out/Astewrist-wristband-4K120.mp4` | Standalone 15-second 4K 120 fps excerpt highlighting Bluetooth wearable pairing and Power Nap wake-up vibration (0:27.5–0:42.5) |
| `out/Astewrist.mp4` | Supersampled 1920 × 1080 at 24 fps copy with soundtrack and captions for lighter playback |
| `out/Astewrist-cover.png` | 4K still cover frame of the closing signature |
| `out/Astewrist.srt` | Timed English captions for the complete film |

## Story and Cover-to-Cover Coverage (17 Scenes)

| Time | Scene |
| --- | --- |
| `0:00–0:08` | **The Problem** — 11:47 PM → 12:07 AM. An overnight ResNet50 run crawls from 62% to 63% while an 8:00 AM COSC 90 exam looms. |
| `0:08–0:12` | **Meet Astewrist** — Animated A2 Braces watch and rotating asterisk reveal: *“Turn waiting time into focused study time.”* |
| `0:12–0:17.5` | **Welcome & Home Dashboard** — Verified CvSU login or guest mode into the redesigned Home Dashboard (focus goal ring, Daily Insight & Tasks, one-tap Quick focus, Recommended next time picker). |
| `0:17.5–0:22` | **Laptop CLI Pairing (`/laptop-cli`)** — Bilingual Windows, macOS, and Linux CLI pairing guide (`astewrist run python train.py`). |
| `0:22–0:27.5` | **Multi-Channel Alerts** — No-wristband support: Phone Vibration, rhythmic Earbuds Chime (`Soft Chime`, `Clear Ping`, `Deep Pulse`), and synchronized `Phone + Earbuds`. |
| `0:27.5–0:33.5` | **Bluetooth Wearable Pairing** — Real Web Bluetooth pairing flow (`Pair Bluetooth band` → `Astewrist Demo Band · Connected · 85% · BLE GATT 6e400001`). |
| `0:33.5–0:42.5` | **Overnight Power Nap & Wrist Vibration** — 25-minute Power Nap with zero pre-wake alerts, escalating Stage 1 → Stage 2 wrist vibrations on wake, and wristband tap-to-silence (`I'm awake — Wristband tap acknowledged`). |
| `0:42.5–0:49` | **Four Session Modes** — Deep Work, strictly silent Quiz/Exam, Overnight (Power nap / Stay awake), and Build. |
| `0:49–0:53.5` | **Deep Work Active Timer** — Solid blue active timer hero (`50:00 · Algorithms review`), calm Armed state, and jump directly into Reviewer. |
| `0:53.5–1:00.5` | **2-Segment Reviewer & “Big O” Search** — All 7 CS subjects, instant full-text concept search (`Big O` → `COSC 90 · Lesson 2 · Time complexity`) with live persistent mini timer. |
| `1:00.5–1:07` | **Active Recall & Private Lecture PDFs** — Practice quiz with honest instant explanations, `Hard / Medium / Easy` rating, and private Lecture PDFs gated by verified CvSU accounts and admin approval. |
| `1:07–1:14` | **Lesson Games & Boss Battle** — Practice & Tools hub, Lesson Quest, 6 study puzzles, and live Boss Battle against Loop Warden. |
| `1:14–1:21.5` | **Custom Exam Builder & Visual Math** — 10 formats including editable bar charts and weighted graphs with worked step-by-step checks (`40 ÷ 5 = 8`). |
| `1:21.5–1:27` | **Daily Insight & Study Workspace** — 3-phone overview of Daily Insight & Tasks, Study Plan, and Streaks/XP progress. |
| `1:27–1:32` | **Bilingual EN/FIL & Themes** — Live switch from Midnight Navy Dark to Crisp Light mode and English ↔ Filipino (`Wika`). |
| `1:32–1:38` | **Build Complete & Activity Log** — 94% finishing cue and date-grouped Activity Log confirming `exit 0` completion. |
| `1:38–1:44` | **Brand Signature** — Animated A2 Braces mark, **“Astewrist.”**, and **“Focus on what matters.”** |

> **Hardware & Demo Transparency:** The wearable demo runs the live web app against a mock Web Bluetooth device that verifies 4-byte GATT motor wake/stop commands (`[3, 30, 1, 1]` → `[3, 0, 1, 0]`). A physical wristband or smartwatch must implement the Astewrist BLE GATT service (`6e400001`). The opening terminal and build completion events are simulated illustrations using guest data; private lecture PDFs and admin screens remain off-screen.

## Directory Layout

| Path | Purpose |
| --- | --- |
| `src/index.jsx` | 17-scene Remotion root (`Astewrist` 1080p24 and `Astewrist120` 1080p120 scaled 2× to 4K) |
| `src/NapWatch.jsx` | Animated smartwatch/wristband component for the Power Nap wake-up vibration showcase |
| `src/mix.cjs` | Narration-ducking envelope shared by Remotion Studio and `scripts/render-4k.cjs` |
| `src/narration.json` | Timed 19-cue script driving audio ducking and SRT captions |
| `scripts/capture-all.cjs` | Deterministic 4× (`1560×3376`) Playwright capture suite for all 36 app screens (`--only=1..4`, `--only=band`, optional `--coords`) |
| `scripts/generate_narration.py` | Neural English TTS (`edge-tts`) builder writing `public/narration.wav` and `src/narration.json` |
| `scripts/prepare.cjs` | Stages Google Fonts and A2 Braces launch PNGs into `public/` and writes `out/Astewrist.srt` |
| `scripts/score.py` | Synthesizes the original 104 s 120 BPM score and haptic foley (`public/score.wav`) |
| `scripts/render-4k.cjs` | 8-segment 4K120 renderer and FFmpeg packager (`--resume`, `--audio-only`) |
| `public/` | Remotion `staticFile()` root (`screens/` 36 tracked 4× PNGs, tracked `narration.wav`, plus gitignored staged fonts, logos, and `score.wav`) |
| `out/` | Gitignored local exports (`Astewrist*.mp4`, `Astewrist-cover.png`, `Astewrist.srt`) and `tts-cache/` |

## Re-Capture, Edit & Render

Use Node 22, Python 3 with NumPy, FFmpeg/ffprobe, and Playwright/Chrome.

```sh
# 1. Build the latest web bundle from repo root
npm run build:web

# 2. Re-capture all 36 retina 4x (1560x3376) app screens cleanly
npm run capture --prefix commercial
#    Or refresh only the 5 BLE wearable & Power Nap screens:
npm run capture:band --prefix commercial

# 3. Regenerate narration (optional, requires edge-tts)
npm run narration --prefix commercial

# 4. Stage fonts, A2 Braces logos, original score, and SRT captions
npm run prepareAssets --prefix commercial

# 5. Preview interactively in Remotion Studio
npm run studio --prefix commercial

# 6. Export 4K 120fps master, wearable excerpt, instrumental 4K120, 1080p24 copy, and cover PNG
npm run render:4k --prefix commercial
```

After an interrupted 4K render, pass `-- --resume` to reuse already-verified clips in `out/uhd/`.
