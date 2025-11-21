import { createSlice, createAsyncThunk, PayloadAction } from '@reduxjs/toolkit';
import { ARState, ARDetectionResult, ARDetectionRecord, ARUsageStats, ARSystemConfig } from '../../types';
import { valveDatabaseService } from '../../services/valveDatabase';
import { supabaseService } from '../../services/supabase';

// Estado inicial
const initialState: ARState = {
  isActive: false,
  isSupported: true, // Se determinaría en runtime
  currentConfig: {
    enabled: true,
    cameraConfig: {
      resolution: 'high',
      fps: 30,
      enableTorch: true,
    },
    detectionConfig: {
      autoDetect: true,
      qrScanEnabled: true,
      barcodeScanEnabled: true,
      visualDetectionEnabled: true,
      confidenceThreshold: 0.7,
    },
    uiConfig: {
      showOverlay: true,
      autoHideOverlay: true,
      overlayTimeout: 10,
      hapticFeedback: true,
    },
    learningConfig: {
      improveAccuracy: true,
      collectTrainingData: true,
      shareAnonymousData: false,
    },
  },
  detectedValve: null,
  trackingData: {
    isTracking: false,
    trackingState: 'not_tracking',
    planeDetected: false,
    anchors: [],
  },
  detectionHistory: [],
  usageStats: {
    totalDetections: 0,
    successfulIdentifications: 0,
    avgConfidence: 0,
    detectionMethodBreakdown: {
      qr: 0,
      barcode: 0,
      visual: 0,
      mixed: 0,
    },
    mostCommonValveTypes: [],
    recentActivity: [],
  },
  isProcessing: false,
  error: null,
};

// Async Thunks

// Inicializar sistema AR
export const initializeAR = createAsyncThunk(
  'ar/initialize',
  async (_, { rejectWithValue }) => {
    try {
      // Verificar soporte de ARCore/ARKit
      const isSupported = await checkARSupport();
      
      if (!isSupported) {
        return rejectWithValue('AR no soportado en este dispositivo');
      }

      // Configurar permisos de cámara
      await requestCameraPermissions();

      return { isSupported: true };
    } catch (error) {
      return rejectWithValue(error instanceof Error ? error.message : 'Error inicializando AR');
    }
  }
);

// Procesar detección AR
export const processARDetection = createAsyncThunk(
  'ar/processDetection',
  async (detectionResult: ARDetectionResult, { getState, rejectWithValue }) => {
    try {
      const state = getState() as { ar: ARState };
      const { user } = state.auth;
      
      if (!user) {
        return rejectWithValue('Usuario no autenticado');
      }

      // Registrar detección en base de datos
      await valveDatabaseService.recordARDetection(
        user.id,
        detectionResult.valve.id,
        {
          detection_type: detectionResult.detectionMethod,
          confidence_score: detectionResult.confidence,
          visual_properties: detectionResult.visualProperties,
          position: detectionResult.position,
        }
      );

      return detectionResult;
    } catch (error) {
      return rejectWithValue(error instanceof Error ? error.message : 'Error procesando detección');
    }
  }
);

// Cargar historial de detecciones
export const loadDetectionHistory = createAsyncThunk(
  'ar/loadHistory',
  async (_, { getState, rejectWithValue }) => {
    try {
      const state = getState() as { ar: ARState; auth: any };
      const { user } = state.auth;
      
      if (!user) {
        return rejectWithValue('Usuario no autenticado');
      }

      const history = await valveDatabaseService.getARDetectionHistory(user.id);
      return history;
    } catch (error) {
      return rejectWithValue(error instanceof Error ? error.message : 'Error cargando historial');
    }
  }
);

// Cargar estadísticas de uso
export const loadUsageStats = createAsyncThunk(
  'ar/loadStats',
  async (_, { getState, rejectWithValue }) => {
    try {
      const state = getState() as { ar: ARState; auth: any };
      const { user } = state.auth;
      
      if (!user) {
        return rejectWithValue('Usuario no autenticado');
      }

      const stats = await valveDatabaseService.getARDetectionStats(user.id);
      return stats;
    } catch (error) {
      return rejectWithValue(error instanceof Error ? error.message : 'Error cargando estadísticas');
    }
  }
);

// Actualizar configuración AR
export const updateARConfig = createAsyncThunk(
  'ar/updateConfig',
  async (newConfig: Partial<ARSystemConfig>, { getState, rejectWithValue }) => {
    try {
      const state = getState() as { ar: ARState };
      const { currentConfig } = state.ar;
      
      const updatedConfig = { ...currentConfig, ...newConfig };
      
      // Persistir configuración en AsyncStorage o backend
      // await AsyncStorage.setItem('ar_config', JSON.stringify(updatedConfig));
      
      return updatedConfig;
    } catch (error) {
      return rejectWithValue(error instanceof Error ? error.message : 'Error actualizando configuración');
    }
  }
);

