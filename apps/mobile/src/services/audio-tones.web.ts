import {
  buildToneSchedule,
  type AlertToneStyle,
  type EscalationStage,
  type HapticPatternId,
  type TonePulse,
} from '@astewrist/core';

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
let activeOscillators: OscillatorNode[] = [];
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
 * so subsequent timer, proximity, or Realtime CLI alerts can sound in earbuds.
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
  if (activeBus && ctx && ctx.state === 'running') {
    try {
      const now = ctx.currentTime;
      activeBus.gain.cancelScheduledValues(now);
      activeBus.gain.setTargetAtTime(0.0001, now, 0.008);
    } catch {
      // Ignore teardown race
    }
  }
  const toStop = activeOscillators;
  activeOscillators = [];
  activeBus = null;

  for (const osc of toStop) {
    try {
      osc.stop(ctx ? ctx.currentTime + 0.025 : 0);
    } catch {
      // Oscillator may already have ended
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

function schedulePulse(
  ctx: AudioContext,
  destination: AudioNode,
  baseTime: number,
  pulse: TonePulse,
  masterVolume: number,
  toneStyle: AlertToneStyle,
  tracked: OscillatorNode[],
): void {
  const startSec = baseTime + pulse.startMs / 1000;
  const durSec = Math.max(0.04, pulse.durationMs / 1000);
  const endSec = startSec + durSec;
  const peakGain = Math.max(0.02, Math.min(0.85, pulse.gain * masterVolume * 0.55));

  const attackSec = Math.min(0.014, durSec * 0.25);
  const releaseSec = Math.min(0.024, durSec * 0.35);

  const envGain = ctx.createGain();
  envGain.gain.setValueAtTime(0.0001, startSec);
  envGain.gain.linearRampToValueAtTime(peakGain, startSec + attackSec);
  envGain.gain.setValueAtTime(peakGain, Math.max(startSec + attackSec, endSec - releaseSec));
  envGain.gain.linearRampToValueAtTime(0.0001, endSec);
  envGain.connect(destination);

  // Fundamental oscillator
  const osc = ctx.createOscillator();
  osc.type = pulse.waveform;
  osc.frequency.setValueAtTime(pulse.frequencyHz, startSec);
  if (pulse.endFrequencyHz !== pulse.frequencyHz) {
    osc.frequency.linearRampToValueAtTime(pulse.endFrequencyHz, endSec);
  }
  osc.connect(envGain);

  // Warm 2nd harmonic gives soft earbud "toot" richness without harsh buzzing
  const overtone = ctx.createOscillator();
  const overtoneGain = ctx.createGain();
  overtone.type = 'sine';
  overtone.frequency.setValueAtTime(pulse.frequencyHz * 2, startSec);
  if (pulse.endFrequencyHz !== pulse.frequencyHz) {
    overtone.frequency.linearRampToValueAtTime(pulse.endFrequencyHz * 2, endSec);
  }
  overtoneGain.gain.setValueAtTime(toneStyle === 'low_hum' ? 0.28 : 0.16, startSec);
  overtone.connect(overtoneGain);
  overtoneGain.connect(envGain);

  // Optional 24Hz micro-vibrato for low-hum tactile motor mimic
  if (pulse.vibratoHz) {
    const lfo = ctx.createOscillator();
    const lfoGain = ctx.createGain();
    lfo.type = 'sine';
    lfo.frequency.setValueAtTime(pulse.vibratoHz, startSec);
    lfoGain.gain.setValueAtTime(pulse.frequencyHz * 0.02, startSec);
    lfo.connect(lfoGain);
    lfoGain.connect(osc.frequency);
    lfo.start(startSec);
    lfo.stop(endSec + 0.015);
    tracked.push(lfo);
  }

  osc.start(startSec);
  osc.stop(endSec + 0.015);
  overtone.start(startSec);
  overtone.stop(endSec + 0.015);

  tracked.push(osc, overtone);
}

/**
 * Plays an earbud-friendly synthesized "toot" sequence synchronized to a Astewrist
 * haptic pattern waveform using the browser Web Audio API.
 */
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

  const playCycle = () => {
    if (gen !== playbackGeneration) return;
    if (!sharedCtx || sharedCtx.state !== 'running') return;

    const filter = sharedCtx.createBiquadFilter();
    filter.type = 'lowpass';
    filter.frequency.value =
      toneStyle === 'crisp_beep' ? 2800 : toneStyle === 'low_hum' ? 760 : 1750;

    const bus = sharedCtx.createGain();
    bus.gain.value = 1;
    filter.connect(bus);
    bus.connect(sharedCtx.destination);

    const tracked: OscillatorNode[] = [];
    const baseTime = sharedCtx.currentTime + 0.015;
    for (const pulse of schedule.pulses) {
      schedulePulse(sharedCtx, filter, baseTime, pulse, masterVolume, toneStyle, tracked);
    }

    activeBus = bus;
    activeOscillators = tracked;
  };

  playCycle();

  if (repeat) {
    const loopEveryMs = Math.max(350, schedule.cycleDurationMs + schedule.repeatGapMs);
    repeatTimer = setInterval(() => {
      playCycle();
    }, loopEveryMs);
  }
}
