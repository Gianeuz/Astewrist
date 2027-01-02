import { useCallback, useRef, useState } from 'react';
import { t } from '@astewrist/core';
import { getTheme } from '../../theme/tokens';
import { useAstewristStore } from '../../store/useAstewristStore';

export function useAppTheme() {
  const themeMode = useAstewristStore((s) => s.themeMode);
  return getTheme(themeMode);
}

export function useT() {
  const locale = useAstewristStore((s) => s.locale);
  return useCallback((key: string) => t(locale, key), [locale]);
}

// Keep device failures beside the control that requested the operation. An older
// async preview must not replace the result of a more recent tap.
export function useDeviceFeedback() {
  const tr = useT();
  const latest = useRef(0);
  const [notice, setNotice] = useState<{ message: string | null; tone: 'success' | 'warning' }>({
    message: null,
    tone: 'success',
  });
  const show = (message: string | null, warning = false) => {
    latest.current++;
    setNotice({ message, tone: warning ? 'warning' : 'success' });
  };
  const run = async (action: Promise<string | void>, success?: string, failure?: string) => {
    const id = ++latest.current;
    try {
      const result = await action;
      if (id !== latest.current) return;
      const message = result || success || null;
      show(message, [
        'home.noBand', 'alertOut.vibrationUnavailable', 'vibration.unavailable',
        'vibration.hidden', 'vibration.blocked',
      ].some((key) => message === tr(key)));
    } catch {
      if (id === latest.current) show(failure ?? tr('patterns.failed'), true);
    }
  };
  return { notice, show, run };
}
