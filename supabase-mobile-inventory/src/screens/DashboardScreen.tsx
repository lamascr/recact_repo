import React, { useEffect, useState } from 'react';
import {
  View,
  Text,
  StyleSheet,
  ScrollView,
  TouchableOpacity,
} from 'react-native';
import { useApp } from '../context/AppContext';
import { useProducts } from '../hooks/useData';
import { useAlerts } from '../hooks/useData';
import { useOfflineSync } from '../hooks/useOfflineSync';
import { useNotifications } from '../hooks/useData';
import { 
  Button, 
  Card, 
  StatusIndicator, 
  SyncIndicator, 
  Header 
} from '../components/UI';
import { MobileAPIService } from '../services/api';

interface DashboardScreenProps {
  onNavigate: (screen: string, params?: any) => void;
}

export function DashboardScreen({ onNavigate }: DashboardScreenProps) {
  const { state } = useApp();
  const { products } = useProducts({ limit: 10 });
  const { alerts, unreadCount } = useAlerts({ is_read: false });
  const { isOnline, isConnected, pendingChanges } = useOfflineSync();
  const { notifications, unreadCount: notificationCount } = useNotifications({ 
    is_read: false 
  });
  
  const [stats, setStats] = useState({
    totalProducts: 0,
    lowStockItems: 0,
    activeAlerts: 0,
    pendingMovements: 0,
  });

  // Cargar estadísticas
  useEffect(() => {
    loadStats();
  }, []);

  const loadStats = async () => {
    try {
      const [
        productsCount,
        lowStockItems,
        activeAlerts,
        movements
      ] = await Promise.all([
        MobileAPIService.getProducts({ limit: 1 }).then(result => {
          // Obtener el conteo total desde la respuesta original
          return result.length; // Simulación - en producción usar count()
        }),
        MobileAPIService.getLowStockItems(100),
        MobileAPIService.getAlerts({ is_read: false }),
        MobileAPIService.getInventoryMovements({ limit: 10 }),
      ]);

      setStats({
        totalProducts: productsCount,
        lowStockItems: lowStockItems.length,
        activeAlerts: activeAlerts.length,
        pendingMovements: movements.length,
      });
    } catch (error) {
      console.error('Error loading stats:', error);
    }
  };

  const getConnectionStatus = (): 'online' | 'offline' | 'syncing' | 'error' => {
    if (!isOnline) return 'offline';
    if (pendingChanges > 0) return 'syncing';
    return 'online';
  };

  const quickActions = [
    {
      title: 'Escanear Producto',
      icon: '📱',
      color: '#007AFF',
      action: () => onNavigate('Scanner'),
    },
    {
      title: 'Actualizar Stock',
      icon: '📦',
      color: '#34C759',
      action: () => onNavigate('StockUpdate'),
    },
    {
      title: 'Crear Alerta',
      icon: '⚠️',
      color: '#FF9500',
      action: () => onNavigate('CreateAlert'),
    },
    {
      title: 'Ver Reportes',
      icon: '📊',
      color: '#5856D6',
      action: () => onNavigate('Reports'),
    },
  ];

  const recentAlerts = alerts.slice(0, 3);
  const recentProducts = products.slice(0, 3);

  return (
    <ScrollView style={styles.container}>
      <Header
        title="Dashboard"
        subtitle={`Hola, ${state.user?.full_name || 'Usuario'}`}
        leftComponent={
          <TouchableOpacity onPress={() => onNavigate('Settings')}>
            <Text style={styles.headerIcon}>⚙️</Text>
          </TouchableOpacity>
        }
        rightComponent={
          <TouchableOpacity onPress={() => onNavigate('Notifications')}>
            <Text style={styles.headerIcon}>
              🔔
              {notificationCount > 0 && (
                <Text style={styles.badge}>{notificationCount}</Text>
              )}
            </Text>
          </TouchableOpacity>
        }
      />

      {/* Indicadores de estado */}
      <View style={styles.statusSection}>
        <StatusIndicator 
          status={getConnectionStatus()}
          text={`Conectado: ${isConnected ? 'Sí' : 'No'}`}
        />
        <SyncIndicator
          pendingChanges={pendingChanges}
          isSyncing={getConnectionStatus() === 'syncing'}
          lastSyncTime={new Date().toISOString()}
        />
      </View>

      {/* Tarjetas de estadísticas */}
      <View style={styles.statsSection}>
        <Text style={styles.sectionTitle}>Estadísticas</Text>
        <View style={styles.statsGrid}>
          <Card style={styles.statCard}>
            <Text style={styles.statNumber}>{stats.totalProducts}</Text>
            <Text style={styles.statLabel}>Productos</Text>
          </Card>
          
          <Card style={styles.statCard}>
            <Text style={[styles.statNumber, styles.warningText]}>
              {stats.lowStockItems}
            </Text>
            <Text style={styles.statLabel}>Stock Bajo</Text>
          </Card>
          
          <Card style={styles.statCard}>
            <Text style={[styles.statNumber, styles.dangerText]}>
              {stats.activeAlerts}
            </Text>
            <Text style={styles.statLabel}>Alertas</Text>
          </Card>
          
          <Card style={styles.statCard}>
            <Text style={[styles.statNumber, styles.infoText]}>
              {stats.pendingMovements}
            </Text>
            <Text style={styles.statLabel}>Movimientos</Text>
          </Card>
        </View>
      </View>

      {/* Acciones rápidas */}
      <View style={styles.actionsSection}>
        <Text style={styles.sectionTitle}>Acciones Rápidas</Text>
        <View style={styles.actionsGrid}>
          {quickActions.map((action, index) => (
            <TouchableOpacity
              key={index}
              style={[styles.actionCard, { backgroundColor: action.color }]}
              onPress={action.action}
            >
              <Text style={styles.actionIcon}>{action.icon}</Text>
              <Text style={styles.actionTitle}>{action.title}</Text>
            </TouchableOpacity>
          ))}
        </View>
      </View>

      {/* Alertas recientes */}
      {recentAlerts.length > 0 && (
        <View style={styles.section}>
          <View style={styles.sectionHeader}>
            <Text style={styles.sectionTitle}>Alertas Recientes</Text>
            <TouchableOpacity onPress={() => onNavigate('Alerts')}>
              <Text style={styles.seeAllText}>Ver todas</Text>
            </TouchableOpacity>
          </View>
          
          {recentAlerts.map((alert, index) => (
            <Card key={index} style={styles.alertCard}>
              <View style={styles.alertHeader}>
                <Text style={[
                  styles.alertSeverity,
                  { color: getSeverityColor(alert.severity) }
                ]}>
                  {alert.severity.toUpperCase()}
                </Text>
                <Text style={styles.alertTime}>
                  {new Date(alert.triggered_at).toLocaleTimeString('es-ES', {
                    hour: '2-digit',
                    minute: '2-digit'
                  })}
                </Text>
              </View>
              <Text style={styles.alertTitle}>{alert.title}</Text>
              {alert.message && (
                <Text style={styles.alertMessage} numberOfLines={2}>
                  {alert.message}
                </Text>
              )}
            </Card>
          ))}
        </View>
      )}

      {/* Productos recientes */}
      {recentProducts.length > 0 && (
        <View style={styles.section}>
          <View style={styles.sectionHeader}>
            <Text style={styles.sectionTitle}>Productos Recientes</Text>
            <TouchableOpacity onPress={() => onNavigate('Products')}>
              <Text style={styles.seeAllText}>Ver todos</Text>
            </TouchableOpacity>
          </View>
          
          {recentProducts.map((product, index) => (
            <Card key={index} style={styles.productCard}>
              <View style={styles.productInfo}>
                <Text style={styles.productName}>{product.name}</Text>
                <Text style={styles.productSku}>{product.sku}</Text>
              </View>
              <View style={styles.productStock}>
                <Text style={[
                  styles.stockText,
                  { color: product.stock_current <= product.stock_minimum ? '#FF3B30' : '#34C759' }
                ]}>
                  Stock: {product.stock_current} {product.unit_measure}
                </Text>
              </View>
            </Card>
          ))}
        </View>
      )}

      {/* Sección de navegación */}
      <View style={styles.navigationSection}>
        <Button
          title="Ir a Productos"
          onPress={() => onNavigate('Products')}
          variant="outline"
          style={styles.navButton}
        />
        <Button
          title="Ver Inventario"
          onPress={() => onNavigate('Inventory')}
          variant="outline"
          style={styles.navButton}
        />
      </View>
    </ScrollView>
  );
}

