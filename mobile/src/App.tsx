import React, { Suspense, useEffect, useState } from 'react';
import { View, ActivityIndicator, Text, StyleSheet, Alert } from 'react-native';
import { Provider } from 'react-redux';
import { PersistGate } from 'redux-persist/integration/react';
import { PaperProvider } from 'react-native-paper';

// Performance optimizations
import { performanceManager } from './performance/PerformanceManager';
import { MemoryProvider } from './performance/MemoryManager';
import { PerformanceMonitor } from './performance/PerformanceProfiler';
import { LazyLoadComponent, LazyScreen } from './performance/LazyLoading';
import { ImageOptimizer } from './performance/ImageOptimizer';
import { AnimationProfiler } from './performance/AnimationOptimizer';

// Store
import { store, persistor } from './store';

// Navigation
import AppNavigator from './navigation/AppNavigator';

// Theme and styles
import { Colors } from './theme';

// Services
import { subscriptionService } from './services/supabase';

const LoadingScreen = () => (
  <View style={styles.loadingContainer}>
    <ActivityIndicator size="large" color={Colors.primary} />
    <Text style={styles.loadingText}>Inicializando aplicación...</Text>
  </View>
);

const ErrorFallback = ({ error, resetError }: { error: Error; resetError: () => void }) => (
  <View style={styles.errorContainer}>
    <Text style={styles.errorTitle}>¡Oops! Algo salió mal</Text>
    <Text style={styles.errorMessage}>{error.message}</Text>
    <ActivityIndicator size="small" color={Colors.error} />
    <Text style={styles.errorDetails}>Reinicando optimizaciones...</Text>
  </View>
);

// Lazy-loaded screens for performance optimization
const LazyDashboardScreen = LazyScreen(() => import('./screens/main/DashboardScreen'), {
  threshold: 100,
  preload: true,
});

const LazyInventoryScreen = LazyScreen(() => import('./screens/inventory/InventoryScreen'), {
  threshold: 150,
  preload: false,
});

const LazyReportsScreen = LazyScreen(() => import('./screens/reports/ReportsScreen'), {
  threshold: 100,
  preload: false,
});

const LazyScanScreen = LazyScreen(() => import('./screens/scan/ScanCodeScreen'), {
  threshold: 50,
  preload: false,
});

const LazyMaintenanceScreen = LazyScreen(() => import('./screens/maintenance/MaintenanceScreen'), {
  threshold: 100,
  preload: false,
});

// Performance-optimized main App component
const OptimizedApp: React.FC = () => {
  const [isInitialized, setIsInitialized] = useState(false);
  const [initError, setInitError] = useState<Error | null>(null);

  useEffect(() => {
    const initializeApp = async () => {
      try {
        const startTime = performance.now();

        // Initialize performance monitoring
        performanceManager.recordStartupTime(0); // Will be updated later
        
        // Setup real-time subscriptions with error handling
        const subscriptions = [
          {
            name: 'valves',
            unsubscribe: subscriptionService.subscribeToValves((payload) => {
              console.log('Valve updated:', payload);
              // Handle real-time valve updates
            }),
          },
          {
            name: 'inventory',
            unsubscribe: subscriptionService.subscribeToInventory((payload) => {
              console.log('Inventory updated:', payload);
              // Handle real-time inventory updates
            }),
          },
          {
            name: 'maintenance',
            unsubscribe: subscriptionService.subscribeToMaintenance((payload) => {
              console.log('Maintenance updated:', payload);
              // Handle real-time maintenance updates
            }),
          },
        ];

        // Error handling for subscriptions
        subscriptions.forEach(({ name, unsubscribe }) => {
          try {
            unsubscribe();
          } catch (error) {
            console.warn(`Error cleaning up ${name} subscription:`, error);
          }
        });

        // Initialize image optimizer
        await ImageOptimizer;

        // Record startup time
        const startupTime = performance.now() - startTime;
        performanceManager.recordStartupTime(startupTime);

        console.log(`🚀 App initialized in ${startupTime.toFixed(2)}ms`);
        setIsInitialized(true);

      } catch (error) {
        console.error('❌ Error initializing app:', error);
        setInitError(error as Error);
      }
    };

    // Initialize with a small delay to ensure smooth startup
    const timer = setTimeout(initializeApp, 100);

    return () => {
      clearTimeout(timer);
    };
  }, []);

  // Error boundary with performance monitoring
  if (initError) {
    return (
      <ErrorFallback 
        error={initError} 
        resetError={() => setInitError(null)} 
      />
    );
  }

  if (!isInitialized) {
    return <LoadingScreen />;
  }

  return (
    <Suspense fallback={<LoadingScreen />}>
      <PaperProvider>
        <StatusBarCustom />
        <AppNavigator />
      </PaperProvider>
    </Suspense>
  );
};

