export const Colors = {
  primary: '#2563eb',
  primaryDark: '#1d4ed8',
  primaryLight: '#3b82f6',
  secondary: '#64748b',
  accent: '#f59e0b',
  success: '#10b981',
  warning: '#f59e0b',
  error: '#ef4444',
  info: '#3b82f6',
  
  // Background colors
  background: '#ffffff',
  backgroundSecondary: '#f8fafc',
  backgroundTertiary: '#f1f5f9',
  surface: '#ffffff',
  surfaceVariant: '#f8fafc',
  
  // Text colors
  text: '#1e293b',
  textSecondary: '#64748b',
  textDisabled: '#94a3b8',
  textInverse: '#ffffff',
  
  // Border colors
  border: '#e2e8f0',
  borderLight: '#f1f5f9',
  
  // UI states
  disabled: '#e2e8f0',
  focus: '#2563eb',
  selected: '#dbeafe',
  hover: '#f8fafc',
  
  // Gradient colors
  gradientPrimary: ['#2563eb', '#1d4ed8'],
  gradientSecondary: ['#64748b', '#475569'],
  
  // Status colors
  online: '#10b981',
  offline: '#6b7280',
  pending: '#f59e0b',
  error: '#ef4444',
  
  // Inventory specific colors
  valveActive: '#10b981',
  valveInactive: '#6b7280',
  valveMaintenance: '#f59e0b',
  valveWarning: '#f97316',
  valveCritical: '#ef4444',
} as const;

export type ColorScheme = keyof typeof Colors;