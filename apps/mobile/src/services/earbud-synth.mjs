// @ts-check
// Both the web player and the native WAV generator use the same voice per
// saved style ID. Keep each note within its original vibration interval.
/**
 * @param {Float32Array} samples
 * @param {number} sampleRate
 * @param {import('@astewrist/core').AlertToneStyle} style
 * @param {Pick<import('@astewrist/core').TonePulse, 'startMs' | 'durationMs' | 'frequencyHz' | 'endFrequencyHz' | 'gain' | 'vibratoHz'>} pulse
 */
export function renderEarbudPulse(samples, sampleRate, style, pulse) {
  const start = Math.round(pulse.startMs * sampleRate / 1000);
  const count = Math.round(pulse.durationMs * sampleRate / 1000);
  const deep = style === 'low_hum';
  const ping = style === 'crisp_beep';
  const attack = Math.min(count / 4, sampleRate * (deep ? 0.025 : ping ? 0.004 : 0.009));
  const release = Math.min(count / 3, sampleRate * (deep ? 0.065 : 0.04));
  let phase = 0;
  for (let i = 0; i < count; i++) {
    const t = i / sampleRate;
    const progress = i / count;
    const hz = pulse.frequencyHz + (pulse.endFrequencyHz - pulse.frequencyHz) * progress;
    const vibrato = pulse.vibratoHz ? 0.006 * Math.sin(2 * Math.PI * pulse.vibratoHz * t) : 0;
    phase += 2 * Math.PI * hz * (1 + vibrato) / sampleRate;
    const edge = Math.min(1, i / attack, (count - 1 - i) / release);
    const envelope = 0.5 - 0.5 * Math.cos(Math.PI * edge);
    let voice;
    if (deep) {
      // Deep Pulse has a rounded bass note and a warm second harmonic.
      voice = (0.76 * Math.sin(phase) + 0.24 * Math.sin(2 * phase)) * (1 - 0.38 * progress);
    } else if (ping) {
      // Clear Ping has a quick attack and a bright, short-lived overtone.
      voice = (0.86 * Math.sin(phase) + 0.14 * Math.sin(3 * phase) * Math.exp(-32 * t))
        * Math.exp(-1.65 * progress);
    } else {
      // Soft Chime has a bell-like partial that fades before the fundamental.
      voice = (0.82 * Math.sin(phase) + 0.18 * Math.sin(2.01 * phase) * Math.exp(-18 * t))
        * Math.exp(-1.15 * progress);
    }
    samples[start + i] = voice * envelope * pulse.gain;
  }
}
