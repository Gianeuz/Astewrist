import React from 'react';
import { Image, StyleSheet, Text, View } from 'react-native';
import { useRouter } from 'expo-router';
import { Ionicons } from '@expo/vector-icons';
import { SafeAreaView } from 'react-native-safe-area-context';
import { ActionButton, ScreenScrollView, useAppTheme, useT } from '../src/components/ui';
import { useAstewristStore } from '../src/store/useAstewristStore';
import { FONTS, TYPE } from '../src/theme/tokens';

export default function Landing() {
  const router = useRouter();
  const tr = useT();
  const { colors } = useAppTheme();
  const continueAsGuest = useAstewristStore((s) => s.continueAsGuest);
  const configured = useAstewristStore((s) => s.cloudConfigured);
  return (
    <SafeAreaView edges={['top', 'bottom']} style={{ flex: 1, backgroundColor: colors.canvas }}>
      <ScreenScrollView contentContainerStyle={styles.content}>
        <View style={styles.panel}>
          <View style={styles.hero}>
            <View style={[styles.orbit, { borderColor: colors.border }]} accessible={false}>
              <View style={[styles.inner, { backgroundColor: colors.primarySoft }]}>
                <Image source={require('../assets/astewrist_app_icon.png')} style={styles.logo} />
              </View>
              {(['timer-outline', 'shield-checkmark-outline', 'terminal-outline'] as const).map(
                (icon, i) => (
                  <View
                    key={icon}
                    style={[
                      styles.badge,
                      [styles.left, styles.top, styles.right][i],
                      { backgroundColor: colors.surface, borderColor: colors.borderStrong },
                    ]}
                  >
                    <Ionicons name={icon} color={colors.primary} size={19} />
                  </View>
                ),
              )}
            </View>
            <Text accessibilityRole="header" style={[styles.name, { color: colors.text }]}>
              {tr('brand.name')}
            </Text>
            <Text style={[TYPE.bodyL, styles.copy, { color: colors.textSecondary }]}>
              {tr('landing.intro')}
            </Text>
          </View>
          <View style={styles.actions}>
            {configured ? (
              <>
                <ActionButton label={tr('auth.login')} onPress={() => router.push('/login')} />
                <ActionButton
                  label={tr('auth.signup')}
                  variant="secondary"
                  onPress={() => router.push({ pathname: '/login', params: { mode: 'signup' } })}
                />
              </>
            ) : (
              <Text style={[TYPE.bodyM, styles.copy, { color: colors.textSecondary }]}>
                {tr('auth.unavailable')}
              </Text>
            )}
            <ActionButton label={tr('auth.skip')} variant="ghost" onPress={continueAsGuest} />
            <Text style={[TYPE.bodyS, styles.copy, { color: colors.textSecondary }]}>
              {tr('auth.guestNote')}
            </Text>
          </View>
        </View>
      </ScreenScrollView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  content: { flexGrow: 1, alignItems: 'center', padding: 24 },
  panel: { flexGrow: 1, width: '100%', maxWidth: 400, justifyContent: 'center', gap: 36 },
  hero: { alignItems: 'center', gap: 12 },
  orbit: {
    width: 202,
    height: 202,
    borderRadius: 101,
    borderWidth: 1,
    alignItems: 'center',
    justifyContent: 'center',
    marginVertical: 12,
  },
  inner: { padding: 18, borderRadius: 80 },
  logo: { width: 112, height: 112 },
  badge: {
    position: 'absolute',
    width: 40,
    height: 40,
    borderRadius: 20,
    borderWidth: 1,
    alignItems: 'center',
    justifyContent: 'center',
  },
  left: { left: -17, top: 58 },
  top: { top: -6, right: 30 },
  right: { bottom: 12, right: 7 },
  name: { fontFamily: FONTS.extrabold, fontSize: 32, letterSpacing: 2 },
  copy: { textAlign: 'center', maxWidth: 310, alignSelf: 'center' },
  actions: { gap: 10 },
});
