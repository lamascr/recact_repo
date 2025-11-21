import { TextStyle } from 'react-native';

export const FontFamily = {
  regular: 'System',
  medium: 'System',
  bold: 'System',
  light: 'System',
  // Sans-serif fonts
  sansRegular: 'System',
  sansMedium: 'System',
  sansBold: 'System',
  // If using custom fonts
  // sansRegular: 'OpenSans-Regular',
  // sansMedium: 'OpenSans-SemiBold',
  // sansBold: 'OpenSans-Bold',
} as const;

export const FontSize = {
  xs: 12,
  sm: 14,
  base: 16,
  lg: 18,
  xl: 20,
  '2xl': 24,
  '3xl': 30,
  '4xl': 36,
  '5xl': 48,
} as const;

export const FontWeight = {
  normal: '400' as const,
  medium: '500' as const,
  semibold: '600' as const,
  bold: '700' as const,
} as const;

export const LineHeight = {
  tight: 1.2,
  normal: 1.5,
  relaxed: 1.75,
} as const;

// Typography styles
export const Typography = {
  // Display styles
  displayLarge: {
    fontSize: FontSize['5xl'],
    fontWeight: FontWeight.bold,
    lineHeight: FontSize['5xl'] * LineHeight.tight,
    fontFamily: FontFamily.bold,
  } as TextStyle,
  
  displayMedium: {
    fontSize: FontSize['4xl'],
    fontWeight: FontWeight.bold,
    lineHeight: FontSize['4xl'] * LineHeight.tight,
    fontFamily: FontFamily.bold,
  } as TextStyle,
  
  displaySmall: {
    fontSize: FontSize['3xl'],
    fontWeight: FontWeight.bold,
    lineHeight: FontSize['3xl'] * LineHeight.tight,
    fontFamily: FontFamily.bold,
  } as TextStyle,
  
  // Heading styles
  headingLarge: {
    fontSize: FontSize['2xl'],
    fontWeight: FontWeight.bold,
    lineHeight: FontSize['2xl'] * LineHeight.normal,
    fontFamily: FontFamily.bold,
  } as TextStyle,
  
  headingMedium: {
    fontSize: FontSize.xl,
    fontWeight: FontWeight.semibold,
    lineHeight: FontSize.xl * LineHeight.normal,
    fontFamily: FontFamily.medium,
  } as TextStyle,
  
  headingSmall: {
    fontSize: FontSize.lg,
    fontWeight: FontWeight.semibold,
    lineHeight: FontSize.lg * LineHeight.normal,
    fontFamily: FontFamily.medium,
  } as TextStyle,
  
  // Body styles
  bodyLarge: {
    fontSize: FontSize.lg,
    fontWeight: FontWeight.normal,
    lineHeight: FontSize.lg * LineHeight.normal,
    fontFamily: FontFamily.regular,
  } as TextStyle,
  
  bodyMedium: {
    fontSize: FontSize.base,
    fontWeight: FontWeight.normal,
    lineHeight: FontSize.base * LineHeight.normal,
    fontFamily: FontFamily.regular,
  } as TextStyle,
  
  bodySmall: {
    fontSize: FontSize.sm,
    fontWeight: FontWeight.normal,
    lineHeight: FontSize.sm * LineHeight.normal,
    fontFamily: FontFamily.regular,
  } as TextStyle,
  
  // Label styles
  labelLarge: {
    fontSize: FontSize.base,
    fontWeight: FontWeight.medium,
    lineHeight: FontSize.base * LineHeight.normal,
    fontFamily: FontFamily.medium,
  } as TextStyle,
  
  labelMedium: {
    fontSize: FontSize.sm,
    fontWeight: FontWeight.medium,
    lineHeight: FontSize.sm * LineHeight.normal,
    fontFamily: FontFamily.medium,
  } as TextStyle,
  
  labelSmall: {
    fontSize: FontSize.xs,
    fontWeight: FontWeight.medium,
    lineHeight: FontSize.xs * LineHeight.normal,
    fontFamily: FontFamily.medium,
  } as TextStyle,
} as const;

export type TypographyKey = keyof typeof Typography;