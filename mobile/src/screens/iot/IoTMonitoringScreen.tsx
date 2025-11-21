import React, { useState, useEffect } from 'react';
import {
  View,
  Text,
  StyleSheet,
  ScrollView,
  TouchableOpacity,
  Alert,
  RefreshControl,
} from 'react-native';
import { useSelector, useDispatch } from 'react-redux';
import Icon from 'react-native-vector-icons/MaterialIcons';
import { LineChart } from 'react-native-chart-kit';
import { useFocusEffect } from '@react-navigation/native';
import { RootState, AppDispatch } from '../../store';
import {
  addDevice,
  addReading,
  addAlarm,
  acknowledgeAlarm,
  resolveAlarm,
  updateMetrics,
  updateConnectedDevicesCount,
  updateActiveAlarmsCount,
} from '../../store/slices/iotSlice';
import { BLEManager } from '../../services/ble/BLEManager';
import { AlertService } from '../../services/AlertService';
import { theme } from '../../theme';
import { SensorReading, AlarmCondition } from '../../types/iot';

const IoTMonitoringScreen: React.FC = () => {
  const [selectedDevice, setSelectedDevice] = useState<string | null>(null);
  const [refreshing, setRefreshing] = useState(false);

  const dispatch = useDispatch<AppDispatch>();
  const {
    devices,
    latestReadings,
    activeAlarms,
    metrics,
    isConnected,
  } = useSelector((state: RootState) => state.iot);

  const bleManager = React.useRef<BLEManager | null>(null);
  const alertService = React.useRef<AlertService | null>(null);

  // Inicializar servicios
  useEffect(() => {
    bleManager.current = new BLEManager();
    alertService.current = new AlertService();

    // Configurar listeners de datos de sensores
    const dataSubscription = bleManager.current?.onSensorData().subscribe({
      next: (reading: SensorReading) => {
        dispatch(addReading(reading));
      },
      error: (error) => {
        console.error('Error en datos de sensor:', error);
      },
    });

    // Configurar listeners de alarmas
    const alarmSubscription = bleManager.current?.onAlarm().subscribe({
      next: (alarm: AlarmCondition) => {
        dispatch(addAlarm(alarm));
        dispatch(updateActiveAlarmsCount());
      },
      error: (error) => {
        console.error('Error en alarmas:', error);
      },
    });

    // Configurar conexiones/desconexiones
    const connectionSubscription = bleManager.current?.onDeviceConnected().subscribe({
      next: (deviceId: string) => {
        dispatch(updateConnectedDevicesCount());
      },
    });

    const disconnectionSubscription = bleManager.current?.onDeviceDisconnected().subscribe({
      next: (deviceId: string) => {
        dispatch(updateConnectedDevicesCount());
      },
    });

    return () => {
      dataSubscription?.unsubscribe();
      alarmSubscription?.unsubscribe();
      connectionSubscription?.unsubscribe();
      disconnectionSubscription?.unsubscribe();
    };
  }, [dispatch]);

  // Actualizar métricas en tiempo real
  useEffect(() => {
    const interval = setInterval(() => {
      const dataRate = calculateDataRate();
      dispatch(updateMetrics({ dataRate }));
      dispatch(updateConnectedDevicesCount());
      dispatch(updateActiveAlarmsCount());
    }, 5000); // Actualizar cada 5 segundos

    return () => clearInterval(interval);
  }, [dispatch, latestReadings]);

  // Calcular tasa de datos
  const calculateDataRate = (): number => {
    const oneMinuteAgo = new Date(Date.now() - 60000);
    const recentReadings = Array.from(latestReadings.values())
      .filter(reading => reading.timestamp > oneMinuteAgo);
    return recentReadings.length;
  };

  // Obtener color según el tipo de sensor
  const getSensorColor = (type: string): string => {
    const colorMap: Record<string, string> = {
      temperature: '#FF6B6B',
      pressure: '#4ECDC4',
      vibration: '#45B7D1',
      humidity: '#96CEB4',
      flow: '#FECA57',
      power: '#FF9FF3',
      default: theme.colors.primary,
    };
    return colorMap[type] || colorMap.default;
  };

  // Formatear valor de sensor
  const formatSensorValue = (reading: SensorReading): string => {
    const value = reading.value;
    const decimals = Math.abs(value) < 10 ? 2 : 1;
    return `${value.toFixed(decimals)} ${reading.unit}`;
  };

  // Formatear tiempo relativo
  const formatRelativeTime = (date: Date): string => {
    const now = new Date();
    const diff = now.getTime() - date.getTime();
    const minutes = Math.floor(diff / 60000);
    
    if (minutes < 1) return 'Ahora';
    if (minutes < 60) return `${minutes}min`;
    const hours = Math.floor(minutes / 60);
    if (hours < 24) return `${hours}h`;
    return `${Math.floor(hours / 24)}d`;
  };

  // Manejar reconocimiento de alarma
  const handleAcknowledgeAlarm = (alarm: AlarmCondition) => {
    Alert.alert(
      'Reconocer Alarma',
      `¿Deseas reconocer la alarma "${alarm.message}"?`,
      [
        { text: 'Cancelar', style: 'cancel' },
        {
          text: 'Reconocer',
          onPress: () => {
            dispatch(acknowledgeAlarm({
              alarmId: alarm.id,
              acknowledgedBy: 'Usuario',
            }));
          },
        },
      ]
    );
  };

  // Manejar resolución de alarma
  const handleResolveAlarm = (alarm: AlarmCondition) => {
    Alert.alert(
      'Resolver Alarma',
      `¿Deseas marcar como resuelta la alarma "${alarm.message}"?`,
      [
        { text: 'Cancelar', style: 'cancel' },
        {
          text: 'Resolver',
          onPress: () => {
            dispatch(resolveAlarm({ alarmId: alarm.id }));
          },
        },
      ]
    );
  };

  // Renderizar tarjeta de dispositivo
  const renderDeviceCard = (deviceId: string) => {
    const device = devices.get(deviceId);
    const reading = latestReadings.get(deviceId);

    if (!device || !reading) return null;

    return (
      <TouchableOpacity
        key={deviceId}
        style={styles.deviceCard}
        onPress={() => setSelectedDevice(
          selectedDevice === deviceId ? null : deviceId
        )}
      >
        <View style={styles.deviceHeader}>
          <View style={styles.deviceInfo}>
            <Text style={styles.deviceName}>{device.name}</Text>
            <Text style={styles.deviceType}>{device.type.toUpperCase()}</Text>
          </View>
          
          <View style={styles.deviceStatus}>
            {device.isConnected ? (
              <Icon name="wifi" size={24} color={theme.colors.success} />
            ) : (
              <Icon name="wifi-off" size={24} color={theme.colors.error} />
            )}
          </View>
        </View>

        {reading && (
          <View style={styles.readingContainer}>
            <Text style={[
              styles.readingValue,
              { color: getSensorColor(reading.type) }
            ]}>
              {formatSensorValue(reading)}
            </Text>
            <Text style={styles.readingTime}>
              hace {formatRelativeTime(reading.timestamp)}
            </Text>
          </View>
        )}

        {device.batteryLevel !== undefined && (
          <View style={styles.batteryContainer}>
            <Icon name="battery-std" size={16} color={theme.colors.onSurfaceVariant} />
            <Text style={styles.batteryText}>
              {device.batteryLevel}%
            </Text>
          </View>
        )}

        {selectedDevice === deviceId && renderExpandedDeviceInfo(deviceId)}
      </TouchableOpacity>
    );
  };

  // Renderizar información expandida del dispositivo
  const renderExpandedDeviceInfo = (deviceId: string) => {
    const device = devices.get(deviceId);
    const reading = latestReadings.get(deviceId);

    return (
      <View style={styles.expandedInfo}>
        <Text style={styles.infoTitle}>Información del Sensor</Text>
        
        <View style={styles.infoRow}>
          <Text style={styles.infoLabel}>Fabricante:</Text>
          <Text style={styles.infoValue}>{device?.manufacturer || 'Desconocido'}</Text>
        </View>
        
        <View style={styles.infoRow}>
          <Text style={styles.infoLabel}>Modelo:</Text>
          <Text style={styles.infoValue}>{device?.model || 'Desconocido'}</Text>
        </View>
        
        <View style={styles.infoRow}>
          <Text style={styles.infoLabel}>Firmware:</Text>
          <Text style={styles.infoValue}>{device?.firmwareVersion || 'N/A'}</Text>
        </View>
        
        <View style={styles.infoRow}>
          <Text style={styles.infoLabel}>Calidad:</Text>
          <Text style={[
            styles.infoValue,
            { color: getQualityColor(reading?.quality || 'unknown') }
          ]}>
            {reading?.quality?.toUpperCase() || 'DESCONOCIDA'}
          </Text>
        </View>

        {reading?.parsedData && Object.keys(reading.parsedData).length > 0 && (
          <View style={styles.dataSection}>
            <Text style={styles.infoTitle}>Datos Adicionales</Text>
            {Object.entries(reading.parsedData).map(([key, value]) => (
              <View key={key} style={styles.infoRow}>
                <Text style={styles.infoLabel}>{key}:</Text>
                <Text style={styles.infoValue}>{String(value)}</Text>
              </View>
            ))}
          </View>
        )}
      </View>
    );
  };

  // Obtener color de calidad
  const getQualityColor = (quality: string): string => {
    switch (quality) {
      case 'excellent': return theme.colors.success;
      case 'good': return '#4CAF50';
      case 'fair': return theme.colors.warning;
      case 'poor': return '#FF9800';
      case 'invalid': return theme.colors.error;
      default: return theme.colors.onSurfaceVariant;
    }
  };

  // Renderizar alarma
  const renderAlarm = (alarm: AlarmCondition) => (
    <View key={alarm.id} style={[
      styles.alarmCard,
      { borderLeftColor: getAlarmColor(alarm.level) }
    ]}>
      <View style={styles.alarmHeader}>
        <Icon 
          name={getAlarmIcon(alarm.type)} 
          size={20} 
          color={getAlarmColor(alarm.level)} 
        />
        <Text style={[
          styles.alarmMessage,
          { color: getAlarmColor(alarm.level) }
        ]}>
          {alarm.message}
        </Text>
      </View>
      
      <Text style={styles.alarmTime}>
        {formatRelativeTime(alarm.timestamp)}
      </Text>
      
      <View style={styles.alarmActions}>
        {!alarm.acknowledged && (
          <TouchableOpacity
            style={styles.acknowledgeButton}
            onPress={() => handleAcknowledgeAlarm(alarm)}
          >
            <Text style={styles.acknowledgeButtonText}>Reconocer</Text>
          </TouchableOpacity>
        )}
        
        <TouchableOpacity
          style={styles.resolveButton}
          onPress={() => handleResolveAlarm(alarm)}
        >
          <Text style={styles.resolveButtonText}>Resolver</Text>
        </TouchableOpacity>
      </View>
    </View>
  );

  // Obtener icono de alarma
  const getAlarmIcon = (type: string): string => {
    const iconMap: Record<string, string> = {
      threshold_exceeded: 'warning',
      communication_error: 'wifi-off',
      low_battery: 'battery-alert',
      sensor_fault: 'error',
      calibration_error: 'tune',
      configuration_error: 'settings',
      maintenance_required: 'build',
    };
    return iconMap[type] || 'warning';
  };

  // Obtener color de alarma
  const getAlarmColor = (level: string): string => {
    switch (level) {
      case 'critical': return theme.colors.error;
      case 'warning': return theme.colors.warning;
      case 'info': return theme.colors.primary;
      default: return theme.colors.onSurface;
    }
  };

  // Actualizar datos
  const onRefresh = async () => {
    setRefreshing(true);
    // Simular actualización de datos
    setTimeout(() => {
      setRefreshing(false);
    }, 2000);
  };

  return (
    <View style={styles.container}>
      {/* Header con métricas */}
      <View style={styles.metricsContainer}>
        <View style={styles.metricCard}>
          <Icon name="devices" size={24} color={theme.colors.primary} />
          <Text style={styles.metricValue}>{devices.size}</Text>
          <Text style={styles.metricLabel}>Dispositivos</Text>
        </View>
        
        <View style={styles.metricCard}>
          <Icon name="wifi" size={24} color={theme.colors.success} />
          <Text style={styles.metricValue}>{Array.from(devices.values()).filter(d => d.isConnected).length}</Text>
          <Text style={styles.metricLabel}>Conectados</Text>
        </View>
        
        <View style={styles.metricCard}>
          <Icon name="warning" size={24} color={theme.colors.warning} />
          <Text style={styles.metricValue}>{activeAlarms.size}</Text>
          <Text style={styles.metricLabel}>Alarmas</Text>
        </View>
        
        <View style={styles.metricCard}>
          <Icon name="speed" size={24} color={theme.colors.primary} />
          <Text style={styles.metricValue}>{metrics.dataRate}/min</Text>
          <Text style={styles.metricLabel}>Datos</Text>
        </View>
      </View>

      <ScrollView
        style={styles.content}
        refreshControl={
          <RefreshControl
            refreshing={refreshing}
            onRefresh={onRefresh}
            colors={[theme.colors.primary]}
          />
        }
      >
        {/* Estado del sistema */}
        <View style={[
          styles.systemStatus,
          { backgroundColor: getSystemStatusColor(metrics.systemHealth) + '20' }
        ]}>
          <Icon name="check-circle" size={24} color={getSystemStatusColor(metrics.systemHealth)} />
          <Text style={[
            styles.systemStatusText,
            { color: getSystemStatusColor(metrics.systemHealth) }
          ]}>
            Sistema {metrics.systemHealth === 'healthy' ? 'Saludable' : 
                     metrics.systemHealth === 'warning' ? 'Advertencia' : 'Crítico'}
          </Text>
        </View>

        {/* Lista de dispositivos */}
        <View style={styles.section}>
          <Text style={styles.sectionTitle}>Dispositivos Monitoreados</Text>
          {Array.from(devices.keys()).map(renderDeviceCard)}
          
          {devices.size === 0 && (
            <View style={styles.emptyState}>
              <Icon name="sensors" size={48} color={theme.colors.onSurfaceVariant} />
              <Text style={styles.emptyText}>No hay dispositivos conectados</Text>
              <Text style={styles.emptySubtext}>
                Ve a "Escanear" para conectar sensores industriales
              </Text>
            </View>
          )}
        </View>

        {/* Alarmas activas */}
        {activeAlarms.size > 0 && (
          <View style={styles.section}>
            <Text style={styles.sectionTitle}>Alarmas Activas</Text>
            {Array.from(activeAlarms.values()).map(renderAlarm)}
          </View>
        )}
      </ScrollView>
    </View>
  );
};

