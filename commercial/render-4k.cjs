// Render each shot group at 120 fps. Keep the soundtrack continuous across cuts.
const { execFileSync } = require("node:child_process");
const fs = require("node:fs");
const path = require("node:path");
const { musicLevel } = require("./mix.cjs");

process.chdir(__dirname);
const cuts = [0, 12, 24, 36, 50, 66, 78, 88, 102];
const duration = cuts.at(-1);
const fps = 120;
const sampleRate = 48000;
const dir = "out/uhd";
const audio = dir + "/soundtrack.m4a";
const master = "out/Astewrist-4K120.mp4";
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
    { maxBuffer: 64 * 1024 * 1024 },
  );
  if (data.length !== duration * sampleRate * 2 * 4)
    throw Error(name + " duration differs from the film");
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
      "volume=3.2dB,alimiter=limit=0.85:attack=5:release=100:level=false:latency=true",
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
  const name = start + "-" + end + ".mp4";
  const file = dir + "/" + name;
  const frames = (end - start) * fps;
  if (!resume || !complete(file, frames)) {
    execFileSync(
      path.resolve("node_modules/.bin/remotion"),
      [
        "render",
        "index.jsx",
        "Astewrist120",
        file,
        "--scale=2",
        "--frames=" + start * fps + "-" + (end * fps - 1),
        "--muted",
        "--crf=15",
        "--x264-preset=veryfast",
        "--jpeg-quality=96",
        "--concurrency=3",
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
  console.log("Finished", master);
}
