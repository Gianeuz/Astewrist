import React from 'react';
import { Platform, ScrollView, View, type ScrollViewProps } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { webDataSet } from '../../theme/responsive';

export function ScreenScrollView({
  ref,
  children,
  bottomSafeArea = false,
  tabScreen = false,
  animateStep = false,
  contentContainerStyle,
  ...rest
}: ScrollViewProps & {
  ref?: React.Ref<React.ComponentRef<typeof ScrollView>>;
  bottomSafeArea?: boolean;
  tabScreen?: boolean;
  animateStep?: boolean;
}) {
  const insets = useSafeAreaInsets();
  const nativeExtraBottom = bottomSafeArea && Platform.OS !== 'web' ? insets.bottom : 0;

  const scrollView = (
    <ScrollView
      ref={ref}
      {...webDataSet({
        scroll: 'vertical',
        ...(tabScreen ? { tabScreen: 'true' } : {}),
        ...(animateStep ? { motion: 'step' } : {}),
      })}
      showsVerticalScrollIndicator={false}
      keyboardShouldPersistTaps="handled"
      contentContainerStyle={[
        contentContainerStyle,
        nativeExtraBottom > 0 ? { paddingBottom: 28 + nativeExtraBottom } : null,
      ]}
      {...rest}
    >
      {children}
      {bottomSafeArea && Platform.OS === 'web' ? (
        <View {...webDataSet({ safeArea: 'bottom-spacer' })} />
      ) : null}
    </ScrollView>
  );

  if (tabScreen && Platform.OS === 'web') {
    return (
      <>
        {scrollView}
        <View
          pointerEvents="none"
          aria-hidden
          {...webDataSet({ tabDockFade: 'true' })}
        />
      </>
    );
  }

  return scrollView;
}
