import type { ThemeMode } from '@pabantay/core';

export interface PabantayTheme {
  mode: ThemeMode;
  colors: {
    canvas: string;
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
  oceanTeal: '#1C6387',
  oceanTealDark: '#144B67',
  steelBlue: '#6F9DB4',
  butterYellow: '#FEEE95',
  warmPeach: '#F9C397',
  amberOrange: '#FE9E38',
} as const;

export const LIGHT_THEME: PabantayTheme = {
  mode: 'light',
  colors: {
    canvas: '#F4F8FB',
    webBackdrop: '#DCEBF4',
    surface: '#FFFFFF',
    surfaceMuted: '#EDF4F8',
    surfaceElevated: '#FFFFFF',
    border: '#DCE7EE',
    borderStrong: '#BFD3DF',
    text: '#0F2A3A',
    textSecondary: '#476577',
    textMuted: '#6A8494',
    primary: '#1C6387',
    primaryPressed: '#144B67',
    primarySoft: '#E6F1F7',
    primaryTextOn: '#FFFFFF',
    secondary: '#6F9DB4',
    amber: '#FE9E38',
    amberPressed: '#E68520',
    amberTextOn: '#0F2A3A',
    warmSurface: '#FFF6E6',
    warmBorder: '#F7D29B',
    focusRing: '#FE9E38',
    danger: '#C62828',
    dangerBg: '#FDECEC',
    dangerBorder: '#F5B8B8',
    dangerText: '#9F1D1D',
    warning: '#B4690E',
    warningBg: '#FEF5DC',
    warningBorder: '#F5D487',
    warningText: '#8A4F04',
    success: '#147A4B',
    successBg: '#E6F7EF',
    successBorder: '#B3E5CC',
    successText: '#0F633C',
    tabBarBg: '#FFFFFF',
    tabBarBorder: '#DCE7EE',
    heroGradient: ['#1C6387', '#2A769B', '#E39D4D'],
    onboardingBgGradient: ['#FFF4E4', '#FBE0C2', '#EEF5F9'],
  },
};

export const DARK_THEME: PabantayTheme = {
  mode: 'dark',
  colors: {
    canvas: '#08141B',
    webBackdrop: '#040B10',
    surface: '#102430',
    surfaceMuted: '#163140',
    surfaceElevated: '#173445',
    border: '#1F3E50',
    borderStrong: '#2D556C',
    text: '#F2F8FC',
    textSecondary: '#B3CDDC',
    textMuted: '#7E9FB2',
    primary: '#2B89B8',
    primaryPressed: '#1F6D94',
    primarySoft: '#16384B',
    primaryTextOn: '#FFFFFF',
    secondary: '#7DB4CF',
    amber: '#FFA94D',
    amberPressed: '#F0902B',
    amberTextOn: '#091821',
    warmSurface: '#2A2115',
    warmBorder: '#7D511B',
    focusRing: '#FFA94D',
    danger: '#F87171',
    dangerBg: '#3A171B',
    dangerBorder: '#7A2A32',
    dangerText: '#FCA5A5',
    warning: '#FBBF24',
    warningBg: '#36290F',
    warningBorder: '#755618',
    warningText: '#FDE68A',
    success: '#34D399',
    successBg: '#0E3325',
    successBorder: '#1E664B',
    successText: '#6EE7B7',
    tabBarBg: '#0C1D27',
    tabBarBorder: '#1D394A',
    heroGradient: ['#0D3A52', '#1C6387', '#A66321'],
    onboardingBgGradient: ['#0B1F2A', '#133142', '#262118'],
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
  button: 15,
  card: 21,
  pill: 999,
} as const;

export const MIN_TOUCH_TARGET = 44;

export const FONTS = {
  regular: 'WorkSans_400Regular',
  medium: 'WorkSans_500Medium',
  semibold: 'WorkSans_600SemiBold',
  bold: 'WorkSans_700Bold',
  extrabold: 'WorkSans_800ExtraBold',
  mono: 'JetBrainsMono_500Medium',
} as const;

export function getTheme(mode: ThemeMode): PabantayTheme {
  return mode === 'dark' ? DARK_THEME : LIGHT_THEME;
}
