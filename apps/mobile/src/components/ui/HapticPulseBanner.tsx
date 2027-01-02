import { useEffect } from 'react';
import { Platform, Pressable, Text, View } from 'react-native';
import Reanimated, {
  FadeIn,
  cancelAnimation,
  useAnimatedStyle,
  useReducedMotion,
  useSharedValue,
  withRepeat,
  withTiming,
} from 'react-native-reanimated';
import { HAPTIC_PATTERNS, buildToneSchedule } from '@astewrist/core';
import { AppIcon, type AppIconName } from '../icons';
import { MOTION_DURATION, MOTION_EASING } from '../../theme/motion';
import { nativePressStyle, webDataSet } from '../../theme/responsive';
import { selectTopAlert, useAstewristStore } from '../../store/useAstewristStore';
import { HapticWaveformSvg } from './HapticWaveformSvg';
import { useAppTheme, useT } from './hooks';
import { styles } from './styles';

function NativePulseIcon({
  iconName,
  color,
  reduced,
}: {
  iconName: AppIconName;
  color: string;
  reduced: boolean;
}) {
  const pulse = useSharedValue(1);

  useEffect(() => {
    cancelAnimation(pulse);
    pulse.set(1);
    if (reduced) return;
    pulse.set(withRepeat(withTiming(0.45, { duration: 280 }), -1, true));
    return () => {
      cancelAnimation(pulse);
    };
  }, [reduced, pulse]);

  const pulseStyle = useAnimatedStyle(() => ({
    opacity: pulse.get(),
  }));

  return (
    <Reanimated.View style={pulseStyle}>
      <AppIcon name={iconName} size={18} color={color} />
    </Reanimated.View>
  );
}

