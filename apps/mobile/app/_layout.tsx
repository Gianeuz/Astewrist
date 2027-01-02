import { GestureHandlerRootView } from 'react-native-gesture-handler';
import { useSessionNotifications } from '../src/services/sessionNotifications';
import { screenLayout, useStackAnimation } from '../src/components/PageMotion';
import { Ambience } from '../src/learning/Ambience';
import { ReviewerProvider } from '../src/reviewer/ReviewerAccess';
import { SeatmateProvider } from '../src/learning/SeatmateProvider';
import { StudySyncPrompts } from '../src/learning/StudySyncUI';
import { JournalProvider } from '../src/learning/Journal';
import '../src/theme/controls.css';
import React, { useEffect, useLayoutEffect, useMemo } from 'react';
import { Platform, useWindowDimensions } from 'react-native';
import { Stack, usePathname } from 'expo-router';
import { StatusBar } from 'expo-status-bar';
import { initialWindowMetrics, SafeAreaProvider } from 'react-native-safe-area-context';
import { useFonts } from 'expo-font';
import { Inter_400Regular } from '@expo-google-fonts/inter/400Regular';
import { Inter_500Medium } from '@expo-google-fonts/inter/500Medium';
import { Inter_600SemiBold } from '@expo-google-fonts/inter/600SemiBold';
import { Inter_700Bold } from '@expo-google-fonts/inter/700Bold';
import { Inter_800ExtraBold } from '@expo-google-fonts/inter/800ExtraBold';
import { JetBrainsMono_500Medium } from '@expo-google-fonts/jetbrains-mono/500Medium';
import { useAstewristStore } from '../src/store/useAstewristStore';
import { isRecoveryCallback } from '../src/services/account';
import { unlockLocalAlertAudio } from '../src/services/haptics';
import { getTheme } from '../src/theme/tokens';
import { syncBrowserThemeColor } from '../src/theme/changeTheme';
import { isDesktopChassisViewport, MobileFrame } from '../src/components/MobileFrame';
import { LaunchIntro } from '../src/components/launch/LaunchIntro';
import { LaunchTarget, type LogoView } from '../src/components/launch/launchMotion';
import { DemoControlDeck } from '../src/components/DemoControlDeck';
import { MOTION_DURATION, useDelayedUnmount } from '../src/theme/motion';

function DemoControlDeckGate() {
  const open = useAstewristStore((s) => s.demoDrawerOpen);
  const { mounted, phase } = useDelayedUnmount(open, MOTION_DURATION.sheetClose);
  return mounted ? <DemoControlDeck phase={phase} /> : null;
}

// Isolated leaf subscriber so pathname/viewport updates never re-render the root provider tree.
function WebThemeChromeSync() {
  const themeMode = useAstewristStore((s) => s.themeMode);
  const { width, height } = useWindowDimensions();
  const isIntro = usePathname() === '/intro';
  const theme = getTheme(themeMode);
  const isDesktop = isDesktopChassisViewport(width, height);
  const browserColor = isDesktop ? theme.colors.webBackdrop : theme.colors.canvas;
  const statusColor = isIntro && !isDesktop ? theme.colors.primarySoft : browserColor;

  // Paint the live page immediately. The browser bar follows the visible crossfade.
  useLayoutEffect(() => {
    if (Platform.OS !== 'web' || typeof document === 'undefined') return;
    document.documentElement.style.colorScheme = themeMode;
    document.documentElement.dataset.theme = themeMode;
    const faviconSvg = document.querySelector<HTMLLinkElement>('#app-favicon-svg');
    if (faviconSvg) {
      faviconSvg.href =
        themeMode === 'light' ? '/astewrist-braces-light.svg' : '/astewrist-braces.svg';
    }
    const favicon = document.querySelector<HTMLLinkElement>('#app-favicon');
    if (favicon) {
      favicon.href =
        themeMode === 'light' ? '/astewrist-braces-light-192.png' : '/astewrist-braces-192.png';
    }
    document.documentElement.style.backgroundColor = browserColor;
    document.body.style.backgroundColor = browserColor;

    const appleStatus = document.querySelector<HTMLMetaElement>(
      'meta[name="apple-mobile-web-app-status-bar-style"]',
    );
    if (appleStatus) {
      appleStatus.setAttribute('content', themeMode === 'dark' ? 'black-translucent' : 'default');
    }

    // Collapse initial media-scoped theme-color meta tags once JS takes over theme state
    // so syncBrowserThemeColor updates a single active tag across both OS schemes.
    const themeMetas = Array.from(
      document.querySelectorAll<HTMLMetaElement>('meta[name="theme-color"]'),
    );
    if (themeMetas.length > 1 || themeMetas[0]?.media) {
      const matched =
        typeof window !== 'undefined' && typeof window.matchMedia === 'function'
          ? themeMetas.find((m) => !m.media || window.matchMedia(m.media).matches)
          : undefined;
      const primary = themeMetas[0];
      if (primary) {
        primary.content = matched?.content || statusColor;
        primary.removeAttribute('media');
        for (const extra of themeMetas.slice(1)) extra.remove();
      }
    }
    return syncBrowserThemeColor(statusColor);
  }, [themeMode, browserColor, statusColor]);

  return null;
}

