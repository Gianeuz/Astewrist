import React, { useCallback, useEffect } from 'react';
import {
  Platform,
  Pressable,
  StyleSheet,
  type GestureResponderEvent,
  type PressableProps,
} from 'react-native';
import Animated, {
  cancelAnimation,
  useAnimatedStyle,
  useReducedMotion,
  useSharedValue,
  withSpring,
  withTiming,
} from 'react-native-reanimated';
import { MOTION_DURATION, MOTION_EASING, MOTION_SPRING } from '../../theme/motion';

export type TactilePressableProps = PressableProps & {
  /** Target press-in scale on Native (default `0.97`). */
  scaleTo?: number;
};

const AnimatedPressable = Animated.createAnimatedComponent(Pressable);

function NativeTactilePressable({
  scaleTo = 0.97,
  style,
  disabled,
  onPress,
  onPressIn,
  onPressOut,
  children,
  ...rest
}: TactilePressableProps) {
  const reduced = Boolean(useReducedMotion());
  const scale = useSharedValue(1);
  const pressed = useSharedValue(0);

  const flatOpacity =
    reduced && typeof style !== 'function' && style
      ? StyleSheet.flatten(style)?.opacity
      : undefined;
  const restOpacity = typeof flatOpacity === 'number' ? flatOpacity : 1;

  useEffect(() => {
    if (disabled) {
      cancelAnimation(scale);
      scale.set(1);
      pressed.set(0);
    }
  }, [disabled, scale, pressed]);

  useEffect(() => {
    return () => {
      cancelAnimation(scale);
    };
  }, [scale]);

  const handlePressIn = useCallback(
    (event: GestureResponderEvent) => {
      if (!disabled) {
        if (reduced) {
          pressed.set(1);
        } else {
          scale.set(
            withTiming(scaleTo, {
              duration: MOTION_DURATION.pressIn,
              easing: MOTION_EASING.out,
            }),
          );
        }
      }
      onPressIn?.(event);
    },
    [disabled, reduced, scaleTo, scale, pressed, onPressIn],
  );

  const handlePressOut = useCallback(
    (event: GestureResponderEvent) => {
      if (reduced) {
        pressed.set(0);
      } else {
        scale.set(withSpring(1, MOTION_SPRING.tactile));
      }
      onPressOut?.(event);
    },
    [reduced, scale, pressed, onPressOut],
  );

  const animatedStyle = useAnimatedStyle(() => {
    if (reduced) {
      return {
        opacity: pressed.get() ? restOpacity * 0.75 : restOpacity,
      };
    }
    return {
      transform: [{ scale: scale.get() }],
    };
  });

  if (typeof style === 'function') {
    return (
      <Animated.View style={animatedStyle}>
        <Pressable
          disabled={disabled}
          onPress={onPress}
          onPressIn={handlePressIn}
          onPressOut={handlePressOut}
          style={style}
          {...rest}
        >
          {children}
        </Pressable>
      </Animated.View>
    );
  }

  return (
    <AnimatedPressable
      disabled={disabled}
      onPress={onPress}
      onPressIn={handlePressIn}
      onPressOut={handlePressOut}
      style={[style, animatedStyle]}
      {...rest}
    >
      {children}
    </AnimatedPressable>
  );
}

/**
 * High-refresh tactile press wrapper.
 * - Web: delegates directly to `Pressable` + `controls.css` GPU `:active` scale (zero JS re-renders).
 * - Native: drives 120Hz UI-thread scale (`1 -> scaleTo -> 1`) via Reanimated 4 with zero JS re-renders.
 */
export function TactilePressable({ scaleTo = 0.97, onPress, ...rest }: TactilePressableProps) {
  if (Platform.OS === 'web') {
    return <Pressable onPress={onPress} {...rest} />;
  }
  return <NativeTactilePressable scaleTo={scaleTo} onPress={onPress} {...rest} />;
}
