import React, { useState } from 'react';
import { KeyboardAvoidingView, Platform, StyleSheet, Text, TextInput, View } from 'react-native';
import { useRouter } from 'expo-router';
import type { GearPreset } from '@pabantay/core';
import { FONTS, RADII, SPACING } from '../../src/theme/tokens';
import { useResponsiveLayout } from '../../src/theme/responsive';
import {
  ActionButton,
  AppHeader,
  Card,
  ChipButton,
  ScreenScrollView,
  StatusPill,
  ToastBanner,
  useAppTheme,
  useT,
} from '../../src/components/ui';
import {
  CUSTOM_ICON_CHOICES,
  GEAR_PRESETS,
  GearIcon,
  getGearIconName,
} from '../../src/components/GearIcons';
import { usePabantayStore } from '../../src/store/usePabantayStore';

export default function PairTagsScreen() {
  const theme = useAppTheme();
  const tr = useT();
  const router = useRouter();
  const { isCompactWidth } = useResponsiveLayout();
  const tags = usePabantayStore((s) => s.tags);
  const addGearTag = usePabantayStore((s) => s.addGearTag);

  const [selectedPreset, setSelectedPreset] = useState<GearPreset>('laptop');
  const [tagName, setTagName] = useState('Laptop');
  const [selectedIcon, setSelectedIcon] = useState('laptop');
  const [pairedToast, setPairedToast] = useState<string | null>(null);

  const handleSelectPreset = (preset: GearPreset, defaultName: string, icon: string) => {
    setSelectedPreset(preset);
    setTagName(defaultName);
    setSelectedIcon(icon);
  };

  const handlePairTag = () => {
    const clean = tagName.trim() || 'Custom Gear';
    addGearTag({ name: clean, preset: selectedPreset, icon: selectedIcon });
    setPairedToast(`${clean} paired successfully. Guarding is now on.`);
  };

  return (
    <KeyboardAvoidingView
      style={[styles.root, { backgroundColor: theme.colors.canvas }]}
      behavior={Platform.OS === 'ios' ? 'padding' : undefined}
    >
      <AppHeader showBack hideBell />
      <ScreenScrollView
        bottomSafeArea
        contentContainerStyle={[styles.content, isCompactWidth && styles.contentCompact]}
      >
        <View style={{ gap: 6 }}>
          <Text style={[styles.kicker, { color: theme.colors.primary }]}>
            {tr('pairTags.kicker')}
          </Text>
          <Text style={[styles.title, { color: theme.colors.text }]}>
            {tr('pairTags.title')}
          </Text>
        </View>

        <Card style={{ gap: 14 }}>
          <Text style={[styles.sectionLabel, { color: theme.colors.text }]}>
            {tr('pairTags.addTag')}
          </Text>

          <View style={styles.chipWrap}>
            {GEAR_PRESETS.map((item) => (
              <ChipButton
                key={item.preset}
                label={item.label}
                active={selectedPreset === item.preset}
                onPress={() => handleSelectPreset(item.preset, item.defaultName, item.icon)}
              />
            ))}
          </View>

          <View style={{ gap: 6 }}>
            <Text style={[styles.fieldLabel, { color: theme.colors.textSecondary }]}>
              {tr('pairTags.tagName')}
            </Text>
            <TextInput
              value={tagName}
              onChangeText={setTagName}
              placeholder="e.g. Tumbler, HDMI Dongle, Arduino Kit"
              placeholderTextColor={theme.colors.textMuted}
              returnKeyType="done"
              style={[
                styles.input,
                {
                  color: theme.colors.text,
                  backgroundColor: theme.colors.surfaceMuted,
                  borderColor: theme.colors.borderStrong,
                },
              ]}
            />
          </View>

          <View style={{ gap: 8 }}>
            <Text style={[styles.fieldLabel, { color: theme.colors.textSecondary }]}>
              {tr('pairTags.chooseIcon')}
            </Text>
            <View style={styles.chipWrap}>
              {CUSTOM_ICON_CHOICES.map((choice) => (
                <ChipButton
                  key={choice.id}
                  label={choice.label}
                  icon={getGearIconName(choice.id)}
                  active={selectedIcon === choice.id}
                  onPress={() => setSelectedIcon(choice.id)}
                />
              ))}
            </View>
          </View>

          <ActionButton
            label={tr('pairTags.pairBtn')}
            icon="add-circle-outline"
            onPress={handlePairTag}
          />
          {pairedToast ? <ToastBanner message={pairedToast} /> : null}
        </Card>

        <Card style={{ gap: 10 }}>
          <Text style={[styles.kicker, { color: theme.colors.primary }]}>
            {tr('pairTags.pairedList')} ({tags.length})
          </Text>
          {tags.slice(0, 5).map((tag) => (
            <View
              key={tag.id}
              style={[styles.tagRow, { borderTopColor: theme.colors.border }]}
            >
              <View style={[styles.tagIconWrap, { backgroundColor: theme.colors.primarySoft }]}>
                <GearIcon icon={tag.icon} size={17} color={theme.colors.primary} />
              </View>
              <View style={{ flex: 1, minWidth: 0 }}>
                <Text numberOfLines={1} style={[styles.tagName, { color: theme.colors.text }]}>
                  {tag.name}
                </Text>
                <Text style={[styles.tagSub, { color: theme.colors.textMuted }]}>
                  {tag.guardMode === 'nap_away' ? tr('status.nap_away') : tr('status.leave_behind')}
                </Text>
              </View>
              <StatusPill label={tr('status.near')} variant="success" />
            </View>
          ))}
        </Card>

        <ActionButton
          label={tr('pairTags.continue')}
          icon="arrow-forward"
          onPress={() => router.push('/(onboarding)/buzz-patterns')}
        />
      </ScreenScrollView>
    </KeyboardAvoidingView>
  );
}

const styles = StyleSheet.create({
  root: { flex: 1 },
  content: {
    padding: SPACING.lg,
    gap: 16,
    paddingBottom: 32,
  },
  contentCompact: {
    padding: SPACING.md,
  },
  kicker: {
    fontFamily: FONTS.extrabold,
    fontSize: 11,
    letterSpacing: 0.9,
  },
  title: {
    fontFamily: FONTS.extrabold,
    fontSize: 22,
  },
  sectionLabel: {
    fontFamily: FONTS.bold,
    fontSize: 15,
  },
  fieldLabel: {
    fontFamily: FONTS.semibold,
    fontSize: 12,
  },
  chipWrap: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 8,
  },
  input: {
    minHeight: 48,
    borderRadius: RADII.button,
    borderWidth: 1,
    paddingHorizontal: 14,
    fontFamily: FONTS.medium,
    fontSize: 16,
  },
  tagRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    paddingTop: 10,
    borderTopWidth: 1,
  },
  tagIconWrap: {
    width: 34,
    height: 34,
    borderRadius: 10,
    alignItems: 'center',
    justifyContent: 'center',
  },
  tagName: {
    fontFamily: FONTS.bold,
    fontSize: 14,
  },
  tagSub: {
    fontFamily: FONTS.regular,
    fontSize: 11,
  },
});
