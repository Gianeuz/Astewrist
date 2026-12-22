// Render each shot group at 3840x2160 @ 120fps. Keep the soundtrack continuous across cuts.
const { execFileSync } = require("node:child_process");
const fs = require("node:fs");
const path = require("node:path");

const commercialDir = path.resolve(__dirname, "..");
const { musicLevel } = require(path.join(commercialDir, "src", "mix.cjs"));

process.chdir(commercialDir);
// Every boundary * 120 is an exact integer frame index!
const cuts = [0, 12, 27.5, 42.5, 53.5, 67, 81.5, 92, 104];
const duration = cuts.at(-1); // 104s
const fps = 120;
const sampleRate = 48000;
const dir = "out/uhd";
const audio = dir + "/soundtrack.m4a";
const master = "out/Astewrist-4K120.mp4";
const wearableExcerpt = "out/Astewrist-wristband-4K120.mp4";
const resume = process.argv.includes("--resume");
fs.mkdirSync(dir + "/work", { recursive: true });

function ffmpeg(...args) {
  execFileSync("ffmpeg", ["-v", "error", "-xerror", "-y", ...args], {
    stdio: "inherit",
  });
}

function samples(name) {
  const data = execFileSync(
    "ffmpeg",
    [
      "-v",
      "error",
      "-i",
      "public/" + name + ".wav",
      "-ac",
      "2",
      "-ar",
      String(sampleRate),
      "-f",
      "f32le",
      "pipe:1",
    ],
    { maxBuffer: 96 * 1024 * 1024 },
  );
  if (data.length !== duration * sampleRate * 2 * 4)
    throw Error(name + " duration differs from the film (" + data.length + " bytes)");
  return new Float32Array(data.buffer, data.byteOffset, data.length / 4);
}

function mixAudio() {
  const voice = samples("narration");
  const score = samples("score");
  for (let i = 0; i < voice.length; i += 2) {
    const level = musicLevel(i / (2 * sampleRate));
    voice[i] += score[i] * level;
    voice[i + 1] += score[i + 1] * level;
  }
  execFileSync(
    "ffmpeg",
    [
      "-v",
      "error",
      "-y",
      "-f",
      "f32le",
      "-ar",
      String(sampleRate),
      "-ac",
      "2",
      "-i",
      "pipe:0",
      "-af",
      "volume=-1.4dB,alimiter=limit=0.85:attack=5:release=100:level=false:latency=true",
      "-c:a",
      "aac",
      "-b:a",
      "192k",
      audio,
    ],
    { input: Buffer.from(voice.buffer, voice.byteOffset, voice.byteLength) },
  );
}

function complete(file, frames) {
  if (!fs.existsSync(file)) return false;
  try {
    const [v] = JSON.parse(
      execFileSync("ffprobe", [
        "-v",
        "error",
        "-select_streams",
        "v:0",
        "-show_entries",
        "stream=width,height,avg_frame_rate,nb_frames",
        "-of",
        "json",
        file,
      ]),
    ).streams;
    return (
      v.width === 3840 &&
      v.height === 2160 &&
      v.avg_frame_rate === fps + "/1" &&
      Number(v.nb_frames) === frames
    );
  } catch {
    return false;
  }
}

function renderClip(start, end) {
  const f0 = Math.round(start * fps);
  const f1 = Math.round(end * fps);
  const frames = f1 - f0;
  const name = start + "-" + end + ".mp4";
  const file = dir + "/" + name;
  if (!resume || !complete(file, frames)) {
    console.log(`Rendering 4K 120fps segment ${name} (${frames} frames)...`);
    execFileSync(
      path.resolve("node_modules/.bin/remotion"),
      [
        "render",
        "src/index.jsx",
        "Astewrist120",
        file,
        "--scale=2",
        "--frames=" + f0 + "-" + (f1 - 1),
        "--muted",
        "--crf=16",
        "--x264-preset=veryfast",
        "--jpeg-quality=95",
        "--concurrency=2",
      ],
      {
        stdio: "inherit",
        env: { ...process.env, TMPDIR: path.resolve(dir, "work") },
      },
    );
    if (!complete(file, frames)) throw Error("Incomplete clip " + name);
  }
  return "file '" + name + "'";
}

mixAudio();
if (!process.argv.includes("--audio-only")) {
  // Clean stale clips if fresh render (not resuming)
  if (!resume) {
    for (const f of fs.readdirSync(dir)) {
      if (f.endsWith(".mp4")) fs.unlinkSync(path.join(dir, f));
    }
  }
  const clips = cuts.slice(1).map((end, i) => renderClip(cuts[i], end));
  fs.writeFileSync(dir + "/clips.txt", clips.join("\n") + "\n");
  ffmpeg(
    "-f",
    "concat",
    "-i",
    dir + "/clips.txt",
    "-i",
    audio,
    "-i",
    "out/Astewrist.srt",
    "-map",
    "0:v:0",
    "-map",
    "1:a:0",
    "-map",
    "2:s:0",
    "-c:v",
    "copy",
    "-c:a",
    "copy",
    "-c:s",
    "mov_text",
    "-metadata:s:s:0",
    "language=eng",
    "-disposition:s:0",
    "0",
    "-movflags",
    "+faststart",
    master,
  );
  if (!complete(master, duration * fps))
    throw Error("Check the assembled master");

  // Also package the standalone 15-second Bluetooth Wearable & Power Nap excerpt (27.5s - 42.5s)!
  const bandClip = dir + "/27.5-42.5.mp4";
  if (fs.existsSync(bandClip)) {
    ffmpeg(
      "-i",
      bandClip,
      "-ss",
      "27.5",
      "-t",
      "15",
      "-i",
      audio,
      "-map",
      "0:v:0",
      "-map",
      "1:a:0",
      "-c:v",
      "copy",
      "-c:a",
      "aac",
      "-b:a",
      "192k",
      "-movflags",
      "+faststart",
      wearableExcerpt,
    );
  }

  // Music + SFX only 4K 120fps master (stream copy video, near-instant)
  ffmpeg(
    "-i",
    master,
    "-i",
    "public/score.wav",
    "-map",
    "0:v:0",
    "-map",
    "1:a:0",
    "-c:v",
    "copy",
    "-c:a",
    "aac",
    "-b:a",
    "192k",
    "-movflags",
    "+faststart",
    "out/Astewrist-instrumental-4K120.mp4",
  );

  // Supersampled 1080p24 lightweight shareable copy + captions
  ffmpeg(
    "-i",
    master,
    "-i",
    "out/Astewrist.srt",
    "-map",
    "0:v:0",
    "-map",
    "0:a:0",
    "-map",
    "1:s:0",
    "-vf",
    "fps=24,scale=1920:1080:flags=lanczos",
    "-c:v",
    "libx264",
    "-crf",
    "17",
    "-preset",
    "fast",
    "-pix_fmt",
    "yuv420p",
    "-c:a",
    "copy",
    "-c:s",
    "mov_text",
    "-metadata:s:s:0",
    "language=eng",
    "-disposition:s:0",
    "0",
    "-movflags",
    "+faststart",
    "out/Astewrist.mp4",
  );

  // Extract 4K cover thumbnail at 102.0s (Brand Signature with "Focus on what matters.")
  ffmpeg(
    "-ss",
    "102.0",
    "-i",
    master,
    "-frames:v",
    "1",
    "out/Astewrist-cover.png",
  );

  console.log("Finished", master, wearableExcerpt, "out/Astewrist.mp4", "and out/Astewrist-cover.png");
}
