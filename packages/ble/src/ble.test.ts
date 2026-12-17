import { describe, expect, it } from 'vitest';
import { SimulatedBleTransport } from './simulated-transport';

describe('SimulatedBleTransport', () => {
  it('scans, connects, emits GATT haptic commands, and relays simulated wristband taps', async () => {
    const transport = new SimulatedBleTransport({ scanDelayMs: 0 });
    const states: string[] = [];
    const taps: string[] = [];
    const haptics: string[] = [];

    transport.onBandConnectionChange((s) => states.push(s));
    transport.onBandTap((e) => taps.push(e.kind));
    transport.onHapticCommand((h) => haptics.push(h ? `${h.patternId}:${h.stage}` : 'STOP'));

    const found = await transport.scanForBand();
    expect(found?.name).toBe('Astewrist Band');

    await transport.connectBand(found!.id);
    expect(transport.getConnectionState()).toBe('connected');
    expect(states).toContain('connected');

    await transport.sendHapticCommand('JOB_CRASH_ERROR', 95, 3, true);
    expect(haptics).toContain('JOB_CRASH_ERROR:3');
    expect(transport.getActiveHaptic()?.frameBytes).toEqual([0x05, 95, 3, 1]);

    transport.simulateBandTap('single');
    expect(taps).toEqual(['single']);

    await transport.stopHaptic();
    expect(haptics[haptics.length - 1]).toBe('STOP');
  });

  it('rejects haptic commands while band is disconnected and emits tag telemetry', async () => {
    const transport = new SimulatedBleTransport({ scanDelayMs: 0 });
    await expect(transport.sendHapticCommand('WELLNESS_NUDGE', 50)).rejects.toThrow();

    const packets: number[] = [];
    transport.onTelemetry((p) => {
      if (p.kind === 'tag') packets.push(p.rssiDbm);
    });

    transport.simulateTagSample('tag-ssd', { rssiDbm: -88, batteryPct: 41 });
    expect(packets).toEqual([-88]);
  });
});
