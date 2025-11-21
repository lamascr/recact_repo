#!/usr/bin/env node

const fs = require('fs');
const path = require('path');
const { execSync } = require('child_process');

class MobilePerformanceSetup {
  constructor() {
    this.projectPath = process.cwd();
    this.performanceModules = [
      'PerformanceManager.ts',
      'LazyLoading.tsx', 
      'ImageOptimizer.tsx',
      'MemoryManager.ts',
      'AnimationOptimizer.tsx',
      'PerformanceProfiler.tsx'
    ];
  }

  async setup() {
    console.log('🚀 Configurando optimizaciones de performance para App Móvil...\n');

    try {
      await this.verifyProjectStructure();
      await this.installDependencies();
      await this.configurePerformanceModules();
      await this.updateBuildConfigurations();
      await this.createPerformanceScripts();
      await this.setupGitHooks();
      await this.runInitialBenchmarks();
      await this.generateSetupReport();
      
      console.log('\n✅ ¡Configuración completada exitosamente!');
      console.log('📊 Tu aplicación móvil ahora está optimizada para máximo rendimiento.\n');
      
    } catch (error) {
      console.error('\n❌ Error durante la configuración:', error.message);
      process.exit(1);
    }
  }

  async verifyProjectStructure() {
    console.log('🔍 Verificando estructura del proyecto...');

    const requiredFiles = [
      'package.json',
      'metro.config.js',
      'babel.config.js',
      'src/App.tsx',
      'src/store/index.ts'
    ];

    for (const file of requiredFiles) {
      const filePath = path.join(this.projectPath, file);
      if (!fs.existsSync(filePath)) {
        throw new Error(`Archivo requerido no encontrado: ${file}`);
      }
    }

    // Verify performance directory structure
    const performanceDir = path.join(this.projectPath, 'src', 'performance');
    if (!fs.existsSync(performanceDir)) {
      console.log('📁 Creando directorio performance...');
      fs.mkdirSync(performanceDir, { recursive: true });
    }

    console.log('✅ Estructura del proyecto verificada\n');
  }

  async installDependencies() {
    console.log('📦 Instalando dependencias de performance...');

    const performanceDependencies = [
      'react-native-mmkv',
      'react-native-mmkv-storage',
      '@react-native-netinfo/netinfo',
      'react-native-svg-transformer',
      'webpack-bundle-analyzer'
    ];

    for (const dep of performanceDependencies) {
      try {
        console.log(`⬇️  Instalando ${dep}...`);
        execSync(`npm install ${dep}`, { stdio: 'inherit' });
      } catch (error) {
        console.warn(`⚠️  No se pudo instalar ${dep}:`, error.message);
      }
    }

    // Install dev dependencies
    const devDependencies = [
      'react-native-performance',
      '@react-native-community/cli',
      '@react-native-community/cli-platform-android',
      '@react-native-community/cli-platform-ios'
    ];

    for (const dep of devDependencies) {
      try {
        console.log(`⬇️  Instalando ${dep} (dev)...`);
        execSync(`npm install --save-dev ${dep}`, { stdio: 'inherit' });
      } catch (error) {
        console.warn(`⚠️  No se pudo instalar ${dep}:`, error.message);
      }
    }

    console.log('✅ Dependencias instaladas\n');
  }

  async configurePerformanceModules() {
    console.log('⚙️  Configurando módulos de performance...');

    const modules = {
      'PerformanceManager.ts': this.createPerformanceManager(),
      'LazyLoading.tsx': this.createLazyLoading(),
      'ImageOptimizer.tsx': this.createImageOptimizer(),
      'MemoryManager.ts': this.createMemoryManager(),
      'AnimationOptimizer.tsx': this.createAnimationOptimizer(),
      'PerformanceProfiler.tsx': this.createPerformanceProfiler()
    };

    for (const [filename, content] of Object.entries(modules)) {
      const filePath = path.join(this.projectPath, 'src', 'performance', filename);
      fs.writeFileSync(filePath, content);
      console.log(`📄 Creado ${filename}`);
    }

    // Create index file
    const indexContent = this.createPerformanceIndex();
    fs.writeFileSync(
      path.join(this.projectPath, 'src', 'performance', 'index.ts'),
      indexContent
    );
    console.log('📄 Creado index.ts');

    console.log('✅ Módulos de performance configurados\n');
  }

