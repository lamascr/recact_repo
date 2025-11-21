import React from 'react';
import { AlertTriangle, RefreshCw, Home } from 'lucide-react';

interface ErrorFallbackProps {
  error: Error;
  resetError: () => void;
}

export function ErrorFallback({ error, resetError }: ErrorFallbackProps) {
  const isNetworkError = error.message.includes('fetch') || error.message.includes('network');
  const isAuthError = error.message.includes('auth') || error.message.includes('unauthorized');

  const handleGoHome = () => {
    window.location.href = '/dashboard';
  };

  const getErrorMessage = () => {
    if (isNetworkError) {
      return {
        title: 'Error de Conexión',
        message: 'No se pudo conectar con el servidor. Verifica tu conexión a internet.',
        icon: AlertTriangle,
        color: 'text-red-500'
      };
    }
    
    if (isAuthError) {
      return {
        title: 'Error de Autenticación',
        message: 'Tu sesión ha expirado. Por favor, inicia sesión nuevamente.',
        icon: AlertTriangle,
        color: 'text-orange-500'
      };
    }

    return {
      title: 'Error Inesperado',
      message: 'Ha ocurrido un error inesperado. Nuestro equipo ha sido notificado.',
      icon: AlertTriangle,
      color: 'text-red-500'
    };
  };

  const errorInfo = getErrorMessage();
  const IconComponent = errorInfo.icon;

  return (
    <div className="min-h-screen flex items-center justify-center bg-gray-50 p-4">
      <div className="max-w-md w-full bg-white rounded-xl shadow-lg p-8 text-center">
        <div className="mb-6">
          <IconComponent className={`h-16 w-16 ${errorInfo.color} mx-auto mb-4`} />
          <h1 className="text-2xl font-bold text-gray-900 mb-2">
            {errorInfo.title}
          </h1>
          <p className="text-gray-600 mb-4">
            {errorInfo.message}
          </p>
          
          {/* Información de debug en desarrollo */}
          {process.env.NODE_ENV === 'development' && (
            <details className="text-left bg-gray-50 rounded-lg p-4 mb-4">
              <summary className="cursor-pointer text-sm font-medium text-gray-700">
                Detalles técnicos (solo desarrollo)
              </summary>
              <pre className="mt-2 text-xs text-gray-600 overflow-auto max-h-32">
                {error.stack}
              </pre>
            </details>
          )}
        </div>

        <div className="flex flex-col sm:flex-row gap-3">
          <button
            onClick={resetError}
            className="flex-1 flex items-center justify-center px-4 py-2 bg-blue-600 text-white rounded-lg hover:bg-blue-700 transition-colors font-medium"
          >
            <RefreshCw className="h-4 w-4 mr-2" />
            Intentar de nuevo
          </button>
          
          <button
            onClick={handleGoHome}
            className="flex-1 flex items-center justify-center px-4 py-2 bg-gray-600 text-white rounded-lg hover:bg-gray-700 transition-colors font-medium"
          >
            <Home className="h-4 w-4 mr-2" />
            Ir al Dashboard
          </button>
        </div>

        <div className="mt-6 pt-4 border-t border-gray-200">
          <p className="text-xs text-gray-500">
            Si el problema persiste, contacta a soporte técnico
          </p>
        </div>
      </div>
    </div>
  );
}

// Hook para manejo de errores más robusto
export function useErrorHandler() {
  const [error, setError] = React.useState<Error | null>(null);

  const resetError = React.useCallback(() => {
    setError(null);
  }, []);

  const handleError = React.useCallback((error: Error | string) => {
    const errorObj = typeof error === 'string' ? new Error(error) : error;
    console.error('Error capturado:', errorObj);
    setError(errorObj);
  }, []);

  return { error, resetError, handleError };
}