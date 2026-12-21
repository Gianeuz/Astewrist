import {
  buildToneSchedule,
  type AlertToneStyle,
  type EscalationStage,
  type HapticPatternId,
} from '@astewrist/core';
import { renderEarbudPulse } from './earbud-synth.mjs';

export interface PlayEarbudToneOptions {
  patternId: HapticPatternId;
  stage?: EscalationStage;
  intensityPct?: number;
  volumePct?: number;
  toneStyle?: AlertToneStyle;
  repeat?: boolean;
}

type AudioContextCtor = typeof AudioContext;

let sharedCtx: AudioContext | null = null;
let repeatTimer: ReturnType<typeof setInterval> | null = null;
let activeBus: GainNode | null = null;
let activeSource: AudioBufferSourceNode | null = null;
let playbackGeneration = 0;

function getWebAudioContext(): AudioContext | null {
  if (typeof window === 'undefined') return null;
  const win = window as unknown as {
    AudioContext?: AudioContextCtor;
    webkitAudioContext?: AudioContextCtor;
  };
  const Ctor = win.AudioContext ?? win.webkitAudioContext;
  if (!Ctor) return null;

  if (!sharedCtx || sharedCtx.state === 'closed') {
    sharedCtx = new Ctor();
  }
  return sharedCtx;
}

/**
 * Unlocks / resumes the browser Web Audio context inside a user gesture handler
 * so subsequent timer or Realtime CLI alerts can sound in earbuds.
 */
export async function unlockEarbudAudio(): Promise<void> {
  try {
    const ctx = getWebAudioContext();
    if (ctx && ctx.state === 'suspended') {
      await ctx.resume();
    }
  } catch {
    // Ignore autoplay restrictions before first gesture
  }
}

function clearActiveNodes(): void {
  const ctx = sharedCtx;
  const source = activeSource;
  const bus = activeBus;
  activeSource = null;
  activeBus = null;

  if (bus && ctx && ctx.state === 'running') {
    try {
      const now = ctx.currentTime;
      bus.gain.cancelScheduledValues(now);
      bus.gain.setTargetAtTime(0.0001, now, 0.008);
    } catch {
      // Ignore teardown race
    }
  }
  if (source) {
    source.onended = null;
    try {
      source.stop(ctx ? ctx.currentTime + 0.025 : 0);
    } catch {
      // Ignore already-stopped source
    }
    try {
      source.disconnect();
    } catch {
      // Ignore already-disconnected source
    }
  }
  if (bus) {
    try {
      bus.disconnect();
    } catch {
      // Ignore already-disconnected bus
    }
  }
}

export function stopEarbudTone(): void {
  playbackGeneration += 1;
  if (repeatTimer) {
    clearInterval(repeatTimer);
    repeatTimer = null;
  }
  clearActiveNodes();
}

export async function playEarbudTonePattern(options: PlayEarbudToneOptions): Promise<void> {
  const {
    patternId,
    stage = 2,
    intensityPct,
    volumePct = 70,
    toneStyle = 'soft_toot',
    repeat = false,
  } = options;

  stopEarbudTone();
  const gen = playbackGeneration;

  const ctx = getWebAudioContext();
  if (!ctx) return;

  try {
    if (ctx.state === 'suspended') {
      await ctx.resume();
    }
  } catch {
    return;
  }

  if (gen !== playbackGeneration) return;

  const schedule = buildToneSchedule(patternId, stage, intensityPct, toneStyle);
  const masterVolume = Math.max(0.15, Math.min(1, volumePct / 100));

  // Render once and reuse the buffer for repeating alerts.
  const sampleRate = 16000;
  const cue = ctx.createBuffer(1, Math.ceil(schedule.cycleDurationMs * sampleRate / 1000), sampleRate);
  const samples = cue.getChannelData(0);
  for (const pulse of schedule.pulses) renderEarbudPulse(samples, sampleRate, toneStyle, pulse);

  const playCycle = () => {
    if (gen !== playbackGeneration || ctx.state !== 'running') return;
    clearActiveNodes();
    const source = ctx.createBufferSource();
    const bus = ctx.createGain();
    bus.gain.value = masterVolume * 0.55;
    source.buffer = cue;
    source.connect(bus);
    bus.connect(ctx.destination);
    source.onended = () => {
      try {
        source.disconnect();
        bus.disconnect();
      } catch {
        // Ignore teardown race
      }
      if (activeSource === source) activeSource = null;
      if (activeBus === bus) activeBus = null;
    };
    source.start();
    activeBus = bus;
    activeSource = source;
  };

  playCycle();

  if (repeat) {
    const loopEveryMs = Math.max(350, schedule.cycleDurationMs + schedule.repeatGapMs);
    repeatTimer = setInterval(() => {
      playCycle();
    }, loopEveryMs);
  }
}
