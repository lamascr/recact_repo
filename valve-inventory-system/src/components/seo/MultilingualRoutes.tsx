import React from 'react';
import { BrowserRouter, Routes, Route, Navigate } from 'react-router-dom';
import { useEffect } from 'react';
import { SUPPORTED_LANGUAGES, type SupportedLanguage } from '../i18n/i18n';

interface MultilingualRouteConfig {
  [key: string]: {
    [lang in SupportedLanguage]?: React.ComponentType<any>;
  };
}

interface MultilingualRoutesProps {
  children: React.ReactNode;
  routes: MultilingualRouteConfig;
  enableLanguagePrefix?: boolean;
  defaultLanguage?: SupportedLanguage;
}

/**
 * Sistema de routing multiidioma que maneja prefijos de idioma automáticamente
 */
export const MultilingualRoutes: React.FC<MultilingualRoutesProps> = ({
  children,
  routes,
  enableLanguagePrefix = true,
  defaultLanguage = 'es'
}) => {
  // Extraer idioma de la ruta actual
  const getLanguageFromPath = (pathname: string): SupportedLanguage => {
    if (!enableLanguagePrefix) return defaultLanguage;
    
    const segments = pathname.split('/').filter(Boolean);
    const firstSegment = segments[0];
    
    if (firstSegment && SUPPORTED_LANGUAGES[firstSegment as SupportedLanguage]) {
      return firstSegment as SupportedLanguage;
    }
    
    return defaultLanguage;
  };

  // Generar rutas para cada idioma
  const generateRoutes = () => {
    const languageRoutes: React.ReactElement[] = [];
    
    Object.keys(SUPPORTED_LANGUAGES).forEach(lang => {
      const language = lang as SupportedLanguage;
      
      Object.entries(routes).forEach(([routePath, routeComponents]) => {
        const Component = routeComponents[language];
        
        if (Component) {
          const fullPath = enableLanguagePrefix ? `/${language}${routePath}` : routePath;
          
          languageRoutes.push(
            <Route
              key={`${language}-${routePath}`}
              path={fullPath}
              element={<Component />}
            />
          );
        }
      });
    });
    
    return languageRoutes;
  };

  // Crear rutas catch-all para redirección automática
  const createFallbackRoutes = () => {
    if (!enableLanguagePrefix) return [];
    
    return Object.keys(routes).map(routePath => (
      <Route
        key={`fallback-${routePath}`}
        path={routePath}
        element={<NavigateToLanguageRoute routePath={routePath} />}
      />
    ));
  };

  return (
    <Routes>
      {/* Rutas específicas por idioma */}
      {generateRoutes()}
      
      {/* Rutas de fallback para redirección automática */}
      {createFallbackRoutes()}
      
      {/* Children props para rutas adicionales */}
      {children}
    </Routes>
  );
};

/**
 * Componente para redirigir a la ruta con prefijo de idioma
 */
const NavigateToLanguageRoute: React.FC<{ routePath: string }> = ({ routePath }) => {
  const getPreferredLanguage = (): SupportedLanguage => {
    // Verificar preferencia guardada
    const savedLanguage = localStorage.getItem('i18nextLng');
    if (savedLanguage && SUPPORTED_LANGUAGES[savedLanguage as SupportedLanguage]) {
      return savedLanguage as SupportedLanguage;
    }
    
    // Detectar idioma del navegador
    const browserLang = navigator.language.toLowerCase().split('-')[0];
    return (SUPPORTED_LANGUAGES[browserLang as SupportedLanguage] ? browserLang : 'es') as SupportedLanguage;
  };

  useEffect(() => {
    const preferredLanguage = getPreferredLanguage();
    const targetPath = `/${preferredLanguage}${routePath}`;
    
    // Guardar preferencia
    localStorage.setItem('i18nextLng', preferredLanguage);
    
    // Actualizar atributo lang
    document.documentElement.lang = preferredLanguage;
    
    // Redirigir
    window.history.pushState(null, '', targetPath);
    
    // Disparar evento personalizado
    window.dispatchEvent(new CustomEvent('languageChange', {
      detail: { language: preferredLanguage, path: targetPath }
    }));
  }, [routePath]);

  return (
    <div className="min-h-screen flex items-center justify-center bg-gray-50">
      <div className="text-center">
        <div className="animate-spin rounded-full h-12 w-12 border-t-2 border-b-2 border-blue-600 mx-auto mb-4"></div>
        <p className="text-gray-600">Configurando idioma...</p>
      </div>
    </div>
  );
};

/**
 * Hook para obtener la ruta en el idioma actual
 */
export const useCurrentRoute = () => {
  const getCurrentLanguage = (): SupportedLanguage => {
    const pathname = window.location.pathname;
    const segments = pathname.split('/').filter(Boolean);
    const firstSegment = segments[0];
    
    if (firstSegment && SUPPORTED_LANGUAGES[firstSegment as SupportedLanguage]) {
      return firstSegment as SupportedLanguage;
    }
    
    return 'es';
  };

  const getCurrentRoutePath = (): string => {
    const pathname = window.location.pathname;
    const segments = pathname.split('/').filter(Boolean);
    
    // Si el primer segmento es un idioma, removerlo
    if (segments[0] && SUPPORTED_LANGUAGES[segments[0] as SupportedLanguage]) {
      return '/' + segments.slice(1).join('/');
    }
    
    return pathname;
  };

  const translateRoute = (targetLanguage: SupportedLanguage, routePath?: string): string => {
    const currentPath = routePath || getCurrentRoutePath();
    return `/${targetLanguage}${currentPath}`;
  };

  return {
    currentLanguage: getCurrentLanguage(),
    currentRoutePath: getCurrentRoutePath(),
    translateRoute,
    isLanguagePrefixed: () => {
      const segments = window.location.pathname.split('/').filter(Boolean);
      return segments[0] && SUPPORTED_LANGUAGES[segments[0] as SupportedLanguage];
    }
  };
};

/**
 * Componente wrapper para páginas que manejan automáticamente SEO multiidioma
 */
interface SEOOptimizedPageProps {
  children: React.ReactNode;
  routePath: string;
  enableAutoRedirect?: boolean;
}

export const SEOOptimizedPage: React.FC<SEOOptimizedPageProps> = ({
  children,
  routePath,
  enableAutoRedirect = true
}) => {
  const { currentLanguage } = useCurrentRoute();

  useEffect(() => {
    // Actualizar atributo lang del documento
    document.documentElement.lang = currentLanguage;
    
    // Actualizar meta información adicional si es necesario
    const existingMeta = document.querySelector('meta[name="page-route"]');
    if (existingMeta) {
      existingMeta.setAttribute('content', routePath);
    } else {
      const meta = document.createElement('meta');
      meta.name = 'page-route';
      meta.content = routePath;
      document.head.appendChild(meta);
    }
  }, [currentLanguage, routePath]);

  useEffect(() => {
    if (enableAutoRedirect) {
      const pathname = window.location.pathname;
      const hasLanguagePrefix = pathname.split('/').filter(Boolean)[0] && 
                               SUPPORTED_LANGUAGES[pathname.split('/').filter(Boolean)[0] as SupportedLanguage];
      
      if (!hasLanguagePrefix) {
        const preferredLanguage = localStorage.getItem('i18nextLng') || navigator.language.split('-')[0] || 'es';
        const targetPath = `/${preferredLanguage}${pathname}`;
        window.history.pushState(null, '', targetPath);
      }
    }
  }, [enableAutoRedirect]);

  return <>{children}</>;
};

export default MultilingualRoutes;