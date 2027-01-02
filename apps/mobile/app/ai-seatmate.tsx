import React, { useEffect, useRef, useState } from 'react';
import {
  ActivityIndicator,
  KeyboardAvoidingView,
  Platform,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  View,
} from 'react-native';
import { AppIcon } from '../src/components/icons';
import { useLocalSearchParams, useRouter } from 'expo-router';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { useSeatmateChat } from '../src/learning/SeatmateProvider';
import { DisclosureArrow, DisclosurePanel } from '../src/components/Disclosure';
import {
  seatmateFallbackNoticeKey,
  seatmateSourcePill,
} from '../src/components/seatmate/seatmateUi';
import { FONTS, MIN_TOUCH_TARGET, RADII, SPACING, TYPE } from '../src/theme/tokens';
import { nativePressStyle, webDataSet } from '../src/theme/responsive';
import {
  ActionButton,
  AppHeader,
  Card,
  ChipButton,
  HairlineDivider,
  HapticPulseBanner,
  ScreenScrollView,
  StatusPill,
  useAppTheme,
  useT,
} from '../src/components/ui';
import { useAstewristStore } from '../src/store/useAstewristStore';

export default function AiSeatmateScreen() {
  const theme = useAppTheme();
  const tr = useT();
  const router = useRouter();
  const insets = useSafeAreaInsets();
  const { draft: initialDraft } = useLocalSearchParams<{ draft?: string }>();
  const fil = useAstewristStore((s) => s.locale === 'fil');

  const {
    prefs,
    messages,
    memory,
    sending,
    activeSource,
    guestMode,
    hasByokKey,
    snapshot,
    lastFallbackReason,
    lastQuotaWindow,
    sendMessage,
    clearChat,
    clearMemory,
    setEnabled,
  } = useSeatmateChat();

  const [draft, setDraft] = useState(() =>
    typeof initialDraft === 'string' ? initialDraft.slice(0, 500) : '',
  );
  const lastAppliedDraftRef = useRef<string | undefined>(
    typeof initialDraft === 'string' ? initialDraft : undefined,
  );
  const [seesOpen, setSeesOpen] = useState(false);
  const scrollRef = useRef<React.ComponentRef<typeof ScrollView>>(null);

  useEffect(() => {
    if (typeof initialDraft === 'string' && initialDraft !== lastAppliedDraftRef.current) {
      lastAppliedDraftRef.current = initialDraft;
      setDraft(initialDraft.slice(0, 500));
    }
  }, [initialDraft]);

  useEffect(() => {
    if (messages.length === 0) return;
    const timer = setTimeout(() => {
      scrollRef.current?.scrollToEnd({ animated: true });
    }, 60);
    return () => clearTimeout(timer);
  }, [messages.length, sending]);

  const sourcePill = seatmateSourcePill(activeSource);
  const fallbackKey = seatmateFallbackNoticeKey(lastFallbackReason, lastQuotaWindow);

  const quickPrompts = [
    tr('seatmate.promptProgress'),
    tr('seatmate.promptPlan'),
    tr('seatmate.promptMotivate'),
    tr('seatmate.promptTips'),
  ];

  const handleSend = () => {
    const clean = draft.trim();
    if (!clean || sending || !prefs.enabled) return;
    setDraft('');
    void sendMessage(clean);
  };

  if (!prefs.enabled) {
    return (
      <View style={[styles.root, { backgroundColor: theme.colors.canvas }]}>
        <AppHeader title={tr('seatmate.title')} showBack />
        <HapticPulseBanner />
        <ScreenScrollView bottomSafeArea contentContainerStyle={styles.content}>
          <Card style={styles.emptyCard}>
            <View style={[styles.emptyIcon, { backgroundColor: theme.colors.primarySoft }]}>
              <AppIcon name="sparkles-outline" size={24} color={theme.colors.textMuted} />
            </View>
            <Text style={[TYPE.h3, { color: theme.colors.text, textAlign: 'center' }]}>
              {tr('seatmate.title')}
            </Text>
            <Text style={[TYPE.bodyM, { color: theme.colors.textSecondary, textAlign: 'center' }]}>
              {tr('seatmate.disabledHint')}
            </Text>
            <View style={styles.disabledActions}>
              <ActionButton
                variant="primary"
                icon="sparkles-outline"
                label={tr('seatmate.enableNow')}
                onPress={() => setEnabled(true)}
              />
              <ActionButton
                variant="secondary"
                label={tr('seatmate.openSettings')}
                onPress={() => router.push('/(tabs)/settings')}
              />
            </View>
          </Card>
        </ScreenScrollView>
      </View>
    );
  }

  return (
    <View style={[styles.root, { backgroundColor: theme.colors.canvas }]}>
      <AppHeader title={tr('seatmate.title')} showBack />
      <HapticPulseBanner />

      <KeyboardAvoidingView
        style={{ flex: 1 }}
        behavior={Platform.OS === 'ios' ? 'padding' : undefined}
      >
        <ScreenScrollView
          ref={scrollRef}
          contentContainerStyle={styles.content}
          keyboardShouldPersistTaps="handled"
        >
          {/* Compact Active Tone & Source Bar (configure tone in Settings) */}
          <View style={styles.statusRow}>
            <View style={styles.statusPills}>
              <StatusPill label={tr(`seatmate.tone.${prefs.tone}`)} variant="neutral" />
              <StatusPill label={tr(sourcePill.labelKey)} variant={sourcePill.variant} />
            </View>
            <Pressable
              accessibilityRole="button"
              accessibilityLabel={tr('seatmate.openSettings')}
              onPress={() => router.push('/(tabs)/settings')}
              style={({ pressed }) => [
                styles.settingsShortcut,
                {
                  backgroundColor: pressed
                    ? theme.colors.surfaceMuted
                    : theme.colors.surface,
                  borderColor: theme.colors.border,
                },
                nativePressStyle(pressed),
              ]}
            >
              <AppIcon name="options-outline" size={16} color={theme.colors.actionText} />
              <Text style={[TYPE.h5, { color: theme.colors.actionText }]}>
                {tr('tabs.settings')}
              </Text>
            </Pressable>
          </View>

          {/* Transparency Drawer: What AI Seatmate Sees */}
          <Card style={styles.seesCard}>
            <Pressable
              accessibilityRole="button"
              accessibilityLabel={tr('seatmate.seesTitle')}
              accessibilityState={{ expanded: seesOpen }}
              aria-expanded={seesOpen}
              onPress={() => setSeesOpen((prev) => !prev)}
              style={({ pressed }) => [
                styles.seesTrigger,
                pressed && { opacity: 0.78 },
                nativePressStyle(pressed),
              ]}
            >
              <View style={[styles.seesIcon, { backgroundColor: theme.colors.primarySoft }]}>
                <AppIcon name="eye-outline" size={16} color={theme.colors.primary} />
              </View>
              <View style={{ flex: 1, minWidth: 0, gap: 1 }}>
                <Text style={[TYPE.h4, { color: theme.colors.text }]}>
                  {tr('seatmate.seesTitle')}
                </Text>
                <Text numberOfLines={1} style={[TYPE.bodyS, { color: theme.colors.textSecondary }]}>
                  {tr('seatmate.seesSub')}
                </Text>
              </View>
              <DisclosureArrow expanded={seesOpen} size={18} color={theme.colors.textMuted} />
            </Pressable>

            <DisclosurePanel expanded={seesOpen}>
              <View style={styles.seesBody}>
                <HairlineDivider />
                <View style={styles.metricGrid}>
                  <View
                    style={[
                      styles.metricTile,
                      { backgroundColor: theme.colors.canvas, borderColor: theme.colors.border },
                    ]}
                  >
                    <Text style={[TYPE.caption, { color: theme.colors.textMuted }]}>
                      {fil ? 'POKUS NGAYON' : 'FOCUS TODAY'}
                    </Text>
                    <Text style={[TYPE.h4, { color: theme.colors.text }]}>
                      {snapshot.focusMinutesToday} / {snapshot.focusGoalMinutes} min
                    </Text>
                  </View>
                  <View
                    style={[
                      styles.metricTile,
                      { backgroundColor: theme.colors.canvas, borderColor: theme.colors.border },
                    ]}
                  >
                    <Text style={[TYPE.caption, { color: theme.colors.textMuted }]}>
                      {fil ? '7 ARAW · STREAK' : '7 DAYS · STREAK'}
                    </Text>
                    <Text style={[TYPE.h4, { color: theme.colors.text }]}>
                      {snapshot.focusMinutes7d} min · {snapshot.streakDays}d
                    </Text>
                  </View>
                </View>

                {snapshot.studyAvailable ? (
                  <View
                    style={[
                      styles.metricTile,
                      { backgroundColor: theme.colors.canvas, borderColor: theme.colors.border },
                    ]}
                  >
                    <Text style={[TYPE.caption, { color: theme.colors.textMuted }]}>
                      {fil ? 'REVIEWER AT MGA GAWAIN' : 'REVIEWER & TASKS'}
                    </Text>
                    <Text style={[TYPE.bodyS, { color: theme.colors.text }]}>
                      {snapshot.quizAccuracyPct != null
                        ? `${snapshot.quizAccuracyPct}% ${fil ? 'katumpakan' : 'accuracy'}`
                        : fil
                          ? 'Wala pang quiz'
                          : 'No quizzes yet'}
                      {' · '}
                      {snapshot.missedCount ?? 0} {fil ? 'mali' : 'missed'}
                      {' · '}
                      {snapshot.pendingTasksCount ?? 0} {fil ? 'gawain' : 'tasks'}
                      {' · '}
                      {snapshot.upcomingDeadlinesCount ?? 0} {fil ? 'deadline' : 'deadlines'}
                    </Text>
                  </View>
                ) : null}

                <View style={styles.memoryBlock}>
                  <View style={styles.memoryHeader}>
                    <Text style={[TYPE.h5, { color: theme.colors.text }]}>
                      {tr('seatmate.seesMemoryHeading')} ({memory.length}/6)
                    </Text>
                    {memory.length > 0 ? (
                      <Pressable
                        accessibilityRole="button"
                        accessibilityLabel={tr('seatmate.seesClearMemory')}
                        onPress={clearMemory}
                        style={({ pressed }) => [
                          styles.clearMemBtn,
                          pressed && { opacity: 0.7 },
                        ]}
                      >
                        <Text style={[TYPE.h5, { color: theme.colors.actionText }]}>
                          {tr('seatmate.seesClearMemory')}
                        </Text>
                      </Pressable>
                    ) : null}
                  </View>
                  {memory.length === 0 ? (
                    <Text style={[TYPE.bodyS, { color: theme.colors.textSecondary }]}>
                      {tr('seatmate.seesEmptyMemory')}
                    </Text>
                  ) : (
                    memory.map((note) => (
                      <View key={note.id} style={styles.memoryRow}>
                        <AppIcon name="ellipse" size={6} color={theme.colors.primary} style={{ marginTop: 6 }} />
                        <Text style={[TYPE.bodyS, { color: theme.colors.textSecondary, flex: 1 }]}>
                          {note.text}
                        </Text>
                      </View>
                    ))
                  )}
                </View>

                <Text style={[TYPE.bodyS, { color: theme.colors.textMuted }]}>
                  {tr('seatmate.seesPrivacyNote')}
                </Text>
              </View>
            </DisclosurePanel>
          </Card>

          {guestMode && !hasByokKey ? (
            <Card tone="tinted" style={styles.bannerCard}>
              <Text style={[TYPE.bodyS, { color: theme.colors.text }]}>
                {tr('seatmate.guestBanner')}
              </Text>
              <ActionButton
                compact
                variant="secondary"
                icon="key-outline"
                label={tr('seatmate.openSettings')}
                onPress={() => router.push('/(tabs)/settings')}
              />
            </Card>
          ) : null}

          {fallbackKey ? (
            <Card tone="warm" style={styles.bannerCard}>
              <Text style={[TYPE.bodyS, { color: theme.colors.warningText }]}>
                {tr(fallbackKey)}
              </Text>
            </Card>
          ) : null}

          {/* Empty State or Message Thread */}
          {messages.length === 0 ? (
            <Card style={styles.emptyCard}>
              <View style={[styles.emptyIcon, { backgroundColor: theme.colors.primarySoft }]}>
                <AppIcon name="sparkles" size={24} color={theme.colors.primary} />
              </View>
              <Text style={[TYPE.h3, { color: theme.colors.text, textAlign: 'center' }]}>
                {tr('seatmate.chatEmptyTitle')}
              </Text>
              <Text style={[TYPE.bodyM, { color: theme.colors.textSecondary, textAlign: 'center' }]}>
                {tr('seatmate.chatEmptyBody')}
              </Text>
              <View style={styles.quickGrid}>
                {quickPrompts.map((prompt) => (
                  <ChipButton
                    key={prompt}
                    label={prompt}
                    active={false}
                    onPress={() => {
                      void sendMessage(prompt);
                    }}
                    style={styles.quickChip}
                  />
                ))}
              </View>
            </Card>
          ) : (
            <View style={styles.thread}>
              {messages.map((msg) => {
                const isUser = msg.role === 'user';
                return (
                  <View
                    key={msg.id}
                    style={[
                      styles.bubbleWrap,
                      isUser ? styles.bubbleWrapUser : styles.bubbleWrapModel,
                    ]}
                  >
                    <View
                      style={[
                        styles.bubble,
                        isUser
                          ? {
                              backgroundColor: theme.colors.primary,
                              borderColor: theme.colors.primary,
                            }
                          : {
                              backgroundColor: theme.colors.surface,
                              borderColor: theme.colors.border,
                            },
                      ]}
                    >
                      <Text
                        selectable
                        style={[
                          TYPE.bodyM,
                          { color: isUser ? theme.colors.primaryTextOn : theme.colors.text },
                        ]}
                      >
                        {msg.text}
                      </Text>
                      {!isUser && (msg.tone || msg.source) ? (
                        <Text style={[TYPE.caption, styles.bubbleMeta, { color: theme.colors.textMuted }]}>
                          {[
                            msg.tone ? tr(`seatmate.tone.${msg.tone}`) : null,
                            msg.source ? tr(`seatmate.source.${msg.source}`) : null,
                          ]
                            .filter(Boolean)
                            .join(' · ')}
                        </Text>
                      ) : null}
                    </View>
                  </View>
                );
              })}

              {sending ? (
                <View style={[styles.bubbleWrap, styles.bubbleWrapModel]}>
                  <View
                    style={[
                      styles.bubble,
                      styles.typingBubble,
                      {
                        backgroundColor: theme.colors.surface,
                        borderColor: theme.colors.border,
                      },
                    ]}
                  >
                    <ActivityIndicator size="small" color={theme.colors.primary} />
                    <Text style={[TYPE.bodyS, { color: theme.colors.textSecondary }]}>
                      {tr('auth.pending')}
                    </Text>
                  </View>
                </View>
              ) : null}
            </View>
          )}
        </ScreenScrollView>

        {/* Accessible Sticky Bottom Composer */}
        <View
          {...webDataSet({ safeArea: 'footer' })}
          style={[
            styles.composer,
            {
              backgroundColor: theme.colors.canvas,
              borderTopColor: theme.colors.border,
              paddingBottom: Math.max(12, insets.bottom + 8),
            },
          ]}
        >
          {messages.length > 0 ? (
            <Pressable
              accessibilityRole="button"
              accessibilityLabel={tr('seatmate.chatClear')}
              onPress={clearChat}
              style={({ pressed }) => [
                styles.clearBtn,
                {
                  backgroundColor: pressed
                    ? theme.colors.surfaceMuted
                    : theme.colors.surface,
                  borderColor: theme.colors.border,
                },
                nativePressStyle(pressed),
              ]}
            >
              <AppIcon name="trash-outline" size={18} color={theme.colors.textSecondary} />
            </Pressable>
          ) : null}

          <TextInput
            accessibilityLabel={tr('seatmate.chatPlaceholder')}
            value={draft}
            onChangeText={setDraft}
            placeholder={tr('seatmate.chatPlaceholder')}
            placeholderTextColor={theme.colors.textMuted}
            maxLength={500}
            returnKeyType="send"
            enterKeyHint="send"
            onSubmitEditing={handleSend}
            style={[
              styles.composerInput,
              {
                color: theme.colors.text,
                backgroundColor: theme.colors.surface,
                borderColor: theme.colors.borderStrong,
              },
            ]}
          />

          <Pressable
            accessibilityRole="button"
            accessibilityLabel={tr('seatmate.chatSend')}
            disabled={!draft.trim() || sending}
            onPress={handleSend}
            style={({ pressed }) => [
              styles.sendBtn,
              {
                backgroundColor:
                  !draft.trim() || sending
                    ? theme.colors.surfaceMuted
                    : pressed
                      ? theme.colors.primaryPressed
                      : theme.colors.primary,
              },
              nativePressStyle(pressed),
            ]}
          >
            <AppIcon
              name="send"
              size={18}
              color={
                !draft.trim() || sending
                  ? theme.colors.textMuted
                  : theme.colors.primaryTextOn
              }
            />
          </Pressable>
        </View>
      </KeyboardAvoidingView>
    </View>
  );
}

