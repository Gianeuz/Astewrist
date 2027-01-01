import { createClient, type SupabaseClient } from '@supabase/supabase-js';
import { create } from 'zustand';
import { accountRole } from './account';
import { SUPABASE_PUBLISHABLE_KEY, SUPABASE_URL } from './supabase';

export type Account = {
  name: string | null;
  email: string;
  lastSignIn: string | null;
  status: 'verified' | 'pending' | 'suspended' | 'restricted';
};

export type ReviewerRequest = {
  id: string;
  email: string;
  requested: string;
  status: 'pending' | 'approved' | 'denied' | 'revoked';
};

export type PdfRequest = ReviewerRequest & {
  requestedFile: string | null;
  links: { file: string; at: string }[];
};

type Summary = Record<
  'profiles' | 'sessions' | 'completed' | 'running' | 'alerts',
  number
> & {
  updated: string;
  accounts: Account[];
  pdfRequests: PdfRequest[];
  reviewerRequests: ReviewerRequest[];
};

// A privileged session must never enter student storage or cloud sync.
type AdminSession = { client: SupabaseClient; summary: Summary };
export const useAdminSession = create<{ session: AdminSession | null }>(() => ({ session: null }));

export function closeAdminSession() {
  const { session } = useAdminSession.getState();
  useAdminSession.setState({ session: null });
  void session?.client.auth.signOut({ scope: 'local' });
}

export async function authenticateAdmin(email: string, password: string) {
  const client = createClient(SUPABASE_URL, SUPABASE_PUBLISHABLE_KEY, {
    auth: {
      storageKey: 'pabantay-admin',
      persistSession: false,
      autoRefreshToken: false,
      detectSessionInUrl: false,
    },
  });
  let accepted = false;
  try {
    const { data, error } = await client.auth.signInWithPassword({ email, password });
    if (error || accountRole(data.user) !== 'admin') return null;
    const result = await client.rpc('pabantay_admin_dashboard');
    if (result.error || !result.data) return null;
    accepted = true;
    return { client, summary: result.data as Summary };
  } finally {
    if (!accepted) void client.auth.signOut({ scope: 'local' });
  }
}

export async function refreshAdminSession(session: AdminSession) {
  const { data, error } = await session.client.rpc('pabantay_admin_dashboard');
  if (useAdminSession.getState().session !== session) return;
  if (error || !data) return closeAdminSession();
  useAdminSession.setState({ session: { ...session, summary: data } });
}