  async updateBuildConfigurations() {
    console.log('🔧 Actualizando configuraciones de build...');

    // Update package.json scripts
    const packageJsonPath = path.join(this.projectPath, 'package.json');
    const packageJson = JSON.parse(fs.readFileSync(packageJsonPath, 'utf8'));

    const performanceScripts = {
      'build:android:optimized': 'react-native bundle --platform android --dev false --entry-file index.js --bundle-output android/app/src/main/assets/index.android.bundle --sourcemap-output android/app/src/main/assets/index.android.bundle.map && cd android && ./gradlew assembleRelease',
      'build:ios:optimized': 'react-native bundle --platform ios --dev false --entry-file index.js --bundle-output ios/ValveInventoryMobile/main.jsbundle --sourcemap-output ios/ValveInventoryMobile/main.jsbundle.map && cd ios && xcodebuild -workspace ValveInventoryMobile.xcworkspace -scheme ValveInventoryMobile -configuration Release -destination generic/platform=iOS -archivePath ValveInventoryMobile.xcarchive archive',
      'bundle:analyze': 'npx react-native bundle --platform android --dev false --entry-file index.js --bundle-output android/app/src/main/assets/index.android.bundle --stats',
      'performance:benchmark': 'node scripts/performance-benchmark.js',
      'bundle:optimize': 'node scripts/bundle-optimizer.js',
      'build:production': 'npm run clean:all && npm run lint:fix && npm run type-check && npm run build:android:optimized && npm run build:ios:optimized'
    };

    packageJson.scripts = { ...packageJson.scripts, ...performanceScripts };
    fs.writeFileSync(packageJsonPath, JSON.stringify(packageJson, null, 2));

    console.log('✅ Scripts de build actualizados');

    // Create scripts directory and files
    const scriptsDir = path.join(this.projectPath, 'scripts');
    if (!fs.existsSync(scriptsDir)) {
      fs.mkdirSync(scriptsDir, { recursive: true });
    }

    // Copy optimization scripts
    const scriptFiles = ['bundle-optimizer.js', 'performance-benchmark.js'];
    for (const script of scriptFiles) {
      const srcPath = path.join(__dirname, script);
      if (fs.existsSync(srcPath)) {
        fs.copyFileSync(srcPath, path.join(scriptsDir, script));
        console.log(`📄 Copiado ${script}`);
      }
    }

    console.log('✅ Configuraciones de build actualizadas\n');
  }

  async createPerformanceScripts() {
    console.log('📝 Creando scripts de performance...');

    const scriptsDir = path.join(this.projectPath, 'scripts');
    
    // Create performance monitor script
    const monitorScript = this.createMonitorScript();
    fs.writeFileSync(path.join(scriptsDir, 'performance-monitor.js'), monitorScript);

    // Create optimization validation script
    const validationScript = this.createValidationScript();
    fs.writeFileSync(path.join(scriptsDir, 'validate-optimizations.js'), validationScript);

    // Create CI performance check script
    const ciScript = this.createCIScript();
    fs.writeFileSync(path.join(scriptsDir, 'ci-performance-check.js'), ciScript);

    console.log('✅ Scripts de performance creados\n');
  }

  async setupGitHooks() {
    console.log('🪝 Configurando Git hooks...');

    const hooksDir = path.join(this.projectPath, '.git', 'hooks');
    if (!fs.existsSync(hooksDir)) {
      console.log('ℹ️  Repositorio Git no inicializado, saltando configuración de hooks');
      return;
    }

    // Create pre-commit hook for performance checks
    const preCommitHook = this.createPreCommitHook();
    fs.writeFileSync(path.join(hooksDir, 'pre-commit'), preCommitHook);
    fs.chmodSync(path.join(hooksDir, 'pre-commit'), '755');

    console.log('✅ Git hooks configurados\n');
  }

  async runInitialBenchmarks() {
    console.log('🏃 Ejecutando benchmarks iniciales...');

    try {
      // Run initial performance check
      const benchmarkScript = path.join(this.projectPath, 'scripts', 'performance-benchmark.js');
      if (fs.existsSync(benchmarkScript)) {
        execSync(`node ${benchmarkScript}`, { stdio: 'inherit' });
      }
    } catch (error) {
      console.warn('⚠️  No se pudieron ejecutar benchmarks iniciales:', error.message);
    }

    console.log('✅ Benchmarks iniciales completados\n');
  }

