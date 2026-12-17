// Shared by the mobile app and Edge Functions. Keep this module runtime-independent.
export function isCvsuEmail(email?: string | null): boolean {
  if (!email || email.indexOf('@') > 64) return false;
  return /^[a-z0-9_+'-]+(?:\.[a-z0-9_+'-]+)*@cvsu\.edu\.ph$/i.test(email);
}

export function isVerifiedCvsuUser(user?: { email?: string; email_confirmed_at?: string } | null) {
  return !!user?.email_confirmed_at && isCvsuEmail(user.email);
}
