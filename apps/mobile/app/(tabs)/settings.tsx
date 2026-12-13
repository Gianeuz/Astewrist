import React, { useState } from 'react';
import {
  Pressable,
  ScrollView,
  StyleSheet,
  Switch,
  Text,
  TextInput,
  View,
} from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { useRouter } from 'expo-router';
import { FONTS, RADII, SPACING } from '../../src/theme/tokens';
import {
  ActionButton,
  AppHeader,
  Card,
  HapticPulseBanner,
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
  const phoneFallbackEnabled = usePabantayStore((s) => s.phoneFallbackEnabled);
  const setPhoneFallbackEnabled = usePabantayStore((s) => s.setPhoneFallbackEnabled);
  const cliPairingCode = usePabantayStore((s) => s.cliPairingCode);
  const cliCodeIsLive = usePabantayStore((s) => s.cliCodeIsLive);
  const pairedCliHosts = usePabantayStore((s) => s.pairedCliHosts);
  const regenerateCliPairingCode = usePabantayStore((s) => s.regenerateCliPairingCode);
  const revokeCliHost = usePabantayStore((s) => s.revokeCliHost);
  const setDemoDrawerOpen = usePabantayStore((s) => s.setDemoDrawerOpen);
  const resetOnboarding = usePabantayStore((s) => s.resetOnboarding);

  // Supabase Cloud Auth & Realtime state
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
    <View style={[styles.root, { backgroundColor: theme.colors.canvas }]}>
      <AppHeader />
      <HapticPulseBanner />

      <ScrollView contentContainerStyle={styles.content} showsVerticalScrollIndicator={false}>
        <View style={{ gap: 2 }}>
          <Text style={[styles.kicker, { color: theme.colors.primary }]}>
            {tr('settings.kicker')}
          </Text>
          <Text style={[styles.title, { color: theme.colors.text }]}>
            {tr('settings.title')}
          </Text>
        </View>

        {lastToast ? <ToastBanner message={lastToast} /> : null}
        {cloudError ? <ToastBanner message={cloudError} tone="warning" /> : null}

        {/* Student Profile + Supabase Cloud Sync */}
        <Card style={{ gap: 12 }}>
          <View style={styles.rowCard}>
            <View style={[styles.avatar, { backgroundColor: theme.colors.primarySoft }]}>
              <Text style={[styles.avatarText, { color: theme.colors.primary }]}>
                {profileName.slice(0, 2).toUpperCase()}
              </Text>
            </View>
            <View style={{ flex: 1 }}>
              <Text style={[styles.rowTitle, { color: theme.colors.text }]}>{profileName}</Text>
              <Text style={[styles.rowSub, { color: theme.colors.textSecondary }]}>
                {cloudEmail ?? studentCourse}
              </Text>
            </View>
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
            <View style={styles.rowWrap}>
              <ActionButton
                label="Test Cloud Webhook"
                icon="cloud-upload-outline"
                variant="primary"
                compact
                style={{ flex: 1 }}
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
            <>
              <ActionButton
                label={authExpanded ? 'Hide Cloud Sign-In' : 'Sign in for Supabase Cloud Sync'}
                icon="cloud-outline"
                variant="secondary"
                compact
                onPress={() => setAuthExpanded((v) => !v)}
              />
              {authExpanded ? (
                <View style={{ gap: 10 }}>
                  <View style={styles.rowWrap}>
                    <Pressable
                      onPress={() => setAuthMode('signin')}
                      style={[
                        styles.modeToggleBtn,
                        {
                          backgroundColor:
                            authMode === 'signin'
                              ? theme.colors.primary
                              : theme.colors.surfaceMuted,
                        },
                      ]}
                    >
                      <Text
                        style={[
                          styles.langText,
                          { color: authMode === 'signin' ? '#FFFFFF' : theme.colors.textSecondary },
                        ]}
                      >
                        Sign In
                      </Text>
                    </Pressable>
                    <Pressable
                      onPress={() => setAuthMode('signup')}
                      style={[
                        styles.modeToggleBtn,
                        {
                          backgroundColor:
                            authMode === 'signup'
                              ? theme.colors.primary
                              : theme.colors.surfaceMuted,
                        },
                      ]}
                    >
                      <Text
                        style={[
                          styles.langText,
                          { color: authMode === 'signup' ? '#FFFFFF' : theme.colors.textSecondary },
                        ]}
                      >
                        Create Account
                      </Text>
                    </Pressable>
                  </View>

                  <TextInput
                    value={email}
                    onChangeText={setEmail}
                    autoCapitalize="none"
                    keyboardType="email-address"
                    placeholder="student@university.edu"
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
                  <TextInput
                    value={password}
                    onChangeText={setPassword}
                    secureTextEntry
                    placeholder="Password (min 6 characters)"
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
                  <ActionButton
                    label={authMode === 'signup' ? 'Create Pabantay Account' : 'Connect Cloud Sync'}
                    icon="checkmark-circle-outline"
                    disabled={!email.trim() || password.length < 6 || cloudStatus === 'connecting'}
                    onPress={() => void handleAuthSubmit()}
                  />
                </View>
              ) : null}
            </>
          )}
        </Card>

        {/* Alert Preference */}
        <Card style={styles.rowCard}>
          <View style={{ flex: 1, gap: 2 }}>
            <Text style={[styles.rowTitle, { color: theme.colors.text }]}>
              {tr('settings.alertPref')}
            </Text>
            <Text style={[styles.rowSub, { color: theme.colors.textSecondary }]}>
              {tr('settings.alertPrefSub')}
            </Text>
          </View>
          <Switch
            value={phoneFallbackEnabled}
            onValueChange={setPhoneFallbackEnabled}
            trackColor={{ false: theme.colors.borderStrong, true: theme.colors.primary }}
            thumbColor="#FFFFFF"
          />
        </Card>

        {/* High-Contrast Dark Mode */}
        <Card style={styles.rowCard}>
          <View style={{ flex: 1, gap: 2 }}>
            <Text style={[styles.rowTitle, { color: theme.colors.text }]}>
              {tr('settings.darkMode')}
            </Text>
            <Text style={[styles.rowSub, { color: theme.colors.textSecondary }]}>
              {tr('settings.darkModeSub')}
            </Text>
          </View>
          <Switch
            value={themeMode === 'dark'}
            onValueChange={(val) => setThemeMode(val ? 'dark' : 'light')}
            trackColor={{ false: theme.colors.borderStrong, true: theme.colors.primary }}
            thumbColor="#FFFFFF"
          />
        </Card>

        {/* Language Toggle EN / FIL */}
        <Card style={styles.rowCard}>
          <View style={{ flex: 1, gap: 2 }}>
            <Text style={[styles.rowTitle, { color: theme.colors.text }]}>
              {tr('settings.language')}
            </Text>
            <Text style={[styles.rowSub, { color: theme.colors.textSecondary }]}>
              {locale === 'en' ? 'English' : 'Filipino'}
            </Text>
          </View>
          <View style={styles.langRow}>
            {(['en', 'fil'] as const).map((code) => {
              const active = locale === code;
              return (
                <Pressable
                  key={code}
                  accessibilityRole="button"
                  onPress={() => setLocale(code)}
                  style={[
                    styles.langPill,
                    {
                      backgroundColor: active ? theme.colors.primary : theme.colors.surfaceMuted,
                      borderColor: active ? theme.colors.primary : theme.colors.border,
                    },
                  ]}
                >
                  <Text
                    style={[
                      styles.langText,
                      { color: active ? '#FFFFFF' : theme.colors.textSecondary },
                    ]}
                  >
                    {code.toUpperCase()}
                  </Text>
                </Pressable>
              );
            })}
          </View>
        </Card>

        {/* Connect Laptop CLI (Wired to pabantay-cli-pair Edge Function!) */}
        <Card style={{ gap: 10 }}>
          <View style={styles.rowBetween}>
            <View style={{ flex: 1 }}>
              <Text style={[styles.rowTitle, { color: theme.colors.text }]}>
                {tr('settings.cliPairing')}
              </Text>
              <Text style={[styles.rowSub, { color: theme.colors.textSecondary }]}>
                {cliCodeIsLive
                  ? 'Live 10-min code backed by Supabase Edge Function'
                  : 'Sign in above for a live code (demo code shown)'}
              </Text>
            </View>
            <Pressable
              accessibilityRole="button"
              accessibilityLabel="Generate new pairing code"
              onPress={() => void regenerateCliPairingCode()}
              style={[styles.refreshBtn, { backgroundColor: theme.colors.surfaceMuted }]}
            >
              <Ionicons name="refresh" size={16} color={theme.colors.primary} />
            </Pressable>
          </View>

          <View
            style={[
              styles.codeDisplay,
              { backgroundColor: theme.colors.surfaceMuted, borderColor: theme.colors.border },
            ]}
          >
            <View style={styles.rowBetween}>
              <Text style={[styles.pairCode, { color: theme.colors.primary }]}>
                {cliPairingCode.slice(0, 3)} {cliPairingCode.slice(3)}
              </Text>
              <StatusPill
                label={cliCodeIsLive ? 'Live' : 'Demo'}
                variant={cliCodeIsLive ? 'success' : 'neutral'}
              />
            </View>
            <Text style={[styles.cliCmd, { color: theme.colors.textSecondary }]}>
              $ pabantay pair {cliPairingCode} && pabantay run python train.py
            </Text>
          </View>

          {pairedCliHosts.length > 0 ? (
            <View style={{ gap: 8 }}>
              <Text style={[styles.kicker, { color: theme.colors.textMuted }]}>
                PAIRED LAPTOPS / SERVERS ({pairedCliHosts.length})
              </Text>
              {pairedCliHosts.map((host) => (
                <View
                  key={host.id}
                  style={[styles.hostRow, { borderTopColor: theme.colors.border }]}
                >
                  <View style={{ flex: 1 }}>
                    <Text style={[styles.rowTitle, { color: theme.colors.text }]}>
                      {host.label}
                    </Text>
                    <Text style={[styles.cliCmd, { color: theme.colors.textMuted }]}>
                      {host.tokenPrefix}...
                    </Text>
                  </View>
                  <Pressable
                    accessibilityRole="button"
                    onPress={() => void revokeCliHost(host.id)}
                    style={[styles.revokeBtn, { backgroundColor: theme.colors.dangerBg }]}
                  >
                    <Text style={[styles.revokeText, { color: theme.colors.dangerText }]}>
                      Revoke
                    </Text>
                  </Pressable>
                </View>
              ))}
            </View>
          ) : null}
        </Card>

        {/* Privacy */}
        <Card style={styles.rowCard}>
          <View style={{ flex: 1, gap: 2 }}>
            <Text style={[styles.rowTitle, { color: theme.colors.text }]}>
              {tr('settings.privacy')}
            </Text>
            <Text style={[styles.rowSub, { color: theme.colors.textSecondary }]}>
              {tr('settings.privacySub')}
            </Text>
          </View>
          <Ionicons name="lock-closed-outline" size={20} color={theme.colors.textMuted} />
        </Card>

        {/* Sub-screen shortcuts */}
        <ActionButton
          label={tr('home.wristbandSettings')}
          icon="watch-outline"
          variant="secondary"
          onPress={() => router.push('/wristband-settings')}
        />
        <ActionButton
          label={tr('settings.accessibility')}
          icon="accessibility-outline"
          variant="secondary"
          onPress={() => router.push('/design-system')}
        />
        <ActionButton
          label="Replay Onboarding Walkthrough"
          icon="sparkles-outline"
          variant="secondary"
          onPress={() => {
            resetOnboarding();
            router.replace('/(onboarding)/intro');
          }}
        />

        {/* Pitch / Capstone Demo Mode Card */}
        <Card tone="warm" style={{ gap: 10 }}>
          <Text style={[styles.kicker, { color: theme.colors.amber }]}>
            {tr('settings.demoKicker')}
          </Text>
          <Text style={[styles.rowTitle, { color: theme.colors.text }]}>
            {tr('settings.demoTitle')}
          </Text>
          <Text style={[styles.rowSub, { color: theme.colors.textSecondary }]}>
            {tr('settings.demoBody')}
          </Text>
          <ActionButton
            label={tr('action.openDemoMode')}
            variant="amber"
            icon="flask-outline"
            onPress={() => setDemoDrawerOpen(true)}
          />
        </Card>
      </ScrollView>
    </View>
  );
}

