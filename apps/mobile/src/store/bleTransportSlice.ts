import { chooseBand } from '../services/browserBand';
import { stopLocalAlertOutput } from '../services/haptics';
import { type Runtime, createTransport, INITIAL_BAND, AstewristStoreState } from './runtime';
export function bleTransportSlice({
  get,
  set,
  clearPreviewTimer,
  pushLog,
  dispatchAlertEngine,
  runSafetyNetCheck,
}: Runtime): Pick<
  AstewristStoreState,
  | 'physical'
  | 'transport'
  | 'band'
  | 'bandFoundNearby'
  | 'initializeTransportListeners'
  | 'scanForBand'
  | 'connectBand'
  | 'pairBrowserBand'
  | 'disconnectBand'
  | 'findMyWristband'
> {
  return {
    physical: null,
    transport: createTransport(),
    band: INITIAL_BAND,
    bandFoundNearby: false,
    initializeTransportListeners: () => {
      const { transport } = get();
      const unsubConn = transport.onBandConnectionChange((connectionState) => {
        if (get().physical) return;
        const nowMs = Date.now();
        set((s) => ({
          band: {
            ...s.band,
            connectionState,
            // Finishing a scan is not a dropped connection.
            disconnectedSinceMs:
              connectionState === 'connected'
                ? null
                : s.band.connectionState === 'connected'
                  ? nowMs
                  : s.band.disconnectedSinceMs,
          },
          activeHaptic: connectionState === 'connected' ? s.activeHaptic : null,
          lastToastMessage: connectionState === 'disconnected' ? null : s.lastToastMessage,
        }));
        dispatchAlertEngine({ type: 'BAND_CONNECTION_CHANGED', connectionState }, nowMs);
        runSafetyNetCheck(nowMs);
      });

      const unsubTap = transport.onBandTap(() => {
        get().confirmTopAlert('wristband_tap');
      });

      const unsubHaptic = transport.onHapticCommand((evt) => {
        if (get().physical) return;
        if (!evt || get().band.connectionState === 'connected') set({ activeHaptic: evt });
      });

      const unsubTelemetry = transport.onTelemetry((packet) => {
        const nowMs = packet.timestampMs;
        if (get().physical) return;
        if (get().band.connectionState !== 'connected' || packet.id !== get().band.id) return;
        set((s) => ({
          band: {
            ...s.band,
            batteryPct: packet.batteryPct,
            rssiDbm: packet.rssiDbm,
            lastSyncedAtMs: nowMs,
          },
        }));
        runSafetyNetCheck(nowMs);
      });

      return () => {
        unsubConn();
        unsubTap();
        unsubHaptic();
        unsubTelemetry();
        clearPreviewTimer();
        stopLocalAlertOutput();
      };
    },

    scanForBand: async () => {
      const found = await get().transport.scanForBand();
      set({ bandFoundNearby: Boolean(found) });
    },

    connectBand: async () => {
      if (get().physical || get().band.connectionState !== 'disconnected') return;
      set({ band: INITIAL_BAND });
      await get().transport.connectBand(get().band.id);
      if (get().band.connectionState !== 'connected') return;
      set({ bandFoundNearby: false, lastToastMessage: 'Simulated wristband connected.' });
      pushLog('devices', 'Simulated wristband connected', 'Demo link active', 'success');
      runSafetyNetCheck(Date.now());
    },

    pairBrowserBand: async () => {
      const before = get().transport;
      if (get().band.connectionState !== 'disconnected') return;
      set((s) => ({ band: { ...s.band, connectionState: 'connecting' } }));
      try {
        const physical = await chooseBand();
        if (before !== get().transport || !physical.device.gatt.connected) {
          await physical.disconnectBand();
          throw Error('Device unavailable');
        }
        physical.listen(
          () => get().confirmTopAlert('wristband_tap'),
          (level) => {
            if (get().physical === physical)
              set((s) => ({ band: { ...s.band, batteryPct: level, lastSyncedAtMs: Date.now() } }));
          },
          () => {
            if (get().physical !== physical) return;
            set({
              physical: null,
              activeHaptic: null,
              band: { ...INITIAL_BAND, disconnectedSinceMs: Date.now() },
            });
            dispatchAlertEngine({
              type: 'BAND_CONNECTION_CHANGED',
              connectionState: 'disconnected',
            });
          },
          (evt) => {
            if (get().physical === physical) set({ activeHaptic: evt });
          },
        );
        set({
          physical,
          band: {
            ...INITIAL_BAND,
            id: physical.device.id,
            name: physical.device.name || 'Astewrist Band',
            firmwareVersion: '',
            connectionState: 'connected',
            batteryPct: physical.level,
            lastSyncedAtMs: Date.now(),
          },
        });
        dispatchAlertEngine({ type: 'BAND_CONNECTION_CHANGED', connectionState: 'connected' });
        pushLog('devices', 'Bluetooth band connected', get().band.name, 'success');
      } catch (error) {
        if (before === get().transport) set({ band: INITIAL_BAND });
        throw error;
      }
    },
    disconnectBand: async () => {
      const physical = get().physical;
      if (physical) {
        try {
          await physical.disconnectBand();
        } catch {}
        if (get().physical === physical) {
          set({ physical: null, activeHaptic: null, band: INITIAL_BAND });
          dispatchAlertEngine({ type: 'BAND_CONNECTION_CHANGED', connectionState: 'disconnected' });
        }
        return;
      }
      await get().transport.disconnectBand();
    },

    findMyWristband: async () => {
      if (get().band.connectionState !== 'connected') return;
      await get().previewPattern('FIND_WRISTBAND', 3, 'Find My Wristband command sent.');
    },
  };
}
