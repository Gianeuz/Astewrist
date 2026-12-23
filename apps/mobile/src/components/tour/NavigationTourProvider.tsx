import React, {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useLayoutEffect,
  useMemo,
  useRef,
  useState,
} from 'react';
import { Platform, StyleSheet, Text, View } from 'react-native';
import { useIsFocused, useRouter } from 'expo-router';
import type { BottomTabBarButtonProps } from 'expo-router/js-tabs';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { selectTopAlert, useAstewristStore } from '../../store/useAstewristStore';
import { RADII, TYPE } from '../../theme/tokens';
import { LaunchTarget } from '../launch/launchMotion';
import { useAppTheme, useT } from '../ui';
import { arrive, FIRST_STEP, TOUR_STEPS, type TourState } from './navigationTour';
import { NavigationTourOverlay } from './NavigationTourOverlay';

type Node = React.ComponentRef<typeof View>;
type TourContext = {
  active: boolean;
  anchors: React.RefObject<Map<string, Node>>;
  ready: (tab: string) => void;
  replay?: () => void;
};

const Tour = createContext<TourContext | null>(null);
export function useNavigationTour() {
  const value = useContext(Tour);
  if (!value) throw new Error('Navigation tour requires the tab layout');
  return value;
}

// While locked, preserve the platform tab layout and labels without rendering
// links, long-press handlers or secondary focus targets under the spotlight.
export function TourTabButton({ name, button }: { name: string; button: BottomTabBarButtonProps }) {
  const { anchors } = useNavigationTour();
  const register = useCallback(
    (node: Node | null) => {
      if (node) anchors.current.set(name, node);
      else anchors.current.delete(name);
    },
    [anchors, name],
  );
  return (
    <View
      ref={register}
      collapsable={false}
      role="tab"
      aria-selected={button['aria-selected']}
      style={button.style}
    >
      {button.children}
    </View>
  );
}

export function NavigationTourProvider({ children }: React.PropsWithChildren) {
  const router = useRouter();
  const focused = useIsFocused();
  const launching = useContext(LaunchTarget) !== null;
  const pending = useAstewristStore((s) => s.hasCompletedOnboarding && s.navigationTourPending);
  const finish = useAstewristStore((s) => s.finishNavigationTour);
  const interrupted = useAstewristStore(
    (s) => !!selectTopAlert(s) || s.safetyNet.status === 'lapse' || s.demoDrawerOpen,
  );
  const [tab, ready] = useState('');
  const [state, setState] = useState<TourState | null>(null);
  const [success, setSuccess] = useState(false);
  const attempted = useRef(false);
  const navigating = useRef(false);
  const anchors = useRef(new Map<string, Node>());
  const background = useRef<Node>(null);
  const active = !!state && focused && !interrupted;
  const tr = useT();
  const { colors } = useAppTheme();
  const insets = useSafeAreaInsets();

  const stop = useCallback(() => {
    navigating.current = false;
    setState(null);
  }, []);
  const skip = useCallback(() => {
    finish('skipped');
    stop();
  }, [finish, stop]);

  useLayoutEffect(() => {
    if (!focused || interrupted) {
      stop();
      setSuccess(false);
      return;
    }
    if (state) {
      const next = arrive(state, tab);
      if (next === 'complete') {
        finish('completed');
        stop();
        setSuccess(true);
      } else if (next !== state) {
        navigating.current = false;
        setState(next);
      }
    } else if (!attempted.current && pending && !launching && tab === 'home') {
      attempted.current = true;
      setState(FIRST_STEP);
    }
  }, [focused, interrupted, pending, launching, tab, state, finish, stop]);

  useEffect(() => {
    if (!state?.waiting) return;
    const timeout = setTimeout(stop, 8000);
    return () => clearTimeout(timeout);
  }, [state, stop]);
  useEffect(() => {
    if (!success) return;
    const timer = setTimeout(() => setSuccess(false), 2000);
    return () => clearTimeout(timer);
  }, [success]);

  useLayoutEffect(() => {
    if (Platform.OS !== 'web') return;
    const node = background.current as unknown as HTMLElement;
    node.inert = active;
    return () => {
      node.inert = false;
    };
  }, [active]);

  const visit = useCallback(
    (index: number) => {
      if (navigating.current || interrupted) return;
      attempted.current = true;
      navigating.current = true;
      setState({ index, waiting: true });
      const destination = index === -1 ? 'home' : TOUR_STEPS[index].tab;
      router.replace(`/(tabs)/${destination}`);
    },
    [interrupted, router],
  );
  const context = useMemo(
    () => ({ active, anchors, ready, replay: interrupted ? undefined : () => visit(-1) }),
    [active, interrupted, visit],
  );

  return (
    <Tour.Provider value={context}>
      <View style={styles.frame}>
        <View
          ref={background}
          style={styles.frame}
          pointerEvents={active ? 'none' : 'auto'}
          accessibilityElementsHidden={active}
          importantForAccessibility={active ? 'no-hide-descendants' : 'auto'}
        >
          {children}
        </View>
        {active && state && (
          <NavigationTourOverlay
            state={state}
            anchors={anchors}
            onSkip={skip}
            onAdvance={() => visit(state.index)}
            onFailure={stop}
          />
        )}
        {success && (
          <View
            pointerEvents="none"
            style={[styles.toast, { bottom: insets.bottom + 96, backgroundColor: colors.primary }]}
          >
            <Text
              accessibilityLiveRegion="polite"
              style={[TYPE.h4, { color: colors.primaryTextOn }]}
            >
              {tr('tour.done')}
            </Text>
          </View>
        )}
      </View>
    </Tour.Provider>
  );
}

const styles = StyleSheet.create({
  frame: { flex: 1 },
  toast: {
    position: 'absolute',
    alignSelf: 'center',
    borderRadius: RADII.pill,
    paddingHorizontal: 20,
    paddingVertical: 12,
  },
});
