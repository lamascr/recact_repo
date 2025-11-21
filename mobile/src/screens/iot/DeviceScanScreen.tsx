import React, { useState, useEffect, useCallback } from 'react';
import {
  View,
  Text,
  StyleSheet,
  FlatList,
  TouchableOpacity,
  Alert,
  ActivityIndicator,
  RefreshControl,
} from 'react-native';
import { useFocusEffect } from '@react-navigation/native';
import { useSelector, useDispatch } from 'react-redux';
import Icon from 'react-native-vector-icons/MaterialIcons';
import { RootState, AppDispatch } from '../../store';
import {
  setScanningState,
  addDevice,
  setConnectionState,
  setError,
} from '../../store/slices/iotSlice';
import { BLEManager } from '../../services/ble/BLEManager';
import { BluetoothDevice } from '../../types/iot';
import { theme } from '../../theme';

const DeviceScanScreen: React.FC = () => {
  const [discoveredDevices, setDiscoveredDevices] = useState<BluetoothDevice[]>([]);
  const [connectingDevices, setConnectingDevices] = useState<Set<string>>(new Set());
  
  const dispatch = useDispatch<AppDispatch>();
  const { isScanning } = useSelector((state: RootState) => state.iot);
  const bleManager = React.useRef<BLEManager | null>(null);

  // Inicializar BLE Manager
  useEffect(() => {
    bleManager.current = new BLEManager();
    
    return () => {
      if (bleManager.current) {
        bleManager.current.cleanup();
      }
    };
  }, []);

  // Configurar listeners de eventos
  useEffect(() => {
    if (!bleManager.current) return;

    const subscription = bleManager.current.onDeviceScanned().subscribe({
      next: (device) => {
        setDiscoveredDevices(prev => {
          const existing = prev.find(d => d.id === device.id);
          if (existing) {
            return prev.map(d => d.id === device.id ? device : d);
          }
          return [...prev, device];
        });
      },
      error: (error) => {
        console.error('Error en escaneo:', error);
        dispatch(setError(error.message));
      },
    });

    return () => subscription.unsubscribe();
  }, [dispatch]);

  // Función para solicitar permisos
  const requestPermissions = async () => {
    if (!bleManager.current) return false;
    
    try {
      const granted = await bleManager.current.requestPermissions();
      if (!granted) {
        Alert.alert(
          'Permisos requeridos',
          'La aplicación necesita permisos de Bluetooth para funcionar correctamente.',
          [
            { text: 'Cancelar', style: 'cancel' },
            { text: 'Configuración', onPress: () => {
              // Abrir configuración de la app
            }},
          ]
        );
        return false;
      }
      return true;
    } catch (error) {
      console.error('Error solicitando permisos:', error);
      return false;
    }
  };

  // Función para iniciar escaneo
  const startScanning = async () => {
    if (!bleManager.current) return;
    
    const hasPermissions = await requestPermissions();
    if (!hasPermissions) return;

    dispatch(setScanningState(true));
    setDiscoveredDevices([]);

    try {
      bleManager.current.scanDevices(undefined, 30000); // Escanear por 30 segundos
    } catch (error) {
      console.error('Error iniciando escaneo:', error);
      dispatch(setError('Error iniciando escaneo'));
      dispatch(setScanningState(false));
    }
  };

  // Función para conectar a dispositivo
  const connectToDevice = async (device: BluetoothDevice) => {
    if (!bleManager.current) return;

    setConnectingDevices(prev => new Set([...prev, device.id]));

    try {
      const connection = await bleManager.current.connectToDevice(device.id);
      
      dispatch(setConnectionState({
        deviceId: device.id,
        connection,
      }));

      // Agregar dispositivo a la lista si es un sensor industrial
      if (isIndustrialSensor(device)) {
        const sensorDevice = {
          id: device.id,
          name: device.name || `Sensor ${device.id.slice(-4)}`,
          type: detectSensorType(device) as any,
          manufacturer: 'Desconocido',
          model: 'Modelo desconocido',
          firmwareVersion: '1.0.0',
          connectionId: device.id,
          isConnected: true,
          lastSeen: new Date(),
          protocols: ['BLE'],
          batteryLevel: undefined,
          signalStrength: device.rssi,
        };

        dispatch(addDevice(sensorDevice));
      }

      Alert.alert(
        'Conexión exitosa',
        `Conectado a ${device.name || device.id}`,
        [{ text: 'OK' }]
      );

    } catch (error: any) {
      console.error('Error conectando:', error);
      Alert.alert(
        'Error de conexión',
        error.message,
        [{ text: 'OK' }]
      );
    } finally {
      setConnectingDevices(prev => {
        const newSet = new Set(prev);
        newSet.delete(device.id);
        return newSet;
      });
    }
  };

  // Función para desconectar dispositivo
  const disconnectDevice = async (deviceId: string) => {
    if (!bleManager.current) return;

    try {
      await bleManager.current.disconnectDevice(deviceId);
      Alert.alert('Desconectado', 'Dispositivo desconectado exitosamente');
    } catch (error: any) {
      Alert.alert('Error', error.message);
    }
  };

  // Detectar si es un sensor industrial
  const isIndustrialSensor = (device: BluetoothDevice): boolean => {
    const industrialKeywords = [
      'sensor', 'temperature', 'pressure', 'vibration', 'humidity',
      'flow', 'industrial', 'smart', 'iot', 'monitor', 'meter'
    ];
    
    const deviceName = (device.name || '').toLowerCase();
    const manufacturerData = Object.keys(device.manufacturerData || {});
    
    return industrialKeywords.some(keyword => 
      deviceName.includes(keyword) || 
      manufacturerData.some(data => data.toLowerCase().includes(keyword))
    );
  };

  // Detectar tipo de sensor
  const detectSensorType = (device: BluetoothDevice): string => {
    const name = (device.name || '').toLowerCase();
    
    if (name.includes('temp') || name.includes('temperature')) return 'temperature';
    if (name.includes('pressure') || name.includes('press')) return 'pressure';
    if (name.includes('vibration') || name.includes('vibrat')) return 'vibration';
    if (name.includes('humid') || name.includes('humidity')) return 'humidity';
    if (name.includes('flow')) return 'flow';
    if (name.includes('power') || name.includes('energy')) return 'power';
    
    return 'unknown';
  };

  // Renderizar dispositivo
  const renderDevice = ({ item }: { item: BluetoothDevice }) => {
    const isConnecting = connectingDevices.has(item.id);
    const isIndustrial = isIndustrialSensor(item);

    return (
      <TouchableOpacity
        style={[
          styles.deviceCard,
          isIndustrial && styles.industrialDevice,
        ]}
        onPress={() => connectToDevice(item)}
        disabled={isConnecting}
      >
        <View style={styles.deviceHeader}>
          <View style={styles.deviceInfo}>
            <Text style={styles.deviceName}>
              {item.name || `Dispositivo ${item.id.slice(-4)}`}
            </Text>
            <Text style={styles.deviceId}>
              ID: {item.id.slice(-8)}
            </Text>
            <Text style={styles.deviceSignal}>
              Señal: {Math.abs(item.rssi)} dBm
            </Text>
          </View>
          
          <View style={styles.deviceActions}>
            {isConnecting ? (
              <ActivityIndicator size="small" color={theme.colors.primary} />
            ) : (
              <View style={styles.statusIndicator}>
                {isIndustrial && (
                  <Icon name="sensors" size={24} color={theme.colors.success} />
                )}
                <Text style={styles.rssiText}>{item.rssi}</Text>
              </View>
            )}
          </View>
        </View>

        {isIndustrial && (
          <View style={styles.industrialBadge}>
            <Text style={styles.industrialText}>Sensor Industrial</Text>
          </View>
        )}

        {item.serviceUUIDs.length > 0 && (
          <Text style={styles.servicesInfo}>
            Servicios: {item.serviceUUIDs.length}
          </Text>
        )}
      </TouchableOpacity>
    );
  };

  // Configurar escaneo automático al enfocar la pantalla
  useFocusEffect(
    useCallback(() => {
      startScanning();
      return () => {
        if (bleManager.current) {
          bleManager.current.stopScanning();
          dispatch(setScanningState(false));
        }
      };
    }, [dispatch])
  );

  return (
    <View style={styles.container}>
      <View style={styles.header}>
        <Text style={styles.title}>Escanear Dispositivos IoT</Text>
        <View style={styles.headerActions}>
          <TouchableOpacity
            style={[
              styles.scanButton,
              isScanning && styles.scanButtonActive,
            ]}
            onPress={startScanning}
            disabled={isScanning}
          >
            <Icon 
              name="bluetooth-searching" 
              size={24} 
              color={theme.colors.surface} 
            />
            <Text style={styles.scanButtonText}>
              {isScanning ? 'Escaneando...' : 'Escanear'}
            </Text>
          </TouchableOpacity>
        </View>
      </View>

      <View style={styles.stats}>
        <View style={styles.statItem}>
          <Text style={styles.statValue}>{discoveredDevices.length}</Text>
          <Text style={styles.statLabel}>Dispositivos</Text>
        </View>
        <View style={styles.statItem}>
          <Text style={styles.statValue}>
            {discoveredDevices.filter(d => isIndustrialSensor(d)).length}
          </Text>
          <Text style={styles.statLabel}>Industriales</Text>
        </View>
        <View style={styles.statItem}>
          <Text style={styles.statValue}>
            {Array.from(connectingDevices).length}
          </Text>
          <Text style={styles.statLabel}>Conectando</Text>
        </View>
      </View>

      <FlatList
        data={discoveredDevices}
        renderItem={renderDevice}
        keyExtractor={(item) => item.id}
        style={styles.deviceList}
        refreshControl={
          <RefreshControl
            refreshing={isScanning}
            onRefresh={startScanning}
            colors={[theme.colors.primary]}
          />
        }
        ListEmptyComponent={
          <View style={styles.emptyState}>
            <Icon name="bluetooth-searching" size={48} color={theme.colors.onSurfaceVariant} />
            <Text style={styles.emptyText}>
              {isScanning ? 'Buscando dispositivos...' : 'No se encontraron dispositivos'}
            </Text>
            <Text style={styles.emptySubtext}>
              Asegúrate de que los sensores estén en modo de emparejamiento
            </Text>
          </View>
        }
        ItemSeparatorComponent={() => <View style={styles.separator} />}
      />
    </View>
  );
};

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: theme.colors.background,
  },
  header: {
    padding: 16,
    backgroundColor: theme.colors.surface,
    elevation: 2,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.1,
    shadowRadius: 3.84,
  },
  title: {
    fontSize: 20,
    fontWeight: 'bold',
    color: theme.colors.onSurface,
    marginBottom: 12,
  },
  headerActions: {
    flexDirection: 'row',
    justifyContent: 'flex-end',
  },
  scanButton: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: theme.colors.primary,
    paddingHorizontal: 16,
    paddingVertical: 8,
    borderRadius: 20,
    gap: 8,
  },
  scanButtonActive: {
    backgroundColor: theme.colors.primaryContainer,
  },
  scanButtonText: {
    color: theme.colors.onPrimary,
    fontWeight: '600',
  },
  stats: {
    flexDirection: 'row',
    padding: 16,
    backgroundColor: theme.colors.surfaceVariant,
    justifyContent: 'space-around',
  },
  statItem: {
    alignItems: 'center',
  },
  statValue: {
    fontSize: 24,
    fontWeight: 'bold',
    color: theme.colors.primary,
  },
  statLabel: {
    fontSize: 12,
    color: theme.colors.onSurfaceVariant,
    marginTop: 4,
  },
  deviceList: {
    flex: 1,
  },
  deviceCard: {
    margin: 8,
    padding: 16,
    backgroundColor: theme.colors.surface,
    borderRadius: 12,
    elevation: 2,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 1 },
    shadowOpacity: 0.1,
    shadowRadius: 2,
  },
  industrialDevice: {
    borderLeftWidth: 4,
    borderLeftColor: theme.colors.primary,
    backgroundColor: theme.colors.primaryContainer + '20',
  },
  deviceHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  deviceInfo: {
    flex: 1,
  },
  deviceName: {
    fontSize: 16,
    fontWeight: '600',
    color: theme.colors.onSurface,
    marginBottom: 4,
  },
  deviceId: {
    fontSize: 12,
    color: theme.colors.onSurfaceVariant,
    marginBottom: 2,
  },
  deviceSignal: {
    fontSize: 12,
    color: theme.colors.onSurfaceVariant,
  },
  deviceActions: {
    alignItems: 'center',
  },
  statusIndicator: {
    alignItems: 'center',
    gap: 4,
  },
  rssiText: {
    fontSize: 10,
    color: theme.colors.onSurfaceVariant,
  },
  industrialBadge: {
    marginTop: 8,
    alignSelf: 'flex-start',
    backgroundColor: theme.colors.primary,
    paddingHorizontal: 8,
    paddingVertical: 2,
    borderRadius: 12,
  },
  industrialText: {
    color: theme.colors.onPrimary,
    fontSize: 10,
    fontWeight: '600',
  },
  servicesInfo: {
    fontSize: 12,
    color: theme.colors.onSurfaceVariant,
    marginTop: 8,
  },
  separator: {
    height: 1,
    backgroundColor: theme.colors.outline,
    marginHorizontal: 16,
  },
  emptyState: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    padding: 32,
  },
  emptyText: {
    fontSize: 16,
    color: theme.colors.onSurfaceVariant,
    textAlign: 'center',
    marginTop: 16,
  },
  emptySubtext: {
    fontSize: 14,
    color: theme.colors.onSurfaceVariant,
    textAlign: 'center',
    marginTop: 8,
  },
});

export default DeviceScanScreen;