function LaunchIntroGate({
  ready,
  launchTarget,
  onFinish,
}: {
  ready: boolean;
  launchTarget: React.RefObject<LogoView | null>;
  onFinish: () => void;
}) {
  const isIntro = usePathname() === '/intro';
  return (
    <LaunchIntro ready={ready} target={isIntro ? null : launchTarget} onFinish={onFinish} />
  );
}

export default function RootLayout() {
  const launchTarget = React.useRef<LogoView>(null);
  const [launching, setLaunching] = React.useState(true);
  const finishLaunch = React.useCallback(() => setLaunching(false), []);
  const userId = useAstewristStore((s) => s.cloudUserId);
  const guest = useAstewristStore((s) => s.guestMode);
  const canUseApp = !!userId || guest;
  const authReady = useAstewristStore((s) => s.authReady);
  const themeMode = useAstewristStore((s) => s.themeMode);
  const initializeTransportListeners = useAstewristStore((s) => s.initializeTransportListeners);
  const initCloudAuth = useAstewristStore((s) => s.initCloudAuth);
  useSessionNotifications();
  const tick = useAstewristStore((s) => s.tick);
  const animation = useStackAnimation();
  const theme = getTheme(themeMode);

  const stackScreenOptions = useMemo(
    () => ({
      animation: launching ? ('none' as const) : animation,
      headerShown: false,
      contentStyle: { backgroundColor: theme.colors.canvas },
    }),
    [launching, animation, theme.colors.canvas],
  );

  const [fontsLoaded, fontError] = useFonts({
    Inter_400Regular,
    Inter_500Medium,
    Inter_600SemiBold,
    Inter_700Bold,
    Inter_800ExtraBold,
    JetBrainsMono_500Medium,
  });
  const [fontTimedOut, setFontTimedOut] = React.useState(false);

  useEffect(() => {
    if (Platform.OS !== 'web' || fontsLoaded || fontError) return;
    const timer = setTimeout(() => setFontTimedOut(true), 1800);
    return () => clearTimeout(timer);
  }, [fontsLoaded, fontError]);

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

  // Browsers that overlay the keyboard leave 100dvh unchanged. Size the
  // app to the visible area only while editing, and leave pinch zoom alone.
  useEffect(() => {
    if (Platform.OS !== 'web' || typeof window === 'undefined') return;
    const viewport = window.visualViewport;
    if (!viewport) return;
    const root = document.documentElement;
    const sync = () => {
      const field = document.activeElement;
      if (
        viewport.scale === 1 &&
        viewport.height < window.innerHeight &&
        field?.matches('input, textarea')
      ) {
        root.style.setProperty('--editing-height', viewport.height + 'px');
        field.scrollIntoView({ block: 'nearest' });
      } else {
        root.style.removeProperty('--editing-height');
      }
    };
    viewport.addEventListener('resize', sync);
    document.addEventListener('focusin', sync);
    document.addEventListener('focusout', sync);
    return () => {
      viewport.removeEventListener('resize', sync);
      document.removeEventListener('focusin', sync);
      document.removeEventListener('focusout', sync);
      root.style.removeProperty('--editing-height');
    };
  }, []);

  const ready = authReady && (fontsLoaded || !!fontError || fontTimedOut);
  return (
    <LaunchTarget.Provider value={launching ? launchTarget : null}>
      <WebThemeChromeSync />
      {ready ? (
        <SafeAreaProvider initialMetrics={initialWindowMetrics}>
          <StatusBar style={themeMode === 'dark' ? 'light' : 'dark'} />
          <GestureHandlerRootView>
            <MobileFrame>
              <JournalProvider key={userId ?? 'local'} uid={userId}>
                {userId && <StudySyncPrompts />}
                <ReviewerProvider uid={userId}>
                <SeatmateProvider key={userId ?? 'guest'} uid={userId} guestMode={guest}>
                <Stack
                  activityEnabled
                  screenLayout={screenLayout}
                  screenOptions={stackScreenOptions}
                >
                  <Stack.Screen name="index" />
                  <Stack.Screen name="+not-found" />
                  <Stack.Screen name="terms" />
                  <Stack.Screen name="privacy" />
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
                    <Stack.Screen name="alerts/safety-net" />
                    <Stack.Screen name="alerts/session-alert" />
                    <Stack.Screen name="wristband-settings" />
                    <Stack.Screen name="laptop-cli" />
                    <Stack.Screen name="reviewer" />
                    <Stack.Screen name="exam" />
                    <Stack.Screen name="learning" />
                    <Stack.Screen name="ai-seatmate" />
                    <Stack.Screen name="design-system" />
                  </Stack.Protected>
                </Stack>
                </SeatmateProvider>
                </ReviewerProvider>
                {canUseApp && (
                  <>
                    <Ambience />
                    <DemoControlDeckGate />
                  </>
                )}
              </JournalProvider>
            </MobileFrame>
          </GestureHandlerRootView>
        </SafeAreaProvider>
      ) : null}
      {launching && (
        <LaunchIntroGate ready={ready} launchTarget={launchTarget} onFinish={finishLaunch} />
      )}
    </LaunchTarget.Provider>
  );
}
