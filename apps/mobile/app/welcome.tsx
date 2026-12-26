import { LegalLinks } from '../src/components/legal/Legal';
import React, { useEffect, useState } from 'react';
import { StyleSheet, Text, View } from 'react-native';
import { useIsFocused, useRouter } from 'expo-router';
import Ionicons from '@expo/vector-icons/Ionicons';
import { SafeAreaView } from 'react-native-safe-area-context';
import {
  ActionButton, AppHeader, Card, Countdown, ScreenScrollView, SegmentedControl, useAppTheme, useT,
} from '../src/components/ui';
import { useAstewristStore } from '../src/store/useAstewristStore';
import { webDataSet } from '../src/theme/responsive';
import { DURATION_OPTIONS } from '../src/store/sessionModes';
import { RADII, SPACING, TYPE } from '../src/theme/tokens';

// The preview never starts a tracked session or triggers device alerts.
function TimerPreview() {
  const { colors } = useAppTheme();
  const tr = useT();
  const focused = useIsFocused();
  const welcomePreviewMinutes = useAstewristStore((s) => s.welcomePreviewMinutes);
  const setWelcomePreviewMinutes = useAstewristStore((s) => s.setWelcomePreviewMinutes);
  const initialMin =
    welcomePreviewMinutes &&
    DURATION_OPTIONS.some((opt) => Number(opt.value) === welcomePreviewMinutes)
      ? welcomePreviewMinutes
      : 25;
  const [minutes, setMinutes] = useState(String(initialMin));
  const [seconds, setSeconds] = useState(initialMin * 60);
  const [end, setEnd] = useState<number | null>(null);
  const total = Number(minutes) * 60;
  const playLabel = end ? 'landing.pause' : seconds > 0 && seconds < total ? 'landing.resume' : 'landing.try';

  useEffect(() => {
    if (!end) return;
    if (!focused) {
      setEnd(null);
      return;
    }
    const tick = () => {
      const left = Math.max(0, Math.ceil((end - Date.now()) / 1000));
      setSeconds(left);
      if (!left) setEnd(null);
    };
    const timer = setInterval(tick, 1000);
    return () => clearInterval(timer);
  }, [end, focused]);

  function reset(value: string, persist = false) {
    setEnd(null);
    setMinutes(value);
    setSeconds(Number(value) * 60);
    if (persist) {
      setWelcomePreviewMinutes(Number(value));
    }
  }

  return (
    <Card style={styles.preview}>
      <View style={styles.row}>
        <Ionicons name="timer-outline" size={18} color={colors.accent} />
        <Text style={[TYPE.h4, { color: colors.text }]}>{tr('landing.preview')}</Text>
      </View>
      <View key={minutes} {...webDataSet({ motion: 'step' })}>
        <Countdown seconds={seconds} color={colors.text} />
      </View>
      <SegmentedControl
        options={DURATION_OPTIONS}
        value={minutes}
        onChange={(value) => { if (value !== minutes) reset(value, true); }}
      />
      <View style={styles.row}>
        <ActionButton
          style={{ flex: 1 }}
          variant="secondary"
          icon={end ? 'pause' : 'play'}
          label={tr(playLabel)}
          onPress={() => {
            if (end) {
              setSeconds(Math.max(0, Math.ceil((end - Date.now()) / 1000)));
              setEnd(null);
            } else {
              if (!seconds) setSeconds(total);
              setEnd(Date.now() + (seconds || total) * 1000);
            }
          }}
        />
        <ActionButton
          variant="ghost"
          label={tr('landing.reset')}
          icon="refresh-outline"
          disabled={!end && seconds === total}
          onPress={() => reset(minutes)}
        />
      </View>
    </Card>
  );
}

export default function Landing() {
  const router = useRouter();
  const tr = useT();
  const { colors } = useAppTheme();
  const continueAsGuest = useAstewristStore((s) => s.continueAsGuest);
  const configured = useAstewristStore((s) => s.cloudConfigured);
  return (
    <SafeAreaView edges={['bottom']} style={{ flex: 1, backgroundColor: colors.canvas }}>
      <AppHeader hideBell hideThemeToggle />
      <ScreenScrollView contentContainerStyle={styles.content}>
        <View style={styles.panel}>
          <View style={{ gap: SPACING.sm }}>
            <Text accessibilityRole="header" style={[TYPE.display, { color: colors.text }]}>
              {tr('landing.title')}
            </Text>
            <Text style={[TYPE.bodyL, { color: colors.textSecondary }]}>{tr('landing.intro')}</Text>
          </View>
          <TimerPreview />
          <View style={{ gap: SPACING.sm }}>
            {configured ? (
              <>
                <ActionButton
                  label={tr('auth.signup')}
                  icon="person-add-outline"
                  onPress={() => router.push({ pathname: '/login', params: { mode: 'signup' } })}
                />
                <View style={styles.row}>
                  <ActionButton style={{ flex: 1 }} label={tr('auth.login')} variant="secondary" onPress={() => router.push('/login')} />
                  <ActionButton style={{ flex: 1 }} label={tr('auth.skip')} variant="ghost" onPress={continueAsGuest} />
                </View>
              </>
            ) : (
              <>
                <Text style={[TYPE.bodyM, { color: colors.textSecondary }]}>{tr('auth.unavailable')}</Text>
                <ActionButton label={tr('auth.skip')} onPress={continueAsGuest} />
              </>
            )}
            <Text style={[TYPE.bodyS, { color: colors.textSecondary, textAlign: 'center' }]}>
              {tr('auth.guestNote')}
            </Text>
            <LegalLinks />
          </View>
        </View>
      </ScreenScrollView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  content: { flexGrow: 1, alignItems: 'center', padding: SPACING.md, paddingVertical: SPACING.lg },
  panel: { flexGrow: 1, width: '100%', maxWidth: 400, justifyContent: 'center', gap: SPACING.lg },
  row: { flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: SPACING.sm },
  preview: { gap: 12, borderRadius: RADII.card + SPACING.md, padding: SPACING.md },
});