export function HapticPulseBanner() {
  const theme = useAppTheme();
  const activeHaptic = useAstewristStore((s) => s.activeHaptic);
  const tr = useT();
  const vibrationStatus = useAstewristStore((s) => s.vibrationStatus);
  const localPlayback = useAstewristStore((s) => s.localPlayback);
  const topAlert = useAstewristStore(selectTopAlert);
  const simulateWristbandTap = useAstewristStore((s) => s.simulateWristbandTap);
  const confirmTopAlert = useAstewristStore((s) => s.confirmTopAlert);
  const stopActiveFeedback = useAstewristStore((s) => s.stopActiveFeedback);
  const reduced = Boolean(useReducedMotion());

  if (!activeHaptic && !localPlayback) return null;

  const isBand = Boolean(activeHaptic);
  const patternId = activeHaptic?.patternId ?? localPlayback!.patternId;
  const stage = activeHaptic?.stage ?? localPlayback!.stage;
  const intensityPct = activeHaptic?.intensityPct ?? localPlayback!.intensityPct;
  const spec = HAPTIC_PATTERNS[patternId];

  let iconName: AppIconName = 'pulse';
  let titlePrefix = 'Band buzzing';
  let detailSuffix = '';

  if (activeHaptic) {
    const hexFrame = activeHaptic.frameBytes
      .map((b) => `0x${b.toString(16).padStart(2, '0')}`)
      .join(' ');
    detailSuffix = `GATT [${hexFrame}]`;
  } else if (localPlayback) {
    const waveText = spec.waveformsMs[stage].join('-') + 'ms';
    if (localPlayback.outputMode === 'phone_vibrate') {
      iconName = 'phone-portrait-outline';
      titlePrefix = 'Phone vibration';
      detailSuffix = `Motor [${waveText}]`;
    } else if (localPlayback.outputMode === 'earbuds_tone') {
      const sched = buildToneSchedule(patternId, stage, intensityPct, localPlayback.toneStyle);
      iconName = 'headset-outline';
      titlePrefix = 'Earbuds Chime';
      detailSuffix = `${sched.primaryFrequencyHz} Hz · ${waveText}`;
    } else {
      const sched = buildToneSchedule(patternId, stage, intensityPct, localPlayback.toneStyle);
      iconName = 'headset-outline';
      titlePrefix = 'Phone + Earbuds';
      detailSuffix = `Vibrate + ${sched.primaryFrequencyHz} Hz`;
    }
  }

  if (!isBand && localPlayback?.outputMode !== 'earbuds_tone' && vibrationStatus) {
    if (vibrationStatus === 'requested' && Platform.OS === 'web') {
      if (localPlayback?.outputMode === 'phone_vibrate') {
        titlePrefix = 'Phone vibration requested';
        detailSuffix = 'Browser request sent';
      } else {
        detailSuffix = detailSuffix.replace(/^Vibrate \+/, 'Vibrate requested +');
      }
    } else if (vibrationStatus === 'pulse') {
      detailSuffix = 'Single pulse requested';
    } else if (vibrationStatus !== 'requested') {
      if (localPlayback?.outputMode === 'phone_and_earbuds') {
        titlePrefix = 'Earbuds Chime (no vibration)';
        detailSuffix = tr(`vibration.${vibrationStatus}`);
      } else {
        titlePrefix =
          vibrationStatus === 'hidden' ? tr('vibration.hidden') : tr('vibration.failed');
        detailSuffix = tr(`vibration.${vibrationStatus}`);
      }
    }
  }

  const handleAction = () => {
    if (isBand) {
      simulateWristbandTap();
    } else if (topAlert) {
      confirmTopAlert('phone_ui');
    } else {
      stopActiveFeedback();
    }
  };

  const actionLabel = isBand ? 'Tap Band' : topAlert ? 'Confirm' : 'Stop';

  const bannerStyle = [
    styles.hapticBanner,
    {
      backgroundColor: theme.colors.warmSurface,
      borderBottomColor: theme.colors.warmBorder,
    },
  ];

  const bannerBody = (
    <>
      {Platform.OS === 'web' ? (
        <View {...webDataSet({ motion: 'alert-icon' })}>
          <AppIcon name={iconName} size={18} color={theme.colors.amber} />
        </View>
      ) : (
        <NativePulseIcon iconName={iconName} color={theme.colors.amber} reduced={reduced} />
      )}
      <View style={{ flex: 1, minWidth: 0, gap: 2 }}>
        <View style={{ flexDirection: 'row', alignItems: 'center', gap: 6 }}>
          <Text
            style={[styles.hapticTitle, { color: theme.colors.text, flexShrink: 1 }]}
            numberOfLines={1}
          >
            {titlePrefix} · {intensityPct}% (Stage {stage})
          </Text>
          <HapticWaveformSvg
            patternId={patternId}
            stage={stage}
            color={theme.colors.amber}
            width={48}
            height={14}
            active
          />
        </View>
        <Text style={[styles.hapticMeta, { color: theme.colors.textSecondary }]} numberOfLines={1}>
          {topAlert ? topAlert.title : patternId} · {detailSuffix}
        </Text>
      </View>
      <Pressable
        accessibilityRole="button"
        accessibilityLabel={
          isBand ? 'Simulate wristband tap to confirm' : 'Confirm or stop active alert output'
        }
        onPress={handleAction}
        style={({ pressed }) => [
          styles.hapticTapBtn,
          { backgroundColor: pressed ? theme.colors.amberPressed : theme.colors.amber },
          nativePressStyle(pressed),
        ]}
      >
        <Text style={[styles.hapticTapText, { color: theme.colors.amberTextOn }]}>
          {actionLabel}
        </Text>
      </Pressable>
    </>
  );

  if (Platform.OS === 'web') {
    return (
      <View {...webDataSet({ motion: 'panel' })} style={bannerStyle}>
        {bannerBody}
      </View>
    );
  }

  return (
    <Reanimated.View
      entering={
        !reduced ? FadeIn.duration(MOTION_DURATION.fast).easing(MOTION_EASING.out) : undefined
      }
      style={bannerStyle}
    >
      {bannerBody}
    </Reanimated.View>
  );
}
