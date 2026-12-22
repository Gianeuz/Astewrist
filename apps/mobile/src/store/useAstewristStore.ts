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
