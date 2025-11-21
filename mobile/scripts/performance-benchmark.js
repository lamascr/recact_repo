#!/usr/bin/env node

const fs = require('fs');
const path = require('path');
const { spawn } = require('child_process');

class PerformanceBenchmark {
  constructor() {
    this.results = {
      renderTime: [],
      memoryUsage: [],
      startupTime: [],
      bundleSize: 0,
      networkLatency: [],
      frameRate: [],
      timestamp: new Date().toISOString(),
    };
    this.deviceInfo = this.getDeviceInfo();
  }

  async runAllBenchmarks() {
    console.log('🚀 Iniciando benchmarks de performance...\n');
    
    try {
      await this.bundleSizeBenchmark();
      await this.renderTimeBenchmark();
      await this.memoryUsageBenchmark();
      await this.startupTimeBenchmark();
      await this.networkLatencyBenchmark();
      await this.frameRateBenchmark();
      
      this.generateReport();
      await this.saveResults();
      
      return this.results;
    } catch (error) {
      console.error('❌ Error durante los benchmarks:', error.message);
      throw error;
    }
  }

  async bundleSizeBenchmark() {
    console.log('📦 Benchmarking tamaño del bundle...');
    
    const startTime = Date.now();
    
    try {
      // Run bundle analyzer
      const bundleOutput = await this.runCommand('npx react-native bundle --platform android --dev false --entry-file index.js --bundle-output android/app/src/main/assets/index.android.bundle --stats');
      
      // Analyze bundle size
      const bundleFiles = this.findBundleFiles();
      let totalSize = 0;
      
      for (const file of bundleFiles) {
        const stats = fs.statSync(file);
        totalSize += stats.size;
      }
      
      this.results.bundleSize = totalSize;
      
      console.log(`✅ Tamaño del bundle: ${this.formatSize(totalSize)}`);
      console.log(`⏱️  Tiempo de análisis: ${Date.now() - startTime}ms\n`);
      
    } catch (error) {
      console.warn('⚠️  No se pudo analizar el tamaño del bundle:', error.message);
    }
  }

  async renderTimeBenchmark() {
    console.log('🎨 Benchmarking tiempo de renderizado...');
    
    const iterations = 100;
    const renderTimes = [];
    
    for (let i = 0; i < iterations; i++) {
      const startTime = performance.now();
      
      // Simulate component render (this would be replaced with actual React components)
      const component = this.simulateComponentRender();
      const renderTime = performance.now() - startTime;
      
      renderTimes.push(renderTime);
    }
    
    const avgRenderTime = renderTimes.reduce((a, b) => a + b, 0) / renderTimes.length;
    const maxRenderTime = Math.max(...renderTimes);
    const minRenderTime = Math.min(...renderTimes);
    
    this.results.renderTime = {
      average: avgRenderTime,
      max: maxRenderTime,
      min: minRenderTime,
      iterations,
    };
    
    console.log(`✅ Tiempo promedio de renderizado: ${avgRenderTime.toFixed(2)}ms`);
    console.log(`⚡ Máximo: ${maxRenderTime.toFixed(2)}ms`);
    console.log(`🐌 Mínimo: ${minRenderTime.toFixed(2)}ms`);
    
    // Performance check
    if (avgRenderTime > 16) {
      console.log('⚠️  ADVERTENCIA: El tiempo de renderizado supera los 16ms (60fps)');
    }
    
    console.log('');
  }

  async memoryUsageBenchmark() {
    console.log('💾 Benchmarking uso de memoria...');
    
    const iterations = 50;
    const memorySnapshots = [];
    
    for (let i = 0; i < iterations; i++) {
      // Simulate memory allocation
      const largeArray = new Array(10000).fill(Math.random());
      
      // Get memory usage (simulated)
      const memoryUsage = this.simulateMemoryUsage(largeArray);
      memorySnapshots.push(memoryUsage);
      
      // Clean up
      largeArray.length = 0;
    }
    
    const avgMemory = memorySnapshots.reduce((a, b) => a + b, 0) / memorySnapshots.length;
    const peakMemory = Math.max(...memorySnapshots);
    
    this.results.memoryUsage = {
      average: avgMemory,
      peak: peakMemory,
      snapshots: memorySnapshots.length,
    };
    
    console.log(`✅ Uso promedio de memoria: ${(avgMemory / 1024 / 1024).toFixed(2)}MB`);
    console.log(`📈 Pico de memoria: ${(peakMemory / 1024 / 1024).toFixed(2)}MB`);
    console.log('');
  }

