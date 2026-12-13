import React from 'react';
import { Stack } from 'expo-router';
import { useAppTheme } from '../../src/components/ui';

export default function OnboardingLayout() {
  const theme = useAppTheme();
  return (
    <Stack
      screenOptions={{
        headerShown: false,
        contentStyle: { backgroundColor: theme.colors.canvas },
      }}
    />
  );
}
