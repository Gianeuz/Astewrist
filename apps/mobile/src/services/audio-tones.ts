import { createAudioPlayer, setAudioModeAsync, type AudioPlayer, type AudioSource } from 'expo-audio';
import {
  buildToneSchedule,
  type AlertToneStyle,
  type EscalationStage,
  type HapticPatternId,
} from '@astewrist/core';

export interface PlayEarbudToneOptions {
  patternId: HapticPatternId;
  stage?: EscalationStage;
  intensityPct?: number;
  volumePct?: number;
  toneStyle?: AlertToneStyle;
  repeat?: boolean;
}

type CueKey =
  | 'wellness_nudge'
  | 'low_battery'
  | 'wakeup_stage1'
  | 'wakeup_stage2'
  | 'wakeup_stage3'
  | 'connection_lost'
  | 'job_crash'
  | 'find_wristband';

const NATIVE_CUE_ASSETS: Record<AlertToneStyle, Record<CueKey, AudioSource>> = {
  soft_toot: {
    wellness_nudge: require('../../assets/audio/tones/soft_toot_wellness_nudge.wav'),
    low_battery: require('../../assets/audio/tones/soft_toot_low_battery.wav'),
    wakeup_stage1: require('../../assets/audio/tones/soft_toot_wakeup_stage1.wav'),
    wakeup_stage2: require('../../assets/audio/tones/soft_toot_wakeup_stage2.wav'),
    wakeup_stage3: require('../../assets/audio/tones/soft_toot_wakeup_stage3.wav'),
    connection_lost: require('../../assets/audio/tones/soft_toot_connection_lost.wav'),
    job_crash: require('../../assets/audio/tones/soft_toot_job_crash.wav'),
    find_wristband: require('../../assets/audio/tones/soft_toot_find_wristband.wav'),
  },
  crisp_beep: {
    wellness_nudge: require('../../assets/audio/tones/crisp_beep_wellness_nudge.wav'),
    low_battery: require('../../assets/audio/tones/crisp_beep_low_battery.wav'),
    wakeup_stage1: require('../../assets/audio/tones/crisp_beep_wakeup_stage1.wav'),
    wakeup_stage2: require('../../assets/audio/tones/crisp_beep_wakeup_stage2.wav'),
    wakeup_stage3: require('../../assets/audio/tones/crisp_beep_wakeup_stage3.wav'),
    connection_lost: require('../../assets/audio/tones/crisp_beep_connection_lost.wav'),
    job_crash: require('../../assets/audio/tones/crisp_beep_job_crash.wav'),
    find_wristband: require('../../assets/audio/tones/crisp_beep_find_wristband.wav'),
  },
  low_hum: {
    wellness_nudge: require('../../assets/audio/tones/low_hum_wellness_nudge.wav'),
    low_battery: require('../../assets/audio/tones/low_hum_low_battery.wav'),
    wakeup_stage1: require('../../assets/audio/tones/low_hum_wakeup_stage1.wav'),
    wakeup_stage2: require('../../assets/audio/tones/low_hum_wakeup_stage2.wav'),
    wakeup_stage3: require('../../assets/audio/tones/low_hum_wakeup_stage3.wav'),
    connection_lost: require('../../assets/audio/tones/low_hum_connection_lost.wav'),
    job_crash: require('../../assets/audio/tones/low_hum_job_crash.wav'),
    find_wristband: require('../../assets/audio/tones/low_hum_find_wristband.wav'),
  },
};

function resolveCueKey(patternId: HapticPatternId, stage: EscalationStage): CueKey {
  switch (patternId) {
    case 'WELLNESS_NUDGE':
      return 'wellness_nudge';
    case 'LOW_BATTERY':
      return 'low_battery';
    case 'TIMER_JOB_WAKEUP':
      return stage === 1 ? 'wakeup_stage1' : stage === 2 ? 'wakeup_stage2' : 'wakeup_stage3';
    case 'CONNECTION_LOST':
      return 'connection_lost';
    case 'JOB_CRASH_ERROR':
      return 'job_crash';
    case 'FIND_WRISTBAND':
      return 'find_wristband';
  }
}

let audioModeConfigured = false;
let activePlayer: AudioPlayer | null = null;
let repeatTimer: ReturnType<typeof setInterval> | null = null;
let playbackGeneration = 0;

/**
 * Configures native audio session so Bluetooth earbuds duck music smoothly
 * and still play cues when the device ringer switch is muted.
 */
export async function unlockEarbudAudio(): Promise<void> {
  if (audioModeConfigured) return;
  try {
    await setAudioModeAsync({
      playsInSilentMode: true,
      interruptionMode: 'duckOthers',
      allowsRecording: false,
      shouldPlayInBackground: false,
    });
    audioModeConfigured = true;
  } catch {
    // Ignore on unsupported simulators
  }
}

function releaseActivePlayer(): void {
  if (!activePlayer) return;
  const player = activePlayer;
  activePlayer = null;
  try {
    player.pause();
    player.remove();
  } catch {
    // Player may already be released
  }
}

export function stopEarbudTone(): void {
  playbackGeneration += 1;
  if (repeatTimer) {
    clearInterval(repeatTimer);
    repeatTimer = null;
  }
  releaseActivePlayer();
}

/**
 * Plays synthesized earbud chime audio cues on iOS & Android via expo-audio,
 * matching the exact waveform cadence and escalation of Astewrist's haptic patterns.
 */
export async function playEarbudTonePattern(options: PlayEarbudToneOptions): Promise<void> {
  const {
    patternId,
    stage = 2,
    intensityPct = 75,
    volumePct = 70,
    toneStyle = 'soft_toot',
    repeat = false,
  } = options;

  stopEarbudTone();
  const gen = playbackGeneration;

  await unlockEarbudAudio();
  if (gen !== playbackGeneration) return;

  const schedule = buildToneSchedule(patternId, stage, intensityPct, toneStyle);
  const cueKey = resolveCueKey(patternId, stage);
  const asset = NATIVE_CUE_ASSETS[toneStyle][cueKey];
  const resolvedVolume = Math.max(
    0.18,
    Math.min(1, (volumePct / 100) * (0.45 + 0.55 * (intensityPct / 100))),
  );

  try {
    const player = createAudioPlayer(asset);
    player.volume = resolvedVolume;
    player.loop = false;
    activePlayer = player;
    player.play();

    if (repeat) {
      const loopEveryMs = Math.max(400, schedule.cycleDurationMs + schedule.repeatGapMs);
      repeatTimer = setInterval(() => {
        if (gen !== playbackGeneration || !activePlayer) return;
        try {
          void activePlayer.seekTo(0).then(() => {
            if (gen === playbackGeneration && activePlayer) {
              activePlayer.play();
            }
          });
        } catch {
          // Ignore seek race
        }
      }, loopEveryMs);
    }
  } catch {
    // Ignore unsupported audio runtime
  }
}
