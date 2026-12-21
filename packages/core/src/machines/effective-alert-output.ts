import type {
  AlertOutputMode,
  BandConnectionState,
  SessionMode,
} from '../schemas/domain';

export type EffectiveAlertChannel =
  | 'wristband'
  | 'phone_vibrate'
  | 'earbuds_tone'
  | 'phone_and_earbuds'
  | 'visual_only';

export interface EffectiveAlertOutputInput {
  selectedOutput: AlertOutputMode;
  sessionMode?: SessionMode | null;
  silentOnly?: boolean;
  bandConnection: BandConnectionState;
  phoneFallbackEnabled: boolean;
  platform: 'web' | 'ios' | 'android';
  webVibrationSupported?: boolean;
  webTabHidden?: boolean;
  vibrationStatus?: 'requested' | 'unavailable' | 'blocked' | 'hidden' | 'pulse' | null;
}

export interface EffectiveAlertOutput {
  effectiveChannel: EffectiveAlertChannel;
  willPlayAudio: boolean;
  willVibratePhone: boolean;
  willBuzzWristband: boolean;
  isSilentExam: boolean;
  usesFallback: boolean;
  canDeliverNow: boolean;
  needsVisibleTab: boolean;
  vibrationUnavailable: boolean;
  reason:
    | 'connected_band'
    | 'silent_exam_band'
    | 'silent_exam_phone_vibrate'
    | 'silent_exam_visual_only'
    | 'band_disconnected_fallback'
    | 'band_disconnected_no_fallback'
    | 'selected_phone_vibrate'
    | 'selected_earbuds'
    | 'selected_phone_and_earbuds'
    | 'web_vibration_unavailable';
}

export function resolveEffectiveAlertOutput(
  input: EffectiveAlertOutputInput,
): EffectiveAlertOutput {
  const isSilentExam = input.sessionMode === 'lab_exam';
  const vibrateBlockedOrUnavailable =
    (input.platform === 'web' && input.webVibrationSupported === false) ||
    input.vibrationStatus === 'unavailable' ||
    input.vibrationStatus === 'blocked';
  const tabHidden =
    input.platform === 'web' &&
    (input.webTabHidden === true || input.vibrationStatus === 'hidden');

  let effectiveChannel: EffectiveAlertChannel;
  let willPlayAudio = false;
  let willVibratePhone = false;
  let willBuzzWristband = false;
  let usesFallback = false;
  let vibrationUnavailable = false;
  let reason: EffectiveAlertOutput['reason'];

  if (isSilentExam) {
    if (input.selectedOutput === 'wristband' && input.bandConnection === 'connected') {
      effectiveChannel = 'wristband';
      willBuzzWristband = true;
      reason = 'silent_exam_band';
    } else if (
      input.selectedOutput === 'wristband' &&
      input.bandConnection !== 'connected' &&
      !input.phoneFallbackEnabled
    ) {
      effectiveChannel = 'visual_only';
      reason = 'band_disconnected_no_fallback';
    } else if (!vibrateBlockedOrUnavailable) {
      effectiveChannel = 'phone_vibrate';
      willVibratePhone = true;
      usesFallback = input.selectedOutput !== 'phone_vibrate';
      reason = 'silent_exam_phone_vibrate';
    } else {
      effectiveChannel = 'visual_only';
      vibrationUnavailable = true;
      reason = 'silent_exam_visual_only';
    }
  } else {
    switch (input.selectedOutput) {
      case 'wristband':
        if (input.bandConnection === 'connected') {
          effectiveChannel = 'wristband';
          willBuzzWristband = true;
          reason = 'connected_band';
        } else if (input.phoneFallbackEnabled) {
          usesFallback = true;
          reason = 'band_disconnected_fallback';
          if (vibrateBlockedOrUnavailable) {
            effectiveChannel = 'earbuds_tone';
            willPlayAudio = true;
            vibrationUnavailable = true;
          } else {
            effectiveChannel = 'phone_and_earbuds';
            willPlayAudio = true;
            willVibratePhone = true;
          }
        } else {
          effectiveChannel = 'visual_only';
          reason = 'band_disconnected_no_fallback';
        }
        break;

      case 'phone_vibrate':
        if (vibrateBlockedOrUnavailable) {
          effectiveChannel = 'visual_only';
          vibrationUnavailable = true;
          reason = 'web_vibration_unavailable';
        } else {
          effectiveChannel = 'phone_vibrate';
          willVibratePhone = true;
          reason = 'selected_phone_vibrate';
        }
        break;

      case 'earbuds_tone':
        effectiveChannel = 'earbuds_tone';
        willPlayAudio = true;
        reason = 'selected_earbuds';
        break;

      case 'phone_and_earbuds':
        reason = 'selected_phone_and_earbuds';
        if (vibrateBlockedOrUnavailable) {
          effectiveChannel = 'earbuds_tone';
          willPlayAudio = true;
          vibrationUnavailable = true;
        } else {
          effectiveChannel = 'phone_and_earbuds';
          willPlayAudio = true;
          willVibratePhone = true;
        }
        break;
    }
  }

  const needsVisibleTab = input.platform === 'web' && willVibratePhone;
  const canDeliverNow =
    effectiveChannel !== 'visual_only' && !(effectiveChannel === 'phone_vibrate' && tabHidden);

  return {
    effectiveChannel,
    willPlayAudio,
    willVibratePhone,
    willBuzzWristband,
    isSilentExam,
    usesFallback,
    canDeliverNow,
    needsVisibleTab,
    vibrationUnavailable,
    reason,
  };
}
