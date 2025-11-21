import React, { useRef, useEffect, useState } from 'react';
import { 
  View, 
  Text, 
  StyleSheet, 
  TouchableOpacity, 
  Alert,
  Platform,
  NativeModules,
  AppState,
} from 'react-native';
import { performanceManager } from './PerformanceManager';
import { MMKV } from 'react-native-mmkv';

export interface BenchmarkResult {
  name: string;
  value: number;
  unit: string;
  timestamp: number;
  deviceInfo?: DeviceInfo;
  category: 'rendering' | 'memory' | 'network' | 'animation' | 'startup';
}

export interface DeviceInfo {
  platform: string;
  version: string;
  model: string;
  screenWidth: number;
  screenHeight: number;
  pixelRatio: number;
  memoryLevel?: number;
  batteryLevel?: number;
  isLowPowerMode: boolean;
}

export interface ProfilingConfig {
  enableRealTimeMonitoring: boolean;
  samplingInterval: number;
  maxDataPoints: number;
  exportFormats: ('json' | 'csv' | 'html')[];
}

export interface PerformanceProfile {
  appStartupTime: number;
  memoryUsage: ProfileData[];
  renderTimes: ProfileData[];
  animationPerformance: ProfileData[];
  networkLatency: ProfileData[];
  frameRates: ProfileData[];
  batteryDrain: ProfileData;
}

export interface ProfileData {
  timestamp: number;
  value: number;
  label?: string;
}

class PerformanceProfiler {
  private static instance: PerformanceProfiler;
  private mmkvStorage: MMKV;
  private benchmarks: Map<string, BenchmarkResult[]> = new Map();
  private realTimeMonitoring = false;
  private monitoringInterval: NodeJS.Timeout | null = null;
  private profiles: Map<string, PerformanceProfile> = new Map();
  private samplingData: ProfileData[] = [];
  private currentSession: {
    startTime: number;
    name: string;
    dataPoints: number;
  } | null = null;

  private config: ProfilingConfig = {
    enableRealTimeMonitoring: true,
    samplingInterval: 1000,
    maxDataPoints: 1000,
    exportFormats: ['json', 'csv'],
  };

  private constructor() {
    this.mmkvStorage = new MMKV({
      id: 'performance-profiler',
      encryptionKey: 'valve-profiler',
    });
    
    this.loadStoredBenchmarks();
    this.initializeProfiling();
  }

  public static getInstance(): PerformanceProfiler {
    if (!PerformanceProfiler.instance) {
      PerformanceProfiler.instance = new PerformanceProfiler();
    }
    return PerformanceProfiler.instance;
  }

  private loadStoredBenchmarks(): void {
    try {
      const stored = this.mmkvStorage.getString('benchmark-results');
      if (stored) {
        const data = JSON.parse(stored);
        Object.entries(data).forEach(([key, results]) => {
          this.benchmarks.set(key, results as BenchmarkResult[]);
        });
      }
    } catch (error) {
      console.warn('Failed to load stored benchmarks:', error);
    }
  }

  private saveBenchmarks(): void {
    try {
      const data: Record<string, BenchmarkResult[]> = {};
      this.benchmarks.forEach((results, key) => {
        data[key] = results;
      });
      this.mmkvStorage.set('benchmark-results', JSON.stringify(data));
    } catch (error) {
      console.warn('Failed to save benchmarks:', error);
    }
  }

  private initializeProfiling(): void {
    // Start monitoring if enabled
    if (this.config.enableRealTimeMonitoring) {
      this.startRealTimeMonitoring();
    }

    // Monitor app lifecycle
    AppState.addEventListener('change', (nextAppState) => {
      if (nextAppState === 'background') {
        this.pauseProfiling();
      } else if (nextAppState === 'active') {
        this.resumeProfiling();
      }
    });
  }

  private startRealTimeMonitoring(): void {
    this.realTimeMonitoring = true;
    this.monitoringInterval = setInterval(() => {
      this.collectPerformanceData();
    }, this.config.samplingInterval);
  }

  private pauseProfiling(): void {
    this.realTimeMonitoring = false;
    if (this.monitoringInterval) {
      clearInterval(this.monitoringInterval);
      this.monitoringInterval = null;
    }
  }

  private resumeProfiling(): void {
    if (this.config.enableRealTimeMonitoring) {
      this.startRealTimeMonitoring();
    }
  }

  private collectPerformanceData(): void {
    const timestamp = Date.now();
    
    // Collect memory usage
    this.addSamplePoint('memory', {
      timestamp,
      value: this.getCurrentMemoryUsage(),
    });

    // Collect render time
    this.addSamplePoint('renderTime', {
      timestamp,
      value: this.getCurrentRenderTime(),
    });

    // Collect frame rate (if available)
    this.addSamplePoint('frameRate', {
      timestamp,
      value: this.getCurrentFrameRate(),
    });
  }

