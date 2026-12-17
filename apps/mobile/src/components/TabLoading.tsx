import React, { createContext, useContext, useLayoutEffect, useState } from 'react';
import { StyleSheet, View } from 'react-native';
import { LoadingSkeleton } from './LoadingSkeleton';
import { useAppTheme } from './ui';

const TabReady = createContext<((ready: boolean) => void) | null>(null);

// Expo Router renders an empty scene while downloading a tab's web bundle.
// The layout stays mounted outside that boundary, even on the first visit.
export function TabLoading({ name, children }: { name: string; children: React.ReactNode }) {
  const [ready, setReady] = useState(false);
  const { colors } = useAppTheme();
  return (
    <TabReady.Provider value={setReady}>
      {children}
      {!ready && (
        <View
          pointerEvents="none"
          style={[
            StyleSheet.absoluteFill,
            { backgroundColor: colors.canvas, padding: 16, gap: 24 },
          ]}
        >
          <LoadingSkeleton shape="header" />
          {name === 'settings' && <LoadingSkeleton shape="profile" />}
          <LoadingSkeleton
            shape={name === 'session' ? 'form' : 'rows'}
            count={name === 'gear' || name === 'log' ? 5 : 3}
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
