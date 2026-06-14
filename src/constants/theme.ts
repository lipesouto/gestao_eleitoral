/**
 * Identidade visual do app, alinhada ao site "Apoiadores Dr. Henrique Paes":
 * fundo verde escuro, acento lima, texto branco, fonte Inter.
 * (Os nomes "purple" no Tailwind do site são, na verdade, o verde-lima.)
 */

import '@/global.css';

import { Platform } from 'react-native';

// Paleta verde do site (mesma em light/dark — o app sempre usa a identidade da campanha).
const green = {
  text: '#FFFFFF',
  background: '#0D6343', // brand.dark
  backgroundElement: '#127A53', // brand.gray (cartões/superfícies)
  backgroundSelected: '#189868', // brand.border (inputs/seleção)
  textSecondary: '#A7D9C4', // verde claro suave (texto secundário)
} as const;

export const Colors = {
  light: green,
  dark: green,
} as const;

export type ThemeColor = keyof typeof Colors.light & keyof typeof Colors.dark;

/** Cores de marca para acentos/estados (acento lima com texto escuro, como no site). */
export const Brand = {
  accent: '#D0E332', // brand.purple (lima) — botões, FAB, seleção
  accentSoft: '#E3F545', // brand.purpleLight
  onAccent: '#0D6343', // texto sobre o acento lima
  danger: '#E5484D',
  warn: '#F5A623',
  ok: '#30A46C',
} as const;

export const Fonts = Platform.select({
  ios: {
    sans: 'Inter_400Regular',
    serif: 'ui-serif',
    rounded: 'ui-rounded',
    mono: 'ui-monospace',
  },
  default: {
    sans: 'Inter_400Regular',
    serif: 'serif',
    rounded: 'normal',
    mono: 'monospace',
  },
  web: {
    sans: 'Inter, var(--font-display)',
    serif: 'var(--font-serif)',
    rounded: 'var(--font-rounded)',
    mono: 'var(--font-mono)',
  },
});

export const Spacing = {
  half: 2,
  one: 4,
  two: 8,
  three: 16,
  four: 24,
  five: 32,
  six: 64,
} as const;

export const BottomTabInset = Platform.select({ ios: 50, android: 80 }) ?? 0;
export const MaxContentWidth = 800;