  private getCurrentMemoryUsage(): number {
    // In a real implementation, this would use native modules
    const memoryManager = performanceManager;
    const metrics = memoryManager.getPerformanceReport();
    return metrics.memoryUsage / 1024 / 1024; // Convert to MB
  }

  private getCurrentRenderTime(): number {
    const memoryManager = performanceManager;
    const metrics = memoryManager.getPerformanceReport();
    return metrics.renderTime;
  }

  private getCurrentFrameRate(): number {
    // Placeholder for actual frame rate monitoring
    return Math.random() * 20 + 40; // Simulated 40-60 fps
  }

  private addSamplePoint(type: string, dataPoint: ProfileData): void {
    this.samplingData.push(dataPoint);
    
    // Maintain max data points limit
    if (this.samplingData.length > this.config.maxDataPoints) {
      this.samplingData.shift();
    }

    // Store in MMKV for persistence
    this.mmkvStorage.set(`${type}-samples`, JSON.stringify(this.samplingData));
  }

  public startBenchmark(name: string, category: BenchmarkResult['category']): void {
    const deviceInfo = this.getDeviceInfo();
    const timestamp = Date.now();
    
    this.currentSession = {
      startTime: timestamp,
      name,
      dataPoints: 0,
    };

    // Create initial benchmark record
    const result: BenchmarkResult = {
      name,
      value: 0,
      unit: '',
      timestamp,
      deviceInfo,
      category,
    };

    if (!this.benchmarks.has(name)) {
      this.benchmarks.set(name, []);
    }
    
    this.benchmarks.get(name)!.push(result);
  }

  public endBenchmark(value: number, unit: string = 'ms'): void {
    if (!this.currentSession) {
      console.warn('No active benchmark session to end');
      return;
    }

    const endTime = Date.now();
    const totalTime = endTime - this.currentSession.startTime;

    const lastResult = this.benchmarks
      .get(this.currentSession.name)!
      .slice(-1)[0];

    lastResult.value = unit === 'ms' ? totalTime : value;
    lastResult.unit = unit;

    this.saveBenchmarks();
    this.currentSession = null;
  }

  public measureRenderTime(componentName: string): () => void {
    const startTime = performance.now();
    
    return () => {
      const endTime = performance.now();
      const renderTime = endTime - startTime;
      
      this.recordMetric('render', componentName, renderTime, 'ms');
      performanceManager.recordRenderTime(renderTime);
    };
  }

  public measureMemoryUsage(operation: string): () => void {
    const startMemory = this.getCurrentMemoryUsage();
    
    return () => {
      const endMemory = this.getCurrentMemoryUsage();
      const memoryDelta = endMemory - startMemory;
      
      this.recordMetric('memory', operation, Math.abs(memoryDelta), 'MB');
    };
  }

  public measureNetworkLatency(endpoint: string): Promise<number> {
    return new Promise((resolve) => {
      const startTime = performance.now();
      
      // This would be implemented based on actual network requests
      setTimeout(() => {
        const endTime = performance.now();
        const latency = endTime - startTime;
        
        this.recordMetric('network', endpoint, latency, 'ms');
        resolve(latency);
      }, Math.random() * 100); // Simulated network latency
    });
  }

  private recordMetric(
    category: BenchmarkResult['category'],
    name: string,
    value: number,
    unit: string
  ): void {
    const result: BenchmarkResult = {
      name,
      value,
      unit,
      timestamp: Date.now(),
      deviceInfo: this.getDeviceInfo(),
      category,
    };

    const key = `${category}-${name}`;
    if (!this.benchmarks.has(key)) {
      this.benchmarks.set(key, []);
    }
    
    this.benchmarks.get(key)!.push(result);
    this.saveBenchmarks();
  }

  private getDeviceInfo(): DeviceInfo {
    return {
      platform: Platform.OS,
      version: Platform.Version?.toString() || 'unknown',
      model: Platform.OS === 'ios' ? 'iOS Device' : 'Android Device',
      screenWidth: 375, // Placeholder
      screenHeight: 667, // Placeholder
      pixelRatio: 2, // Placeholder
      memoryLevel: 3, // Placeholder
      batteryLevel: 50, // Placeholder
      isLowPowerMode: performanceManager.getPerformanceReport().isLowPowerMode,
    };
  }