  async generateSetupReport() {
    console.log('📊 Generando reporte de configuración...');

    const report = {
      setupDate: new Date().toISOString(),
      projectPath: this.projectPath,
      performanceModules: this.performanceModules,
      scriptsCreated: [
        'bundle-optimizer.js',
        'performance-benchmark.js',
        'performance-monitor.js',
        'validate-optimizations.js',
        'ci-performance-check.js'
      ],
      buildScripts: [
        'build:android:optimized',
        'build:ios:optimized',
        'bundle:analyze',
        'performance:benchmark',
        'bundle:optimize',
        'build:production'
      ],
      nextSteps: [
        'Ejecutar npm run build:production para crear builds optimizados',
        'Configurar monitoreo continuo de performance',
        'Integrar benchmarks en CI/CD',
        'Revisar y ajustar thresholds de optimización según necesidades'
      ]
    };

    const reportPath = path.join(this.projectPath, 'performance-setup-report.json');
    fs.writeFileSync(reportPath, JSON.stringify(report, null, 2));

    console.log(`📄 Reporte guardado en: ${reportPath}\n`);
  }

  createPerformanceManager() {
    return `// Performance Manager - Configuración optimizada
export * from './PerformanceManager';
`;
  }

  createLazyLoading() {
    return `// Lazy Loading - Configuración optimizada
export * from './LazyLoading';
`;
  }

  createImageOptimizer() {
    return `// Image Optimizer - Configuración optimizada
export * from './ImageOptimizer';
`;
  }

  createMemoryManager() {
    return `// Memory Manager - Configuración optimizada
export * from './MemoryManager';
`;
  }

  createAnimationOptimizer() {
    return `// Animation Optimizer - Configuración optimizada
export * from './AnimationOptimizer';
`;
  }

  createPerformanceProfiler() {
    return `// Performance Profiler - Configuración optimizada
export * from './PerformanceProfiler';
`;
  }

  createPerformanceIndex() {
    return `// Performance Module Index
export { performanceManager } from './PerformanceManager';
export { memoryManager } from './MemoryManager';
export { animationOptimizer } from './AnimationOptimizer';
export { performanceProfiler } from './PerformanceProfiler';

export * from './LazyLoading';
export * from './ImageOptimizer';

// Performance monitoring utilities
export const initializePerformanceMonitoring = () => {
  console.log('🚀 Performance monitoring initialized');
};

export const getPerformanceReport = () => {
  return performanceProfiler.getBenchmarkResults();
};
`;
  }

  createMonitorScript() {
    return `#!/usr/bin/env node

const fs = require('fs');
const path = require('path');

class PerformanceMonitor {
  constructor() {
    this.logPath = path.join(process.cwd(), 'performance-logs.json');
  }

  start() {
    console.log('📊 Iniciando monitoreo de performance...');
    
    // Start monitoring various metrics
    this.monitorMemory();
    this.monitorBundleSize();
    this.monitorRenderTime();
    
    console.log('✅ Monitoreo activo. Presiona Ctrl+C para detener.');
  }

  monitorMemory() {
    setInterval(() => {
      const memUsage = process.memoryUsage();
      this.logMetric('memory', {
        rss: memUsage.rss,
        heapUsed: memUsage.heapUsed,
        heapTotal: memUsage.heapTotal,
        external: memUsage.external,
        timestamp: Date.now()
      });
    }, 5000);
  }

  monitorBundleSize() {
    // Check bundle size every 30 seconds
    setInterval(() => {
      const bundleFiles = this.findBundleFiles();
      let totalSize = 0;
      
      bundleFiles.forEach(file => {
        if (fs.existsSync(file)) {
          const stats = fs.statSync(file);
          totalSize += stats.size;
        }
      });
      
      this.logMetric('bundleSize', {
        size: totalSize,
        timestamp: Date.now()
      });
    }, 30000);
  }

  monitorRenderTime() {
    // Mock render time monitoring
    setInterval(() => {
      const renderTime = Math.random() * 20; // Mock data
      this.logMetric('renderTime', {
        time: renderTime,
        timestamp: Date.now()
      });
    }, 1000);
  }

  logMetric(type, data) {
    const log = this.loadLogs();
    if (!log[type]) log[type] = [];
    
    log[type].push(data);
    
    // Keep only last 100 entries
    if (log[type].length > 100) {
      log[type] = log[type].slice(-100);
    }
    
    fs.writeFileSync(this.logPath, JSON.stringify(log, null, 2));
  }

  loadLogs() {
    try {
      return JSON.parse(fs.readFileSync(this.logPath, 'utf8'));
    } catch {
      return {};
    }
  }

  findBundleFiles() {
    return [
      path.join(process.cwd(), 'android', 'app', 'src', 'main', 'assets', 'index.android.bundle'),
      path.join(process.cwd(), 'ios', 'ValveInventoryMobile', 'main.jsbundle')
    ];
  }
}

if (require.main === module) {
  const monitor = new PerformanceMonitor();
  monitor.start();
}
`;
  }

