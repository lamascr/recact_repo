import React, { useEffect, useRef, useCallback } from 'react';
import { 
  AppState, 
  Dimensions, 
  InteractionManager, 
  Alert,
  Platform,
  NativeModules,
  Linking,
} from 'react-native';
import { MMKV } from 'react-native-mmkv';
import { performanceManager } from './PerformanceManager';

export interface MemoryConfig {
  maxCacheSize?: number; // MB
  gcInterval?: number; // ms
  enableAutoCleanup?: boolean;
  warningThreshold?: number; // MB
  criticalThreshold?: number; // MB
}

export interface MemoryInfo {
  usedJSHeapSize: number;
  totalJSHeapSize: number;
  jsHeapSizeLimit: number;
  nativeHeapSize?: number;
  timestamp: number;
}

export interface MemoryMetrics {
  peakUsage: number;
  currentUsage: number;
  gcCount: number;
  cacheSize: number;
  isLowMemory: boolean;
}

class MemoryManager {
  private static instance: MemoryManager;
  private mmkvStorage: MMKV;
  private gcInterval: NodeJS.Timeout | null = null;
  private metrics: MemoryMetrics = {
    peakUsage: 0,
    currentUsage: 0,
    gcCount: 0,
    cacheSize: 0,
    isLowMemory: false,
  };

  private config: MemoryConfig = {
    maxCacheSize: 50, // 50MB default
    gcInterval: 30000, // 30 seconds
    enableAutoCleanup: true,
    warningThreshold: 100, // 100MB
    criticalThreshold: 150, // 150MB
  };

  private constructor() {
    this.mmkvStorage = new MMKV({
      id: 'memory-manager',
      encryptionKey: 'valve-memory-manager',
    });
    
    this.loadConfig();
    this.startMemoryMonitoring();
  }

  public static getInstance(): MemoryManager {
    if (!MemoryManager.instance) {
      MemoryManager.instance = new MemoryManager();
    }
    return MemoryManager.instance;
  }

  private loadConfig(): void {
    try {
      const savedConfig = this.mmkvStorage.getString('memory-config');
      if (savedConfig) {
        this.config = { ...this.config, ...JSON.parse(savedConfig) };
      }
    } catch (error) {
      console.warn('Failed to load memory config:', error);
    }
  }

  private startMemoryMonitoring(): void {
    if (this.config.enableAutoCleanup) {
      this.gcInterval = setInterval(() => {
        this.performGarbageCollection();
      }, this.config.gcInterval);

      // Monitor app state changes
      AppState.addEventListener('change', (nextAppState) => {
        if (nextAppState === 'background') {
          this.performHeavyCleanup();
        }
      });
    }

    // Monitor memory usage
    setInterval(() => {
      this.checkMemoryPressure();
    }, 5000);
  }

  private checkMemoryPressure(): void {
    const memoryInfo = this.getMemoryInfo();
    this.metrics.currentUsage = memoryInfo.usedJSHeapSize;
    this.metrics.peakUsage = Math.max(this.metrics.peakUsage, this.metrics.currentUsage);

    if (this.metrics.currentUsage > this.config.criticalThreshold! * 1024 * 1024) {
      this.handleCriticalMemoryPressure();
    } else if (this.metrics.currentUsage > this.config.warningThreshold! * 1024 * 1024) {
      this.handleMemoryWarning();
    }

    this.saveMetrics();
  }

  private handleCriticalMemoryPressure(): void {
    console.warn('Critical memory pressure detected!');
    this.metrics.isLowMemory = true;

    // Immediate cleanup
    this.performAggressiveCleanup();

    // Notify user if critical
    Alert.alert(
      'Memoria Crítica',
      'La aplicación está usando demasiada memoria. Se han activado optimizaciones automáticas.',
      [{ text: 'Entendido' }]
    );
  }

  private handleMemoryWarning(): void {
    console.warn('Memory warning detected');
    this.performStandardCleanup();
  }

  public performGarbageCollection(): void {
    try {
      // Force garbage collection if available
      if (global.gc) {
        global.gc();
        this.metrics.gcCount++;
      }

      // Clear unnecessary caches
      this.clearNonEssentialCaches();
      
      // Update cache size
      this.updateCacheSize();
    } catch (error) {
      console.warn('Garbage collection failed:', error);
    }
  }

  private performStandardCleanup(): void {
    this.clearImageCache();
    this.clearTempData();
    this.optimizeReduxStore();
  }