// Custom StatusBar with performance optimization
const StatusBarCustom: React.FC = () => {
  const [isBatteryOptimized, setIsBatteryOptimized] = useState(false);

  useEffect(() => {
    // Check battery optimization status
    setIsBatteryOptimized(performanceManager.isBatteryOptimized());
    
    // Listen for performance changes
    const interval = setInterval(() => {
      setIsBatteryOptimized(performanceManager.isBatteryOptimized());
    }, 5000);

    return () => clearInterval(interval);
  }, []);

  return (
    <StatusBar 
      barStyle={isBatteryOptimized ? "default" : "light-content"}
      backgroundColor={Colors.primary}
      translucent={false}
    />
  );
};

// Enhanced App component with full performance optimization
const App: React.FC = () => {
  return (
    <MemoryProvider>
      <Provider store={store}>
        <PersistGate loading={<LoadingScreen />} persistor={persistor}>
          <OptimizedApp />
          
          {/* Performance monitoring (only in development) */}
          <PerformanceMonitor 
            visible={__DEV__} 
            showBenchmarkButton={__DEV__} 
          />
          
          {/* Memory monitoring (development only) */}
          <MemoryMonitor visible={__DEV__} />
        </PersistGate>
      </Provider>
    </MemoryProvider>
  );
};

// Enhanced error boundary with performance logging
class PerformanceErrorBoundary extends React.Component<
  { children: React.ReactNode },
  { hasError: boolean; error: Error | null }
> {
  constructor(props: any) {
    super(props);
    this.state = { hasError: false, error: null };
  }

  static getDerivedStateFromError(error: Error) {
    return { hasError: true, error };
  }

  componentDidCatch(error: Error, errorInfo: React.ErrorInfo) {
    // Log performance-related errors
    const performanceReport = performanceManager.getPerformanceReport();
    
    console.error('🚨 Performance Error Boundary caught an error:', {
      error: error.message,
      stack: error.stack,
      errorInfo,
      performance: performanceReport,
      timestamp: new Date().toISOString(),
    });

    // Attempt recovery based on error type
    if (this.isMemoryRelatedError(error)) {
      this.attemptMemoryRecovery();
    } else if (this.isRenderRelatedError(error)) {
      this.attemptRenderRecovery();
    }
  }

  private isMemoryRelatedError(error: Error): boolean {
    const memoryKeywords = ['memory', 'heap', 'out of memory', 'exceeded'];
    return memoryKeywords.some(keyword => 
      error.message.toLowerCase().includes(keyword)
    );
  }

  private isRenderRelatedError(error: Error): boolean {
    const renderKeywords = ['render', 'component', 'virtual dom', 'fiber'];
    return renderKeywords.some(keyword => 
      error.message.toLowerCase().includes(keyword)
    );
  }

  private attemptMemoryRecovery(): void {
    console.log('🧹 Attempting memory recovery...');
    // Clear caches and perform garbage collection
    performanceManager.performMemoryOptimization?.();
  }

  private attemptRenderRecovery(): void {
    console.log('🎨 Attempting render recovery...');
    // Force re-render or clear component cache
    this.setState({ hasError: false, error: null });
  }

  render() {
    if (this.state.hasError) {
      return (
        <ErrorFallback 
          error={this.state.error!} 
          resetError={() => {
            this.setState({ hasError: false, error: null });
          }} 
        />
      );
    }

    return this.props.children;
  }
}

// Export performance-optimized app
export default App;

// Performance monitoring utilities
export const monitorPerformance = (componentName: string) => {
  return (WrappedComponent: React.ComponentType) => {
    const MonitoredComponent = (props: any) => {
      const renderStart = performance.now();

      useEffect(() => {
        const renderTime = performance.now() - renderStart;
        performanceManager.recordRenderTime(renderTime);
        console.log(`📊 ${componentName} render time: ${renderTime.toFixed(2)}ms`);
      });

      return <WrappedComponent {...props} />;
    };

    MonitoredComponent.displayName = `PerformanceMonitor(${componentName})`;
    return MonitoredComponent;
  };
};

