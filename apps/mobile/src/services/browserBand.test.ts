import { encodeGattHapticFrame } from '@astewrist/core';
import { vi, it, expect, afterEach } from 'vitest';
import { chooseBand } from './browserBand';
import { ASTEWRIST_BLE_GATT as ids } from '@astewrist/ble';
afterEach(() => {
  vi.unstubAllGlobals();
});
it.each([true, false])('pairs without battery, retries once, recovery %s', async (recover) => {
  const write = vi.fn().mockRejectedValue(Error('busy')).mockRejectedValueOnce(Error('busy'));
  if (recover) write.mockResolvedValueOnce(undefined);
  const disconnect = vi.fn();
  const device = {
    gatt: {
      connect: vi.fn(),
      disconnect,
      getPrimaryService: async (id: string) => {
        if (id === ids.BATTERY_SERVICE_UUID) throw Error('missing');
        return {
          getCharacteristic: async () => ({
            properties: { write: true },
            writeValueWithResponse: write,
            startNotifications: vi.fn(),
          }),
        };
      },
    },
  };
  vi.stubGlobal('navigator', { bluetooth: { requestDevice: async () => device } });
  const band = await chooseBand();
  expect(band.level).toBeNull();
  const result = band.sendHapticCommand('FIND_WRISTBAND', 70);
  if (recover) await result;
  else await expect(result).rejects.toThrow('busy');
  expect(write).toHaveBeenCalledTimes(2);
  expect(disconnect).toHaveBeenCalledTimes(recover ? 0 : 1);
});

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
          id === ids.HAPTIC_CMD_CHAR_UUID ? motor : id === ids.TAP_EVENT_CHAR_UUID ? tap : battery,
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
