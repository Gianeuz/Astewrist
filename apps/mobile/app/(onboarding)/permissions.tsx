import React from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { useRouter } from 'expo-router';
import { FONTS, MIN_TOUCH_TARGET, RADII, SPACING } from '../../src/theme/tokens';
import { nativePressStyle, useResponsiveLayout } from '../../src/theme/responsive';
import { ActionButton, AppHeader, Card, ScreenScrollView, useAppTheme, useT } from '../../src/components/ui';
import { usePabantayStore, type PermissionsState } from '../../src/store/usePabantayStore';

const PERM_ITEMS: Array<{
  key: keyof PermissionsState;
  icon: keyof typeof Ionicons.glyphMap;
  titleKey: string;
  bodyKey: string;
}> = [
  {
    key: 'location',
    icon: 'location-outline',
    titleKey: 'permissions.location.title',
    bodyKey: 'permissions.location.body',
  },
  {
    key: 'bluetooth',
    icon: 'bluetooth-outline',
    titleKey: 'permissions.bluetooth.title',
    bodyKey: 'permissions.bluetooth.body',
  },
  {
    key: 'notifications',
    icon: 'notifications-outline',
    titleKey: 'permissions.notifications.title',
    bodyKey: 'permissions.notifications.body',
  },
];

export default function OnboardingPermissionsScreen() {
  const theme = useAppTheme();
  const tr = useT();
  const router = useRouter();
  const { isCompactWidth } = useResponsiveLayout();
  const permissions = usePabantayStore((s) => s.permissions);
  const grantPermission = usePabantayStore((s) => s.grantPermission);

  const completedCount = Object.values(permissions).filter(Boolean).length;
  const progressPct = (completedCount / PERM_ITEMS.length) * 100;

  return (
    <View style={[styles.root, { backgroundColor: theme.colors.canvas }]}>
      <AppHeader showBack hideBell />
      <ScreenScrollView
        bottomSafeArea
        contentContainerStyle={[styles.content, isCompactWidth && styles.contentCompact]}
      >
        <View style={styles.headerBlock}>
          <Text style={[styles.kicker, { color: theme.colors.primary }]}>
            {tr('permissions.kicker')}
          </Text>
          <Text style={[styles.title, { color: theme.colors.text }]}>
            {tr('permissions.title')}
          </Text>
          <Text style={[styles.sub, { color: theme.colors.textSecondary }]}>
            {tr('permissions.subtitle')}
          </Text>

          <View style={[styles.progressTrack, { backgroundColor: theme.colors.surfaceMuted }]}>
            <View
              style={[
                styles.progressFill,
                { width: `${progressPct}%`, backgroundColor: theme.colors.amber },
              ]}
            />
          </View>
          <Text style={[styles.caption, { color: theme.colors.textMuted }]}>
            {completedCount} of {PERM_ITEMS.length} {tr('permissions.completed')}
          </Text>
        </View>

        <View style={{ gap: 12 }}>
          {PERM_ITEMS.map((item) => {
            const granted = permissions[item.key];
            return (
              <Card key={item.key} style={styles.permCard}>
                <View style={[styles.permIcon, { backgroundColor: theme.colors.primarySoft }]}>
                  <Ionicons name={item.icon} size={20} color={theme.colors.primary} />
                </View>
                <View style={{ flex: 1, minWidth: 0, gap: 3 }}>
                  <Text style={[styles.permTitle, { color: theme.colors.text }]}>
                    {tr(item.titleKey)}
                  </Text>
                  <Text style={[styles.permBody, { color: theme.colors.textSecondary }]}>
                    {tr(item.bodyKey)}
                  </Text>
                </View>
                {granted ? (
                  <View
                    accessibilityLabel={`${tr(item.titleKey)} allowed`}
                    style={[styles.checkBox, { backgroundColor: theme.colors.successBg }]}
                  >
                    <Ionicons name="checkmark" size={20} color={theme.colors.success} />
                  </View>
                ) : (
                  <Pressable
                    accessibilityRole="button"
                    accessibilityLabel={`Allow ${tr(item.titleKey)}`}
                    onPress={() => grantPermission(item.key)}
                    style={({ pressed }) => [
                      styles.allowBtn,
                      {
                        backgroundColor: pressed
                          ? theme.colors.primaryPressed
                          : theme.colors.primary,
                      },
                      nativePressStyle(pressed),
                    ]}
                  >
                    <Text style={styles.allowText}>{tr('permissions.allow')}</Text>
                  </Pressable>
                )}
              </Card>
            );
          })}
        </View>

        <View style={styles.actions}>
          {completedCount === PERM_ITEMS.length ? (
            <ActionButton
              label={tr('onboarding.continue')}
              icon="arrow-forward"
              onPress={() => router.push('/(onboarding)/pair-band')}
            />
          ) : null}

          <Pressable
            accessibilityRole="button"
            onPress={() => router.push('/(onboarding)/pair-band')}
            style={({ pressed }) => [styles.textLinkBtn, { opacity: pressed ? 0.7 : 1 }]}
          >
            <Text style={[styles.textLink, { color: theme.colors.primary }]}>
              {tr('permissions.notNow')}
            </Text>
          </Pressable>
        </View>
      </ScreenScrollView>
    </View>
  );
}

const styles = StyleSheet.create({
  root: { flex: 1 },
  content: {
    padding: SPACING.lg,
    gap: 20,
    paddingBottom: 28,
  },
  contentCompact: {
    padding: SPACING.md,
  },
  headerBlock: { gap: 6 },
  kicker: {
    fontFamily: FONTS.extrabold,
    fontSize: 11,
    letterSpacing: 0.9,
  },
  title: {
    fontFamily: FONTS.extrabold,
    fontSize: 22,
  },
  sub: {
    fontFamily: FONTS.regular,
    fontSize: 13,
    lineHeight: 19,
  },
  progressTrack: {
    height: 7,
    borderRadius: 4,
    overflow: 'hidden',
    marginTop: 8,
  },
  progressFill: {
    height: '100%',
    borderRadius: 4,
  },
  caption: {
    fontFamily: FONTS.medium,
    fontSize: 12,
  },
  permCard: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
  },
  permIcon: {
    width: 40,
    height: 40,
    borderRadius: 12,
    alignItems: 'center',
    justifyContent: 'center',
  },
  permTitle: {
    fontFamily: FONTS.bold,
    fontSize: 14,
  },
  permBody: {
    fontFamily: FONTS.regular,
    fontSize: 12,
    lineHeight: 17,
  },
  allowBtn: {
    minHeight: MIN_TOUCH_TARGET,
    minWidth: 72,
    paddingHorizontal: 14,
    borderRadius: RADII.button,
    alignItems: 'center',
    justifyContent: 'center',
  },
  allowText: {
    color: '#FFFFFF',
    fontFamily: FONTS.bold,
    fontSize: 13,
  },
  checkBox: {
    width: MIN_TOUCH_TARGET,
    height: MIN_TOUCH_TARGET,
    borderRadius: 14,
    alignItems: 'center',
    justifyContent: 'center',
  },
  actions: {
    gap: 10,
    marginTop: 4,
  },
  textLinkBtn: {
    minHeight: MIN_TOUCH_TARGET,
    alignItems: 'center',
    justifyContent: 'center',
  },
  textLink: {
    fontFamily: FONTS.bold,
    fontSize: 13,
  },
});
