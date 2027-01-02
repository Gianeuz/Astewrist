import { useState } from 'react';
import { StyleSheet, Text, View } from 'react-native';
import { HAPTIC_PATTERNS } from '@astewrist/core';
import { AppIcon } from '../../src/components/icons';
import { FONTS, RADII, SPACING, TYPE } from '../../src/theme/tokens';
import {
  ActionButton,
  AppHeader,
  Card,
  HapticPulseBanner,
  HapticWaveformSvg,
  ScreenScrollView,
  StatusPill,
  ToastBanner,
  useAppTheme,
  useDeviceFeedback,
  useT,
} from '../../src/components/ui';
import { selectTopAlert, useAstewristStore } from '../../src/store/useAstewristStore';
import { useEffectiveAlertOutput } from '../../src/services/alertOutput';

export default function SessionAlertScreen() {
  const theme = useAppTheme();
  const tr = useT();
  const topAlert = useAstewristStore(selectTopAlert);
  const sessionConfig = useAstewristStore((s) => s.session.config);
  const confirmTopAlert = useAstewristStore((s) => s.confirmTopAlert);
  const simulateWristbandTap = useAstewristStore((s) => s.simulateWristbandTap);
  const previewPattern = useAstewristStore((s) => s.previewPattern);
  const feedback = useDeviceFeedback();
  const demoAdvanceEscalation = useAstewristStore((s) => s.demoAdvanceEscalation);
  const demoTriggerJobScenario = useAstewristStore((s) => s.demoTriggerJobScenario);
  const isPulsing = useAstewristStore((s) => Boolean(s.activeHaptic || s.localPlayback));
  const [confirmBanner, setConfirmBanner] = useState<string | null>(null);

  const alertOut = useEffectiveAlertOutput(sessionConfig?.mode, sessionConfig?.silentOnly);
  const isWristbandMode = alertOut.resolved.willBuzzWristband;
  const isCrash = topAlert?.patternId === 'JOB_CRASH_ERROR';
  const stage = topAlert?.stage ?? 3;
  const pattern = HAPTIC_PATTERNS[topAlert?.patternId ?? 'TIMER_JOB_WAKEUP'];

  const deliveryStatusText =
    alertOut.resolved.effectiveChannel === 'wristband'
      ? `${alertOut.activeStatus} — tap your Astewrist Band or confirm below.`
      : alertOut.resolved.effectiveChannel === 'earbuds_tone'
        ? `${alertOut.activeStatus} — tap below to confirm and silence.`
        : alertOut.resolved.effectiveChannel === 'phone_vibrate'
          ? `${alertOut.activeStatus} — tap below to confirm and stop.`
          : `${alertOut.activeStatus} — tap below to confirm.`;

  const handleConfirm = (via: 'phone_ui' | 'wristband_tap') => {
    feedback.show(null);
    const label = topAlert?.confirmLabel ?? tr('action.imAwake');
    if (via === 'wristband_tap') {
      simulateWristbandTap();
    } else {
      confirmTopAlert('phone_ui');
    }
    setConfirmBanner(
      via === 'wristband_tap'
        ? `Confirmed (${label}) — Astewrist stopped the wristband pulse. Wristband tap acknowledged.`
        : `Confirmed (${label}) — Alert reduced.`,
    );
  };

  return (
    <View style={[styles.root, { backgroundColor: theme.colors.canvas }]}>
      <AppHeader title="Session Alert" showBack />
      <HapticPulseBanner />

      <ScreenScrollView bottomSafeArea contentContainerStyle={styles.content}>
        {!topAlert ? (
          <Card>
            <Text style={[TYPE.h4, { color: theme.colors.text }]}>{confirmBanner ?? tr('home.noAlerts')}</Text>
          </Card>
        ) : <Card
          tone={isCrash ? 'danger' : 'warm'}
          style={[
            styles.alertCard,
            {
              borderLeftWidth: 4,
              borderLeftColor: isCrash ? theme.colors.danger : theme.colors.amber,
            },
          ]}
        >
          <View style={styles.rowBetween}>
            <View
              style={[
                styles.alertIconBadge,
                {
                  backgroundColor: isCrash
                    ? `${theme.colors.danger}22`
                    : `${theme.colors.amber}24`,
                },
              ]}
            >
              <AppIcon
                name={isCrash ? 'warning-outline' : 'notifications-outline'}
                size={24}
                color={isCrash ? theme.colors.danger : theme.colors.amber}
              />
            </View>
            <StatusPill
              label={isCrash ? 'Exit code 137 · OOM' : `Stage ${stage} of 3`}
              variant={isCrash ? 'danger' : 'warning'}
            />
          </View>

          <Text style={[TYPE.h2, { color: theme.colors.text }]}>
            {topAlert.title}
          </Text>

          <Text style={[TYPE.bodyM, { color: theme.colors.textSecondary }]}>
            {topAlert.subtitle}
          </Text>

          <View
            style={[
              styles.glyphPill,
              {
                backgroundColor:
                  theme.mode === 'dark' ? 'rgba(10, 18, 36, 0.5)' : 'rgba(255, 255, 255, 0.72)',
              },
            ]}
          >
            <HapticWaveformSvg
              patternId={pattern.id}
              stage={stage}
              color={isCrash ? theme.colors.danger : theme.colors.amber}
              width={72}
              height={18}
              active={isPulsing}
            />
            <Text
              style={[
                styles.glyph,
                { color: isCrash ? theme.colors.danger : theme.colors.amber, flex: 1 },
              ]}
            >
              {tr(pattern.descriptionKey)}
            </Text>
          </View>

          <View style={{ gap: 4 }}>
            <Text style={[TYPE.bodyS, { color: theme.colors.textMuted }]}>
              {deliveryStatusText}
            </Text>
            {alertOut.warningText ? (
              <Text style={[TYPE.bodyS, { color: theme.colors.warningText }]}>
                {alertOut.warningText}
              </Text>
            ) : null}
          </View>

          <View style={styles.rowWrap}>
            <ActionButton
              label={topAlert?.confirmLabel ?? tr('action.imAwake')}
              variant="amber"
              compact
              style={styles.flexBtn}
              onPress={() => handleConfirm('phone_ui')}
            />
            {isWristbandMode ? (
              <ActionButton
                label={tr('action.simulateTap')}
                variant="secondary"
                compact
                style={styles.flexBtn}
                onPress={() => handleConfirm('wristband_tap')}
              />
            ) : (
              <ActionButton
                label="Replay Pattern"
                icon={
                  alertOut.resolved.effectiveChannel === 'phone_vibrate'
                    ? 'phone-portrait-outline'
                    : alertOut.resolved.effectiveChannel === 'visual_only'
                      ? 'eye-outline'
                      : 'headset-outline'
                }
                variant="secondary"
                compact
                style={styles.flexBtn}
                onPress={() => feedback.run(previewPattern(pattern.id, stage))}
              />
            )}
          </View>

          <ToastBanner {...feedback.notice} />
          <ToastBanner message={confirmBanner || null} />
        </Card>}

        <Card style={{ gap: 12 }}>
          <Text style={[TYPE.h4, { color: theme.colors.text }]}>Try another alert scenario</Text>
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
    paddingHorizontal: SPACING.md,
    paddingTop: 18,
    paddingBottom: 32,
    gap: 16,
  },
  alertCard: {
    gap: 14,
  },
  alertIconBadge: {
    width: 44,
    height: 44,
    borderRadius: 14,
    alignItems: 'center',
    justifyContent: 'center',
  },
  rowBetween: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  glyphPill: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    borderRadius: RADII.button,
    paddingHorizontal: 12,
    paddingVertical: 8,
  },
  glyph: {
    fontFamily: FONTS.mono,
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
});
