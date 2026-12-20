import { HAPTIC_PATTERNS, getScaledIntensity } from '../haptics/patterns';
import type {
  AlertAckSource,
  AlertItem,
  AlertOutputMode,
  BandConnectionState,
  EscalationStage,
  HapticPatternId,
} from '../schemas/domain';

export interface AlertEngineState {
  alerts: AlertItem[];
  activeAlertId: string | null;
  bandConnection: BandConnectionState;
  alertOutputMode: AlertOutputMode;
  userStrengthPct: number;
  phoneFallbackEnabled: boolean;
}

export type AlertEngineEvent =
  | {
      type: 'TRIGGER_ALERT';
      id: string;
      patternId: HapticPatternId;
      title: string;
      subtitle: string;
      confirmLabel: string;
      sourceType: AlertItem['sourceType'];
      sourceId?: string | null;
      initialStage?: EscalationStage;
    }
  | { type: 'TICK'; escalationStepMs?: number; phoneFallbackAfterMs?: number }
  | { type: 'ADVANCE_STAGE'; alertId?: string }
  | { type: 'ACKNOWLEDGE_TOP'; ackSource: AlertAckSource }
  | { type: 'ACKNOWLEDGE_BY_ID'; alertId: string; ackSource: AlertAckSource }
  | { type: 'DISMISS_ALL' }
  | { type: 'BAND_CONNECTION_CHANGED'; connectionState: BandConnectionState }
  | {
      type: 'SET_PREFERENCES';
      userStrengthPct?: number;
      phoneFallbackEnabled?: boolean;
      alertOutputMode?: AlertOutputMode;
    };

export type AlertEngineEffect =
  | {
      type: 'PLAY_HAPTIC';
      alertId: string;
      patternId: HapticPatternId;
      stage: EscalationStage;
      intensityPct: number;
      repeat: boolean;
      outputMode: AlertOutputMode;
    }
  | { type: 'STOP_HAPTIC' }
  | {
      type: 'NOTIFY_PHONE_FALLBACK';
      alertId: string;
      patternId: HapticPatternId;
      stage: EscalationStage;
      intensityPct: number;
      repeat: boolean;
      title: string;
      subtitle: string;
      reason: 'band_disconnected' | 'unacknowledged_timeout';
    }
  | {
      type: 'LOG_EVENT';
      title: string;
      subtitle: string;
      severity: 'info' | 'success' | 'warning' | 'critical';
    };

export interface AlertEngineResult {
  state: AlertEngineState;
  effects: AlertEngineEffect[];
}

const DEFAULT_ESCALATION_STEP_MS = 30_000;
const DEFAULT_PHONE_FALLBACK_MS = 45_000;

export function createInitialAlertEngineState(
  overrides?: Partial<AlertEngineState>,
): AlertEngineState {
  return {
    alerts: [],
    activeAlertId: null,
    bandConnection: 'connected',
    alertOutputMode: 'wristband',
    userStrengthPct: 75,
    phoneFallbackEnabled: true,
    ...overrides,
  };
}

export function getTopActiveAlert(state: AlertEngineState): AlertItem | null {
  const unresolved = state.alerts.filter(
    (a) => a.status === 'active' || a.status === 'escalated_phone',
  );
  if (unresolved.length === 0) return null;
  unresolved.sort((a, b) => {
    if (b.priority !== a.priority) return b.priority - a.priority;
    return b.triggeredAtMs - a.triggeredAtMs;
  });
  return unresolved[0] ?? null;
}

function buildHapticEffectForAlert(
  alert: AlertItem,
  state: AlertEngineState,
): AlertEngineEffect[] {
  const spec = HAPTIC_PATTERNS[alert.patternId];
  const intensityPct = getScaledIntensity(
    alert.patternId,
    alert.stage,
    state.userStrengthPct,
  );
  const effects: AlertEngineEffect[] = [];

  if (state.alertOutputMode !== 'wristband') {
    effects.push({
      type: 'PLAY_HAPTIC',
      alertId: alert.id,
      patternId: alert.patternId,
      stage: alert.stage,
      intensityPct,
      repeat: spec.repeatUntilAck,
      outputMode: state.alertOutputMode,
    });
    return effects;
  }

  if (state.bandConnection === 'connected') {
    effects.push({
      type: 'PLAY_HAPTIC',
      alertId: alert.id,
      patternId: alert.patternId,
      stage: alert.stage,
      intensityPct,
      repeat: spec.repeatUntilAck,
      outputMode: 'wristband',
    });
  } else if (state.phoneFallbackEnabled) {
    effects.push({
      type: 'NOTIFY_PHONE_FALLBACK',
      alertId: alert.id,
      patternId: alert.patternId,
      stage: alert.stage,
      intensityPct,
      repeat: spec.repeatUntilAck,
      title: alert.title,
      subtitle: alert.subtitle,
      reason: 'band_disconnected',
    });
  }

  return effects;
}