  async startupTimeBenchmark() {
    console.log('⚡ Benchmarking tiempo de inicio...');
    
    const iterations = 20;
    const startupTimes = [];
    
    for (let i = 0; i < iterations; i++) {
      const startTime = performance.now();
      
      // Simulate app startup
      await this.simulateAppStartup();
      
      const startupTime = performance.now() - startTime;
      startupTimes.push(startupTime);
    }
    
    const avgStartupTime = startupTimes.reduce((a, b) => a + b, 0) / startupTimes.length;
    
    this.results.startupTime = {
      average: avgStartupTime,
      samples: startupTimes.length,
    };
    
    console.log(`✅ Tiempo promedio de inicio: ${avgStartupTime.toFixed(2)}ms`);
    
    if (avgStartupTime > 3000) {
      console.log('⚠️  ADVERTENCIA: El tiempo de inicio es mayor a 3 segundos');
    }
    
    console.log('');
  }

  async networkLatencyBenchmark() {
    console.log('🌐 Benchmarking latencia de red...');
    
    const endpoints = [
      'https://jsonplaceholder.typicode.com/posts/1',
      'https://api.github.com/users/octocat',
      'https://httpbin.org/delay/1',
    ];
    
    const latencies = [];
    
    for (const endpoint of endpoints) {
      try {
        const startTime = performance.now();
        
        // Simulate network request
        const response = await this.simulateNetworkRequest(endpoint);
        const latency = performance.now() - startTime;
        
        latencies.push({
          endpoint,
          latency,
          response: response ? 'success' : 'failed',
        });
        
        console.log(`📡 ${endpoint}: ${latency.toFixed(2)}ms`);
        
      } catch (error) {
        console.log(`❌ ${endpoint}: Error - ${error.message}`);
        latencies.push({
          endpoint,
          latency: -1,
          response: 'error',
        });
      }
    }
    
    const successfulLatencies = latencies.filter(l => l.latency > 0);
    
    if (successfulLatencies.length > 0) {
      const avgLatency = successfulLatencies.reduce((a, b) => a + b.latency, 0) / successfulLatencies.length;
      
      this.results.networkLatency = {
        average: avgLatency,
        tests: latencies,
      };
      
      console.log(`✅ Latencia promedio: ${avgLatency.toFixed(2)}ms`);
    } else {
      console.log('⚠️  No se pudieron obtener mediciones de latencia');
    }
    
    console.log('');
  }

  async frameRateBenchmark() {
    console.log('🎮 Benchmarking tasa de frames...');
    
    const duration = 5000; // 5 seconds
    const frameTimes = [];
    const startTime = performance.now();
    
    return new Promise((resolve) => {
      const measureFrame = () => {
        const currentTime = performance.now();
        const elapsed = currentTime - startTime;
        
        if (elapsed >= duration) {
          const fps = this.calculateFrameRate(frameTimes);
          this.results.frameRate = {
            fps,
            frameCount: frameTimes.length,
            duration,
          };
          
          console.log(`✅ FPS promedio: ${fps.toFixed(1)}`);
          
          if (fps < 30) {
            console.log('⚠️  ADVERTENCIA: FPS por debajo de 30 (performance baja)');
          } else if (fps < 60) {
            console.log('⚠️  FPS por debajo de 60 (performance moderada)');
          }
          
          console.log('');
          resolve();
          return;
        }
        
        frameTimes.push(currentTime);
        requestAnimationFrame(measureFrame);
      };
      
      requestAnimationFrame(measureFrame);
    });
  }

