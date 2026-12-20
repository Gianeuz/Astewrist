import React from 'react';
import { StyleSheet, View } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { useRouter } from 'expo-router';
import { Card, ListRow, useAppTheme, useT } from '../components/ui';

export function ReviewerShortcut() {
  const { colors } = useAppTheme();
  const router = useRouter();
  const tr = useT();

  return (
    <Card style={styles.card}>
      <ListRow
        title={tr('review.title')}
        subtitle={tr('review.subtitle')}
        leading={
          <View style={[styles.icon, { backgroundColor: colors.primarySoft }]}>
            <Ionicons name="book-outline" size={19} color={colors.primary} />
          </View>
        }
        showChevron
        onPress={() => router.navigate('/(tabs)/study')}
      />
    </Card>
  );
}

const styles = StyleSheet.create({
  card: { paddingVertical: 4, paddingHorizontal: 14 },
  icon: {
    width: 36,
    height: 36,
    borderRadius: 11,
    alignItems: 'center',
    justifyContent: 'center',
  },
});
