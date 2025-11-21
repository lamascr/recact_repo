import React, { forwardRef } from 'react';
import { useRTL } from '@/hooks/useRTL';
import { type SupportedLanguage } from '@/i18n/config';

// Componente de contenedor RTL
export interface RTLContainerProps extends React.HTMLAttributes<HTMLDivElement> {
  direction?: 'auto' | 'ltr' | 'rtl';
  language?: SupportedLanguage;
  children: React.ReactNode;
}

export const RTLContainer = forwardRef<HTMLDivElement, RTLContainerProps>(
  ({ direction = 'auto', language, className = '', children, ...props }, ref) => {
    const { isRTL } = useRTL();
    const actualDirection = direction === 'auto' ? (isRTL ? 'rtl' : 'ltr') : direction;
    
    return (
      <div
        ref={ref}
        dir={actualDirection}
        lang={language}
        className={className}
        {...props}
      >
        {children}
      </div>
    );
  }
);

RTLContainer.displayName = 'RTLContainer';

// Componente de texto direccional
export interface DirectionalTextProps extends React.HTMLAttributes<HTMLSpanElement> {
  direction?: 'auto' | 'ltr' | 'rtl';
  children: React.ReactNode;
}

export const DirectionalText = forwardRef<HTMLSpanElement, DirectionalTextProps>(
  ({ direction = 'auto', className = '', children, ...props }, ref) => {
    const { isRTL } = useRTL();
    const actualDirection = direction === 'auto' ? (isRTL ? 'rtl' : 'ltr') : direction;
    
    return (
      <span
        ref={ref}
        dir={actualDirection}
        className={className}
        {...props}
      >
        {children}
      </span>
    );
  }
);

DirectionalText.displayName = 'DirectionalText';

// Componente flex direccional
export interface DirectionalFlexProps extends React.HTMLAttributes<HTMLDivElement> {
  children: React.ReactNode;
  reverse?: boolean;
}

export const DirectionalFlex = forwardRef<HTMLDivElement, DirectionalFlexProps>(
  ({ reverse = false, className = '', children, ...props }, ref) => {
    const { isRTL, getDirectionalClasses } = useRTL();
    
    const flexDirection = getDirectionalClasses(
      reverse ? 'flex-row-reverse' : 'flex-row',
      reverse ? 'flex-row' : 'flex-row-reverse'
    );
    
    const justifyContent = getDirectionalClasses(
      reverse ? 'justify-end' : 'justify-start',
      reverse ? 'justify-start' : 'justify-end'
    );
    
    return (
      <div
        ref={ref}
        className={`flex ${flexDirection} ${justifyContent} ${className}`}
        {...props}
      >
        {children}
      </div>
    );
  }
);

DirectionalFlex.displayName = 'DirectionalFlex';

// Componente de spacer direccional
export interface DirectionalSpacerProps extends React.HTMLAttributes<HTMLDivElement> {
  direction?: 'auto' | 'ltr' | 'rtl';
}

export const DirectionalSpacer = forwardRef<HTMLDivElement, DirectionalSpacerProps>(
  ({ direction = 'auto', className = '', ...props }, ref) => {
    const { isRTL, getDirectionalClasses } = useRTL();
    const actualDirection = direction === 'auto' ? (isRTL ? 'rtl' : 'ltr') : direction;
    
    const marginClass = actualDirection === 'rtl' ? 'ml-auto' : 'mr-auto';
    
    return (
      <div
        ref={ref}
        className={`${marginClass} ${className}`}
        {...props}
      />
    );
  }
);

DirectionalSpacer.displayName = 'DirectionalSpacer';

// Componente de layout direccional
export interface DirectionalLayoutProps extends React.HTMLAttributes<HTMLDivElement> {
  children: React.ReactNode;
  sidebarPosition?: 'start' | 'end';
  mainPosition?: 'start' | 'end';
}

export const DirectionalLayout = forwardRef<HTMLDivElement, DirectionalLayoutProps>(
  ({ 
    sidebarPosition = 'start', 
    mainPosition = 'end', 
    className = '', 
    children, 
    ...props 
  }, ref) => {
    const { getDirectionalClasses } = useRTL();
    
    const layoutClasses = getDirectionalClasses(
      // LTR
      sidebarPosition === 'start' && mainPosition === 'end' 
        ? 'flex-row' 
        : 'flex-row-reverse',
      // RTL  
      sidebarPosition === 'start' && mainPosition === 'end'
        ? 'flex-row-reverse'
        : 'flex-row'
    );
    
    return (
      <div
        ref={ref}
        className={`flex ${layoutClasses} ${className}`}
        {...props}
      >
        {children}
      </div>
    );
  }
);

DirectionalLayout.displayName = 'DirectionalLayout';