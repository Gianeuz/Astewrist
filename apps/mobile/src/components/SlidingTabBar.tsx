import React, { useCallback, useContext, useEffect, useState } from 'react';
import {
  Keyboard,
  Platform,
  Pressable,
  StyleSheet,
  Text,
  View,
  type LayoutChangeEvent,
  type StyleProp,
  type ViewStyle,
} from 'react-native';
import {
  BottomTabBarHeightCallbackContext,
  type BottomTabBarProps,
} from 'expo-router/js-tabs';
import Animated, {
  useAnimatedStyle,
  useReducedMotion,
  useSharedValue,
  withSpring,
  withTiming,
  type SharedValue,
} from 'react-native-reanimated';
import { MOTION_DURATION, MOTION_EASING, MOTION_SPRING } from '../theme/motion';
import { FONTS, MIN_TOUCH_TARGET } from '../theme/tokens';
import { SlideTrack } from './SlideTrack';
import { useAppTheme } from './ui';

const DOCK_HEIGHT = 62;
const DOCK_PAD = 4;
const DOCK_RADIUS = Math.round(DOCK_HEIGHT * 0.45);
const TAB_RADIUS = DOCK_RADIUS - DOCK_PAD - 1;

function NativeTabPressSlot({
  accessibilityLabel,
  focused,
  isDragging,
  onLongPress,
  onPress,
  style,
  testID,
  children,
}: {
  accessibilityLabel: string;
  focused: boolean;
  isDragging: SharedValue<boolean>;
  onLongPress: () => void;
  onPress: () => void;
  style?: StyleProp<ViewStyle>;
  testID?: string;
  children: React.ReactNode;
}) {
  const reduced = Boolean(useReducedMotion());
  const pressScale = useSharedValue(1);
  const pressOpacity = useSharedValue(1);

  useEffect(() => {
    if (reduced) {
      pressScale.set(1);
    }
  }, [reduced, pressScale]);

  const animatedStyle = useAnimatedStyle(() => {
    if (isDragging.get()) {
      return {
        opacity: 1,
        transform: [{ scale: 1 }],
      };
    }
    return {
      opacity: pressOpacity.get(),
      transform: [{ scale: pressScale.get() }],
    };
  });

  const handlePressIn = useCallback(() => {
    if (reduced) {
      pressOpacity.set(0.75);
      return;
    }
    pressScale.set(
      withTiming(0.96, {
        duration: MOTION_DURATION.pressIn,
        easing: MOTION_EASING.out,
      }),
    );
  }, [reduced, pressOpacity, pressScale]);

  const handlePressOut = useCallback(() => {
    pressOpacity.set(1);
    pressScale.set(reduced ? 1 : withSpring(1, MOTION_SPRING.tactile));
  }, [reduced, pressOpacity, pressScale]);

  return (
    <Animated.View style={[styles.tabSlot, animatedStyle]}>
      <Pressable
        accessibilityRole="tab"
        accessibilityLabel={accessibilityLabel}
        accessibilityState={{ selected: focused }}
        aria-selected={focused}
        testID={testID}
        onPressIn={handlePressIn}
        onPressOut={handlePressOut}
        onPress={onPress}
        onLongPress={onLongPress}
        style={[styles.tabButton, style]}
      >
        {children}
      </Pressable>
    </Animated.View>
  );
}

