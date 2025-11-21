import { InteractionManager, AppState, Alert } from 'react-native';
import { MMKV } from 'react-native-mmkv';
import { MMKVLoader } from 'react-native-mmkv-storage';
import NetInfo from '@react-native-netinfo/netinfo';

export interface PerformanceMetrics {
  memoryUsage: number;
  renderTime: number;
  bundleSize: number;
  startupTime: number;
  networkLatency: number;
  batteryLevel?: number;
  isLowPowerMode: boolean;
}

export interface PerformanceThresholds {
  memoryWarning: number; // MB
  renderTimeWarning: number; // ms
  bundleSizeWarning: number; // KB
  networkLatencyWarning: number; // ms
}

export class PerformanceManager {
  private static instance: PerformanceManager;
  private metrics: PerformanceMetrics;
  private thresholds: PerformanceThresholds;
  private mmkvStorage: MMKV;
  private performanceObservers: Set<() => void> = new Set();
  private batteryOptimizations: boolean = false;

  private constructor() {
    this.mmkvStorage = new MMKV({
      id: 'performance-cache',
      encryptionKey: 'valve-inventory-performance',
    });

    this.thresholds = {
      memoryWarning: 150, // 150MB
      renderTimeWarning: 16, // 16ms (60fps)
      bundleSizeWarning: 1000, // 1MB
      networkLatencyWarning: 1000, // 1s
    };

    this.metrics = this.loadMetricsFromStorage();

    this.initializePerformanceMonitoring();
    this.setupBatteryOptimization();
    this.startMemoryMonitoring();
  }

  public static getInstance(): PerformanceManager {
    if (!PerformanceManager.instance) {
      PerformanceManager.instance = new PerformanceManager();
    }
    return PerformanceManager.instance;
  }

  private loadMetricsFromStorage(): PerformanceMetrics {
    try {
      const stored = this.mmkvStorage.getString('performance-metrics');
      if (stored) {
        return JSON.parse(stored);
      }
    } catch (error) {
      console.warn('Failed to load performance metrics:', error);
    }

    return {
      memoryUsage: 0,
      renderTime: 0,
      bundleSize: 0,
      startupTime: 0,
      networkLatency: 0,
      isLowPowerMode: false,
    };
  }

  private saveMetricsToStorage(): void {
    try {
      this.mmkvStorage.set('performance-metrics', JSON.stringify(this.metrics));
    } catch (error) {
      console.warn('Failed to save performance metrics:', error);
    }
  }

  private initializePerformanceMonitoring(): void {
    // Monitor app state changes
    AppState.addEventListener('change', this.handleAppStateChange.bind(this));

    // Monitor network state
    NetInfo.addEventListener(state => {
      if (state.isConnected && state.details?.linkDownlinkTarget) {
        this.metrics.networkLatency = Math.round(state.details.linkDownlinkTarget * 1000);
      }
    });

    // Setup memory monitoring
    this.setupMemoryMonitoring();
  }

  private setupMemoryMonitoring(): void {
    // Memory monitoring setup
    const monitorInterval = setInterval(() => {
      this.checkMemoryUsage();
    }, 30000); // Check every 30 seconds

    // Clear on app unmount
    this.performanceObservers.add(() => clearInterval(monitorInterval));
  }

  private setupBatteryOptimization(): void {
    // Enable battery optimizations when in low power mode
    const batterySubscription = this.mmkvStorage.getString('battery-optimization-enabled');
    this.batteryOptimizations = batterySubscription === 'true';

    // Monitor battery level and enable optimizations
    this.mmkvStorage.addOnValueChangedListener((key) => {
      if (key === 'battery-level') {
        const level = parseInt(this.mmkvStorage.getString('battery-level') || '0');
        this.handleBatteryLevelChange(level);
      }
    });
  }

  private handleAppStateChange(nextAppState: string): void {
    console.log(`App state changed to: ${nextAppState}`);

    if (nextAppState === 'background') {
      this.onAppBackgrounded();
    } else if (nextAppState === 'active') {
      this.onAppForegrounded();
    }
  }

  private onAppBackgrounded(): void {
    // Pause expensive operations
    this.pauseAnimations();
    this.reduceMemoryUsage();
    this.pauseNetworkRequests();
  }

  private onAppForegrounded(): void {
    // Resume normal operations
    this.resumeAnimations();
    this.restoreMemoryUsage();
    this.resumeNetworkRequests();
  }

  private handleBatteryLevelChange(level: number): void {
    const lowPowerThreshold = 20;
    const criticalBatteryThreshold = 10;

    if (level <= criticalBatteryThreshold) {
      this.metrics.isLowPowerMode = true;
      this.enableMaximumOptimization();
      Alert.alert(
        'Batería Crítica',
        'Se han habilitado todas las optimizaciones de batería para preservar energía.',
        [{ text: 'Entendido' }]
      );
    } else if (level <= lowPowerThreshold) {
      this.metrics.isLowPowerMode = true;
      this.enableModerateOptimization();
    } else {
      this.metrics.isLowPowerMode = false;
      this.disableOptimizations();
    }
  }

