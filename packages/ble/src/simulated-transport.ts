import {
  encodeGattHapticFrame,
  type BandConnectionState,
  type EscalationStage,
  type HapticPatternId,
} from '@astewrist/core';
import type {
  BandTapEvent,
  BleDeviceTelemetry,
  DiscoveredBand,
  HapticPlaybackEvent,
  HardwareTransport,
} from './transport';

export class SimulatedBleTransport implements HardwareTransport {
  readonly mode = 'simulated' as const;

  private bandConnection: BandConnectionState = 'disconnected';
  private bandId = 'pabantay-band-sim-01';
  private bandBatteryPct = 84;
  private activeHaptic: HapticPlaybackEvent | null = null;

  private connectionListeners = new Set<(s: BandConnectionState) => void>();
  private tapListeners = new Set<(e: BandTapEvent) => void>();
  private telemetryListeners = new Set<(p: BleDeviceTelemetry) => void>();
  private hapticListeners = new Set<(e: HapticPlaybackEvent | null) => void>();
  private scanDelayMs: number;

  constructor(options?: { scanDelayMs?: number; initialConnected?: boolean }) {
    this.scanDelayMs = options?.scanDelayMs ?? 600;
    if (options?.initialConnected) {
      this.bandConnection = 'connected';
    }
  }

  getConnectionState(): BandConnectionState {
    return this.bandConnection;
  }

  getActiveHaptic(): HapticPlaybackEvent | null {
    return this.activeHaptic;
  }

  async scanForBand(_timeoutMs = 3000): Promise<DiscoveredBand | null> {
    this.setBandConnection('scanning');
    if (this.scanDelayMs > 0) {
      await new Promise((resolve) => setTimeout(resolve, this.scanDelayMs));
    }
    this.setBandConnection('disconnected');
    return {
      id: this.bandId,
      name: 'Astewrist Band',
      rssiDbm: -46,
      batteryPct: this.bandBatteryPct,
    };
  }

  async connectBand(bandId: string): Promise<void> {
    this.bandId = bandId;
    this.setBandConnection('connecting');
    if (this.scanDelayMs > 0) {
      await new Promise((resolve) => setTimeout(resolve, Math.min(400, this.scanDelayMs)));
    }
    this.setBandConnection('connected');
    this.emitTelemetry({
      id: this.bandId,
      kind: 'band',
      rssiDbm: -46,
      batteryPct: this.bandBatteryPct,
      timestampMs: Date.now(),
    });
  }

  async disconnectBand(): Promise<void> {
    this.activeHaptic = null;
    this.emitHaptic(null);
    this.setBandConnection('disconnected');
  }

  async sendHapticCommand(
    patternId: HapticPatternId,
    intensityPct: number,
    stage: EscalationStage = 1,
    repeat = false,
  ): Promise<void> {
    if (this.bandConnection !== 'connected') {
      throw new Error('Astewrist Band is not connected');
    }
    const frame = encodeGattHapticFrame(patternId, intensityPct, stage, repeat);
    const event: HapticPlaybackEvent = {
      patternId,
      stage,
      intensityPct,
      repeat,
      frameBytes: Array.from(frame),
      timestampMs: Date.now(),
    };
    this.activeHaptic = event;
    this.emitHaptic(event);
  }

  async stopHaptic(): Promise<void> {
    this.activeHaptic = null;
    this.emitHaptic(null);
  }

  simulateBandTap(kind: 'single' | 'double' = 'single'): void {
    const evt: BandTapEvent = { kind, timestampMs: Date.now() };
    this.tapListeners.forEach((cb) => cb(evt));
  }

  simulateBandBattery(batteryPct: number): void {
    this.bandBatteryPct = Math.max(0, Math.min(100, Math.round(batteryPct)));
    this.emitTelemetry({
      id: this.bandId,
      kind: 'band',
      rssiDbm: -48,
      batteryPct: this.bandBatteryPct,
      timestampMs: Date.now(),
    });
  }

  simulateBandDrop(): void {
    this.activeHaptic = null;
    this.emitHaptic(null);
    this.setBandConnection('disconnected');
  }

  onBandConnectionChange(cb: (state: BandConnectionState) => void): () => void {
    this.connectionListeners.add(cb);
    return () => this.connectionListeners.delete(cb);
  }

  onBandTap(cb: (event: BandTapEvent) => void): () => void {
    this.tapListeners.add(cb);
    return () => this.tapListeners.delete(cb);
  }

  onTelemetry(cb: (packet: BleDeviceTelemetry) => void): () => void {
    this.telemetryListeners.add(cb);
    return () => this.telemetryListeners.delete(cb);
  }

  onHapticCommand(cb: (event: HapticPlaybackEvent | null) => void): () => void {
    this.hapticListeners.add(cb);
    return () => this.hapticListeners.delete(cb);
  }

  private setBandConnection(state: BandConnectionState): void {
    this.bandConnection = state;
    this.connectionListeners.forEach((cb) => cb(state));
  }

  private emitTelemetry(packet: BleDeviceTelemetry): void {
    this.telemetryListeners.forEach((cb) => cb(packet));
  }

  private emitHaptic(event: HapticPlaybackEvent | null): void {
    this.hapticListeners.forEach((cb) => cb(event));
  }
}