const styles = StyleSheet.create({
  root: { flex: 1 },
  statusRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 8,
  },
  statusPills: {
    flexDirection: 'row',
    alignItems: 'center',
    flexWrap: 'wrap',
    gap: 6,
    flex: 1,
    minWidth: 0,
  },
  settingsShortcut: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    minHeight: MIN_TOUCH_TARGET,
    paddingHorizontal: 12,
    borderRadius: RADII.button,
    borderWidth: 1,
  },
  content: {
    paddingHorizontal: SPACING.md,
    paddingTop: 14,
    paddingBottom: 20,
    gap: 14,
    flexGrow: 1,
  },
  seesCard: {
    paddingVertical: 6,
    paddingHorizontal: 14,
  },
  seesTrigger: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    minHeight: MIN_TOUCH_TARGET,
    paddingVertical: 6,
  },
  seesIcon: {
    width: 34,
    height: 34,
    borderRadius: 10,
    alignItems: 'center',
    justifyContent: 'center',
  },
  seesBody: {
    paddingBottom: 10,
    gap: 10,
  },
  metricGrid: {
    flexDirection: 'row',
    gap: 8,
  },
  metricTile: {
    flex: 1,
    borderRadius: RADII.button,
    borderWidth: 1,
    padding: 10,
    gap: 2,
  },
  memoryBlock: {
    gap: 6,
  },
  memoryHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 8,
  },
  clearMemBtn: {
    minHeight: MIN_TOUCH_TARGET,
    justifyContent: 'center',
    paddingHorizontal: 8,
  },
  disabledActions: {
    width: '100%',
    gap: 8,
    marginTop: 6,
  },
  memoryRow: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    gap: 8,
  },
  bannerCard: {
    gap: 10,
  },
  emptyCard: {
    alignItems: 'center',
    gap: 10,
    paddingVertical: 22,
  },
  emptyIcon: {
    width: 52,
    height: 52,
    borderRadius: 16,
    alignItems: 'center',
    justifyContent: 'center',
  },
  quickGrid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    justifyContent: 'center',
    gap: 8,
    marginTop: 6,
    width: '100%',
  },
  quickChip: {
    justifyContent: 'center',
  },
  thread: {
    gap: 10,
  },
  bubbleWrap: {
    width: '100%',
    flexDirection: 'row',
  },
  bubbleWrapUser: {
    justifyContent: 'flex-end',
  },
  bubbleWrapModel: {
    justifyContent: 'flex-start',
  },
  bubble: {
    maxWidth: '86%',
    borderRadius: RADII.card,
    borderWidth: 1,
    paddingHorizontal: 14,
    paddingVertical: 10,
    gap: 4,
  },
  bubbleMeta: {
    marginTop: 2,
    letterSpacing: 0.3,
  },
  typingBubble: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
  },
  composer: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    paddingHorizontal: SPACING.md,
    paddingTop: 10,
    borderTopWidth: 1,
  },
  clearBtn: {
    width: MIN_TOUCH_TARGET,
    height: MIN_TOUCH_TARGET,
    borderRadius: RADII.button,
    borderWidth: 1,
    alignItems: 'center',
    justifyContent: 'center',
  },
  composerInput: {
    flex: 1,
    minWidth: 0,
    minHeight: MIN_TOUCH_TARGET,
    fontSize: 16,
    borderRadius: RADII.button,
    borderWidth: 1,
    paddingHorizontal: 12,
    paddingVertical: 10,
    fontFamily: FONTS.regular,
  },
  sendBtn: {
    width: MIN_TOUCH_TARGET,
    height: MIN_TOUCH_TARGET,
    borderRadius: RADII.button,
    alignItems: 'center',
    justifyContent: 'center',
  },
});
