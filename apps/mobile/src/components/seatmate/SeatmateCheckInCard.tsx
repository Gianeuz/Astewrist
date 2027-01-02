import React from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import { AppIcon } from '../icons';
import { useIsFocused, useRouter } from 'expo-router';
import { useSeatmateCheckIn } from '../../learning/SeatmateProvider';
import { FONTS, MIN_TOUCH_TARGET, RADII, TYPE } from '../../theme/tokens';
import { nativePressStyle } from '../../theme/responsive';
import { ActionButton, Card, StatusPill, useAppTheme, useT } from '../ui';
import { LoadingSkeleton } from '../LoadingSkeleton';
import {
  seatmateFallbackNoticeKey,
  seatmateSourcePill,
} from './seatmateUi';

export const SeatmateCheckInCard = React.memo(function SeatmateCheckInCard({
  variant = 'home',
  onOpenChat,
  onOpenSettings,
  isFocusedOverride,
}: {
  variant?: 'home' | 'brief' | 'floating';
  onOpenChat?: () => void;
  onOpenSettings?: () => void;
  isFocusedOverride?: boolean;
}) {
  const theme = useAppTheme();
  const tr = useT();
  const router = useRouter();
  const routeFocused = useIsFocused();
  const isFocused = isFocusedOverride ?? routeFocused;
  const { hydrated, enabled, tone, checkIn, loading, activeSource, refreshCheckIn } =
    useSeatmateCheckIn(isFocused);

  if (!enabled) {
    if (variant === 'home' || variant === 'floating') return null;
    return (
      <Card style={styles.disabledCard}>
        <View style={styles.disabledRow}>
          <AppIcon name="sparkles-outline" size={18} color={theme.colors.textMuted} />
          <Text style={[TYPE.bodyS, { color: theme.colors.textSecondary, flex: 1 }]}>
            {tr('seatmate.disabledHint')}
          </Text>
          <ActionButton
            compact
            variant="ghost"
            label={tr('seatmate.openSettings')}
            onPress={() => router.push('/(tabs)/settings')}
          />
        </View>
      </Card>
    );
  }

  const effectiveSource = checkIn?.source ?? activeSource;
  const displayedTone = checkIn?.tone ?? tone;
  const sourcePill = seatmateSourcePill(effectiveSource);
  const fallbackKey = seatmateFallbackNoticeKey(checkIn?.fallbackReason, checkIn?.quotaWindow);
  const showSkeleton = !hydrated || (loading && !checkIn);
  const isFloating = variant === 'floating';

  return (
    <Card
      style={[
        styles.card,
        isFloating && {
          backgroundColor: theme.colors.surfaceElevated,
          borderColor: theme.colors.borderStrong,
          borderWidth: 1,
        },
      ]}
    >
      <View style={styles.headerRow}>
        <View style={styles.titleGroup}>
          <View style={[styles.iconTile, { backgroundColor: theme.colors.primarySoft }]}>
            <AppIcon name="sparkles" size={17} color={theme.colors.primary} />
          </View>
          <View style={{ flex: 1, minWidth: 0 }}>
            <Text style={[TYPE.h3, { color: theme.colors.text }]}>{tr('seatmate.title')}</Text>
            <Text numberOfLines={1} style={[TYPE.bodyS, { color: theme.colors.textSecondary }]}>
              {tr(`seatmate.tone.${displayedTone}`)}
            </Text>
          </View>
        </View>
        <View style={styles.headerActions}>
          <StatusPill label={tr(sourcePill.labelKey)} variant={sourcePill.variant} />
          <Pressable
            accessibilityRole="button"
            accessibilityLabel={tr('seatmate.openSettings')}
            onPress={() => (onOpenSettings ? onOpenSettings() : router.push('/(tabs)/settings'))}
            style={({ pressed }) => [
              styles.settingsBtn,
              {
                backgroundColor: pressed
                  ? theme.colors.surfaceMuted
                  : theme.colors.primarySoft,
              },
              nativePressStyle(pressed),
            ]}
          >
            <AppIcon name="options-outline" size={16} color={theme.colors.actionText} />
          </Pressable>
        </View>
      </View>

      {showSkeleton ? (
        <View style={styles.skeletonWrap}>
          <LoadingSkeleton shape="pairing" />
        </View>
      ) : checkIn ? (
        <View style={styles.body}>
          <Text style={[TYPE.h4, { color: theme.colors.text }]}>{checkIn.card.headline}</Text>
          <Text style={[TYPE.bodyM, { color: theme.colors.textSecondary }]}>
            {checkIn.card.message}
          </Text>

          <View
            style={[
              styles.highlightBox,
              {
                backgroundColor: theme.colors.canvas,
                borderColor: theme.colors.border,
              },
            ]}
          >
            <View style={styles.inlineRow}>
              <AppIcon name="analytics-outline" size={15} color={theme.colors.accent} />
              <Text style={[styles.highlightText, { color: theme.colors.text }]}>
                {checkIn.card.highlight}
              </Text>
            </View>
            <View style={styles.inlineRow}>
              <AppIcon
                name="arrow-forward-circle-outline"
                size={15}
                color={theme.colors.actionText}
              />
              <Text style={[TYPE.bodyS, { color: theme.colors.textSecondary, flex: 1 }]}>
                {checkIn.card.suggestedAction}
              </Text>
            </View>
          </View>

          {fallbackKey ? (
            <Text style={[TYPE.bodyS, { color: theme.colors.warningText }]}>
              {tr(fallbackKey)}
            </Text>
          ) : null}
        </View>
      ) : null}

      <View style={styles.footerRow}>
        <ActionButton
          compact
          variant="secondary"
          icon="refresh-outline"
          label={tr('seatmate.refresh')}
          loading={loading && Boolean(checkIn)}
          style={styles.footerBtn}
          onPress={refreshCheckIn}
        />
        <ActionButton
          compact
          variant="primary"
          icon="chatbubble-ellipses-outline"
          label={tr('seatmate.chat')}
          style={styles.footerBtn}
          onPress={() => (onOpenChat ? onOpenChat() : router.push('/ai-seatmate'))}
        />
      </View>
    </Card>
  );
});

const styles = StyleSheet.create({
  card: {
    gap: 12,
  },
  disabledCard: {
    paddingVertical: 10,
    paddingHorizontal: 14,
  },
  disabledRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
  },
  headerRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 8,
  },
  titleGroup: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    flex: 1,
    minWidth: 0,
  },
  iconTile: {
    width: 36,
    height: 36,
    borderRadius: 11,
    alignItems: 'center',
    justifyContent: 'center',
    flexShrink: 0,
  },
  headerActions: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    flexShrink: 0,
  },
  settingsBtn: {
    width: MIN_TOUCH_TARGET,
    height: MIN_TOUCH_TARGET,
    borderRadius: 12,
    alignItems: 'center',
    justifyContent: 'center',
  },
  skeletonWrap: {
    paddingVertical: 6,
  },
  body: {
    gap: 8,
  },
  highlightBox: {
    borderRadius: RADII.button,
    borderWidth: 1,
    padding: 11,
    gap: 6,
  },
  inlineRow: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    gap: 7,
  },
  highlightText: {
    fontFamily: FONTS.semibold,
    fontSize: 12.5,
    lineHeight: 17,
    flex: 1,
  },
  footerRow: {
    flexDirection: 'row',
    gap: 8,
  },
  footerBtn: {
    flex: 1,
  },
});