function getSeverityColor(severity: string): string {
  switch (severity) {
    case 'critical': return '#FF3B30';
    case 'high': return '#FF9500';
    case 'medium': return '#FFCC00';
    case 'low': return '#34C759';
    default: return '#8E8E93';
  }
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#F2F2F7',
  },
  headerIcon: {
    fontSize: 24,
    color: '#FFFFFF',
  },
  badge: {
    fontSize: 12,
    color: '#FF3B30',
    fontWeight: 'bold',
  },
  statusSection: {
    padding: 16,
    gap: 8,
  },
  statsSection: {
    padding: 16,
  },
  sectionTitle: {
    fontSize: 18,
    fontWeight: '600',
    color: '#000000',
    marginBottom: 12,
  },
  statsGrid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 8,
  },
  statCard: {
    flex: 1,
    minWidth: '45%',
    alignItems: 'center',
    padding: 16,
    marginBottom: 8,
  },
  statNumber: {
    fontSize: 24,
    fontWeight: 'bold',
    color: '#007AFF',
  },
  statLabel: {
    fontSize: 12,
    color: '#8E8E93',
    marginTop: 4,
  },
  warningText: {
    color: '#FF9500',
  },
  dangerText: {
    color: '#FF3B30',
  },
  infoText: {
    color: '#5856D6',
  },
  actionsSection: {
    padding: 16,
  },
  actionsGrid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 12,
  },
  actionCard: {
    flex: 1,
    minWidth: '40%',
    alignItems: 'center',
    padding: 16,
    borderRadius: 12,
    marginBottom: 8,
  },
  actionIcon: {
    fontSize: 24,
    marginBottom: 8,
  },
  actionTitle: {
    color: '#FFFFFF',
    fontSize: 14,
    fontWeight: '500',
    textAlign: 'center',
  },
  section: {
    padding: 16,
  },
  sectionHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 12,
  },
  seeAllText: {
    color: '#007AFF',
    fontSize: 14,
    fontWeight: '500',
  },
  alertCard: {
    marginBottom: 8,
  },
  alertHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 8,
  },
  alertSeverity: {
    fontSize: 12,
    fontWeight: 'bold',
  },
  alertTime: {
    fontSize: 12,
    color: '#8E8E93',
  },
  alertTitle: {
    fontSize: 16,
    fontWeight: '600',
    color: '#000000',
    marginBottom: 4,
  },
  alertMessage: {
    fontSize: 14,
    color: '#8E8E93',
  },
  productCard: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 8,
  },
  productInfo: {
    flex: 1,
  },
  productName: {
    fontSize: 16,
    fontWeight: '600',
    color: '#000000',
  },
  productSku: {
    fontSize: 12,
    color: '#8E8E93',
    marginTop: 2,
  },
  productStock: {
    alignItems: 'flex-end',
  },
  stockText: {
    fontSize: 14,
    fontWeight: '500',
  },
  navigationSection: {
    padding: 16,
    gap: 12,
  },
  navButton: {
    marginBottom: 8,
  },
});

export default DashboardScreen;