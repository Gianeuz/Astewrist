import { describe, expect, it } from 'vitest';
import { accountRole, isRecoveryCallback, isCvsuEmail, isVerifiedCvsuUser, needsConfirmation } from './account';

describe('Astewrist account eligibility', () => {
  it('accepts the exact university domain, including mixed case', () => {
    expect(isCvsuEmail('first.last+1@CvSU.edu.ph')).toBe(true);
  });

  it.each([
    '',
    '@cvsu.edu.ph',
    'x@gmail.com',
    'x@dept.cvsu.edu.ph',
    'x@cvsu.edu.ph.net',
    'x@y@cvsu.edu.ph',
    'a b@cvsu.edu.ph',
    'a..b@cvsu.edu.ph',
    'x@cvsuXedu.ph',
  ])('rejects %s', (email) => expect(isCvsuEmail(email)).toBe(false));

  it('requires a verified university address for restored sessions', () => {
    const email = 'student@cvsu.edu.ph';
    const verified = { email_confirmed_at: '2026-12-17T00:00:00Z' };
    expect(isVerifiedCvsuUser({ email })).toBe(false);
    expect(isVerifiedCvsuUser({ email: 'student@example.org', ...verified })).toBe(false);
    expect(isVerifiedCvsuUser({ email, ...verified })).toBe(true);
  });

  it('distinguishes confirmation from password errors', () => {
    expect(needsConfirmation({ code: 'email_not_confirmed', message: 'pending' })).toBe(true);
    expect(needsConfirmation({ message: 'Email not confirmed' })).toBe(true);
    expect(needsConfirmation({ message: 'Invalid login credentials' })).toBe(false);
  });
});

describe('password recovery links', () => {
  it('separates recovery links from ordinary sign-in and confirmation', () => {
    expect(isRecoveryCallback('/login', '#type=recovery')).toBe(true);
    expect(isRecoveryCallback('/login', '#error=access_denied&error_code=otp_expired')).toBe(true);
    expect(isRecoveryCallback('/login', '#type=signup')).toBe(false);
    expect(isRecoveryCallback('/login', '')).toBe(false);
    expect(isRecoveryCallback('/home', '#type=recovery')).toBe(false);
  });
});

describe('main login roles', () => {
  const verified = { email: 'user@example.org', email_confirmed_at: '2026-12-18' };
  const app_metadata = { pabantay_admin: true };

  it('requires a verified identity and server-assigned admin role', () => {
    expect(accountRole({ ...verified, app_metadata })).toBe('admin');
    expect(accountRole({ email: verified.email, app_metadata })).toBeNull();
    expect(accountRole({ ...verified, app_metadata: { pabantay_admin: 'true' } })).toBeNull();
    const selfAssigned = { ...verified, user_metadata: app_metadata };
    expect(accountRole(selfAssigned)).toBeNull();
  });

  it('keeps university accounts on the confirmed student path', () => {
    const email = 'student@cvsu.edu.ph';
    expect(accountRole({ email })).toBeNull();
    expect(accountRole({ ...verified, email })).toBe('student');
    expect(accountRole({ ...verified, email, app_metadata })).toBe('admin');
  });
});
