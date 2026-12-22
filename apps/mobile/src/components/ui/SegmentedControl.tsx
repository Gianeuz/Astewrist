import React, { useEffect } from 'react';
import { Platform, Pressable, Text, View, type ViewStyle } from 'react-native';
import { SlideTrack } from '../SlideTrack';
import Reanimated, {
  useAnimatedStyle,
  useReducedMotion,
  useSharedValue,
  withSpring,
} from 'react-native-reanimated';
import { MOTION_SPRING } from '../../theme/motion';
import { FONTS, RADII } from '../../theme/tokens';
import { webDataSet } from '../../theme/responsive';
import { useAppTheme } from './hooks';
import { styles } from './styles';

function NativeSegmentIndicator({
  count,
  index,
  selectionStyle,
}: {
  count: number;
  index: number;
  selectionStyle: ViewStyle;
}) {
  const reduced = Boolean(useReducedMotion());
  const trackWidth = useSharedValue(0);
  const translateX = useSharedValue(0);

  useEffect(() => {
    if (count <= 0 || trackWidth.value <= 0) return;
    const target = index * (trackWidth.value / count);
    translateX.value = reduced ? target : withSpring(target, MOTION_SPRING.segment);
  }, [index, count, reduced, trackWidth, translateX]);

  const indicatorStyle = useAnimatedStyle(() => {
    const slotWidth = count > 0 ? trackWidth.value / count : 0;
    return {
      width: slotWidth,
      opacity: slotWidth > 0 ? 1 : 0,
      transform: [{ translateX: translateX.value }],
    };
  }, [count]);

  return (
    <View
      pointerEvents="none"
      onLayout={({ nativeEvent }) => {
        const nextWidth = nativeEvent.layout.width;
        if (nextWidth > 0 && nextWidth !== trackWidth.value) {
          trackWidth.value = nextWidth;
          const slotWidth = count > 0 ? nextWidth / count : 0;
          translateX.value = index * slotWidth;
        }
      }}
      style={{ position: 'absolute', top: 4, right: 4, bottom: 4, left: 4 }}
    >
      <Reanimated.View style={[selectionStyle, { height: '100%' }, indicatorStyle]} />
    </View>
  );
}

export function SegmentedControl<T extends string>({
  options,
  value,
  onChange,
}: {
  options: Array<{ value: T; label: string }>;
  value: T;
  onChange: (next: T) => void;
}) {
  const theme = useAppTheme();
  const index = options.findIndex((option) => option.value === value);
  const slide = index >= 0 && options.length > 0;
  const selection = {
    backgroundColor: theme.colors.surfaceElevated,
    borderColor: theme.mode === 'dark' ? theme.colors.borderStrong : theme.colors.border,
    borderWidth: 1,
    borderRadius: RADII.button,
  };
  return (
    <SlideTrack
      selected={index}
      count={options.length}
      onSelect={(next) => onChange(options[next].value)}
    >
      <View
        {...webDataSet({ segments: 'true' })}
        style={[
          styles.segmentTrack,
          slide && { gap: 0 },
          {
            backgroundColor: theme.colors.surfaceMuted,
            borderColor: theme.mode === 'dark' ? theme.colors.border : 'transparent',
            borderWidth: 1,
          },
        ]}
      >
        {slide && Platform.OS === 'web' && (
          <View pointerEvents="none" style={{ position: 'absolute', inset: 4 }}>
            <View
              {...webDataSet({ segmentIndicator: 'true' })}
              style={[
                selection,
                {
                  height: '100%',
                  width: `${100 / options.length}%`,
                  transform: [{ translateX: `${index * 100}%` }],
                },
              ]}
            />
          </View>
        )}
        {slide && Platform.OS !== 'web' && (
          <NativeSegmentIndicator count={options.length} index={index} selectionStyle={selection} />
        )}
        {options.map((opt) => {
          const active = opt.value === value;
          return (
            <Pressable
              key={opt.value}
              accessibilityRole="button"
              aria-pressed={active}
              accessibilityState={{ selected: active }}
              onPress={() => onChange(opt.value)}
              style={({ pressed }) => [
                styles.segmentItem,
                active && !slide && selection,
                pressed && !active && { opacity: 0.75 },
              ]}
            >
              <Text
                numberOfLines={1}
                style={[
                  styles.segmentLabel,
                  {
                    color: active ? theme.colors.text : theme.colors.textSecondary,
                    fontFamily: active ? FONTS.bold : FONTS.semibold,
                  },
                ]}
              >
                {opt.label}
              </Text>
            </Pressable>
          );
        })}
      </View>
    </SlideTrack>
  );
}