const getSystemStatusColor = (health: string): string => {
  switch (health) {
    case 'healthy': return '#4CAF50';
    case 'warning': return '#FF9800';
    case 'critical': return '#F44336';
    default: return '#9E9E9E';
  }
};

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: theme.colors.background,
  },
  metricsContainer: {
    flexDirection: 'row',
    padding: 16,
    backgroundColor: theme.colors.surface,
    elevation: 2,
  },
  metricCard: {
    flex: 1,
    alignItems: 'center',
    padding: 8,
  },
  metricValue: {
    fontSize: 20,
    fontWeight: 'bold',
    color: theme.colors.onSurface,
    marginTop: 4,
  },
  metricLabel: {
    fontSize: 12,
    color: theme.colors.onSurfaceVariant,
    marginTop: 2,
  },
  content: {
    flex: 1,
  },
  systemStatus: {
    flexDirection: 'row',
    alignItems: 'center',
    margin: 16,
    padding: 16,
    borderRadius: 8,
    gap: 12,
  },
  systemStatusText: {
    fontSize: 16,
    fontWeight: '600',
  },
  section: {
    margin: 16,
  },
  sectionTitle: {
    fontSize: 18,
    fontWeight: '600',
    color: theme.colors.onSurface,
    marginBottom: 12,
  },
  deviceCard: {
    backgroundColor: theme.colors.surface,
    marginBottom: 8,
    borderRadius: 8,
    elevation: 2,
    overflow: 'hidden',
  },
  deviceHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    padding: 16,
  },
  deviceInfo: {
    flex: 1,
  },
  deviceName: {
    fontSize: 16,
    fontWeight: '600',
    color: theme.colors.onSurface,
  },
  deviceType: {
    fontSize: 12,
    color: theme.colors.onSurfaceVariant,
    marginTop: 2,
  },
  deviceStatus: {
    padding: 4,
  },
  readingContainer: {
    padding: 16,
    paddingTop: 0,
    alignItems: 'center',
  },
  readingValue: {
    fontSize: 32,
    fontWeight: 'bold',
  },
  readingTime: {
    fontSize: 12,
    color: theme.colors.onSurfaceVariant,
    marginTop: 4,
  },
  batteryContainer: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 16,
    paddingBottom: 8,
    gap: 4,
  },
  batteryText: {
    fontSize: 12,
    color: theme.colors.onSurfaceVariant,
  },
  expandedInfo: {
    backgroundColor: theme.colors.surfaceVariant,
    padding: 16,
    borderTopWidth: 1,
    borderTopColor: theme.colors.outline,
  },
  infoTitle: {
    fontSize: 14,
    fontWeight: '600',
    color: theme.colors.onSurface,
    marginBottom: 8,
  },
  infoRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    marginBottom: 4,
  },
  infoLabel: {
    fontSize: 12,
    color: theme.colors.onSurfaceVariant,
  },
  infoValue: {
    fontSize: 12,
    color: theme.colors.onSurface,
    fontWeight: '500',
  },
  dataSection: {
    marginTop: 16,
    paddingTop: 16,
    borderTopWidth: 1,
    borderTopColor: theme.colors.outline,
  },
  alarmCard: {
    backgroundColor: theme.colors.surface,
    marginBottom: 8,
    borderRadius: 8,
    padding: 16,
    borderLeftWidth: 4,
    elevation: 1,
  },
  alarmHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    marginBottom: 8,
  },
  alarmMessage: {
    flex: 1,
    fontSize: 14,
    fontWeight: '500',
  },
  alarmTime: {
    fontSize: 12,
    color: theme.colors.onSurfaceVariant,
    marginBottom: 12,
  },
  alarmActions: {
    flexDirection: 'row',
    gap: 8,
  },
  acknowledgeButton: {
    backgroundColor: theme.colors.primaryContainer,
    paddingHorizontal: 12,
    paddingVertical: 6,
    borderRadius: 4,
  },
  acknowledgeButtonText: {
    color: theme.colors.onPrimaryContainer,
    fontSize: 12,
    fontWeight: '600',
  },
  resolveButton: {
    backgroundColor: theme.colors.secondaryContainer,
    paddingHorizontal: 12,
    paddingVertical: 6,
    borderRadius: 4,
  },
  resolveButtonText: {
    color: theme.colors.onSecondaryContainer,
    fontSize: 12,
    fontWeight: '600',
  },
  emptyState: {
    alignItems: 'center',
    padding: 32,
  },
  emptyText: {
    fontSize: 16,
    color: theme.colors.onSurfaceVariant,
    marginTop: 16,
  },
  emptySubtext: {
    fontSize: 14,
    color: theme.colors.onSurfaceVariant,
    textAlign: 'center',
    marginTop: 8,
  },
});

export default IoTMonitoringScreen;