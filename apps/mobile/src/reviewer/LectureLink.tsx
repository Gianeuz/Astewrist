import React, { createContext, useCallback, useContext, useState } from 'react';
import { Platform, Text, View } from 'react-native';
import { File, Paths } from 'expo-file-system';
import { useFocusEffect, useRouter } from 'expo-router';
import { ActionButton, Card, useAppTheme, useT } from '../components/ui';
import { useAstewristStore } from '../store/useAstewristStore';
import { getSupabaseClient } from '../services/supabase';
import { LoadingSkeleton } from '../components/LoadingSkeleton';
import { TYPE, type AstewristTheme } from '../theme/tokens';
import type { Lecture } from './decks';
import { pdfBytes } from './pdfBytes';

// The reserved tab is foregrounded on mobile before the watermarked PDF arrives.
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

const PdfContext = createContext<{
  approved: boolean;
  request?: (file: string) => void;
  refresh: () => void;
} | null>(null);

export function LectureLink({ lecture }: { lecture: Lecture }) {
  const tr = useT();
  const { colors } = useAppTheme();
  const uid = useAstewristStore((s) => s.cloudUserId);
  const access = useContext(PdfContext);
  const [opening, setOpening] = useState('');
  const [failed, setFailed] = useState(false);

  const open = async (file: string) => {
    const client = getSupabaseClient();
    if (!access?.approved || !uid || !client || opening) return;
    setOpening(file);
    setFailed(false);
    // Reserve the tab during the click so mobile browsers don't block it after signing.
    const tab = Platform.OS === 'web' ? window.open('about:blank', '_blank') : null;
    if (tab) tab.opener = null;
    try {
      if (tab) showPageSkeleton(tab, colors, lecture.code + ' · PDF · ' + tr('auth.pending'));
      const { data, error } = await client.functions.invoke('pabantay-reviewer-pdf', {
        body: { file },
      });
      if (error || !data || uid !== useAstewristStore.getState().cloudUserId) {
        throw new Error('Lecture unavailable');
      }
      if (Platform.OS === 'web') {
        const pdf =
          data instanceof Blob ? data : new Blob([data as BlobPart], { type: 'application/pdf' });
        const pdfUrl = URL.createObjectURL(pdf);
        if (tab) {
          tab.addEventListener('pagehide', () => URL.revokeObjectURL(pdfUrl), { once: true });
          tab.location.replace(pdfUrl);
        } else {
          window.location.assign(pdfUrl);
        }
      } else {
        const bytes = await pdfBytes(data);
        if (uid !== useAstewristStore.getState().cloudUserId) return;
        const pdfFile = new File(Paths.cache, `pabantay-${file}`);
        await pdfFile.write(bytes);
        if (uid !== useAstewristStore.getState().cloudUserId) return;
        await pdfFile.preview({ mimeType: 'application/pdf' });
      }
    } catch {
      tab?.close();
      setFailed(true);
      access.refresh();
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
      ) : uid && access?.request ? (
        <View style={{ gap: 8 }}>
          {lecture.files.map((file, i) => (
            <ActionButton
              key={file}
              variant="secondary"
              icon="send-outline"
              label={
                tr('pdf.request') +
                (lecture.files.length > 1 ? ' · ' + tr('review.part') + ' ' + (i + 1) : '')
              }
              onPress={() => access.request?.(file)}
            />
          ))}
        </View>
      ) : uid && access?.approved ? (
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
      {failed && access?.approved && (
        <Text accessibilityRole="alert" style={[TYPE.bodyS, { color: colors.dangerText }]}>
          {tr('review.error')}
        </Text>
      )}
    </View>
  );
}

export function PdfAccess({ children }: React.PropsWithChildren) {
  const uid = useAstewristStore((s) => s.cloudUserId);
  return (
    <AccessGate key={uid ?? 'guest'} uid={uid}>
      {children}
    </AccessGate>
  );
}

export function LibraryPdfRequest() {
  const uid = useAstewristStore((s) => s.cloudUserId);
  return <AccessGate key={uid} uid={uid} library />;
}

function AccessGate({
  uid,
  children,
  library,
}: React.PropsWithChildren<{
  uid: string | null;
  library?: boolean;
}>) {
  const tr = useT();
  const { colors } = useAppTheme();
  const router = useRouter();
  const configured = useAstewristStore((s) => s.cloudConfigured);
  const [status, setStatus] = useState(uid ? 'loading' : 'guest');
  const check = useCallback(
    async (file?: string | true) => {
      if (!uid || uid !== useAstewristStore.getState().cloudUserId) return;
      setStatus('loading');
      try {
        const client = getSupabaseClient();
        const result =
          typeof file === 'string'
            ? await client?.rpc('pabantay_request_pdf', { filename: file })
            : await client?.rpc('pabantay_pdf_status', { request_access: file === true });
        setStatus(result?.data ?? 'error');
      } catch {
        setStatus('error');
      }
    },
    [uid],
  );
  useFocusEffect(
    useCallback(() => {
      void check();
    }, [check]),
  );
  const approved = status === 'approved';
  if (library) {
    if (approved || !uid) return null;
    const request = status === 'none';
    return (
      <Card style={{ gap: 8 }}>
        <Text style={[TYPE.h4, { color: colors.text }]}>{tr('review.pdf')}</Text>
        {status === 'loading' ? (
          <LoadingSkeleton shape="button" />
        ) : (
          <>
            <Text
              accessibilityLiveRegion="polite"
              style={[TYPE.bodyS, { color: colors.textSecondary }]}
            >
              {tr('pdf.' + status)}
            </Text>
            <ActionButton
              compact
              variant="secondary"
              icon={request ? 'send-outline' : 'refresh'}
              label={tr(request ? 'pdf.request' : 'pdf.check')}
              onPress={() => void check(request ? true : undefined)}
            />
          </>
        )}
      </Card>
    );
  }
  return (
    <PdfContext.Provider
      value={{
        approved,
        request: status === 'none' ? check : undefined,
        refresh: () => void check(),
      }}
    >
      {status === 'loading' ? (
        <LoadingSkeleton shape="button" />
      ) : (
        !approved && (
          <View style={{ gap: 10 }}>
            <Text
              accessibilityLiveRegion="polite"
              style={[TYPE.bodyM, { color: colors.textSecondary }]}
            >
              {tr(configured ? 'pdf.' + status : 'auth.unavailable')}
            </Text>
            {configured && status !== 'none' && (
              <ActionButton
                icon={uid ? 'refresh' : 'lock-closed-outline'}
                variant="secondary"
                label={tr(uid ? 'pdf.check' : 'auth.login')}
                onPress={() => (uid ? void check() : router.push('/login'))}
              />
            )}
          </View>
        )
      )}
      {children}
    </PdfContext.Provider>
  );
}
