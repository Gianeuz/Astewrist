import React from 'react';
import { BottomTabBar, type BottomTabBarProps } from 'expo-router/js-tabs';
import { SlideTrack } from './SlideTrack';
import { useAppTheme } from './ui';

export function SlidingTabBar(props: BottomTabBarProps) {
  const { state, emitter, navigateToTab } = props;
  const { colors, mode } = useAppTheme();
  const style = {
    display: 'contents',
    '--track-fill': colors.surfaceMuted,
    '--track-border': mode === 'dark' ? colors.border : 'transparent',
    '--selection-fill': colors.surfaceElevated,
    '--selection-border': mode === 'dark' ? colors.borderStrong : colors.border,
  } as React.CSSProperties;
  return (
    <div style={style}>
      <SlideTrack
        tabs
        selected={state.index}
        count={state.routes.length}
        onSelect={(index) => {
          const target = state.routes[index].key;
          const event = emitter.emit({ type: 'tabPress', target, canPreventDefault: true });
          if (event.defaultPrevented) return false;
          navigateToTab(target);
        }}
      >
        <BottomTabBar {...props} />
      </SlideTrack>
    </div>
  );
}
