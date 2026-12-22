import React from 'react';
import { t } from '@astewrist/core';
import { getTheme } from '../../theme/tokens';
import { useAstewristStore } from '../../store/useAstewristStore';

export function useAppTheme() {
  const themeMode = useAstewristStore((s) => s.themeMode);
  return getTheme(themeMode);
}

export function useT() {
  const locale = useAstewristStore((s) => s.locale);
  return (key: string) => t(locale, key);
}
