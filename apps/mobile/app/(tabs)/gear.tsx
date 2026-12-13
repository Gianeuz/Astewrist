import React, { useState } from 'react';
import { Pressable, ScrollView, StyleSheet, Text, TextInput, View } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { useRouter } from 'expo-router';
import type { GearPreset, GuardMode, ProximityState } from '@pabantay/core';
import { FONTS, RADII, SPACING } from '../../src/theme/tokens';
import {
  ActionButton,
  AppHeader,
  Card,
  ChipButton,
  HapticPulseBanner,
  StatusPill,
  ToastBanner,
  formatRelativeTime,
  useAppTheme,
  useT,
  type PillVariant,
} from '../../src/components/ui';
import {
  CUSTOM_ICON_CHOICES,
  GEAR_PRESETS,
  GearIcon,
  getGearIconName,
} from '../../src/components/GearIcons';
import { usePabantayStore } from '../../src/store/usePabantayStore';

function proximityVariant(state: ProximityState): PillVariant {
  switch (state) {
    case 'near':
      return 'success';
    case 'drifting':
      return 'warning';
    case 'too_far':
    case 'disconnected':
      return 'danger';
  }
}

export default function MyGearTab() {
  const theme = useAppTheme();
  const tr = useT();
  const router = useRouter();
  const tags = usePabantayStore((s) => s.tags);
  const addGearTag = usePabantayStore((s) => s.addGearTag);
  const lastToast = usePabantayStore((s) => s.lastToastMessage);

  const [adding, setAdding] = useState(false);
  const [preset, setPreset] = useState<GearPreset>('custom');
  const [name, setName] = useState('Tumbler');
  const [icon, setIcon] = useState('tumbler');
  const [guardMode, setGuardMode] = useState<GuardMode>('leave_behind');

  const handleAdd = () => {
    addGearTag({ name, preset, icon, guardMode });
    setAdding(false);
  };

  return (
    <View style={[styles.root, { backgroundColor: theme.colors.canvas }]}>
      <AppHeader />
      <HapticPulseBanner />

      <ScrollView contentContainerStyle={styles.content} showsVerticalScrollIndicator={false}>
        <View style={styles.headerRow}>
          <View style={{ flex: 1, gap: 2 }}>
            <Text style={[styles.kicker, { color: theme.colors.primary }]}>MY GEAR</Text>
            <Text style={[styles.title, { color: theme.colors.text }]}>
              Protect your CS setup
            </Text>
          </View>
          <ActionButton
            label={adding ? 'Cancel' : '+ Add Tag'}
            compact
            variant={adding ? 'secondary' : 'primary'}
            onPress={() => setAdding((v) => !v)}
          />
        </View>

        {lastToast ? <ToastBanner message={lastToast} /> : null}

        {adding ? (
          <Card style={{ gap: 12 }}>
            <Text style={[styles.cardTitle, { color: theme.colors.text }]}>Pair new BLE tag</Text>
            <View style={styles.chipWrap}>
              {GEAR_PRESETS.map((p) => (
                <ChipButton
                  key={p.preset}
                  label={p.label}
                  active={preset === p.preset}
                  onPress={() => {
                    setPreset(p.preset);
                    setName(p.defaultName);
                    setIcon(p.icon);
                  }}
                />
              ))}
            </View>
            <TextInput
              value={name}
              onChangeText={setName}
              placeholder="e.g. HDMI Dongle, Arduino Kit"
              placeholderTextColor={theme.colors.textMuted}
              style={[
                styles.input,
                {
                  color: theme.colors.text,
                  backgroundColor: theme.colors.surfaceMuted,
                  borderColor: theme.colors.borderStrong,
                },
              ]}
            />
            <View style={styles.chipWrap}>
              {CUSTOM_ICON_CHOICES.map((c) => (
                <ChipButton
                  key={c.id}
                  label={c.label}
                  icon={getGearIconName(c.id)}
                  active={icon === c.id}
                  onPress={() => setIcon(c.id)}
                />
              ))}
            </View>
            <View style={styles.chipWrap}>
              <ChipButton
                label="Leave-Behind Mode"
                active={guardMode === 'leave_behind'}
                onPress={() => setGuardMode('leave_behind')}
              />
              <ChipButton
                label="Nap / Away Mode"
                active={guardMode === 'nap_away'}
                onPress={() => setGuardMode('nap_away')}
              />
            </View>
            <ActionButton label="Pair this tag" icon="checkmark-circle-outline" onPress={handleAdd} />
          </Card>
        ) : null}

        <View style={{ gap: 12 }}>
          {tags.map((tag) => (
            <Pressable
              key={tag.id}
              accessibilityRole="button"
              onPress={() => router.push(`/gear/${tag.id}` as never)}
            >
              <Card style={styles.tagCard}>
                <View style={[styles.iconTile, { backgroundColor: theme.colors.primarySoft }]}>
                  <GearIcon icon={tag.icon} size={20} color={theme.colors.primary} />
                </View>
                <View style={{ flex: 1, gap: 4 }}>
                  <View style={styles.nameRow}>
                    <Text style={[styles.cardTitle, { color: theme.colors.text }]}>{tag.name}</Text>
                    <StatusPill
                      label={tr(`status.${tag.proximityState}`)}
                      variant={proximityVariant(tag.proximityState)}
                    />
                  </View>
                  <Text style={[styles.meta, { color: theme.colors.textSecondary }]}>
                    {tag.batteryPct}% battery · {tag.rssiDbm} dBm · {formatRelativeTime(tag.lastSeenAtMs)}
                  </Text>
                  <View style={styles.modeTagRow}>
                    <Ionicons
                      name={tag.guardMode === 'nap_away' ? 'shield-outline' : 'walk-outline'}
                      size={13}
                      color={theme.colors.primary}
                    />
                    <Text style={[styles.modeTagText, { color: theme.colors.primary }]}>
                      {tag.guardMode === 'nap_away' ? tr('status.nap_away') : tr('status.leave_behind')}
                    </Text>
                    {!tag.isGuarded ? (
                      <Text style={[styles.modeTagText, { color: theme.colors.textMuted }]}>
                        · Paused
                      </Text>
                    ) : null}
                  </View>
                </View>
                <Ionicons name="chevron-forward" size={18} color={theme.colors.textMuted} />
              </Card>
            </Pressable>
          ))}
        </View>
      </ScrollView>
    </View>
  );
}

const styles = StyleSheet.create({
  root: { flex: 1 },
  content: {
    padding: SPACING.md,
    gap: 16,
    paddingBottom: 28,
  },
  headerRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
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
    fontSize: 14,
  },
  tagCard: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
  },
  iconTile: {
    width: 44,
    height: 44,
    borderRadius: 14,
    alignItems: 'center',
    justifyContent: 'center',
  },
  nameRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 8,
  },
  cardTitle: {
    fontFamily: FONTS.bold,
    fontSize: 15,
    flexShrink: 1,
  },
  meta: {
    fontFamily: FONTS.regular,
    fontSize: 12,
  },
  modeTagRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 5,
    marginTop: 2,
  },
  modeTagText: {
    fontFamily: FONTS.semibold,
    fontSize: 11,
  },
});
