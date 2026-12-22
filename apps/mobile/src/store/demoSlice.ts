import {
  getTopActiveAlert,
  sessionReducer,
  type CliJobEvent,
  type EscalationStage,
} from '@astewrist/core';
import { SimulatedBleTransport } from '@astewrist/ble';
import { type Runtime, AstewristStoreState, makeId } from './runtime';
export function demoSlice({
  get,
  set,
  dispatchAlertEngine,
  runSafetyNetCheck,
  applySessionEffects,
}: Runtime): Pick<
  AstewristStoreState,
  | 'demoModeEnabled'
  | 'demoDrawerOpen'
  | 'setDemoModeEnabled'
  | 'setDemoDrawerOpen'
  | 'simulateWristbandTap'
  | 'demoAdvanceEscalation'
  | 'demoTriggerWellnessNudge'
  | 'demoTriggerJobScenario'
  | 'demoToggleBandDrop'
  | 'demoDrainBandBattery'
> {
  return {
    demoModeEnabled: true,
    demoDrawerOpen: false,
    setDemoModeEnabled: (enabled) => set({ demoModeEnabled: enabled }),
    setDemoDrawerOpen: (open) => set({ demoDrawerOpen: open }),
    // --- Pitch / Capstone Demo Simulation Controls ---

    simulateWristbandTap: () => {
      if (get().band.connectionState !== 'connected') return;
      const transport = get().transport;
      if (transport instanceof SimulatedBleTransport) {
        transport.simulateBandTap('single');
      } else {
        get().confirmTopAlert('wristband_tap');
      }
    },

    demoAdvanceEscalation: () => {
      const nowMs = Date.now();
      const top = getTopActiveAlert(get().alertEngine);
      if (!top || top.patternId !== 'TIMER_JOB_WAKEUP') {
        const sessTitle = get().session.config?.title ?? 'Power Nap / Lab Checkpoint';
        const confirmLabel =
          get().session.config?.mode === 'lab_exam' ? 'Checkpoint noted' : "I'm awake";
        dispatchAlertEngine(
          {
            type: 'TRIGGER_ALERT',
            id: makeId('alert-demo-esc'),
            patternId: 'TIMER_JOB_WAKEUP',
            title: `${sessTitle} — Wake-Up Escalation`,
            subtitle: 'Stage 1 · Gentle pulse building faster and stronger.',
            confirmLabel,
            sourceType: 'session',
            sourceId: get().session.id ?? 'demo',
            initialStage: 1,
          },
          nowMs,
        );
        set((s) => ({
          session: {
            ...s.session,
            status: s.session.id ? 'alerting' : s.session.status,
            currentEscalationStage: 1,
          },
        }));
      } else {
        const nextStage: EscalationStage = top.stage === 1 ? 2 : 3;
        dispatchAlertEngine({ type: 'ADVANCE_STAGE', alertId: top.id }, nowMs);
        set((s) => ({
          session: { ...s.session, currentEscalationStage: nextStage },
        }));
      }
    },

    demoTriggerWellnessNudge: () => {
      const nowMs = Date.now();
      dispatchAlertEngine(
        {
          type: 'TRIGGER_ALERT',
          id: makeId('alert-demo-eye'),
          patternId: 'WELLNESS_NUDGE',
          title: '20-20-20 Eye Break & Hydration',
          subtitle: 'Gentle double tap · Look 20 ft away for 20s and drink water.',
          confirmLabel: 'Break taken',
          sourceType: 'session',
          sourceId: get().session.id ?? 'demo',
          initialStage: 1,
        },
        nowMs,
      );
    },

    demoTriggerJobScenario: (scenario) => {
      const nowMs = Date.now();
      const currentJob = get().session.activeJob;
      const jobId = currentJob?.id ?? 'job-demo-resnet';
      const command = currentJob?.command ?? 'python train.py --model resnet50 --epochs 50';
      const label = currentJob?.label ?? 'ResNet50 Fine-tune';

      if (scenario === 'heartbeat_lost') {
        set((s) => ({
          session: {
            ...s.session,
            activeJob: {
              id: jobId,
              command,
              label,
              hostName: 'thinkpad-arch',
              status: 'running',
              progressPct: currentJob?.progressPct ?? 74,
              etaSeconds: 420,
              exitCode: null,
              errorSummary: 'No SSH/CLI heartbeat received for 52s',
              laptopBatteryPct: 48,
              startedAtMs: nowMs - 20 * 60_000,
              lastHeartbeatAtMs: nowMs - 52_000,
              endedAtMs: null,
            },
          },
        }));
        runSafetyNetCheck(nowMs);
        return;
      }

      const payloadMap: Record<'started' | 'finishing' | 'completed' | 'oom', CliJobEvent> = {
        started: {
          jobId,
          event: 'job.started',
          command,
          label,
          hostName: 'thinkpad-arch',
          progressPct: 14,
          etaSeconds: 1800,
          laptopBatteryPct: 68,
        },
        finishing: {
          jobId,
          event: 'job.finishing',
          command,
          label,
          hostName: 'thinkpad-arch',
          progressPct: 94,
          etaSeconds: 95,
          laptopBatteryPct: 51,
        },
        completed: {
          jobId,
          event: 'job.completed',
          command,
          label,
          hostName: 'thinkpad-arch',
          progressPct: 100,
          etaSeconds: 0,
          exitCode: 0,
          laptopBatteryPct: 49,
        },
        oom: {
          jobId,
          event: 'job.crashed',
          command,
          label,
          hostName: 'thinkpad-arch',
          progressPct: 79,
          exitCode: 137,
          errorSummary: 'RuntimeError: CUDA out of memory (Tried to allocate 2.40 GiB)',
          laptopBatteryPct: 44,
        },
      };

      const res = sessionReducer(
        get().session,
        { type: 'CLI_JOB_EVENT', payload: payloadMap[scenario] },
        nowMs,
      );
      set({ session: res.state });
      applySessionEffects(res.effects, nowMs);
    },

    demoToggleBandDrop: () => {
      const transport = get().transport;
      if (get().band.connectionState === 'connected') {
        if (transport instanceof SimulatedBleTransport) {
          transport.simulateBandDrop();
        }
      } else {
        void get().connectBand();
      }
    },

    demoDrainBandBattery: () => {
      if (get().band.connectionState !== 'connected') return;
      const transport = get().transport;
      const nextBatt = (get().band.batteryPct ?? 100) < 20 ? 84 : 15;
      if (transport instanceof SimulatedBleTransport) {
        transport.simulateBandBattery(nextBatt);
      }
    },
  };
}
