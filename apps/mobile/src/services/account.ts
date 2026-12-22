import { isCvsuEmail } from '../../../../supabase/functions/_shared/cvsu';
export { isCvsuEmail, isVerifiedCvsuUser } from '../../../../supabase/functions/_shared/cvsu';

export const emailRedirectTo = 'https://pabantay.vercel.app/login';

export function needsConfirmation(error: { code?: string; message: string }): boolean {
  return error.code === 'email_not_confirmed' || /^email not confirmed$/i.test(error.message);
}

// Capture the callback before Supabase consumes the URL fragment.
export function isRecoveryCallback(path: string, hash: string): boolean {
  if (path !== '/login') return false;
  const params = new URLSearchParams(hash.replace(/^#/, ''));
  return params.get('type') === 'recovery' || params.get('error_code') === 'otp_expired';
}

// UI routing only. Admin data still requires the server-side dashboard check.
export function accountRole(
  user: {
    email?: string;
    email_confirmed_at?: string;
    app_metadata?: Record<string, unknown>;
  } | null,
) {
  if (!user?.email_confirmed_at || !user.email) return null;
  if (user.app_metadata?.pabantay_admin === true) return 'admin';
  if (isCvsuEmail(user.email)) return 'student';
  return null;
}
