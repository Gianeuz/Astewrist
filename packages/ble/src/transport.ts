import type { BandConnectionState, EscalationStage, HapticPatternId } from '@astewrist/core';

/**
 * BLE GATT Service & Characteristic UUIDs for future Phase 4 ESP32 / nRF52 Astewrist Band hardware.
 */
export const ASTEWRIST_BLE_GATT = {
  SERVICE_UUID: '6e400001-b5a3-f393-e0a9-e50e24dcca9e',
  HAPTIC_CMD_CHAR_UUID: '6e400002-b5a3-f393-e0a9-e50e24dcca9e',
  TAP_EVENT_CHAR_UUID: '6e400003-b5a3-f393-e0a9-e50e24dcca9e',
  BATTERY_SERVICE_UUID: '0000180f-0000-1000-8000-00805f9b34fb',
  BATTERY_LEVEL_CHAR_UUID: '00002a19-0000-1000-8000-00805f9b34fb',
  TAG_MANUFACTURER_ID: 0xffff,
} as const;

export interface DiscoveredBand {
  id: string;
  name: string;
  rssiDbm: number;
  batteryPct: number;
}

export interface BleDeviceTelemetry {
  id: string;
  kind: 'band' | 'tag';
  rssiDbm: number;
  batteryPct: number;
  motionDetected?: boolean;
  locationLabel?: string;
  timestampMs: number;
}

export interface BandTapEvent {
  kind: 'single' | 'double';
  timestampMs: number;
}

export interface HapticPlaybackEvent {
  patternId: HapticPatternId;
  stage: EscalationStage;
  intensityPct: number;
  repeat: boolean;
  frameBytes: number[];
  timestampMs: number;
}

/**
 * Platform-agnostic Hardware/BLE Transport interface.
 * UI & state machines strictly depend on this abstraction so Simulated Demo Mode and
 * Phase 4 physical ESP32/BLE hardware execute the exact same code paths.
 */
export interface HardwareTransport {
  readonly mode: 'simulated' | 'native_ble';

  scanForBand(timeoutMs?: number): Promise<DiscoveredBand | null>;
  connectBand(bandId: string): Promise<void>;
  disconnectBand(): Promise<void>;
  sendHapticCommand(
    patternId: HapticPatternId,
    intensityPct: number,
    stage?: EscalationStage,
    repeat?: boolean,
  ): Promise<void>;
  stopHaptic(): Promise<void>;

  startTagScanning(tagIds: string[]): Promise<void>;
  stopTagScanning(): Promise<void>;
  pingTag(tagId: string): Promise<void>;

  onBandConnectionChange(cb: (state: BandConnectionState) => void): () => void;
  onBandTap(cb: (event: BandTapEvent) => void): () => void;
  onTelemetry(cb: (packet: BleDeviceTelemetry) => void): () => void;
  onHapticCommand(cb: (event: HapticPlaybackEvent | null) => void): () => void;
}
