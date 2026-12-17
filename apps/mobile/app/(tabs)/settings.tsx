import { InstallPrompt } from '../../src/components/InstallPrompt';
import { useJournal } from '../../src/learning/Journal';
import { Image } from 'react-native';
import { useTabReady } from '../../src/components/TabLoading';
import { LoadingSkeleton } from '../../src/components/LoadingSkeleton';
import React from 'react';
import { Pressable, StyleSheet, Switch, Text, View } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { useRouter } from 'expo-router';
import { FONTS, MIN_TOUCH_TARGET, RADII, SPACING, TYPE } from '../../src/theme/tokens';
import { nativePressStyle } from '../../src/theme/responsive';
import {
  ActionButton,
  AppHeader,
  Card,
  HairlineDivider,
  HapticPulseBanner,
  ListRow,
  ScreenScrollView,
  SectionHeader,
  SegmentedControl,
  StatusPill,
  ToastBanner,
  useAppTheme,
  useT,
} from '../../src/components/ui';
import { useAstewristStore } from '../../src/store/useAstewristStore';

export default function SettingsTab() {
  useTabReady();
  const loading = useAstewristStore((s) => s.loadingSnapshot);
  const theme = useAppTheme();
  const tr = useT();
  const router = useRouter();

  const { data: student } = useJournal();
  const original = useAstewristStore((s) => s.profileName);
  const profileName = student.name || original;
  const signedIn = useAstewristStore((s) => Boolean(s.cloudUserId));
  const themeMode = useAstewristStore((s) => s.themeMode);
  const setThemeMode = useAstewristStore((s) => s.setThemeMode);
  const locale = useAstewristStore((s) => s.locale);
  const setLocale = useAstewristStore((s) => s.setLocale);
  const alertOutputMode = useAstewristStore((s) => s.alertOutputMode);
  const needsBand = useAstewristStore(
    (s) => s.alertOutputMode === 'wristband' && s.band.connectionState !== 'connected',
  );
  const toneStyle = useAstewristStore((s) => s.toneStyle);
  const phoneFallbackEnabled = useAstewristStore((s) => s.phoneFallbackEnabled);
  const setPhoneFallbackEnabled = useAstewristStore((s) => s.setPhoneFallbackEnabled);
  const pairing = useAstewristStore((s) => s.loadingPairingCode);
  const cliPairingCode = useAstewristStore((s) => s.cliPairingCode);
  const cliCodeIsLive = useAstewristStore((s) => s.cliCodeIsLive);
  const pairedCliHosts = useAstewristStore((s) => s.pairedCliHosts);
  const regenerateCliPairingCode = useAstewristStore((s) => s.regenerateCliPairingCode);
  const revokeCliHost = useAstewristStore((s) => s.revokeCliHost);
  const demoModeEnabled = useAstewristStore((s) => s.demoModeEnabled);
  const setDemoDrawerOpen = useAstewristStore((s) => s.setDemoDrawerOpen);
  const resetOnboarding = useAstewristStore((s) => s.resetOnboarding);

  const cloudStatus = useAstewristStore((s) => s.cloudStatus);
  const cloudEmail = useAstewristStore((s) => s.cloudEmail);
  const cloudError = useAstewristStore((s) => s.cloudError);
  const realtimeStatus = useAstewristStore((s) => s.realtimeStatus);
  const signOutCloud = useAstewristStore((s) => s.signOutCloud);
  const testCloudJobRoundtrip = useAstewristStore((s) => s.testCloudJobRoundtrip);
  const lastToast = useAstewristStore((s) => s.lastToastMessage);

  return (
    <View style={[styles.root, { backgroundColor: theme.colors.canvas }]}>
      <AppHeader />
      <HapticPulseBanner />

      <ScreenScrollView contentContainerStyle={styles.content}>
        {lastToast ? <ToastBanner message={lastToast} /> : null}
        {cloudError ? <ToastBanner message={cloudError} tone="warning" /> : null}

        <View style={styles.profileHero}>
          {signedIn ? (
            <>
              {loading ? (
                <LoadingSkeleton shape="profile" />
              ) : (
                <>
                  <View style={styles.avatarOuter}>
                    <View style={[styles.avatar, { backgroundColor: theme.colors.primarySoft }]}>
                      {student.photo ? (
                        <Image
                          source={{ uri: student.photo }}
                          style={{ width: 80, height: 80, borderRadius: 26 }}
                        />
                      ) : profileName ? (
                        <Text style={[styles.avatarText, { color: theme.colors.primary }]}>
                          {profileName.slice(0, 2).toUpperCase()}
                        </Text>
                      ) : (
                        <Ionicons name="person-outline" size={32} color={theme.colors.primary} />
                      )}
                    </View>
                    {cloudStatus === 'connected' && (
                      <View
                        style={[
                          styles.avatarBadge,
                          {
                            backgroundColor: theme.colors.success,
                            borderColor: theme.colors.canvas,
                          },
                        ]}
                      >
                        <Ionicons name="cloud-done" size={12} color="#FFFFFF" />
                      </View>
                    )}
                  </View>
                  {!!profileName && (
                    <Text style={[TYPE.h2, { color: theme.colors.text }]}>{profileName}</Text>
                  )}
                  <Text style={[TYPE.bodyS, { color: theme.colors.textSecondary }]}>
                    {cloudEmail}
                  </Text>
                  <StatusPill
                    label={
                      cloudStatus !== 'connected'
                        ? tr('auth.pending')
                        : realtimeStatus === 'SUBSCRIBED'
                          ? 'Realtime Live'
                          : 'Cloud Synced'
                    }
                    variant={cloudStatus === 'connected' ? 'success' : 'neutral'}
                  />
                </>
              )}
              {!!student.course && (
                <Text style={[TYPE.bodyS, { color: theme.colors.textSecondary }]}>
                  {student.course}
                </Text>
              )}
              <ActionButton
                compact
                variant="secondary"
                label="Edit profile"
                onPress={() => router.push('/learning?page=profile')}
              />
              <View style={styles.profileActionRow}>
                <ActionButton
                  label="Test Cloud Webhook"
                  icon="cloud-upload-outline"
                  variant="primary"
                  compact
                  style={styles.flexActionBtn}
                  onPress={() => void testCloudJobRoundtrip()}
                />
                <ActionButton
                  label="Sign out"
                  icon="log-out-outline"
                  variant="secondary"
                  compact
                  onPress={() => void signOutCloud()}
                />
              </View>
            </>
          ) : cloudStatus === 'connecting' ? (
            <LoadingSkeleton shape="profile" />
          ) : (
            <>
              <View style={[styles.guestIcon, { backgroundColor: theme.colors.primarySoft }]}>
                <Ionicons name="person-add-outline" size={28} color={theme.colors.primary} />
              </View>
              <Text style={[TYPE.h2, { color: theme.colors.text }]}>{tr('auth.noProfile')}</Text>
              <Text style={[TYPE.bodyM, styles.guestCopy, { color: theme.colors.textSecondary }]}>
                {tr('auth.signupPrompt')}
              </Text>
              <View style={styles.guestActions}>
                <ActionButton
                  label={tr('auth.signup')}
                  onPress={() => router.push({ pathname: '/login', params: { mode: 'signup' } })}
                />
                <ActionButton
                  label={tr('auth.login')}
                  variant="ghost"
                  onPress={() => router.push('/login')}
                />
              </View>
            </>
          )}
        </View>

        {/* Appearance & Alerts Grouped Section */}
        <View style={{ gap: 8 }}>
          <SectionHeader title="Preferences" />
          <Card style={styles.groupedCard}>
            <ListRow
              title="Navy Dark Mode"
              subtitle="Deep midnight navy theme for late-night coding"
              leading={
                <View style={[styles.rowIcon, { backgroundColor: theme.colors.primarySoft }]}>
                  <Ionicons name="moon-outline" size={17} color={theme.colors.primary} />
                </View>
              }
              trailing={
                <Switch
                  value={themeMode === 'dark'}
                  onValueChange={(val) => setThemeMode(val ? 'dark' : 'light')}
                  trackColor={{ false: theme.colors.borderStrong, true: theme.colors.primary }}
                  thumbColor="#FFFFFF"
                />
              }
            />
            <HairlineDivider inset={48} />
            <ListRow
              title={tr('settings.language')}
              subtitle={locale === 'en' ? 'English' : 'Filipino'}
              leading={
                <View style={[styles.rowIcon, { backgroundColor: theme.colors.primarySoft }]}>
                  <Ionicons name="language-outline" size={17} color={theme.colors.primary} />
                </View>
              }
              trailing={
                <View style={{ width: 108 }}>
                  <SegmentedControl
                    value={locale}
                    onChange={setLocale}
                    options={[
                      { value: 'en', label: 'EN' },
                      { value: 'fil', label: 'FIL' },
                    ]}
                  />
                </View>
              }
            />
            <HairlineDivider inset={48} />
            <ListRow
              title={tr('settings.alertOutput')}
              subtitle={
                alertOutputMode === 'earbuds_tone' || alertOutputMode === 'phone_and_earbuds'
                  ? `${tr(`output.${alertOutputMode}`)} · ${tr(`output.tone.${toneStyle}`)}`
                  : tr(`output.${alertOutputMode}`)
              }
              onPress={() => router.push('/wristband-settings')}
              showChevron
              leading={
                <View style={[styles.rowIcon, { backgroundColor: theme.colors.primarySoft }]}>
                  <Ionicons
                    name={
                      alertOutputMode === 'phone_vibrate'
                        ? 'phone-portrait-outline'
                        : alertOutputMode === 'earbuds_tone' ||
                            alertOutputMode === 'phone_and_earbuds'
                          ? 'headset-outline'
                          : 'watch-outline'
                    }
                    size={17}
                    color={theme.colors.primary}
                  />
                </View>
              }
              trailing={
                <StatusPill
                  label={
                    needsBand ? tr('status.disconnected') : tr(`output.${alertOutputMode}Short`)
                  }
                  variant={
                    needsBand ? 'neutral' : alertOutputMode === 'wristband' ? 'primary' : 'warning'
                  }
                />
              }
            />
            <HairlineDivider inset={48} />
            <ListRow
              title={tr('settings.alertPref')}
              subtitle={tr('settings.alertPrefSub')}
              leading={
                <View style={[styles.rowIcon, { backgroundColor: theme.colors.warmSurface }]}>
                  <Ionicons name="notifications-outline" size={17} color={theme.colors.amber} />
                </View>
              }
              trailing={
                <Switch
                  value={phoneFallbackEnabled}
                  onValueChange={setPhoneFallbackEnabled}
                  trackColor={{ false: theme.colors.borderStrong, true: theme.colors.primary }}
                  thumbColor="#FFFFFF"
                />
              }
            />
          </Card>
        </View>

        {/* Laptop CLI Pairing Card */}
        <View style={{ gap: 8 }}>
          <SectionHeader title={tr('settings.cliPairing')} />
          <Card style={{ gap: 12 }}>
            <View style={styles.rowBetween}>
              <View style={{ flex: 1, gap: 2 }}>
                <Text style={[TYPE.bodyS, { color: theme.colors.textSecondary }]}>
                  {pairing
                    ? tr('auth.pending')
                    : cliCodeIsLive
                      ? 'Live 10-min pairing code backed by Supabase Edge Function'
                      : 'Sign in above for a live code (demo code shown)'}
                </Text>
              </View>
              <Pressable
                accessibilityRole="button"
                disabled={pairing}
                accessibilityLabel="Generate new pairing code"
                hitSlop={4}
                onPress={() => void regenerateCliPairingCode()}
                style={({ pressed }) => [
                  styles.refreshBtn,
                  { backgroundColor: theme.colors.primarySoft },
                  nativePressStyle(pressed),
                ]}
              >
                <Ionicons name="refresh" size={16} color={theme.colors.primary} />
              </Pressable>
            </View>

            <View
              style={[
                styles.codeDisplay,
                {
                  backgroundColor: theme.colors.codeSurface,
                  borderColor: theme.colors.border,
                },
              ]}
            >
              {pairing ? (
                <LoadingSkeleton shape="pairing" />
              ) : (
                <>
                  <View style={styles.rowBetween}>
                    <Text selectable style={[styles.pairCode, { color: theme.colors.focusRing }]}>
                      {cliPairingCode.slice(0, 3)} {cliPairingCode.slice(3)}
                    </Text>
                    <StatusPill
                      label={cliCodeIsLive ? 'Live' : 'Demo'}
                      variant={cliCodeIsLive ? 'success' : 'neutral'}
                    />
                  </View>
                  <Text selectable style={[styles.cliCmd, { color: theme.colors.textSecondary }]}>
                    $ astewrist pair {cliPairingCode} && astewrist run python train.py
                  </Text>
                </>
              )}
            </View>

            {pairedCliHosts.length > 0 ? (
              <View style={{ gap: 6 }}>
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
                        onPress={() => void revokeCliHost(host.id)}
                        style={({ pressed }) => [
                          styles.revokeBtn,
                          { backgroundColor: theme.colors.dangerBg },
                          nativePressStyle(pressed),
                        ]}
                      >
                        <Text style={[styles.revokeText, { color: theme.colors.dangerText }]}>
                          Revoke
                        </Text>
                      </Pressable>
                    </View>
                  </React.Fragment>
                ))}
              </View>
            ) : null}
          </Card>
        </View>

        {/* Devices & System Hairline List (Figma Settings List) */}
        <View style={{ gap: 8 }}>
          <SectionHeader title="Devices & System" />
          <Card style={styles.groupedCard}>
            <ListRow
              title={tr('home.wristbandSettings')}
              subtitle="BLE Band, Phone Vibration, Earbuds Toot, and 6 pattern previews"
              onPress={() => router.push('/wristband-settings')}
              showChevron
              leading={
                <View style={[styles.rowIcon, { backgroundColor: theme.colors.primarySoft }]}>
                  <Ionicons name="watch-outline" size={17} color={theme.colors.primary} />
                </View>
              }
            />
            <HairlineDivider inset={48} />
            <ListRow
              title={tr('settings.accessibility')}
              subtitle="Color tokens, Inter typography, and status semantics"
              onPress={() => router.push('/design-system')}
              showChevron
              leading={
                <View style={[styles.rowIcon, { backgroundColor: theme.colors.primarySoft }]}>
                  <Ionicons name="color-palette-outline" size={17} color={theme.colors.primary} />
                </View>
              }
            />
            <HairlineDivider inset={48} />
            <ListRow
              title={tr('settings.privacy')}
              subtitle={tr('settings.privacySub')}
              leading={
                <View style={[styles.rowIcon, { backgroundColor: theme.colors.surfaceMuted }]}>
                  <Ionicons
                    name="lock-closed-outline"
                    size={17}
                    color={theme.colors.textSecondary}
                  />
                </View>
              }
            />
          </Card>
        </View>

        <View style={{ gap: 8 }}>
          <SectionHeader title="Help & Guides" />
          <Card style={styles.groupedCard}>
            <ListRow
              title="How to use Astewrist"
              subtitle="Step-by-step help with sessions, study tools and gear"
              onPress={() => router.push('/learning?page=tour')}
              showChevron
              leading={
                <View style={[styles.rowIcon, { backgroundColor: theme.colors.primarySoft }]}>
                  <Ionicons name="compass-outline" size={17} color={theme.colors.primary} />
                </View>
              }
            />
            <HairlineDivider inset={48} />
            <ListRow
              title="Replay Onboarding Walkthrough"
              subtitle="Re-visit setup slides, permissions, and tag pairing"
              onPress={() => {
                resetOnboarding();
                router.replace('/(onboarding)/intro');
              }}
              showChevron
              leading={
                <View style={[styles.rowIcon, { backgroundColor: theme.colors.primarySoft }]}>
                  <Ionicons name="sparkles-outline" size={17} color={theme.colors.primary} />
                </View>
              }
            />
            <InstallPrompt settings />
          </Card>
        </View>

        {demoModeEnabled && (
          <Card tone="warm" style={{ gap: 10 }}>
            <Text style={[TYPE.caption, { color: theme.colors.amber }]}>
              {tr('settings.demoKicker')}
            </Text>
            <Text style={[TYPE.h4, { color: theme.colors.text }]}>{tr('settings.demoTitle')}</Text>
            <Text style={[TYPE.bodyS, { color: theme.colors.textSecondary }]}>
              {tr('settings.demoBody')}
            </Text>
            <ActionButton
              label={tr('action.openDemoMode')}
              variant="amber"
              icon="flask-outline"
              onPress={() => setDemoDrawerOpen(true)}
            />
          </Card>
        )}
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
    gap: 20,
  },
  profileHero: {
    alignItems: 'center',
    gap: 6,
    paddingVertical: 6,
  },
  avatarOuter: {
    position: 'relative',
    marginBottom: 6,
  },
  avatar: {
    width: 80,
    height: 80,
    borderRadius: 28,
    alignItems: 'center',
    justifyContent: 'center',
  },
  avatarText: {
    fontFamily: FONTS.extrabold,
    fontSize: 26,
  },
  avatarBadge: {
    position: 'absolute',
    right: -2,
    bottom: -2,
    width: 26,
    height: 26,
    borderRadius: 13,
    borderWidth: 2.5,
    alignItems: 'center',
    justifyContent: 'center',
  },
  guestIcon: {
    width: 64,
    height: 64,
    borderRadius: 22,
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: 6,
  },
  guestCopy: { textAlign: 'center', maxWidth: 300 },
  guestActions: { width: '100%', gap: 4, marginTop: 10 },
  profileActionRow: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 8,
    width: '100%',
    marginTop: 8,
  },
  flexActionBtn: {
    flexGrow: 1,
    minWidth: 160,
  },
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
  rowBetween: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 10,
  },
  refreshBtn: {
    width: MIN_TOUCH_TARGET,
    height: MIN_TOUCH_TARGET,
    borderRadius: 12,
    alignItems: 'center',
    justifyContent: 'center',
    flexShrink: 0,
  },
  codeDisplay: {
    borderRadius: RADII.button,
    borderWidth: 1,
    padding: 14,
    gap: 8,
  },
  pairCode: {
    fontFamily: FONTS.mono,
    fontSize: 22,
    letterSpacing: 3,
  },
  cliCmd: {
    fontFamily: FONTS.mono,
    fontSize: 11,
    lineHeight: 16,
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
});