  private checkMemoryUsage(): void {
    // Memory usage checking
    // Note: Actual memory monitoring would require native modules
    // This is a simplified implementation
    try {
      const now = Date.now();
      if (now - this.metrics.renderTime < 1000) {
        this.metrics.memoryUsage += Math.random() * 2; // Simulated increase
      }

      if (this.metrics.memoryUsage > this.thresholds.memoryWarning) {
        this.triggerMemoryOptimization();
      }

      this.saveMetricsToStorage();
    } catch (error) {
      console.warn('Memory monitoring error:', error);
    }
  }

  public recordRenderTime(renderTime: number): void {
    this.metrics.renderTime = renderTime;
    this.saveMetricsToStorage();

    if (renderTime > this.thresholds.renderTimeWarning) {
      console.warn(`Render time exceeded threshold: ${renderTime}ms`);
      this.optimizeRendering();
    }
  }

  public recordStartupTime(startupTime: number): void {
    this.metrics.startupTime = startupTime;
    this.saveMetricsToStorage();
  }

  public recordBundleSize(bundleSize: number): void {
    this.metrics.bundleSize = bundleSize;
    this.saveMetricsToStorage();

    if (bundleSize > this.thresholds.bundleSizeWarning) {
      console.warn(`Bundle size exceeded threshold: ${bundleSize}KB`);
      this.optimizeBundle();
    }
  }

  private triggerMemoryOptimization(): void {
    console.log('Triggering memory optimization...');
    
    // Clear image cache
    if (this.mmkvStorage.getBoolean('image-cache-enabled')) {
      this.mmkvStorage.delete('image-cache');
    }

    // Clear temporary data
    this.mmkvStorage.delete('temp-data');

    // Optimize redux state
    this.mmkvStorage.set('memory-optimization-triggered', Date.now().toString());
  }

  private optimizeRendering(): void {
    console.log('Optimizing rendering performance...');
    
    // This would trigger component-level optimizations
    this.mmkvStorage.set('render-optimization-triggered', Date.now().toString());
  }

  private optimizeBundle(): void {
    console.log('Optimizing bundle size...');
    
    // Trigger code splitting
    this.mmkvStorage.set('bundle-optimization-triggered', Date.now().toString());
  }

  private enableMaximumOptimization(): void {
    this.batteryOptimizations = true;
    this.mmkvStorage.set('battery-optimization-enabled', 'true');
    
    // Disable non-essential features
    this.mmkvStorage.set('reduced-animations-enabled', 'true');
    this.mmkvStorage.set('low-quality-images-enabled', 'true');
    this.mmkvStorage.set('reduced-sync-interval-enabled', 'true');
  }

  private enableModerateOptimization(): void {
    this.batteryOptimizations = true;
    this.mmkvStorage.set('battery-optimization-enabled', 'true');
    
    // Partial optimizations
    this.mmkvStorage.set('reduced-animations-enabled', 'true');
  }

  private disableOptimizations(): void {
    this.batteryOptimizations = false;
    this.mmkvStorage.set('battery-optimization-enabled', 'false');
    this.mmkvStorage.set('reduced-animations-enabled', 'false');
    this.mmkvStorage.set('low-quality-images-enabled', 'false');
    this.mmkvStorage.set('reduced-sync-interval-enabled', 'false');
  }

  private pauseAnimations(): void {
    this.mmkvStorage.set('animations-paused', 'true');
  }

  private resumeAnimations(): void {
    this.mmkvStorage.set('animations-paused', 'false');
  }

  private reduceMemoryUsage(): void {
    this.mmkvStorage.set('memory-reduced', 'true');
  }

  private restoreMemoryUsage(): void {
    this.mmkvStorage.set('memory-reduced', 'false');
  }

  private pauseNetworkRequests(): void {
    this.mmkvStorage.set('network-paused', 'true');
  }

  private resumeNetworkRequests(): void {
    this.mmkvStorage.set('network-paused', 'false');
  }

  public getPerformanceReport(): PerformanceMetrics {
    return { ...this.metrics };
  }

  public updateThresholds(thresholds: Partial<PerformanceThresholds>): void {
    this.thresholds = { ...this.thresholds, ...thresholds };
    this.mmkvStorage.set('performance-thresholds', JSON.stringify(this.thresholds));
  }

  public resetMetrics(): void {
    this.metrics = {
      memoryUsage: 0,
      renderTime: 0,
      bundleSize: 0,
      startupTime: 0,
      networkLatency: 0,
      isLowPowerMode: false,
    };
    this.saveMetricsToStorage();
  }

  public destroy(): void {
    // Clean up observers
    this.performanceObservers.forEach(observer => observer());
    this.performanceObservers.clear();

    // Close MMKV storage
    this.mmkvStorage?.close();
  }

  public isBatteryOptimized(): boolean {
    return this.batteryOptimizations;
  }

  public isAnimationsPaused(): boolean {
    return this.mmkvStorage.getBoolean('animations-paused') || false;
  }

  public isLowQualityImagesEnabled(): boolean {
    return this.mmkvStorage.getBoolean('low-quality-images-enabled') || false;
  }

  public getNetworkLatency(): number {
    return this.metrics.networkLatency;
  }
}

// Export singleton instance
export const performanceManager = PerformanceManager.getInstance();