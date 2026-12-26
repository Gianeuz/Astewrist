import { LoadingSkeleton } from './LoadingSkeleton';
import React, { useEffect, useRef, useState } from 'react';
import { KeyboardAvoidingView, Platform, Text, TextInput, View } from 'react-native';
import Ionicons from '@expo/vector-icons/Ionicons';
import { emailRedirectTo, isCvsuEmail, isVerifiedCvsuUser } from '../services/account';
import { getSupabaseClient, recoveryPage } from '../services/supabase';
import { FONTS, RADII, SPACING, TYPE } from '../theme/tokens';
import { ActionButton, AppHeader, Card, ScreenScrollView, useAppTheme, useT } from './ui';

type Step = 'checking' | 'request' | 'sent' | 'change' | 'done';

export function PasswordRecovery({
  initialEmail,
  onBack,
}: {
  initialEmail: string;
  onBack: (email: string) => void;
}) {
  const { colors } = useAppTheme();
  const tr = useT();
  const [step, setStep] = useState<Step>(recoveryPage ? 'checking' : 'request');
  const [email, setEmail] = useState(initialEmail);
  const [password, setPassword] = useState('');
  const [repeat, setRepeat] = useState('');
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  const [cooldown, setCooldown] = useState(false);
  const confirmation = useRef<React.ComponentRef<typeof TextInput>>(null);
  const address = email.trim().toLowerCase();
  const changing = step === 'change';
  const mismatch = repeat.length > 0 && repeat !== password;
  const disabled =
    busy ||
    (changing
      ? password.length < 6 || password !== repeat
      : step !== 'request' || !isCvsuEmail(address) || cooldown);
  const input = {
    backgroundColor: colors.canvas,
    color: colors.text,
    borderColor: colors.borderStrong,
    borderWidth: 1,
    borderRadius: RADII.button,
    paddingHorizontal: 14,
    minHeight: 48,
    fontFamily: FONTS.medium,
    fontSize: 16,
  };

  useEffect(() => {
    if (!recoveryPage) return;
    let active = true;
    const check = async () => {
      try {
        const result = await getSupabaseClient()?.auth.getSession();
        if (!active) return;
        const user = result?.data.session?.user;
        if (isVerifiedCvsuUser(user) && user?.email) {
          setEmail(user.email);
          setStep('change');
        } else {
          setError(tr(user ? 'auth.domain' : 'auth.expired'));
          setStep('request');
        }
      } catch {
        if (active) {
          setError(tr('auth.retry'));
          setStep('request');
        }
      } finally {
        if (active) window.history.replaceState(window.history.state, '', '/login');
      }
    };
    void check();
    return () => {
      active = false;
    };
    // A recovery link is consumed once, even when the theme changes.
  }, []);

  useEffect(() => {
    if (!cooldown) return;
    const timer = setTimeout(() => setCooldown(false), 60000);
    return () => clearTimeout(timer);
  }, [cooldown]);

  const submit = async () => {
    const client = getSupabaseClient();
    if (!client || disabled) return;
    setBusy(true);
    setError('');
    try {
      if (!changing) {
        const result = await client.auth.resetPasswordForEmail(address, {
          redirectTo: emailRedirectTo,
        });
        if (result.error) {
          setError(tr(result.error.status === 429 ? 'auth.wait' : 'auth.retry'));
          if (result.error.status === 429) setCooldown(true);
        } else {
          setCooldown(true);
          setStep('sent');
        }
        return;
      }
      const result = await client.auth.updateUser({ password });
      if (result.error) {
        if (result.error.status === 401 || result.error.name === 'AuthSessionMissingError') {
          setStep('request');
          setPassword('');
          setRepeat('');
          setError(tr('auth.expired'));
        } else {
          setError(
            tr(result.error.code === 'same_password' ? 'auth.samePassword' : 'auth.updateFailed'),
          );
        }
        return;
      }
      setPassword('');
      setRepeat('');
      setStep('done');
      await client.auth.signOut({ scope: 'local' }).catch(() => undefined);
    } catch {
      setError(tr('auth.retry'));
    } finally {
      setBusy(false);
    }
  };

  const back = () => {
    if (recoveryPage) window.location.replace('/login');
    else onBack(address);
  };

  return (
    <KeyboardAvoidingView
      style={{ flex: 1, backgroundColor: colors.canvas }}
      behavior={Platform.OS === 'ios' ? 'padding' : undefined}
    >
      <AppHeader hideBell title="Astewrist" />
      <ScreenScrollView
        bottomSafeArea
        contentContainerStyle={{
          flexGrow: 1,
          padding: SPACING.lg,
          justifyContent: 'center',
          alignItems: 'center',
        }}
      >
        <View style={{ width: '100%', maxWidth: 440, gap: 14 }}>
          <Ionicons
            name={step === 'done' ? 'checkmark-circle-outline' : 'lock-closed-outline'}
            size={40}
            color={colors.primary}
          />
          <Text style={[TYPE.h1, { color: colors.text }]}>
            {tr(changing ? 'auth.choosePassword' : 'auth.reset')}
          </Text>
          <Text
            accessibilityLiveRegion="polite"
            style={[TYPE.bodyM, { color: colors.textSecondary }]}
          >
            {changing
              ? email
              : tr(
                  step === 'checking'
                    ? 'auth.pending'
                    : step === 'sent'
                      ? 'auth.resetSent'
                      : step === 'done'
                        ? 'auth.updated'
                        : 'auth.resetHelp',
                )}
          </Text>
          {step === 'checking' ? <Card outlined><LoadingSkeleton shape="form" /></Card> : (
            <Card outlined style={{ gap: 14 }}>
              {step === 'request' && (
                <View style={{ gap: 6 }}>
                  <Text style={[TYPE.bodyS, { color: colors.text }]}>{tr('auth.email')}</Text>
                  <TextInput
                    style={input}
                    accessibilityLabel={tr('auth.email')}
                    value={email}
                    onChangeText={(value) => {
                      setEmail(value);
                      setError('');
                    }}
                    editable={!busy}
                    autoCapitalize="none"
                    autoCorrect={false}
                    autoComplete="email"
                    keyboardType="email-address"
                    placeholder="student@cvsu.edu.ph"
                    placeholderTextColor={colors.textMuted}
                    returnKeyType="send"
                    onSubmitEditing={submit}
                  />
                  {!isCvsuEmail(address) && (
                    <Text style={[TYPE.bodyS, { color: colors.textSecondary }]}>
                      {tr('auth.domain')}
                    </Text>
                  )}
                </View>
              )}
              {changing && (
                <>
                  <View style={{ gap: 6 }}>
                    <Text style={[TYPE.bodyS, { color: colors.text }]}>
                      {tr('auth.newPassword')}
                    </Text>
                    <TextInput
                      style={input}
                      accessibilityLabel={tr('auth.newPassword')}
                      value={password}
                      onChangeText={(value) => {
                        setPassword(value);
                        setError('');
                      }}
                      editable={!busy}
                      secureTextEntry
                      autoComplete="new-password"
                      autoCapitalize="none"
                      autoCorrect={false}
                      returnKeyType="next"
                      onSubmitEditing={() => confirmation.current?.focus()}
                    />
                    <Text style={[TYPE.bodyS, { color: colors.textSecondary }]}>
                      {tr('auth.hint')}
                    </Text>
                  </View>
                  <View style={{ gap: 6 }}>
                    <Text style={[TYPE.bodyS, { color: colors.text }]}>
                      {tr('auth.repeatPassword')}
                    </Text>
                    <TextInput
                      ref={confirmation}
                      style={input}
                      accessibilityLabel={tr('auth.repeatPassword')}
                      value={repeat}
                      onChangeText={setRepeat}
                      editable={!busy}
                      secureTextEntry
                      autoComplete="new-password"
                      autoCapitalize="none"
                      autoCorrect={false}
                      returnKeyType="done"
                      onSubmitEditing={submit}
                    />
                  </View>
                </>
              )}
              {(error || mismatch) && (
                <Text accessibilityRole="alert" style={[TYPE.bodyS, { color: colors.dangerText }]}>
                  {error || tr('auth.mismatch')}
                </Text>
              )}
              {step === 'sent' && cooldown && (
                <Text style={[TYPE.bodyS, { color: colors.textSecondary }]}>{tr('auth.wait')}</Text>
              )}
              {(changing || step === 'request') && (
                <ActionButton
                  label={tr(
                    busy ? 'auth.pending' : changing ? 'auth.savePassword' : 'auth.sendReset',
                  )}
                  loading={busy}
                  disabled={disabled}
                  onPress={submit}
                />
              )}
              {step === 'sent' && !cooldown && (
                <ActionButton label={tr('auth.sendReset')} onPress={() => setStep('request')} />
              )}
              <ActionButton
                label={tr('auth.backLogin')}
                variant={step === 'done' ? 'primary' : 'ghost'}
                disabled={busy}
                onPress={back}
              />
            </Card>
          )}
        </View>
      </ScreenScrollView>
    </KeyboardAvoidingView>
  );
}
