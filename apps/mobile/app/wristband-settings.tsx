import { supportsBrowserBand } from '../src/services/browserBand';
import React, { useState } from 'react';
import { Platform, StyleSheet, Text, View } from 'react-native';
import Ionicons from '@expo/vector-icons/Ionicons';
import {
  ORDERED_HAPTIC_PATTERNS,
  buildToneSchedule,
  type AlertOutputMode,
  type AlertToneStyle,
  type EscalationStage,
  type HapticPatternId,
} from '@astewrist/core';
import { FONTS, SPACING, TYPE } from '../src/theme/tokens';
import {
  ActionButton,
  AppHeader,
  Card,
  HairlineDivider,
  HapticPulseBanner,
  OptionCard,
  ScreenScrollView,
  SectionHeader,
  SegmentedControl,
  StatusPill,
  ToastBanner,
  formatRelativeTime,
  useAppTheme,
  useT,
} from '../src/components/ui';
import { useAstewristStore } from '../src/store/useAstewristStore';
import { testWebVibration, type VibrationStatus } from '../src/services/webVibration';

const OUTPUT_OPTIONS: Array<{
  mode: AlertOutputMode;
  titleKey: string;
  subKey: string;
  icon: keyof typeof Ionicons.glyphMap;
}> = [
  {
    mode: 'wristband',
    titleKey: 'output.wristband',
    subKey: 'output.wristbandSub',
    icon: 'watch-outline',
  },
  {
    mode: 'phone_vibrate',
    titleKey: 'output.phone_vibrate',
    subKey: 'output.phone_vibrateSub',
    icon: 'phone-portrait-outline',
  },
  {
    mode: 'earbuds_tone',
    titleKey: 'output.earbuds_tone',
    subKey: 'output.earbuds_toneSub',
    icon: 'headset-outline',
  },
  {
    mode: 'phone_and_earbuds',
    titleKey: 'output.phone_and_earbuds',
    subKey: 'output.phone_and_earbudsSub',
    icon: 'volume-medium-outline',
  },
];