  private performAggressiveCleanup(): void {
    this.performStandardCleanup();
    this.clearAllCaches();
    this.pauseNonEssentialOperations();
  }

  private performHeavyCleanup(): void {
    console.log('Performing heavy cleanup on app background');
    this.performAggressiveCleanup();
    
    // Clear in-memory data
    this.clearMemoryIntensiveData();
  }

  private clearImageCache(): void {
    try {
      const imageCacheKeys = this.mmkvStorage.getString('image-cache-keys');
      if (imageCacheKeys) {
        const keys = JSON.parse(imageCacheKeys);
        keys.forEach((key: string) => {
          this.mmkvStorage.delete(key);
        });
        this.mmkvStorage.delete('image-cache-keys');
      }
    } catch (error) {
      console.warn('Failed to clear image cache:', error);
    }
  }

  private clearTempData(): void {
    try {
      const tempDataKeys = this.mmkvStorage.getString('temp-data-keys');
      if (tempDataKeys) {
        const keys = JSON.parse(tempDataKeys);
        keys.forEach((key: string) => {
          this.mmkvStorage.delete(key);
        });
        this.mmkvStorage.delete('temp-data-keys');
      }
    } catch (error) {
      console.warn('Failed to clear temp data:', error);
    }
  }

  private optimizeReduxStore(): void {
    try {
      // Notify Redux store to optimize
      this.mmkvStorage.set('redux-optimization-request', Date.now().toString());
    } catch (error) {
      console.warn('Failed to optimize Redux store:', error);
    }
  }

  private clearNonEssentialCaches(): void {
    try {
      const cacheKeys = this.mmkvStorage.getString('non-essential-caches');
      if (cacheKeys) {
        const keys = JSON.parse(cacheKeys);
        keys.forEach((key: string) => {
          if (key.includes('temporary') || key.includes('cache')) {
            this.mmkvStorage.delete(key);
          }
        });
      }
    } catch (error) {
      console.warn('Failed to clear non-essential caches:', error);
    }
  }

  private clearAllCaches(): void {
    try {
      const allKeys = this.mmkvStorage.getAllKeys();
      allKeys.forEach((key) => {
        if (key.includes('cache') || key.includes('temp')) {
          this.mmkvStorage.delete(key);
        }
      });
    } catch (error) {
      console.warn('Failed to clear all caches:', error);
    }
  }

  private clearMemoryIntensiveData(): void {
    try {
      // Clear large objects and data structures
      this.mmkvStorage.delete('large-datasets');
      this.mmkvStorage.delete('analytics-data');
      this.mmkvStorage.delete('user-activity-cache');
    } catch (error) {
      console.warn('Failed to clear memory intensive data:', error);
    }
  }

  private pauseNonEssentialOperations(): void {
    try {
      this.mmkvStorage.set('pause-non-essential', 'true');
      
      // Resume after delay
      setTimeout(() => {
        this.mmkvStorage.set('pause-non-essential', 'false');
      }, 60000); // 1 minute
    } catch (error) {
      console.warn('Failed to pause non-essential operations:', error);
    }
  }

  private updateCacheSize(): void {
    try {
      let totalSize = 0;
      const allKeys = this.mmkvStorage.getAllKeys();
      
      allKeys.forEach((key) => {
        const value = this.mmkvStorage.getString(key);
        if (value) {
          totalSize += new Blob([value]).size;
        }
      });
      
      this.metrics.cacheSize = totalSize;
      this.mmkvStorage.set('cache-size', totalSize.toString());
    } catch (error) {
      console.warn('Failed to update cache size:', error);
    }
  }

  private saveMetrics(): void {
    try {
      this.mmkvStorage.set('memory-metrics', JSON.stringify(this.metrics));
    } catch (error) {
      console.warn('Failed to save memory metrics:', error);
    }
  }

  private getMemoryInfo(): MemoryInfo {
    // In a real implementation, this would get actual memory info
    // For now, we'll simulate based on available heap
    const usedJSHeapSize = (global as any)?.performance?.memory?.usedJSHeapSize || 0;
    const totalJSHeapSize = (global as any)?.performance?.memory?.totalJSHeapSize || 0;
    const jsHeapSizeLimit = (global as any)?.performance?.memory?.jsHeapSizeLimit || 0;

    return {
      usedJSHeapSize,
      totalJSHeapSize,
      jsHeapSizeLimit,
      timestamp: Date.now(),
    };
  }

  public getMetrics(): MemoryMetrics {
    return { ...this.metrics };
  }

