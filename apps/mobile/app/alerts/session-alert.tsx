import React, { useState } from 'react';
import { StyleSheet, Text, View } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { HAPTIC_PATTERNS } from '@pabantay/core';
import { FONTS, SPACING } from '../../src/theme/tokens';
import {
  ActionButton,
  AppHeader,
  Card,
  HapticPulseBanner,
  ScreenScrollView,
  StatusPill,
  ToastBanner,
  useAppTheme,
  useT,
} from '../../src/components/ui';
import { selectTopAlert, usePabantayStore } from '../../src/store/usePabantayStore';

export default function SessionAlertScreen() {
  const theme = useAppTheme();
  const tr = useT();
  const topAlert = usePabantayStore(selectTopAlert);
  const session = usePabantayStore((s) => s.session);
  const confirmTopAlert = usePabantayStore((s) => s.confirmTopAlert);
  const simulateWristbandTap = usePabantayStore((s) => s.simulateWristbandTap);
  const demoAdvanceEscalation = usePabantayStore((s) => s.demoAdvanceEscalation);
  const demoTriggerJobScenario = usePabantayStore((s) => s.demoTriggerJobScenario);
  const [confirmBanner, setConfirmBanner] = useState<string | null>(null);

  const isCrash = topAlert?.patternId === 'JOB_CRASH_ERROR';
  const stage = topAlert?.stage ?? 3;
  const pattern = HAPTIC_PATTERNS[topAlert?.patternId ?? 'TIMER_JOB_WAKEUP'];

  const handleConfirm = (via: 'phone_ui' | 'wristband_tap') => {
    const label = topAlert?.confirmLabel ?? tr('action.imAwake');
    if (via === 'wristband_tap') {
      simulateWristbandTap();
    } else {
      confirmTopAlert('phone_ui');
    }
    setConfirmBanner(
      via === 'wristband_tap'
        ? `Confirmed (${label}) — Pabantay stopped the wristband pulse. Wristband tap acknowledged.`
        : `Confirmed (${label}) — Alert reduced.`,
    );
  };

  return (
    <View style={[styles.root, { backgroundColor: theme.colors.canvas }]}>
      <AppHeader showBack />
      <HapticPulseBanner />

      <ScreenScrollView bottomSafeArea contentContainerStyle={styles.content}>
        <Text style={[styles.kicker, { color: theme.colors.primary }]}>
          SMART SESSION & JOB ALERT · LIVE SAMPLE
        </Text>

        <Card
          tone={isCrash ? 'danger' : 'warm'}
          style={[
            styles.alertCard,
            {
              borderLeftWidth: 5,
              borderLeftColor: isCrash ? theme.colors.danger : theme.colors.amber,
            },
          ]}
        >
          <View style={styles.rowBetween}>
            <Ionicons
              name={isCrash ? 'warning-outline' : 'notifications-outline'}
              size={30}
              color={isCrash ? theme.colors.danger : theme.colors.amber}
            />
            <StatusPill
              label={isCrash ? 'Exit code 137 · OOM' : `Stage ${stage} of 3`}
              variant={isCrash ? 'danger' : 'warning'}
            />
          </View>

          <Text style={[styles.title, { color: theme.colors.text }]}>
            {topAlert?.title ??
              (session.activeJob
                ? `${session.activeJob.label} is almost done`
                : 'Your coding checkpoint / wake-up is here')}
          </Text>

          <Text style={[styles.sub, { color: theme.colors.textSecondary }]}>
            {topAlert?.subtitle ??
              'Alert stage: Strong continuous vibration. Escalating wristband pulses have reached their final stage.'}
          </Text>

          <Text style={[styles.glyph, { color: isCrash ? theme.colors.danger : theme.colors.amber }]}>
            {pattern.glyph} · {tr(pattern.descriptionKey)}
          </Text>

          <Text style={[styles.helper, { color: theme.colors.textMuted }]}>
            Tap your Pabantay Band or confirm below.
          </Text>

          <View style={styles.rowWrap}>
            <ActionButton
              label={topAlert?.confirmLabel ?? tr('action.imAwake')}
              variant="amber"
              compact
              style={styles.flexBtn}
              onPress={() => handleConfirm('phone_ui')}
            />
            <ActionButton
              label={tr('action.simulateTap')}
              variant="secondary"
              compact
              style={styles.flexBtn}
              onPress={() => handleConfirm('wristband_tap')}
            />
          </View>

          {confirmBanner ? <ToastBanner message={confirmBanner} /> : null}
        </Card>

        <Card style={{ gap: 10 }}>
          <Text style={[styles.sectionTitle, { color: theme.colors.text }]}>
            Try another alert scenario
          </Text>
          <View style={styles.rowWrap}>
            <ActionButton
              label="Escalate Wake-Up"
              variant="primary"
              compact
              style={styles.flexBtn}
              onPress={() => {
                setConfirmBanner(null);
                demoAdvanceEscalation();
              }}
            />
            <ActionButton
              label="Trigger CUDA OOM"
              variant="danger"
              compact
              style={styles.flexBtn}
              onPress={() => {
                setConfirmBanner(null);
                demoTriggerJobScenario('oom');
              }}
            />
          </View>
        </Card>
      </ScreenScrollView>
    </View>
  );
}

const styles = StyleSheet.create({
  root: { flex: 1 },
  content: {
    padding: SPACING.md,
    gap: 16,
    paddingBottom: 28,
  },
  kicker: {
    fontFamily: FONTS.extrabold,
    fontSize: 11,
    letterSpacing: 0.9,
  },
  alertCard: {
    gap: 12,
  },
  rowBetween: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  title: {
    fontFamily: FONTS.extrabold,
    fontSize: 20,
    lineHeight: 26,
  },
  sub: {
    fontFamily: FONTS.regular,
    fontSize: 13,
    lineHeight: 19,
  },
  glyph: {
    fontFamily: FONTS.mono,
    fontSize: 12,
  },
  helper: {
    fontFamily: FONTS.medium,
    fontSize: 12,
  },
  rowWrap: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 8,
  },
  flexBtn: {
    flexGrow: 1,
    flexBasis: '46%',
    minWidth: 136,
  },
  sectionTitle: {
    fontFamily: FONTS.bold,
    fontSize: 14,
  },
});
