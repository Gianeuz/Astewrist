import { screenLayout, useStackAnimation } from '../../src/components/PageMotion';
import React from 'react';
import { Stack } from 'expo-router';
import { useAppTheme } from '../../src/components/ui';

export default function OnboardingLayout() {
  const animation = useStackAnimation();
  const theme = useAppTheme();
  return (
    <Stack
      screenLayout={screenLayout}
      screenOptions={{
        animation,
        headerShown: false,
        contentStyle: { backgroundColor: theme.colors.canvas },
      }}
    />
  );
}
