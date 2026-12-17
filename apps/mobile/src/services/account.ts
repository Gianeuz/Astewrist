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
