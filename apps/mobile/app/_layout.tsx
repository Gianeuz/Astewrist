import { screenLayout, useStackAnimation } from '../src/components/PageMotion';
import { Ambience } from '../src/learning/Ambience';
import { JournalProvider } from '../src/learning/Journal';
import '../src/theme/controls.css';
import React, { useEffect, useLayoutEffect } from 'react';
import { Platform, useWindowDimensions } from 'react-native';
import { Stack } from 'expo-router';
import { StatusBar } from 'expo-status-bar';
import { initialWindowMetrics, SafeAreaProvider } from 'react-native-safe-area-context';
import {
  useFonts,
  Inter_400Regular,
  Inter_500Medium,
  Inter_600SemiBold,
  Inter_700Bold,
  Inter_800ExtraBold,
} from '@expo-google-fonts/inter';
import { JetBrainsMono_500Medium } from '@expo-google-fonts/jetbrains-mono';
import { useAstewristStore } from '../src/store/useAstewristStore';
import { isRecoveryCallback } from '../src/services/account';
import { unlockLocalAlertAudio } from '../src/services/haptics';
import { getTheme } from '../src/theme/tokens';
import { isDesktopChassisViewport, MobileFrame } from '../src/components/MobileFrame';
import { LaunchIntro } from '../src/components/LaunchIntro';
import { DemoControlDeck } from '../src/components/DemoControlDeck';

export default function RootLayout() {
  const userId = useAstewristStore((s) => s.cloudUserId);
  const guest = useAstewristStore((s) => s.guestMode);
  const canUseApp = !!userId || guest;
  const authReady = useAstewristStore((s) => s.authReady);
  const themeMode = useAstewristStore((s) => s.themeMode);
  const initializeTransportListeners = useAstewristStore((s) => s.initializeTransportListeners);
  const initCloudAuth = useAstewristStore((s) => s.initCloudAuth);
  const tick = useAstewristStore((s) => s.tick);
  const { width, height } = useWindowDimensions();
  const animation = useStackAnimation();
  const theme = getTheme(themeMode);

  const [fontsLoaded, fontError] = useFonts({
    Inter_400Regular,
    Inter_500Medium,
    Inter_600SemiBold,
    Inter_700Bold,
    Inter_800ExtraBold,
    JetBrainsMono_500Medium,
  });

  useEffect(() => initCloudAuth(), [initCloudAuth]);

  // Opening a recovery link in an existing /login tab only changes the fragment.
  // Restart with the isolated recovery client before Supabase reads that link.
  useEffect(() => {
    if (Platform.OS !== 'web' || typeof window === 'undefined') return;
    const handleLink = () => {
      const { pathname, hash } = window.location;
      if (isRecoveryCallback(pathname, hash)) window.location.reload();
    };
    window.addEventListener('hashchange', handleLink);
    return () => window.removeEventListener('hashchange', handleLink);
  }, []);

  useEffect(() => {
    if (!canUseApp) return;
    const cleanupTransport = initializeTransportListeners();
    const interval = setInterval(() => {
      tick();
    }, 1000);
    return () => {
      cleanupTransport();
      clearInterval(interval);
    };
  }, [initializeTransportListeners, canUseApp, userId, tick]);

  // Unlock browser Web Audio on the first user gesture so live timer/Realtime earbud cues play reliably
  useEffect(() => {
    if (Platform.OS !== 'web' || typeof window === 'undefined') return;
    const handleFirstGesture = () => {
      void unlockLocalAlertAudio();
    };
    window.addEventListener('pointerdown', handleFirstGesture, { once: true, passive: true });
    window.addEventListener('keydown', handleFirstGesture, { once: true, passive: true });
    return () => {
      window.removeEventListener('pointerdown', handleFirstGesture);
      window.removeEventListener('keydown', handleFirstGesture);
    };
  }, []);

  // Apply browser colors before the first paint of each new theme.
  useLayoutEffect(() => {
    if (Platform.OS !== 'web' || typeof document === 'undefined') return;
    const isDesktopChassis = isDesktopChassisViewport(width, height);
    const chromeColor = isDesktopChassis ? theme.colors.webBackdrop : theme.colors.canvas;

    document.documentElement.style.colorScheme = themeMode;
    document.documentElement.dataset.theme = themeMode;
    document.documentElement.style.backgroundColor = chromeColor;
    document.body.style.backgroundColor = chromeColor;

    const themeMetas = document.querySelectorAll<HTMLMetaElement>('meta[name="theme-color"]');
    if (themeMetas.length > 0) {
      themeMetas.forEach((meta) => {
        meta.setAttribute('content', chromeColor);
      });
    } else {
      const meta = document.createElement('meta');
      meta.name = 'theme-color';
      meta.content = chromeColor;
      document.head.appendChild(meta);
    }

    const appleStatus = document.querySelector<HTMLMetaElement>(
      'meta[name="apple-mobile-web-app-status-bar-style"]',
    );
    if (appleStatus) {
      appleStatus.setAttribute('content', themeMode === 'dark' ? 'black-translucent' : 'default');
    }
  }, [themeMode, theme.colors.canvas, theme.colors.webBackdrop, width, height]);

  const ready = authReady && (fontsLoaded || !!fontError);
  return (
    <>
      {ready ? (
        <SafeAreaProvider initialMetrics={initialWindowMetrics}>
          <StatusBar style={themeMode === 'dark' ? 'light' : 'dark'} />
          <MobileFrame>
            <JournalProvider key={userId ?? 'local'} uid={userId}>
              <Stack
                screenLayout={screenLayout}
                screenOptions={{
                  animation,
                  headerShown: false,
                  contentStyle: { backgroundColor: theme.colors.canvas },
                }}
              >
                <Stack.Screen name="index" />
                <Stack.Protected guard={!canUseApp}>
                  <Stack.Screen name="welcome" />
                </Stack.Protected>
                <Stack.Protected guard={!userId}>
                  <Stack.Screen name="login" />
                  <Stack.Screen name="admin" />
                </Stack.Protected>
                <Stack.Protected guard={canUseApp}>
                  <Stack.Screen name="(onboarding)" />
                  <Stack.Screen name="(tabs)" />
                  <Stack.Screen name="active-session/[id]" />
                  <Stack.Screen name="alerts/gear-alert" />
                  <Stack.Screen name="alerts/safety-net" />
                  <Stack.Screen name="alerts/session-alert" />
                  <Stack.Screen name="gear/[id]" />
                  <Stack.Screen name="wristband-settings" />
                  <Stack.Screen name="reviewer" />
                  <Stack.Screen name="exam" />
                  <Stack.Screen name="learning" />
                  <Stack.Screen name="design-system" />
                </Stack.Protected>
              </Stack>
              {canUseApp && (
                <>
                  <Ambience />
                  <DemoControlDeck />
                </>
              )}
            </JournalProvider>
          </MobileFrame>
        </SafeAreaProvider>
      ) : null}
      <LaunchIntro ready={ready} />
    </>
  );
}