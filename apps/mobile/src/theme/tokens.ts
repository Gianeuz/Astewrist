import type { ThemeMode } from '@astewrist/core';

export interface AstewristTheme {
  mode: ThemeMode;
  colors: {
    canvas: string;
    codeSurface: string;
    webBackdrop: string;
    surface: string;
    surfaceMuted: string;
    surfaceElevated: string;
    border: string;
    borderStrong: string;
    text: string;
    textSecondary: string;
    textMuted: string;
    primary: string;
    primaryPressed: string;
    primarySoft: string;
    primaryTextOn: string;
    actionText: string;
    accent: string;
    secondary: string;
    amber: string;
    amberPressed: string;
    amberTextOn: string;
    warmSurface: string;
    warmBorder: string;
    focusRing: string;
    danger: string;
    dangerBg: string;
    dangerBorder: string;
    dangerText: string;
    warning: string;
    warningBg: string;
    warningBorder: string;
    warningText: string;
    success: string;
    successBg: string;
    successBorder: string;
    successText: string;
    tabBarBg: string;
    tabBarBorder: string;
    heroGradient: [string, string, string];
    onboardingBgGradient: [string, string, string];
  };
}

export const PALETTE = {
  royalBlue: '#075CD5',
  skyBlue: '#438FFF',
  navyDeep: '#0A1224',
  navySurface: '#111C36',
  iceBlue: '#EAF2FF',
  amberOrange: '#FE9E38',
  // Legacy aliases retained so external imports never break
  oceanTeal: '#075CD5',
  oceanTealDark: '#0C2356',
  steelBlue: '#6FBAFF',
  butterYellow: '#FEEE95',
  warmPeach: '#FFB37C',
} as const;

export const LIGHT_THEME: AstewristTheme = {
  mode: 'light',
  colors: {
    canvas: '#FFFFFF',
    codeSurface: '#FFFFFF',
    webBackdrop: '#EEF2FA',
    surface: '#F8F9FE',
    surfaceMuted: '#EFF2FA',
    surfaceElevated: '#FFFFFF',
    border: '#E8E9F1',
    borderStrong: '#D4D6DD',
    text: '#1F2024',
    textSecondary: '#505B70',
    textMuted: '#606B80',
    primary: '#075CD5',
    primaryPressed: '#0056CC',
    primarySoft: '#EAF2FF',
    actionText: '#0055C5',
    accent: '#006E63',
    primaryTextOn: '#FFFFFF',
    secondary: '#2897FF',
    amber: '#FE9E38',
    amberPressed: '#E68520',
    amberTextOn: '#1F2024',
    warmSurface: '#FFF6EB',
    warmBorder: '#FAD4A6',
    focusRing: '#075CD5',
    danger: '#ED3241',
    dangerBg: '#FFE2E5',
    dangerBorder: '#FFB3BC',
    dangerText: '#B71C2A',
    warning: '#E86339',
    warningBg: '#FFF4E4',
    warningBorder: '#FFD0A6',
    warningText: '#9F3E19',
    success: '#298267',
    successBg: '#E7F4E8',
    successBorder: '#B7E2C6',
    successText: '#1D634E',
    tabBarBg: '#FFFFFF',
    tabBarBorder: '#E8E9F1',
    heroGradient: ['#0D2152', '#0B4DC9', '#257BFF'],
    onboardingBgGradient: ['#FFFFFF', '#F8F9FE', '#FFFFFF'],
  },
};

export const DARK_THEME: AstewristTheme = {
  mode: 'dark',
  colors: {
    canvas: '#0A1224',
    codeSurface: '#080F1E',
    webBackdrop: '#050914',
    surface: '#111C36',
    surfaceMuted: '#172647',
    surfaceElevated: '#1C2E54',
    border: '#1F3259',
    borderStrong: '#2E467A',
    text: '#F4F7FF',
    textSecondary: '#BCCBE6',
    textMuted: '#94A9CC',
    primary: '#438FFF',
    primaryPressed: '#2573EB',
    primarySoft: '#162C59',
    actionText: '#83C5FF',
    accent: '#55DFC8',
    primaryTextOn: '#04152E',
    secondary: '#6FBAFF',
    amber: '#FFA94D',
    amberPressed: '#F0902B',
    amberTextOn: '#0A1224',
    warmSurface: '#211E28',
    warmBorder: '#7A5126',
    focusRing: '#6FBAFF',
    danger: '#FF616D',
    dangerBg: '#2D1626',
    dangerBorder: '#752C40',
    dangerText: '#FFA3AC',
    warning: '#FFB37C',
    warningBg: '#2A1F24',
    warningBorder: '#734B2B',
    warningText: '#FFD1AA',
    success: '#3AC0A0',
    successBg: '#102B36',
    successBorder: '#1E6359',
    successText: '#7AE5CA',
    tabBarBg: '#0D162B',
    tabBarBorder: '#1D2F54',
    heroGradient: ['#0D1B3E', '#17387D', '#286CE0'],
    onboardingBgGradient: ['#0A1224', '#0F1B36', '#0A1224'],
  },
};

export const SPACING = {
  xs: 4,
  sm: 8,
  md: 16,
  lg: 24,
  xl: 32,
} as const;

export const RADII = {
  sm: 10,
  button: 12,
  card: 16,
  lg: 20,
  pill: 999,
} as const;

export const MIN_TOUCH_TARGET = 44;

export const FONTS = {
  regular: 'Inter_400Regular',
  medium: 'Inter_500Medium',
  semibold: 'Inter_600SemiBold',
  bold: 'Inter_700Bold',
  extrabold: 'Inter_800ExtraBold',
  mono: 'JetBrainsMono_500Medium',
} as const;

export const TYPE = {
  display: {
    fontFamily: FONTS.extrabold,
    fontSize: 32,
    lineHeight: 37,
    letterSpacing: -0.8,
  },
  countdown: {
    fontFamily: FONTS.bold,
    fontVariant: ['tabular-nums'] as 'tabular-nums'[],
    fontSize: 52,
    lineHeight: 62,
    letterSpacing: -1,
  },
  h1: {
    fontFamily: FONTS.extrabold,
    fontSize: 24,
    lineHeight: 30,
    letterSpacing: -0.2,
  },
  h2: {
    fontFamily: FONTS.extrabold,
    fontSize: 18,
    lineHeight: 24,
    letterSpacing: -0.1,
  },
  h3: {
    fontFamily: FONTS.extrabold,
    fontSize: 16,
    lineHeight: 22,
  },
  h4: {
    fontFamily: FONTS.bold,
    fontSize: 14,
    lineHeight: 20,
  },
  h5: {
    fontFamily: FONTS.bold,
    fontSize: 12,
    lineHeight: 16,
  },
  bodyL: {
    fontFamily: FONTS.regular,
    fontSize: 15,
    lineHeight: 22,
  },
  bodyM: {
    fontFamily: FONTS.regular,
    fontSize: 14,
    lineHeight: 20,
  },
  bodyS: {
    fontFamily: FONTS.regular,
    fontSize: 12,
    lineHeight: 17,
  },
  caption: {
    fontFamily: FONTS.semibold,
    fontSize: 11,
    lineHeight: 15,
    letterSpacing: 0.6,
  },
} as const;

export function getTheme(mode: ThemeMode): AstewristTheme {
  return mode === 'dark' ? DARK_THEME : LIGHT_THEME;
}