  public isNonEssentialOperationsPaused(): boolean {
    return this.mmkvStorage.getBoolean('pause-non-essential') || false;
  }

  public updateConfig(newConfig: Partial<MemoryConfig>): void {
    this.config = { ...this.config, ...newConfig };
    this.mmkvStorage.set('memory-config', JSON.stringify(this.config));
    
    // Restart monitoring if interval changed
    if (newConfig.gcInterval && this.gcInterval) {
      clearInterval(this.gcInterval);
      if (this.config.enableAutoCleanup) {
        this.startMemoryMonitoring();
      }
    }
  }

  public getConfig(): MemoryConfig {
    return { ...this.config };
  }

  public clearAllData(): void {
    this.mmkvStorage.clearAll();
    this.metrics = {
      peakUsage: 0,
      currentUsage: 0,
      gcCount: 0,
      cacheSize: 0,
      isLowMemory: false,
    };
  }

  public destroy(): void {
    if (this.gcInterval) {
      clearInterval(this.gcInterval);
      this.gcInterval = null;
    }
  }
}

// Memory-conscious React Hook
export const useMemoryOptimization = () => {
  const memoryManager = MemoryManager.getInstance();
  const cleanupRef = useRef<(() => void) | null>(null);

  useEffect(() => {
    const interval = setInterval(() => {
      const metrics = memoryManager.getMetrics();
      if (metrics.isLowMemory) {
        memoryManager.performStandardCleanup();
      }
    }, 10000);

    cleanupRef.current = () => {
      clearInterval(interval);
    };

    return cleanupRef.current;
  }, []);

  return {
    performCleanup: memoryManager.performGarbageCollection.bind(memoryManager),
    getMetrics: memoryManager.getMetrics.bind(memoryManager),
    isPaused: memoryManager.isNonEssentialOperationsPaused.bind(memoryManager),
  };
};

// Memory-efficient component wrapper
export const withMemoryOptimization = <P extends object>(
  Component: React.ComponentType<P>,
  cleanupInterval: number = 30000
) => {
  return (props: P) => {
    const memoryManager = useRef(MemoryManager.getInstance()).current;
    const performanceTimer = useRef<NodeJS.Timeout | null>(null);

    useEffect(() => {
      const startTime = performance.now();
      
      // Track component mount time
      performanceTimer.current = setInterval(() => {
        const renderTime = performance.now() - startTime;
        performanceManager.recordRenderTime(renderTime);
      }, cleanupInterval);

      return () => {
        if (performanceTimer.current) {
          clearInterval(performanceTimer.current);
        }
        memoryManager.performGarbageCollection();
      };
    }, []);

    return <Component {...props} />;
  };
};

// Memory monitoring provider
export const MemoryProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const memoryManager = MemoryManager.getInstance();

  useEffect(() => {
    return () => {
      memoryManager.destroy();
    };
  }, []);

  return <>{children}</>;
};

// Memory usage monitor component
export const MemoryMonitor: React.FC<{ visible?: boolean }> = ({ visible = __DEV__ }) => {
  const [metrics, setMetrics] = React.useState<MemoryMetrics | null>(null);
  const memoryManager = MemoryManager.getInstance();

  useEffect(() => {
    if (!visible) return;

    const interval = setInterval(() => {
      setMetrics(memoryManager.getMetrics());
    }, 1000);

    return () => clearInterval(interval);
  }, [visible]);

  if (!visible || !metrics) return null;

  return (
    <div style={{
      position: 'fixed',
      top: 10,
      right: 10,
      backgroundColor: 'rgba(0,0,0,0.8)',
      color: 'white',
      padding: '8px',
      borderRadius: '4px',
      fontSize: '12px',
      fontFamily: 'monospace',
      zIndex: 9999,
    }}>
      <div>Memory: {(metrics.currentUsage / 1024 / 1024).toFixed(1)}MB</div>
      <div>Peak: {(metrics.peakUsage / 1024 / 1024).toFixed(1)}MB</div>
      <div>GC Count: {metrics.gcCount}</div>
      <div>Cache: {(metrics.cacheSize / 1024 / 1024).toFixed(1)}MB</div>
      <div style={{ color: metrics.isLowMemory ? 'red' : 'lime' }}>
        {metrics.isLowMemory ? 'LOW MEMORY' : 'OK'}
      </div>
    </div>
  );
};

export const memoryManager = MemoryManager.getInstance();

export default MemoryManager;