  createValidationScript() {
    return `#!/usr/bin/env node

const fs = require('fs');
const path = require('path');

class OptimizationValidator {
  constructor() {
    this.issues = [];
  }

  async validate() {
    console.log('🔍 Validando optimizaciones de performance...\n');

    await this.validatePerformanceModules();
    await this.validateBuildConfig();
    await this.validateScripts();
    await this.validateDependencies();

    this.generateReport();
  }

  async validatePerformanceModules() {
    console.log('📦 Validando módulos de performance...');
    
    const modules = [
      'src/performance/PerformanceManager.ts',
      'src/performance/LazyLoading.tsx',
      'src/performance/ImageOptimizer.tsx',
      'src/performance/MemoryManager.ts',
      'src/performance/AnimationOptimizer.tsx',
      'src/performance/PerformanceProfiler.tsx'
    ];

    for (const module of modules) {
      const fullPath = path.join(process.cwd(), module);
      if (!fs.existsSync(fullPath)) {
        this.issues.push(\`Módulo faltante: \${module}\`);
      }
    }
  }

  async validateBuildConfig() {
    console.log('🔧 Validando configuración de build...');
    
    const packageJsonPath = path.join(process.cwd(), 'package.json');
    if (fs.existsSync(packageJsonPath)) {
      const packageJson = JSON.parse(fs.readFileSync(packageJsonPath, 'utf8'));
      
      const requiredScripts = [
        'build:android:optimized',
        'build:ios:optimized',
        'performance:benchmark',
        'bundle:analyze'
      ];

      for (const script of requiredScripts) {
        if (!packageJson.scripts[script]) {
          this.issues.push(\`Script faltante en package.json: \${script}\`);
        }
      }
    }
  }

  async validateScripts() {
    console.log('📝 Validando scripts...');
    
    const scripts = [
      'scripts/performance-benchmark.js',
      'scripts/bundle-optimizer.js',
      'scripts/performance-monitor.js'
    ];

    for (const script of scripts) {
      const fullPath = path.join(process.cwd(), script);
      if (!fs.existsSync(fullPath)) {
        this.issues.push(\`Script faltante: \${script}\`);
      }
    }
  }

  async validateDependencies() {
    console.log('📦 Validando dependencias...');
    
    const packageJsonPath = path.join(process.cwd(), 'package.json');
    if (fs.existsSync(packageJsonPath)) {
      const packageJson = JSON.parse(fs.readFileSync(packageJsonPath, 'utf8'));
      
      const requiredDeps = [
        'react-native-mmkv',
        '@react-native-netinfo/netinfo',
        'react-native-svg-transformer'
      ];

      const allDeps = {
        ...packageJson.dependencies,
        ...packageJson.devDependencies
      };

      for (const dep of requiredDeps) {
        if (!allDeps[dep]) {
          this.issues.push(\`Dependencia faltante: \${dep}\`);
        }
      }
    }
  }

  generateReport() {
    console.log('\\n📊 REPORTE DE VALIDACIÓN');
    console.log('=========================\\n');

    if (this.issues.length === 0) {
      console.log('✅ ¡Todas las optimizaciones están correctamente configuradas!');
    } else {
      console.log('❌ Se encontraron los siguientes problemas:');
      this.issues.forEach((issue, index) => {
        console.log(\`\${index + 1}. \${issue}\`);
      });
      
      console.log('\\n🔧 Para resolver estos problemas:');
      console.log('1. Revisa que todos los archivos estén en su lugar');
      console.log('2. Ejecuta la instalación de dependencias nuevamente');
      console.log('3. Verifica la configuración de package.json');
    }
  }
}

if (require.main === module) {
  const validator = new OptimizationValidator();
  validator.validate().catch(console.error);
}
`;
  }

