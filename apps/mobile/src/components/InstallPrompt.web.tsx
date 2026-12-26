import React, { useState } from 'react';
import { Pressable, Text, View } from 'react-native';
import Ionicons from '@expo/vector-icons/Ionicons';
import { create } from 'zustand';
import { DisclosureArrow, DisclosurePanel } from './Disclosure';
import { ActionButton, BrandMark, Card, HairlineDivider, ListRow, useAppTheme } from './ui';
import { TYPE } from '../theme/tokens';

interface InstallEvent extends Event {
  prompt(): Promise<void>;
  userChoice: Promise<{ outcome: 'accepted' | 'dismissed' }>;
}
declare global {
  interface Window {
    astewristInstallPrompt?: InstallEvent | null;
    astewristInstalled?: boolean;
  }
}

const laterKey = 'pabantay:installAfter';
const installedKey = 'pabantay:installed';
function stored(key: string) {
  try {
    return localStorage.getItem(key);
  } catch {
    return null;
  }
}

const useInstall = create(() => ({
  prompt: typeof window === 'undefined' ? null : (window.astewristInstallPrompt ?? null),
  dismissed: Number(stored(laterKey)) > Date.now(),
  installed: typeof window !== 'undefined' && !!window.astewristInstalled,
  busy: false,
}));

// The HTML shell captures early events. Keep Home and Settings in sync after launch.
if (typeof window !== 'undefined') {
  const standalone = window.matchMedia('(display-mode: standalone), (display-mode: fullscreen)');
  const sync = () => {
    const prompt = window.astewristInstallPrompt ?? null;
    const launched =
      standalone.matches || !!(navigator as Navigator & { standalone?: boolean }).standalone;
    useInstall.setState({
      prompt,
      installed:
        launched || !!window.astewristInstalled || (!prompt && stored(installedKey) === '1'),
    });
  };
  sync();
  standalone.addEventListener('change', sync);
  window.addEventListener('beforeinstallprompt', sync);
  window.addEventListener('appinstalled', sync);
  window.addEventListener('storage', sync);
}

function later() {
  useInstall.setState({ dismissed: true });
  try {
    localStorage.setItem(laterKey, String(Date.now() + 7 * 86400000));
  } catch {
    /* Still dismissed for this visit. */
  }
}

export function InstallPrompt({ settings = false }: { settings?: boolean }) {
  const { colors } = useAppTheme();
  const { prompt, installed, dismissed, busy } = useInstall();
  const [expanded, setExpanded] = useState(false);
  if (typeof window === 'undefined' || installed || (!settings && dismissed)) return null;
  const apple =
    /iPhone|iPad|iPod/i.test(navigator.userAgent) ||
    (navigator.platform === 'MacIntel' && navigator.maxTouchPoints > 1);
  if (!apple && !/Android/i.test(navigator.userAgent)) return null;

  const install = async () => {
    const event = useInstall.getState().prompt;
    if (!event || useInstall.getState().busy) return;
    // Each event is usable once, and prompt() must run during the tap.
    window.astewristInstallPrompt = null;
    useInstall.setState({ prompt: null, busy: true });
    try {
      await event.prompt();
      const { outcome } = await event.userChoice;
      if (outcome === 'accepted') useInstall.setState({ installed: true });
      else later();
    } catch {
      setExpanded(true);
    } finally {
      useInstall.setState({ busy: false });
    }
  };

  const steps = apple
    ? 'In Safari, tap Share, then Add to Home Screen. Turn on Open as Web App if shown, then tap Add.'
    : 'In Chrome, tap ⋮ and choose Install and create shortcut or Add to Home screen. Select Install app or Create shortcut, then confirm.';
  const details = <Text style={[TYPE.bodyM, { color: colors.textSecondary }]}>{steps}</Text>;
  const installButton = (
    <ActionButton
      compact
      label={busy ? 'Installing…' : 'Install app'}
      icon="download-outline"
      disabled={busy}
      onPress={install}
    />
  );
  const logo = <BrandMark size={36} />;

  if (settings)
    return (
      <>
        <HairlineDivider inset={48} />
        <ListRow
          title="Add to Home Screen"
          subtitle="Install Astewrist or create a shortcut"
          leading={logo}
          trailing={<DisclosureArrow expanded={expanded} size={18} color={colors.textMuted} />}
          onPress={() => setExpanded(!expanded)}
        />
        <DisclosurePanel expanded={expanded}>
          <View style={{ gap: 12, paddingVertical: 14 }}>
            {details}
            {(prompt || busy) && installButton}
          </View>
        </DisclosurePanel>
      </>
    );

  return (
    <Card style={{ padding: 14 }}>
      <View style={{ flexDirection: 'row', alignItems: 'center', gap: 10 }}>
        {logo}
        <View style={{ flex: 1, gap: 3 }}>
          <Text style={[TYPE.h4, { color: colors.text }]}>Add Astewrist to your phone</Text>
          <Text style={[TYPE.bodyS, { color: colors.textSecondary }]}>
            Open your study tools in one tap from your home screen.
          </Text>
        </View>
        <Pressable
          accessibilityRole="button"
          accessibilityLabel="Dismiss install reminder for a week"
          onPress={later}
          style={{ alignSelf: 'flex-start', padding: 6 }}
          hitSlop={6}
        >
          <Ionicons name="close" size={20} color={colors.textSecondary} />
        </Pressable>
      </View>
      <DisclosurePanel expanded={expanded}>
        <View style={{ paddingTop: 12 }}>{details}</View>
      </DisclosurePanel>
      <View style={{ paddingTop: 12 }}>
        {prompt || busy ? (
          installButton
        ) : (
          <ActionButton
            compact
            variant="secondary"
            icon={expanded ? 'chevron-up' : 'phone-portrait-outline'}
            label={expanded ? 'Hide steps' : 'How to add to Home Screen'}
            onPress={() => setExpanded(!expanded)}
          />
        )}
      </View>
    </Card>
  );
}
