import React, { useState } from 'react';
import { Pressable, StyleSheet, Switch, Text, TextInput, View } from 'react-native';
import { AppIcon } from '../icons';
import { useRouter } from 'expo-router';
import { useSeatmateConfig } from '../../learning/SeatmateProvider';
import { DisclosureArrow, DisclosurePanel } from '../Disclosure';
import { FONTS, MIN_TOUCH_TARGET, RADII, TYPE } from '../../theme/tokens';
import { nativePressStyle } from '../../theme/responsive';
import {
  ActionButton,
  Card,
  ChipButton,
  HairlineDivider,
  ListRow,
  SectionHeader,
  SegmentedControl,
  StatusPill,
  ToastBanner,
  useAppTheme,
  useT,
} from '../ui';
import { SEATMATE_TONE_LIST, seatmateSourcePill } from './seatmateUi';

export function SeatmateSettingsSection() {
  const theme = useAppTheme();
  const tr = useT();
  const router = useRouter();
  const {
    prefs,
    hasByokKey,
    activeSource,
    guestMode,
    setEnabled,
    setTone,
    setNickname,
    setStudyGoal,
    flushPrefs,
    setByokSessionOnly,
    setByokModel,
    testAndSaveByokKey,
    clearByokKey,
    clearHistory,
  } = useSeatmateConfig();

  const [detailsOpen, setDetailsOpen] = useState(false);
  const [keyDraft, setKeyDraft] = useState('');
  const [showKey, setShowKey] = useState(false);
  const [testingKey, setTestingKey] = useState(false);
  const [keyNotice, setKeyNotice] = useState<{
    message: string;
    tone: 'success' | 'warning';
  } | null>(null);
  const [historyNotice, setHistoryNotice] = useState<string | null>(null);

  const sourcePill = seatmateSourcePill(activeSource);
  const statusTextKey =
    activeSource === 'byok'
      ? 'seatmate.statusByok'
      : activeSource === 'server'
        ? 'seatmate.statusServer'
        : 'seatmate.statusLocal';

  const handleTestAndSave = async () => {
    const trimmed = keyDraft.trim();
    if (!trimmed) {
      setKeyNotice({ message: tr('seatmate.keyInvalid'), tone: 'warning' });
      return;
    }
    setTestingKey(true);
    setKeyNotice(null);
    try {
      const res = await testAndSaveByokKey(trimmed);
      if (res.ok) {
        setKeyDraft('');
        setShowKey(false);
        setKeyNotice({ message: tr('seatmate.keySaved'), tone: 'success' });
      } else if (res.code === 'model_unavailable') {
        setKeyNotice({ message: tr('seatmate.keyModelUnavailable'), tone: 'warning' });
      } else if (res.code === 'rate_limited') {
        setKeyNotice({ message: tr('seatmate.keyRateLimited'), tone: 'warning' });
      } else if (res.code === 'upstream') {
        setKeyNotice({ message: tr('seatmate.keyUpstreamError'), tone: 'warning' });
      } else if (res.code === 'network' || res.code === 'timeout') {
        setKeyNotice({ message: tr('seatmate.keyNetworkError'), tone: 'warning' });
      } else {
        setKeyNotice({ message: tr('seatmate.keyInvalid'), tone: 'warning' });
      }
    } finally {
      setTestingKey(false);
    }
  };

  const handleClearKey = async () => {
    setKeyDraft('');
    setShowKey(false);
    await clearByokKey();
    setKeyNotice({ message: tr('seatmate.keyCleared'), tone: 'success' });
  };

  const handleClearHistory = async () => {
    await clearHistory();
    setHistoryNotice(tr('seatmate.historyCleared'));
  };

  return (
    <View style={{ gap: 8 }}>
      <SectionHeader title={tr('seatmate.title')} />
      <Card style={styles.groupedCard}>
        <ListRow
          title={tr('seatmate.enable')}
          subtitle={tr('seatmate.enableDesc')}
          leading={
            <View style={[styles.rowIcon, { backgroundColor: theme.colors.primarySoft }]}>
              <AppIcon name="sparkles-outline" size={17} color={theme.colors.primary} />
            </View>
          }
          trailing={
            <Switch
              accessibilityLabel={tr('seatmate.enable')}
              value={prefs.enabled}
              onValueChange={setEnabled}
              trackColor={{ false: theme.colors.borderStrong, true: theme.colors.primary }}
              thumbColor="#FFFFFF"
            />
          }
        />

        <HairlineDivider inset={48} />

        <View style={styles.toneSection}>
          <View style={styles.toneLabelRow}>
            <Text style={[styles.rowTitle, { color: theme.colors.text }]}>
              {tr('seatmate.tone')}
            </Text>
            <StatusPill label={tr(sourcePill.labelKey)} variant={sourcePill.variant} />
          </View>
          <View style={styles.toneGrid}>
            {SEATMATE_TONE_LIST.map((item) => (
              <ChipButton
                key={item}
                label={tr(`seatmate.tone.${item}`)}
                active={prefs.tone === item}
                onPress={() => setTone(item)}
                style={styles.toneChip}
              />
            ))}
          </View>
          <Text style={[TYPE.bodyS, { color: theme.colors.textSecondary }]}>
            {tr(`seatmate.tone.${prefs.tone}.desc`)}
          </Text>
        </View>

        <HairlineDivider inset={48} />

        <ListRow
          title={tr('seatmate.openChat')}
          subtitle={tr('seatmate.openChatDesc')}
          onPress={() => router.push('/ai-seatmate')}
          showChevron
          leading={
            <View style={[styles.rowIcon, { backgroundColor: theme.colors.primarySoft }]}>
              <AppIcon name="chatbubble-ellipses-outline" size={17} color={theme.colors.primary} />
            </View>
          }
        />

        <HairlineDivider inset={48} />

        <Pressable
          accessibilityRole="button"
          accessibilityLabel={tr('seatmate.personalizeTitle')}
          accessibilityState={{ expanded: detailsOpen }}
          aria-expanded={detailsOpen}
          onPress={() => setDetailsOpen((open) => !open)}
          style={({ pressed }) => [
            styles.disclosureHeader,
            pressed && { backgroundColor: theme.colors.surfaceMuted },
            nativePressStyle(pressed),
          ]}
        >
          <View style={[styles.rowIcon, { backgroundColor: theme.colors.primarySoft }]}>
            <AppIcon name="key-outline" size={17} color={theme.colors.primary} />
          </View>
          <View style={{ flex: 1, minWidth: 0, gap: 2 }}>
            <Text style={[styles.rowTitle, { color: theme.colors.text }]}>
              {tr('seatmate.personalizeTitle')}
            </Text>
            <Text style={[styles.rowSub, { color: theme.colors.textSecondary }]}>
              {tr('seatmate.personalizeSub')}
            </Text>
          </View>
          <DisclosureArrow expanded={detailsOpen} size={18} color={theme.colors.textMuted} />
        </Pressable>

        <DisclosurePanel expanded={detailsOpen}>
          <View style={styles.detailsBody}>
            <HairlineDivider />

            <View
              style={[
                styles.statusBox,
                { backgroundColor: theme.colors.canvas, borderColor: theme.colors.border },
              ]}
            >
              <Text style={[TYPE.bodyS, { color: theme.colors.text }]}>{tr(statusTextKey)}</Text>
            </View>

            <View style={styles.fieldGroup}>
              <Text style={[TYPE.h5, { color: theme.colors.textSecondary }]}>
                {tr('seatmate.nickname')}
              </Text>
              <TextInput
                accessibilityLabel={tr('seatmate.nickname')}
                value={prefs.nickname}
                onChangeText={setNickname}
                onBlur={flushPrefs}
                placeholder={tr('seatmate.nicknamePlaceholder')}
                placeholderTextColor={theme.colors.textMuted}
                maxLength={32}
                style={[
                  styles.input,
                  {
                    color: theme.colors.text,
                    backgroundColor: theme.colors.canvas,
                    borderColor: theme.colors.borderStrong,
                  },
                ]}
              />
            </View>

            <View style={styles.fieldGroup}>
              <Text style={[TYPE.h5, { color: theme.colors.textSecondary }]}>
                {tr('seatmate.studyGoal')}
              </Text>
              <TextInput
                accessibilityLabel={tr('seatmate.studyGoal')}
                value={prefs.studyGoal}
                onChangeText={setStudyGoal}
                onBlur={flushPrefs}
                placeholder={tr('seatmate.studyGoalPlaceholder')}
                placeholderTextColor={theme.colors.textMuted}
                maxLength={120}
                style={[
                  styles.input,
                  {
                    color: theme.colors.text,
                    backgroundColor: theme.colors.canvas,
                    borderColor: theme.colors.borderStrong,
                  },
                ]}
              />
            </View>

            <View style={styles.fieldGroup}>
              <Text style={[TYPE.h5, { color: theme.colors.textSecondary }]}>
                {tr('seatmate.apiKeyLabel')}
              </Text>
              <View style={styles.keyInputRow}>
                <TextInput
                  accessibilityLabel={tr('seatmate.apiKeyLabel')}
                  value={keyDraft}
                  onChangeText={setKeyDraft}
                  placeholder={
                    hasByokKey ? '••••••••••••••••••••••••' : tr('seatmate.apiKeyPlaceholder')
                  }
                  placeholderTextColor={theme.colors.textMuted}
                  secureTextEntry={!showKey}
                  autoCapitalize="none"
                  autoCorrect={false}
                  style={[
                    styles.input,
                    {
                      flex: 1,
                      color: theme.colors.text,
                      backgroundColor: theme.colors.canvas,
                      borderColor: theme.colors.borderStrong,
                    },
                  ]}
                />
                <Pressable
                  accessibilityRole="button"
                  accessibilityLabel={showKey ? tr('seatmate.hideKey') : tr('seatmate.showKey')}
                  onPress={() => setShowKey((prev) => !prev)}
                  style={({ pressed }) => [
                    styles.eyeBtn,
                    {
                      backgroundColor: pressed
                        ? theme.colors.surfaceMuted
                        : theme.colors.primarySoft,
                    },
                    nativePressStyle(pressed),
                  ]}
                >
                  <AppIcon
                    name={showKey ? 'eye-off-outline' : 'eye-outline'}
                    size={18}
                    color={theme.colors.actionText}
                  />
                </Pressable>
              </View>
              <View style={styles.keyActionsRow}>
                <ActionButton
                  compact
                  variant="primary"
                  icon="checkmark-circle-outline"
                  label={tr('seatmate.testSaveKey')}
                  loading={testingKey}
                  disabled={!keyDraft.trim()}
                  style={styles.flexBtn}
                  onPress={() => {
                    void handleTestAndSave();
                  }}
                />
                <ActionButton
                  compact
                  variant="secondary"
                  icon="trash-outline"
                  label={tr('seatmate.clearKey')}
                  disabled={!hasByokKey && !keyDraft.trim()}
                  style={styles.flexBtn}
                  onPress={() => {
                    void handleClearKey();
                  }}
                />
              </View>
              <ToastBanner
                message={keyNotice?.message ?? null}
                tone={keyNotice?.tone === 'warning' ? 'warning' : 'success'}
              />
            </View>

            <View style={styles.switchRow}>
              <View style={{ flex: 1, minWidth: 0, gap: 2 }}>
                <Text style={[styles.rowTitle, { color: theme.colors.text }]}>
                  {tr('seatmate.sessionOnly')}
                </Text>
                <Text style={[TYPE.bodyS, { color: theme.colors.textSecondary }]}>
                  {guestMode ? tr('seatmate.sessionOnlyGuest') : tr('seatmate.sessionOnlyDesc')}
                </Text>
              </View>
              <Switch
                accessibilityLabel={tr('seatmate.sessionOnly')}
                value={guestMode ? true : prefs.byokSessionOnly}
                disabled={guestMode}
                onValueChange={(val) => {
                  void setByokSessionOnly(val);
                }}
                trackColor={{ false: theme.colors.borderStrong, true: theme.colors.primary }}
                thumbColor="#FFFFFF"
              />
            </View>

            <View style={styles.fieldGroup}>
              <Text style={[TYPE.h5, { color: theme.colors.textSecondary }]}>
                {tr('seatmate.modelLabel')}
              </Text>
              <SegmentedControl
                value={prefs.byokModel}
                onChange={setByokModel}
                options={[
                  { value: 'gemini-3.5-flash-lite', label: tr('seatmate.modelFast') },
                  { value: 'gemini-helium', label: tr('seatmate.modelDeeper') },
                ]}
              />
              <Text style={[TYPE.bodyS, { color: theme.colors.textSecondary }]}>
                {tr('seatmate.modelHint')}
              </Text>
            </View>

            <View
              style={[
                styles.privacyBox,
                {
                  backgroundColor: theme.colors.warmSurface,
                  borderColor: theme.colors.warmBorder,
                },
              ]}
            >
              <View style={styles.privacyHeader}>
                <AppIcon name="shield-checkmark-outline" size={16} color={theme.colors.amber} />
                <Text style={[TYPE.h5, { color: theme.colors.text }]}>
                  {tr('seatmate.privacyTitle')}
                </Text>
              </View>
              <Text style={[TYPE.bodyS, { color: theme.colors.textSecondary }]}>
                {tr('seatmate.privacyBody')}
              </Text>
            </View>

            <ActionButton
              compact
              variant="secondary"
              icon="trash-bin-outline"
              label={tr('seatmate.clearHistory')}
              onPress={() => {
                void handleClearHistory();
              }}
            />
            <ToastBanner message={historyNotice} tone="success" />
          </View>
        </DisclosurePanel>
      </Card>
    </View>
  );
}

