import { create } from 'zustand';
import { getTopActiveAlert, type AlertItem } from '@astewrist/core';
import { createRuntime, type AstewristStoreState } from './runtime';
export type { AstewristStoreState, PermissionsState, LocalAlertPlaybackState } from './runtime';
import { preferencesSlice } from './preferencesSlice';
import { bleTransportSlice } from './bleTransportSlice';
import { sessionSlice } from './sessionSlice';
import { alertEngineSlice } from './alertEngineSlice';
import { cloudSyncSlice } from './cloudSyncSlice';
import { demoSlice } from './demoSlice';
export const useAstewristStore = create<AstewristStoreState>((_set, _get, api) => {
  const runtime = createRuntime(api);
  return {
    ...preferencesSlice(runtime),
    ...bleTransportSlice(runtime),
    ...sessionSlice(runtime),
    ...alertEngineSlice(runtime),
    ...cloudSyncSlice(runtime),
    ...demoSlice(runtime),
  };
});
export function selectTopAlert(state: AstewristStoreState): AlertItem | null {
  return getTopActiveAlert(state.alertEngine);
}

// Final alerts can sit behind a higher-priority safety or job alert.
export function pendingSessionEnd(state: AstewristStoreState, id: string) {
  if (state.session.id !== id || state.session.status !== 'completed') return undefined;
  return state.alertEngine.alerts.find(
    (alert) =>
      alert.sourceType === 'session' &&
      alert.sourceId === id + '-end' &&
      (alert.status === 'active' || alert.status === 'escalated_phone'),
  )?.id;
}
