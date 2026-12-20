#!/usr/bin/env node
/**
 * Deterministically synthesizes compact 16kHz mono PCM WAV earbud "toot" cues
 * for native iOS/Android playback (expo-audio), matching @astewrist/core waveformsMs
 * and buildToneSchedule() parameters.
 *
 * Web uses real-time Web Audio API synthesis (zero WAV bundle cost on web).
 */
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const OUT_DIR = path.resolve(__dirname, '../apps/mobile/assets/audio');

const SAMPLE_RATE = 16_000;

/** Mirrors packages/core/src/haptics/patterns.ts */
const CUE_SPECS = [
  {
    key: 'wellness_nudge',
    waveformMs: [100, 100, 100],
    cueHz: [520, 590],
    glide: 1.0,
    gain: 0.55,
    critical: false,
  },
  {
    key: 'low_battery',
    waveformMs: [120, 150, 120],
    cueHz: [470, 380],
    glide: 0.96,
    gain: 0.62,
    critical: false,
  },
  {
    key: 'wakeup_stage1',
    waveformMs: [120, 600, 120],
    cueHz: [440, 465],
    glide: 1.03,
    gain: 0.45,
    critical: false,
  },
  {
    key: 'wakeup_stage2',
    waveformMs: [180, 320, 180, 320, 180],
    cueHz: [520, 555, 590],
    glide: 1.03,
    gain: 0.68,
    critical: false,
  },
  {
    key: 'wakeup_stage3',
    waveformMs: [340, 120, 340, 120, 420],
    cueHz: [620, 665, 720],
    glide: 1.03,
    gain: 0.88,
    critical: false,
  },
  {
    key: 'connection_lost',
    waveformMs: [850],
    cueHz: [365],
    glide: 0.84,
    gain: 0.76,
    critical: false,
  },
  {
    key: 'job_crash',
    waveformMs: [100, 80, 100, 80, 160],
    cueHz: [700, 650, 520],
    glide: 0.94,
    gain: 0.86,
    critical: true,
  },
  {
    key: 'find_wristband',
    waveformMs: [250, 80, 250, 80, 250],
    cueHz: [760, 600, 760],
    glide: 1.0,
    gain: 0.9,
    critical: true,
  },
];

const STYLES = [
  { id: 'soft_toot', pitchScale: 1.0 },
  { id: 'crisp_beep', pitchScale: 1.26 },
  { id: 'low_hum', pitchScale: 0.46 },
];

function triangleSample(phase) {
  return (2 / Math.PI) * Math.asin(Math.sin(phase));
}

function renderCuePcm(spec, style) {
  const tailMs = 30;
  const totalMs = spec.waveformMs.reduce((a, b) => a + b, 0) + tailMs;
  const totalSamples = Math.ceil((totalMs / 1000) * SAMPLE_RATE);
  const pcm = new Float32Array(totalSamples);

  let cursorMs = 0;
  let pulseIdx = 0;

  for (let segIdx = 0; segIdx < spec.waveformMs.length; segIdx++) {
    const durMs = spec.waveformMs[segIdx];
    if (segIdx % 2 === 0 && durMs > 0) {
      const startSample = Math.floor((cursorMs / 1000) * SAMPLE_RATE);
      const count = Math.floor((durMs / 1000) * SAMPLE_RATE);
      const rawHz = spec.cueHz[pulseIdx % spec.cueHz.length];
      const f0 = Math.max(150, rawHz * style.pitchScale);
      const f1 = Math.max(130, f0 * spec.glide);

      const attackSamples = Math.max(1, Math.min(Math.floor(count * 0.25), Math.floor(0.014 * SAMPLE_RATE)));
      const releaseSamples = Math.max(1, Math.min(Math.floor(count * 0.35), Math.floor(0.022 * SAMPLE_RATE)));

      let phase = 0;
      for (let n = 0; n < count; n++) {
        const idx = startSample + n;
        if (idx >= totalSamples) break;
        const progress = count > 1 ? n / (count - 1) : 0;
        const tSec = n / SAMPLE_RATE;

        let freq = f0 + (f1 - f0) * progress;
        if (style.id === 'low_hum') {
          freq *= 1 + 0.018 * Math.sin(2 * Math.PI * 24 * tSec);
        }

        phase += (2 * Math.PI * freq) / SAMPLE_RATE;

        // Raised-cosine envelope prevents clicks
        let env = 1.0;
        if (n < attackSamples) {
          env = 0.5 - 0.5 * Math.cos((Math.PI * n) / attackSamples);
        } else if (n > count - releaseSamples) {
          const rem = count - n;
          env = 0.5 - 0.5 * Math.cos((Math.PI * rem) / releaseSamples);
        }

        let sample = 0;
        if (style.id === 'soft_toot') {
          const base = spec.critical ? triangleSample(phase) * 0.65 + Math.sin(phase) * 0.35 : Math.sin(phase);
          sample = base * 0.8 + Math.sin(2 * phase) * 0.16 + Math.sin(3 * phase) * 0.04;
        } else if (style.id === 'crisp_beep') {
          sample = triangleSample(phase) * 0.85 + Math.sin(2 * phase) * 0.15;
        } else {
          // low_hum: warm tactile motor buzz mimic with subtle 24Hz tremolo
          const tremolo = 0.92 + 0.08 * Math.sin(2 * Math.PI * 24 * tSec);
          sample = (triangleSample(phase) * 0.72 + Math.sin(2 * phase) * 0.28) * tremolo;
        }

        pcm[idx] += sample * env * spec.gain * 0.78;
      }
      pulseIdx++;
    }
    cursorMs += durMs;
  }

  return pcm;
}

function encodeWav16(pcm) {
  const dataSize = pcm.length * 2;
  const buf = Buffer.alloc(44 + dataSize);
  buf.write('RIFF', 0);
  buf.writeUInt32LE(36 + dataSize, 4);
  buf.write('WAVE', 8);
  buf.write('fmt ', 12);
  buf.writeUInt32LE(16, 16); // PCM chunk size
  buf.writeUInt16LE(1, 20); // Linear PCM
  buf.writeUInt16LE(1, 22); // Mono
  buf.writeUInt32LE(SAMPLE_RATE, 24);
  buf.writeUInt32LE(SAMPLE_RATE * 2, 28); // Byte rate
  buf.writeUInt16LE(2, 32); // Block align
  buf.writeUInt16LE(16, 34); // Bits per sample
  buf.write('data', 36);
  buf.writeUInt32LE(dataSize, 40);

  for (let i = 0; i < pcm.length; i++) {
    const clamped = Math.max(-0.98, Math.min(0.98, pcm[i]));
    buf.writeInt16LE(Math.round(clamped * 32767), 44 + i * 2);
  }
  return buf;
}

fs.mkdirSync(OUT_DIR, { recursive: true });

let totalBytes = 0;
let fileCount = 0;

for (const style of STYLES) {
  for (const spec of CUE_SPECS) {
    const pcm = renderCuePcm(spec, style);
    const wav = encodeWav16(pcm);
    const filename = `${style.id}_${spec.key}.wav`;
    fs.writeFileSync(path.join(OUT_DIR, filename), wav);
    totalBytes += wav.length;
    fileCount += 1;
  }
}

console.log(`Generated ${fileCount} earbud WAV cues in ${OUT_DIR} (${(totalBytes / 1024).toFixed(1)} KB total).`);
