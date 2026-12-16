import React, { useEffect, useRef, useState } from 'react';
import { KeyboardAvoidingView, Platform, StyleSheet, Text, TextInput, View } from 'react-native';
import { useLocalSearchParams, useRouter } from 'expo-router';
import { Ionicons } from '@expo/vector-icons';
import {
  ActionButton,
  AppHeader,
  Card,
  ScreenScrollView,
  SegmentedControl,
  useAppTheme,
  useT,
} from '../src/components/ui';
import { usePabantayStore } from '../src/store/usePabantayStore';
import { FONTS, RADII, SPACING, TYPE } from '../src/theme/tokens';

export default function LoginScreen() {
  const router = useRouter();
  const tr = useT();
  const { colors } = useAppTheme();
  const configured = usePabantayStore((s) => s.cloudConfigured);
  const userId = usePabantayStore((s) => s.cloudUserId);
  const busy = usePabantayStore((s) => s.cloudStatus === 'connecting');
  const params = useLocalSearchParams<{ mode?: string }>();
  const [mode, setMode] = useState<'login' | 'signup'>(
    params.mode === 'signup' ? 'signup' : 'login',
  );
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [error, setError] = useState('');
  const [confirm, setConfirm] = useState(false);
  const passwordRef = useRef<React.ComponentRef<typeof TextInput>>(null);
  const signup = mode === 'signup';
  const disabled = !configured || busy || !email.trim() || password.length < (signup ? 6 : 1);
  const inputStyle = [
    styles.input,
    {
      color: colors.text,
      backgroundColor: colors.canvas,
      borderColor: colors.borderStrong,
    },
  ];

  useEffect(() => {
    if (!userId) return;
    const store = usePabantayStore.getState();
    if (store.hasCompletedOnboarding && router.canGoBack()) {
      router.back();
    } else {
      store.completeOnboarding();
      router.replace('/(tabs)/home');
    }
  }, [router, userId]);

  const submit = async () => {
    if (disabled) return;
    setError('');
    setConfirm(false);
    const store = usePabantayStore.getState();
    try {
      if (signup) await store.signUpCloud(email, password);
      else await store.signInCloud(email, password);
      const { cloudError, cloudUserId } = usePabantayStore.getState();
      if (cloudError) setError(cloudError);
      else if (signup && !cloudUserId) {
        setPassword('');
        setMode('login');
        setConfirm(true);
      }
    } catch {
      usePabantayStore.setState({ cloudStatus: 'offline_demo' });
      setError(tr('auth.retry'));
    }
  };

  return (
    <KeyboardAvoidingView
      style={{ flex: 1, backgroundColor: colors.canvas }}
      behavior={Platform.OS === 'ios' ? 'padding' : undefined}
    >
      <AppHeader
        showBack
        hideBell
        title="Pabantay"
        onBack={() => (router.canGoBack() ? router.back() : router.replace('/'))}
      />
      <ScreenScrollView bottomSafeArea contentContainerStyle={styles.content}>
        <View style={styles.panel}>
          <View style={[styles.icon, { backgroundColor: colors.primarySoft }]}>
            <Ionicons name="person-circle-outline" size={36} color={colors.primary} />
          </View>
          <Text style={[TYPE.h1, { color: colors.text }]}>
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
                  onChangeText={setEmail}
                  editable={!busy}
                  autoCapitalize="none"
                  autoCorrect={false}
                  autoComplete="email"
                  keyboardType="email-address"
                  returnKeyType="next"
                  onSubmitEditing={() => passwordRef.current?.focus()}
                  placeholder="student@university.edu"
                  placeholderTextColor={colors.textMuted}
                  style={inputStyle}
                />
              </View>
              <View style={styles.field}>
                <Text style={[TYPE.bodyS, { color: colors.text }]}>{tr('auth.password')}</Text>
                <TextInput
                  ref={passwordRef}
                  accessibilityLabel={tr('auth.password')}
                  value={password}
                  onChangeText={setPassword}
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
                <Text accessibilityLiveRegion="polite" style={[TYPE.bodyS, { color: colors.text }]}>
                  {tr('auth.confirm')}
                </Text>
              )}
              <ActionButton
                label={tr(busy ? 'auth.pending' : signup ? 'auth.signup' : 'auth.login')}
                icon={signup ? 'person-add-outline' : 'log-in-outline'}
                disabled={disabled}
                onPress={submit}
              />
            </Card>
          )}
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
