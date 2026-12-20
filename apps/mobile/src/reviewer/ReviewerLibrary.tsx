import React from 'react';
import { Pressable, Text, View } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { useRouter } from 'expo-router';
import { Card, useAppTheme, useT } from '../components/ui';
import { Bar, ExamBanner } from '../exam/Widgets';
import { StudyLinks } from '../learning/Dashboard';
import { useJournal } from '../learning/Journal';
import { coverage } from '../learning/model';
import { TYPE } from '../theme/tokens';
import { GameLink } from './Arcade';
import { cards, lectures, subjects } from './decks';

export function ReviewerLibrary() {
  const router = useRouter();
  const { data } = useJournal();
  const { colors } = useAppTheme();
  const tr = useT();
  return (
    <>
      <Text style={[TYPE.h2, { color: colors.text }]}>{tr('review.semester')}</Text>
      <Text style={[TYPE.bodyM, { color: colors.textSecondary }]}>
        {subjects.length} {tr('review.subjects')} · {cards.length} {tr('review.cards')} ·{' '}
        {lectures.length} PDFs
      </Text>
      <ExamBanner />
      <GameLink />
      <StudyLinks />
      {subjects.map(([code, name, icon]) => (
        <Pressable
          key={code}
          accessibilityRole="button"
          accessibilityLabel={code + ' ' + name}
          onPress={() => router.push({ pathname: '/reviewer', params: { course: code } })}
          style={({ pressed }) => ({ opacity: pressed ? 0.7 : 1 })}
        >
          <Card style={{ flexDirection: 'row', alignItems: 'center', gap: 12 }}>
            <View
              style={{ backgroundColor: colors.primarySoft, borderRadius: 14, padding: 11 }}
            >
              <Ionicons name={icon} size={22} color={colors.primary} />
            </View>
            <View style={{ flex: 1, gap: 4 }}>
              <Text style={[TYPE.h3, { color: colors.text }]}>
                {code} ·{' '}
                {coverage(
                  data,
                  cards.filter((c) => c.lecture.code === code),
                )}
                %
              </Text>
              <Text style={[TYPE.bodyS, { color: colors.textSecondary }]}>{name}</Text>
              <Bar
                value={coverage(
                  data,
                  cards.filter((c) => c.lecture.code === code),
                )}
              />
            </View>
            <Ionicons name="chevron-forward" size={17} color={colors.textMuted} />
          </Card>
        </Pressable>
      ))}
    </>
  );
}
