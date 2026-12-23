import React from 'react';
import { StyleSheet, View } from 'react-native';
import { useTabReady } from '../../src/components/TabLoading';
import { AppHeader, ScreenScrollView, useAppTheme, useT } from '../../src/components/ui';
import { MiniTimer } from '../../src/learning/MiniTimer';
import { ReviewerLibrary } from '../../src/reviewer/ReviewerLibrary';

export default function ReviewerTab() {
  useTabReady();
  const { colors } = useAppTheme();
  const tr = useT();
  return (
    <View style={{ flex: 1, backgroundColor: colors.canvas }}>
      <AppHeader title={tr('review.title')} />
      <MiniTimer resetOnBlur />
      <ScreenScrollView tabScreen contentContainerStyle={styles.content}>
        <ReviewerLibrary />
      </ScreenScrollView>
    </View>
  );
}

// Keep padding in a class so the web dock can reserve its safe area below the last subject.
const styles = StyleSheet.create({
  content: { padding: 16, gap: 14 },
});
