import { useEffect, useMemo, useState } from 'react';
import { Platform } from 'react-native';
import {
  resolveEffectiveAlertOutput,
  t,
  type EffectiveAlertOutput,
  type EffectiveAlertOutputInput,
  type Locale,
  type SessionMode,
} from '@astewrist/core';
import { useAstewristStore } from '../store/useAstewristStore';

export interface AlertOutputCopy {
  resolved: EffectiveAlertOutput;
  shortLabel: string;
  activeStatus: string;
  escalationHeading: string;
  escalationBody: string;
  warningText: string | null;
}

export function getWebAlertCapabilities(): {
  platform: 'web' | 'ios' | 'android';
  webVibrationSupported: boolean;
  webTabHidden: boolean;
} {
  const platform: 'web' | 'ios' | 'android' =
    Platform.OS === 'ios' ? 'ios' : Platform.OS === 'android' ? 'android' : 'web';
  const webVibrationSupported =
    platform === 'web'
      ? typeof navigator !== 'undefined' && typeof navigator.vibrate === 'function'
      : true;
  const webTabHidden =
    platform === 'web' && typeof document !== 'undefined' ? Boolean(document.hidden) : false;

  return { platform, webVibrationSupported, webTabHidden };
}

export function getAlertOutputCopy(
  input: EffectiveAlertOutputInput,
  locale: Locale,
): AlertOutputCopy {
  const resolved = resolveEffectiveAlertOutput(input);
  const fil = locale === 'fil';
  const tabHidden =
    input.platform === 'web' && (input.webTabHidden === true || input.vibrationStatus === 'hidden');

  let warningText: string | null = null;
  if (resolved.reason === 'band_disconnected_no_fallback') {
    warningText = t(locale, 'home.setupHint');
  } else if (resolved.vibrationUnavailable && !resolved.willPlayAudio) {
    warningText =
      input.vibrationStatus === 'blocked'
        ? t(locale, 'vibration.blocked')
        : t(locale, 'alertOut.vibrationUnavailable');
  } else if (resolved.vibrationUnavailable && resolved.willPlayAudio) {
    warningText = fil
      ? 'Walang vibration sa browser na ito — tunog lang sa earbuds ang gagana.'
      : 'Vibration is unavailable in this browser — earbud chimes will play instead.';
  } else if (resolved.willVibratePhone && tabHidden) {
    warningText = t(locale, 'alertOut.tabHidden');
  } else if (resolved.needsVisibleTab) {
    warningText = t(locale, 'alertOut.keepTabVisible');
  }

  if (resolved.isSilentExam) {
    if (resolved.effectiveChannel === 'wristband') {
      const label = t(locale, 'alertOut.examBand');
      return {
        resolved,
        shortLabel: label,
        activeStatus: label,
        escalationHeading: fil ? 'Tahimik na alerto sa wristband' : 'Silent wristband alerts',
        escalationBody: fil
          ? 'Mananatiling tahimik ang Quiz/Exam. I-tap ang iyong Astewrist Band o kumpirmahin dito kapag may alerto.'
          : 'Quiz/Exam stays silent. Tap your Astewrist Band or confirm here when a checkpoint fires.',
        warningText,
      };
    }

    if (resolved.effectiveChannel === 'phone_vibrate') {
      const label = t(locale, 'alertOut.examPhoneVibrate');
      return {
        resolved,
        shortLabel: label,
        activeStatus: label,
        escalationHeading: fil
          ? 'Tahimik na vibration ng phone'
          : 'Silent phone vibration alerts',
        escalationBody: fil
          ? 'Mananatiling tahimik ang Quiz/Exam — walang tunog sa earbuds. Vibration lang ng phone ang hinihiling sa bawat checkpoint.'
          : 'Quiz/Exam stays silent — earbuds chimes are muted. Only phone vibration is requested at each checkpoint.',
        warningText,
      };
    }

    const label = t(locale, 'alertOut.examVisualOnly');
    return {
      resolved,
      shortLabel: label,
      activeStatus:
        resolved.reason === 'band_disconnected_no_fallback'
          ? `${t(locale, 'home.noBand')} · ${label}`
          : label,
      escalationHeading: fil ? 'Tahimik na paalala sa screen' : 'On-screen exam reminders',
      escalationBody:
        resolved.reason === 'band_disconnected_no_fallback'
          ? fil
            ? 'Hindi nakakonekta ang wristband at naka-off ang phone fallback. Paalala sa screen lang ang lalabas.'
            : 'Wristband is disconnected and phone fallback is off. Only on-screen reminders will appear.'
          : fil
            ? 'Mananatiling tahimik ang Quiz/Exam — walang tunog sa earbuds at walang vibration sa browser na ito. Bantayan ang paalala sa screen.'
            : 'Quiz/Exam stays silent — earbuds chimes are muted and vibration is unavailable here. Watch on-screen alerts at each checkpoint.',
      warningText,
    };
  }

  switch (resolved.effectiveChannel) {
    case 'wristband':
      return {
        resolved,
        shortLabel: t(locale, 'output.wristband'),
        activeStatus: input.silentOnly
          ? fil
            ? 'Tahimik na haptics · Aktibo ang wristband'
            : 'Silent haptics · Wristband active'
          : fil
            ? 'Aktibo ang lumalakas na alerto · Wristband'
            : 'Escalating wake-up active · Wristband',
        escalationHeading: fil ? 'Lumalakas na alerto sa wristband' : 'Escalating wrist alerts',
        escalationBody: fil
          ? 'I-tap ang iyong Astewrist Band o kumpirmahin dito kapag may alerto.'
          : 'Tap your Astewrist Band or confirm here when an alert fires.',
        warningText,
      };

    case 'phone_vibrate':
      return {
        resolved,
        shortLabel: t(locale, 'output.phone_vibrate'),
        activeStatus: fil
          ? 'Vibration ng phone · Hindi kailangan ng wristband'
          : 'Phone vibration · No wristband required',
        escalationHeading: fil
          ? 'Lumalakas na vibration ng phone'
          : 'Escalating phone vibration alerts',
        escalationBody: fil
          ? 'Lumalakas ang hiling na vibration ng phone sa bawat milestone. Nakadepende sa settings ng phone ang pisikal na vibration.'
          : 'Phone vibration requests escalate automatically at each milestone. Actual buzz depends on your phone vibration settings.',
        warningText,
      };

    case 'earbuds_tone':
      return {
        resolved,
        shortLabel: resolved.usesFallback
          ? `${t(locale, 'output.earbuds_tone')} (fallback)`
          : t(locale, 'output.earbuds_tone'),
        activeStatus: resolved.usesFallback
          ? fil
            ? 'Walang band · Earbuds Chime fallback'
            : 'Band disconnected · Earbuds Chime fallback'
          : fil
            ? 'Earbuds Chime · Hindi kailangan ng wristband'
            : 'Earbuds Chime active · No wristband required',
        escalationHeading: fil
          ? 'Lumalakas na tunog sa earbuds'
          : 'Escalating earbud chime alerts',
        escalationBody: fil
          ? 'Lalakas ang chime sa earbuds kapag naabot ang milestone.'
          : 'Earbud chimes escalate automatically when a lead milestone is reached.',
        warningText,
      };

    case 'phone_and_earbuds':
      return {
        resolved,
        shortLabel: resolved.usesFallback
          ? `${t(locale, 'output.phone_and_earbuds')} (fallback)`
          : t(locale, 'output.phone_and_earbuds'),
        activeStatus: resolved.usesFallback
          ? fil
            ? 'Walang band · Phone + Earbuds fallback'
            : 'Band disconnected · Phone + Earbuds fallback'
          : fil
            ? 'Phone + Earbuds · Hindi kailangan ng wristband'
            : 'Phone + Earbuds active · No wristband required',
        escalationHeading: fil
          ? 'Lumalakas na phone at earbuds alerts'
          : 'Escalating phone & earbud alerts',
        escalationBody: fil
          ? 'Sabay na lalakas ang hiling na vibration ng phone at chime sa earbuds kapag may alerto.'
          : 'Phone vibration requests and earbud chimes escalate together when a milestone fires.',
        warningText,
      };

    case 'visual_only':
    default:
      if (resolved.reason === 'band_disconnected_no_fallback') {
        return {
          resolved,
          shortLabel: t(locale, 'home.noBand'),
          activeStatus: t(locale, 'home.noBand'),
          escalationHeading: fil ? 'Mga paalala sa session' : 'Session reminders',
          escalationBody: t(locale, 'home.setupHint'),
          warningText,
        };
      }
      return {
        resolved,
        shortLabel: fil ? 'Paalala sa screen lang' : 'On-screen alerts only',
        activeStatus: fil
          ? 'Paalala sa screen lang · Walang vibration'
          : 'On-screen alerts only · Vibration unavailable',
        escalationHeading: fil ? 'Mga paalala sa screen' : 'On-screen session alerts',
        escalationBody: fil
          ? 'Walang vibration sa browser na ito — bantayan ang mga alerto sa screen o pumili ng Earbuds Chime.'
          : 'Vibration is unavailable in this browser — watch on-screen alerts or switch to Earbuds Chime.',
        warningText,
      };
  }
}