const styles = StyleSheet.create({
  groupedCard: {
    paddingVertical: 4,
    paddingHorizontal: 14,
  },
  rowIcon: {
    width: 36,
    height: 36,
    borderRadius: 11,
    alignItems: 'center',
    justifyContent: 'center',
  },
  rowTitle: {
    fontFamily: FONTS.semibold,
    fontSize: 14,
    lineHeight: 19,
  },
  rowSub: {
    fontFamily: FONTS.regular,
    fontSize: 12,
    lineHeight: 16,
  },
  toneSection: {
    paddingVertical: 12,
    gap: 8,
  },
  toneLabelRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 8,
  },
  toneGrid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 6,
  },
  toneChip: {
    flexBasis: '48%',
    flexGrow: 1,
    justifyContent: 'center',
  },
  disclosureHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    paddingVertical: 13,
    paddingHorizontal: 2,
    minHeight: MIN_TOUCH_TARGET + 8,
    borderRadius: RADII.sm,
  },
  detailsBody: {
    paddingBottom: 14,
    gap: 12,
  },
  statusBox: {
    borderRadius: RADII.button,
    borderWidth: 1,
    padding: 10,
  },
  fieldGroup: {
    gap: 6,
  },
  input: {
    fontSize: 16,
    minHeight: 46,
    borderWidth: 1,
    borderRadius: RADII.button,
    paddingHorizontal: 12,
    paddingVertical: 10,
    fontFamily: FONTS.medium,
  },
  keyInputRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
  },
  eyeBtn: {
    width: 46,
    height: 46,
    borderRadius: RADII.button,
    alignItems: 'center',
    justifyContent: 'center',
  },
  keyActionsRow: {
    flexDirection: 'row',
    gap: 8,
  },
  flexBtn: {
    flex: 1,
  },
  switchRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    minHeight: MIN_TOUCH_TARGET,
  },
  privacyBox: {
    borderRadius: RADII.button,
    borderWidth: 1,
    padding: 12,
    gap: 6,
  },
  privacyHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
  },
});