const styles = StyleSheet.create({
  root: { flex: 1 },
  content: {
    padding: SPACING.md,
    gap: 12,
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
    marginBottom: 4,
  },
  rowCard: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
  },
  rowBetween: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 10,
  },
  rowWrap: {
    flexDirection: 'row',
    gap: 8,
  },
  avatar: {
    width: 42,
    height: 42,
    borderRadius: 14,
    alignItems: 'center',
    justifyContent: 'center',
  },
  avatarText: {
    fontFamily: FONTS.extrabold,
    fontSize: 14,
  },
  rowTitle: {
    fontFamily: FONTS.bold,
    fontSize: 14,
  },
  rowSub: {
    fontFamily: FONTS.regular,
    fontSize: 12,
    lineHeight: 17,
  },
  modeToggleBtn: {
    flex: 1,
    minHeight: 38,
    borderRadius: 12,
    alignItems: 'center',
    justifyContent: 'center',
  },
  input: {
    minHeight: 46,
    borderRadius: RADII.button,
    borderWidth: 1,
    paddingHorizontal: 14,
    fontFamily: FONTS.medium,
    fontSize: 14,
  },
  langRow: {
    flexDirection: 'row',
    gap: 6,
  },
  langPill: {
    minWidth: 44,
    minHeight: 36,
    borderRadius: RADII.pill,
    borderWidth: 1,
    alignItems: 'center',
    justifyContent: 'center',
    paddingHorizontal: 10,
  },
  langText: {
    fontFamily: FONTS.bold,
    fontSize: 12,
  },
  refreshBtn: {
    width: 38,
    height: 38,
    borderRadius: 12,
    alignItems: 'center',
    justifyContent: 'center',
  },
  codeDisplay: {
    borderRadius: 14,
    borderWidth: 1,
    padding: 12,
    gap: 6,
  },
  pairCode: {
    fontFamily: FONTS.mono,
    fontSize: 20,
    letterSpacing: 2,
  },
  cliCmd: {
    fontFamily: FONTS.mono,
    fontSize: 11,
  },
  hostRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    paddingTop: 8,
    borderTopWidth: 1,
  },
  revokeBtn: {
    minHeight: 34,
    paddingHorizontal: 12,
    borderRadius: 10,
    alignItems: 'center',
    justifyContent: 'center',
  },
  revokeText: {
    fontFamily: FONTS.bold,
    fontSize: 12,
  },
});