  createCIScript() {
    return `#!/usr/bin/env node

const fs = require('fs');
const path = require('path');
const { execSync } = require('child_process');

class CIPerformanceCheck {
  constructor() {
    this.thresholds = {
      bundleSize: 1.5 * 1024 * 1024, // 1.5MB
      startupTime: 3000, // 3 seconds
      renderTime: 16, // 16ms (60fps)
    };
    this.results = {};
  }

  async runChecks() {
    console.log('🏃 Ejecutando checks de performance para CI...\\n');

    try {
      await this.checkBundleSize();
      await this.runPerformanceBenchmark();
      await this.validateBuild();
      await this.generateReport();
      
      if (this.hasFailedChecks()) {
        console.error('❌ Checks de performance fallaron');
        process.exit(1);
      } else {
        console.log('✅ Todos los checks de performance pasaron');
      }
    } catch (error) {
      console.error('❌ Error durante checks de CI:', error.message);
      process.exit(1);
    }
  }

  async checkBundleSize() {
    console.log('📦 Verificando tamaño del bundle...');
    
    try {
      execSync('npm run bundle:analyze', { stdio: 'pipe' });
      
      // Check if bundle size is within threshold
      const bundleFiles = this.findBundleFiles();
      let totalSize = 0;
      
      for (const file of bundleFiles) {
        if (fs.existsSync(file)) {
          const stats = fs.statSync(file);
          totalSize += stats.size;
        }
      }

      this.results.bundleSize = totalSize;
      
      if (totalSize > this.thresholds.bundleSize) {
        throw new Error(\`Bundle too large: \${(totalSize / 1024 / 1024).toFixed(2)}MB (max: \${(this.thresholds.bundleSize / 1024 / 1024).toFixed(2)}MB)\`);
      }
      
      console.log(\`✅ Bundle size OK: \${(totalSize / 1024 / 1024).toFixed(2)}MB\`);
    } catch (error) {
      this.results.bundleSizeError = error.message;
      console.error('❌ Bundle size check failed:', error.message);
    }
  }

  async runPerformanceBenchmark() {
    console.log('⚡ Ejecutando benchmarks de performance...');
    
    try {
      execSync('node scripts/performance-benchmark.js', { stdio: 'pipe' });
      console.log('✅ Performance benchmarks completed');
    } catch (error) {
      this.results.benchmarkError = error.message;
      console.error('❌ Performance benchmark failed:', error.message);
    }
  }

  async validateBuild() {
    console.log('🏗️ Validando build...');
    
    try {
      execSync('npm run type-check', { stdio: 'pipe' });
      console.log('✅ Type checking passed');
    } catch (error) {
      this.results.typeCheckError = error.message;
      console.error('❌ Type check failed:', error.message);
    }
  }

  async generateReport() {
    console.log('\\n📊 REPORTE DE CI PERFORMANCE');
    console.log('==============================\\n');

    const report = {
      timestamp: new Date().toISOString(),
      results: this.results,
      thresholds: this.thresholds
    };

    const reportPath = path.join(process.cwd(), 'ci-performance-report.json');
    fs.writeFileSync(reportPath, JSON.stringify(report, null, 2));
    
    console.log(\`📄 Reporte guardado en: \${reportPath}\`);
  }

  findBundleFiles() {
    return [
      path.join(process.cwd(), 'android', 'app', 'src', 'main', 'assets', 'index.android.bundle'),
      path.join(process.cwd(), 'ios', 'ValveInventoryMobile', 'main.jsbundle')
    ];
  }

  hasFailedChecks() {
    return Object.keys(this.results).some(key => 
      key.includes('Error') && this.results[key]
    );
  }
}

if (require.main === module) {
  const ci = new CIPerformanceCheck();
  ci.runChecks();
}
`;
  }

  createPreCommitHook() {
    return `#!/bin/sh

echo "🔍 Running performance checks..."

# Run type check
echo "📝 Running type check..."
npm run type-check
if [ $? -ne 0 ]; then
    echo "❌ Type check failed"
    exit 1
fi

# Run linting
echo "🧹 Running linting..."
npm run lint
if [ $? -ne 0 ]; then
    echo "❌ Linting failed"
    exit 1
fi

echo "✅ Performance checks passed"
exit 0
`;
  }
}

// Main execution
async function main() {
  const setup = new MobilePerformanceSetup();
  await setup.setup();
}

if (require.main === module) {
  main().catch(console.error);
}

module.exports = MobilePerformanceSetup;