export function SlidingTabBar({
  state,
  descriptors,
  emitter,
  navigateToTab,
  insets,
}: BottomTabBarProps) {
  const { colors, mode } = useAppTheme();
  const reduced = Boolean(useReducedMotion());
  const onHeightChange = useContext(BottomTabBarHeightCallbackContext);
  const [keyboardShown, setKeyboardShown] = useState(false);

  const count = state.routes.length;
  const focusedRoute = state.routes[state.index];
  const focusedOptions = focusedRoute ? descriptors[focusedRoute.key]?.options : undefined;
  const hideOnKeyboard = Boolean(focusedOptions?.tabBarHideOnKeyboard);
  const hasCustomTabButton = state.routes.some((route) =>
    Boolean(descriptors[route.key]?.options.tabBarButton),
  );

  const innerWidth = useSharedValue(0);
  const activeSlot = useSharedValue(state.index);
  const pendingTarget = useSharedValue(-1);
  const isDragging = useSharedValue(false);

  useEffect(() => {
    const showEvent = Platform.OS === 'ios' ? 'keyboardWillShow' : 'keyboardDidShow';
    const hideEvent = Platform.OS === 'ios' ? 'keyboardWillHide' : 'keyboardDidHide';
    const showSub = Keyboard.addListener(showEvent, () => setKeyboardShown(true));
    const hideSub = Keyboard.addListener(hideEvent, () => setKeyboardShown(false));
    return () => {
      showSub.remove();
      hideSub.remove();
    };
  }, []);

  useEffect(() => {
    if (pendingTarget.get() === state.index) {
      pendingTarget.set(-1);
      return;
    }
    pendingTarget.set(-1);
    activeSlot.set(
      reduced ? state.index : withSpring(state.index, MOTION_SPRING.segment),
    );
  }, [state.index, reduced, activeSlot, pendingTarget]);

  const handleBarLayout = useCallback(
    ({ nativeEvent }: LayoutChangeEvent) => {
      onHeightChange?.(nativeEvent.layout.height);
    },
    [onHeightChange],
  );

  useEffect(() => {
    if (hideOnKeyboard && keyboardShown) {
      onHeightChange?.(0);
    }
  }, [hideOnKeyboard, keyboardShown, onHeightChange]);

  const handleTrackLayout = useCallback(
    ({ nativeEvent }: LayoutChangeEvent) => {
      const nextWidth = nativeEvent.layout.width;
      if (nextWidth > 0 && nextWidth !== innerWidth.get()) {
        innerWidth.set(nextWidth);
      }
    },
    [innerWidth],
  );

  const handleSelectIndex = useCallback(
    (index: number): boolean => {
      const target = state.routes[index];
      if (!target) return false;
      const event = emitter.emit({
        type: 'tabPress',
        target: target.key,
        canPreventDefault: true,
      });
      if (event.defaultPrevented) return false;
      if (index !== state.index) {
        navigateToTab(target.key);
      }
      return true;
    },
    [state.routes, state.index, emitter, navigateToTab],
  );

  const pillAnimatedStyle = useAnimatedStyle(() => {
    const w = innerWidth.get();
    const slotW = count > 0 ? w / count : 0;
    return {
      width: slotW,
      opacity: slotW > 0 ? 1 : 0,
      transform: [{ translateX: activeSlot.get() * slotW }],
    };
  }, [count]);

  if (hideOnKeyboard && keyboardShown) {
    return null;
  }

  const bottomInset = Math.max(10, insets.bottom);
  const horizontalInset = Math.max(12, insets.left, insets.right);
  const dark = mode === 'dark';

  return (
    <View
      onLayout={handleBarLayout}
      style={[
        styles.outerBar,
        {
          backgroundColor: colors.canvas,
          paddingBottom: bottomInset,
          paddingHorizontal: horizontalInset,
        },
      ]}
    >
      <SlideTrack
        tabs
        selected={state.index}
        count={count}
        inset={DOCK_PAD}
        slidePosition={activeSlot}
        pendingTarget={pendingTarget}
        isDragging={isDragging}
        disabled={hasCustomTabButton}
        onSelect={handleSelectIndex}
      >
        <View
          role="tablist"
          style={[
            styles.dock,
            {
              backgroundColor: colors.surfaceMuted,
              borderColor: dark ? colors.border : 'transparent',
              shadowColor: dark ? '#000000' : '#133163',
            },
          ]}
        >
          <View
            pointerEvents="none"
            onLayout={handleTrackLayout}
            style={styles.pillTrack}
          >
            <Animated.View
              style={[
                styles.pill,
                {
                  backgroundColor: colors.surfaceElevated,
                  borderColor: dark ? colors.borderStrong : colors.border,
                },
                pillAnimatedStyle,
              ]}
            />
          </View>

          {state.routes.map((route, index) => {
            const focused = index === state.index;
            const descriptor = descriptors[route.key];
            const options = descriptor?.options ?? {};
            const activeTint =
              options.tabBarActiveTintColor ??
              focusedOptions?.tabBarActiveTintColor ??
              colors.text;
            const inactiveTint =
              options.tabBarInactiveTintColor ??
              focusedOptions?.tabBarInactiveTintColor ??
              colors.textSecondary;
            const color = focused ? activeTint : inactiveTint;

            const labelString =
              typeof options.tabBarLabel === 'string'
                ? options.tabBarLabel
                : options.title ?? route.name;

            const accessibilityLabel =
              options.tabBarAccessibilityLabel ??
              (Platform.OS === 'ios'
                ? `${labelString}, tab, ${index + 1} of ${count}`
                : labelString);

            const onPress = () => {
              const event = emitter.emit({
                type: 'tabPress',
                target: route.key,
                canPreventDefault: true,
              });
              if (!focused && !event.defaultPrevented) {
                navigateToTab(route.key);
              }
            };

            const onLongPress = () => {
              emitter.emit({
                type: 'tabLongPress',
                target: route.key,
              });
            };

            const iconNode = options.tabBarIcon
              ? options.tabBarIcon({ focused, color, size: 20 })
              : null;

            const showLabel = options.tabBarShowLabel !== false;
            const labelNode = !showLabel ? null : typeof options.tabBarLabel === 'function' ? (
              options.tabBarLabel({
                focused,
                color,
                position: 'below-icon',
                children: labelString,
              })
            ) : (
              <Text
                numberOfLines={1}
                allowFontScaling={options.tabBarAllowFontScaling}
                style={[styles.tabLabel, { color }, options.tabBarLabelStyle]}
              >
                {labelString}
              </Text>
            );

            const content = (
              <>
                {iconNode}
                {labelNode}
              </>
            );

            if (options.tabBarButton) {
              return (
                <React.Fragment key={route.key}>
                  {options.tabBarButton({
                    children: content,
                    onPress,
                    onLongPress,
                    'aria-label': accessibilityLabel,
                    testID: options.tabBarButtonTestID,
                    role: Platform.OS === 'ios' ? 'button' : 'tab',
                    'aria-selected': focused,
                    style: [styles.tabButton, options.tabBarItemStyle],
                  })}
                </React.Fragment>
              );
            }

            return (
              <NativeTabPressSlot
                key={route.key}
                accessibilityLabel={accessibilityLabel}
                focused={focused}
                isDragging={isDragging}
                onPress={onPress}
                onLongPress={onLongPress}
                style={options.tabBarItemStyle}
                testID={options.tabBarButtonTestID}
              >
                {content}
              </NativeTabPressSlot>
            );
          })}
        </View>
      </SlideTrack>
    </View>
  );
}