// Optimized image component wrapper
export const OptimizedImageWithMonitoring = (props: any) => {
  const [loadTime, setLoadTime] = useState<number>(0);

  const handleLoad = () => {
    const currentTime = performance.now();
    setLoadTime(currentTime);
    
    if (loadTime > 0) {
      const imageLoadTime = currentTime - loadTime;
      console.log(`🖼️  Image load time: ${imageLoadTime.toFixed(2)}ms`);
    }
  };

  return (
    <ImageOptimizer
      {...props}
      onLoad={handleLoad}
    />
  );
};

// Optimized animation wrapper
export const OptimizedAnimationWithMonitoring = (props: any) => {
  const [animationTime, setAnimationTime] = useState<number>(0);
  const [isOptimized, setIsOptimized] = useState(false);

  useEffect(() => {
    const checkOptimization = () => {
      const optimized = !performanceManager.isAnimationsPaused();
      setIsOptimized(optimized);
    };

    checkOptimization();
    const interval = setInterval(checkOptimization, 1000);

    return () => clearInterval(interval);
  }, []);

  return (
    <AnimationProfiler 
      animationId={`animation-${Date.now()}`}
      renderChildren={isOptimized}
    >
      {/* Animated content would go here */}
      {props.children}
    </AnimationProfiler>
  );
};

// Performance optimization hooks
export const useOptimizedEffect = (effect: React.EffectCallback, deps?: React.DependencyList) => {
  // Use performance-optimized effect with cleanup
  React.useEffect(() => {
    const startTime = performance.now();
    
    const cleanup = effect();
    
    return () => {
      if (typeof cleanup === 'function') {
        cleanup();
      }
      
      const effectTime = performance.now() - startTime;
      if (effectTime > 100) { // Warn for effects taking more than 100ms
        console.warn(`⚠️  Slow effect detected: ${effectTime.toFixed(2)}ms`);
      }
    };
  }, deps);
};

export const useOptimizedCallback = <T extends (...args: any[]) => any>(
  callback: T,
  deps: React.DependencyList
): T => {
  return React.useCallback(callback, deps);
};

export const useOptimizedMemo = <T>(factory: () => T, deps: React.DependencyList): T => {
  return React.useMemo(factory, deps);
};

// Memory optimization utilities
export const useMemoryOptimization = () => {
  const [isLowMemory, setIsLowMemory] = useState(false);
  const [memoryMetrics, setMemoryMetrics] = useState(null);

  useEffect(() => {
    const checkMemory = () => {
      const metrics = performanceManager.getPerformanceReport();
      setMemoryMetrics(metrics);
      setIsLowMemory(metrics.memoryUsage > 150 * 1024 * 1024); // 150MB threshold
    };

    checkMemory();
    const interval = setInterval(checkMemory, 5000);

    return () => clearInterval(interval);
  }, []);

  const optimizeMemory = () => {
    // Trigger memory optimization
    performanceManager.performMemoryOptimization?.();
  };

  return {
    isLowMemory,
    memoryMetrics,
    optimizeMemory,
  };
};

// Bundle size monitoring
export const useBundleSizeMonitoring = () => {
  const [bundleSize, setBundleSize] = useState<number>(0);
  const [isOptimized, setIsOptimized] = useState(false);

  useEffect(() => {
    // Check bundle size on app load
    if (typeof window !== 'undefined') {
      const size = (document.documentElement as any).bundleSize || 0;
      setBundleSize(size);
      setIsOptimized(size < 1024 * 1024); // < 1MB is considered optimized
    }
  }, []);

  return {
    bundleSize,
    isOptimized,
    formatBundleSize: (size: number) => {
      if (size === 0) return '0 Bytes';
      const k = 1024;
      const sizes = ['Bytes', 'KB', 'MB', 'GB'];
      const i = Math.floor(Math.log(size) / Math.log(k));
      return parseFloat((size / Math.pow(k, i)).toFixed(2)) + ' ' + sizes[i];
    },
  };
};

const styles = StyleSheet.create({
  loadingContainer: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    backgroundColor: Colors.background,
  },
  loadingText: {
    marginTop: 16,
    fontSize: 16,
    color: Colors.text,
    textAlign: 'center',
  },
  errorContainer: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    backgroundColor: Colors.background,
    padding: 20,
  },
  errorTitle: {
    fontSize: 20,
    fontWeight: 'bold',
    color: Colors.error,
    marginBottom: 12,
    textAlign: 'center',
  },
  errorMessage: {
    fontSize: 16,
    color: Colors.text,
    marginBottom: 20,
    textAlign: 'center',
  },
  errorDetails: {
    fontSize: 14,
    color: Colors.textSecondary,
    marginTop: 12,
    textAlign: 'center',
  },
});