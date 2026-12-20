import React from 'react';
import { View } from 'react-native';
import { useTabReady } from '../../src/components/TabLoading';
import { AppHeader, ScreenScrollView, useAppTheme, useT } from '../../src/components/ui';
import { MiniTimer } from '../../src/learning/Dashboard';
import { ReviewerLibrary } from '../../src/reviewer/ReviewerLibrary';

export default function ReviewerTab() {
  useTabReady();
  const { colors } = useAppTheme();
  const tr = useT();
  return (
    <View style={{ flex: 1, backgroundColor: colors.canvas }}>
      <AppHeader title={tr('review.title')} />
      <MiniTimer />
      <ScreenScrollView tabScreen contentContainerStyle={{ padding: 16, gap: 14 }}>
        <ReviewerLibrary />
      </ScreenScrollView>
    </View>
  );
}
