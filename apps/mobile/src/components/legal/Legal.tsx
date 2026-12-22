import React from 'react';
import { Pressable, Text, View } from 'react-native';
import { useRouter } from 'expo-router';
import { useAstewristStore } from '../../store/useAstewristStore';
import { SPACING, TYPE } from '../../theme/tokens';
import { AppHeader, ScreenScrollView, useAppTheme } from '../ui';
import { legalCopy } from './legalCopy';

export function LegalLinks({ signup = false }: { signup?: boolean }) {
  const router = useRouter();
  const { colors } = useAppTheme();
  const copy = legalCopy[useAstewristStore((s) => s.locale)];
  return (
    <View>
      {signup && (
        <Text style={[TYPE.bodyS, { color: colors.textSecondary, textAlign: 'center' }]}>
          {copy.agreement}
        </Text>
      )}
      <View style={{ flexDirection: 'row', flexWrap: 'wrap', justifyContent: 'center', columnGap: 16 }}>
        {(['terms', 'privacy'] as const).map((page) => (
          <Pressable
            key={page}
            accessibilityRole="link"
            onPress={() => router.push(page === 'terms' ? '/terms' : '/privacy')}
            style={({ pressed }) => ({ minHeight: 44, justifyContent: 'center', opacity: pressed ? 0.6 : 1 })}
          >
            <Text style={[TYPE.bodyS, { color: colors.primary, textDecorationLine: 'underline' }]}>
              {copy[page].title}
            </Text>
          </Pressable>
        ))}
      </View>
    </View>
  );
}

export function LegalPage({ page }: { page: 'terms' | 'privacy' }) {
  const router = useRouter();
  const { colors } = useAppTheme();
  const copy = legalCopy[useAstewristStore((s) => s.locale)];
  const { title, sections } = copy[page];
  return (
    <View style={{ flex: 1, backgroundColor: colors.canvas }}>
      <AppHeader showBack hideBell title="Astewrist"
        onBack={() => router.canGoBack() ? router.back() : router.replace('/')} />
      <ScreenScrollView bottomSafeArea contentContainerStyle={{ alignItems: 'center', padding: SPACING.lg }}>
        <View style={{ width: '100%', maxWidth: 680, gap: SPACING.lg }}>
          <View style={{ gap: 6 }}>
            <Text accessibilityRole="header" style={[TYPE.h1, { color: colors.text }]}>{title}</Text>
            <Text style={[TYPE.bodyS, { color: colors.textSecondary }]}>{copy.date}</Text>
          </View>
          {sections.map(([heading, body]) => (
            <View key={heading} style={{ gap: 6 }}>
              <Text accessibilityRole="header" style={[TYPE.h3, { color: colors.text }]}>{heading}</Text>
              <Text selectable style={[TYPE.bodyM, { color: colors.textSecondary }]}>{body}</Text>
            </View>
          ))}
          <View style={{ gap: 6 }}>
            <Text selectable style={[TYPE.bodyM, { color: colors.text }]}>{copy.credit}</Text>
            <Text selectable style={[TYPE.bodyS, { color: colors.textSecondary }]}>{copy.copyright}</Text>
          </View>
        </View>
      </ScreenScrollView>
    </View>
  );
}
