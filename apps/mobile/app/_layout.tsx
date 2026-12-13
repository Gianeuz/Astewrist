import React, { useEffect } from 'react';
import { ActivityIndicator, Platform, useWindowDimensions, View } from 'react-native';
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
import { usePabantayStore } from '../src/store/usePabantayStore';
import { unlockLocalAlertAudio } from '../src/services/haptics';
import { getTheme } from '../src/theme/tokens';
import { isDesktopChassisViewport, MobileFrame } from '../src/components/MobileFrame';
import { DemoControlDeck } from '../src/components/DemoControlDeck';

export default function RootLayout() {
  const themeMode = usePabantayStore((s) => s.themeMode);
  const initializeTransportListeners = usePabantayStore((s) => s.initializeTransportListeners);
  const initCloudAuth = usePabantayStore((s) => s.initCloudAuth);
  const tick = usePabantayStore((s) => s.tick);
  const { width, height } = useWindowDimensions();
  const theme = getTheme(themeMode);

  const [fontsLoaded] = useFonts({
    Inter_400Regular,
    Inter_500Medium,
    Inter_600SemiBold,
    Inter_700Bold,
    Inter_800ExtraBold,
    JetBrainsMono_500Medium,
  });

  useEffect(() => {
    const cleanupTransport = initializeTransportListeners();
    const cleanupCloud = initCloudAuth();
    const interval = setInterval(() => {
      tick();
    }, 1000);
    return () => {
      cleanupTransport();
      cleanupCloud();
      clearInterval(interval);
    };
  }, [initializeTransportListeners, initCloudAuth, tick]);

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

  // Sync browser status bar (theme-color), color-scheme, and document background with in-app theme toggle
  useEffect(() => {
    if (Platform.OS !== 'web' || typeof document === 'undefined') return;
    const isDesktopChassis = isDesktopChassisViewport(width, height);
    const chromeColor = isDesktopChassis ? theme.colors.webBackdrop : theme.colors.canvas;
    const docBg = isDesktopChassis ? theme.colors.webBackdrop : theme.colors.canvas;

    document.documentElement.style.colorScheme = themeMode;
    document.documentElement.style.backgroundColor = docBg;
    document.body.style.backgroundColor = docBg;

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

  if (!fontsLoaded) {
    return (
      <View
        style={{
          flex: 1,
          alignItems: 'center',
          justifyContent: 'center',
          backgroundColor: theme.colors.canvas,
        }}
      >
        <ActivityIndicator size="large" color={theme.colors.primary} />
      </View>
    );
  }

  return (
    <SafeAreaProvider initialMetrics={initialWindowMetrics}>
      <StatusBar style={themeMode === 'dark' ? 'light' : 'dark'} />
      <MobileFrame>
        <Stack
          screenOptions={{
            headerShown: false,
            contentStyle: { backgroundColor: theme.colors.canvas },
            animation: 'slide_from_right',
          }}
        />
        <DemoControlDeck />
      </MobileFrame>
    </SafeAreaProvider>
  );
}
