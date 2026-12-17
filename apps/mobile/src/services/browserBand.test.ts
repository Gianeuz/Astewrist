import { it, expect, vi } from 'vitest';
import { chooseBand } from './browserBand';
import { ASTEWRIST_BLE_GATT as gatt } from '@astewrist/ble';
import { encodeGattHapticFrame } from '@astewrist/core';

it('uses the selected GATT device for battery, tap, motor and disconnect', async () => {
  const write = vi.fn(async (_value: Uint8Array) => {});
  const tap = Object.assign(new EventTarget(), {
    value: new DataView(Uint8Array.of(1).buffer),
    startNotifications: async () => {},
  });
  const battery = Object.assign(new EventTarget(), {
    properties: { notify: false },
    readValue: async () => new DataView(Uint8Array.of(71).buffer),
  });
  const motor = { properties: { write: true }, writeValueWithResponse: write };
  const device = Object.assign(new EventTarget(), {
    id: 'test',
    gatt: {
      connect: async () => {},
      connected: true,
      disconnect: () => device.dispatchEvent(new Event('gattserverdisconnected')),
      getPrimaryService: async () => ({
        getCharacteristic: async (id: string) =>
          id === gatt.HAPTIC_CMD_CHAR_UUID
            ? motor
            : id === gatt.TAP_EVENT_CHAR_UUID
              ? tap
              : battery,
      }),
    },
  });
  vi.stubGlobal('navigator', { bluetooth: { requestDevice: async () => device } });
  try {
    const band = await chooseBand();
    expect(band.level).toBe(71);
    const ack = vi.fn(),
      drop = vi.fn();
    band.listen(ack, vi.fn(), drop, vi.fn());
    await band.sendHapticCommand('TIMER_JOB_WAKEUP', 55, 2, true);
    expect(write).toHaveBeenCalledWith(encodeGattHapticFrame('TIMER_JOB_WAKEUP', 55, 2, true));
    tap.dispatchEvent(new Event('characteristicvaluechanged'));
    expect(ack).toHaveBeenCalledOnce();
    await band.disconnectBand();
    expect(drop).toHaveBeenCalledOnce();
    expect(write.mock.calls[1][0][1]).toBe(0);
    tap.dispatchEvent(new Event('characteristicvaluechanged'));
    expect(ack).toHaveBeenCalledOnce();
  } finally {
    vi.unstubAllGlobals();
  }
});