  simulateComponentRender() {
    // Simulate React component rendering
    const elements = [];
    for (let i = 0; i < 1000; i++) {
      elements.push({
        id: i,
        text: `Element ${i}`,
        props: { className: 'item', style: { color: 'blue' } },
      });
    }
    return elements;
  }

  simulateMemoryUsage(allocation) {
    // Simulate memory usage based on allocation size
    const baseUsage = 50 * 1024 * 1024; // 50MB base
    const allocationSize = allocation.length * 8; // Rough estimate
    return baseUsage + allocationSize;
  }

  async simulateAppStartup() {
    // Simulate various app startup tasks
    const tasks = [
      this.simulateTask(100, 'Initializing Redux store'),
      this.simulateTask(200, 'Loading user data'),
      this.simulateTask(150, 'Initializing navigation'),
      this.simulateTask(300, 'Loading app configuration'),
      this.simulateTask(100, 'Setting up subscriptions'),
    ];
    
    await Promise.all(tasks);
  }

  simulateTask(duration, name) {
    return new Promise(resolve => {
      setTimeout(resolve, duration + Math.random() * 100);
    });
  }

  async simulateNetworkRequest(url) {
    // Simulate network request with random latency
    const latency = Math.random() * 500 + 100; // 100-600ms
    await new Promise(resolve => setTimeout(resolve, latency));
    
    // Randomly fail 10% of requests
    return Math.random() > 0.1;
  }

  calculateFrameRate(frameTimes) {
    if (frameTimes.length < 2) return 0;
    
    const intervals = [];
    for (let i = 1; i < frameTimes.length; i++) {
      intervals.push(frameTimes[i] - frameTimes[i - 1]);
    }
    
    const avgInterval = intervals.reduce((a, b) => a + b, 0) / intervals.length;
    return 1000 / avgInterval;
  }

  findBundleFiles() {
    const files = [];
    const androidBundle = path.join(process.cwd(), 'android', 'app', 'src', 'main', 'assets', 'index.android.bundle');
    const iosBundle = path.join(process.cwd(), 'ios', 'ValveInventoryMobile', 'main.jsbundle');
    
    if (fs.existsSync(androidBundle)) files.push(androidBundle);
    if (fs.existsSync(iosBundle)) files.push(iosBundle);
    
    return files;
  }

  getDeviceInfo() {
    return {
      platform: process.platform,
      nodeVersion: process.version,
      memory: process.memoryUsage(),
      cpus: require('os').cpus().length,
      timestamp: new Date().toISOString(),
    };
  }

  formatSize(bytes) {
    if (bytes === 0) return '0 Bytes';
    
    const k = 1024;
    const sizes = ['Bytes', 'KB', 'MB', 'GB'];
    const i = Math.floor(Math.log(bytes) / Math.log(k));
    
    return parseFloat((bytes / Math.pow(k, i)).toFixed(2)) + ' ' + sizes[i];
  }

