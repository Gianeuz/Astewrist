import { useNavigationTour } from '../../src/components/tour/NavigationTourProvider';
import { InstallPrompt } from '../../src/components/InstallPrompt';
import { SeatmateSettingsSection } from '../../src/components/seatmate/SeatmateSettingsSection';
import { DisclosureArrow, DisclosurePanel } from '../../src/components/Disclosure';
import { useJournalSelector } from '../../src/learning/Journal';
import { StudySyncStatus } from '../../src/learning/StudySyncUI';
import { Image } from 'react-native';
import { useTabReady } from '../../src/components/TabLoading';
import { LoadingSkeleton } from '../../src/components/LoadingSkeleton';
import React, { useState } from 'react';
import { Pressable, StyleSheet, Switch, Text, View } from 'react-native';
import { AppIcon } from '../../src/components/icons';
import { legalCopy } from '../../src/components/legal/legalCopy';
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
  const { replay } = useNavigationTour();
  const loading = useAstewristStore((s) => s.loadingSnapshot);
  const theme = useAppTheme();
  const tr = useT();
  const router = useRouter();
  const [capstoneOpen, setCapstoneOpen] = useState(false);

  const name = useJournalSelector((j) => j.name);
  const photo = useJournalSelector((j) => j.photo);
  const course = useJournalSelector((j) => j.course);
  const original = useAstewristStore((s) => s.profileName);
  const profileName = name || original;
  const configured = useAstewristStore((s) => s.cloudConfigured);
  const signedIn = useAstewristStore((s) => Boolean(s.cloudUserId));
  const themeMode = useAstewristStore((s) => s.themeMode);
  const setThemeMode = useAstewristStore((s) => s.setThemeMode);
  const locale = useAstewristStore((s) => s.locale);
  const setLocale = useAstewristStore((s) => s.setLocale);
  const alertOutputMode = useAstewristStore((s) => s.alertOutputMode);
  const band = useAstewristStore((s) => s.band);
  const physical = useAstewristStore((s) => s.physical);
  const toneStyle = useAstewristStore((s) => s.toneStyle);
  const phoneFallbackEnabled = useAstewristStore((s) => s.phoneFallbackEnabled);
  const setPhoneFallbackEnabled = useAstewristStore((s) => s.setPhoneFallbackEnabled);
  const pairedCliHosts = useAstewristStore((s) => s.pairedCliHosts);
  const demoModeEnabled = useAstewristStore((s) => s.demoModeEnabled);
  const setDemoDrawerOpen = useAstewristStore((s) => s.setDemoDrawerOpen);
  const resetOnboarding = useAstewristStore((s) => s.resetOnboarding);

  const cloudStatus = useAstewristStore((s) => s.cloudStatus);
  const cloudEmail = useAstewristStore((s) => s.cloudEmail);
  const cloudError = useAstewristStore((s) => s.cloudError);
  const realtimeStatus = useAstewristStore((s) => s.realtimeStatus);
  const signOutCloud = useAstewristStore((s) => s.signOutCloud);
  const [signingOut, setSigningOut] = useState(false);
  const [signOutError, setSignOutError] = useState<string | null>(null);
  const signOut = async () => {
    setSigningOut(true);
    setSignOutError(null);
    try {
      await signOutCloud();
      setSignOutError(useAstewristStore.getState().cloudError);
    } finally {
      setSigningOut(false);
    }
  };
  const lastToast = useAstewristStore((s) => s.lastToastMessage);

  const bandConnected = band.connectionState === 'connected';
  const alertSubtitle =
    alertOutputMode === 'wristband'
      ? bandConnected
        ? `${physical ? band.name : tr('home.simulatedBand')}${band.batteryPct != null ? ` · ${band.batteryPct}%` : ''}`
        : tr('output.wristband')
      : alertOutputMode === 'earbuds_tone' || alertOutputMode === 'phone_and_earbuds'
        ? `${tr(`output.${alertOutputMode}`)} · ${tr(`output.tone.${toneStyle}`)}`
        : tr(`output.${alertOutputMode}`);

  const cliSubtitle =
    pairedCliHosts.length > 0
      ? `${pairedCliHosts.length} ${tr('settings.laptopPaired')}`
      : tr('settings.laptopNone');

  return (
    <View style={[styles.root, { backgroundColor: theme.colors.canvas }]}>
      <AppHeader title={tr('tabs.settings')} />
      <HapticPulseBanner />

      <ScreenScrollView tabScreen contentContainerStyle={styles.content}>
        <ToastBanner
          message={
            lastToast && lastToast !== 'Signed in — Supabase Cloud Sync & Realtime active.'
              ? lastToast
              : null
          }
        />
        <ToastBanner message={cloudError === signOutError ? null : cloudError} tone="warning" />

        <View style={[styles.profileHero, signedIn && styles.signedInProfile]}>
          {(signedIn ? loading : cloudStatus === 'connecting') ? (
            <LoadingSkeleton shape="settingsProfile" />
          ) : signedIn ? (
            <>
              <View style={[styles.avatar, { backgroundColor: theme.colors.primarySoft }]}>
                {photo ? (
                  <Image source={{ uri: photo }} style={styles.profilePhoto} />
                ) : profileName ? (
                  <Text style={[styles.avatarText, { color: theme.colors.primary }]}>
                    {profileName.slice(0, 2).toUpperCase()}
                  </Text>
                ) : (
                  <AppIcon name="person-outline" size={40} color={theme.colors.primary} />
                )}
              </View>
              <View style={styles.profileDetails}>
                {!!profileName && (
                  <Text style={[TYPE.h2, styles.profileLine, { color: theme.colors.text }]}>
                    {profileName}
                  </Text>
                )}
                {!!cloudEmail && (
                  <Text style={[TYPE.bodyM, styles.profileLine, { color: theme.colors.textSecondary }]}>
                    {cloudEmail}
                  </Text>
                )}
                {!!course && (
                  <Text style={[TYPE.bodyS, styles.profileLine, { color: theme.colors.textSecondary }]}>
                    {course}
                  </Text>
                )}
              </View>
              <View style={styles.profileActions}>
                <ActionButton
                  compact
                  variant="secondary"
                  style={styles.editProfile}
                  label={locale === 'fil' ? 'I-edit ang profile' : 'Edit profile'}
                  onPress={() => router.push('/learning?page=profile')}
                />
                <View>
                  <StatusPill
                    label={
                      cloudStatus !== 'connected'
                        ? tr('auth.pending')
                        : realtimeStatus === 'SUBSCRIBED'
                          ? locale === 'fil'
                            ? 'Live na mga aktibidad'
                            : 'Live activity updates'
                          : locale === 'fil'
                            ? 'Naka-sign in'
                            : 'Signed in'
                    }
                    variant={cloudStatus === 'connected' ? 'success' : 'neutral'}
                  />
                </View>
              </View>
            </>
          ) : (
            <>
              <View style={[styles.guestIcon, { backgroundColor: theme.colors.primarySoft }]}>
                <AppIcon name="person-add-outline" size={28} color={theme.colors.primary} />
              </View>
              <Text style={[TYPE.h2, { color: theme.colors.text }]}>{tr('auth.noProfile')}</Text>
              <Text style={[TYPE.bodyM, styles.guestCopy, { color: theme.colors.textSecondary }]}>
                {tr(configured ? 'auth.signupPrompt' : 'auth.unavailable')}
              </Text>
              {configured && (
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
              )}
            </>
          )}
        </View>

        {/* Preferences Section */}
        <View style={{ gap: 8 }}>
          <SectionHeader title={tr('settings.preferences')} />
          <Card style={styles.groupedCard}>
            <ListRow
              title={tr('settings.darkModeTitle')}
              subtitle={tr('settings.darkModeDesc')}
              leading={
                <View style={[styles.rowIcon, { backgroundColor: theme.colors.primarySoft }]}>
                  <AppIcon name="moon-outline" size={17} color={theme.colors.primary} />
                </View>
              }
              trailing={
                <Switch
                  accessibilityLabel={tr('settings.darkModeTitle')}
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
                  <AppIcon name="language-outline" size={17} color={theme.colors.primary} />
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
          </Card>
        </View>

        <SeatmateSettingsSection />

        {/* Alerts & Devices Section */}
        <View style={{ gap: 8 }}>
          <SectionHeader title={tr('settings.alertsDevices')} />
          <Card style={styles.groupedCard}>
            <ListRow
              title={tr('home.wristbandSettings')}
              subtitle={alertSubtitle}
              onPress={() => router.push('/wristband-settings')}
              showChevron
              leading={
                <View style={[styles.rowIcon, { backgroundColor: theme.colors.primarySoft }]}>
                  <AppIcon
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
                    alertOutputMode === 'wristband'
                      ? bandConnected
                        ? tr('status.connected')
                        : tr('status.disconnected')
                      : tr('output.activeTag')
                  }
                  variant={
                    alertOutputMode === 'wristband'
                      ? bandConnected
                        ? 'success'
                        : 'danger'
                      : 'success'
                  }
                />
              }
            />
            <HairlineDivider inset={48} />
            <ListRow
              title={tr('settings.alertPref')}
              subtitle={tr('settings.alertPrefSub')}
              leading={
                <View style={[styles.rowIcon, { backgroundColor: theme.colors.primarySoft }]}>
                  <AppIcon name="notifications-outline" size={17} color={theme.colors.primary} />
                </View>
              }
              trailing={
                <Switch
                  accessibilityLabel={tr('settings.alertPref')}
                  value={phoneFallbackEnabled}
                  onValueChange={setPhoneFallbackEnabled}
                  trackColor={{ false: theme.colors.borderStrong, true: theme.colors.primary }}
                  thumbColor="#FFFFFF"
                />
              }
            />
            <HairlineDivider inset={48} />
            <ListRow
              title={tr('settings.cliPairing')}
              subtitle={cliSubtitle}
              onPress={() => router.push('/laptop-cli')}
              showChevron
              leading={
                <View style={[styles.rowIcon, { backgroundColor: theme.colors.primarySoft }]}>
                  <AppIcon name="terminal-outline" size={17} color={theme.colors.primary} />
                </View>
              }
            />
          </Card>
        </View>

        {/* Help & Guides Section */}
        <View style={{ gap: 8 }}>
          <SectionHeader title={tr('settings.helpGuides')} />
          <Card style={styles.groupedCard}>
            <ListRow
              title={tr('tour.replay')}
              subtitle={tr(replay ? 'tour.replayHint' : 'tour.alertPending')}
              onPress={replay}
              showChevron={!!replay}
              leading={
                <View style={[styles.rowIcon, { backgroundColor: theme.colors.primarySoft }]}>
                  <AppIcon name="navigate-outline" size={17} color={theme.colors.primary} />
                </View>
              }
            />
            <HairlineDivider inset={48} />
            <ListRow
              title={locale === 'fil' ? 'Paano gamitin ang Astewrist' : 'How to use Astewrist'}
              subtitle={
                locale === 'fil'
                  ? 'Gabay sa mga session, study tools, at alerto'
                  : 'Step-by-step help with sessions, study tools and alerts'
              }
              onPress={() => router.push('/learning?page=tour')}
              showChevron
              leading={
                <View style={[styles.rowIcon, { backgroundColor: theme.colors.primarySoft }]}>
                  <AppIcon name="compass-outline" size={17} color={theme.colors.primary} />
                </View>
              }
            />
            <HairlineDivider inset={48} />
            <ListRow
              title={
                locale === 'fil' ? 'Ulitin ang Onboarding' : 'Replay Onboarding Walkthrough'
              }
              subtitle={
                locale === 'fil'
                  ? 'Balikan ang mga slide, permiso, at alert setup'
                  : 'Re-visit setup slides, permissions, and alert setup'
              }
              onPress={() => {
                resetOnboarding();
                router.replace('/(onboarding)/intro');
              }}
              showChevron
              leading={
                <View style={[styles.rowIcon, { backgroundColor: theme.colors.primarySoft }]}>
                  <AppIcon name="sparkles-outline" size={17} color={theme.colors.primary} />
                </View>
              }
            />
            {(['terms', 'privacy'] as const).map((page) => (
              <React.Fragment key={page}>
                <HairlineDivider inset={48} />
                <ListRow
                  title={legalCopy[locale][page].title}
                  onPress={() => router.push(page === 'terms' ? '/terms' : '/privacy')}
                  showChevron
                  leading={
                    <View style={[styles.rowIcon, { backgroundColor: theme.colors.primarySoft }]}>
                      <AppIcon
                        name={page === 'terms' ? 'document-text-outline' : 'shield-checkmark-outline'}
                        size={17}
                        color={theme.colors.primary}
                      />
                    </View>
                  }
                />
              </React.Fragment>
            ))}
            <InstallPrompt settings />
          </Card>
        </View>

        {/* Collapsible Capstone & Developer Tools */}
        <Card style={styles.groupedCard}>
          <Pressable
            accessibilityRole="button"
            accessibilityLabel={tr('settings.capstoneTools')}
            accessibilityState={{ expanded: capstoneOpen }}
            aria-expanded={capstoneOpen}
            onPress={() => setCapstoneOpen((open) => !open)}
            style={({ pressed }) => [
              styles.disclosureHeader,
              pressed && { backgroundColor: theme.colors.surfaceMuted },
              nativePressStyle(pressed),
            ]}
          >
            <View style={[styles.rowIcon, { backgroundColor: theme.colors.primarySoft }]}>
              <AppIcon name="construct-outline" size={17} color={theme.colors.primary} />
            </View>
            <View style={{ flex: 1, minWidth: 0, gap: 2 }}>
              <Text style={[styles.disclosureTitle, { color: theme.colors.text }]}>
                {tr('settings.capstoneTools')}
              </Text>
              <Text style={[styles.disclosureSub, { color: theme.colors.textSecondary }]}>
                {demoModeEnabled
                  ? locale === 'fil'
                    ? 'Demo Mode at Design System'
                    : 'Demo Mode & Design System'
                  : tr('settings.accessibility')}
              </Text>
            </View>
            <DisclosureArrow expanded={capstoneOpen} size={18} color={theme.colors.textMuted} />
          </Pressable>

          <DisclosurePanel expanded={capstoneOpen}>
            <View style={{ paddingBottom: 10 }}>
              <HairlineDivider inset={48} />
              <ListRow
                title={tr('settings.accessibility')}
                subtitle={
                  locale === 'fil'
                    ? 'Mga kulay, Inter typography, at status semantics'
                    : 'Color tokens, Inter typography, and status semantics'
                }
                onPress={() => router.push('/design-system')}
                showChevron
                leading={
                  <View style={[styles.rowIcon, { backgroundColor: theme.colors.primarySoft }]}>
                    <AppIcon name="color-palette-outline" size={17} color={theme.colors.primary} />
                  </View>
                }
              />
              {demoModeEnabled && (
                <>
                  <HairlineDivider />
                  <View
                    style={[
                      styles.demoBox,
                      {
                        backgroundColor: theme.colors.warmSurface,
                        borderColor: theme.colors.warmBorder,
                      },
                    ]}
                  >
                    <Text style={[TYPE.caption, { color: theme.colors.amber }]}>
                      {tr('settings.demoKicker')}
                    </Text>
                    <Text style={[TYPE.h4, { color: theme.colors.text }]}>
                      {tr('settings.demoTitle')}
                    </Text>
                    <Text style={[TYPE.bodyS, { color: theme.colors.textSecondary }]}>
                      {tr('settings.demoBody')}
                    </Text>
                    <ActionButton
                      label={tr('action.openDemoMode')}
                      variant="amber"
                      icon="flask-outline"
                      compact
                      onPress={() => setDemoDrawerOpen(true)}
                    />
                  </View>
                </>
              )}
            </View>
          </DisclosurePanel>
        </Card>

        {signedIn && <StudySyncStatus />}

        {signedIn && (
          <View style={{ marginTop: SPACING.sm }}>
            <ToastBanner message={cloudError === signOutError ? signOutError : null} tone="warning" />
            <ActionButton
              label={locale === 'fil' ? 'Mag-sign out' : 'Sign out'}
              icon="log-out-outline"
              variant="secondary"
              loading={signingOut}
              onPress={signOut}
            />
          </View>
        )}

        <View style={{ gap: 4 }}>
          <Text selectable style={[TYPE.bodyS, { color: theme.colors.textSecondary, textAlign: 'center' }]}>
            {legalCopy[locale].credit}
          </Text>
          <Text selectable style={[TYPE.caption, { color: theme.colors.textSecondary, textAlign: 'center' }]}>
            {legalCopy[locale].copyright}
          </Text>
        </View>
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
  profileHero: {
    alignItems: 'center',
    gap: 6,
    paddingVertical: 4,
  },
  signedInProfile: { gap: 12, paddingVertical: 8 },
  profileDetails: { width: '100%', gap: 4 },
  profileLine: { textAlign: 'center' },
  profileActions: { alignItems: 'center', gap: 8 },
  editProfile: { minWidth: 136 },
  profilePhoto: { width: '100%', height: '100%' },
  avatar: {
    width: 96,
    height: 96,
    borderRadius: 32,
    overflow: 'hidden',
    alignItems: 'center',
    justifyContent: 'center',
  },
  avatarText: {
    fontFamily: FONTS.extrabold,
    fontSize: 30,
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
  disclosureHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    paddingVertical: 13,
    paddingHorizontal: 2,
    minHeight: MIN_TOUCH_TARGET + 8,
    borderRadius: RADII.sm,
  },
  disclosureTitle: {
    fontFamily: FONTS.semibold,
    fontSize: 14,
    lineHeight: 19,
  },
  disclosureSub: {
    fontFamily: FONTS.regular,
    fontSize: 12,
    lineHeight: 16,
  },
  demoBox: {
    marginTop: 10,
    padding: 14,
    borderRadius: RADII.button,
    borderWidth: 1,
    gap: 8,
  },
});