export default function WristbandSettingsScreen() {
  const theme = useAppTheme();
  const tr = useT();

  const band = useAstewristStore((s) => s.band);
  const alertOutputMode = useAstewristStore((s) => s.alertOutputMode);
  const setAlertOutputMode = useAstewristStore((s) => s.setAlertOutputMode);
  const toneStyle = useAstewristStore((s) => s.toneStyle);
  const setToneStyle = useAstewristStore((s) => s.setToneStyle);
  const earbudsVolumePct = useAstewristStore((s) => s.earbudsVolumePct);
  const setEarbudsVolume = useAstewristStore((s) => s.setEarbudsVolume);
  const vibrationStrengthPct = useAstewristStore((s) => s.vibrationStrengthPct);
  const setVibrationStrength = useAstewristStore((s) => s.setVibrationStrength);
  const previewPattern = useAstewristStore((s) => s.previewPattern);
  const findMyWristband = useAstewristStore((s) => s.findMyWristband);
  const physical = useAstewristStore((s) => s.physical);
  const pair = useAstewristStore((s) => s.pairBrowserBand);
  const connectBand = useAstewristStore((s) => s.connectBand);
  const disconnectBand = useAstewristStore((s) => s.disconnectBand);

  const [previewStage, setPreviewStage] = useState<EscalationStage>(2);
  const [testStatus, setTestStatus] = useState<VibrationStatus | null>(null);
  const [toast, setToast] = useState<string | null>(null);

  const isConnected = band.connectionState === 'connected';
  const usesEarbuds =
    alertOutputMode === 'earbuds_tone' || alertOutputMode === 'phone_and_earbuds';
  const usesPhoneMotor =
    alertOutputMode === 'phone_vibrate' || alertOutputMode === 'phone_and_earbuds';

  const handleSelectOutput = (mode: AlertOutputMode) => {
    setTestStatus(null);
    setAlertOutputMode(mode);
    setToast(`Active output: ${tr(`output.${mode}`)}`);
  };

  const handleToneStyleChange = (next: AlertToneStyle) => {
    setToneStyle(next);
    void previewPattern(
      'WELLNESS_NUDGE',
      2,
      `Alert sound · ${tr(`output.tone.${next}`)}`,
      'earbuds_tone',
    );
    setToast(`Alert sound set to ${tr(`output.tone.${next}`)}.`);
  };

  const handlePreview = async (id: HapticPatternId, toastKey: string) => {
    const modeLabel = tr(`output.${alertOutputMode}Short`);
    const msg = `${modeLabel} · Stage ${previewStage} — ${tr(toastKey)}`;
    try {
      setToast(await previewPattern(id, previewStage, msg));
    } catch {
      setToast('Could not send this pattern. Reconnect and try again.');
    }
  };

  const handleFind = async () => {
    try {
      await findMyWristband();
      setToast('Find My Wristband command sent.');
    } catch {
      setToast('Band disconnected. Try connecting again.');
    }
  };

  return (
    <View style={[styles.root, { backgroundColor: theme.colors.canvas }]}>
      <AppHeader title={tr('home.wristbandSettings')} showBack />
      <HapticPulseBanner />

      <ScreenScrollView bottomSafeArea contentContainerStyle={styles.content}>
        <View style={{ gap: 4 }}>
          <Text style={[TYPE.caption, { color: theme.colors.primary }]}>
            {tr('output.noBandKicker')}
          </Text>
          <Text style={[TYPE.h1, { color: theme.colors.text }]}>{tr('output.title')}</Text>
          <Text style={[TYPE.bodyS, { color: theme.colors.textSecondary }]}>
            {tr('output.noBandSub')}
          </Text>
        </View>

        {/* Alert Output Channel Selector */}
        <View style={{ gap: 10 }}>
          {OUTPUT_OPTIONS.map((opt) => (
            <OptionCard
              key={opt.mode}
              title={tr(opt.titleKey)}
              subtitle={tr(opt.subKey)}
              icon={opt.icon}
              selected={alertOutputMode === opt.mode}
              onPress={() => handleSelectOutput(opt.mode)}
            />
          ))}
        </View>

        {/* BLE Wristband Status Card */}
        {alertOutputMode === 'wristband' ? (
          <Card style={{ gap: 14 }}>
            <View style={styles.rowBetween}>
              <View style={{ flex: 1, minWidth: 0, gap: 3 }}>
                <Text style={[TYPE.h4, { color: theme.colors.text }]}>
                  {physical ? band.name : tr('home.simulatedBand')}
                </Text>
                {isConnected && band.lastSyncedAtMs > 0 ? (
                  <>
                    <Text style={[TYPE.bodyS, { color: theme.colors.textSecondary }]}>
                      {band.batteryPct == null ? 'Battery unavailable' : `${band.batteryPct}% battery`} · Last synced{' '}
                      {formatRelativeTime(band.lastSyncedAtMs)}
                    </Text>
                    <Text selectable style={[styles.mono, { color: theme.colors.textMuted }]}>
                      {physical ? 'Bluetooth' : 'Firmware ' + band.firmwareVersion} · BLE GATT
                      6e400001
                    </Text>
                  </>
                ) : (
                  <Text style={[TYPE.bodyS, { color: theme.colors.textSecondary }]}>
                    {tr('home.setupHint')}
                  </Text>
                )}
              </View>
              <StatusPill
                label={isConnected ? tr('status.connected') : tr('status.disconnected')}
                variant={isConnected ? 'success' : 'danger'}
              />
            </View>

            {!isConnected && Platform.OS === 'web' && !supportsBrowserBand() && (
              <Text style={{color: theme.colors.text}}>Web Bluetooth is unavailable here, including iOS Safari and Firefox. Use Chrome on Android or desktop over HTTPS.</Text>
            )}
            {!isConnected && supportsBrowserBand() && (
              <ActionButton
                label="Pair Bluetooth band"
                disabled={band.connectionState !== 'disconnected'}
                onPress={() =>
                  void pair()
                    .then(() => setToast('Bluetooth band connected.'))
                    .catch(() =>
                      setToast(
                        'Pairing cancelled or incompatible band. Use an Astewrist band with haptic and tap support.',
                      ),
                    )
                }
              />
            )}
            <ActionButton
              label={
                physical
                  ? 'Disconnect band'
                  : isConnected
                    ? 'Simulate Disconnect'
                    : tr('home.connectSim')
              }
              disabled={band.connectionState === 'connecting'}
              variant={isConnected ? 'secondary' : 'primary'}
              compact
              onPress={() => {
                setToast(null);
                void (isConnected ? disconnectBand() : connectBand());
              }}
            />
          </Card>
        ) : null}

        {/* Earbuds Chime Controls */}
        <Card tone={usesEarbuds ? 'warm' : 'default'} style={{ gap: 12 }}>
          <View style={styles.rowBetween}>
            <View style={{ flex: 1, minWidth: 0, gap: 2 }}>
              <Text style={[TYPE.h4, { color: theme.colors.text }]}>{tr('output.toneStyle')}</Text>
              <Text style={[TYPE.bodyS, { color: theme.colors.textSecondary }]}>
                {tr('output.toneDescription')}
              </Text>
            </View>
            <StatusPill
              label={usesEarbuds ? tr('output.activeTag') : 'Fallback'}
              variant={usesEarbuds ? 'warning' : 'neutral'}
            />
          </View>

          <SegmentedControl<AlertToneStyle>
            value={toneStyle}
            onChange={handleToneStyleChange}
            options={[
              { value: 'soft_toot', label: tr('output.tone.soft_toot') },
              { value: 'crisp_beep', label: tr('output.tone.crisp_beep') },
              { value: 'low_hum', label: tr('output.tone.low_hum') },
            ]}
          />

          <View style={styles.rowBetween}>
            <Text style={[TYPE.bodyS, { color: theme.colors.textSecondary }]}>
              {tr('output.earbudsVolume')}
            </Text>
            <Text style={[styles.mono, { color: theme.colors.primary }]}>{earbudsVolumePct}%</Text>
          </View>

          <SegmentedControl
            value={String(earbudsVolumePct)}
            onChange={(val) => setEarbudsVolume(Number(val))}
            options={[
              { value: '45', label: 'Soft' },
              { value: '70', label: 'Balanced' },
              { value: '100', label: 'Loud' },
            ]}
          />

          <ActionButton
            label={tr('output.testEarbuds')}
            variant={usesEarbuds ? 'amber' : 'secondary'}
            icon="headset-outline"
            compact
            onPress={() => {
              void previewPattern(
                'WELLNESS_NUDGE',
                2,
                tr(`output.tone.${toneStyle}`),
                'earbuds_tone',
              );
              setToast(`${tr('output.testEarbuds')} · ${tr(`output.tone.${toneStyle}`)}`);
            }}
          />
        </Card>

        {/* Vibration Motor Strength */}
        <Card style={{ gap: 12 }}>
          <View style={styles.rowBetween}>
            <Text style={[TYPE.h4, { color: theme.colors.text }]}>
              {usesPhoneMotor ? 'Phone vibration strength' : 'Vibration strength'}
            </Text>
            <Text style={[styles.mono, { color: theme.colors.primary }]}>
              {vibrationStrengthPct}%
            </Text>
          </View>
          <SegmentedControl
            value={String(vibrationStrengthPct)}
            onChange={(val) => setVibrationStrength(Number(val))}
            options={[
              { value: '45', label: 'Soft (45%)' },
              { value: '75', label: 'Balanced (75%)' },
              { value: '100', label: 'Strong (100%)' },
            ]}
          />

          {usesPhoneMotor ? (
            <>
              <ActionButton
                label={tr('output.testPhone')}
                variant="secondary"
                icon="phone-portrait-outline"
                compact
                onPress={() => {
                  if (Platform.OS === 'web') {
                    // Direct tap, independent of audio initialization and alert loops.
                    setTestStatus(testWebVibration());
                  } else {
                    void previewPattern(
                      'TIMER_JOB_WAKEUP',
                      previewStage,
                      tr('vibration.requested'),
                      'phone_vibrate',
                    ).then(setToast);
                  }
                }}
              />
              {Platform.OS === 'web' && (
                <Text
                  accessibilityLiveRegion="polite"
                  style={[TYPE.bodyS, { color: theme.colors.textSecondary }]}
                >
                  {tr(`vibration.${testStatus ?? 'hint'}`)}
                </Text>
              )}
            </>
          ) : null}
        </Card>

        {/* Preview All 6 Patterns with Stage 1/2/3 Selector */}
        <View style={{ gap: 10 }}>
          <SectionHeader title="Preview patterns" />
          <Card style={{ gap: 10 }}>
            <View style={styles.rowBetween}>
              <Text style={[TYPE.bodyS, { color: theme.colors.textSecondary }]}>
                Escalation intensity preview
              </Text>
              <Text style={[styles.mono, { color: theme.colors.amber }]}>Stage {previewStage}</Text>
            </View>
            <SegmentedControl
              value={String(previewStage)}
              onChange={(val) => setPreviewStage(Number(val) as EscalationStage)}
              options={[
                { value: '1', label: 'Stage 1 · Gentle' },
                { value: '2', label: 'Stage 2 · Firm' },
                { value: '3', label: 'Stage 3 · Urgent' },
              ]}
            />
          </Card>

          <Card style={styles.groupedCard}>
            {ORDERED_HAPTIC_PATTERNS.map((pattern, idx) => {
              const sched = buildToneSchedule(
                pattern.id,
                previewStage,
                vibrationStrengthPct,
                toneStyle,
              );
              const waveStr = pattern.waveformsMs[previewStage].join('-') + 'ms';
              return (
                <React.Fragment key={pattern.id}>
                  {idx > 0 ? <HairlineDivider /> : null}
                  <View style={styles.patternRow}>
                    <View style={{ flex: 1, minWidth: 0, gap: 3 }}>
                      <Text style={[TYPE.h4, { color: theme.colors.text }]}>
                        {tr(pattern.titleKey)}
                      </Text>
                      <Text style={[styles.glyph, { color: theme.colors.amber }]}>
                        {pattern.glyph}
                      </Text>
                      <Text style={[styles.mono, { color: theme.colors.textMuted }]}>
                        {usesEarbuds ? `${sched.primaryFrequencyHz} Hz · ${waveStr}` : waveStr}
                      </Text>
                    </View>
                    <ActionButton
                      label={tr('patterns.preview')}
                      variant="secondary"
                      compact
                      onPress={() => void handlePreview(pattern.id, pattern.previewToastKey)}
                    />
                  </View>
                </React.Fragment>
              );
            })}
          </Card>
        </View>

        {isConnected && alertOutputMode === 'wristband' ? (
          <ActionButton
            label={tr('action.findMyBand')}
            variant="amber"
            icon="radio-outline"
            onPress={() => void handleFind()}
          />
        ) : null}

        <ToastBanner message={toast || null} />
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
    gap: 18,
  },
  rowBetween: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 10,
  },
  mono: {
    fontFamily: FONTS.mono,
    fontSize: 11.5,
  },
  groupedCard: {
    paddingVertical: 4,
    paddingHorizontal: 14,
  },
  patternRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    paddingVertical: 12,
  },
  glyph: {
    fontFamily: FONTS.mono,
    fontSize: 12,
  },
});