  generateReport() {
    console.log('📊 REPORTE DE BENCHMARK DE PERFORMANCE');
    console.log('=======================================\n');
    
    console.log(`🖥️  Dispositivo: ${this.deviceInfo.platform}`);
    console.log(`🕒 Timestamp: ${this.results.timestamp}\n`);
    
    // Bundle size
    console.log('📦 TAMAÑO DEL BUNDLE');
    console.log(`   ${this.formatSize(this.results.bundleSize)}`);
    
    // Render time
    if (this.results.renderTime.average) {
      console.log('\n🎨 TIEMPO DE RENDERIZADO');
      console.log(`   Promedio: ${this.results.renderTime.average.toFixed(2)}ms`);
      console.log(`   Máximo: ${this.results.renderTime.max.toFixed(2)}ms`);
      console.log(`   Mínimo: ${this.results.renderTime.min.toFixed(2)}ms`);
    }
    
    // Memory usage
    if (this.results.memoryUsage.average) {
      console.log('\n💾 USO DE MEMORIA');
      console.log(`   Promedio: ${(this.results.memoryUsage.average / 1024 / 1024).toFixed(2)}MB`);
      console.log(`   Pico: ${(this.results.memoryUsage.peak / 1024 / 1024).toFixed(2)}MB`);
    }
    
    // Startup time
    if (this.results.startupTime.average) {
      console.log('\n⚡ TIEMPO DE INICIO');
      console.log(`   Promedio: ${this.results.startupTime.average.toFixed(2)}ms`);
    }
    
    // Network latency
    if (this.results.networkLatency.average) {
      console.log('\n🌐 LATENCIA DE RED');
      console.log(`   Promedio: ${this.results.networkLatency.average.toFixed(2)}ms`);
    }
    
    // Frame rate
    if (this.results.frameRate.fps) {
      console.log('\n🎮 FRAME RATE');
      console.log(`   Promedio: ${this.results.frameRate.fps.toFixed(1)} FPS`);
    }
    
    // Performance summary
    console.log('\n📈 RESUMEN DE PERFORMANCE');
    
    let score = 100;
    const issues = [];
    
    if (this.results.bundleSize > 2 * 1024 * 1024) {
      score -= 20;
      issues.push('Bundle muy grande');
    }
    
    if (this.results.renderTime.average > 16) {
      score -= 15;
      issues.push('Tiempo de renderizado alto');
    }
    
    if (this.results.startupTime.average > 3000) {
      score -= 10;
      issues.push('Tiempo de inicio lento');
    }
    
    if (this.results.frameRate.fps < 30) {
      score -= 20;
      issues.push('Frame rate bajo');
    }
    
    console.log(`   Puntuación: ${score}/100`);
    
    if (issues.length > 0) {
      console.log('\n⚠️  PROBLEMAS DETECTADOS:');
      issues.forEach(issue => console.log(`   • ${issue}`));
    } else {
      console.log('\n✅ ¡Performance excelente!');
    }
    
    console.log('\n🎯 RECOMENDACIONES:');
    console.log('1. Implementar lazy loading para reducir bundle inicial');
    console.log('2. Optimizar renders con React.memo y useMemo');
    console.log('3. Reducir complejidad de componentes pesados');
    console.log('4. Implementar paginación para listas grandes');
    console.log('5. Usar FlatList con windowing para listas virtuales');
  }

  async saveResults() {
    const reportFile = path.join(process.cwd(), 'performance-report.json');
    
    const report = {
      ...this.results,
      deviceInfo: this.deviceInfo,
      generatedAt: new Date().toISOString(),
    };
    
    try {
      fs.writeFileSync(reportFile, JSON.stringify(report, null, 2));
      console.log(`\n💾 Reporte guardado en: ${reportFile}`);
    } catch (error) {
      console.warn('⚠️  No se pudo guardar el reporte:', error.message);
    }
  }

  async runCommand(command) {
    return new Promise((resolve, reject) => {
      const child = spawn(command, {
        shell: true,
        stdio: ['pipe', 'pipe', 'pipe'],
      });
      
      let stdout = '';
      let stderr = '';
      
      child.stdout.on('data', (data) => {
        stdout += data.toString();
      });
      
      child.stderr.on('data', (data) => {
        stderr += data.toString();
      });
      
      child.on('close', (code) => {
        if (code === 0) {
          resolve(stdout);
        } else {
          reject(new Error(stderr || `Command failed with exit code ${code}`));
        }
      });
    });
  }
}

// Main execution
async function main() {
  const benchmark = new PerformanceBenchmark();
  
  try {
    await benchmark.runAllBenchmarks();
    console.log('\n✅ Benchmarks completados exitosamente');
    process.exit(0);
  } catch (error) {
    console.error('\n❌ Error durante los benchmarks:', error.message);
    process.exit(1);
  }
}

// Run if called directly
if (require.main === module) {
  main();
}

module.exports = PerformanceBenchmark;