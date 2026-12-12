import { Platform } from 'react-native';

export const Colors = {
  // Automotive light minimalist palette
  background: '#FAFAFA',
  surface: '#FFFFFF',
  surfaceMuted: '#F4F4F5',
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

export const Shadows = {
  card: Platform.select({
    web: {
      boxShadow: '0 1px 3px rgba(17, 24, 39, 0.05), 0 4px 16px rgba(17, 24, 39, 0.04)',
    } as any,
    ios: {
      shadowColor: '#111827',
      shadowOffset: { width: 0, height: 4 },
      shadowOpacity: 0.06,
      shadowRadius: 12,
    },
    default: {
      elevation: 2,
    },
  }),
  elevated: Platform.select({
    web: {
      boxShadow: '0 8px 30px rgba(17, 24, 39, 0.08)',
    } as any,
    ios: {
      shadowColor: '#111827',
      shadowOffset: { width: 0, height: 8 },
      shadowOpacity: 0.09,
      shadowRadius: 20,
    },
    default: {
      elevation: 4,
    },
  }),
};

export const Layout = {
  maxContentWidth: 1120,
  maxChatWidth: 900,
  desktopBreakpoint: 820,
};
