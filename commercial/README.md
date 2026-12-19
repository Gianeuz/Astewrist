# Astewrist commercial

The 1 minute 42 second film follows a student preparing for an 8 AM exam while a training job runs. The English voice-over and closing card end with **“Focus on what matters.”**

| Local export | Contents |
| --- | --- |
| `out/Astewrist-4K120.mp4` | 3840 × 2160 at 120 fps, H.264, stereo AAC and selectable English captions |
| `out/Astewrist-instrumental-4K120.mp4` | 4K 120 fps version with music and sound effects |
| `out/Astewrist.mp4` | 1920 × 1080 at 24 fps for lighter playback |
| `out/Astewrist-instrumental.mp4` | 1080p version with music and sound effects |
| `out/Astewrist-wristband-4K120.mp4` | Pairing and nap demo at 3840 × 2160, 120 fps |
| `out/Astewrist-wristband.mp4` | 12-second 1080p excerpt with the pairing and nap demo |
| `out/Astewrist.srt` | English captions for the complete film |

## Story and coverage

| Time | Scene |
| --- | --- |
| 0–12 s | An overnight training run crawls from 62% to 63% while an exam approaches. Astewrist appears. |
| 12–24 s | Welcome, guest mode, Home, laptop pairing demo and alert output. Live laptop codes require sign-in. |
| 24–29.5 s | Select Pair Bluetooth band and see a compatible demo wearable connect. |
| 29.5–36 s | Start a 25-minute Overnight nap. At the five-minute warning the watch pulses. A tap stops the vibration. |
| 36–50 s | Four session modes, a Deep Work timer and a lesson in Algorithms. |
| 50–60 s | Flashcard reveal and access requirements for private lecture PDFs. |
| 60–72 s | Exam builder, preview, bar chart question and worked answer. |
| 72–88 s | Study tools, daily goal, progress, simulated gear movement, language and appearance. |
| 88–102 s | A simulated job cue, completion in Activity Log and the brand sign-off. |

The pairing demo uses the actual web app with a mock Web Bluetooth device. A compatible wristband or smartwatch must implement the Astewrist BLE service, including vibration control and tap notifications. Keep Astewrist open for the timer. The watch face in `NapWatch.jsx` illustrates the alert. Physical devices and native pairing have not been verified. The terminal is also an illustration. The film uses guest data and simulated job events.

## Edit and render

Use Node 22, Python 3 with NumPy, FFmpeg and ffprobe on PATH, and the root project dependencies. The commercial has a separate package lock. From the repository root, run the following commands.

```sh
npm ci --prefix commercial
npm run prepareAssets --prefix commercial
npm run studio --prefix commercial
```

Edit the scenes in `commercial/index.jsx`. Use `Astewrist` for a 24 fps preview or `Astewrist120` for the 120 fps timeline. Scene times in seconds scale with the frame rate. The film animates 34 web app screenshots at their original capture detail. For the UHD export, Remotion renders the graphics and motion at 2× the design dimensions and samples the timeline 120 times per second.

```sh
npm run render:4k --prefix commercial
```

The script checks the resolution, frame rate and frame count of each clip, then joins the 12,240 frames with one continuous soundtrack and selectable captions. After an interrupted render, use `npm run render:4k --prefix commercial -- --resume` to reuse complete clips in `out/uhd/`. Use a fresh render after visual edits because resume checks only the video format and length. All exports stay local.

For a faster 1080p review, use `npm run render --prefix commercial`. To apply the same audio mix and selectable captions to this preview, run the following from the repository root.

```sh
cd commercial
node render-4k.cjs --audio-only
ffmpeg -i out/Astewrist.mp4 -i out/uhd/soundtrack.m4a -i out/Astewrist.srt -map 0:v -map 1:a -map 2:s -c:v copy -c:a copy -c:s mov_text -metadata:s:s:0 language=eng -disposition:s:0 0 -movflags +faststart out/Astewrist-final.mp4
```

## Audio and captions

The 102-second voice track in `public/narration.wav` uses the synthetic American English voice `af_heart` from Kokoro-82M, generated locally. The original 120 BPM score in `score.py` includes electric piano, synths, percussion and alert sounds. The motor sounds follow the watch animation in two pairs of 120 ms pulses.

The 24 entries in `narration.json` set the spoken text and timing in seconds. Both Remotion and the final mix use `mix.cjs` to lower the music during speech. To revise the voice-over, replace the WAV and update the cues to match. Run `npm run prepareAssets --prefix commercial` again after a change to captions, music, fonts or logos. The cue text alone does not regenerate speech.

For a music-only version, run this from the repository root after the 1080p render. Substitute the 4K master as the input and choose a different output filename for a UHD music-only version.

```sh
ffmpeg -i commercial/out/Astewrist.mp4 -i commercial/public/score.wav -map 0:v -map 1:a -c:v copy -c:a aac -b:a 192k -movflags +faststart commercial/out/Astewrist-instrumental.mp4
```

## Refresh a capture

Run `npm run build:web` from the repository root. Use `node commercial/capture-band.cjs` for the five wearable screenshots. This runs an isolated Chrome session, advances the nap timer by 20 minutes and checks the motor commands before and after a simulated tap. It does not connect to hardware.

The optional `capture.cjs` tool runs an isolated Chrome guest session on localhost. It blocks external browser requests. Run `node commercial/capture.cjs` for other app screens. Set `CHROME_PATH` if Chrome is installed outside `/usr/bin/google-chrome`.

Enter commands one line at a time. Separate steps with a pipe, as in the example below. A shot replaces the PNG with the same name. Review any replacement before rendering, especially random questions, their corresponding answers and the tap coordinates.

```text
shot welcome
tap Skip for now|wait 1000|shot home
tap No wristband connected|shot alerts
tap Phone + Earbuds|wait 2400|shot output
quit
```

Use `point X Y` for a tap in the 390 × 844 viewport, `scroll N` for a vertical scroll, `back` to navigate back, `name Algorithms review` to fill the session field and `num 12` for a numerical answer. Choose the answer for the chart currently shown.
