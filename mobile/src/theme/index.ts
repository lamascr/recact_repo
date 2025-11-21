export * from './colors';
export * from './typography';
export * from './spacing';

export const Theme = {
  colors: {
    primary: '#2563eb',
    background: '#ffffff',
    text: '#1e293b',
    border: '#e2e8f0',
  },
  spacing: {
    xs: 4,
    sm: 8,
    md: 16,
    lg: 24,
    xl: 32,
  },
  borderRadius: {
    sm: 4,
    md: 8,
    lg: 12,
    full: 9999,
  },
} as const;

export type Theme = typeof Theme;