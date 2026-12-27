import { Platform } from 'react-native';

/**
 * DocuSafe design tokens.
 *
 * The identity borrows from archival stationery: warm paper surfaces, deep
 * forest ink, coral stamp accents, and a serif display face. Status colours
 * carry the expiry language used across the app.
 */

export const Colors = {
  light: {
    background: '#F2F2EA',
    surface: '#FBFBF5',
    surfaceAlt: '#E7EAE0',
    surfaceElevated: '#FFFFFF',
    hero: '#153D32',
    heroDeep: '#0C2921',
    heroFg: '#153D32',
    onHero: '#F7F4E8',
    onHeroMuted: 'rgba(247,244,232,0.66)',
    text: '#14211C',
    textSecondary: '#5A6861',
    textMuted: '#5F6B64',
    border: 'rgba(20,33,28,0.10)',
    borderStrong: 'rgba(20,33,28,0.18)',
    accent: '#C64B31',
    accentPressed: '#A83D27',
    accentSoft: '#F5DDD5',
    onAccent: '#FFFFFF',
    green: '#2D7B58',
    greenSoft: '#DAEADF',
    amber: '#8A5F12',
    amberSoft: '#F3E6C7',
    red: '#B23B2B',
    redSoft: '#F5DAD3',
    neutralSoft: '#E8EAE3',
    input: '#FFFFFF',
    overlay: 'rgba(8,18,14,0.52)',
    shadow: '#0A1C14',
    tabBar: '#FBFBF5',
  },
  dark: {
    background: '#0B1411',
    surface: '#111E19',
    surfaceAlt: '#182A23',
    surfaceElevated: '#15241E',
    hero: '#1B483B',
    heroDeep: '#0F2D26',
    heroFg: '#7FD3B0',
    onHero: '#F7F4E8',
    onHeroMuted: 'rgba(247,244,232,0.66)',
    text: '#F2F1E7',
    textSecondary: '#A7B3AC',
    textMuted: '#76847C',
    border: 'rgba(242,241,231,0.10)',
    borderStrong: 'rgba(242,241,231,0.18)',
    accent: '#E46B4F',
    accentPressed: '#C8563D',
    accentSoft: 'rgba(228,107,79,0.16)',
    onAccent: '#1A0E0A',
    green: '#6AC499',
    greenSoft: 'rgba(106,196,153,0.16)',
    amber: '#E2B45C',
    amberSoft: 'rgba(226,180,92,0.16)',
    red: '#F08A74',
    redSoft: 'rgba(240,138,116,0.16)',
    neutralSoft: '#1B2B25',
    input: '#15241E',
    overlay: 'rgba(0,0,0,0.62)',
    shadow: '#000000',
    tabBar: '#0E1914',
  },
} as const;

export type Theme = { [Key in keyof typeof Colors.light]: string };
export type ThemeColor = keyof Theme;

export const Fonts = {
  display: 'Fraunces_600SemiBold',
  displayMedium: 'Fraunces_500Medium',
  body: 'Manrope_400Regular',
  bodyMedium: 'Manrope_500Medium',
  bodySemibold: 'Manrope_600SemiBold',
  bodyBold: 'Manrope_700Bold',
  bodyExtraBold: 'Manrope_800ExtraBold',
  mono: Platform.select({ ios: 'Menlo', android: 'monospace', default: 'monospace' }) as string,
  // Kept for the starter components that still reference these names.
  sans: 'Manrope_400Regular',
  serif: 'Fraunces_600SemiBold',
  rounded: 'Manrope_600SemiBold',
} as const;

export const Spacing = {
  half: 2,
  one: 4,
  two: 8,
  three: 16,
  four: 24,
  five: 32,
  six: 64,
} as const;

export const Radius = {
  sm: 10,
  md: 14,
  lg: 20,
  xl: 28,
  pill: 999,
} as const;

export const MaxContentWidth = 560;
export const BottomTabInset = 72;

export const HeroStatusColors = {
  valid: '#83D6AC',
  soon: '#F4C862',
  urgent: '#FF967C',
  expired: '#FF967C',
} as const;
