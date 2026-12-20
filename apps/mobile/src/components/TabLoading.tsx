import React, { createContext, useContext, useLayoutEffect, useState } from 'react';
import { useIsFocused } from 'expo-router';
import { webDataSet } from '../theme/responsive';
import { StyleSheet, View } from 'react-native';
import { LoadingSkeleton } from './LoadingSkeleton';
import { useAppTheme } from './ui';

const TabReady = createContext<((ready: boolean) => void) | null>(null);

// Expo Router renders an empty scene while downloading a tab's web bundle.
// The layout stays mounted outside that boundary, even on the first visit.
export function TabLoading({
  name,
  children,
  onReady,
}: {
  name: string;
  children: React.ReactNode;
  onReady: (ready: boolean) => void;
}) {
  const focused = useIsFocused();
  const [ready, setReady] = useState(false);
  const { colors } = useAppTheme();
  React.useEffect(() => {
    if (ready && focused) React.startTransition(() => onReady(true));
  }, [ready, focused, onReady]);
  return (
    <TabReady.Provider value={setReady}>
      <View style={{ flex: 1 }} {...webDataSet({ tabVisible: String(focused && ready) })}>
        {children}
      </View>
      {!ready && (
        <View
          pointerEvents="none"
          style={[
            StyleSheet.absoluteFill,
            { backgroundColor: colors.canvas, padding: 16, gap: 24 },
          ]}
        >
          <LoadingSkeleton shape="header" />
          {name === 'settings' && <LoadingSkeleton shape="settingsProfile" />}
          <LoadingSkeleton
            shape={name === 'session' ? 'form' : 'rows'}
            count={name === 'study' || name === 'log' ? 5 : 3}
          />
        </View>
      )}
    </TabReady.Provider>
  );
}

export function useTabReady() {
  const signal = useContext(TabReady);
  useLayoutEffect(() => {
    signal?.(true);
  }, [signal]);
}