const styles = StyleSheet.create({
  outerBar: {
    paddingTop: 6,
  },
  dock: {
    flexDirection: 'row',
    alignItems: 'stretch',
    height: DOCK_HEIGHT,
    padding: DOCK_PAD,
    borderRadius: DOCK_RADIUS,
    borderCurve: 'continuous',
    borderWidth: 1,
    shadowOffset: { width: 0, height: 6 },
    shadowOpacity: 0.16,
    shadowRadius: 14,
    elevation: 6,
  },
  pillTrack: {
    position: 'absolute',
    top: DOCK_PAD,
    right: DOCK_PAD,
    bottom: DOCK_PAD,
    left: DOCK_PAD,
  },
  pill: {
    height: '100%',
    borderRadius: TAB_RADIUS,
    borderCurve: 'continuous',
    borderWidth: 1,
  },
  tabSlot: {
    flex: 1,
    minWidth: MIN_TOUCH_TARGET,
  },
  tabButton: {
    flex: 1,
    minHeight: MIN_TOUCH_TARGET,
    minWidth: MIN_TOUCH_TARGET,
    borderRadius: TAB_RADIUS,
    borderCurve: 'continuous',
    alignItems: 'center',
    justifyContent: 'center',
    paddingVertical: 4,
  },
  tabLabel: {
    fontFamily: FONTS.semibold,
    fontSize: 11,
    lineHeight: 13,
    marginTop: 2,
    textAlign: 'center',
  },
});