  public getBenchmarkResults(name?: string): BenchmarkResult[] {
    if (name) {
      return this.benchmarks.get(name) || [];
    }
    
    const allResults: BenchmarkResult[] = [];
    this.benchmarks.forEach((results) => {
      allResults.push(...results);
    });
    
    return allResults.sort((a, b) => b.timestamp - a.timestamp);
  }

  public getAveragePerformance(name: string): number {
    const results = this.benchmarks.get(name) || [];
    if (results.length === 0) return 0;
    
    const sum = results.reduce((acc, result) => acc + result.value, 0);
    return sum / results.length;
  }

  public getPerformanceTrends(name: string): 'improving' | 'degrading' | 'stable' {
    const results = this.benchmarks.get(name) || [];
    if (results.length < 5) return 'stable';
    
    const recent = results.slice(-5).map(r => r.value);
    const older = results.slice(-10, -5).map(r => r.value);
    
    const recentAvg = recent.reduce((a, b) => a + b) / recent.length;
    const olderAvg = older.reduce((a, b) => a + b) / older.length;
    
    const changePercent = ((recentAvg - olderAvg) / olderAvg) * 100;
    
    if (changePercent > 10) return 'improving';
    if (changePercent < -10) return 'degrading';
    return 'stable';
  }

  public generatePerformanceReport(): string {
    const report = {
      timestamp: new Date().toISOString(),
      deviceInfo: this.getDeviceInfo(),
      benchmarks: Object.fromEntries(
        Array.from(this.benchmarks.entries()).map(([name, results]) => [
          name,
          {
            count: results.length,
            average: this.getAveragePerformance(name),
            latest: results[results.length - 1]?.value || 0,
            trend: this.getPerformanceTrends(name),
          },
        ])
      ),
      samplingData: this.samplingData.slice(-100), // Last 100 data points
    };
    
    return JSON.stringify(report, null, 2);
  }

  public exportData(format: 'json' | 'csv' | 'html' = 'json'): string {
    const data = this.getBenchmarkResults();
    
    switch (format) {
      case 'json':
        return JSON.stringify(data, null, 2);
      
      case 'csv':
        const headers = ['name', 'value', 'unit', 'category', 'timestamp', 'device'];
        const rows = data.map(d => [
          d.name,
          d.value.toString(),
          d.unit,
          d.category,
          d.timestamp.toString(),
          d.deviceInfo?.platform || '',
        ].join(','));
        
        return [headers.join(','), ...rows].join('\n');
      
      case 'html':
        return this.generateHTMLReport(data);
      
      default:
        return JSON.stringify(data, null, 2);
    }
  }

  private generateHTMLReport(data: BenchmarkResult[]): string {
    const rows = data.map(d => `
      <tr>
        <td>${d.name}</td>
        <td>${d.value} ${d.unit}</td>
        <td>${d.category}</td>
        <td>${new Date(d.timestamp).toLocaleString()}</td>
        <td>${d.deviceInfo?.platform || 'N/A'}</td>
      </tr>
    `).join('');
    
    return `
      <!DOCTYPE html>
      <html>
      <head>
        <title>Performance Report</title>
        <style>
          body { font-family: Arial, sans-serif; margin: 20px; }
          table { border-collapse: collapse; width: 100%; }
          th, td { border: 1px solid #ddd; padding: 8px; text-align: left; }
          th { background-color: #f2f2f2; }
        </style>
      </head>
      <body>
        <h1>Performance Report</h1>
        <p>Generated: ${new Date().toLocaleString()}</p>
        <table>
          <thead>
            <tr>
              <th>Name</th>
              <th>Value</th>
              <th>Category</th>
              <th>Timestamp</th>
              <th>Device</th>
            </tr>
          </thead>
          <tbody>
            ${rows}
          </tbody>
        </table>
      </body>
      </html>
    `;
  }

  public clearBenchmarkData(): void {
    this.benchmarks.clear();
    this.samplingData = [];
    this.mmkvStorage.clearAll();
  }

  public getCurrentProfile(): PerformanceProfile {
    return {
      appStartupTime: this.getCurrentSessionTime(),
      memoryUsage: this.getSampleData('memory'),
      renderTimes: this.getSampleData('renderTime'),
      animationPerformance: this.getSampleData('animation'),
      networkLatency: this.getSampleData('network'),
      frameRates: this.getSampleData('frameRate'),
      batteryDrain: {
        timestamp: Date.now(),
        value: 0, // Would be calculated from battery usage
        label: 'Battery drain rate',
      },
    };
  }

  private getSampleData(type: string): ProfileData[] {
    try {
      const stored = this.mmkvStorage.getString(`${type}-samples`);
      return stored ? JSON.parse(stored) : [];
    } catch (error) {
      console.warn(`Failed to get sample data for ${type}:`, error);
      return [];
    }
  }

