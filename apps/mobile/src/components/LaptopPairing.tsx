import React, { useEffect, useState } from 'react';
import { AppState, Pressable, StyleSheet, Text, View } from 'react-native';
import { useFocusEffect } from 'expo-router';
import Ionicons from '@expo/vector-icons/Ionicons';
import { SUPABASE_URL } from '../services/supabase';
import { validPairingCode } from '../store/cloudSyncSlice';
import { useAstewristStore } from '../store/useAstewristStore';
import { FONTS, RADII, TYPE } from '../theme/tokens';
import { LoadingSkeleton } from './LoadingSkeleton';
import { SegmentedControl, StatusPill, useAppTheme, useT } from './ui';

const terminals = {
  Windows: 'PowerShell / Command Prompt',
  macOS: 'Terminal (zsh)',
  Linux: 'Terminal (bash)',
};
type LaptopOS = keyof typeof terminals;
const platforms = (Object.keys(terminals) as LaptopOS[]).map((value) => ({ value, label: value }));

const cli = 'node packages/cli/astewrist.mjs';

function Command({ children }: { children: string }) {
  const { colors } = useAppTheme();
  return (
    <Text selectable style={[styles.command, {
      color: colors.text, backgroundColor: colors.codeSurface, borderColor: colors.border,
    }]}>
      {children}
    </Text>
  );
}

