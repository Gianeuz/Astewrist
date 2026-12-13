import React, { useRef, useState } from 'react';
import {
  KeyboardAvoidingView,
  Platform,
  Pressable,
  StyleSheet,
  Switch,
  Text,
  TextInput,
  View,
} from 'react-native';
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
import { usePabantayStore } from '../../src/store/usePabantayStore';

export default function SettingsTab() {
  const theme = useAppTheme();
  const tr = useT();
  const router = useRouter();

  const profileName = usePabantayStore((s) => s.profileName);
  const studentCourse = usePabantayStore((s) => s.studentCourse);
  const themeMode = usePabantayStore((s) => s.themeMode);
  const setThemeMode = usePabantayStore((s) => s.setThemeMode);
  const locale = usePabantayStore((s) => s.locale);
  const setLocale = usePabantayStore((s) => s.setLocale);
  const alertOutputMode = usePabantayStore((s) => s.alertOutputMode);
  const toneStyle = usePabantayStore((s) => s.toneStyle);
  const phoneFallbackEnabled = usePabantayStore((s) => s.phoneFallbackEnabled);
  const setPhoneFallbackEnabled = usePabantayStore((s) => s.setPhoneFallbackEnabled);
  const cliPairingCode = usePabantayStore((s) => s.cliPairingCode);
  const cliCodeIsLive = usePabantayStore((s) => s.cliCodeIsLive);
  const pairedCliHosts = usePabantayStore((s) => s.pairedCliHosts);
  const regenerateCliPairingCode = usePabantayStore((s) => s.regenerateCliPairingCode);
  const revokeCliHost = usePabantayStore((s) => s.revokeCliHost);
  const setDemoDrawerOpen = usePabantayStore((s) => s.setDemoDrawerOpen);
  const resetOnboarding = usePabantayStore((s) => s.resetOnboarding);

  const cloudStatus = usePabantayStore((s) => s.cloudStatus);
  const cloudEmail = usePabantayStore((s) => s.cloudEmail);
  const cloudError = usePabantayStore((s) => s.cloudError);
  const realtimeStatus = usePabantayStore((s) => s.realtimeStatus);
  const signInCloud = usePabantayStore((s) => s.signInCloud);
  const signUpCloud = usePabantayStore((s) => s.signUpCloud);
  const signOutCloud = usePabantayStore((s) => s.signOutCloud);
  const testCloudJobRoundtrip = usePabantayStore((s) => s.testCloudJobRoundtrip);
  const lastToast = usePabantayStore((s) => s.lastToastMessage);

  const [authExpanded, setAuthExpanded] = useState(false);
  const [authMode, setAuthMode] = useState<'signin' | 'signup'>('signin');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const passwordInputRef = useRef<React.ComponentRef<typeof TextInput>>(null);

  const handleAuthSubmit = async () => {
    if (!email.trim() || password.length < 6) return;
    if (authMode === 'signup') {
      await signUpCloud(email, password, profileName);
    } else {
      await signInCloud(email, password);
    }
    setPassword('');
    setAuthExpanded(false);
  };

  return (
    <KeyboardAvoidingView
      style={[styles.root, { backgroundColor: theme.colors.canvas }]}
      behavior={Platform.OS === 'ios' ? 'padding' : undefined}
    >
      <AppHeader />
      <HapticPulseBanner />

      <ScreenScrollView contentContainerStyle={styles.content}>
        {lastToast ? <ToastBanner message={lastToast} /> : null}
        {cloudError ? <ToastBanner message={cloudError} tone="warning" /> : null}

        {/* Centered Profile Hero (Figma Settings 272:9101 pattern) */}
        <View style={styles.profileHero}>
          <View style={styles.avatarOuter}>
            <View style={[styles.avatar, { backgroundColor: theme.colors.primarySoft }]}>
              <Text style={[styles.avatarText, { color: theme.colors.primary }]}>
                {profileName.slice(0, 2).toUpperCase()}
              </Text>
            </View>
            <View
              style={[
                styles.avatarBadge,
                {
                  backgroundColor:
                    cloudStatus === 'connected' ? theme.colors.success : theme.colors.primary,
                  borderColor: theme.colors.canvas,
                },
              ]}
            >
              <Ionicons
                name={cloudStatus === 'connected' ? 'cloud-done' : 'person'}
                size={12}
                color="#FFFFFF"
              />
            </View>
          </View>

          <Text style={[TYPE.h2, { color: theme.colors.text }]}>{profileName}</Text>
          <Text style={[TYPE.bodyS, { color: theme.colors.textSecondary }]}>
            {cloudEmail ?? studentCourse}
          </Text>

          <View style={styles.profilePillRow}>
            <StatusPill
              label={
                cloudStatus === 'connected'
                  ? realtimeStatus === 'SUBSCRIBED'
                    ? 'Realtime Live'
                    : 'Cloud Synced'
                  : cloudStatus === 'connecting'
                    ? 'Connecting...'
                    : 'Local Demo'
              }
              variant={
                cloudStatus === 'connected'
                  ? 'success'
                  : cloudStatus === 'connecting'
                    ? 'warning'
                    : 'neutral'
              }
            />
          </View>

          {cloudStatus === 'connected' ? (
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
          ) : (
            <View style={{ width: '100%', gap: 12, marginTop: 4 }}>
              <ActionButton
                label={authExpanded ? 'Hide Cloud Sign-In' : 'Sign in for Supabase Cloud Sync'}
                icon="cloud-outline"
                variant="secondary"
                compact
                onPress={() => setAuthExpanded((v) => !v)}
              />

              {authExpanded ? (
                <Card outlined style={{ gap: 12 }}>
                  <SegmentedControl
                    value={authMode}
                    onChange={setAuthMode}
                    options={[
                      { value: 'signin', label: 'Sign In' },
                      { value: 'signup', label: 'Create Account' },
                    ]}
                  />
                  <TextInput
                    value={email}
                    onChangeText={setEmail}
                    autoCapitalize="none"
                    autoCorrect={false}
                    autoComplete="email"
                    textContentType="emailAddress"
                    keyboardType="email-address"
                    returnKeyType="next"
                    onSubmitEditing={() => passwordInputRef.current?.focus()}
                    placeholder="student@university.edu"
                    placeholderTextColor={theme.colors.textMuted}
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
                  <TextInput
                    ref={passwordInputRef}
                    value={password}
                    onChangeText={setPassword}
                    secureTextEntry
                    autoCapitalize="none"
                    autoCorrect={false}
                    autoComplete={authMode === 'signup' ? 'new-password' : 'current-password'}
                    textContentType={authMode === 'signup' ? 'newPassword' : 'password'}
                    returnKeyType="done"
                    onSubmitEditing={() => void handleAuthSubmit()}
                    placeholder="Password (min 6 characters)"
                    placeholderTextColor={theme.colors.textMuted}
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
                  <ActionButton
                    label={authMode === 'signup' ? 'Create Pabantay Account' : 'Connect Cloud Sync'}
                    icon="checkmark"
                    disabled={!email.trim() || password.length < 6 || cloudStatus === 'connecting'}
                    onPress={() => void handleAuthSubmit()}
                  />
                </Card>
              ) : null}
            </View>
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
                  label={tr(`output.${alertOutputMode}Short`)}
                  variant={alertOutputMode === 'wristband' ? 'primary' : 'warning'}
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
                  {cliCodeIsLive
                    ? 'Live 10-min pairing code backed by Supabase Edge Function'
                    : 'Sign in above for a live code (demo code shown)'}
                </Text>
              </View>
              <Pressable
                accessibilityRole="button"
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
                  backgroundColor: theme.mode === 'dark' ? '#080F1E' : '#0F1A33',
                  borderColor: theme.colors.border,
                },
              ]}
            >
              <View style={styles.rowBetween}>
                <Text selectable style={styles.pairCode}>
                  {cliPairingCode.slice(0, 3)} {cliPairingCode.slice(3)}
                </Text>
                <StatusPill
                  label={cliCodeIsLive ? 'Live' : 'Demo'}
                  variant={cliCodeIsLive ? 'success' : 'neutral'}
                />
              </View>
              <Text selectable style={styles.cliCmd}>
                $ pabantay pair {cliPairingCode} && pabantay run python train.py
              </Text>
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
                        <Text selectable style={[styles.hostPrefix, { color: theme.colors.textMuted }]}>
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
            <HairlineDivider inset={48} />
            <ListRow
              title={tr('settings.privacy')}
              subtitle={tr('settings.privacySub')}
              leading={
                <View style={[styles.rowIcon, { backgroundColor: theme.colors.surfaceMuted }]}>
                  <Ionicons name="lock-closed-outline" size={17} color={theme.colors.textSecondary} />
                </View>
              }
            />
          </Card>
        </View>

        {/* Pitch / Capstone Demo Deck Card */}
        <Card tone="warm" style={{ gap: 10 }}>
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
            onPress={() => setDemoDrawerOpen(true)}
          />
        </Card>
      </ScreenScrollView>
    </KeyboardAvoidingView>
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
  profilePillRow: {
    marginTop: 2,
  },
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
    color: '#6FBAFF',
    fontFamily: FONTS.mono,
    fontSize: 22,
    letterSpacing: 3,
  },
  cliCmd: {
    color: '#A8B9DC',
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
