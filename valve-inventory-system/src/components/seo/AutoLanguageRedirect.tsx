import React, { useEffect, useState } from 'react';
import { SUPPORTED_LANGUAGES, type SupportedLanguage } from '../i18n/i18n';

interface AutoLanguageRedirectProps {
  children: React.ReactNode;
  enabled?: boolean;
  showNotification?: boolean;
  fallbackRoute?: string;
}

/**
 * Componente para redirección automática por idioma del navegador
 */
export const AutoLanguageRedirect: React.FC<AutoLanguageRedirectProps> = ({
  children,
  enabled = true,
  showNotification = false,
  fallbackRoute = '/'
}) => {
  const [redirecting, setRedirecting] = useState(false);
  const [notification, setNotification] = useState<{
    show: boolean;
    message: string;
    language: string;
  }>({ show: false, message: '', language: '' });

  // Detectar idioma preferido del navegador
  const detectPreferredLanguage = (): SupportedLanguage => {
    const browserLang = navigator.language.toLowerCase().split('-')[0];
    
    // Verificar si hay una preferencia guardada
    const savedLanguage = localStorage.getItem('i18nextLng');
    if (savedLanguage && SUPPORTED_LANGUAGES[savedLanguage as SupportedLanguage]) {
      return savedLanguage as SupportedLanguage;
    }

    // Si el idioma del navegador está soportado, usarlo
    if (SUPPORTED_LANGUAGES[browserLang as SupportedLanguage]) {
      return browserLang as SupportedLanguage;
    }

    // Fallback al español
    return 'es';
  };

  // Verificar si necesita redirección
  const checkRedirectNeeded = (): {
    needsRedirect: boolean;
    targetLanguage: SupportedLanguage;
    currentPath: string;
  } => {
    const path = window.location.pathname;
    const savedLanguage = localStorage.getItem('i18nextLng');
    
    // Si ya está en una URL con idioma, no redirigir
    if (path.startsWith('/') && path.length > 2 && path.charAt(1) === '/' && 
        Object.keys(SUPPORTED_LANGUAGES).includes(path.substring(0, 2))) {
      return { needsRedirect: false, targetLanguage: 'es', currentPath: path };
    }

    // Verificar si hay preferencia guardada
    if (savedLanguage && SUPPORTED_LANGUAGES[savedLanguage as SupportedLanguage]) {
      return {
        needsRedirect: path !== `/${savedLanguage}`,
        targetLanguage: savedLanguage as SupportedLanguage,
        currentPath: path
      };
    }

    // Detectar idioma del navegador
    const browserLanguage = detectPreferredLanguage();
    return {
      needsRedirect: path !== `/${browserLanguage}`,
      targetLanguage: browserLanguage,
      currentPath: path
    };
  };

  // Realizar redirección
  const performRedirect = async (targetLanguage: SupportedLanguage, currentPath: string) => {
    setRedirecting(true);
    
    // Crear nueva ruta con prefijo de idioma
    const targetPath = `/${targetLanguage}${currentPath}`;
    
    try {
      // Guardar preferencia
      localStorage.setItem('i18nextLng', targetLanguage);
      
      // Actualizar atributo lang del documento
      document.documentElement.lang = targetLanguage;
      
      // Realizar redirección
      window.history.pushState(null, '', targetPath);
      
      // Disparar evento personalizado para que otros componentes se enteren
      window.dispatchEvent(new CustomEvent('languageChange', {
        detail: { 
          language: targetLanguage, 
          path: targetPath,
          redirected: true 
        }
      }));

      // Mostrar notificación si está habilitada
      if (showNotification) {
        const languageNames: Record<SupportedLanguage, string> = {
          es: 'Español',
          en: 'English',
          fr: 'Français',
          de: 'Deutsch',
          it: 'Italiano',
          pt: 'Português',
          zh: '中文',
          ja: '日本語',
          ar: 'العربية',
          ru: 'Русский'
        };

        setNotification({
          show: true,
          message: `Redirigiendo a la versión en ${languageNames[targetLanguage]}`,
          language: targetLanguage
        });

        // Ocultar notificación después de 3 segundos
        setTimeout(() => {
          setNotification(prev => ({ ...prev, show: false }));
        }, 3000);
      }
      
    } catch (error) {
      console.error('Error during language redirect:', error);
    } finally {
      setRedirecting(false);
    }
  };

  // Efecto principal para manejar redirección automática
  useEffect(() => {
    if (!enabled) return;

    const checkAndRedirect = async () => {
      // Esperar un poco para evitar conflictos con otras inicializaciones
      await new Promise(resolve => setTimeout(resolve, 100));
      
      const { needsRedirect, targetLanguage, currentPath } = checkRedirectNeeded();
      
      if (needsRedirect) {
        await performRedirect(targetLanguage, currentPath);
      }
    };

    checkAndRedirect();
  }, [enabled, window.location.pathname]);

  // Escuchar cambios de ruta para manejar navegación manual
  useEffect(() => {
    const handlePopState = () => {
      if (!enabled) return;
      
      const { needsRedirect, targetLanguage, currentPath } = checkRedirectNeeded();
      if (needsRedirect) {
        performRedirect(targetLanguage, currentPath);
      }
    };

    window.addEventListener('popstate', handlePopState);
    return () => window.removeEventListener('popstate', handlePopState);
  }, [enabled]);

  // Componente de loading durante redirección
  if (redirecting) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-gradient-to-br from-blue-50 to-indigo-100">
        <div className="text-center">
          <div className="relative">
            <div className="w-16 h-16 border-4 border-blue-200 border-t-blue-600 rounded-full animate-spin mx-auto mb-4"></div>
            <div className="absolute top-0 left-0 w-16 h-16 border-4 border-transparent border-t-blue-400 rounded-full animate-pulse"></div>
          </div>
          <h2 className="text-xl font-semibold text-gray-800 mb-2">
            Configurando tu idioma...
          </h2>
          <p className="text-gray-600 text-sm">
            Detectando configuración de idioma del navegador
          </p>
        </div>
      </div>
    );
  }

  return (
    <>
      {children}
      
      {/* Notificación de redirección */}
      {notification.show && (
        <div className="fixed top-4 right-4 z-50 animate-slide-in-right">
          <div className="bg-blue-600 text-white px-6 py-3 rounded-lg shadow-lg flex items-center space-x-3">
            <div className="flex-shrink-0">
              <svg className="w-5 h-5" fill="currentColor" viewBox="0 0 20 20">
                <path fillRule="evenodd" d="M18 10a8 8 0 11-16 0 8 8 0 0116 0zm-7-4a1 1 0 11-2 0 1 1 0 012 0zM9 9a1 1 0 000 2v3a1 1 0 001 1h1a1 1 0 100-2v-3a1 1 0 00-1-1H9z" clipRule="evenodd" />
              </svg>
            </div>
            <div className="flex-1">
              <p className="font-medium">{notification.message}</p>
              <p className="text-xs opacity-90 mt-1">
                Esta preferencia se guardará automáticamente
              </p>
            </div>
            <button
              onClick={() => setNotification(prev => ({ ...prev, show: false }))}
              className="flex-shrink-0 ml-2 text-white hover:text-gray-200 transition-colors"
            >
              <svg className="w-4 h-4" fill="currentColor" viewBox="0 0 20 20">
                <path fillRule="evenodd" d="M4.293 4.293a1 1 0 011.414 0L10 8.586l4.293-4.293a1 1 0 111.414 1.414L11.414 10l4.293 4.293a1 1 0 01-1.414 1.414L10 11.414l-4.293 4.293a1 1 0 01-1.414-1.414L8.586 10 4.293 5.707a1 1 0 010-1.414z" clipRule="evenodd" />
              </svg>
            </button>
          </div>
        </div>
      )}
    </>
  );
};

export default AutoLanguageRedirect;