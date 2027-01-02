import React from 'react';
import { StyleSheet, Text, View } from 'react-native';
import { AppIcon } from '../icons';
import { useRouter } from 'expo-router';
import type {
  SeatmateQuizEvent,
  SeatmateSessionEvent,
} from '../../../../../supabase/functions/_shared/ai-seatmate';
import { useSeatmateReaction } from '../../learning/SeatmateProvider';
import { useAstewristStore } from '../../store/useAstewristStore';
import { FONTS, RADII, TYPE } from '../../theme/tokens';
import { ActionButton, Card, StatusPill, useAppTheme, useT } from '../ui';
import { LoadingSkeleton } from '../LoadingSkeleton';
import { seatmateFallbackNoticeKey, seatmateSourcePill } from './seatmateUi';

type SeatmateReactionProps =
  | {
      cacheKey: string;
      kind: 'session_reaction';
      event: SeatmateSessionEvent;
    }
  | {
      cacheKey: string;
      kind: 'quiz_reaction';
      event: SeatmateQuizEvent;
    };

export const SeatmateReactionCard = React.memo(function SeatmateReactionCard(
  props: SeatmateReactionProps,
) {
  const theme = useAppTheme();
  const tr = useT();
  const router = useRouter();
  const fil = useAstewristStore((s) => s.locale === 'fil');
  const { enabled, tone, reaction, loading, activeSource, generateReaction } = useSeatmateReaction(
    props.cacheKey,
  );

  if (!enabled) return null;

  const source = reaction?.source ?? activeSource;
  const reactionTone = reaction?.tone ?? tone;
  const pill = seatmateSourcePill(source);
  const fallbackKey = seatmateFallbackNoticeKey(reaction?.fallbackReason, reaction?.quotaWindow);

  const followUpPrompt =
    props.kind === 'session_reaction'
      ? fil
        ? `Katatapos ko lang sa "${props.event.title}" (${props.event.minutes > 0 ? `${props.event.minutes} min` : 'wala pang 1 min'}). Ano ang magandang gawin sunod?`
        : `I just finished "${props.event.title}" (${props.event.minutes > 0 ? `${props.event.minutes} min` : 'under 1 min'}). What should I do next?`
      : fil
        ? `Katatapos ko lang sa "${props.event.label}" (${props.event.right}/${props.event.total}). Paano ko dapat i-review ang susunod?`
        : `I just finished "${props.event.label}" (${props.event.right}/${props.event.total}). How should I review next?`;

  return (
    <Card style={styles.card}>
      <View style={styles.headerRow}>
        <View style={styles.titleGroup}>
          <View style={[styles.iconTile, { backgroundColor: theme.colors.primarySoft }]}>
            <AppIcon name="sparkles" size={17} color={theme.colors.primary} />
          </View>
          <View style={{ flex: 1, minWidth: 0 }}>
            <Text style={[TYPE.h4, { color: theme.colors.text }]}>{tr('seatmate.title')}</Text>
            <Text numberOfLines={1} style={[TYPE.bodyS, { color: theme.colors.textSecondary }]}>
              {reaction ? tr(`seatmate.tone.${reactionTone}`) : tr('seatmate.reactionSubtitle')}
            </Text>
          </View>
        </View>
        <StatusPill label={tr(pill.labelKey)} variant={pill.variant} />
      </View>

      {loading && !reaction ? (
        <View style={styles.loadingWrap}>
          <LoadingSkeleton shape="pairing" />
          <Text style={[TYPE.bodyS, { color: theme.colors.textSecondary }]}>
            {tr('seatmate.reactionLoading')}
          </Text>
        </View>
      ) : reaction ? (
        <View style={styles.body}>
          <Text style={[TYPE.h4, { color: theme.colors.text }]}>{reaction.card.headline}</Text>
          <Text style={[TYPE.bodyM, { color: theme.colors.textSecondary }]}>
            {reaction.card.message}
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
            <Text style={[styles.highlightText, { color: theme.colors.text }]}>
              {reaction.card.highlight}
            </Text>
            <Text style={[TYPE.bodyS, { color: theme.colors.textSecondary }]}>
              {reaction.card.suggestedAction}
            </Text>
          </View>
          {fallbackKey ? (
            <Text style={[TYPE.bodyS, { color: theme.colors.warningText }]}>
              {tr(fallbackKey)}
            </Text>
          ) : null}
          <View style={styles.actionsRow}>
            <ActionButton
              compact
              variant="secondary"
              icon="refresh-outline"
              label={tr('seatmate.regenerate')}
              loading={loading}
              style={styles.actionBtn}
              onPress={() => {
                void generateReaction(props.kind, props.event, true);
              }}
            />
            <ActionButton
              compact
              variant="primary"
              icon="chatbubble-ellipses-outline"
              label={tr('seatmate.continueChat')}
              style={styles.actionBtn}
              onPress={() =>
                router.push({
                  pathname: '/ai-seatmate',
                  params: { draft: followUpPrompt },
                })
              }
            />
          </View>
        </View>
      ) : (
        <ActionButton
          compact
          variant="secondary"
          icon="sparkles-outline"
          label={tr('seatmate.reactionAsk')}
          onPress={() => {
            void generateReaction(props.kind, props.event, false);
          }}
        />
      )}
    </Card>
  );
});

const styles = StyleSheet.create({
  card: {
    gap: 12,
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
  loadingWrap: {
    gap: 8,
    paddingVertical: 4,
  },
  body: {
    gap: 8,
  },
  highlightBox: {
    borderRadius: RADII.button,
    borderWidth: 1,
    padding: 11,
    gap: 4,
  },
  highlightText: {
    fontFamily: FONTS.semibold,
    fontSize: 12.5,
    lineHeight: 17,
  },
  actionsRow: {
    flexDirection: 'row',
    gap: 8,
    marginTop: 2,
  },
  actionBtn: {
    flex: 1,
  },
});
