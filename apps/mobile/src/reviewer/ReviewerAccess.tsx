import React, { createContext, useCallback, useContext, useEffect, useMemo, useRef, useState } from 'react';
import { AppState, Text, View } from 'react-native';
import { AppIcon } from '../components/icons';
import { useRouter } from 'expo-router';
import { ActionButton, AppHeader, Card, ScreenScrollView, useAppTheme, useT } from '../components/ui';
import { LoadingSkeleton } from '../components/LoadingSkeleton';
import { getSupabaseClient } from '../services/supabase';
import { useAstewristStore } from '../store/useAstewristStore';
import { TYPE } from '../theme/tokens';
import { setLibrary } from './decks';

type Status = 'guest' | 'loading' | 'none' | 'pending' | 'approved' | 'denied' | 'revoked' | 'unavailable' | 'error';
const Access = createContext<{ status: Status; check: (request?: boolean) => void }>({
  status: 'error', check: () => {},
});
export const useReviewerAccess = () => useContext(Access);

// Mounted inside the account-keyed JournalProvider. Never persist an approval.
export function ReviewerProvider({ uid, children }: React.PropsWithChildren<{ uid: string | null }>) {
  const syncing = useAstewristStore((s) => s.loadingSnapshot);
  const [status, setStatus] = useState<Status>(uid ? 'loading' : 'guest');
  const loaded = useRef(false);
  const active = useRef<AbortController | null>(null);
  const check = useCallback(async (request = false) => {
    const client = getSupabaseClient();
    if (!uid || active.current || useAstewristStore.getState().cloudUserId !== uid) return;
    const controller = new AbortController();
    active.current = controller;
    const current = () => !controller.signal.aborted && useAstewristStore.getState().cloudUserId === uid;
    if (!loaded.current) setStatus('loading');
    let failure: Status = 'error';
    try {
      const result = await client?.rpc('pabantay_reviewer_status', { request_access: request })
        .abortSignal(controller.signal);
      if (!current()) return;
      if (result?.status === 404 || result?.error?.code === 'PGRST202') failure = 'unavailable';
      if (!client || !result || result.error) throw new Error();
      const next = result.data;
      if (next === 'approved') {
        if (!loaded.current) {
          const { data, error } = await client.functions.invoke('pabantay-reviewer-library', {
            body: {}, signal: controller.signal,
          });
          if (!current()) return;
          if (error?.context?.status === 404) failure = 'unavailable';
          if (error || data?.reader !== uid || !data.library?.lessonData?.length) throw new Error();
          setLibrary(data.library);
          loaded.current = true;
        }
        setStatus('approved');
      } else {
        if (loaded.current) setLibrary(null);
        loaded.current = false;
        setStatus(['none', 'pending', 'denied', 'revoked'].includes(next) ? next : 'error');
      }
    } catch {
      if (current()) {
        setLibrary(null);
        loaded.current = false;
        setStatus(failure);
      }
    } finally {
      if (active.current === controller) active.current = null;
    }
  }, [uid]);

  useEffect(() => () => {
    active.current?.abort();
    active.current = null;
    loaded.current = false;
    setLibrary(null);
  }, [uid]);
  useEffect(() => {
    if (!uid || syncing) return;
    void check();
    const subscription = AppState.addEventListener('change', (state) => {
      if (state === 'active') void check();
    });
    return () => subscription.remove();
  }, [check, uid, syncing]);
  useEffect(() => {
    if (status !== 'approved' && status !== 'pending') return;
    const timer = setInterval(() => {
      if (AppState.currentState === 'active') void check();
    }, 60_000);
    return () => clearInterval(timer);
  }, [check, status]);

  const value = useMemo(() => ({ status, check }), [status, check]);

  return <Access.Provider value={value}>{children}</Access.Provider>;
}

export function ReviewerGate({ children, tab = false }: React.PropsWithChildren<{ tab?: boolean }>) {
  const { status, check } = useReviewerAccess();
  const configured = useAstewristStore((s) => s.cloudConfigured);
  const { colors } = useAppTheme();
  const tr = useT();
  const router = useRouter();
  if (status === 'approved') return children;
  const pending = status === 'pending';
  const request = status === 'none';
  return (
    <View style={{ flex: 1, backgroundColor: colors.canvas }}>
      <AppHeader title={tr('review.title')} showBack={!tab}
        onBack={() => router.canGoBack() ? router.back() : router.replace('/(tabs)/home')} />
      <ScreenScrollView tabScreen={tab} contentContainerStyle={{ padding: 16 }}>
        <Card style={{ gap: 16, padding: 22 }}>
          <View style={{ alignSelf: 'center', padding: 16, borderRadius: 32, backgroundColor: colors.primarySoft }}>
            <AppIcon name={pending ? 'time-outline' : 'lock-closed-outline'} size={30} color={colors.accent} />
          </View>
          {status === 'loading' ? <LoadingSkeleton shape="button" /> : (
            <>
              <Text accessibilityRole="header" style={[TYPE.h2, { textAlign: 'center', color: colors.text }]}>
                {tr(pending ? 'pdf.state.pending' : 'review.locked')}
              </Text>
              <Text accessibilityLiveRegion="polite" style={[TYPE.bodyM, { textAlign: 'center', color: colors.textSecondary }]}>
                {tr(configured ? 'reviewer.' + status : 'auth.unavailable')}
              </Text>
              {configured && (status === 'guest' ? (
                <View style={{ gap: 10 }}>
                  <ActionButton label={tr('auth.login')} onPress={() => router.push('/login')} />
                  <ActionButton variant="secondary" label={tr('auth.signup')}
                    onPress={() => router.push({ pathname: '/login', params: { mode: 'signup' } })} />
                </View>
              ) : (
                <ActionButton icon={request ? 'send-outline' : 'refresh'}
                  label={tr(request ? 'reviewer.request' : 'pdf.check')} onPress={() => check(request)} />
              ))}
            </>
          )}
        </Card>
      </ScreenScrollView>
    </View>
  );
}
