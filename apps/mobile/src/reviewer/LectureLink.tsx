import React, { useState } from 'react';
import { Linking, Platform, Text, View } from 'react-native';
import { useRouter } from 'expo-router';
import { ActionButton, useAppTheme, useT } from '../components/ui';
import { usePabantayStore } from '../store/usePabantayStore';
import { getSupabaseClient } from '../services/supabase';
import { TYPE } from '../theme/tokens';
import type { Lecture } from './decks';

export function LectureLink({ lecture }: { lecture: Lecture }) {
  const tr = useT();
  const { colors } = useAppTheme();
  const uid = usePabantayStore((s) => s.cloudUserId);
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
      const { data, error } = await client.storage
        .from('pabantay_reviewer')
        .createSignedUrl('third-year-second-sem/' + file, 300);
      if (error || !data?.signedUrl || uid !== usePabantayStore.getState().cloudUserId) {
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
      {uid ? (
        <View style={{ flexDirection: 'row', gap: 8 }}>
          {lecture.files.map((file, i) => (
            <ActionButton
              key={file}
              compact
              variant="secondary"
              style={{ flex: 1 }}
              icon="open-outline"
              disabled={!!opening}
              label={
                opening === file
                  ? tr('auth.pending')
                  : lecture.files.length === 1
                    ? tr('review.open')
                    : tr('review.part') + ' ' + (i + 1)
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
  const uid = usePabantayStore((s) => s.cloudUserId);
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
