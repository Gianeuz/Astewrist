import { encodeGattHapticFrame, type EscalationStage, type HapticPatternId } from '@astewrist/core';
import { ASTEWRIST_BLE_GATT as gatt, type HapticPlaybackEvent } from '@astewrist/ble';

interface Characteristic extends EventTarget {
  value?: DataView;
  properties: { write: boolean; notify: boolean };
  writeValueWithResponse: (data: Uint8Array) => Promise<void>;
  writeValueWithoutResponse: (data: Uint8Array) => Promise<void>;
  startNotifications: () => Promise<unknown>;
  readValue: () => Promise<DataView>;
}
interface Device extends EventTarget {
  id: string;
  name?: string;
  gatt: {
    connected: boolean;
    connect(): Promise<unknown>;
    disconnect(): void;
    getPrimaryService(
      uuid: string,
    ): Promise<{ getCharacteristic(uuid: string): Promise<Characteristic> }>;
  };
}
interface Bluetooth {
  requestDevice(options: {
    filters: { services: string[] }[];
    optionalServices: string[];
  }): Promise<Device>;
}
const bluetooth = () =>
  typeof navigator === 'undefined'
    ? undefined
    : (navigator as Navigator & { bluetooth?: Bluetooth }).bluetooth;
export const supportsBrowserBand = () => !!bluetooth();

export async function chooseBand() {
  const api = bluetooth();
  if (!api) throw Error('Web Bluetooth unavailable');
  const device = await api.requestDevice({
    filters: [{ services: [gatt.SERVICE_UUID] }],
    optionalServices: [gatt.BATTERY_SERVICE_UUID],
  });
  try {
    await device.gatt.connect();
    const service = await device.gatt.getPrimaryService(gatt.SERVICE_UUID);
    const motor = await service.getCharacteristic(gatt.HAPTIC_CMD_CHAR_UUID);
    const tap = await service.getCharacteristic(gatt.TAP_EVENT_CHAR_UUID);
    await tap.startNotifications();
    let battery: Characteristic | undefined;
    let level: number | null = null;
    try {
      battery = await (
        await device.gatt.getPrimaryService(gatt.BATTERY_SERVICE_UUID)
      ).getCharacteristic(gatt.BATTERY_LEVEL_CHAR_UUID);
      const value = (await battery.readValue()).getUint8(0);
      if (value <= 100) level = value;
      if (battery.properties.notify) await battery.startNotifications();
    } catch {
      // Battery monitoring is optional. Preserve a successful read if notifications fail.
    }
    return new BrowserBand(device, motor, tap, battery, level);
  } catch (error) {
    device.gatt?.disconnect();
    throw error;
  }
}
export class BrowserBand {
  private cleanup = () => {};
  private queue: Promise<void> = Promise.resolve();
  private last: Uint8Array | null = null;
  constructor(
    readonly device: Device,
    private motor: Characteristic,
    private tap: Characteristic,
    private battery: Characteristic | undefined,
    readonly level: number | null,
  ) {}
  listen(
    onTap: () => void,
    onBattery: (level: number) => void,
    onDrop: () => void,
    publicEvent: (event: HapticPlaybackEvent | null) => void,
  ) {
    this.publish = publicEvent;
    const change = () => {
      const n = this.battery?.value?.getUint8(0);
      if (n != null && n <= 100) onBattery(n);
    };
    const tapped = () => {
      if (this.tap.value?.byteLength && [1, 2].includes(this.tap.value.getUint8(0))) onTap();
    };
    const drop = () => {
      this.cleanup();
      onDrop();
    };
    this.cleanup = () => {
      this.tap.removeEventListener('characteristicvaluechanged', tapped);
      this.battery?.removeEventListener('characteristicvaluechanged', change);
      this.device.removeEventListener('gattserverdisconnected', drop);
      this.publish = () => {};
    };
    this.tap.addEventListener('characteristicvaluechanged', tapped);
    this.battery?.addEventListener('characteristicvaluechanged', change);
    this.device.addEventListener('gattserverdisconnected', drop);
  }
  private publish: (event: HapticPlaybackEvent | null) => void = () => {};
  private send(frame: Uint8Array) {
    const write = () =>
      this.motor.properties.write
        ? this.motor.writeValueWithResponse(frame)
        : this.motor.writeValueWithoutResponse(frame);
    const task = this.queue.then(write).catch(() => write());
    this.queue = task.catch(() => this.device.gatt.disconnect());
    return task;
  }
  async sendHapticCommand(
    patternId: HapticPatternId,
    intensityPct: number,
    stage: EscalationStage = 1,
    repeat = false,
  ) {
    const frame = encodeGattHapticFrame(patternId, intensityPct, stage, repeat);
    this.last = frame;
    await this.send(frame);
    this.publish({
      patternId,
      intensityPct,
      stage,
      repeat,
      frameBytes: Array.from(frame),
      timestampMs: Date.now(),
    });
  }
  async stopHaptic() {
    if (!this.last) return;
    const frame = new Uint8Array([this.last[0], 0, this.last[2], 0]);
    this.last = null;
    await this.send(frame);
    this.publish(null);
  }
  async disconnectBand() {
    try {
      await this.stopHaptic();
    } finally {
      this.device.gatt.disconnect();
      this.cleanup();
    }
  }
}
