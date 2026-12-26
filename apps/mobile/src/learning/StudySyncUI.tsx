import React, { useState } from 'react';
import { Modal, Platform, ScrollView, Text, View } from 'react-native';
import Ionicons from '@expo/vector-icons/Ionicons';
import { usePathname } from 'expo-router';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { ActionButton, Card, SectionHeader, useAppTheme } from '../components/ui';
import { selectTopAlert, useAstewristStore } from '../store/useAstewristStore';
import { webDataSet } from '../theme/responsive';
import { TYPE } from '../theme/tokens';
import { useJournalSelector, useStudySync } from './Journal';
import type { Journal } from './journalCore';
import type { Conflict } from './syncMerge';

const labels = {
  en: {
    disabled: 'On this device only',
    pending: 'Waiting to sync',
    syncing: 'Syncing…',
    synced: 'Synced',
    offline: 'Saved offline',
    attention: 'Needs attention',
  },
  fil: {
    disabled: 'Sa device na ito lang',
    pending: 'Naghihintay mag-sync',
    syncing: 'Nagsi-sync…',
    synced: 'Naka-sync',
    offline: 'Naka-save offline',
    attention: 'Kailangang suriin',
  },
};

function timestamp(at: number, fil: boolean) {
  return new Date(at).toLocaleString(fil ? 'fil-PH' : 'en-PH', {
    month: 'short',
    day: 'numeric',
    hour: 'numeric',
    minute: '2-digit',
  });
}

function description(fil: boolean) {
  return fil
    ? 'Awtomatikong sine-save sa account mo ang mga bookmark, progreso sa pagre-review at mga tanong at sagot sa hindi pa tapos na pagsasanay at pagsusulit.'
    : 'Astewrist automatically saves your bookmarks, review progress and unfinished practice and exams to your account, including questions and answers.';
}

export function StudySyncStatus({ compact = false }: { compact?: boolean }) {
  const locale = useAstewristStore((s) => s.locale);
  const fil = locale === 'fil';
  const { colors } = useAppTheme();
  const { status, lastSyncedAt, syncNow, conflict } = useStudySync();
  const attention = status === 'attention' || !!conflict;
  const color =
    attention || status === 'offline'
      ? colors.warningText
      : status === 'synced'
        ? colors.successText
        : colors.textSecondary;
  const line = (
    <View style={{ flexDirection: 'row', gap: 8, alignItems: 'center' }}>
      <Ionicons
        name={
          attention
            ? 'alert-circle-outline'
            : status === 'synced'
              ? 'cloud-done-outline'
              : status === 'disabled' || status === 'offline'
                ? 'cloud-offline-outline'
                : 'sync-outline'
        }
        color={color}
        size={18}
      />
      <Text accessibilityLiveRegion="polite" style={[TYPE.h4, { color, flex: 1 }]}>
        {compact && (fil ? 'Pag-sync ng pag-aaral · ' : 'Study sync · ')}
        {labels[locale][attention ? 'attention' : status]}
      </Text>
    </View>
  );
  if (compact) return line;
  const sub = [TYPE.bodyS, { color: colors.textSecondary }];
  let help;
  if (conflict)
    help = fil
      ? 'Piliin ang Ihambing sa itaas para makapili ng bersyon.'
      : 'Tap Compare above to choose which version to keep.';
  else if (status === 'offline')
    help = fil ? 'Susubukan muli kapag online ka na.' : 'We’ll try again when you reconnect.';
  else if (attention)
    help = fil ? 'Hindi natapos ang pag-sync. Subukang muli.' : 'Sync did not finish. Try again.';
  return (
    <View style={{ gap: 8 }}>
      <SectionHeader title={fil ? 'Pag-sync ng pag-aaral' : 'Study synchronization'} />
      <Card style={{ gap: 10 }}>
        {line}
        {status === 'disabled' ? (
          <Text style={sub}>
            {fil
              ? 'Naka-off ang pag-sync ng pag-aaral. Maaaring mawala ang progreso kapag binura ang data ng app o site.'
              : 'Study sync is off. Clearing app or site data can erase your progress.'}
          </Text>
        ) : (
          <>
            {!!lastSyncedAt && (
              <Text style={sub}>
                {fil ? 'Huling pag-sync' : 'Last synced'} · {timestamp(lastSyncedAt, fil)}
              </Text>
            )}
            {help && <Text style={[TYPE.bodyM, { color: colors.warningText }]}>{help}</Text>}
            <Text style={sub}>{description(fil)}</Text>
            <Text style={sub}>
              {fil
                ? 'Sa device lang ang inangkat na materyal at mga aktibidad na gumagamit nito, larawan, planner, layunin, mga template ng pagsusulit, kasaysayan at mga marka.'
                : 'Imports and activities using them, photos, planner, goals, saved exam templates, study history and scores stay on this device.'}
            </Text>
            <ActionButton
              compact
              icon="sync-outline"
              variant="secondary"
              onPress={syncNow}
              loading={status === 'syncing'}
              label={fil ? 'I-sync ngayon' : 'Sync now'}
            />
          </>
        )}
      </Card>
    </View>
  );
}

function versionSummary(value: Journal['saved' | 'examAttempt'] | null, fil: boolean) {
  if (!value) return fil ? 'Walang natitirang aktibidad' : 'No unfinished activity';
  if ('paper' in value && value.submitted) {
    return value.paper.name + (fil ? ' · Naipasa na' : ' · Submitted');
  }
  const name = 'paper' in value ? value.paper.name : value.title;
  const total =
    'paper' in value ? value.paper.items.length : (value.groups?.length ?? value.ids.length);
  const unit = 'groups' in value && value.groups ? 'Set' : fil ? 'Tanong' : 'Question';
  return `${name} · ${unit} ${value.index + 1}/${total}`;
}

