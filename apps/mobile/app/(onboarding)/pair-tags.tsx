import React, { useState } from 'react';
import { KeyboardAvoidingView, Platform, StyleSheet, Text, TextInput, View } from 'react-native';
import { useRouter } from 'expo-router';
import type { GearPreset } from '@astewrist/core';
import { FONTS, RADII, SPACING, TYPE } from '../../src/theme/tokens';
import { useResponsiveLayout } from '../../src/theme/responsive';
import {
  ActionButton,
  AppHeader,
  Card,
  ChipButton,
  HairlineDivider,
  ListRow,
  ScreenScrollView,
  SectionHeader,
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
import { useAstewristStore } from '../../src/store/useAstewristStore';

export default function PairTagsScreen() {
  const theme = useAppTheme();
  const tr = useT();
  const router = useRouter();
  const { isCompactWidth } = useResponsiveLayout();
  const tags = useAstewristStore((s) => s.tags);
  const addGearTag = useAstewristStore((s) => s.addGearTag);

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
      <AppHeader title="Step 3 of 4" showBack hideBell />
      <View style={[styles.stepTrack, { backgroundColor: theme.colors.surfaceMuted }]}>
        <View style={[styles.stepFill, { width: '75%', backgroundColor: theme.colors.primary }]} />
      </View>

      <ScreenScrollView
        bottomSafeArea
        contentContainerStyle={[styles.content, isCompactWidth && styles.contentCompact]}
      >
        <View style={{ gap: 6 }}>
          <Text style={[TYPE.h1, { color: theme.colors.text }]}>
            {tr('pairTags.title')}
          </Text>
          <Text style={[TYPE.bodyS, { color: theme.colors.textSecondary }]}>
            Attach simulated BLE tags to your laptop, SSD, charger, or bag.
          </Text>
        </View>

        <Card outlined style={{ gap: 14 }}>
          <Text style={[TYPE.h4, { color: theme.colors.text }]}>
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
            <Text style={[TYPE.h5, { color: theme.colors.textSecondary }]}>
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
                  backgroundColor:
                    theme.mode === 'dark' ? theme.colors.surface : theme.colors.canvas,
                  borderColor: theme.colors.borderStrong,
                },
              ]}
            />
          </View>

          <View style={{ gap: 8 }}>
            <Text style={[TYPE.h5, { color: theme.colors.textSecondary }]}>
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
            variant="secondary"
            onPress={handlePairTag}
          />
          {pairedToast ? <ToastBanner message={pairedToast} /> : null}
        </Card>

        <View style={{ gap: 10 }}>
          <SectionHeader title={`${tr('pairTags.pairedList')} (${tags.length})`} />
          <Card style={styles.groupedCard}>
            {tags.slice(0, 5).map((tag, idx) => (
              <React.Fragment key={tag.id}>
                {idx > 0 ? <HairlineDivider inset={48} /> : null}
                <ListRow
                  title={tag.name}
                  subtitle={
                    tag.guardMode === 'nap_away'
                      ? tr('status.nap_away')
                      : tr('status.leave_behind')
                  }
                  leading={
                    <View style={[styles.tagIconWrap, { backgroundColor: theme.colors.primarySoft }]}>
                      <GearIcon icon={tag.icon} size={17} color={theme.colors.primary} />
                    </View>
                  }
                  trailing={<StatusPill label={tr('status.near')} variant="success" />}
                />
              </React.Fragment>
            ))}
          </Card>
        </View>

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
    gap: 18,
    paddingBottom: 32,
  },
  contentCompact: {
    padding: SPACING.md,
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
  groupedCard: {
    paddingVertical: 4,
    paddingHorizontal: 14,
  },
  tagIconWrap: {
    width: 36,
    height: 36,
    borderRadius: 11,
    alignItems: 'center',
    justifyContent: 'center',
  },
});