export function alertEngineReducer(
  state: AlertEngineState,
  event: AlertEngineEvent,
  nowMs: number,
): AlertEngineResult {
  const effects: AlertEngineEffect[] = [];

  switch (event.type) {
    case 'SET_PREFERENCES': {
      const nextOutputMode = event.alertOutputMode ?? state.alertOutputMode;
      const outputChanged = nextOutputMode !== state.alertOutputMode;
      const nextState: AlertEngineState = {
        ...state,
        userStrengthPct: event.userStrengthPct ?? state.userStrengthPct,
        phoneFallbackEnabled: event.phoneFallbackEnabled ?? state.phoneFallbackEnabled,
        alertOutputMode: nextOutputMode,
      };
      if (outputChanged) {
        const top = getTopActiveAlert(nextState);
        if (top) {
          effects.push({ type: 'STOP_HAPTIC' });
          effects.push(...buildHapticEffectForAlert(top, nextState));
        }
      }
      return {
        state: nextState,
        effects,
      };
    }

    case 'BAND_CONNECTION_CHANGED': {
      const nextState: AlertEngineState = {
        ...state,
        bandConnection: event.connectionState,
      };
      // In no-wristband modes (phone vibration / earbud chimes), BLE link changes do not disrupt active alerts
      if (nextState.alertOutputMode !== 'wristband') {
        return { state: nextState, effects };
      }
      const top = getTopActiveAlert(nextState);
      if (top) {
        if (event.connectionState !== 'connected' && nextState.phoneFallbackEnabled) {
          const updatedAlerts = nextState.alerts.map((a) =>
            a.id === top.id ? { ...a, status: 'escalated_phone' as const } : a,
          );
          const spec = HAPTIC_PATTERNS[top.patternId];
          effects.push({
            type: 'NOTIFY_PHONE_FALLBACK',
            alertId: top.id,
            patternId: top.patternId,
            stage: top.stage,
            intensityPct: getScaledIntensity(
              top.patternId,
              top.stage,
              nextState.userStrengthPct,
            ),
            repeat: spec.repeatUntilAck,
            title: top.title,
            subtitle: top.subtitle,
            reason: 'band_disconnected',
          });
          return { state: { ...nextState, alerts: updatedAlerts }, effects };
        }
        if (event.connectionState === 'connected') {
          effects.push(...buildHapticEffectForAlert(top, nextState));
        }
      }
      return { state: nextState, effects };
    }

    case 'TRIGGER_ALERT': {
      const spec = HAPTIC_PATTERNS[event.patternId];
      // Prevent duplicate active alerts for the same source + pattern
      const existing = state.alerts.find(
        (a) =>
          (a.status === 'active' || a.status === 'escalated_phone') &&
          a.patternId === event.patternId &&
          a.sourceId === (event.sourceId ?? null),
      );
      if (existing) {
        return { state, effects };
      }

      const initialStage: EscalationStage =
        event.initialStage ?? (spec.escalating ? 1 : 3);

      const newAlert: AlertItem = {
        id: event.id,
        patternId: event.patternId,
        title: event.title,
        subtitle: event.subtitle,
        confirmLabel: event.confirmLabel,
        stage: initialStage,
        status:
          state.alertOutputMode === 'wristband' &&
          state.bandConnection !== 'connected' &&
          state.phoneFallbackEnabled
            ? 'escalated_phone'
            : 'active',
        priority: spec.priority,
        escalating: spec.escalating,
        sourceType: event.sourceType,
        sourceId: event.sourceId ?? null,
        triggeredAtMs: nowMs,
        stageUpdatedAtMs: nowMs,
        acknowledgedAtMs: null,
        ackSource: null,
      };

      const prevTop = getTopActiveAlert(state);
      const nextAlerts = [newAlert, ...state.alerts].slice(0, 50);
      const nextState: AlertEngineState = {
        ...state,
        alerts: nextAlerts,
        activeAlertId: null,
      };
      const nextTop = getTopActiveAlert(nextState);
      nextState.activeAlertId = nextTop?.id ?? null;

      // Trigger haptic if new alert is now top priority (preempts lower priority!)
      if (nextTop && (!prevTop || nextTop.id !== prevTop.id)) {
        effects.push(...buildHapticEffectForAlert(nextTop, nextState));
      }

      effects.push({
        type: 'LOG_EVENT',
        title: newAlert.title,
        subtitle: newAlert.subtitle,
        severity: spec.priority >= 5 ? 'critical' : spec.priority >= 3 ? 'warning' : 'info',
      });

      return { state: nextState, effects };
    }

    case 'ADVANCE_STAGE': {
      const targetId = event.alertId ?? getTopActiveAlert(state)?.id;
      if (!targetId) return { state, effects };

      let advancedAlert: AlertItem | null = null;
      const nextAlerts = state.alerts.map((a) => {
        if (a.id !== targetId || a.status === 'acknowledged' || a.status === 'resolved') {
          return a;
        }
        const nextStage: EscalationStage = a.stage === 1 ? 2 : 3;
        advancedAlert = {
          ...a,
          stage: nextStage,
          stageUpdatedAtMs: nowMs,
        };
        return advancedAlert;
      });

      const nextState: AlertEngineState = {
        ...state,
        alerts: nextAlerts,
      };

      if (advancedAlert) {
        const top = getTopActiveAlert(nextState);
        if (top && top.id === (advancedAlert as AlertItem).id) {
          effects.push(...buildHapticEffectForAlert(top, nextState));
        }
      }
      return { state: nextState, effects };
    }

    case 'TICK': {
      const stepMs = event.escalationStepMs ?? DEFAULT_ESCALATION_STEP_MS;
      const fallbackMs = event.phoneFallbackAfterMs ?? DEFAULT_PHONE_FALLBACK_MS;
      const topBefore = getTopActiveAlert(state);
      if (!topBefore) return { state, effects };

      let mutatedTop: AlertItem | null = null;
      let triggeredFallback = false;

      const nextAlerts = state.alerts.map((a) => {
        if (a.id !== topBefore.id) return a;
        const elapsedInStage = nowMs - a.stageUpdatedAtMs;

        if (a.escalating && a.stage < 3 && elapsedInStage >= stepMs) {
          const nextStage: EscalationStage = a.stage === 1 ? 2 : 3;
          mutatedTop = { ...a, stage: nextStage, stageUpdatedAtMs: nowMs };
          return mutatedTop;
        }

        if (
          a.stage === 3 &&
          a.status === 'active' &&
          state.phoneFallbackEnabled &&
          elapsedInStage >= fallbackMs
        ) {
          triggeredFallback = true;
          mutatedTop = { ...a, status: 'escalated_phone', stageUpdatedAtMs: nowMs };
          return mutatedTop;
        }

        return a;
      });

      const nextState: AlertEngineState = { ...state, alerts: nextAlerts };

      if (mutatedTop) {
        const alertObj = mutatedTop as AlertItem;
        if (triggeredFallback) {
          const spec = HAPTIC_PATTERNS[alertObj.patternId];
          effects.push({
            type: 'NOTIFY_PHONE_FALLBACK',
            alertId: alertObj.id,
            patternId: alertObj.patternId,
            stage: alertObj.stage,
            intensityPct: getScaledIntensity(
              alertObj.patternId,
              alertObj.stage,
              nextState.userStrengthPct,
            ),
            repeat: spec.repeatUntilAck,
            title: alertObj.title,
            subtitle: alertObj.subtitle,
            reason: 'unacknowledged_timeout',
          });
        } else {
          effects.push(...buildHapticEffectForAlert(alertObj, nextState));
        }
      }

      return { state: nextState, effects };
    }

    case 'ACKNOWLEDGE_TOP':
    case 'ACKNOWLEDGE_BY_ID': {
      const targetId =
        event.type === 'ACKNOWLEDGE_BY_ID'
          ? event.alertId
          : getTopActiveAlert(state)?.id;
      if (!targetId) return { state, effects };

      let acked: AlertItem | null = null;
      const nextAlerts = state.alerts.map((a) => {
        if (a.id !== targetId) return a;
        acked = {
          ...a,
          status: 'acknowledged',
          acknowledgedAtMs: nowMs,
          ackSource: event.ackSource,
        };
        return acked;
      });

      const nextState: AlertEngineState = {
        ...state,
        alerts: nextAlerts,
        activeAlertId: null,
      };
      const nextTop = getTopActiveAlert(nextState);
      nextState.activeAlertId = nextTop?.id ?? null;

      if (nextTop) {
        // Resume next lower-priority queued alert
        effects.push(...buildHapticEffectForAlert(nextTop, nextState));
      } else {
        effects.push({ type: 'STOP_HAPTIC' });
      }

      if (acked) {
        const alertObj = acked as AlertItem;
        const via =
          event.ackSource === 'wristband_tap' ? 'via wristband tap' : 'via phone';
        effects.push({
          type: 'LOG_EVENT',
          title: `${alertObj.confirmLabel} (${alertObj.title})`,
          subtitle: `Confirmed ${via}`,
          severity: 'success',
        });
      }

      return { state: nextState, effects };
    }

    case 'DISMISS_ALL': {
      const nextAlerts = state.alerts.map((a) =>
        a.status === 'active' || a.status === 'escalated_phone'
          ? { ...a, status: 'resolved' as const, acknowledgedAtMs: nowMs, ackSource: 'auto' as const }
          : a,
      );
      return {
        state: { ...state, alerts: nextAlerts, activeAlertId: null },
        effects: [{ type: 'STOP_HAPTIC' }],
      };
    }
  }
}
