import React, { useState } from 'react';
import { Linking, Platform, Text, View } from 'react-native';
import { useRouter } from 'expo-router';
import { ActionButton, useAppTheme, useT } from '../components/ui';
import { useAstewristStore } from '../store/useAstewristStore';
import { getSupabaseClient } from '../services/supabase';
import { LoadingSkeleton } from '../components/LoadingSkeleton';
import { TYPE, type AstewristTheme } from '../theme/tokens';
import type { Lecture } from './decks';

// The reserved tab is foregrounded on mobile before the signed link arrives.
function showPageSkeleton(tab: Window, colors: AstewristTheme['colors'], label: string) {
  const doc = tab.document;
  doc.title = label;
  const viewport = doc.createElement('meta');
  viewport.name = 'viewport';
  viewport.content = 'width=device-width, initial-scale=1';
  doc.head.append(viewport);
  doc.body.style.cssText = `background:${colors.canvas};color:${colors.text};font:16px system-ui;margin:24px auto;padding:0 16px;max-width:680px`;
  const page = doc.createElement('main');
  page.setAttribute('aria-busy', 'true');
  page.style.cssText = `margin-top:16px;padding:24px;background:${colors.surface};border-radius:16px;min-height:70vh`;
  doc.body.append(label, page);
  for (const width of [54, 34, 100, 94, 97, 75, 100, 96, 82, 64]) {
    const line = doc.createElement('div');
    line.style.cssText = `width:${width}%;height:${page.childElementCount ? 13 : 28}px;background:${colors.borderStrong};border-radius:6px;margin-bottom:${width === 34 || width === 75 ? 36 : 14}px`;
    page.append(line);
  }
}

export function LectureLink({ lecture }: { lecture: Lecture }) {
  const tr = useT();
  const { colors } = useAppTheme();
  const uid = useAstewristStore((s) => s.cloudUserId);
  const [opening, setOpening] = useState('');
  const [failed, setFailed] = useState(false);

  const open = async (file: string) => {
    const client = getSupabaseClient();
    if (!uid || !client || opening) return;
    setOpening(file);
    setFailed(false);
    // Reserve the tab during the click so mobile browsers don't block it after signing.
    const tab = Platform.OS === 'web' ? window.open('about:blank', '_blank') : null;
    if (tab) tab.opener = null;
    try {
      if (tab) showPageSkeleton(tab, colors, lecture.code + ' · PDF · ' + tr('auth.pending'));
      const { data, error } = await client.storage
        .from('pabantay_reviewer')
        .createSignedUrl('third-year-second-sem/' + file, 300);
      if (error || !data?.signedUrl || uid !== useAstewristStore.getState().cloudUserId) {
        throw new Error('Lecture unavailable');
      }
      if (tab) tab.location.replace(data.signedUrl);
      else if (Platform.OS === 'web') window.location.assign(data.signedUrl);
      else await Linking.openURL(data.signedUrl);
    } catch {
      tab?.close();
      setFailed(true);
    } finally {
      setOpening('');
    }
  };

  return (
    <View style={{ gap: 8 }}>
      <Text style={[TYPE.bodyM, { color: colors.text }]}>{lecture.title}</Text>
      <Text style={[TYPE.bodyS, { color: colors.textSecondary }]}>
        {lecture.code} · PDF · {lecture.pages} pp.
      </Text>
      {opening ? (
        <LoadingSkeleton shape="button" />
      ) : uid ? (
        <View style={{ flexDirection: 'row', gap: 8 }}>
          {lecture.files.map((file, i) => (
            <ActionButton
              key={file}
              compact
              variant="secondary"
              style={{ flex: 1 }}
              icon="open-outline"
              label={
                lecture.files.length === 1 ? tr('review.open') : tr('review.part') + ' ' + (i + 1)
              }
              onPress={() => void open(file)}
            />
          ))}
        </View>
      ) : null}
      {failed && (
        <Text accessibilityRole="alert" style={[TYPE.bodyS, { color: colors.dangerText }]}>
          {tr('review.error')}
        </Text>
      )}
    </View>
  );
}

export function LibraryAccess() {
  const tr = useT();
  const { colors } = useAppTheme();
  const router = useRouter();
  const uid = useAstewristStore((s) => s.cloudUserId);
  if (uid) return null;
  return (
    <View style={{ gap: 10 }}>
      <Text style={[TYPE.bodyM, { color: colors.textSecondary }]}>{tr('review.locked')}</Text>
      <ActionButton
        icon="lock-closed-outline"
        variant="secondary"
        label={tr('auth.login')}
        onPress={() => router.push('/login')}
      />
    </View>
  );
}