// Slice
const arSlice = createSlice({
  name: 'ar',
  initialState,
  reducers: {
    // Activar/desactivar AR
    setARActive: (state, action: PayloadAction<boolean>) => {
      state.isActive = action.payload;
    },

    // Actualizar estado de tracking
    updateTrackingData: (state, action: PayloadAction<Partial<ARState['trackingData']>>) => {
      state.trackingData = { ...state.trackingData, ...action.payload };
    },

    // Establecer válvula detectada
    setDetectedValve: (state, action: PayloadAction<any>) => {
      state.detectedValve = action.payload;
      if (action.payload) {
        state.error = null; // Limpiar errores en caso de detección exitosa
      }
    },

    // Limpiar detección actual
    clearDetection: (state) => {
      state.detectedValve = null;
      state.trackingData = {
        isTracking: false,
        trackingState: 'not_tracking',
        planeDetected: false,
        anchors: [],
      };
    },

    // Establecer estado de procesamiento
    setProcessing: (state, action: PayloadAction<boolean>) => {
      state.isProcessing = action.payload;
    },

    // Establecer error
    setError: (state, action: PayloadAction<string | null>) => {
      state.error = action.payload;
    },

    // Limpiar error
    clearError: (state) => {
      state.error = null;
    },

    // Actualizar posición de overlay
    updateOverlayPosition: (state, action: PayloadAction<{ x: number; y: number }>) => {
      // Esta información se puede usar para posicionamiento de overlay AR
    },

    // Agregar ancla AR
    addARAnchor: (state, action: PayloadAction<any>) => {
      if (state.trackingData.anchors) {
        state.trackingData.anchors.push(action.payload);
      }
    },

    // Remover ancla AR
    removeARAnchor: (state, action: PayloadAction<string>) => {
      if (state.trackingData.anchors) {
        state.trackingData.anchors = state.trackingData.anchors.filter(
          anchor => anchor.id !== action.payload
        );
      }
    },

    // Resetear estado AR
    resetARState: (state) => {
      state.detectedValve = null;
      state.trackingData = initialState.trackingData;
      state.isProcessing = false;
      state.error = null;
    },
  },
  extraReducers: (builder) => {
    // Inicializar AR
    builder
      .addCase(initializeAR.pending, (state) => {
        state.isProcessing = true;
        state.error = null;
      })
      .addCase(initializeAR.fulfilled, (state, action) => {
        state.isSupported = action.payload.isSupported;
        state.isProcessing = false;
      })
      .addCase(initializeAR.rejected, (state, action) => {
        state.isProcessing = false;
        state.error = action.payload as string;
        state.isSupported = false;
      });

    // Procesar detección AR
    builder
      .addCase(processARDetection.pending, (state) => {
        state.isProcessing = true;
        state.error = null;
      })
      .addCase(processARDetection.fulfilled, (state, action) => {
        state.detectedValve = action.payload.valve;
        state.isProcessing = false;
        state.usageStats.totalDetections += 1;
        
        // Actualizar estadísticas
        const method = action.payload.detectionMethod;
        if (method in state.usageStats.detectionMethodBreakdown) {
          state.usageStats.detectionMethodBreakdown[method as keyof typeof state.usageStats.detectionMethodBreakdown] += 1;
        }

        // Agregar a historial
        state.detectionHistory.unshift({
          id: `detection_${Date.now()}`,
          userId: 'current_user', // Se actualizará en el servicio
          valveId: action.payload.valve.id,
          detectionType: method,
          confidence: action.payload.confidence,
          visualProperties: action.payload.visualProperties,
          position: action.payload.position,
          context: {},
          createdAt: new Date(),
        });

        // Mantener solo los últimos 100 registros
        if (state.detectionHistory.length > 100) {
          state.detectionHistory = state.detectionHistory.slice(0, 100);
        }
      })
      .addCase(processARDetection.rejected, (state, action) => {
        state.isProcessing = false;
        state.error = action.payload as string;
      });

    // Cargar historial
    builder
      .addCase(loadDetectionHistory.pending, (state) => {
        state.isProcessing = true;
      })
      .addCase(loadDetectionHistory.fulfilled, (state, action) => {
        state.detectionHistory = action.payload;
        state.isProcessing = false;
      })
      .addCase(loadDetectionHistory.rejected, (state, action) => {
        state.isProcessing = false;
        state.error = action.payload as string;
      });

    // Cargar estadísticas
    builder
      .addCase(loadUsageStats.pending, (state) => {
        state.isProcessing = true;
      })
      .addCase(loadUsageStats.fulfilled, (state, action) => {
        state.usageStats = { ...state.usageStats, ...action.payload };
        state.isProcessing = false;
      })
      .addCase(loadUsageStats.rejected, (state, action) => {
        state.isProcessing = false;
        state.error = action.payload as string;
      });

    // Actualizar configuración
    builder
      .addCase(updateARConfig.fulfilled, (state, action) => {
        state.currentConfig = action.payload;
      })
      .addCase(updateARConfig.rejected, (state, action) => {
        state.error = action.payload as string;
      });
  },
});

// Utilidades

// Verificar soporte de AR
const checkARSupport = async (): Promise<boolean> => {
  try {
    // En una implementación real, verificaríamos la disponibilidad de ARCore/ARKit
    // Por ahora retornamos true para dispositivos compatibles
    return true;
  } catch {
    return false;
  }
};

// Solicitar permisos de cámara
const requestCameraPermissions = async (): Promise<void> => {
  // Los permisos se manejan a nivel de componente con react-native-permissions
  return Promise.resolve();
};

// Selectors
export const selectARState = (state: { ar: ARState }) => state.ar;
export const selectDetectedValve = (state: { ar: ARState }) => state.ar.detectedValve;
export const selectARIsActive = (state: { ar: ARState }) => state.ar.isActive;
export const selectARIsProcessing = (state: { ar: ARState }) => state.ar.isProcessing;
export const selectARError = (state: { ar: ARState }) => state.ar.error;
export const selectARTrackingData = (state: { ar: ARState }) => state.ar.trackingData;
export const selectARDetectionHistory = (state: { ar: ARState }) => state.ar.detectionHistory;
export const selectARUsageStats = (state: { ar: ARState }) => state.ar.usageStats;
export const selectARConfig = (state: { ar: ARState }) => state.ar.currentConfig;

export const {
  setARActive,
  updateTrackingData,
  setDetectedValve,
  clearDetection,
  setProcessing,
  setError,
  clearError,
  updateOverlayPosition,
  addARAnchor,
  removeARAnchor,
  resetARState,
} = arSlice.actions;

export default arSlice.reducer;