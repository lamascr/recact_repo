import React, { useState, useEffect } from 'react';
import {
  Bell,
  MapPin,
  Settings,
  TestTube,
  Package,
  Thermometer,
  AlertTriangle,
  CheckCircle,
  Clock,
  Smartphone,
  Globe,
  Shield
} from 'lucide-react';

import NotificationPreferences from '@/components/notifications/NotificationPreferences';
import NotificationCenter from '@/components/notifications/NotificationCenter';
import { usePushNotifications } from '@/hooks/usePushNotifications';

const NotificationsDemo: React.FC = () => {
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
    sendTestNotification,
    getCurrentLocation,
    fetchUnreadNotifications
  } = usePushNotifications();

  const [showPreferences, setShowPreferences] = useState(false);
  const [showNotificationCenter, setShowNotificationCenter] = useState(false);
  const [demoResults, setDemoResults] = useState<any[]>([]);

  // Simular diferentes tipos de notificaciones para demostración
  const simulateNotifications = async () => {
    const notifications = [
      {
        type: 'stock_low',
        title: '📦 Stock Bajo Detectado',
        message: 'Válvula de control tiene solo 5 unidades en stock (mínimo: 10)',
        data: {
          product_name: 'Válvula de Control 2"',
          current_stock: 5,
          minimum_stock: 10,
          location: 'Almacén A-12'
        }
      },
      {
        type: 'iot_alert',
        title: '🌡️ Temperatura Crítica',
        message: 'Sensor de temperatura del tanque 3 reporta 85°C (umbral: 80°C)',
        data: {
          device_name: 'Sensor-Tanque-03',
          sensor_type: 'temperature',
          sensor_value: 85,
          threshold_value: 80,
          location: 'Tanque Principal'
        }
      },
      {
        type: 'workflow_pending',
        title: '📋 Workflow Pendiente',
        message: 'Aprobación de pedido #INV-2024-001 pendiente de revisión',
        data: {
          workflow_name: 'Aprobación Pedido',
          assignee: 'Juan Pérez',
          task_description: 'Revisar y aprobar pedido de válvulas',
          due_date: new Date(Date.now() + 24 * 60 * 60 * 1000).toISOString()
        }
      },
      {
        type: 'location_based',
        title: '🏢 Entrando al Almacén',
        message: 'Bienvenido al Almacén Principal - Zona A',
        data: {
          warehouse_name: 'Almacén Principal',
          zone: 'Zona A',
          coordinates: location
        }
      }
    ];

    const results = [];
    
    for (const notification of notifications) {
      try {
        // Simular envío de notificación
        console.log('Simulando notificación:', notification);
        
        // En un entorno real, esto llamaría a la edge function
        await new Promise(resolve => setTimeout(resolve, 500));
        
        results.push({
          ...notification,
          status: 'success',
          timestamp: new Date().toISOString()
        });
      } catch (error) {
        results.push({
          ...notification,
          status: 'error',
          error: error.message,
          timestamp: new Date().toISOString()
        });
      }
    }

    setDemoResults(prev => [...results, ...prev]);
  };

  const testLocationFeatures = async () => {
    if (!location) {
      await getCurrentLocation();
    }

    // Simular verificación de geofencing
    const mockGeofences = [
      { name: 'Almacén Principal', lat: -12.046373, lng: -77.042754, radius: 100 },
      { name: 'Zona de Recepción', lat: -12.046373, lng: -77.042754, radius: 50 },
      { name: 'Área de Mantenimiento', lat: -12.046373, lng: -77.042754, radius: 75 }
    ];

    if (location) {
      const nearbyGeofences = mockGeofences.filter(geofence => {
        const distance = calculateDistance(
          location.latitude,
          location.longitude,
          geofence.lat,
          geofence.lng
        );
        return distance <= geofence.radius;
      });

      setDemoResults(prev => [{
        type: 'geofence_check',
        title: '🔍 Verificación de Geofencing',
        message: `Se encontraron ${nearbyGeofences.length} áreas cercanas`,
        data: { nearbyGeofences, location },
        status: 'success',
        timestamp: new Date().toISOString()
      }, ...prev]);
    }
  };

  const calculateDistance = (lat1: number, lon1: number, lat2: number, lon2: number) => {
    const R = 6371e3; // Radio de la Tierra en metros
    const φ1 = lat1 * Math.PI / 180;
    const φ2 = lat2 * Math.PI / 180;
    const Δφ = (lat2 - lat1) * Math.PI / 180;
    const Δλ = (lon2 - lon1) * Math.PI / 180;

    const a = Math.sin(Δφ/2) * Math.sin(Δφ/2) +
            Math.cos(φ1) * Math.cos(φ2) *
            Math.sin(Δλ/2) * Math.sin(Δλ/2);
    const c = 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1-a));

    return R * c;
  };

  const getStatusIcon = (status: string) => {
    switch (status) {
      case 'success':
        return <CheckCircle className="h-4 w-4 text-green-600" />;
      case 'error':
        return <AlertTriangle className="h-4 w-4 text-red-600" />;
      default:
        return <Clock className="h-4 w-4 text-gray-600" />;
    }
  };

  const getNotificationIcon = (type: string) => {
    switch (type) {
      case 'stock_low':
        return <Package className="h-5 w-5 text-orange-600" />;
      case 'iot_alert':
        return <Thermometer className="h-5 w-5 text-blue-600" />;
      case 'workflow_pending':
        return <Settings className="h-5 w-5 text-purple-600" />;
      case 'location_based':
        return <MapPin className="h-5 w-5 text-green-600" />;
      case 'geofence_check':
        return <Globe className="h-5 w-5 text-cyan-600" />;
      default:
        return <Bell className="h-5 w-5 text-gray-600" />;
    }
  };

  return (
    <div className="min-h-screen bg-gray-50 py-8">
      <div className="max-w-6xl mx-auto px-4">
        {/* Header */}
        <div className="bg-white rounded-lg shadow-sm border p-6 mb-8">
          <div className="flex items-center justify-between">
            <div>
              <h1 className="text-2xl font-bold text-gray-900 flex items-center space-x-3">
                <Bell className="h-8 w-8 text-blue-600" />
                <span>Sistema de Notificaciones Push Geolocalizadas</span>
              </h1>
              <p className="text-gray-600 mt-2">
                Demostración completa del sistema de notificaciones con Firebase/Expo, geolocalización y alertas IoT
              </p>
            </div>
            
            {unreadCount > 0 && (
              <button
                onClick={() => setShowNotificationCenter(true)}
                className="relative bg-blue-600 text-white px-4 py-2 rounded-lg hover:bg-blue-700 transition-colors"
              >
                <Bell className="h-5 w-5 inline mr-2" />
                Notificaciones
                <span className="absolute -top-2 -right-2 bg-red-500 text-white text-xs rounded-full h-5 w-5 flex items-center justify-center">
                  {unreadCount}
                </span>
              </button>
            )}
          </div>
        </div>

        {/* Estado del Sistema */}
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6 mb-8">
          <div className="bg-white p-6 rounded-lg shadow-sm border">
            <div className="flex items-center space-x-3">
              <Smartphone className={`h-6 w-6 ${isSupported ? 'text-green-600' : 'text-red-600'}`} />
              <div>
                <h3 className="font-semibold text-gray-900">Compatibilidad</h3>
                <p className={`text-sm ${isSupported ? 'text-green-600' : 'text-red-600'}`}>
                  {isSupported ? 'Soportado' : 'No soportado'}
                </p>
              </div>
            </div>
          </div>

          <div className="bg-white p-6 rounded-lg shadow-sm border">
            <div className="flex items-center space-x-3">
              <Bell className={`h-6 w-6 ${isPushEnabled ? 'text-green-600' : 'text-gray-400'}`} />
              <div>
                <h3 className="font-semibold text-gray-900">Notificaciones Push</h3>
                <p className={`text-sm ${isPushEnabled ? 'text-green-600' : 'text-gray-500'}`}>
                  {isPushEnabled ? 'Activadas' : 'Desactivadas'}
                </p>
              </div>
            </div>
          </div>

          <div className="bg-white p-6 rounded-lg shadow-sm border">
            <div className="flex items-center space-x-3">
              <MapPin className={`h-6 w-6 ${isLocationEnabled ? 'text-green-600' : 'text-gray-400'}`} />
              <div>
                <h3 className="font-semibold text-gray-900">Geolocalización</h3>
                <p className={`text-sm ${isLocationEnabled ? 'text-green-600' : 'text-gray-500'}`}>
                  {isLocationEnabled ? 'Activada' : 'Desactivada'}
                </p>
              </div>
            </div>
          </div>

          <div className="bg-white p-6 rounded-lg shadow-sm border">
            <div className="flex items-center space-x-3">
              <Globe className={`h-6 w-6 ${isGeofencingEnabled ? 'text-green-600' : 'text-gray-400'}`} />
              <div>
                <h3 className="font-semibold text-gray-900">Geofencing</h3>
                <p className={`text-sm ${isGeofencingEnabled ? 'text-green-600' : 'text-gray-500'}`}>
                  {isGeofencingEnabled ? 'Activo' : 'Inactivo'}
                </p>
              </div>
            </div>
          </div>
        </div>

        {/* Ubicación Actual */}
        {location && (
          <div className="bg-blue-50 border border-blue-200 rounded-lg p-6 mb-8">
            <div className="flex items-center space-x-3 mb-2">
              <MapPin className="h-5 w-5 text-blue-600" />
              <h3 className="font-semibold text-blue-900">Ubicación Actual</h3>
            </div>
            <p className="text-blue-700">
              Lat: {location.latitude.toFixed(6)}, Lng: {location.longitude.toFixed(6)}
              {location.accuracy && ` (±${location.accuracy.toFixed(0)}m de precisión)`}
            </p>
          </div>
        )}

        {/* Panel de Control */}
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-8 mb-8">
          {/* Configuración */}
          <div className="bg-white rounded-lg shadow-sm border p-6">
            <h2 className="text-xl font-bold text-gray-900 mb-4 flex items-center space-x-2">
              <Settings className="h-6 w-6" />
              <span>Configuración del Sistema</span>
            </h2>
            
            <div className="space-y-4">
              <button
                onClick={() => setShowPreferences(true)}
                className="w-full bg-blue-600 text-white px-4 py-3 rounded-lg hover:bg-blue-700 transition-colors flex items-center justify-center space-x-2"
              >
                <Settings className="h-5 w-5" />
                <span>Configurar Preferencias</span>
              </button>
              
              <button
                onClick={sendTestNotification}
                disabled={!isPushEnabled || loading}
                className={`w-full px-4 py-3 rounded-lg transition-colors flex items-center justify-center space-x-2 ${
                  isPushEnabled && !loading
                    ? 'bg-green-600 text-white hover:bg-green-700'
                    : 'bg-gray-200 text-gray-500 cursor-not-allowed'
                }`}
              >
                <TestTube className="h-5 w-5" />
                <span>Enviar Notificación de Prueba</span>
              </button>
              
              <button
                onClick={testLocationFeatures}
                disabled={!isLocationEnabled || loading}
                className={`w-full px-4 py-3 rounded-lg transition-colors flex items-center justify-center space-x-2 ${
                  isLocationEnabled && !loading
                    ? 'bg-purple-600 text-white hover:bg-purple-700'
                    : 'bg-gray-200 text-gray-500 cursor-not-allowed'
                }`}
              >
                <Globe className="h-5 w-5" />
                <span>Probar Geofencing</span>
              </button>
            </div>
          </div>

          {/* Simulador de Notificaciones */}
          <div className="bg-white rounded-lg shadow-sm border p-6">
            <h2 className="text-xl font-bold text-gray-900 mb-4 flex items-center space-x-2">
              <TestTube className="h-6 w-6" />
              <span>Simulador de Notificaciones</span>
            </h2>
            
            <p className="text-gray-600 mb-4">
              Genera diferentes tipos de notificaciones para probar el sistema:
            </p>
            
            <button
              onClick={simulateNotifications}
              disabled={!isPushEnabled || loading}
              className={`w-full px-4 py-3 rounded-lg transition-colors flex items-center justify-center space-x-2 ${
                isPushEnabled && !loading
                  ? 'bg-orange-600 text-white hover:bg-orange-700'
                  : 'bg-gray-200 text-gray-500 cursor-not-allowed'
              }`}
            >
              <Package className="h-5 w-5" />
              <span>Simular Notificaciones del Sistema</span>
            </button>
            
            <div className="mt-4 text-sm text-gray-500">
              <p>• Alertas de stock bajo</p>
              <p>• Notificaciones IoT (sensores)</p>
              <p>• Workflows pendientes</p>
              <p>• Alertas de ubicación</p>
            </div>
          </div>
        </div>

        {/* Resultados de Demostración */}
        {demoResults.length > 0 && (
          <div className="bg-white rounded-lg shadow-sm border p-6">
            <h2 className="text-xl font-bold text-gray-900 mb-4 flex items-center space-x-2">
              <Shield className="h-6 w-6" />
              <span>Resultados de Demostración</span>
            </h2>
            
            <div className="space-y-4 max-h-96 overflow-y-auto">
              {demoResults.map((result, index) => (
                <div key={index} className="border rounded-lg p-4 hover:bg-gray-50">
                  <div className="flex items-start space-x-3">
                    <div className="flex-shrink-0">
                      {getNotificationIcon(result.type)}
                    </div>
                    
                    <div className="flex-1">
                      <div className="flex items-center space-x-2">
                        <h4 className="font-medium text-gray-900">{result.title}</h4>
                        {getStatusIcon(result.status)}
                      </div>
                      
                      <p className="text-sm text-gray-600 mt-1">{result.message}</p>
                      
                      {result.data && (
                        <div className="mt-2 p-2 bg-gray-50 rounded text-xs">
                          <pre className="whitespace-pre-wrap">
                            {JSON.stringify(result.data, null, 2)}
                          </pre>
                        </div>
                      )}
                      
                      <p className="text-xs text-gray-400 mt-2">
                        {new Date(result.timestamp).toLocaleString()}
                      </p>
                    </div>
                  </div>
                </div>
              ))}
            </div>
          </div>
        )}

        {/* Error Display */}
        {error && (
          <div className="bg-red-50 border border-red-200 rounded-lg p-4 mt-8">
            <div className="flex items-center space-x-2">
              <AlertTriangle className="h-5 w-5 text-red-600" />
              <span className="text-red-800 font-medium">Error: {error}</span>
            </div>
          </div>
        )}

        {/* Componentes Modales */}
        {showPreferences && (
          <div className="fixed inset-0 bg-black bg-opacity-50 z-50 flex items-center justify-center p-4">
            <div className="w-full max-w-2xl">
              <NotificationPreferences onClose={() => setShowPreferences(false)} />
            </div>
          </div>
        )}

        {showNotificationCenter && (
          <NotificationCenter
            isOpen={showNotificationCenter}
            onClose={() => setShowNotificationCenter(false)}
          />
        )}
      </div>
    </div>
  );
};

export default NotificationsDemo;