import { useState } from 'react';
import { StyleSheet, Text, View } from 'react-native';
import { FONTS, PALETTE, SPACING, TYPE } from '../src/theme/tokens';
import {
  ActionButton,
  AppHeader,
  Card,
  ScreenScrollView,
  SegmentedControl,
  StatusPill,
  useAppTheme,
} from '../src/components/ui';
import { useAstewristStore } from '../src/store/useAstewristStore';

const SWATCHES = [
  { hex: PALETTE.royalBlue, name: 'Royal' },
  { hex: PALETTE.skyBlue, name: 'Sky' },
  { hex: PALETTE.navyDeep, name: 'Navy' },
  { hex: PALETTE.navySurface, name: 'Slate' },
  { hex: PALETTE.amberOrange, name: 'Amber' },
];

export default function DesignSystemScreen() {
  const theme = useAppTheme();
  const [sample, setSample] = useState('');
  const themeMode = useAstewristStore((s) => s.themeMode);
  const setThemeMode = useAstewristStore((s) => s.setThemeMode);

  return (
    <View style={[styles.root, { backgroundColor: theme.colors.canvas }]}>
      <AppHeader title="Design System" showBack />
      <ScreenScrollView bottomSafeArea contentContainerStyle={styles.content}>
        <View style={{ gap: 4 }}>
          <Text style={[TYPE.h1, { color: theme.colors.text }]}>
            Accessibility & tokens
          </Text>
          <Text style={[TYPE.bodyS, { color: theme.colors.textSecondary }]}>
            Clean iOS-inspired flat cards in Light Mode and deep Midnight Navy in Dark Mode.
          </Text>
        </View>

        <Card style={{ gap: 10 }}>
          <Text style={[TYPE.h4, { color: theme.colors.text }]}>Live theme preview</Text>
          <SegmentedControl
            value={themeMode}
            onChange={setThemeMode}
            options={[
              { value: 'light', label: 'Light Mode' },
              { value: 'dark', label: 'Navy Dark Mode' },
            ]}
          />
        </Card>

        <Card style={{ gap: 12 }}>
          <Text style={[TYPE.h4, { color: theme.colors.text }]}>Brand & navy palette</Text>
          <View style={styles.swatchRow}>
            {SWATCHES.map((s) => (
              <View key={s.hex} style={styles.swatchCol}>
                <View
                  style={[
                    styles.swatchBox,
                    { backgroundColor: s.hex, borderColor: theme.colors.border },
                  ]}
                />
                <Text style={[styles.swatchName, { color: theme.colors.text }]}>{s.name}</Text>
                <Text
                  selectable
                  numberOfLines={1}
                  adjustsFontSizeToFit
                  style={[styles.swatchHex, { color: theme.colors.textMuted }]}
                >
                  {s.hex}
                </Text>
              </View>
            ))}
          </View>
        </Card>

        <Card style={{ gap: 8 }}>
          <Text style={[TYPE.h4, { color: theme.colors.text }]}>Typography scale</Text>
          <Text style={[TYPE.h1, { color: theme.colors.text }]}>H1 · Inter ExtraBold 24</Text>
          <Text style={[TYPE.h2, { color: theme.colors.text }]}>H2 · Inter ExtraBold 18</Text>
          <Text style={[TYPE.h4, { color: theme.colors.text }]}>H4 · Inter Bold 14</Text>
          <Text style={[TYPE.bodyM, { color: theme.colors.textSecondary }]}>
            Body M · Inter Regular 14 for calm readability across coding labs and dorm desks.
          </Text>
          <Text style={[styles.typoMono, { color: theme.colors.primary }]}>
            Mono · JetBrains Mono · $ astewrist run python train.py
          </Text>
        </Card>

        <Card style={{ gap: 12 }}>
          <Text style={[TYPE.h4, { color: theme.colors.text }]}>Geometry & actions</Text>
          <Text style={[TYPE.bodyS, { color: theme.colors.textSecondary }]}>
            8px rhythm · 12px buttons & inputs · 16px flat cards · minimum 44px touch targets · Amber reserved for haptic & alert signals.
          </Text>
          <View style={styles.btnGrid}>
            <ActionButton label="Primary" compact style={styles.flexBtn} onPress={() => setSample('Primary')} />
            <ActionButton
              label="Secondary"
              variant="secondary"
              compact
              style={styles.flexBtn}
              onPress={() => setSample('Secondary')}
            />
            <ActionButton
              label="Haptic"
              variant="amber"
              compact
              style={styles.flexBtn}
              onPress={() => setSample('Haptic')}
            />
          </View>
          <Text accessibilityLiveRegion="polite" style={[TYPE.bodyS, { color: theme.colors.textSecondary }]}>
            {sample ? `${sample} preview selected.` : 'Tap a sample to preview its style.'} No alerts are sent.
          </Text>
        </Card>

        <Card style={{ gap: 10 }}>
          <Text style={[TYPE.h4, { color: theme.colors.text }]}>Accessible status semantics</Text>
          <View style={styles.pillWrap}>
            <StatusPill label="Paused" variant="warning" />
            <StatusPill label="Connected" variant="success" />
            <StatusPill label="Disconnected" variant="danger" />
            <StatusPill label="Protected" variant="primary" />
          </View>
          <Text style={[TYPE.bodyS, { color: theme.colors.textMuted }]}>
            Icons, tinted badges, and explicit labels always pair with color for color-vision accessibility.
          </Text>
        </Card>
      </ScreenScrollView>
    </View>
  );
}

const styles = StyleSheet.create({
  root: { flex: 1 },
  content: {
    paddingHorizontal: SPACING.md,
    paddingTop: 18,
    paddingBottom: 32,
    gap: 16,
  },
  swatchRow: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 8,
  },
  swatchCol: {
    flexGrow: 1,
    flexBasis: '17%',
    minWidth: 52,
    alignItems: 'center',
    gap: 4,
  },
  swatchBox: {
    width: '100%',
    height: 40,
    borderRadius: 10,
    borderWidth: 1,
  },
  swatchName: {
    fontFamily: FONTS.semibold,
    fontSize: 10.5,
  },
  swatchHex: {
    fontFamily: FONTS.mono,
    fontSize: 9,
  },
  typoMono: {
    fontFamily: FONTS.mono,
    fontSize: 12,
  },
  btnGrid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 8,
  },
  flexBtn: {
    flexGrow: 1,
    flexBasis: '30%',
    minWidth: 96,
  },
  pillWrap: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 8,
  },
});
