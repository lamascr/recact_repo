import React, { useState, useRef, useCallback, useEffect } from 'react';
import {
  View,
  Text,
  StyleSheet,
  TouchableOpacity,
  Alert,
  Dimensions,
  Platform,
  Image,
} from 'react-native';
import { Camera, useCameraDevices, Frame, runAtTargetFps } from 'react-native-vision-camera';
import { MaterialCommunityIcons } from '@expo/vector-icons';
import { PERMISSIONS, request, check } from 'react-native-permissions';
import { ValveVisualProperties, ValveImageAnalysis, ARDetectionResult } from '../../types';
import { valveDatabaseService } from '../../services/valveDatabase';

const { width: screenWidth, height: screenHeight } = Dimensions.get('window');

interface ARCameraViewProps {
  onDetectionResult?: (result: ARDetectionResult) => void;
  onError?: (error: string) => void;
  onCameraReady?: () => void;
  config?: {
    resolution?: 'low' | 'medium' | 'high';
    fps?: number;
    enableTorch?: boolean;
    autoDetect?: boolean;
  };
}

const ARCameraView: React.FC<ARCameraViewProps> = ({
  onDetectionResult,
  onError,
  onCameraReady,
  config = {
    resolution: 'high',
    fps: 30,
    enableTorch: true,
    autoDetect: true,
  },
}) => {
  const cameraRef = useRef<Camera>(null);
  const [hasPermission, setHasPermission] = useState(false);
  const [isActive, setIsActive] = useState(true);
  const [torchEnabled, setTorchEnabled] = useState(false);
  const [lastFrameTime, setLastFrameTime] = useState(0);
  const [detectionCount, setDetectionCount] = useState(0);
  const [lastDetection, setLastDetection] = useState<Date | null>(null);
  const [isProcessing, setIsProcessing] = useState(false);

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
          'Se necesita acceso a la cámara para identificar válvulas con realidad aumentada',
          [
            {
              text: 'Cancelar',
              style: 'cancel',
              onPress: () => onError?.('Permisos de cámara denegados'),
            },
            {
              text: 'Configurar',
              onPress: () => {
                if (Platform.OS === 'ios') {
                  // Linking.openURL('app-settings:');
                } else {
                  // Linking.openSettings();
                }
              },
            },
          ]
        );
      } else {
        onCameraReady?.();
      }
    } catch (error) {
      console.error('Error solicitando permisos de cámara:', error);
      onError?.('Error al solicitar permisos de cámara');
    }
  };

  const toggleTorch = useCallback(() => {
    setTorchEnabled(!torchEnabled);
  }, [torchEnabled]);

  const captureFrame = useCallback(async () => {
    try {
      if (!cameraRef.current || !isActive) return;

      const frame = await cameraRef.current.takePhoto({
        enableAutoDistortionCorrection: true,
        enableAutoRedEyeReduction: true,
        enableAutoStabilization: true,
      });

      return frame;
    } catch (error) {
      console.error('Error capturando frame:', error);
      return null;
    }
  }, [isActive]);

  const processFrame = useCallback(async (frame: Frame) => {
    if (isProcessing) return;

    const now = Date.now();
    if (now - lastFrameTime < 100) return; // Limitar a 10 FPS máximo

    setLastFrameTime(now);
    setIsProcessing(true);

    try {
      // Analizar frame para detectar válvulas
      const analysis = await analyzeFrameForValves(frame);
      
      if (analysis && analysis.confidence > 0.7) {
        setDetectionCount(prev => prev + 1);
        setLastDetection(new Date());

        // Buscar válvula en base de datos
        const valveMatch = await valveDatabaseService.searchValveByVisualProperties(
          analysis.visualProperties || {}
        );

        if (valveMatch) {
          const detectionResult: ARDetectionResult = {
            valve: valveMatch.valve,
            confidence: analysis.confidence * valveMatch.matchScore,
            detectionMethod: 'visual',
            visualProperties: analysis.visualProperties,
            timestamp: new Date(),
          };

          onDetectionResult?.(detectionResult);
        }
      }
    } catch (error) {
      console.error('Error procesando frame:', error);
      onError?.('Error procesando imagen');
    } finally {
      setIsProcessing(false);
    }
  }, [isProcessing, lastFrameTime, onDetectionResult, onError]);

  const analyzeFrameForValves = async (frame: Frame): Promise<ValveImageAnalysis | null> => {
    try {
      // Simular análisis de imagen para detección de válvulas
      // En una implementación real, aquí se usaría un modelo ML/AI
      
      // Ejemplo de detección simulada
      const mockVisualProperties: ValveVisualProperties = {
        shape: ['sphere', 'cylinder'],
        hasHandle: true,
        approximateSize: 0.1,
        color: 'silver',
        texture: 'metallic',
        finish: 'polished',
        components: {
          hasFlanges: true,
          numberOfBolts: 4,
          hasNameplate: true,
        },
      };

      const mockAnalysis: ValveImageAnalysis = {
        detectedObjects: [
          {
            type: 'valve',
            boundingBox: {
              x: frame.width * 0.3,
              y: frame.height * 0.3,
              width: frame.width * 0.4,
              height: frame.height * 0.4,
            },
            confidence: 0.85,
            attributes: {
              type: 'ball',
              material: 'steel',
            },
          },
        ],
        estimatedValveType: 'ball',
        confidence: 0.85,
        processingTime: 150,
      };

      mockAnalysis.visualProperties = mockVisualProperties;
      return mockAnalysis;

    } catch (error) {
      console.error('Error analizando frame:', error);
      return null;
    }
  };

  const renderFrameProcessor = () => {
    if (!config.autoDetect) return null;

    return (
      <Camera
        ref={cameraRef}
        style={styles.hiddenCamera}
        device={device}
        isActive={isActive}
        frameProcessor={(frame) => {
          runAtTargetFps(config.fps || 30, () => {
            processFrame(frame);
          });
        }}
        frameProcessorFps={config.fps || 30}
      />
    );
  };

  const renderCamera = () => {
    if (!hasPermission || !device) {
      return (
        <View style={styles.permissionContainer}>
          <MaterialCommunityIcons name="camera-off" size={64} color="#6b7280" />
          <Text style={styles.permissionText}>
            {!hasPermission ? 'Cámara no disponible' : 'Cargando cámara...'}
          </Text>
          {hasPermission && (
            <TouchableOpacity
              style={styles.retryButton}
              onPress={requestCameraPermission}
            >
              <Text style={styles.retryButtonText}>Reintentar</Text>
            </TouchableOpacity>
          )}
        </View>
      );
    }

    return (
      <View style={styles.cameraContainer}>
        <Camera
          ref={cameraRef}
          style={styles.camera}
          device={device}
          isActive={isActive}
          audio={false}
          enableZoomGesture
          enablePinchToZoom
          zoom={0}
          focus={undefined}
          exposure={0}
        />

        {/* Overlay de detección */}
        <View style={styles.detectionOverlay}>
          <View style={styles.scanFrame}>
            <View style={[styles.corner, styles.topLeft]} />
            <View style={[styles.corner, styles.topRight]} />
            <View style={[styles.corner, styles.bottomLeft]} />
            <View style={[styles.corner, styles.bottomRight]} />
          </View>

          <Text style={styles.instructionText}>
            Apunta la cámara hacia la válvula para identificarla
          </Text>
        </View>

        {/* Controles de cámara */}
        <View style={styles.cameraControls}>
          <TouchableOpacity
            style={styles.controlButton}
            onPress={() => setIsActive(!isActive)}
          >
            <MaterialCommunityIcons
              name={isActive ? 'pause' : 'play'}
              size={24}
              color="#fff"
            />
          </TouchableOpacity>

          <TouchableOpacity
            style={styles.captureButton}
            onPress={async () => {
              const frame = await captureFrame();
              if (frame) {
                await processFrame(frame);
              }
            }}
            disabled={isProcessing}
          >
            <View style={[
              styles.captureButtonInner,
              isProcessing && styles.captureButtonProcessing
            ]}>
              {isProcessing ? (
                <MaterialCommunityIcons name="loading" size={24} color="#fff" />
              ) : (
                <MaterialCommunityIcons name="camera" size={24} color="#fff" />
              )}
            </View>
          </TouchableOpacity>

          <TouchableOpacity
            style={styles.controlButton}
            onPress={toggleTorch}
          >
            <MaterialCommunityIcons
              name={torchEnabled ? 'flashlight' : 'flashlight-off'}
              size={24}
              color="#fff"
            />
          </TouchableOpacity>
        </View>

        {/* Información de estado */}
        <View style={styles.statusInfo}>
          <View style={styles.statusItem}>
            <MaterialCommunityIcons name="radar" size={16} color="#10b981" />
            <Text style={styles.statusText}>
              Detecciones: {detectionCount}
            </Text>
          </View>
          
          {lastDetection && (
            <View style={styles.statusItem}>
              <MaterialCommunityIcons name="clock" size={16} color="#6b7280" />
              <Text style={styles.statusText}>
                Última: {Math.floor((Date.now() - lastDetection.getTime()) / 1000)}s
              </Text>
            </View>
          )}

          <View style={styles.statusItem}>
            <MaterialCommunityIcons
              name="record-rec"
              size={16}
              color={isActive ? '#ef4444' : '#6b7280'}
            />
            <Text style={styles.statusText}>
              {isActive ? 'Activo' : 'Pausado'}
            </Text>
          </View>
        </View>

        {/* Instrucciones */}
        <View style={styles.instructions}>
          <TouchableOpacity style={styles.instructionItem}>
            <MaterialCommunityIcons name="lightbulb" size={16} color="#f59e0b" />
            <Text style={styles.instructionText}>
              Asegúrate de tener buena iluminación
            </Text>
          </TouchableOpacity>
          
          <TouchableOpacity style={styles.instructionItem}>
            <MaterialCommunityIcons name="move-resize" size={16} color="#3b82f6" />
            <Text style={styles.instructionText}>
              Mantén la válvula en el centro del marco
            </Text>
          </TouchableOpacity>
        </View>
      </View>
    );
  };

  return (
    <View style={styles.container}>
      {renderCamera()}
      {renderFrameProcessor()}
    </View>
  );
};

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#000',
  },
  cameraContainer: {
    flex: 1,
    position: 'relative',
  },
  camera: {
    flex: 1,
  },
  hiddenCamera: {
    position: 'absolute',
    width: 1,
    height: 1,
    opacity: 0,
  },
  permissionContainer: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    backgroundColor: '#1f2937',
    padding: 20,
  },
  permissionText: {
    color: '#fff',
    fontSize: 16,
    textAlign: 'center',
    marginTop: 16,
    marginBottom: 24,
  },
  retryButton: {
    backgroundColor: '#2563eb',
    paddingHorizontal: 24,
    paddingVertical: 12,
    borderRadius: 8,
  },
  retryButtonText: {
    color: '#fff',
    fontSize: 16,
    fontWeight: 'bold',
  },
  detectionOverlay: {
    position: 'absolute',
    top: screenHeight * 0.2,
    left: 0,
    right: 0,
    alignItems: 'center',
    zIndex: 100,
  },
  scanFrame: {
    width: screenWidth * 0.7,
    height: screenWidth * 0.7,
    position: 'relative',
    marginBottom: 20,
  },
  corner: {
    position: 'absolute',
    width: 20,
    height: 20,
    borderColor: '#2563eb',
    borderWidth: 3,
  },
  topLeft: {
    top: -2,
    left: -2,
    borderRightWidth: 0,
    borderBottomWidth: 0,
  },
  topRight: {
    top: -2,
    right: -2,
    borderLeftWidth: 0,
    borderBottomWidth: 0,
  },
  bottomLeft: {
    bottom: -2,
    left: -2,
    borderRightWidth: 0,
    borderTopWidth: 0,
  },
  bottomRight: {
    bottom: -2,
    right: -2,
    borderLeftWidth: 0,
    borderTopWidth: 0,
  },
  instructionText: {
    color: '#fff',
    fontSize: 14,
    textAlign: 'center',
    backgroundColor: 'rgba(0, 0, 0, 0.7)',
    paddingHorizontal: 16,
    paddingVertical: 8,
    borderRadius: 20,
  },
  cameraControls: {
    position: 'absolute',
    bottom: 80,
    left: 0,
    right: 0,
    flexDirection: 'row',
    justifyContent: 'center',
    alignItems: 'center',
    paddingHorizontal: 20,
  },
  controlButton: {
    width: 50,
    height: 50,
    borderRadius: 25,
    backgroundColor: 'rgba(0, 0, 0, 0.5)',
    justifyContent: 'center',
    alignItems: 'center',
    marginHorizontal: 15,
  },
  captureButton: {
    width: 70,
    height: 70,
    borderRadius: 35,
    backgroundColor: 'rgba(0, 0, 0, 0.5)',
    justifyContent: 'center',
    alignItems: 'center',
    marginHorizontal: 20,
  },
  captureButtonInner: {
    width: 60,
    height: 60,
    borderRadius: 30,
    backgroundColor: '#2563eb',
    justifyContent: 'center',
    alignItems: 'center',
  },
  captureButtonProcessing: {
    backgroundColor: '#f59e0b',
  },
  statusInfo: {
    position: 'absolute',
    top: 60,
    right: 20,
    backgroundColor: 'rgba(0, 0, 0, 0.8)',
    padding: 12,
    borderRadius: 8,
    minWidth: 120,
  },
  statusItem: {
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: 4,
  },
  statusText: {
    color: '#fff',
    fontSize: 12,
    marginLeft: 6,
  },
  instructions: {
    position: 'absolute',
    left: 20,
    bottom: 160,
    right: 20,
  },
  instructionItem: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: 'rgba(0, 0, 0, 0.8)',
    padding: 10,
    borderRadius: 8,
    marginBottom: 8,
  },
});

export default ARCameraView;