export function useEffectiveAlertOutput(
  sessionMode?: SessionMode | null,
  silentOnly?: boolean,
): AlertOutputCopy {
  const selectedOutput = useAstewristStore((s) => s.alertOutputMode);
  const bandConnection = useAstewristStore((s) => s.band.connectionState);
  const phoneFallbackEnabled = useAstewristStore((s) => s.phoneFallbackEnabled);
  const vibrationStatus = useAstewristStore((s) => s.vibrationStatus);
  const locale = useAstewristStore((s) => s.locale);

  const [webTabHidden, setWebTabHidden] = useState(
    () => getWebAlertCapabilities().webTabHidden,
  );

  useEffect(() => {
    if (Platform.OS !== 'web' || typeof document === 'undefined') return;
    const handleVisibility = () => {
      setWebTabHidden(Boolean(document.hidden));
    };
    document.addEventListener('visibilitychange', handleVisibility);
    return () => {
      document.removeEventListener('visibilitychange', handleVisibility);
    };
  }, []);

  return useMemo(() => {
    const caps = getWebAlertCapabilities();
    return getAlertOutputCopy(
      {
        selectedOutput,
        sessionMode,
        silentOnly,
        bandConnection,
        phoneFallbackEnabled,
        platform: caps.platform,
        webVibrationSupported: caps.webVibrationSupported,
        webTabHidden,
        vibrationStatus:
          vibrationStatus === 'hidden' && !webTabHidden ? null : vibrationStatus,
      },
      locale,
    );
  }, [
    selectedOutput,
    sessionMode,
    silentOnly,
    bandConnection,
    phoneFallbackEnabled,
    webTabHidden,
    vibrationStatus,
    locale,
  ]);
}
