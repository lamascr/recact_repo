import React, { useState, useEffect } from 'react';
import { 
  Bell, 
  LocationOn, 
  Shield, 
  Settings, 
  TestTube,
  Save,
  RefreshCw,
  CheckCircle,
  XCircle,
  MapPin,
  Smartphone,
  Globe
} from 'lucide-react';
import { usePushNotifications } from '@/hooks/usePushNotifications';

interface NotificationPreferencesProps {
  className?: string;
  onClose?: () => void;
}

const NotificationPreferences: React.FC<NotificationPreferencesProps> = ({ 
  className = '', 
  onClose 
}) => {
  const {
    isSupported,
    permission,
    location,
    unreadCount,
    loading,
    error,
    isLocationEnabled,
    isPushEnabled,
    isGeofencingEnabled,
    requestNotificationPermission,
    requestLocationPermission,
    updateNotificationPermissions,
    registerPushToken,
    sendTestNotification,
    fetchUnreadNotifications,
    showLocalNotification
  } = usePushNotifications();

  const [preferences, setPreferences] = useState({
    browser_push_enabled: false,
    location_enabled: false,
    geofencing_enabled: false,
    geofencing_radius: 100
  });

  const [testResult, setTestResult] = useState<{ type: 'success' | 'error'; message: string } | null>(null);

  useEffect(() => {
    if (permission) {
      setPreferences({
        browser_push_enabled: permission.browser_push_enabled,
        location_enabled: permission.location_enabled,
        geofencing_enabled: permission.geofencing_enabled,
        geofencing_radius: permission.geofencing_radius
      });
    }
  }, [permission]);

  const handlePermissionToggle = async (type: keyof typeof preferences) => {
    try {
      setLoading(true);
      setTestResult(null);

      if (type === 'browser_push_enabled' && !isPushEnabled) {
        const granted = await requestNotificationPermission();
        if (!granted) {
          setTestResult({ type: 'error', message: 'Permisos de notificación denegados' });
          return;
        }
      }

      if (type === 'location_enabled' && !isLocationEnabled) {
        const granted = await requestLocationPermission();
        if (!granted) {
          setTestResult({ type: 'error', message: 'Permisos de ubicación denegados' });
          return;
        }
      }

      // Actualizar preferencias
      const newPreferences = {
        ...preferences,
        [type]: !preferences[type]
      };

      await updateNotificationPermissions(newPreferences);
      setPreferences(newPreferences);

      // Si se habilita push, registrar token
      if (type === 'browser_push_enabled' && newPreferences.browser_push_enabled) {
        await registerPushToken();
      }

      setTestResult({ 
        type: 'success', 
        message: `${type} ${newPreferences[type] ? 'habilitado' : 'deshabilitado'} correctamente` 
      });

    } catch (error) {
      setTestResult({ 
        type: 'error', 
        message: `Error: ${error.message}` 
      });
    } finally {
      setLoading(false);
    }
  };

  const handleTestNotifications = async () => {
    try {
      setLoading(true);
      setTestResult(null);

      // Enviar notificación de prueba
      await sendTestNotification();
      
      setTestResult({ 
        type: 'success', 
        message: 'Notificación de prueba enviada exitosamente' 
      });

      // Mostrar notificación local
      showLocalNotification('🧪 Prueba de Notificaciones', {
        body: 'Si ves esta notificación, el sistema funciona correctamente',
        tag: 'test-notification'
      });

    } catch (error) {
      setTestResult({ 
        type: 'error', 
        message: `Error enviando prueba: ${error.message}` 
      });
    } finally {
      setLoading(false);
    }
  };

  const handleRadiusChange = async (radius: number) => {
    try {
      const newPreferences = { ...preferences, geofencing_radius: radius };
      await updateNotificationPermissions(newPreferences);
      setPreferences(newPreferences);
    } catch (error) {
      console.error('Error actualizando radio:', error);
    }
  };

  if (!isSupported) {
    return (
      <div className={`p-6 bg-red-50 border border-red-200 rounded-lg ${className}`}>
        <div className="flex items-center space-x-2 text-red-800">
          <XCircle className="h-5 w-5" />
          <h3 className="font-semibold">Notificaciones No Soportadas</h3>
        </div>
        <p className="text-red-700 mt-2">
          Este navegador no soporta notificaciones push o geolocalización.
        </p>
      </div>
    );
  }

  return (
    <div className={`bg-white rounded-lg shadow-lg border ${className}`}>
      <div className="p-6 border-b">
        <div className="flex items-center justify-between">
          <div className="flex items-center space-x-3">
            <Bell className="h-6 w-6 text-blue-600" />
            <div>
              <h2 className="text-xl font-bold text-gray-900">
                Configuración de Notificaciones
              </h2>
              <p className="text-sm text-gray-500">
                Gestiona permisos y preferencias de notificaciones push
              </p>
            </div>
          </div>
          
          {unreadCount > 0 && (
            <div className="flex items-center space-x-2 bg-blue-100 text-blue-800 px-3 py-1 rounded-full">
              <span className="text-sm font-medium">{unreadCount}</span>
              <span className="text-xs">no leídas</span>
            </div>
          )}
        </div>
      </div>

      <div className="p-6 space-y-6">
        {/* Estado del Sistema */}
        <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
          <div className="flex items-center space-x-3 p-4 bg-gray-50 rounded-lg">
            <Smartphone className={`h-5 w-5 ${isPushEnabled ? 'text-green-600' : 'text-gray-400'}`} />
            <div>
              <p className="text-sm font-medium text-gray-900">Notificaciones Push</p>
              <p className={`text-xs ${isPushEnabled ? 'text-green-600' : 'text-gray-500'}`}>
                {isPushEnabled ? 'Habilitadas' : 'Deshabilitadas'}
              </p>
            </div>
          </div>

          <div className="flex items-center space-x-3 p-4 bg-gray-50 rounded-lg">
            <MapPin className={`h-5 w-5 ${isLocationEnabled ? 'text-green-600' : 'text-gray-400'}`} />
            <div>
              <p className="text-sm font-medium text-gray-900">Geolocalización</p>
              <p className={`text-xs ${isLocationEnabled ? 'text-green-600' : 'text-gray-500'}`}>
                {isLocationEnabled ? 'Activada' : 'Desactivada'}
              </p>
            </div>
          </div>

          <div className="flex items-center space-x-3 p-4 bg-gray-50 rounded-lg">
            <Globe className={`h-5 w-5 ${isGeofencingEnabled ? 'text-green-600' : 'text-gray-400'}`} />
            <div>
              <p className="text-sm font-medium text-gray-900">Geofencing</p>
              <p className={`text-xs ${isGeofencingEnabled ? 'text-green-600' : 'text-gray-500'}`}>
                {isGeofencingEnabled ? 'Activo' : 'Inactivo'}
              </p>
            </div>
          </div>
        </div>

        {/* Ubicación Actual */}
        {location && (
          <div className="p-4 bg-blue-50 border border-blue-200 rounded-lg">
            <div className="flex items-center space-x-2 text-blue-800">
              <LocationOn className="h-4 w-4" />
              <span className="text-sm font-medium">Ubicación Actual</span>
            </div>
            <p className="text-blue-700 text-sm mt-1">
              Lat: {location.latitude.toFixed(6)}, Lng: {location.longitude.toFixed(6)}
              {location.accuracy && ` (±${location.accuracy.toFixed(0)}m)`}
            </p>
          </div>
        )}

        {/* Configuración de Permisos */}
        <div className="space-y-4">
          <h3 className="text-lg font-semibold text-gray-900 flex items-center space-x-2">
            <Shield className="h-5 w-5" />
            <span>Permisos y Configuración</span>
          </h3>

          {/* Notificaciones Push */}
          <div className="flex items-center justify-between p-4 border rounded-lg">
            <div className="flex-1">
              <div className="flex items-center space-x-2">
                <Bell className="h-5 w-5 text-gray-600" />
                <h4 className="font-medium text-gray-900">Notificaciones Push</h4>
              </div>
              <p className="text-sm text-gray-600 mt-1">
                Recibir notificaciones cuando ocurran alertas importantes
              </p>
            </div>
            <button
              onClick={() => handlePermissionToggle('browser_push_enabled')}
              disabled={loading}
              className={`relative inline-flex h-6 w-11 items-center rounded-full transition-colors ${
                preferences.browser_push_enabled ? 'bg-blue-600' : 'bg-gray-200'
              }`}
            >
              <span
                className={`inline-block h-4 w-4 transform rounded-full bg-white transition-transform ${
                  preferences.browser_push_enabled ? 'translate-x-6' : 'translate-x-1'
                }`}
              />
            </button>
          </div>

          {/* Geolocalización */}
          <div className="flex items-center justify-between p-4 border rounded-lg">
            <div className="flex-1">
              <div className="flex items-center space-x-2">
                <LocationOn className="h-5 w-5 text-gray-600" />
                <h4 className="font-medium text-gray-900">Geolocalización</h4>
              </div>
              <p className="text-sm text-gray-600 mt-1">
                Permitir acceso a la ubicación para notificaciones basadas en ubicación
              </p>
            </div>
            <button
              onClick={() => handlePermissionToggle('location_enabled')}
              disabled={loading}
              className={`relative inline-flex h-6 w-11 items-center rounded-full transition-colors ${
                preferences.location_enabled ? 'bg-blue-600' : 'bg-gray-200'
              }`}
            >
              <span
                className={`inline-block h-4 w-4 transform rounded-full bg-white transition-transform ${
                  preferences.location_enabled ? 'translate-x-6' : 'translate-x-1'
                }`}
              />
            </button>
          </div>

          {/* Geofencing */}
          <div className="flex items-center justify-between p-4 border rounded-lg">
            <div className="flex-1">
              <div className="flex items-center space-x-2">
                <Globe className="h-5 w-5 text-gray-600" />
                <h4 className="font-medium text-gray-900">Geofencing</h4>
              </div>
              <p className="text-sm text-gray-600 mt-1">
                Recibir notificaciones al entrar/salir de áreas específicas
              </p>
            </div>
            <button
              onClick={() => handlePermissionToggle('geofencing_enabled')}
              disabled={loading || !preferences.location_enabled}
              className={`relative inline-flex h-6 w-11 items-center rounded-full transition-colors ${
                preferences.geofencing_enabled && preferences.location_enabled 
                  ? 'bg-blue-600' 
                  : 'bg-gray-200'
              } ${!preferences.location_enabled ? 'opacity-50 cursor-not-allowed' : ''}`}
            >
              <span
                className={`inline-block h-4 w-4 transform rounded-full bg-white transition-transform ${
                  preferences.geofencing_enabled && preferences.location_enabled 
                    ? 'translate-x-6' 
                    : 'translate-x-1'
                }`}
              />
            </button>
          </div>

          {/* Radio de Geofencing */}
          {preferences.geofencing_enabled && (
            <div className="p-4 border rounded-lg bg-blue-50">
              <label className="block text-sm font-medium text-blue-900 mb-2">
                Radio de Detección: {preferences.geofencing_radius} metros
              </label>
              <input
                type="range"
                min="50"
                max="500"
                step="50"
                value={preferences.geofencing_radius}
                onChange={(e) => handleRadiusChange(parseInt(e.target.value))}
                className="w-full h-2 bg-blue-200 rounded-lg appearance-none cursor-pointer"
              />
              <div className="flex justify-between text-xs text-blue-600 mt-1">
                <span>50m</span>
                <span>500m</span>
              </div>
            </div>
          )}
        </div>

        {/* Prueba del Sistema */}
        <div className="p-4 border-2 border-dashed border-gray-300 rounded-lg">
          <div className="flex items-center space-x-2 mb-3">
            <TestTube className="h-5 w-5 text-gray-600" />
            <h4 className="font-medium text-gray-900">Probar Sistema</h4>
          </div>
          <p className="text-sm text-gray-600 mb-4">
            Envía una notificación de prueba para verificar que todo funciona correctamente
          </p>
          <button
            onClick={handleTestNotifications}
            disabled={loading || !preferences.browser_push_enabled}
            className={`inline-flex items-center space-x-2 px-4 py-2 rounded-lg text-sm font-medium transition-colors ${
              preferences.browser_push_enabled
                ? 'bg-blue-600 text-white hover:bg-blue-700'
                : 'bg-gray-200 text-gray-500 cursor-not-allowed'
            }`}
          >
            {loading ? (
              <RefreshCw className="h-4 w-4 animate-spin" />
            ) : (
              <TestTube className="h-4 w-4" />
            )}
            <span>Enviar Notificación de Prueba</span>
          </button>
        </div>

        {/* Resultados de Pruebas */}
        {testResult && (
          <div className={`p-4 rounded-lg border ${
            testResult.type === 'success' 
              ? 'bg-green-50 border-green-200' 
              : 'bg-red-50 border-red-200'
          }`}>
            <div className="flex items-center space-x-2">
              {testResult.type === 'success' ? (
                <CheckCircle className="h-5 w-5 text-green-600" />
              ) : (
                <XCircle className="h-5 w-5 text-red-600" />
              )}
              <span className={`text-sm font-medium ${
                testResult.type === 'success' ? 'text-green-800' : 'text-red-800'
              }`}>
                {testResult.message}
              </span>
            </div>
          </div>
        )}

        {/* Error General */}
        {error && (
          <div className="p-4 bg-red-50 border border-red-200 rounded-lg">
            <div className="flex items-center space-x-2">
              <XCircle className="h-5 w-5 text-red-600" />
              <span className="text-sm font-medium text-red-800">Error: {error}</span>
            </div>
          </div>
        )}
      </div>

      {/* Footer */}
      <div className="px-6 py-4 bg-gray-50 border-t rounded-b-lg">
        <div className="flex justify-between items-center">
          <p className="text-xs text-gray-500">
            Las notificaciones ayudan a mantenerte informado sobre alertas importantes
          </p>
          <button
            onClick={onClose}
            className="text-sm text-blue-600 hover:text-blue-700 font-medium"
          >
            Cerrar
          </button>
        </div>
      </div>
    </div>
  );
};

export default NotificationPreferences;