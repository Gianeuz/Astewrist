import React, { useEffect } from 'react';
import { ActivityIndicator, View } from 'react-native';
import { Stack } from 'expo-router';
import { StatusBar } from 'expo-status-bar';
import { SafeAreaProvider } from 'react-native-safe-area-context';
import {
  useFonts,
  WorkSans_400Regular,
  WorkSans_500Medium,
  WorkSans_600SemiBold,
  WorkSans_700Bold,
  WorkSans_800ExtraBold,
} from '@expo-google-fonts/work-sans';
import { JetBrainsMono_500Medium } from '@expo-google-fonts/jetbrains-mono';
import { usePabantayStore } from '../src/store/usePabantayStore';
import { getTheme } from '../src/theme/tokens';
import { MobileFrame } from '../src/components/MobileFrame';
import { DemoControlDeck } from '../src/components/DemoControlDeck';

export default function RootLayout() {
  const themeMode = usePabantayStore((s) => s.themeMode);
  const initializeTransportListeners = usePabantayStore((s) => s.initializeTransportListeners);
  const initCloudAuth = usePabantayStore((s) => s.initCloudAuth);
  const tick = usePabantayStore((s) => s.tick);
  const theme = getTheme(themeMode);

  const [fontsLoaded] = useFonts({
    WorkSans_400Regular,
    WorkSans_500Medium,
    WorkSans_600SemiBold,
    WorkSans_700Bold,
    WorkSans_800ExtraBold,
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
    <SafeAreaProvider>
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
