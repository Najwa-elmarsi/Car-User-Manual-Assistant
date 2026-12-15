import { Platform, ViewStyle } from 'react-native';

export const Colors = {
  // Automotive light minimalist palette
  background: '#F8F9FB',
  surface: '#FFFFFF',
  surfaceMuted: '#F3F4F6',
  surfaceSubtle: '#F9FAFB',

  // Primary charcoal ink
  primary: '#111827',
  primarySoft: '#1F2937',
  primaryLight: '#374151',

  // Precision crimson automotive accent
  accent: '#DC2626',
  accentHover: '#B91C1C',
  accentSoft: '#FEF2F2',
  accentBorder: '#FECACA',

  // Typography hierarchy
  textPrimary: '#111827',
  textSecondary: '#4B5563',
  textMuted: '#6B7280',
  textSubtle: '#9CA3AF',

  // Borders & hairlines
  border: '#E5E7EB',
  borderStrong: '#D1D5DB',

  // Semantic statuses
  success: '#15803D',
  successBg: '#F0FDF4',
  successBorder: '#BBF7D0',

  warning: '#B45309',
  warningBg: '#FFFBEB',
  warningBorder: '#FDE68A',

  danger: '#B91C1C',
  dangerBg: '#FEF2F2',
  dangerBorder: '#FECACA',

  info: '#1D4ED8',
  infoBg: '#EFF6FF',
  infoBorder: '#BFDBFE',
};

export const Spacing = {
  xs: 4,
  sm: 8,
  md: 12,
  lg: 16,
  xl: 20,
  xxl: 24,
} as const;

export const Radius = {
  sm: 8,
  md: 12,
  lg: 16,
  xl: 20,
  pill: 999,
} as const;

export const Shadows: { card: ViewStyle; elevated: ViewStyle } = {
  card: Platform.select<ViewStyle>({
    ios: {
      shadowColor: '#111827',
      shadowOffset: { width: 0, height: 2 },
      shadowOpacity: 0.06,
      shadowRadius: 8,
    },
    android: {
      elevation: 2,
      shadowColor: '#111827',
    },
    default: {
      elevation: 2,
    },
  })!,
  elevated: Platform.select<ViewStyle>({
    ios: {
      shadowColor: '#111827',
      shadowOffset: { width: 0, height: 6 },
      shadowOpacity: 0.12,
      shadowRadius: 16,
    },
    android: {
      elevation: 5,
      shadowColor: '#111827',
    },
    default: {
      elevation: 5,
    },
  })!,
};
