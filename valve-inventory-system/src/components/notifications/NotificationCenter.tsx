import React, { useState, useEffect } from 'react';
import {
  Bell,
  CheckCircle,
  X,
  AlertTriangle,
  Info,
  CheckCircle2,
  Clock,
  MapPin,
  Package,
  Thermometer,
  Settings,
  AlertCircle
} from 'lucide-react';
import { formatDistanceToNow } from 'date-fns';
import { es } from 'date-fns/locale';
import { usePushNotifications } from '@/hooks/usePushNotifications';

interface NotificationItem {
  id: string;
  title: string;
  body: string;
  notification_type: string;
  data?: any;
  is_read: boolean;
  created_at: string;
  location_lat?: number;
  location_lng?: number;
  priority?: string;
}

interface NotificationCenterProps {
  isOpen: boolean;
  onClose: () => void;
  className?: string;
}

const NotificationCenter: React.FC<NotificationCenterProps> = ({
  isOpen,
  onClose,
  className = ''
}) => {
  const {
    unreadCount,
    fetchUnreadNotifications,
    markAsRead,
    showLocalNotification
  } = usePushNotifications();

  const [notifications, setNotifications] = useState<NotificationItem[]>([]);
  const [loading, setLoading] = useState(false);
  const [filter, setFilter] = useState<'all' | 'unread' | 'critical'>('all');

  useEffect(() => {
    if (isOpen) {
      loadNotifications();
    }
  }, [isOpen, filter]);

  const loadNotifications = async () => {
    try {
      setLoading(true);
      let allNotifications = await fetchUnreadNotifications();
      
      // Filtrar según el filtro seleccionado
      let filteredNotifications = allNotifications;
      
      if (filter === 'unread') {
        filteredNotifications = allNotifications.filter((n: NotificationItem) => !n.is_read);
      } else if (filter === 'critical') {
        filteredNotifications = allNotifications.filter((n: NotificationItem) => 
          n.priority === 'critical' || n.notification_type.includes('critical')
        );
      }

      setNotifications(filteredNotifications);
    } catch (error) {
      console.error('Error cargando notificaciones:', error);
    } finally {
      setLoading(false);
    }
  };

  const handleNotificationClick = async (notification: NotificationItem) => {
    try {
      // Marcar como leída
      await markAsRead([notification.id]);
      
      // Actualizar estado local
      setNotifications(prev => 
        prev.map(n => n.id === notification.id ? { ...n, is_read: true } : n)
      );

      // Si la notificación tiene datos específicos, mostrar detalles adicionales
      if (notification.data) {
        showNotificationDetails(notification);
      }
    } catch (error) {
      console.error('Error marcando notificación como leída:', error);
    }
  };

  const handleMarkAllAsRead = async () => {
    try {
      const unreadIds = notifications.filter(n => !n.is_read).map(n => n.id);
      if (unreadIds.length > 0) {
        await markAsRead(unreadIds);
        setNotifications(prev => 
          prev.map(n => ({ ...n, is_read: true }))
        );
      }
    } catch (error) {
      console.error('Error marcando todas como leídas:', error);
    }
  };

  const getNotificationIcon = (type: string, priority?: string) => {
    if (priority === 'critical' || type.includes('critical')) {
      return <AlertTriangle className="h-5 w-5 text-red-600" />;
    }

    switch (type) {
      case 'stock_low':
        return <Package className="h-5 w-5 text-orange-600" />;
      case 'iot_alert':
      case 'temperature_high':
      case 'pressure_critical':
        return <Thermometer className="h-5 w-5 text-blue-600" />;
      case 'location_based':
      case 'warehouse_entering':
      case 'warehouse_exiting':
        return <MapPin className="h-5 w-5 text-green-600" />;
      case 'workflow_pending':
        return <Settings className="h-5 w-5 text-purple-600" />;
      case 'security_alert':
        return <AlertCircle className="h-5 w-5 text-red-500" />;
      default:
        return <Info className="h-5 w-5 text-gray-600" />;
    }
  };

  const getNotificationColor = (type: string, priority?: string) => {
    if (priority === 'critical' || type.includes('critical')) {
      return 'border-l-red-500 bg-red-50';
    }

    switch (type) {
      case 'stock_low':
        return 'border-l-orange-500 bg-orange-50';
      case 'iot_alert':
        return 'border-l-blue-500 bg-blue-50';
      case 'location_based':
        return 'border-l-green-500 bg-green-50';
      case 'workflow_pending':
        return 'border-l-purple-500 bg-purple-50';
      case 'security_alert':
        return 'border-l-red-500 bg-red-50';
      default:
        return 'border-l-gray-300 bg-gray-50';
    }
  };

  const showNotificationDetails = (notification: NotificationItem) => {
    // Crear modal o expandir notificación para mostrar detalles
    const details = [];
    
    if (notification.data?.product_name) {
      details.push(`Producto: ${notification.data.product_name}`);
    }
    
    if (notification.data?.current_stock) {
      details.push(`Stock: ${notification.data.current_stock} unidades`);
    }
    
    if (notification.data?.sensor_value) {
      details.push(`Valor: ${notification.data.sensor_value}`);
    }
    
    if (notification.location_lat && notification.location_lng) {
      details.push(`Ubicación: ${notification.location_lat.toFixed(4)}, ${notification.location_lng.toFixed(4)}`);
    }

    if (details.length > 0) {
      showLocalNotification(`${notification.title} - Detalles`, {
        body: details.join('\n'),
        tag: `details-${notification.id}`
      });
    }
  };

  const formatTimeAgo = (dateString: string) => {
    try {
      return formatDistanceToNow(new Date(dateString), { 
        addSuffix: true, 
        locale: es 
      });
    } catch {
      return 'Fecha inválida';
    }
  };

  if (!isOpen) return null;

  return (
    <div className={`fixed inset-0 bg-black bg-opacity-50 z-50 flex items-start justify-end p-4 ${className}`}>
      <div className="bg-white rounded-lg shadow-xl w-full max-w-md h-full max-h-[80vh] flex flex-col">
        {/* Header */}
        <div className="flex items-center justify-between p-4 border-b">
          <div className="flex items-center space-x-2">
            <Bell className="h-5 w-5 text-gray-600" />
            <h2 className="text-lg font-semibold text-gray-900">Notificaciones</h2>
            {unreadCount > 0 && (
              <span className="bg-red-500 text-white text-xs px-2 py-1 rounded-full">
                {unreadCount}
              </span>
            )}
          </div>
          <button
            onClick={onClose}
            className="p-1 hover:bg-gray-100 rounded-full"
          >
            <X className="h-5 w-5 text-gray-500" />
          </button>
        </div>

        {/* Filtros */}
        <div className="p-4 border-b">
          <div className="flex space-x-2">
            {[
              { key: 'all', label: 'Todas' },
              { key: 'unread', label: 'No leídas' },
              { key: 'critical', label: 'Críticas' }
            ].map(({ key, label }) => (
              <button
                key={key}
                onClick={() => setFilter(key as any)}
                className={`px-3 py-1 text-sm rounded-full transition-colors ${
                  filter === key
                    ? 'bg-blue-600 text-white'
                    : 'bg-gray-100 text-gray-700 hover:bg-gray-200'
                }`}
              >
                {label}
              </button>
            ))}
          </div>
          
          {notifications.filter(n => !n.is_read).length > 0 && (
            <button
              onClick={handleMarkAllAsRead}
              className="mt-2 text-sm text-blue-600 hover:text-blue-700 flex items-center space-x-1"
            >
              <CheckCircle2 className="h-4 w-4" />
              <span>Marcar todas como leídas</span>
            </button>
          )}
        </div>

        {/* Lista de Notificaciones */}
        <div className="flex-1 overflow-y-auto">
          {loading ? (
            <div className="flex items-center justify-center p-8">
              <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-blue-600"></div>
            </div>
          ) : notifications.length === 0 ? (
            <div className="flex flex-col items-center justify-center p-8 text-gray-500">
              <Bell className="h-12 w-12 mb-3" />
              <p className="text-sm">No hay notificaciones</p>
              <p className="text-xs text-gray-400 mt-1">
                {filter === 'all' 
                  ? 'Las nuevas notificaciones aparecerán aquí'
                  : `No hay notificaciones ${filter === 'unread' ? 'no leídas' : 'críticas'}`
                }
              </p>
            </div>
          ) : (
            <div className="divide-y">
              {notifications.map((notification) => (
                <div
                  key={notification.id}
                  onClick={() => handleNotificationClick(notification)}
                  className={`p-4 cursor-pointer transition-colors hover:bg-gray-50 ${
                    !notification.is_read ? 'bg-blue-50' : ''
                  } ${getNotificationColor(notification.notification_type, notification.priority)}`}
                >
                  <div className="flex items-start space-x-3">
                    <div className="flex-shrink-0 mt-1">
                      {getNotificationIcon(notification.notification_type, notification.priority)}
                    </div>
                    
                    <div className="flex-1 min-w-0">
                      <div className="flex items-start justify-between">
                        <h3 className={`text-sm font-medium ${
                          !notification.is_read ? 'text-gray-900' : 'text-gray-700'
                        }`}>
                          {notification.title}
                        </h3>
                        {!notification.is_read && (
                          <div className="w-2 h-2 bg-blue-600 rounded-full flex-shrink-0 mt-2"></div>
                        )}
                      </div>
                      
                      <p className="text-sm text-gray-600 mt-1 line-clamp-2">
                        {notification.body}
                      </p>
                      
                      <div className="flex items-center justify-between mt-2">
                        <div className="flex items-center space-x-2 text-xs text-gray-500">
                          <Clock className="h-3 w-3" />
                          <span>{formatTimeAgo(notification.created_at)}</span>
                        </div>
                        
                        {notification.location_lat && notification.location_lng && (
                          <div className="flex items-center space-x-1 text-xs text-gray-500">
                            <MapPin className="h-3 w-3" />
                            <span>GPS</span>
                          </div>
                        )}
                      </div>
                    </div>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>

        {/* Footer */}
        <div className="p-4 border-t bg-gray-50">
          <div className="flex items-center justify-between text-xs text-gray-500">
            <span>Centro de Notificaciones</span>
            <button
              onClick={loadNotifications}
              className="text-blue-600 hover:text-blue-700"
            >
              Actualizar
            </button>
          </div>
        </div>
      </div>
    </div>
  );
};

export default NotificationCenter;