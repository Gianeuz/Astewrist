import type { BandConnectionState, EscalationStage, HapticPatternId } from '@astewrist/core';
import {
  ASTEWRIST_BLE_GATT,
  type BandTapEvent,
  type BleDeviceTelemetry,
  type DiscoveredBand,
  type HapticPlaybackEvent,
  type HardwareTransport,
} from './transport';

/**
 * Phase 4 Hardware Integration Stub for react-native-ble-plx (Expo Dev Build).
 * Conforms strictly to HardwareTransport so swapping from SimulatedBleTransport
 * requires zero UI or state-machine changes once physical ESP32/nRF52 hardware is ready.
 */
export class RealBleTransport implements HardwareTransport {
  readonly mode = 'native_ble' as const;
  readonly gattSpec = ASTEWRIST_BLE_GATT;

  async scanForBand(): Promise<DiscoveredBand | null> {
    throw new Error(
      'RealBleTransport requires an Expo Dev Build with react-native-ble-plx (Phase 4). Switch to SimulatedBleTransport for Demo Mode.',
    );
  }

  async connectBand(): Promise<void> {
    throw new Error('RealBleTransport.connectBand is scheduled for Phase 4 hardware integration.');
  }

  async disconnectBand(): Promise<void> {
    // No-op in stub
  }

  async sendHapticCommand(
    _patternId: HapticPatternId,
    _intensityPct: number,
    _stage?: EscalationStage,
    _repeat?: boolean,
  ): Promise<void> {
    throw new Error('RealBleTransport.sendHapticCommand requires physical BLE peripheral.');
  }

  async stopHaptic(): Promise<void> {
    // No-op in stub
  }

  async startTagScanning(): Promise<void> {
    throw new Error('RealBleTransport.startTagScanning is scheduled for Phase 4.');
  }

  async stopTagScanning(): Promise<void> {
    // No-op in stub
  }

  async pingTag(): Promise<void> {
    throw new Error('RealBleTransport.pingTag is scheduled for Phase 4.');
  }

  onBandConnectionChange(_cb: (state: BandConnectionState) => void): () => void {
    return () => undefined;
  }

  onBandTap(_cb: (event: BandTapEvent) => void): () => void {
    return () => undefined;
  }

  onTelemetry(_cb: (packet: BleDeviceTelemetry) => void): () => void {
    return () => undefined;
  }

  onHapticCommand(_cb: (event: HapticPlaybackEvent | null) => void): () => void {
    return () => undefined;
  }
}
