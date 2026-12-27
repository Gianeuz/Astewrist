import { LegalLinks } from '../src/components/legal/Legal';
import React, { useEffect, useRef, useState } from 'react';
import { KeyboardAvoidingView, Platform, StyleSheet, Text, TextInput, View } from 'react-native';
import { useLocalSearchParams, useNavigation, useRouter } from 'expo-router';
import Ionicons from '@expo/vector-icons/Ionicons';
import {
  ActionButton,
  AppHeader,
  Card,
  ScreenScrollView,
  SegmentedControl,
  useAppTheme,
  useT,
} from '../src/components/ui';
import { emailRedirectTo, isCvsuEmail } from '../src/services/account';
import { authenticateAdmin, useAdminSession } from '../src/services/adminSession';
import { PasswordRecovery } from '../src/components/PasswordRecovery';
import { getSupabaseClient, recoveryPage } from '../src/services/supabase';
import { useAstewristStore } from '../src/store/useAstewristStore';
import { webDataSet } from '../src/theme/responsive';
import { FONTS, RADII, SPACING, TYPE } from '../src/theme/tokens';

export default function LoginScreen() {
  const tr = useT();
  const router = useRouter();
  const navigation = useNavigation();
  const guest = useAstewristStore((s) => s.guestMode);
  const continueAsGuest = useAstewristStore((s) => s.continueAsGuest);
  const goBack = () => (router.canGoBack() ? router.back() : router.replace('/'));
  const { colors } = useAppTheme();
  const configured = useAstewristStore((s) => s.cloudConfigured);
  const [forgot, setForgot] = useState(false);
  const [sending, setSending] = useState(false);
  const [resent, setResent] = useState(false);
  const [cooldown, setCooldown] = useState(false);
  const busy = useAstewristStore((s) => s.cloudStatus === 'connecting') || sending;
  const params = useLocalSearchParams<{ mode?: string }>();
  const [mode, setMode] = useState<'login' | 'signup'>(
    params.mode === 'signup' ? 'signup' : 'login',
  );
  const [faculty, setFaculty] = useState(false);
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [error, setError] = useState('');
  const [confirm, setConfirm] = useState(false);
  const passwordRef = useRef<React.ComponentRef<typeof TextInput>>(null);
  const signup = mode === 'signup';
  const address = email.trim().toLowerCase();
  const university = isCvsuEmail(address);
  const valid = signup ? university : /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(address);
  const disabled = !configured || busy || !valid || password.length < (signup ? 6 : 1);
  const inputStyle = [
    styles.input,
    {
      color: colors.text,
      backgroundColor: colors.canvas,
      borderColor: colors.borderStrong,
    },
  ];

  useEffect(() => {
    if (!cooldown) return;
    const timer = setTimeout(() => setCooldown(false), 60000);
    return () => clearTimeout(timer);
  }, [cooldown]);

  const resend = async () => {
    const client = getSupabaseClient();
    if (!client || !university || busy || cooldown) return;
    setSending(true);
    setError('');
    setResent(false);
    try {
      const result = await client.auth.resend({
        type: 'signup',
        email: address,
        options: { emailRedirectTo },
      });
      if (result.error) {
        setError(tr(result.error.status === 429 ? 'auth.wait' : 'auth.retry'));
      } else {
        setResent(true);
        setCooldown(true);
      }
    } catch {
      setError(tr('auth.retry'));
    } finally {
      setSending(false);
    }
  };

  const submit = async () => {
    if (disabled) return;
    setError('');
    setConfirm(false);
    setResent(false);
    const store = useAstewristStore.getState();
    try {
      if (signup) await store.signUpCloud(email, password);
      else if (!university || faculty) {
        setSending(true);
        const session = await authenticateAdmin(address, password);
        setPassword('');
        if (!navigation.isFocused()) {
          void session?.client.auth.signOut({ scope: 'local' });
          return;
        }
        if (!session) {
          setError(tr('auth.denied'));
          return;
        }
        useAdminSession.setState({ session });
        router.replace('/admin');
      } else if ((await store.signInCloud(email, password)) === 'confirm') {
        setConfirm(true);
        return;
      }
      const { cloudError, cloudUserId } = useAstewristStore.getState();
      if (cloudError) setError(cloudError);
      else if (signup && !cloudUserId) {
        setCooldown(true);
        setPassword('');
        setMode('login');
        setConfirm(true);
      }
    } catch {
      useAstewristStore.setState({ cloudStatus: 'offline_demo' });
      setError(tr('auth.retry'));
    } finally {
      setSending(false);
    }
  };

  if (configured && (forgot || recoveryPage)) {
    return (
      <PasswordRecovery
        initialEmail={email}
        onBack={(address) => {
          setEmail(address);
          setForgot(false);
        }}
      />
    );
  }

  return (
    <KeyboardAvoidingView
      style={{ flex: 1, backgroundColor: colors.canvas }}
      behavior={Platform.OS === 'ios' ? 'padding' : undefined}
    >
      <AppHeader showBack hideBell title="Astewrist" onBack={goBack} />
      <ScreenScrollView bottomSafeArea contentContainerStyle={styles.content}>
        <View style={styles.panel}>
          <View style={[styles.icon, { backgroundColor: colors.primarySoft }]}>
            <Ionicons name="person-circle-outline" size={36} color={colors.primary} />
          </View>
          <Text
            key={mode}
            {...webDataSet({ motion: 'step' })}
            style={[TYPE.h1, { color: colors.text }]}
          >
            {tr(signup ? 'auth.signup' : 'auth.welcome')}
          </Text>
          <Text style={[TYPE.bodyM, { color: colors.textSecondary }]}>
            {tr(configured ? 'auth.description' : 'auth.unavailable')}
          </Text>
          {configured && (
            <Card outlined style={{ gap: 14, marginTop: 10 }}>
              <SegmentedControl
                value={mode}
                options={[
                  { value: 'login', label: tr('auth.login') },
                  { value: 'signup', label: tr('auth.signup') },
                ]}
                onChange={(next) => {
                  if (busy || mode === next) return;
                  setMode(next);
                  setFaculty(false);
                  setPassword('');
                  setError('');
                  setConfirm(false);
                }}
              />
              <View style={styles.field}>
                <Text style={[TYPE.bodyS, { color: colors.text }]}>{tr('auth.email')}</Text>
                <TextInput
                  accessibilityLabel={tr('auth.email')}
                  value={email}
                  onChangeText={(value) => {
                    setEmail(value);
                    setFaculty(false);
                    setError('');
                    setConfirm(false);
                    setResent(false);
                  }}
                  editable={!busy}
                  autoCapitalize="none"
                  autoCorrect={false}
                  autoComplete="email"
                  keyboardType="email-address"
                  returnKeyType="next"
                  onSubmitEditing={() => passwordRef.current?.focus()}
                  placeholder={signup ? 'student@cvsu.edu.ph' : tr('auth.email')}
                  placeholderTextColor={colors.textMuted}
                  style={inputStyle}
                />
                {!valid && (signup || !!email) && (
                  <Text
                    accessibilityLiveRegion="polite"
                    style={[
                      TYPE.bodyS,
                      {
                        color: email ? colors.dangerText : colors.textSecondary,
                      },
                    ]}
                  >
                    {tr(signup ? 'auth.domain' : 'auth.invalidEmail')}
                  </Text>
                )}
              </View>
              <View style={styles.field}>
                <Text style={[TYPE.bodyS, { color: colors.text }]}>{tr('auth.password')}</Text>
                <TextInput
                  ref={passwordRef}
                  accessibilityLabel={tr('auth.password')}
                  value={password}
                  onChangeText={(value) => {
                    setPassword(value);
                    setError('');
                  }}
                  editable={!busy}
                  secureTextEntry
                  autoCapitalize="none"
                  autoCorrect={false}
                  autoComplete={signup ? 'new-password' : 'current-password'}
                  returnKeyType="done"
                  onSubmitEditing={submit}
                  style={inputStyle}
                />
                {signup && (
                  <Text style={[TYPE.bodyS, { color: colors.textSecondary }]}>
                    {tr('auth.hint')}
                  </Text>
                )}
              </View>
              {!!error && (
                <Text accessibilityRole="alert" style={[TYPE.bodyS, { color: colors.dangerText }]}>
                  {error}
                </Text>
              )}
              {confirm && (
                <View style={styles.field}>
                  <Text
                    accessibilityLiveRegion="polite"
                    style={[TYPE.bodyS, { color: colors.text }]}
                  >
                    {tr(resent ? 'auth.resent' : 'auth.confirm')}
                  </Text>
                  {cooldown && (
                    <Text style={[TYPE.bodyS, { color: colors.textSecondary }]}>
                      {tr('auth.wait')}
                    </Text>
                  )}
                  <ActionButton
                    loading={sending}
                    label={tr(sending ? 'auth.pending' : 'auth.resend')}
                    variant="secondary"
                    icon="mail-outline"
                    disabled={busy || cooldown || !valid}
                    onPress={resend}
                  />
                </View>
              )}
              <LegalLinks signup={signup} />
              {!signup && university && (
                <ActionButton compact variant="ghost" disabled={busy}
                  label={faculty ? 'Faculty login selected · Switch to student' : 'Use faculty admin login'}
                  onPress={() => {
                    setError('');
                    setConfirm(false);
                    setFaculty(!faculty);
                  }} />
              )}
              <ActionButton
                loading={busy && !sending}
                label={tr(busy && !sending ? 'auth.pending' : signup ? 'auth.signup' : 'auth.login')}
                icon={signup ? 'person-add-outline' : 'log-in-outline'}
                disabled={disabled}
                onPress={submit}
              />
              {!signup && (
                <ActionButton
                  label={tr('auth.forgot')}
                  compact
                  variant="ghost"
                  disabled={busy}
                  onPress={() => {
                    setError('');
                    setConfirm(false);
                    setPassword('');
                    setForgot(true);
                  }}
                />
              )}
            </Card>
          )}
          <ActionButton
            label={tr('auth.skip')}
            variant="ghost"
            disabled={busy}
            onPress={() => {
              if (guest) return goBack();
              continueAsGuest();
              router.replace('/');
            }}
          />
        </View>
      </ScreenScrollView>
    </KeyboardAvoidingView>
  );
}

const styles = StyleSheet.create({
  content: { flexGrow: 1, padding: SPACING.lg, justifyContent: 'center', alignItems: 'center' },
  panel: { width: '100%', maxWidth: 440, gap: 8 },
  icon: {
    width: 60,
    height: 60,
    borderRadius: 20,
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: 8,
  },
  field: { gap: 6 },
  input: {
    minHeight: 48,
    borderRadius: RADII.button,
    borderWidth: 1,
    paddingHorizontal: 14,
    fontFamily: FONTS.medium,
    fontSize: 16,
  },
});