export function LaptopPairing() {
  const { colors } = useAppTheme();
  const tr = useT();
  const fil = useAstewristStore((s) => s.locale === 'fil');
  const userId = useAstewristStore((s) => s.cloudUserId);
  const configured = useAstewristStore((s) => s.cloudConfigured);
  const signedIn = !!userId;
  const loading = useAstewristStore((s) => s.loadingPairingCode);
  const code = useAstewristStore((s) => s.cliPairingCode);
  const live = useAstewristStore((s) => s.cliCodeIsLive);
  const expiresAt = useAstewristStore((s) => s.cliCodeExpiresAt);
  const refresh = useAstewristStore((s) => s.regenerateCliPairingCode);
  // The laptop can be different from the device displaying this guide.
  const [os, setOS] = useState<LaptopOS>('Windows');
  const [open, setOpen] = useState(false);
  const [now, setNow] = useState(Date.now);
  const expiry = Date.parse(expiresAt ?? '');
  useFocusEffect(
    React.useCallback(() => {
      if (!userId) return;
      setNow(Date.now());
      void refresh('open');
    }, [userId, refresh]),
  );

  useEffect(() => {
    if (!signedIn || !live || !Number.isFinite(expiry)) return;
    const update = () => setNow(Date.now());
    const timer = setTimeout(update, Math.max(0, expiry - Date.now()));
    const subscription = AppState.addEventListener('change', update);
    return () => {
      clearTimeout(timer);
      subscription.remove();
    };
  }, [signedIn, live, expiry]);

  const available = signedIn && live && validPairingCode(code, expiresAt, now);
  const text = [TYPE.bodyS, { color: colors.textSecondary }];
  const heading = [TYPE.h4, { color: colors.text }];
  const guide = fil ? 'Paano ikonekta ang laptop' : 'How to pair your laptop';
  const hint = !signedIn
    ? (fil ? 'Mag-sign in gamit ang beripikadong CvSU account para makakuha ng code.' : 'Sign in with a verified CvSU account to get a live code.')
    : available
      ? (fil ? 'Isang gamit lang ang code sa loob ng 10 minuto. Ilihim ito.' : 'Use this code once within 10 minutes. Keep it private.')
      : live
        ? (fil ? 'Nag-expire ang code. I-refresh para sa bagong code.' : 'Code expired. Tap refresh for a new code.')
        : (fil ? 'I-refresh para sa bagong code. Hindi gagana ang demo code.' : 'Tap refresh for a live code. Demo codes cannot pair a laptop.');

  return (
    <>
      <View style={styles.row}>
        <Text style={[...text, { flex: 1 }]}>{!configured ? tr('auth.unavailable') : loading ? tr('auth.pending') : hint}</Text>
        {signedIn && (
          <Pressable
            accessibilityRole="button"
            accessibilityLabel={fil ? 'Gumawa ng bagong code' : 'Generate new pairing code'}
            disabled={loading}
            onPress={() => void refresh()}
            style={({ pressed }) => [styles.refresh, { backgroundColor: colors.primarySoft, opacity: pressed ? 0.65 : 1 }]}
          >
            <Ionicons name="refresh" size={18} color={colors.primary} />
          </Pressable>
        )}
      </View>
      {loading ? <LoadingSkeleton shape="pairing" /> : available && (
        <View style={{ gap: 8 }}>
          <View style={styles.row}>
            <Text selectable style={[styles.code, { color: colors.focusRing }]}>
              {code.slice(0, 3)} {code.slice(3)}
            </Text>
            <StatusPill label="Live" variant="success" />
          </View>
          <Text style={text}>{fil ? 'Sa folder ng proyektong Astewrist, patakbuhin ito.' : 'Run this from the Astewrist project folder on your laptop.'}</Text>
          <Command>{cli + ' pair ' + code + ' --api-url ' + new URL(SUPABASE_URL).origin + '/functions/v1'}</Command>
        </View>
      )}
      <Pressable
        accessibilityRole="button"
        accessibilityLabel={guide}
        accessibilityState={{ expanded: open }}
        aria-expanded={open}
        onPress={() => setOpen((value) => !value)}
        style={({ pressed }) => [styles.row, { minHeight: 44, opacity: pressed ? 0.65 : 1 }]}
      >
        <Ionicons name="laptop-outline" size={20} color={colors.focusRing} />
        <Text style={[...heading, { flex: 1 }]}>{guide}</Text>
        <Ionicons name={open ? 'chevron-up' : 'chevron-down'} size={16} color={colors.textSecondary} />
      </Pressable>
      {open && (
        <View style={{ gap: 10 }}>
          <Text style={heading}>{fil ? '1. Ihanda ang laptop' : '1. Check your laptop'}</Text>
          <Text style={text}>{fil
            ? 'Kailangan ang internet at mga file ng Astewrist. Piliin ang system ng laptop.'
            : 'You need internet access and the Astewrist project files. Choose your laptop’s operating system.'}</Text>
          <SegmentedControl options={platforms} value={os} onChange={setOS} />
          <Text style={heading}>{terminals[os]}</Text>
          <Text style={text}>{fil
            ? 'Buksan ang terminal sa folder na may apps at packages. Patakbuhin ang mga utos nang paisa-isa. Dapat makita ang astewrist.mjs sa unang resulta.'
            : 'Open the terminal in the folder containing apps and packages. Run one command at a time. The first should list astewrist.mjs.'}</Text>
          <Command>{os === 'Windows' ? 'dir packages\\cli\\astewrist.mjs' : 'ls packages/cli/astewrist.mjs'}</Command>
          <Command>node -v</Command>
          <Text style={text}>{fil
            ? 'Kung walang node o mas mababa sa v22 ang bersyon, mag-install ng Node.js 22 o mas bago at buksang muli ang terminal.'
            : 'If node is missing or the version is below v22, install Node.js 22 or newer and reopen the terminal.'}</Text>
          <Text style={heading}>{fil ? '2. Ikonekta ang laptop' : '2. Pair once'}</Text>
          <Text style={text}>{fil
            ? 'Gamitin ang utos sa ilalim ng Live code sa itaas. Hintayin ang “Paired with Astewrist.” Kung nagamit na o nag-expire ang code, i-refresh ito.'
            : 'Run the command below the Live code above. Look for “Paired with Astewrist.” Refresh the code if it expired or was already used.'}</Text>
          <Text style={heading}>{fil ? '3. Suriin ang koneksyon' : '3. Check the connection'}</Text>
          <Command>{cli + ' status'}</Command>
          <Text style={text}>{fil
            ? 'Kapag “Paired” ang nakikita mo, konektado na kahit 0 ang aktibong trabaho.'
            : '“Paired · active jobs: 0” means the laptop is connected and idle.'}</Text>
          <Text style={heading}>{fil ? '4. Subukan ang alerto' : '4. Test a job'}</Text>
          <Command>{cli + ' run node --version'}</Command>
          <Text style={text}>{fil
            ? 'Panatilihing bukas ang app at tingnan ang Activity Log. Palitan ang node --version ng programang gusto mong subaybayan. Hindi kailangan ang Python.'
            : 'Keep Astewrist open and check Activity Log. Replace node --version with the program you want to monitor. No Python script is required.'}</Text>
          <Text style={text}>{os === 'Windows'
            ? fil
              ? 'Gumamit ng .exe para sa mga trabaho sa Windows. Kailangan ng cmd.exe ang mga .cmd at .bat na file.'
              : 'Use an executable such as node.exe. Windows .cmd and .bat jobs need cmd.exe.'
            : fil
              ? 'Gumamit ng executable na programa. Hindi awtomatikong ginagamit ang mga alias ng shell.'
              : 'Use an executable program. Shell aliases are unavailable inside a monitored job.'}</Text>
        </View>
      )}
    </>
  );
}

const styles = StyleSheet.create({
  row: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', gap: 10 },
  refresh: { width: 44, height: 44, borderRadius: 12, alignItems: 'center', justifyContent: 'center' },
  code: { fontFamily: FONTS.mono, fontSize: 22, letterSpacing: 3 },
  command: {
    fontFamily: FONTS.mono, fontSize: 12, lineHeight: 18, padding: 10,
    borderWidth: 1, borderRadius: RADII.button,
  },
});
