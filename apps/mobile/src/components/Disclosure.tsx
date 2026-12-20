import React, { useState } from 'react';
import { Platform, View } from 'react-native';
import Animated, { useReducedMotion } from 'react-native-reanimated';
import { Ionicons } from '@expo/vector-icons';

function useDuration(expanded: boolean) {
  const reduced = useReducedMotion();
  return reduced ? 0 : expanded ? 240 : 190;
}

export function DisclosureArrow({ expanded, size, color }: {
  expanded: boolean;
  size: number;
  color: string;
}) {
  const duration = useDuration(expanded);
  return (
    <Animated.View style={{
      transitionProperty: 'transform',
      transitionDuration: duration,
      transitionTimingFunction: 'ease-out',
      transform: [{ rotate: expanded ? '180deg' : '0deg' }],
    }}>
      <Ionicons name="chevron-down" size={size} color={color} />
    </Animated.View>
  );
}

export function DisclosurePanel({ expanded, children }: React.PropsWithChildren<{ expanded: boolean }>) {
  const [height, setHeight] = useState(0);
  const duration = useDuration(expanded);
  return (
    <Animated.View
      {...(Platform.OS === 'web' ? { inert: !expanded } : {})}
      aria-hidden={!expanded}
      accessibilityElementsHidden={!expanded}
      importantForAccessibility={expanded ? 'auto' : 'no-hide-descendants'}
      pointerEvents={expanded ? 'auto' : 'none'}
      style={{
        overflow: 'hidden',
        height: expanded ? height : 0,
        opacity: expanded ? 1 : 0,
        transitionProperty: ['height', 'opacity'],
        transitionDuration: duration,
        transitionTimingFunction: 'ease-out',
      }}
    >
      {/* Keep the full content measured when closed and when the screen width changes. */}
      <View
        onLayout={({ nativeEvent }) => setHeight(nativeEvent.layout.height)}
        style={{ position: 'absolute', top: 0, left: 0, right: 0 }}
      >
        {children}
      </View>
    </Animated.View>
  );
}