function CompareProgress({ conflict, fil }: { conflict: Conflict; fil: boolean }) {
  const { colors } = useAppTheme();
  const [compare, setCompare] = useState(false);
  const { resolve, localUpdatedAt } = useStudySync();
  const local = useJournalSelector((j) => j[conflict.field]);
  const heading =
    conflict.field === 'saved'
      ? fil
        ? 'Magkaiba ang progreso sa pagsasanay'
        : 'Practice differs across devices'
      : fil
        ? 'Magkaiba ang progreso sa pagsusulit'
        : 'Exam progress differs across devices';
  const choices = [
    {
      remote: false,
      value: local,
      at: localUpdatedAt,
      label: fil ? 'Panatilihin ang nasa device na ito' : 'Keep this device',
    },
    {
      remote: true,
      value: conflict.remote.payload_json,
      at: Date.parse(conflict.remote.updated_at),
      label: fil ? 'Gamitin ang nasa ibang device' : 'Load other device',
    },
  ];
  return (
    <>
      <Text
        accessibilityLiveRegion="polite"
        style={[TYPE.h4, { color: colors.warningText, flex: 1 }]}
      >
        {heading}
      </Text>
      <ActionButton
        compact
        variant="secondary"
        label={fil ? 'Ihambing' : 'Compare'}
        onPress={() => setCompare(true)}
      />
      <Modal visible={compare} transparent onRequestClose={() => setCompare(false)}>
        <View
          style={{
            flex: 1,
            backgroundColor: 'rgba(0, 0, 0, 0.55)',
            padding: 20,
            justifyContent: 'center',
            alignItems: 'center',
          }}
        >
          <ScrollView
            style={{ width: '100%', maxWidth: 404, maxHeight: '95%', flexGrow: 0 }}
            keyboardShouldPersistTaps="handled"
          >
            <Card style={{ gap: 12 }}>
              <Text accessibilityRole="header" style={[TYPE.h2, { color: colors.text }]}>
                {heading}
              </Text>
              <Text style={[TYPE.bodyM, { color: colors.textSecondary }]}>
                {fil
                  ? 'Ang pipiliin mo lang ang matitira sa parehong device.'
                  : 'Only the version you choose will remain on both devices.'}
              </Text>
              {choices.map(({ remote, value, at, label }) => (
                <Card key={label} tone="tinted" style={{ gap: 8, padding: 12 }}>
                  <Text style={[TYPE.h4, { color: colors.text }]}>
                    {versionSummary(value, fil)}
                  </Text>
                  <Text style={[TYPE.bodyS, { color: colors.textSecondary }]}>
                    {remote
                      ? fil
                        ? 'Ibang device'
                        : 'Other device'
                      : fil
                        ? 'Device na ito'
                        : 'This device'}
                    {' · '}
                    {at ? timestamp(at, fil) : fil ? 'Walang nakatalang oras' : 'Time unavailable'}
                  </Text>
                  <ActionButton
                    compact
                    label={label}
                    onPress={() => {
                      setCompare(false);
                      resolve(remote);
                    }}
                  />
                </Card>
              ))}
              <ActionButton
                compact
                variant="ghost"
                label={fil ? 'Mamaya na' : 'Decide later'}
                onPress={() => setCompare(false)}
              />
            </Card>
          </ScrollView>
        </View>
      </Modal>
    </>
  );
}

export function StudySyncPrompts() {
  const { notice, conflict, dismissNotice, status } = useStudySync();
  const { colors } = useAppTheme();
  const path = usePathname();
  const { top } = useSafeAreaInsets();
  const fil = useAstewristStore((s) => s.locale === 'fil');
  const ready = useAstewristStore(
    (s) =>
      !!s.cloudUserId &&
      !s.guestMode &&
      s.hasCompletedOnboarding &&
      !s.navigationTourPending &&
      !selectTopAlert(s) &&
      s.safetyNet.status !== 'lapse' &&
      !s.demoDrawerOpen,
  );
  const showNotice = notice && ['/home', '/settings', '/study'].includes(path);
  if (!ready || status === 'disabled' || (!conflict && !showNotice)) return null;
  return (
    <ScrollView
      {...webDataSet({ safeArea: 'header' })}
      keyboardShouldPersistTaps="handled"
      style={{
        maxHeight: '35%',
        flexGrow: 0,
        backgroundColor: conflict ? colors.warningBg : colors.primarySoft,
        paddingTop: Platform.OS === 'web' ? undefined : top + 8,
      }}
      contentContainerStyle={{
        flexDirection: 'row',
        gap: 10,
        alignItems: 'center',
        paddingHorizontal: 16,
        paddingBottom: 10,
      }}
    >
      {conflict ? (
        <CompareProgress
          key={conflict.field + conflict.remote.updated_at}
          conflict={conflict}
          fil={fil}
        />
      ) : (
        <>
          <View style={{ gap: 4, flex: 1 }}>
            <Text accessibilityLiveRegion="polite" style={[TYPE.h4, { color: colors.text }]}>
              {fil ? 'Awtomatiko na ang pag-sync ng pag-aaral' : 'Study sync is now automatic'}
            </Text>
            <Text style={[TYPE.bodyS, { color: colors.textSecondary }]}>
              {description(fil)}{' '}
              {fil
                ? 'Dito lang ang mga inangkat na deck, larawan, plano at marka.'
                : 'Imports, photos, plans and scores stay on this device.'}
            </Text>
          </View>
          <ActionButton
            compact
            variant="ghost"
            label={fil ? 'Isara' : 'Dismiss'}
            onPress={dismissNotice}
          />
        </>
      )}
    </ScrollView>
  );
}
