import React from 'react';
import { StyleSheet, Text, View } from 'react-native';
import { FONTS, PALETTE, SPACING } from '../src/theme/tokens';
import {
  ActionButton,
  AppHeader,
  Card,
  ScreenScrollView,
  StatusPill,
  useAppTheme,
} from '../src/components/ui';

const SWATCHES = [
  { hex: PALETTE.oceanTeal, name: 'Teal' },
  { hex: PALETTE.steelBlue, name: 'Steel' },
  { hex: PALETTE.butterYellow, name: 'Glow' },
  { hex: PALETTE.warmPeach, name: 'Peach' },
  { hex: PALETTE.amberOrange, name: 'Amber' },
];

export default function DesignSystemScreen() {
  const theme = useAppTheme();

  return (
    <View style={[styles.root, { backgroundColor: theme.colors.canvas }]}>
      <AppHeader showBack />
      <ScreenScrollView bottomSafeArea contentContainerStyle={styles.content}>
        <View style={{ gap: 2 }}>
          <Text style={[styles.kicker, { color: theme.colors.primary }]}>DEVELOPER-FRIENDLY</Text>
          <Text style={[styles.title, { color: theme.colors.text }]}>
            Accessibility & customization
          </Text>
        </View>

        <Card style={{ gap: 12 }}>
          <Text style={[styles.sectionTitle, { color: theme.colors.text }]}>Pabantay palette</Text>
          <View style={styles.swatchRow}>
            {SWATCHES.map((s) => (
              <View key={s.hex} style={styles.swatchCol}>
                <View style={[styles.swatchBox, { backgroundColor: s.hex }]} />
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
          <Text style={[styles.sectionTitle, { color: theme.colors.text }]}>
            Typography hierarchy
          </Text>
          <Text style={[styles.typoDisplay, { color: theme.colors.text }]}>
            Display / Work Sans 800
          </Text>
          <Text style={[styles.typoHeading, { color: theme.colors.text }]}>
            Heading / Work Sans 700
          </Text>
          <Text style={[styles.typoBody, { color: theme.colors.textSecondary }]}>
            Body / Work Sans 400 for crisp late-night readability across coding labs and dorm desks.
          </Text>
          <Text style={[styles.typoMono, { color: theme.colors.primary }]}>
            Mono / JetBrains Mono · $ pabantay run python train.py
          </Text>
        </Card>

        <Card style={{ gap: 10 }}>
          <Text style={[styles.sectionTitle, { color: theme.colors.text }]}>
            Spacing & touch geometry
          </Text>
          <Text style={[styles.typoBody, { color: theme.colors.textSecondary }]}>
            8px spacing rhythm · 15px buttons · 21px cards · minimum 44px touch targets · visible `#FE9E38` focus ring.
          </Text>
          <View style={styles.btnGrid}>
            <ActionButton label="Default" compact style={styles.flexBtn} onPress={() => undefined} />
            <ActionButton
              label="Amber CTA"
              variant="amber"
              compact
              style={styles.flexBtn}
              onPress={() => undefined}
            />
          </View>
        </Card>

        <Card style={{ gap: 10 }}>
          <Text style={[styles.sectionTitle, { color: theme.colors.text }]}>
            Accessible status semantics
          </Text>
          <View style={styles.pillWrap}>
            <StatusPill label="Near" variant="success" />
            <StatusPill label="Drifting" variant="warning" />
            <StatusPill label="Too far" variant="danger" />
            <StatusPill label="Connected" variant="success" />
            <StatusPill label="Disconnected" variant="danger" />
            <StatusPill label="Protected" variant="success" />
            <StatusPill label="Protection off" variant="danger" />
          </View>
          <Text style={[styles.caption, { color: theme.colors.textMuted }]}>
            Icons, dots, and explicit words always accompany color for color-vision accessibility.
          </Text>
        </Card>
      </ScreenScrollView>
    </View>
  );
}

const styles = StyleSheet.create({
  root: { flex: 1 },
  content: {
    padding: SPACING.md,
    gap: 14,
    paddingBottom: 32,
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
  sectionTitle: {
    fontFamily: FONTS.bold,
    fontSize: 14,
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
    gap: 5,
  },
  swatchBox: {
    width: '100%',
    height: 36,
    borderRadius: 10,
  },
  swatchHex: {
    fontFamily: FONTS.mono,
    fontSize: 9,
  },
  typoDisplay: {
    fontFamily: FONTS.extrabold,
    fontSize: 22,
  },
  typoHeading: {
    fontFamily: FONTS.bold,
    fontSize: 16,
  },
  typoBody: {
    fontFamily: FONTS.regular,
    fontSize: 13,
    lineHeight: 19,
  },
  typoMono: {
    fontFamily: FONTS.mono,
    fontSize: 12,
  },
  btnGrid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 10,
  },
  flexBtn: {
    flexGrow: 1,
    flexBasis: '46%',
    minWidth: 132,
  },
  pillWrap: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 8,
  },
  caption: {
    fontFamily: FONTS.regular,
    fontSize: 11,
  },
});
