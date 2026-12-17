import { useTabReady } from '../../src/components/TabLoading';
import { LoadingSkeleton } from '../../src/components/LoadingSkeleton';
import React, { useState } from 'react';
import {
  KeyboardAvoidingView,
  Platform,
  Pressable,
  StyleSheet,
  Text,
  TextInput,
  View,
} from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { useRouter } from 'expo-router';
import type { GearPreset, GuardMode, ProximityState } from '@astewrist/core';
import { FONTS, RADII, SPACING, TYPE } from '../../src/theme/tokens';
import { nativePressStyle, webDataSet } from '../../src/theme/responsive';
import {
  ActionButton,
  AppHeader,
  Card,
  ChipButton,
  HapticPulseBanner,
  OptionCard,
  ScreenScrollView,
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
import { useAstewristStore } from '../../src/store/useAstewristStore';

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
  useTabReady();
  const loading = useAstewristStore((s) => s.loadingSnapshot);
  const theme = useAppTheme();
  const tr = useT();
  const router = useRouter();
  const tags = useAstewristStore((s) => s.tags);
  const addGearTag = useAstewristStore((s) => s.addGearTag);
  const lastToast = useAstewristStore((s) => s.lastToastMessage);

  const [adding, setAdding] = useState(false);
  const [preset, setPreset] = useState<GearPreset>('custom');
  const [name, setName] = useState('Tumbler');
  const [icon, setIcon] = useState('tumbler');
  const [guardMode, setGuardMode] = useState<GuardMode>('leave_behind');

  const guardedCount = tags.filter((tag) => tag.isGuarded).length;
  const nearCount = tags.filter((tag) => tag.proximityState === 'near').length;

  const handleAdd = () => {
    addGearTag({ name, preset, icon, guardMode });
    setAdding(false);
  };

  return (
    <KeyboardAvoidingView
      style={[styles.root, { backgroundColor: theme.colors.canvas }]}
      behavior={Platform.OS === 'ios' ? 'padding' : undefined}
    >
      <AppHeader />
      <HapticPulseBanner />

      <ScreenScrollView tabScreen contentContainerStyle={styles.content}>
        <View style={styles.headerRow}>
          <View style={{ flex: 1, minWidth: 0, gap: 4 }}>
            <Text style={[TYPE.h1, { color: theme.colors.text }]}>My Gear</Text>
            <Text style={[TYPE.bodyS, { color: theme.colors.textSecondary }]}>
              {loading ? tr('auth.pending') : tags.length ? `${guardedCount} guarded · ${nearCount} nearby` : tr('home.noTags')}
            </Text>
          </View>
          <ActionButton
            label={adding ? 'Cancel' : 'Add Tag'}
            icon={adding ? 'close' : 'add'}
            compact
            variant={adding ? 'secondary' : 'primary'}
            onPress={() => setAdding((v) => !v)}
          />
        </View>

        {lastToast ? <ToastBanner message={lastToast} /> : null}

        {adding ? (
          <Card animateIn outlined style={{ gap: 14 }}>
            <Text style={[TYPE.h3, { color: theme.colors.text }]}>Pair new BLE tag</Text>

            <View style={{ gap: 6 }}>
              <Text style={[TYPE.h5, { color: theme.colors.textSecondary }]}>Quick preset</Text>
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
            </View>

            <View style={{ gap: 6 }}>
              <Text style={[TYPE.h5, { color: theme.colors.textSecondary }]}>Tag name</Text>
              <TextInput
                value={name}
                onChangeText={setName}
                placeholder="e.g. HDMI Dongle, Arduino Kit"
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

            <View style={{ gap: 6 }}>
              <Text style={[TYPE.h5, { color: theme.colors.textSecondary }]}>Icon</Text>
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
            </View>

            <View style={{ gap: 8 }}>
              <Text style={[TYPE.h5, { color: theme.colors.textSecondary }]}>Guard mode</Text>
              <OptionCard
                title="Leave-Behind Mode"
                subtitle="Alerts when walking away from a desk"
                icon="walk-outline"
                selected={guardMode === 'leave_behind'}
                onPress={() => setGuardMode('leave_behind')}
              />
              <OptionCard
                title="Nap / Away Mode"
                subtitle="Instant anti-theft alarm on sudden movement"
                icon="shield-outline"
                selected={guardMode === 'nap_away'}
                onPress={() => setGuardMode('nap_away')}
              />
            </View>

            <ActionButton label="Pair this tag" icon="checkmark" onPress={handleAdd} />
          </Card>
        ) : null}

        {!loading && !adding && !tags.length && (
          <Card style={{ alignItems: 'center', gap: 12, paddingVertical: 28 }}>
            <View style={{ flexDirection: 'row', alignItems: 'center', gap: 10 }}>
              {(['laptop-outline', 'pricetag-outline', 'bag-outline'] as const).map((name, i) => (
                <View
                  key={name}
                  style={{
                    padding: i === 1 ? 17 : 12,
                    borderRadius: 20,
                    backgroundColor: i === 1 ? theme.colors.primary : theme.colors.primarySoft,
                  }}
                >
                  <Ionicons name={name} size={i === 1 ? 28 : 20}
                    color={i === 1 ? theme.colors.primaryTextOn : theme.colors.focusRing} />
                </View>
              ))}
            </View>
            <Text style={[TYPE.h3, { color: theme.colors.text }]}>{tr('gear.firstTag')}</Text>
            <Text style={[TYPE.bodyM, { color: theme.colors.textSecondary, textAlign: 'center', maxWidth: 290 }]}>
              {tr('gear.firstTagHelp')}
            </Text>
          </Card>
        )}
        <View style={{ gap: 12 }}>
          {loading && !tags.length && <LoadingSkeleton shape="rows" />}
          {tags.map((tag) => (
            <Pressable
              key={tag.id}
              {...webDataSet({ glass: 'tile' })}
              accessibilityRole="button"
              onPress={() => router.push(`/gear/${tag.id}` as never)}
              style={({ pressed }) => [
                styles.horizontalCard,
                {
                  backgroundColor: theme.colors.surface,
                  borderColor: theme.mode === 'dark' ? theme.colors.border : 'transparent',
                  borderWidth: 1,
                },
                nativePressStyle(pressed),
              ]}
            >
              <View style={[styles.cardMediaTile, { backgroundColor: theme.colors.primarySoft }]}>
                <GearIcon icon={tag.icon} size={22} color={theme.colors.primary} />
              </View>

              <View style={styles.cardBody}>
                <View style={styles.nameRow}>
                  <Text numberOfLines={1} style={[styles.cardTitle, { color: theme.colors.text }]}>
                    {tag.name}
                  </Text>
                  <StatusPill
                    label={tr(`status.${tag.proximityState}`)}
                    variant={proximityVariant(tag.proximityState)}
                  />
                </View>

                <Text numberOfLines={1} style={[styles.meta, { color: theme.colors.textSecondary }]}>
                  {tag.batteryPct}% · {tag.rssiDbm} dBm · {formatRelativeTime(tag.lastSeenAtMs)}
                </Text>

                <View style={styles.modeTagRow}>
                  <Ionicons
                    name={tag.guardMode === 'nap_away' ? 'shield-outline' : 'walk-outline'}
                    size={12}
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

              <Ionicons
                name="chevron-forward"
                size={16}
                color={theme.colors.textMuted}
                style={{ marginRight: 14 }}
              />
            </Pressable>
          ))}
        </View>
      </ScreenScrollView>
    </KeyboardAvoidingView>
  );
}

const styles = StyleSheet.create({
  root: { flex: 1 },
  content: {
    paddingHorizontal: SPACING.md,
    paddingTop: 18,
    paddingBottom: 28,
    gap: 18,
  },
  headerRow: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 12,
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
  horizontalCard: {
    flexDirection: 'row',
    alignItems: 'center',
    borderRadius: RADII.card,
    overflow: 'hidden',
    minHeight: 82,
  },
  cardMediaTile: {
    width: 68,
    alignSelf: 'stretch',
    alignItems: 'center',
    justifyContent: 'center',
  },
  cardBody: {
    flex: 1,
    paddingVertical: 12,
    paddingHorizontal: 14,
    gap: 4,
    minWidth: 0,
  },
  nameRow: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 6,
  },
  cardTitle: {
    fontFamily: FONTS.bold,
    fontSize: 14.5,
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
