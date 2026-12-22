import React from 'react';
import { Platform, StyleSheet, View } from 'react-native';
import Reanimated, { useReducedMotion } from 'react-native-reanimated';
import Svg, { Path, Rect } from 'react-native-svg';
import { webDataSet } from '../../theme/responsive';
import { useAppTheme } from './hooks';

export function BrandMark({
  size = 34,
  layer = 'all',
  canvasTile = false,
}: {
  size?: number;
  layer?: 'all' | 'watch' | 'asterisk';
  canvasTile?: boolean;
}) {
  const { mode, colors } = useAppTheme();
  const dark = mode === 'dark';
  const navy = '#102653';
  const band = dark ? '#4195FF' : '#356DC2';
  const tile = dark ? navy : '#DFE8F7';

  // Ten extra units on each side keep the watch at 70% of the tile height.
  return (
    <Svg
      width={size}
      height={size}
      viewBox="-10 -10 120 120"
      style={{ flexShrink: 0 }}
      accessibilityRole="image"
      accessibilityLabel={layer === 'all' ? 'Astewrist Logo' : undefined}
      aria-hidden={layer !== 'all'}
    >
      {layer !== 'asterisk' && (
        <>
          <Rect
            x={-10}
            y={-10}
            width={120}
            height={120}
            rx={27}
            fill={canvasTile ? colors.canvas : tile}
          />
          <Path
            fill={band}
            d="M32 23 33.2 13Q33.8 8 38.6 8H61.4Q66.2 8 66.8 13L68 23ZM32 77 33.2 87Q33.8 92 38.6 92H61.4Q66.2 92 66.8 87L68 77Z"
          />
          <Path
            fill={navy}
            stroke={band}
            strokeWidth={7}
            strokeLinejoin="round"
            d="M36 22H64Q77 22 77 35V38Q77 45 87 50 77 55 77 62V65Q77 78 64 78H36Q23 78 23 65V62Q23 55 13 50 23 45 23 38V35Q23 22 36 22Z"
          />
        </>
      )}
      {layer !== 'watch' && (
        <Path
          stroke="#FFFFFF"
          strokeWidth={9}
          strokeLinecap="round"
          d="M50 36V64M37.88 43 62.12 57M37.88 57 62.12 43"
        />
      )}
    </Svg>
  );
}

export function HeaderLogo({ size }: { size: number }) {
  const dark = useAppTheme().mode === 'dark';
  const reduced = useReducedMotion();
  return (
    <View accessible accessibilityRole="image" accessibilityLabel="Astewrist Logo">
      <BrandMark size={size} layer="watch" />
      <Reanimated.View
        {...webDataSet({ logoStar: 'true' })}
        style={[
          StyleSheet.absoluteFill,
          Platform.OS !== 'web' && {
            transform: [{ rotate: dark ? '0deg' : '120deg' }],
            transitionProperty: 'transform',
            transitionDuration: reduced ? 0 : 320,
            transitionTimingFunction: 'ease-in-out',
          },
        ]}
      >
        <BrandMark size={size} layer="asterisk" />
      </Reanimated.View>
    </View>
  );
}
