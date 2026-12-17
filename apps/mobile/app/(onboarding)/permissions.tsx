import React from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { useRouter } from 'expo-router';
import { FONTS, MIN_TOUCH_TARGET, RADII, SPACING, TYPE } from '../../src/theme/tokens';
import { nativePressStyle, useResponsiveLayout } from '../../src/theme/responsive';
import {
  ActionButton,
  AppHeader,
  Card,
  HairlineDivider,
  ScreenScrollView,
  useAppTheme,
  useT,
} from '../../src/components/ui';
import { useAstewristStore, type PermissionsState } from '../../src/store/useAstewristStore';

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
  const permissions = useAstewristStore((s) => s.permissions);
  const grantPermission = useAstewristStore((s) => s.grantPermission);

  const completedCount = Object.values(permissions).filter(Boolean).length;
  const progressPct = Math.max(25, (completedCount / PERM_ITEMS.length) * 100);

  return (
    <View style={[styles.root, { backgroundColor: theme.colors.canvas }]}>
      <AppHeader title="Step 1 of 4" showBack hideBell />

      {/* Figma Thin Step Progress Bar */}
      <View style={[styles.stepTrack, { backgroundColor: theme.colors.surfaceMuted }]}>
        <View
          style={[
            styles.stepFill,
            { width: `${progressPct}%`, backgroundColor: theme.colors.primary },
          ]}
        />
      </View>

      <ScreenScrollView
        bottomSafeArea
        contentContainerStyle={[styles.content, isCompactWidth && styles.contentCompact]}
      >
        <View style={styles.headerBlock}>
          <Text style={[TYPE.h1, { color: theme.colors.text }]}>
            {tr('permissions.title')}
          </Text>
          <Text style={[TYPE.bodyM, { color: theme.colors.textSecondary }]}>
            {tr('permissions.subtitle')}
          </Text>
          <Text style={[TYPE.caption, { color: theme.colors.primary, marginTop: 4 }]}>
            {completedCount} OF {PERM_ITEMS.length} {tr('permissions.completed').toUpperCase()}
          </Text>
        </View>

        <Card style={styles.listCard}>
          {PERM_ITEMS.map((item, idx) => {
            const granted = permissions[item.key];
            return (
              <React.Fragment key={item.key}>
                {idx > 0 ? <HairlineDivider inset={52} /> : null}
                <View style={styles.permRow}>
                  <View
                    style={[
                      styles.permIcon,
                      {
                        backgroundColor: granted
                          ? theme.colors.successBg
                          : theme.colors.primarySoft,
                      },
                    ]}
                  >
                    <Ionicons
                      name={item.icon}
                      size={19}
                      color={granted ? theme.colors.success : theme.colors.primary}
                    />
                  </View>
                  <View style={{ flex: 1, minWidth: 0, gap: 3 }}>
                    <Text style={[TYPE.h4, { color: theme.colors.text }]}>
                      {tr(item.titleKey)}
                    </Text>
                    <Text style={[TYPE.bodyS, { color: theme.colors.textSecondary }]}>
                      {tr(item.bodyKey)}
                    </Text>
                  </View>
                  {granted ? (
                    <View
                      accessibilityLabel={`${tr(item.titleKey)} allowed`}
                      style={[styles.checkBox, { backgroundColor: theme.colors.successBg }]}
                    >
                      <Ionicons name="checkmark" size={18} color={theme.colors.success} />
                    </View>
                  ) : (
                    <Pressable
                      accessibilityRole="button"
                      accessibilityLabel={`Allow ${tr(item.titleKey)}`}
                      onPress={() => grantPermission(item.key)}
                      style={({ pressed }) => [
                        styles.allowBtn,
                        { backgroundColor: theme.colors.primary },
                        nativePressStyle(pressed),
                      ]}
                    >
                      <Text style={styles.allowText}>{tr('permissions.allow')}</Text>
                    </Pressable>
                  )}
                </View>
              </React.Fragment>
            );
          })}
        </Card>

        <View style={styles.actions}>
          <ActionButton
            label={tr('onboarding.continue')}
            icon="arrow-forward"
            onPress={() => router.push('/(onboarding)/pair-band')}
          />
          {completedCount < PERM_ITEMS.length ? (
            <Pressable
              accessibilityRole="button"
              onPress={() => router.push('/(onboarding)/pair-band')}
              style={styles.textLinkBtn}
            >
              <Text style={[styles.textLink, { color: theme.colors.textSecondary }]}>
                {tr('permissions.notNow')}
              </Text>
            </Pressable>
          ) : null}
        </View>
      </ScreenScrollView>
    </View>
  );
}

const styles = StyleSheet.create({
  root: { flex: 1 },
  stepTrack: {
    height: 4,
    width: '100%',
  },
  stepFill: {
    height: '100%',
    borderRadius: 2,
  },
  content: {
    padding: SPACING.lg,
    gap: 22,
    paddingBottom: 28,
  },
  contentCompact: {
    padding: SPACING.md,
  },
  headerBlock: { gap: 8 },
  listCard: {
    paddingVertical: 6,
    paddingHorizontal: 14,
  },
  permRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    paddingVertical: 14,
  },
  permIcon: {
    width: 40,
    height: 40,
    borderRadius: 12,
    alignItems: 'center',
    justifyContent: 'center',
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
    fontFamily: FONTS.semibold,
    fontSize: 12.5,
  },
  checkBox: {
    width: MIN_TOUCH_TARGET,
    height: MIN_TOUCH_TARGET,
    borderRadius: 12,
    alignItems: 'center',
    justifyContent: 'center',
  },
  actions: {
    gap: 8,
    marginTop: 4,
  },
  textLinkBtn: {
    minHeight: MIN_TOUCH_TARGET,
    alignItems: 'center',
    justifyContent: 'center',
  },
  textLink: {
    fontFamily: FONTS.semibold,
    fontSize: 13,
  },
});
