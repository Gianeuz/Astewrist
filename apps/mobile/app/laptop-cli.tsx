import React, { useState } from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import Ionicons from '@expo/vector-icons/Ionicons';
import { LaptopPairing } from '../src/components/LaptopPairing';
import { FONTS, MIN_TOUCH_TARGET, SPACING, TYPE } from '../src/theme/tokens';
import { nativePressStyle } from '../src/theme/responsive';
import {
  ActionButton,
  AppHeader,
  Card,
  HairlineDivider,
  HapticPulseBanner,
  ScreenScrollView,
  SectionHeader,
  ToastBanner,
  useAppTheme,
  useT,
} from '../src/components/ui';
import { useAstewristStore } from '../src/store/useAstewristStore';

export default function LaptopCliScreen() {
  const theme = useAppTheme();
  const tr = useT();
  const fil = useAstewristStore((s) => s.locale === 'fil');
  const signedIn = useAstewristStore((s) => Boolean(s.cloudUserId));
  const pairedCliHosts = useAstewristStore((s) => s.pairedCliHosts);
  const revokeCliHost = useAstewristStore((s) => s.revokeCliHost);
  const testCloudJobRoundtrip = useAstewristStore((s) => s.testCloudJobRoundtrip);
  const lastToast = useAstewristStore((s) => s.lastToastMessage);
  const cloudError = useAstewristStore((s) => s.cloudError);
  const [pending, setPending] = useState<string | null>(null);
  const run = async (action: string) => {
    if (pending) return;
    setPending(action);
    try {
      if (action === 'test') await testCloudJobRoundtrip();
      else await revokeCliHost(action);
    } finally {
      setPending(null);
    }
  };

  return (
    <View style={[styles.root, { backgroundColor: theme.colors.canvas }]}>
      <AppHeader title={tr('settings.cliPairing')} showBack />
      <HapticPulseBanner />

      <ScreenScrollView bottomSafeArea contentContainerStyle={styles.content}>
        <ToastBanner
          message={
            lastToast && lastToast !== 'Signed in — Supabase Cloud Sync & Realtime active.'
              ? lastToast
              : null
          }
        />
        <ToastBanner message={cloudError || null} tone="warning" />

        <View style={{ gap: 4 }}>
          <Text style={[TYPE.bodyS, { color: theme.colors.textSecondary }]}>
            {tr('settings.cliPairingSub')}
          </Text>
        </View>

        <Card style={{ gap: 12 }}>
          <LaptopPairing />
        </Card>

        {pairedCliHosts.length > 0 ? (
          <View style={{ gap: 8 }}>
            <SectionHeader
              title={
                fil
                  ? `Mga nakakonektang laptop (${pairedCliHosts.length})`
                  : `Paired laptops & servers (${pairedCliHosts.length})`
              }
            />
            <Card style={{ gap: 4 }}>
              <Text style={[TYPE.caption, { color: theme.colors.textMuted }]}>
                PAIRED LAPTOPS / SERVERS ({pairedCliHosts.length})
              </Text>
              {pairedCliHosts.map((host, idx) => (
                <React.Fragment key={host.id}>
                  {idx > 0 ? <HairlineDivider /> : null}
                  <View style={styles.hostRow}>
                    <View style={{ flex: 1, minWidth: 0 }}>
                      <Text numberOfLines={1} style={[TYPE.h4, { color: theme.colors.text }]}>
                        {host.label}
                      </Text>
                      <Text
                        selectable
                        style={[styles.hostPrefix, { color: theme.colors.textMuted }]}
                      >
                        {host.tokenPrefix}...
                      </Text>
                    </View>
                    <Pressable
                      accessibilityRole="button"
                      accessibilityLabel={`Revoke ${host.label}`}
                      disabled={!!pending}
                      onPress={() => void run(host.id)}
                      style={({ pressed }) => [
                        styles.revokeBtn,
                        { backgroundColor: theme.colors.dangerBg },
                        nativePressStyle(pressed),
                      ]}
                    >
                      <Text style={[styles.revokeText, { color: theme.colors.dangerText }]}>
                        {pending === host.id ? tr('auth.pending') : fil ? 'Alisin' : 'Revoke'}
                      </Text>
                    </Pressable>
                  </View>
                </React.Fragment>
              ))}
            </Card>
          </View>
        ) : null}

        {signedIn ? (
          <Card style={{ gap: 10 }}>
            <Text style={[TYPE.h4, { color: theme.colors.text }]}>
              {fil ? 'Subukan ang alerto ng job' : 'Test cloud job alerts'}
            </Text>
            <Text style={[TYPE.bodyS, { color: theme.colors.textSecondary }]}>
              {fil
                ? 'Nagpapadala ng sample na crash ng job sa iyong cloud alerts at activity log.'
                : 'Sends a sample job crash to your cloud alerts and activity log.'}
            </Text>
            <ActionButton
              label="Send test crash event"
              icon="cloud-upload-outline"
              variant="secondary"
              compact
              disabled={!!pending}
              loading={pending === 'test'}
              onPress={() => void run('test')}
            />
          </Card>
        ) : null}

        <Card style={styles.privacyCard}>
          <View style={[styles.privacyIcon, { backgroundColor: theme.colors.surfaceMuted }]}>
            <Ionicons
              name="lock-closed-outline"
              size={18}
              color={theme.colors.textSecondary}
            />
          </View>
          <View style={{ flex: 1, minWidth: 0, gap: 2 }}>
            <Text style={[TYPE.h4, { color: theme.colors.text }]}>
              {tr('settings.privacy')}
            </Text>
            <Text style={[TYPE.bodyS, { color: theme.colors.textSecondary }]}>
              {fil
                ? 'Isang gamit lang ang mga pairing code at nag-e-expire sa loob ng 10 minuto. Puwede mong alisin ang kahit anong nakakonektang laptop dito anumang oras.'
                : 'Pairing codes are single-use and expire in 10 minutes. You can revoke any paired laptop or server here at any time.'}
            </Text>
          </View>
        </Card>
      </ScreenScrollView>
    </View>
  );
}

const styles = StyleSheet.create({
  root: { flex: 1 },
  content: {
    paddingHorizontal: SPACING.md,
    paddingTop: 14,
    paddingBottom: 32,
    gap: 16,
  },
  hostRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    paddingVertical: 8,
  },
  hostPrefix: {
    fontFamily: FONTS.mono,
    fontSize: 11,
  },
  revokeBtn: {
    minHeight: MIN_TOUCH_TARGET,
    paddingHorizontal: 14,
    borderRadius: 10,
    alignItems: 'center',
    justifyContent: 'center',
    flexShrink: 0,
  },
  revokeText: {
    fontFamily: FONTS.bold,
    fontSize: 12,
  },
  privacyCard: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    gap: 12,
  },
  privacyIcon: {
    width: 36,
    height: 36,
    borderRadius: 11,
    alignItems: 'center',
    justifyContent: 'center',
    flexShrink: 0,
  },
});
