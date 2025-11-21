import React, { useState, useRef, useEffect, useCallback } from 'react';
import {
  View,
  Text,
  StyleSheet,
  TouchableOpacity,
  Alert,
  Dimensions,
  Platform,
  ActivityIndicator,
} from 'react-native';
import { Camera, useCameraDevices } from 'react-native-vision-camera';
import { useNavigation } from '@react-navigation/native';
import { useAppDispatch } from '../../hooks/redux';
import { Valve, ValveSpecifications } from '../../types';
import { supabaseService } from '../../services/supabase';
import { fetchValveByQRCode, fetchValveByBarcode } from '../../store/slices/valvesSlice';
import { MaterialIndicator } from 'react-native-indicators';
import { PERMISSIONS, request, check } from 'react-native-permissions';

// AR Components
let ARKit: any = null;
let ThreeAR: any = null;
if (Platform.OS === 'ios') {
  ARKit = require('react-native-arkit');
} else {
  ThreeAR = require('react-native-three-ar').AR;
}

const { width: screenWidth, height: screenHeight } = Dimensions.get('window');

interface ARValveIdentifierProps {
  onValveDetected?: (valve: Valve) => void;
  onError?: (error: string) => void;
}

const ARValveIdentifier: React.FC<ARValveIdentifierProps> = ({
  onValveDetected,
  onError,
}) => {
  const navigation = useNavigation();
  const dispatch = useAppDispatch();
  const cameraRef = useRef<Camera>(null);
  const [isScanning, setIsScanning] = useState(false);
  const [detectedValve, setDetectedValve] = useState<Valve | null>(null);
  const [isLoading, setIsLoading] = useState(false);
  const [hasPermission, setHasPermission] = useState(false);
  const [scanResult, setScanResult] = useState<{
    type: 'qr' | 'barcode' | 'ar';
    data: string;
    confidence: number;
  } | null>(null);

  const devices = useCameraDevices();
  const device = devices.back;

  useEffect(() => {
    requestCameraPermission();
  }, []);

  const requestCameraPermission = async () => {
    try {
      const permission = Platform.select({
        ios: PERMISSIONS.IOS.CAMERA,
        android: PERMISSIONS.ANDROID.CAMERA,
      });

      const result = await request(permission);
      setHasPermission(result === 'granted');
      
      if (result !== 'granted') {
        Alert.alert(
          'Permisos requeridos',
          'Se necesita acceso a la cámara para identificar válvulas',
          [
            {
              text: 'Cancelar',
              style: 'cancel',
              onPress: () => navigation.goBack(),
            },
            {
              text: 'Configurar',
              onPress: () => {
                if (Platform.OS === 'ios') {
                  // Link to iOS Settings
                } else {
                  // Link to Android Settings
                }
              },
            },
          ]
        );
      }
    } catch (error) {
      console.error('Error requesting camera permission:', error);
      onError?.('Error al solicitar permisos de cámara');
    }
  };

  const handleQRScan = useCallback(async (data: string) => {
    try {
      setIsLoading(true);
      const valve = await dispatch(fetchValveByQRCode(data)).unwrap();
      
      if (valve) {
        setDetectedValve(valve);
        setScanResult({
          type: 'qr',
          data,
          confidence: 0.95,
        });
        onValveDetected?.(valve);
      } else {
        Alert.alert('Válvula no encontrada', 'No se encontró información para este código QR');
      }
    } catch (error) {
      console.error('Error al buscar válvula por QR:', error);
      Alert.alert('Error', 'No se pudo identificar la válvula');
    } finally {
      setIsLoading(false);
    }
  }, [dispatch, onValveDetected]);

  const handleBarcodeScan = useCallback(async (data: string) => {
    try {
      setIsLoading(true);
      const valve = await dispatch(fetchValveByBarcode(data)).unwrap();
      
      if (valve) {
        setDetectedValve(valve);
        setScanResult({
          type: 'barcode',
          data,
          confidence: 0.90,
        });
        onValveDetected?.(valve);
      } else {
        Alert.alert('Válvula no encontrada', 'No se encontró información para este código de barras');
      }
    } catch (error) {
      console.error('Error al buscar válvula por código de barras:', error);
      Alert.alert('Error', 'No se pudo identificar la válvula');
    } finally {
      setIsLoading(false);
    }
  }, [dispatch, onValveDetected]);

  const handleARDetection = useCallback(async (objectData: any) => {
    try {
      setIsLoading(true);
      // Procesar datos de detección AR para identificar características de válvula
      const valveType = analyzeValveFeatures(objectData);
      const specifications = await supabaseService.searchValveBySpecifications(valveType);
      
      if (specifications) {
        setDetectedValve(specifications.valve);
        setScanResult({
          type: 'ar',
          data: `AR-${valveType}`,
          confidence: objectData.confidence,
        });
        onValveDetected?.(specifications.valve);
      }
    } catch (error) {
      console.error('Error en detección AR:', error);
      Alert.alert('Error AR', 'No se pudo analizar la válvula con AR');
    } finally {
      setIsLoading(false);
    }
  }, [onValveDetected]);

  const analyzeValveFeatures = (objectData: any): Partial<ValveSpecifications> => {
    // Análisis de características visuales de válvulas basado en detección AR
    const { shape, dimensions, material, components } = objectData;
    
    let valveType = 'ball';
    let materialType = 'steel';
    let diameter = 50;

    // Lógica para determinar tipo de válvula basada en forma
    if (shape.includes('sphere')) {
      valveType = 'ball';
    } else if (shape.includes('disc') || shape.includes('plate')) {
      valveType = 'butterfly';
    } else if (shape.includes('gate')) {
      valveType = 'gate';
    } else if (shape.includes('globe')) {
      valveType = 'globe';
    }

    // Determinar material basado en color/textura
    if (material?.color === 'silver') materialType = 'steel';
    else if (material?.color === 'black') materialType = 'iron';
    else if (material?.color === 'bronze') materialType = 'bronze';

    // Estimar diámetro basado en dimensiones detectadas
    if (dimensions?.width) {
      diameter = Math.round(dimensions.width * 1000); // convertir a mm
    }

    return {
      type: valveType,
      material: materialType,
      diameter,
      brand: 'Detected',
      model: 'AR Detection',
    };
  };

  const resetScan = () => {
    setDetectedValve(null);
    setScanResult(null);
    setIsScanning(false);
  };

  const renderARKitView = () => {
    if (Platform.OS === 'ios') {
      return (
        <ARKit.WorldTrackingConfiguration
          detectionImages={[
            { name: 'valve_qr', uri: require('../../assets/images/valve_marker.jpg') },
          ]}
          planeDetection={['horizontal', 'vertical']}
          onCameraDidUpdateTracking={handleARDetection}
          onPlaneDetected={(anchor: any) => {
            console.log('Plano detectado:', anchor);
          }}
        >
          <ARKit.Scene>
            {detectedValve && renderAROverlay()}
          </ARKit.Scene>
        </ARKit.WorldTrackingConfiguration>
      );
    } else {
      // Implementación ARCore con Three.js
      return (
        <ThreeAR
          style={{ flex: 1 }}
          detectionImages={[
            require('../../assets/images/valve_marker.jpg'),
          ]}
          onTrackingUpdated={handleARDetection}
        >
          {detectedValve && renderAROverlay()}
        </ThreeAR>
      );
    }
  };

  const renderAROverlay = () => {
    if (!detectedValve) return null;

    return (
      <View style={styles.arOverlay}>
        <View style={styles.valveInfoCard}>
          <Text style={styles.valveName}>{detectedValve.name}</Text>
          <Text style={styles.valveType}>Tipo: {detectedValve.type}</Text>
          <Text style={styles.valveCode}>Código: {detectedValve.code}</Text>
          
          {detectedValve.manufacturer && (
            <Text style={styles.valveManufacturer}>
              Fabricante: {detectedValve.manufacturer}
            </Text>
          )}
          
          <TouchableOpacity
            style={styles.detailsButton}
            onPress={() => {
              // Navegar a detalles de válvula
              // @ts-ignore
              navigation.navigate('ValveDetails', { valve: detectedValve });
            }}
          >
            <Text style={styles.detailsButtonText}>Ver Detalles Completos</Text>
          </TouchableOpacity>
        </View>
      </View>
    );
  };

  const renderCameraView = () => {
    if (!hasPermission || !device) {
      return (
        <View style={styles.permissionContainer}>
          <ActivityIndicator size="large" color="#2563eb" />
          <Text style={styles.permissionText}>
            {!hasPermission ? 'Solicitando permisos de cámara...' : 'Cargando cámara...'}
          </Text>
        </View>
      );
    }

    return (
      <View style={styles.cameraContainer}>
        <Camera
          ref={cameraRef}
          style={styles.camera}
          device={device}
          isActive={true}
          frameProcessor={(frame) => {
            // Procesar frame para detectar códigos QR/barcode
            if (!isScanning) return;
            
            try {
              // Aquí se implementaría la detección real
              // Por ahora simulamos
              // console.log('Procesando frame...');
            } catch (error) {
              console.error('Error procesando frame:', error);
            }
          }}
          frameProcessorFps={30}
        />

        {/* Controles de escaneo */}
        <View style={styles.scanControls}>
          <TouchableOpacity
            style={[styles.scanButton, isScanning && styles.scanButtonActive]}
            onPress={() => setIsScanning(!isScanning)}
            disabled={isLoading}
          >
            <Text style={styles.scanButtonText}>
              {isLoading ? 'Escaneando...' : isScanning ? 'Detener Escaneo' : 'Iniciar Escaneo'}
            </Text>
          </TouchableOpacity>

          <TouchableOpacity
            style={styles.qrButton}
            onPress={() => {
              // Simular escaneo QR
              handleQRScan('QR-VALVE-001');
            }}
          >
            <Text style={styles.qrButtonText}>Simular QR</Text>
          </TouchableOpacity>

          <TouchableOpacity
            style={styles.barcodeButton}
            onPress={() => {
              // Simular escaneo código de barras
              handleBarcodeScan('BC-123456789');
            }}
          >
            <Text style={styles.barcodeButtonText}>Simular Código</Text>
          </TouchableOpacity>
        </View>

        {/* Overlay de resultado */}
        {scanResult && (
          <View style={styles.resultOverlay}>
            <Text style={styles.resultText}>
              Detectado: {scanResult.type.toUpperCase()} - {scanResult.data}
            </Text>
            <Text style={styles.confidenceText}>
              Confianza: {(scanResult.confidence * 100).toFixed(1)}%
            </Text>
          </View>
        )}
      </View>
    );
  };

  if (!device) {
    return (
      <View style={styles.loadingContainer}>
        <MaterialIndicator color="#2563eb" />
        <Text style={styles.loadingText}>Cargando cámara...</Text>
      </View>
    );
  }

  return (
    <View style={styles.container}>
      {/* Toggle entre AR y Cámara */}
      <View style={styles.modeToggle}>
        <TouchableOpacity
          style={styles.modeButton}
          onPress={() => setIsScanning(false)}
        >
          <Text style={styles.modeButtonText}>Cámara</Text>
        </TouchableOpacity>
        <TouchableOpacity style={styles.modeButton}>
          <Text style={styles.modeButtonText}>AR</Text>
        </TouchableOpacity>
      </View>

      {/* Vista principal */}
      {isScanning ? renderCameraView() : renderCameraView()}

      {/* Acciones rápidas */}
      <View style={styles.quickActions}>
        <TouchableOpacity
          style={styles.resetButton}
          onPress={resetScan}
        >
          <Text style={styles.resetButtonText}>Reiniciar</Text>
        </TouchableOpacity>
        
        <TouchableOpacity
          style={styles.saveButton}
          onPress={() => {
            if (detectedValve) {
              Alert.alert('Éxito', 'Válvula guardada exitosamente');
            }
          }}
          disabled={!detectedValve}
        >
          <Text style={[
            styles.saveButtonText,
            !detectedValve && styles.saveButtonTextDisabled
          ]}>
            Guardar
          </Text>
        </TouchableOpacity>
      </View>

      {isLoading && (
        <View style={styles.loadingOverlay}>
          <MaterialIndicator color="#2563eb" />
          <Text style={styles.loadingText}>Procesando identificación...</Text>
        </View>
      )}
    </View>
  );
};

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#000',
  },
  modeToggle: {
    flexDirection: 'row',
    position: 'absolute',
    top: 50,
    left: 20,
    right: 20,
    zIndex: 1000,
    backgroundColor: 'rgba(0, 0, 0, 0.7)',
    borderRadius: 25,
    padding: 5,
  },
  modeButton: {
    flex: 1,
    paddingVertical: 12,
    borderRadius: 20,
    alignItems: 'center',
  },
  modeButtonText: {
    color: '#fff',
    fontWeight: 'bold',
    fontSize: 16,
  },
  cameraContainer: {
    flex: 1,
    position: 'relative',
  },
  camera: {
    flex: 1,
  },
  permissionContainer: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    backgroundColor: '#1f2937',
  },
  permissionText: {
    color: '#fff',
    marginTop: 16,
    textAlign: 'center',
    fontSize: 16,
  },
  scanControls: {
    position: 'absolute',
    bottom: 120,
    left: 20,
    right: 20,
    flexDirection: 'row',
    justifyContent: 'space-between',
  },
  scanButton: {
    backgroundColor: '#2563eb',
    paddingVertical: 15,
    paddingHorizontal: 25,
    borderRadius: 25,
    flex: 2,
    marginHorizontal: 5,
  },
  scanButtonActive: {
    backgroundColor: '#dc2626',
  },
  scanButtonText: {
    color: '#fff',
    textAlign: 'center',
    fontWeight: 'bold',
    fontSize: 14,
  },
  qrButton: {
    backgroundColor: '#10b981',
    paddingVertical: 15,
    paddingHorizontal: 15,
    borderRadius: 25,
    flex: 1,
    marginHorizontal: 5,
  },
  qrButtonText: {
    color: '#fff',
    textAlign: 'center',
    fontWeight: 'bold',
    fontSize: 12,
  },
  barcodeButton: {
    backgroundColor: '#f59e0b',
    paddingVertical: 15,
    paddingHorizontal: 15,
    borderRadius: 25,
    flex: 1,
    marginHorizontal: 5,
  },
  barcodeButtonText: {
    color: '#fff',
    textAlign: 'center',
    fontWeight: 'bold',
    fontSize: 12,
  },
  resultOverlay: {
    position: 'absolute',
    top: 150,
    left: 20,
    right: 20,
    backgroundColor: 'rgba(0, 0, 0, 0.8)',
    padding: 15,
    borderRadius: 10,
  },
  resultText: {
    color: '#10b981',
    fontSize: 16,
    fontWeight: 'bold',
    textAlign: 'center',
  },
  confidenceText: {
    color: '#6b7280',
    fontSize: 12,
    textAlign: 'center',
    marginTop: 5,
  },
  arOverlay: {
    position: 'absolute',
    bottom: 200,
    left: 20,
    right: 20,
    zIndex: 1000,
  },
  valveInfoCard: {
    backgroundColor: 'rgba(255, 255, 255, 0.95)',
    padding: 20,
    borderRadius: 15,
    elevation: 8,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.3,
    shadowRadius: 4,
  },
  valveName: {
    fontSize: 20,
    fontWeight: 'bold',
    color: '#1f2937',
    marginBottom: 5,
  },
  valveType: {
    fontSize: 16,
    color: '#374151',
    marginBottom: 3,
  },
  valveCode: {
    fontSize: 14,
    color: '#6b7280',
    marginBottom: 3,
  },
  valveManufacturer: {
    fontSize: 14,
    color: '#6b7280',
    marginBottom: 15,
  },
  detailsButton: {
    backgroundColor: '#2563eb',
    paddingVertical: 12,
    paddingHorizontal: 20,
    borderRadius: 8,
    alignItems: 'center',
  },
  detailsButtonText: {
    color: '#fff',
    fontWeight: 'bold',
    fontSize: 16,
  },
  quickActions: {
    position: 'absolute',
    bottom: 20,
    left: 20,
    right: 20,
    flexDirection: 'row',
    justifyContent: 'space-between',
  },
  resetButton: {
    backgroundColor: '#6b7280',
    paddingVertical: 12,
    paddingHorizontal: 20,
    borderRadius: 25,
    flex: 1,
    marginHorizontal: 5,
  },
  resetButtonText: {
    color: '#fff',
    textAlign: 'center',
    fontWeight: 'bold',
    fontSize: 14,
  },
  saveButton: {
    backgroundColor: '#10b981',
    paddingVertical: 12,
    paddingHorizontal: 20,
    borderRadius: 25,
    flex: 1,
    marginHorizontal: 5,
  },
  saveButtonText: {
    color: '#fff',
    textAlign: 'center',
    fontWeight: 'bold',
    fontSize: 14,
  },
  saveButtonTextDisabled: {
    color: '#9ca3af',
  },
  loadingOverlay: {
    position: 'absolute',
    top: 0,
    left: 0,
    right: 0,
    bottom: 0,
    backgroundColor: 'rgba(0, 0, 0, 0.7)',
    justifyContent: 'center',
    alignItems: 'center',
    zIndex: 2000,
  },
  loadingContainer: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    backgroundColor: '#1f2937',
  },
  loadingText: {
    color: '#fff',
    marginTop: 16,
    fontSize: 16,
  },
});

export default ARValveIdentifier;