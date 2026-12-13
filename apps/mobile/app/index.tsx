import React from 'react';
import { Redirect } from 'expo-router';
import { usePabantayStore } from '../src/store/usePabantayStore';

export default function IndexGate() {
  const hasCompletedOnboarding = usePabantayStore((s) => s.hasCompletedOnboarding);
  return <Redirect href={hasCompletedOnboarding ? '/(tabs)/home' : '/(onboarding)/intro'} />;
}
