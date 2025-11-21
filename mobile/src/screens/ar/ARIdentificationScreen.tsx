import React, { useState, useEffect } from 'react';
import {
  View,
  Text,
  StyleSheet,
  TouchableOpacity,
  Alert,
  Modal,
  ScrollView,
  StatusBar,
} from 'react-native';
import { useNavigation, useFocusEffect } from '@react-navigation/native';
import { MaterialCommunityIcons } from '@expo/vector-icons';
import ARCameraView from '../../components/ar/ARCameraView';
import ValveOverlay from '../../components/ar/ValveOverlay';
import { useAppDispatch, useAppSelector } from '../../hooks/redux';
import { Valve, ARDetectionResult, ARState, ValveMatch } from '../../types';
import { saveValveDetection } from '../../store/slices/valvesSlice';
import { valveDatabaseService } from '../../services/valveDatabase';

type DetectionMode = 'camera' | 'qr' | 'barcode' | 'ar';

const ARIdentificationScreen: React.FC = () => {
  const navigation = useNavigation();
  const dispatch = useAppDispatch();
  const user = useAppSelector(state => state.auth.user);
  
  // Estados principales
  const [currentMode, setCurrentMode] = useState<DetectionMode>('camera');
  const [detectedValve, setDetectedValve] = useState<Valve | null>(null);
  const [detectionResult, setDetectionResult] = useState<ARDetectionResult | null>(null);
  const [isOverlayVisible, setIsOverlayVisible] = useState(false);
  const [isProcessing, setIsProcessing] = useState(false);
  const [cameraReady, setCameraReady] = useState(false);
  const [error, setError] = useState<string | null>(null);

  // Estados de configuración
  const [showInstructions, setShowInstructions] = useState(true);
  const [autoHideOverlay, setAutoHideOverlay] = useState(true);
  const [overlayTimeout] = useState(10000); // 10 segundos

  // Limpiar datos cuando la pantalla pierde el foco
  useFocusEffect(
    React.useCallback(() => {
      return () => {
        setDetectedValve(null);
        setDetectionResult(null);
        setIsOverlayVisible(false);
      };
    }, [])
  );

  // Manejar resultado de detección
  const handleDetectionResult = useCallback(async (result: ARDetectionResult) => {
    setIsProcessing(true);
    setError(null);

    try {
      setDetectionResult(result);
      setDetectedValve(result.valve);
      
      // Registrar detección en el historial
      if (user) {
        await valveDatabaseService.recordARDetection(
          user.id,
          result.valve.id,
          {
            detection_type: result.detectionMethod,
            confidence_score: result.confidence,
            visual_properties: result.visualProperties,
            position: result.position,
          }
        );
      }

      // Mostrar overlay automáticamente si está configurado
      if (autoHideOverlay) {
        setIsOverlayVisible(true);
        
        // Auto-ocultar después del timeout
        setTimeout(() => {
          setIsOverlayVisible(false);
        }, overlayTimeout);
      }

      // Feedback háptico si está disponible
      if (result.confidence > 0.8) {
        // Haptic feedback para detección exitosa
        // Haptic.impact(Haptic.ImpactFeedbackStyle.Medium);
      }

      // Guardar en Redux para persistencia
      dispatch(saveValveDetection(result));

    } catch (error) {
      console.error('Error procesando detección:', error);
      setError('Error procesando la identificación de la válvula');
      Alert.alert('Error', 'No se pudo procesar la identificación de la válvula');
    } finally {
      setIsProcessing(false);
    }
  }, [dispatch, user, autoHideOverlay, overlayTimeout]);

  // Manejar errores de cámara
  const handleCameraError = useCallback((errorMessage: string) => {
    setError(errorMessage);
    console.error('Error de cámara AR:', errorMessage);
  }, []);

  // Cambiar modo de detección
  const changeDetectionMode = (mode: DetectionMode) => {
    setCurrentMode(mode);
    setDetectedValve(null);
    setDetectionResult(null);
    setIsOverlayVisible(false);
    setError(null);
  };

  // Simular detección para testing
  const simulateDetection = async () => {
    try {
      const mockResult = {
        valve: {
          id: '1',
          code: 'VAL-AR-001',
          name: 'Válvula de Bola AR 2"',
          type: 'ball' as const,
          manufacturer: 'TechValves Inc.',
          model: 'BV-AR-200',
          specifications: {
            size: '2 inches',
            diameter: 50,
            pressureRating: '150 PSI',
            pressure_rating: 10,
            material: 'Stainless Steel 316',
            connectionType: 'Threaded NPT',
            flowCoefficient: 85,
            brand: 'TechValves',
            temperature_range: '-20°C to 200°C',
          },
          location: {
            facility: 'Planta Industrial',
            building: 'Edificio Principal',
            floor: 'Primer Piso',
            room: 'Sala de Control',
            coordinates: { x: 100, y: 200, z: 0 },
          },
          status: 'active' as const,
          installationDate: new Date('2023-05-15'),
          lastMaintenanceDate: new Date('2024-03-15'),
          nextMaintenanceDate: new Date('2025-03-15'),
          createdAt: new Date(),
          updatedAt: new Date(),
        },
        confidence: 0.94,
        detectionMethod: 'visual' as const,
        visualProperties: {
          shape: ['sphere', 'cylinder'],
          hasHandle: true,
          approximateSize: 0.12,
          color: 'silver',
          texture: 'metallic',
          finish: 'polished',
          components: {
            hasFlanges: true,
            hasThreadedConnections: true,
            numberOfBolts: 4,
            hasNameplate: true,
          },
          operatingConditions: {
            temperature: 25,
            pressure: 8,
            vibrationLevel: 'low' as const,
          },
          identificationFeatures: {
            hasSerialNumber: true,
            hasQRCode: false,
            hasBarcode: false,
          },
        },
        position: { x: 0, y: 0, z: -0.3 },
        timestamp: new Date(),
      };

      await handleDetectionResult(mockResult);
    } catch (error) {
      console.error('Error en simulación:', error);
      Alert.alert('Error', 'Error en la simulación de detección');
    }
  };

  // Navegación de acciones
  const handleShowDetails = () => {
    if (detectedValve) {
      // @ts-ignore
      navigation.navigate('ValveDetails', { valve: detectedValve });
    }
  };

  const handleEditValve = () => {
    if (detectedValve) {
      // @ts-ignore
      navigation.navigate('EditValve', { valveId: detectedValve.id });
    }
  };

  const handleMarkMaintenance = () => {
    if (detectedValve) {
      // @ts-ignore
      navigation.navigate('Maintenance', { 
        screen: 'AddMaintenance',
        params: { valveId: detectedValve.id } 
      });
    }
  };

  const handleCloseOverlay = () => {
    setIsOverlayVisible(false);
  };

  // Componente de instrucciones
  const renderInstructions = () => (
    <Modal
      visible={showInstructions}
      animationType="slide"
      transparent={true}
      onRequestClose={() => setShowInstructions(false)}
    >
      <View style={styles.instructionsModal}>
        <View style={styles.instructionsContent}>
          <View style={styles.instructionsHeader}>
            <MaterialCommunityIcons name="help-circle" size={32} color="#2563eb" />
            <Text style={styles.instructionsTitle}>Identificación de Válvulas AR</Text>
            <TouchableOpacity
              onPress={() => setShowInstructions(false)}
              style={styles.closeModalButton}
            >
              <MaterialCommunityIcons name="close" size={24} color="#6b7280" />
            </TouchableOpacity>
          </View>

          <ScrollView style={styles.instructionsBody} showsVerticalScrollIndicator={false}>
            <View style={styles.instructionSection}>
              <Text style={styles.sectionTitle}>Modos de Identificación</Text>
              
              <View style={styles.modeCard}>
                <MaterialCommunityIcons name="camera" size={24} color="#2563eb" />
                <View style={styles.modeInfo}>
                  <Text style={styles.modeTitle}>Cámara Visual</Text>
                  <Text style={styles.modeDescription}>
                    Usa la cámara para detectar características visuales de la válvula
                  </Text>
                </View>
              </View>

              <View style={styles.modeCard}>
                <MaterialCommunityIcons name="qrcode" size={24} color="#10b981" />
                <View style={styles.modeInfo}>
                  <Text style={styles.modeTitle}>Código QR</Text>
                  <Text style={styles.modeDescription}>
                    Escanea códigos QR para identificación rápida
                  </Text>
                </View>
              </View>

              <View style={styles.modeCard}>
                <MaterialCommunityIcons name="barcode-scan" size={24} color="#f59e0b" />
                <View style={styles.modeInfo}>
                  <Text style={styles.modeTitle}>Código de Barras</Text>
                  <Text style={styles.modeDescription}>
                    Escanea códigos de barras tradicionales
                  </Text>
                </View>
              </View>

              <View style={styles.modeCard}>
                <MaterialCommunityIcons name="augmented-reality" size={24} color="#8b5cf6" />
                <View style={styles.modeInfo}>
                  <Text style={styles.modeTitle}>Realidad Aumentada</Text>
                  <Text style={styles.modeDescription}>
                    Combina detección visual con overlay de información
                  </Text>
                </View>
              </View>
            </View>

            <View style={styles.instructionSection}>
              <Text style={styles.sectionTitle}>Consejos para Mejor Identificación</Text>
              
              <View style={styles.tipItem}>
                <MaterialCommunityIcons name="lightbulb" size={20} color="#f59e0b" />
                <Text style={styles.tipText}>
                  Asegúrate de tener buena iluminación para mejor detección
                </Text>
              </View>

              <View style={styles.tipItem}>
                <MaterialCommunityIcons name="target" size={20} color="#10b981" />
                <Text style={styles.tipText}>
                  Mantén la válvula en el centro del marco de escaneo
                </Text>
              </View>

              <View style={styles.tipItem}>
                <MaterialCommunityIcons name="hand-front-right" size={20} color="#3b82f6" />
                <Text style={styles.tipText}>
                  Evita mover la cámara durante la detección
                </Text>
              </View>

              <View style={styles.tipItem}>
                <MaterialCommunityIcons name="view-grid" size={20} color="#8b5cf6" />
                <Text style={styles.tipText}>
                  Si la detección falla, intenta desde diferentes ángulos
                </Text>
              </View>
            </View>
          </ScrollView>

          <TouchableOpacity
            style={styles.startButton}
            onPress={() => setShowInstructions(false)}
          >
            <Text style={styles.startButtonText}>Comenzar Identificación</Text>
          </TouchableOpacity>
        </View>
      </View>
    </Modal>
  );

  // Renderizar contenido principal
  const renderMainContent = () => (
    <View style={styles.container}>
      <StatusBar barStyle="light-content" backgroundColor="#000" />
      
      {/* Header */}
      <View style={styles.header}>
        <TouchableOpacity
          style={styles.backButton}
          onPress={() => navigation.goBack()}
        >
          <MaterialCommunityIcons name="arrow-left" size={24} color="#fff" />
        </TouchableOpacity>
        
        <Text style={styles.headerTitle}>Identificación AR</Text>
        
        <TouchableOpacity
          style={styles.helpButton}
          onPress={() => setShowInstructions(true)}
        >
          <MaterialCommunityIcons name="help-circle" size={24} color="#fff" />
        </TouchableOpacity>
      </View>

      {/* Selector de modo */}
      <View style={styles.modeSelector}>
        <TouchableOpacity
          style={[styles.modeButton, currentMode === 'camera' && styles.modeButtonActive]}
          onPress={() => changeDetectionMode('camera')}
        >
          <MaterialCommunityIcons
            name="camera"
            size={20}
            color={currentMode === 'camera' ? '#fff' : '#6b7280'}
          />
          <Text style={[
            styles.modeButtonText,
            currentMode === 'camera' && styles.modeButtonTextActive
          ]}>
            Cámara
          </Text>
        </TouchableOpacity>

        <TouchableOpacity
          style={[styles.modeButton, currentMode === 'qr' && styles.modeButtonActive]}
          onPress={() => changeDetectionMode('qr')}
        >
          <MaterialCommunityIcons
            name="qrcode"
            size={20}
            color={currentMode === 'qr' ? '#fff' : '#6b7280'}
          />
          <Text style={[
            styles.modeButtonText,
            currentMode === 'qr' && styles.modeButtonTextActive
          ]}>
            QR
          </Text>
        </TouchableOpacity>

        <TouchableOpacity
          style={[styles.modeButton, currentMode === 'barcode' && styles.modeButtonActive]}
          onPress={() => changeDetectionMode('barcode')}
        >
          <MaterialCommunityIcons
            name="barcode-scan"
            size={20}
            color={currentMode === 'barcode' ? '#fff' : '#6b7280'}
          />
          <Text style={[
            styles.modeButtonText,
            currentMode === 'barcode' && styles.modeButtonTextActive
          ]}>
            Código
          </Text>
        </TouchableOpacity>

        <TouchableOpacity
          style={[styles.modeButton, currentMode === 'ar' && styles.modeButtonActive]}
          onPress={() => changeDetectionMode('ar')}
        >
          <MaterialCommunityIcons
            name="augmented-reality"
            size={20}
            color={currentMode === 'ar' ? '#fff' : '#6b7280'}
          />
          <Text style={[
            styles.modeButtonText,
            currentMode === 'ar' && styles.modeButtonTextActive
          ]}>
            AR
          </Text>
        </TouchableOpacity>
      </View>

      {/* Vista de cámara AR */}
      <View style={styles.cameraContainer}>
        <ARCameraView
          onDetectionResult={handleDetectionResult}
          onError={handleCameraError}
          onCameraReady={() => setCameraReady(true)}
        />
      </View>

      {/* Botones de acción rápida */}
      <View style={styles.actionButtons}>
        <TouchableOpacity
          style={styles.actionButton}
          onPress={simulateDetection}
          disabled={isProcessing}
        >
          <MaterialCommunityIcons
            name="play-circle"
            size={24}
            color="#fff"
          />
          <Text style={styles.actionButtonText}>
            Simular Detección
          </Text>
        </TouchableOpacity>

        <TouchableOpacity
          style={[
            styles.actionButton,
            !detectedValve && styles.actionButtonDisabled
          ]}
          onPress={handleShowDetails}
          disabled={!detectedValve}
        >
          <MaterialCommunityIcons
            name="information"
            size={24}
            color={detectedValve ? '#fff' : '#6b7280'}
          />
          <Text style={[
            styles.actionButtonText,
            !detectedValve && styles.actionButtonTextDisabled
          ]}>
            Ver Detalles
          </Text>
        </TouchableOpacity>

        <TouchableOpacity
          style={[
            styles.actionButton,
            !detectedValve && styles.actionButtonDisabled
          ]}
          onPress={() => setIsOverlayVisible(true)}
          disabled={!detectedValve}
        >
          <MaterialCommunityIcons
            name="eye"
            size={24}
            color={detectedValve ? '#fff' : '#6b7280'}
          />
          <Text style={[
            styles.actionButtonText,
            !detectedValve && styles.actionButtonTextDisabled
          ]}>
            Ver Overlay
          </Text>
        </TouchableOpacity>
      </View>

      {/* Estado de procesamiento */}
      {isProcessing && (
        <View style={styles.processingOverlay}>
          <MaterialCommunityIcons name="loading" size={48} color="#2563eb" />
          <Text style={styles.processingText}>Procesando identificación...</Text>
        </View>
      )}

      {/* Error */}
      {error && (
        <View style={styles.errorOverlay}>
          <MaterialCommunityIcons name="alert-circle" size={48} color="#ef4444" />
          <Text style={styles.errorText}>{error}</Text>
          <TouchableOpacity
            style={styles.retryButton}
            onPress={() => setError(null)}
          >
            <Text style={styles.retryButtonText}>Reintentar</Text>
          </TouchableOpacity>
        </View>
      )}
    </View>
  );

  return (
    <View style={styles.container}>
      {renderMainContent()}

      {/* Overlay de información de válvula */}
      {detectedValve && (
        <ValveOverlay
          valve={detectedValve}
          isVisible={isOverlayVisible}
          onClose={handleCloseOverlay}
          onShowDetails={handleShowDetails}
          onEdit={handleEditValve}
          onMarkMaintenance={handleMarkMaintenance}
        />
      )}

      {/* Modal de instrucciones */}
      {renderInstructions()}
    </View>
  );
};

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#000',
  },
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: 16,
    paddingVertical: 12,
    backgroundColor: 'rgba(0, 0, 0, 0.9)',
    paddingTop: StatusBar.currentHeight ? StatusBar.currentHeight + 12 : 12,
  },
  backButton: {
    width: 40,
    height: 40,
    borderRadius: 20,
    backgroundColor: 'rgba(255, 255, 255, 0.1)',
    justifyContent: 'center',
    alignItems: 'center',
  },
  headerTitle: {
    color: '#fff',
    fontSize: 18,
    fontWeight: 'bold',
  },
  helpButton: {
    width: 40,
    height: 40,
    borderRadius: 20,
    backgroundColor: 'rgba(255, 255, 255, 0.1)',
    justifyContent: 'center',
    alignItems: 'center',
  },
  modeSelector: {
    flexDirection: 'row',
    backgroundColor: 'rgba(0, 0, 0, 0.8)',
    paddingHorizontal: 8,
    paddingVertical: 4,
    marginHorizontal: 16,
    marginVertical: 8,
    borderRadius: 12,
  },
  modeButton: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    paddingVertical: 8,
    paddingHorizontal: 12,
    marginHorizontal: 2,
    borderRadius: 8,
  },
  modeButtonActive: {
    backgroundColor: '#2563eb',
  },
  modeButtonText: {
    color: '#6b7280',
    fontSize: 12,
    fontWeight: '500',
    marginLeft: 4,
  },
  modeButtonTextActive: {
    color: '#fff',
  },
  cameraContainer: {
    flex: 1,
    marginHorizontal: 16,
    borderRadius: 12,
    overflow: 'hidden',
  },
  actionButtons: {
    flexDirection: 'row',
    paddingHorizontal: 16,
    paddingVertical: 12,
    backgroundColor: 'rgba(0, 0, 0, 0.9)',
    gap: 12,
  },
  actionButton: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: '#2563eb',
    paddingVertical: 12,
    borderRadius: 8,
    gap: 8,
  },
  actionButtonDisabled: {
    backgroundColor: '#374151',
  },
  actionButtonText: {
    color: '#fff',
    fontSize: 14,
    fontWeight: 'bold',
  },
  actionButtonTextDisabled: {
    color: '#6b7280',
  },
  processingOverlay: {
    position: 'absolute',
    top: 0,
    left: 0,
    right: 0,
    bottom: 0,
    backgroundColor: 'rgba(0, 0, 0, 0.8)',
    justifyContent: 'center',
    alignItems: 'center',
    gap: 16,
  },
  processingText: {
    color: '#fff',
    fontSize: 16,
    fontWeight: 'bold',
  },
  errorOverlay: {
    position: 'absolute',
    top: 0,
    left: 0,
    right: 0,
    bottom: 0,
    backgroundColor: 'rgba(0, 0, 0, 0.9)',
    justifyContent: 'center',
    alignItems: 'center',
    paddingHorizontal: 32,
    gap: 16,
  },
  errorText: {
    color: '#ef4444',
    fontSize: 16,
    textAlign: 'center',
    fontWeight: 'bold',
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
  instructionsModal: {
    flex: 1,
    backgroundColor: 'rgba(0, 0, 0, 0.8)',
    justifyContent: 'center',
    paddingHorizontal: 20,
  },
  instructionsContent: {
    backgroundColor: '#fff',
    borderRadius: 16,
    maxHeight: '90%',
    padding: 20,
  },
  instructionsHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: 20,
    paddingBottom: 16,
    borderBottomWidth: 1,
    borderBottomColor: '#e5e7eb',
  },
  instructionsTitle: {
    flex: 1,
    fontSize: 20,
    fontWeight: 'bold',
    color: '#1f2937',
    marginLeft: 12,
  },
  closeModalButton: {
    width: 32,
    height: 32,
    borderRadius: 16,
    backgroundColor: '#f3f4f6',
    justifyContent: 'center',
    alignItems: 'center',
  },
  instructionsBody: {
    flex: 1,
  },
  instructionSection: {
    marginBottom: 24,
  },
  sectionTitle: {
    fontSize: 18,
    fontWeight: 'bold',
    color: '#1f2937',
    marginBottom: 12,
  },
  modeCard: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#f9fafb',
    padding: 12,
    borderRadius: 8,
    marginBottom: 8,
  },
  modeInfo: {
    flex: 1,
    marginLeft: 12,
  },
  modeTitle: {
    fontSize: 16,
    fontWeight: 'bold',
    color: '#1f2937',
    marginBottom: 2,
  },
  modeDescription: {
    fontSize: 14,
    color: '#6b7280',
    lineHeight: 20,
  },
  tipItem: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    marginBottom: 12,
    gap: 12,
  },
  tipText: {
    flex: 1,
    fontSize: 14,
    color: '#374151',
    lineHeight: 20,
  },
  startButton: {
    backgroundColor: '#2563eb',
    paddingVertical: 16,
    borderRadius: 8,
    alignItems: 'center',
    marginTop: 20,
  },
  startButtonText: {
    color: '#fff',
    fontSize: 16,
    fontWeight: 'bold',
  },
});

export default ARIdentificationScreen;