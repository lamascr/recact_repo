import React, { useState, useEffect } from 'react';
import {
  View,
  Text,
  StyleSheet,
  ScrollView,
  TouchableOpacity,
  Alert,
  Switch,
  TextInput,
} from 'react-native';
import { useSelector, useDispatch } from 'react-redux';
import Icon from 'react-native-vector-icons/MaterialIcons';
import { Slider } from '@react-native-community/slider';
import { RootState, AppDispatch } from '../../store';
import { setThreshold, setThresholdEnabled } from '../../store/slices/iotSlice';
import { ThresholdConfig, SensorType } from '../../types/iot';
import { theme } from '../../theme';

const AlarmConfigurationScreen: React.FC = () => {
  const [editingThreshold, setEditingThreshold] = useState<ThresholdConfig | null>(null);
  const [tempWarningMin, setTempWarningMin] = useState(-10);
  const [tempWarningMax, setTempWarningMax] = useState(85);
  const [tempCriticalMin, setTempCriticalMin] = useState(-20);
  const [tempCriticalMax, setTempCriticalMax] = useState(100);

  const dispatch = useDispatch<AppDispatch>();
  const thresholds = useSelector((state: RootState) => 
    Array.from(state.iot.thresholds.values())
  );

  // Configuración de tipos de sensores
  const sensorTypes: { type: SensorType; name: string; unit: string; icon: string }[] = [
    { type: 'temperature', name: 'Temperatura', unit: '°C', icon: 'thermostat' },
    { type: 'pressure', name: 'Presión', unit: 'bar', icon: 'pressure-metrics' },
    { type: 'vibration', name: 'Vibración', unit: 'mm/s', icon: 'vibration' },
    { type: 'humidity', name: 'Humedad', unit: '%RH', icon: 'water-drop' },
    { type: 'flow', name: 'Flujo', unit: 'L/min', icon: 'waves' },
    { type: 'power', name: 'Potencia', unit: 'W', icon: 'power' },
  ];

  // Inicializar umbrales por defecto si no existen
  useEffect(() => {
    const defaultThresholds: Record<SensorType, ThresholdConfig> = {
      temperature: {
        sensorType: 'temperature',
        warning: { min: -10, max: 85 },
        critical: { min: -20, max: 100 },
        enabled: true,
      },
      pressure: {
        sensorType: 'pressure',
        warning: { min: 0.5, max: 10 },
        critical: { min: 0, max: 15 },
        enabled: true,
      },
      vibration: {
        sensorType: 'vibration',
        warning: { min: 0, max: 7.1 },
        critical: { min: 0, max: 18 },
        enabled: true,
      },
      humidity: {
        sensorType: 'humidity',
        warning: { min: 20, max: 80 },
        critical: { min: 10, max: 90 },
        enabled: true,
      },
      flow: {
        sensorType: 'flow',
        warning: { min: 1, max: 100 },
        critical: { min: 0, max: 150 },
        enabled: true,
      },
      power: {
        sensorType: 'power',
        warning: { min: 0, max: 1000 },
        critical: { min: 0, max: 1500 },
        enabled: true,
      },
      level: {
        sensorType: 'level',
        warning: { min: 0, max: 100 },
        critical: { min: -10, max: 110 },
        enabled: false,
      },
      current: {
        sensorType: 'current',
        warning: { min: 0, max: 50 },
        critical: { min: 0, max: 75 },
        enabled: false,
      },
      voltage: {
        sensorType: 'voltage',
        warning: { min: 200, max: 250 },
        critical: { min: 180, max: 280 },
        enabled: false,
      },
      ph: {
        sensorType: 'ph',
        warning: { min: 6.5, max: 8.5 },
        critical: { min: 5.0, max: 10.0 },
        enabled: false,
      },
      conductivity: {
        sensorType: 'conductivity',
        warning: { min: 100, max: 1000 },
        critical: { min: 50, max: 2000 },
        enabled: false,
      },
      rpm: {
        sensorType: 'rpm',
        warning: { min: 100, max: 3000 },
        critical: { min: 50, max: 5000 },
        enabled: false,
      },
      torque: {
        sensorType: 'torque',
        warning: { min: 0, max: 100 },
        critical: { min: 0, max: 150 },
        enabled: false,
      },
    };

    // Inicializar umbrales que no existen
    Object.values(defaultThresholds).forEach(threshold => {
      const existing = thresholds.find(t => t.sensorType === threshold.sensorType);
      if (!existing) {
        dispatch(setThreshold(threshold));
      }
    });
  }, [dispatch, thresholds]);

  // Manejar guardado de umbral
  const handleSaveThreshold = () => {
    if (!editingThreshold) return;

    Alert.alert(
      'Guardar Configuración',
      '¿Deseas guardar los nuevos umbrales de alarma?',
      [
        { text: 'Cancelar', style: 'cancel' },
        {
          text: 'Guardar',
          onPress: () => {
            dispatch(setThreshold(editingThreshold));
            setEditingThreshold(null);
            Alert.alert('Éxito', 'Umbrales guardados correctamente');
          },
        },
      ]
    );
  };

  // Manejar toggle de habilitación
  const handleToggleEnabled = (sensorType: SensorType, enabled: boolean) => {
    dispatch(setThresholdEnabled({ sensorType, enabled }));
  };

  // Renderizar configuración de umbral
  const renderThresholdConfig = (sensorType: SensorType) => {
    const config = thresholds.find(t => t.sensorType === sensorType);
    if (!config) return null;

    const sensorInfo = sensorTypes.find(s => s.type === sensorType);
    if (!sensorInfo) return null;

    return (
      <View key={sensorType} style={styles.sensorConfigCard}>
        <View style={styles.sensorHeader}>
          <View style={styles.sensorInfo}>
            <Icon name={sensorInfo.icon} size={24} color={theme.colors.primary} />
            <View style={styles.sensorDetails}>
              <Text style={styles.sensorName}>{sensorInfo.name}</Text>
              <Text style={styles.sensorUnit}>Unidad: {sensorInfo.unit}</Text>
            </View>
          </View>
          
          <Switch
            value={config.enabled}
            onValueChange={(value) => handleToggleEnabled(sensorType, value)}
            trackColor={{ false: theme.colors.outline, true: theme.colors.primary }}
            thumbColor={config.enabled ? theme.colors.onPrimary : theme.colors.surface}
          />
        </View>

        {config.enabled && (
          <View style={styles.thresholdSection}>
            {/* Umbrales de Advertencia */}
            <View style={styles.thresholdGroup}>
              <View style={styles.thresholdHeader}>
                <View style={[styles.levelIndicator, { backgroundColor: theme.colors.warning }]} />
                <Text style={styles.thresholdTitle}>Advertencia</Text>
              </View>
              
              <View style={styles.thresholdInputs}>
                <View style={styles.inputGroup}>
                  <Text style={styles.inputLabel}>Mínimo:</Text>
                  <TextInput
                    style={styles.thresholdInput}
                    value={config.warning.min?.toString() || ''}
                    onChangeText={(value) => {
                      const numValue = parseFloat(value) || 0;
                      setEditingThreshold({
                        ...config,
                        warning: { ...config.warning, min: numValue }
                      });
                    }}
                    keyboardType="numeric"
                    placeholder="Min"
                  />
                </View>
                
                <View style={styles.inputGroup}>
                  <Text style={styles.inputLabel}>Máximo:</Text>
                  <TextInput
                    style={styles.thresholdInput}
                    value={config.warning.max?.toString() || ''}
                    onChangeText={(value) => {
                      const numValue = parseFloat(value) || 0;
                      setEditingThreshold({
                        ...config,
                        warning: { ...config.warning, max: numValue }
                      });
                    }}
                    keyboardType="numeric"
                    placeholder="Max"
                  />
                </View>
              </View>
            </View>

            {/* Umbrales Críticos */}
            <View style={styles.thresholdGroup}>
              <View style={styles.thresholdHeader}>
                <View style={[styles.levelIndicator, { backgroundColor: theme.colors.error }]} />
                <Text style={styles.thresholdTitle}>Crítico</Text>
              </View>
              
              <View style={styles.thresholdInputs}>
                <View style={styles.inputGroup}>
                  <Text style={styles.inputLabel}>Mínimo:</Text>
                  <TextInput
                    style={styles.thresholdInput}
                    value={config.critical.min?.toString() || ''}
                    onChangeText={(value) => {
                      const numValue = parseFloat(value) || 0;
                      setEditingThreshold({
                        ...config,
                        critical: { ...config.critical, min: numValue }
                      });
                    }}
                    keyboardType="numeric"
                    placeholder="Min"
                  />
                </View>
                
                <View style={styles.inputGroup}>
                  <Text style={styles.inputLabel}>Máximo:</Text>
                  <TextInput
                    style={styles.thresholdInput}
                    value={config.critical.max?.toString() || ''}
                    onChangeText={(value) => {
                      const numValue = parseFloat(value) || 0;
                      setEditingThreshold({
                        ...config,
                        critical: { ...config.critical, max: numValue }
                      });
                    }}
                    keyboardType="numeric"
                    placeholder="Max"
                  />
                </View>
              </View>
            </View>

            {/* Visualización de rangos */}
            {config.warning.min !== undefined && config.warning.max !== undefined && (
              <View style={styles.rangeVisualization}>
                <Text style={styles.rangeTitle}>Rangos de Alarma:</Text>
                
                <View style={styles.rangeBar}>
                  <View style={styles.normalRange}>
                    <Text style={styles.rangeText}>Normal</Text>
                  </View>
                  
                  <View style={styles.warningRange}>
                    <Text style={styles.rangeText}>Advertencia</Text>
                  </View>
                  
                  <View style={styles.criticalRange}>
                    <Text style={styles.rangeText}>Crítico</Text>
                  </View>
                </View>
                
                <Text style={styles.rangeValues}>
                  Normal: {config.warning.min} - {config.warning.max} {sensorInfo.unit}
                </Text>
                <Text style={styles.rangeValues}>
                  Advertencia: {config.warning.min} - {config.warning.max} {sensorInfo.unit}
                </Text>
                <Text style={styles.rangeValues}>
                  Crítico: {config.critical.min} - {config.critical.max} {sensorInfo.unit}
                </Text>
              </View>
            )}
          </View>
        )}
      </View>
    );
  };

  // Configuración general de alarmas
  const renderGeneralSettings = () => (
    <View style={styles.generalSettingsCard}>
      <Text style={styles.sectionTitle}>Configuración General</Text>
      
      <View style={styles.settingItem}>
        <Text style={styles.settingTitle}>Notificaciones Push</Text>
        <Text style={styles.settingDescription}>
          Recibir notificaciones cuando se activen alarmas críticas
        </Text>
        <Switch
          value={true}
          onValueChange={() => {}}
          trackColor={{ false: theme.colors.outline, true: theme.colors.primary }}
          thumbColor={theme.colors.onPrimary}
        />
      </View>
      
      <View style={styles.settingItem}>
        <Text style={styles.settingTitle}>Sonido de Alarma</Text>
        <Text style={styles.settingDescription}>
          Reproducir sonido al generar alarma crítica
        </Text>
        <Switch
          value={true}
          onValueChange={() => {}}
          trackColor={{ false: theme.colors.outline, true: theme.colors.primary }}
          thumbColor={theme.colors.onPrimary}
        />
      </View>
      
      <View style={styles.settingItem}>
        <Text style={styles.settingTitle}>Registro de Alarmas</Text>
        <Text style={styles.settingDescription}>
          Mantener historial de alarmas para análisis
        </Text>
        <Switch
          value={true}
          onValueChange={() => {}}
          trackColor={{ false: theme.colors.outline, true: theme.colors.primary }}
          thumbColor={theme.colors.onPrimary}
        />
      </View>
    </View>
  );

  return (
    <View style={styles.container}>
      <ScrollView style={styles.content}>
        {renderGeneralSettings()}
        
        <View style={styles.section}>
          <Text style={styles.sectionTitle}>Umbrales por Tipo de Sensor</Text>
          {sensorTypes.map(sensor => renderThresholdConfig(sensor.type))}
        </View>
      </ScrollView>

      {editingThreshold && (
        <View style={styles.actionBar}>
          <TouchableOpacity
            style={styles.cancelButton}
            onPress={() => setEditingThreshold(null)}
          >
            <Text style={styles.cancelButtonText}>Cancelar</Text>
          </TouchableOpacity>
          
          <TouchableOpacity
            style={styles.saveButton}
            onPress={handleSaveThreshold}
          >
            <Text style={styles.saveButtonText}>Guardar</Text>
          </TouchableOpacity>
        </View>
      )}
    </View>
  );
};

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: theme.colors.background,
  },
  content: {
    flex: 1,
    padding: 16,
  },
  section: {
    marginTop: 24,
  },
  sectionTitle: {
    fontSize: 18,
    fontWeight: '600',
    color: theme.colors.onSurface,
    marginBottom: 16,
  },
  generalSettingsCard: {
    backgroundColor: theme.colors.surface,
    borderRadius: 12,
    padding: 16,
    marginBottom: 16,
    elevation: 2,
  },
  settingItem: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingVertical: 12,
    borderBottomWidth: 1,
    borderBottomColor: theme.colors.outline + '20',
  },
  settingTitle: {
    fontSize: 16,
    fontWeight: '500',
    color: theme.colors.onSurface,
    flex: 1,
  },
  settingDescription: {
    fontSize: 12,
    color: theme.colors.onSurfaceVariant,
    marginTop: 2,
    marginRight: 16,
  },
  sensorConfigCard: {
    backgroundColor: theme.colors.surface,
    borderRadius: 12,
    marginBottom: 16,
    elevation: 2,
    overflow: 'hidden',
  },
  sensorHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    padding: 16,
    backgroundColor: theme.colors.surfaceVariant,
  },
  sensorInfo: {
    flexDirection: 'row',
    alignItems: 'center',
    flex: 1,
  },
  sensorDetails: {
    marginLeft: 12,
  },
  sensorName: {
    fontSize: 16,
    fontWeight: '600',
    color: theme.colors.onSurface,
  },
  sensorUnit: {
    fontSize: 12,
    color: theme.colors.onSurfaceVariant,
    marginTop: 2,
  },
  thresholdSection: {
    padding: 16,
  },
  thresholdGroup: {
    marginBottom: 16,
  },
  thresholdHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: 8,
  },
  levelIndicator: {
    width: 8,
    height: 8,
    borderRadius: 4,
    marginRight: 8,
  },
  thresholdTitle: {
    fontSize: 14,
    fontWeight: '600',
    color: theme.colors.onSurface,
  },
  thresholdInputs: {
    flexDirection: 'row',
    gap: 16,
  },
  inputGroup: {
    flex: 1,
  },
  inputLabel: {
    fontSize: 12,
    color: theme.colors.onSurfaceVariant,
    marginBottom: 4,
  },
  thresholdInput: {
    borderWidth: 1,
    borderColor: theme.colors.outline,
    borderRadius: 8,
    padding: 8,
    fontSize: 14,
    color: theme.colors.onSurface,
    backgroundColor: theme.colors.surface,
  },
  rangeVisualization: {
    marginTop: 16,
    padding: 12,
    backgroundColor: theme.colors.surfaceVariant,
    borderRadius: 8,
  },
  rangeTitle: {
    fontSize: 14,
    fontWeight: '600',
    color: theme.colors.onSurface,
    marginBottom: 8,
  },
  rangeBar: {
    flexDirection: 'row',
    height: 24,
    borderRadius: 12,
    overflow: 'hidden',
    marginBottom: 8,
  },
  normalRange: {
    flex: 2,
    backgroundColor: theme.colors.success,
    justifyContent: 'center',
    alignItems: 'center',
  },
  warningRange: {
    flex: 1,
    backgroundColor: theme.colors.warning,
    justifyContent: 'center',
    alignItems: 'center',
  },
  criticalRange: {
    flex: 1,
    backgroundColor: theme.colors.error,
    justifyContent: 'center',
    alignItems: 'center',
  },
  rangeText: {
    fontSize: 10,
    fontWeight: '600',
    color: theme.colors.onSurface,
  },
  rangeValues: {
    fontSize: 12,
    color: theme.colors.onSurfaceVariant,
    marginBottom: 2,
  },
  actionBar: {
    flexDirection: 'row',
    padding: 16,
    backgroundColor: theme.colors.surface,
    elevation: 8,
  },
  cancelButton: {
    flex: 1,
    backgroundColor: theme.colors.surfaceVariant,
    padding: 12,
    borderRadius: 8,
    marginRight: 8,
  },
  cancelButtonText: {
    textAlign: 'center',
    color: theme.colors.onSurfaceVariant,
    fontWeight: '600',
  },
  saveButton: {
    flex: 2,
    backgroundColor: theme.colors.primary,
    padding: 12,
    borderRadius: 8,
  },
  saveButtonText: {
    textAlign: 'center',
    color: theme.colors.onPrimary,
    fontWeight: '600',
  },
});

export default AlarmConfigurationScreen;