  private getCurrentSessionTime(): number {
    return this.currentSession 
      ? Date.now() - this.currentSession.startTime 
      : 0;
  }

  public destroy(): void {
    this.pauseProfiling();
  }
}

// React Hook for performance profiling
export const usePerformanceProfiler = () => {
  const profiler = PerformanceProfiler.getInstance();

  const startMeasure = (name: string, category: BenchmarkResult['category'] = 'rendering') => {
    profiler.startBenchmark(name, category);
    const endMeasure = () => profiler.endBenchmark(0);
    return endMeasure;
  };

  const measureAsync = async <T>(
    name: string,
    category: BenchmarkResult['category'],
    operation: () => Promise<T>
  ): Promise<T> => {
    profiler.startBenchmark(name, category);
    try {
      const result = await operation();
      profiler.endBenchmark(0);
      return result;
    } catch (error) {
      profiler.endBenchmark(0);
      throw error;
    }
  };

  return {
    startMeasure,
    measureAsync,
    getResults: profiler.getBenchmarkResults.bind(profiler),
    generateReport: profiler.generatePerformanceReport.bind(profiler),
    exportData: profiler.exportData.bind(profiler),
  };
};

// Component for real-time performance monitoring
export const PerformanceMonitor: React.FC<{ 
  visible?: boolean;
  showBenchmarkButton?: boolean;
}> = ({ 
  visible = __DEV__, 
  showBenchmarkButton = __DEV__ 
}) => {
  const [metrics, setMetrics] = useState<any>(null);
  const profiler = PerformanceProfiler.getInstance();

  useEffect(() => {
    if (!visible) return;

    const interval = setInterval(() => {
      const profile = profiler.getCurrentProfile();
      setMetrics(profile);
    }, 1000);

    return () => clearInterval(interval);
  }, [visible]);

  const runBenchmark = () => {
    Alert.alert(
      'Benchmark',
      'Selecciona el benchmark a ejecutar:',
      [
        { text: 'Renderizado', onPress: () => runRenderBenchmark() },
        { text: 'Memoria', onPress: () => runMemoryBenchmark() },
        { text: 'Red', onPress: () => runNetworkBenchmark() },
        { text: 'Cancelar', style: 'cancel' },
      ]
    );
  };

  const runRenderBenchmark = () => {
    const endMeasure = profiler.startBenchmark('Render Test', 'rendering');
    // Simulate render work
    setTimeout(() => {
      endMeasure();
      Alert.alert('Benchmark', 'Benchmark de renderizado completado');
    }, 100);
  };

  const runMemoryBenchmark = () => {
    const endMeasure = profiler.startBenchmark('Memory Test', 'memory');
    // Simulate memory work
    setTimeout(() => {
      endMeasure();
      Alert.alert('Benchmark', 'Benchmark de memoria completado');
    }, 200);
  };

  const runNetworkBenchmark = () => {
    profiler.measureNetworkLatency('localhost').then(latency => {
      Alert.alert('Benchmark', `Latencia de red: ${latency}ms`);
    });
  };

  if (!visible) return null;

  return (
    <View style={styles.container}>
      <View style={styles.metrics}>
        {metrics && (
          <>
            <Text style={styles.metric}>Startup: {metrics.appStartupTime}ms</Text>
            <Text style={styles.metric}>
              Memory: {metrics.memoryUsage.slice(-1)[0]?.value?.toFixed(1)}MB
            </Text>
            <Text style={styles.metric}>
              FPS: {metrics.frameRates.slice(-1)[0]?.value?.toFixed(0)}
            </Text>
          </>
        )}
      </View>
      
      {showBenchmarkButton && (
        <TouchableOpacity style={styles.button} onPress={runBenchmark}>
          <Text style={styles.buttonText}>Run Benchmark</Text>
        </TouchableOpacity>
      )}
    </View>
  );
};

export const performanceProfiler = PerformanceProfiler.getInstance();

const styles = StyleSheet.create({
  container: {
    position: 'absolute',
    top: 10,
    right: 10,
    backgroundColor: 'rgba(0,0,0,0.8)',
    padding: 10,
    borderRadius: 5,
    minWidth: 150,
  },
  metrics: {
    marginBottom: 8,
  },
  metric: {
    color: 'white',
    fontSize: 10,
    fontFamily: 'monospace',
    marginBottom: 2,
  },
  button: {
    backgroundColor: '#007AFF',
    padding: 8,
    borderRadius: 3,
    alignItems: 'center',
  },
  buttonText: {
    color: 'white',
    fontSize: 10,
    fontWeight: '600',
  },
});

export default PerformanceProfiler;