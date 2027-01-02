import type { SeatmateSource, SeatmateTone } from '@astewrist/core';
import type { SeatmateErrorCode } from '../../../../../supabase/functions/_shared/ai-seatmate';
import type { PillVariant } from '../ui';

export const SEATMATE_TONE_LIST: readonly SeatmateTone[] = [
  'friendly',
  'professional',
  'motivational',
  'casual',
];

export function seatmateSourcePill(source: SeatmateSource): {
  labelKey: string;
  variant: PillVariant;
} {
  if (source === 'byok') return { labelKey: 'seatmate.source.byok', variant: 'success' };
  if (source === 'server') return { labelKey: 'seatmate.source.server', variant: 'primary' };
  return { labelKey: 'seatmate.source.local', variant: 'neutral' };
}

export function seatmateFallbackNoticeKey(
  reason?: SeatmateErrorCode,
  quotaWindow?: 'minute' | 'day',
): string | null {
  if (!reason) return null;
  if (reason === 'quota_exceeded') {
    return quotaWindow === 'minute' ? 'seatmate.fallbackQuotaMin' : 'seatmate.fallbackQuotaDay';
  }
  if (reason === 'rate_limited') return 'seatmate.fallbackQuotaMin';
  if (reason === 'invalid_key') return 'seatmate.fallbackKey';
  if (reason === 'model_unavailable') return 'seatmate.fallbackModel';
  if (reason === 'safety_blocked') return 'seatmate.fallbackSafety';
  return 'seatmate.fallbackOffline';
}
