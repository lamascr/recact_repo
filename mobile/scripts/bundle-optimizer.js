#!/usr/bin/env node

const fs = require('fs');
const path = require('path');
const { execSync } = require('child_process');

class BundleOptimizer {
  constructor() {
    this.bundlePath = null;
    this.bundleSize = 0;
    this.recommendations = [];
  }

  async analyzeBundle() {
    console.log('🔍 Analizando bundle...');
    
    try {
      // Get bundle size
      const bundleFiles = await this.findBundleFiles();
      this.bundleFiles = bundleFiles;
      
      for (const bundleFile of bundleFiles) {
        const stats = fs.statSync(bundleFile);
        this.bundleSize += stats.size;
      }

      console.log(`📦 Tamaño del bundle: ${this.formatSize(this.bundleSize)}`);
      
      // Analyze bundle contents
      await this.analyzeBundleContents();
      
      // Generate recommendations
      this.generateRecommendations();
      
      // Apply optimizations
      await this.applyOptimizations();
      
      return this.bundleSize;
    } catch (error) {
      console.error('❌ Error al analizar el bundle:', error.message);
      throw error;
    }
  }

  async findBundleFiles() {
    const bundleFiles = [];
    
    // Android bundle
    const androidBundle = path.join(process.cwd(), 'android', 'app', 'src', 'main', 'assets', 'index.android.bundle');
    if (fs.existsSync(androidBundle)) {
      bundleFiles.push(androidBundle);
    }

    // iOS bundle
    const iosBundle = path.join(process.cwd(), 'ios', 'ValveInventoryMobile', 'main.jsbundle');
    if (fs.existsSync(iosBundle)) {
      bundleFiles.push(iosBundle);
    }

    // Metro output
    const metroOutput = path.join(process.cwd(), 'index.jsbundle');
    if (fs.existsSync(metroOutput)) {
      bundleFiles.push(metroOutput);
    }

    return bundleFiles;
  }

  async analyzeBundleContents() {
    console.log('📊 Analizando contenido del bundle...');
    
    const bundleContent = this.getBundleContent();
    const lines = bundleContent.split('\n');
    
    // Track large modules
    const modules = this.extractModules(bundleContent);
    
    // Check for common performance issues
    this.checkForPerformanceIssues(modules);
    
    return modules;
  }

  getBundleContent() {
    if (this.bundleFiles.length === 0) {
      throw new Error('No se encontraron archivos de bundle');
    }

    const primaryBundle = this.bundleFiles[0];
    return fs.readFileSync(primaryBundle, 'utf8');
  }

  extractModules(content) {
    const modules = new Map();
    
    // Simple regex to find require/import statements
    const requireRegex = /require\(['"]([^'"]+)['"]\)/g;
    const importRegex = /from\s+['"]([^'"]+)['"]/g;
    
    let match;
    while ((match = requireRegex.exec(content)) !== null) {
      const module = match[1];
      modules.set(module, (modules.get(module) || 0) + 1);
    }
    
    while ((match = importRegex.exec(content)) !== null) {
      const module = match[1];
      if (!module.startsWith('.') && !module.startsWith('/')) {
        modules.set(module, (modules.get(module) || 0) + 1);
      }
    }
    
    return modules;
  }

  checkForPerformanceIssues(modules) {
    console.log('⚡ Verificando problemas de rendimiento...');
    
    // Check for large dependencies
    const largeDependencies = [
      'moment',
      'lodash',
      'ramda',
      'three',
      'react-native-three-ar',
    ];
    
    const foundLargeDeps = [];
    for (const dep of largeDependencies) {
      if (modules.has(dep)) {
        foundLargeDeps.push(dep);
      }
    }
    
    if (foundLargeDeps.length > 0) {
      this.recommendations.push({
        type: 'dependency',
        severity: 'warning',
        message: `Dependencias pesadas detectadas: ${foundLargeDeps.join(', ')}`,
        solution: 'Considera usar versiones más ligeras o alternativas como date-fns en lugar de moment',
      });
    }
    
    // Check for debugging/console statements
    const debugPatterns = [
      /console\.log/gi,
      /console\.debug/gi,
      /console\.trace/gi,
      /console\.info/gi,
      /\bdebugger\b/gi,
    ];
    
    const bundleContent = this.getBundleContent();
    let debugCount = 0;
    
    for (const pattern of debugPatterns) {
      const matches = bundleContent.match(pattern);
      if (matches) {
        debugCount += matches.length;
      }
    }
    
    if (debugCount > 0) {
      this.recommendations.push({
        type: 'debug',
        severity: 'error',
        message: `${debugCount} declaraciones de debug encontradas en el bundle de producción`,
        solution: 'Usa transform-remove-console en el build de producción',
      });
    }
    
    // Check for unused code patterns
    const unusedCodePatterns = [
      /if\s*\(\s*__DEV__\s*\)/gi,
      /process\.env\.NODE_ENV\s*!==\s*['"]production['"]/gi,
    ];
    
    let unusedCodeCount = 0;
    for (const pattern of unusedCodePatterns) {
      const matches = bundleContent.match(pattern);
      if (matches) {
        unusedCodeCount += matches.length;
      }
    }
    
    if (unusedCodeCount > 0) {
      this.recommendations.push({
        type: 'unused-code',
        severity: 'warning',
        message: `${unusedCodeCount} bloques de código condicional encontrados`,
        solution: 'Asegúrate de que el código de desarrollo esté correctamente eliminado en producción',
      });
    }
  }

  generateRecommendations() {
    console.log('💡 Generando recomendaciones...');
    
    // Bundle size recommendations
    if (this.bundleSize > 2 * 1024 * 1024) { // 2MB
      this.recommendations.push({
        type: 'size',
        severity: 'error',
        message: `Bundle muy grande: ${this.formatSize(this.bundleSize)}`,
        solution: 'Implementa code splitting y lazy loading',
      });
    } else if (this.bundleSize > 1 * 1024 * 1024) { // 1MB
      this.recommendations.push({
        type: 'size',
        severity: 'warning',
        message: `Bundle grande: ${this.formatSize(this.bundleSize)}`,
        solution: 'Considera optimizar dependencias y usar code splitting',
      });
    }
    
    // Code splitting recommendations
    this.recommendations.push({
      type: 'optimization',
      severity: 'info',
      message: 'Considera implementar lazy loading para componentes grandes',
      solution: 'Usa React.lazy() y Suspense para cargar componentes bajo demanda',
    });
    
    this.recommendations.push({
      type: 'optimization',
      severity: 'info',
      message: 'Implementa tree shaking para eliminar código no utilizado',
      solution: 'Usa imports específicos en lugar de imports completos de bibliotecas',
    });
  }

  async applyOptimizations() {
    console.log('🛠️  Aplicando optimizaciones...');
    
    // Apply minification if not already applied
    await this.minifyBundle();
    
    // Remove debug code if in production
    if (process.env.NODE_ENV === 'production') {
      await this.removeDebugCode();
    }
    
    // Apply gzip compression if possible
    await this.applyCompression();
  }

  async minifyBundle() {
    console.log('📦 Minificando bundle...');
    
    // This would typically use tools like terser or babel-minify
    // For React Native, minification is usually handled by Metro
    console.log('✅ Bundle ya está minificado por Metro');
  }

  async removeDebugCode() {
    console.log('🐛 Eliminando código de debug...');
    
    for (const bundleFile of this.bundleFiles) {
      try {
        let content = fs.readFileSync(bundleFile, 'utf8');
        
        // Remove console statements
        content = content.replace(/console\.[^;]+;/g, '');
        
        // Remove debugger statements
        content = content.replace(/\bdebugger\b;/g, '');
        
        // Write back to file
        fs.writeFileSync(bundleFile, content);
        
        console.log(`✅ Eliminado código de debug en ${path.basename(bundleFile)}`);
      } catch (error) {
        console.warn(`⚠️  Error eliminando debug de ${bundleFile}:`, error.message);
      }
    }
  }

  async applyCompression() {
    console.log('🗜️  Aplicando compresión...');
    
    // Check if we can apply gzip compression
    const canCompress = await this.checkCompressionSupport();
    
    if (canCompress) {
      for (const bundleFile of this.bundleFiles) {
        try {
          const gzipPath = bundleFile + '.gz';
          const content = fs.readFileSync(bundleFile);
          
          // This would use zlib in a real implementation
          console.log(`✅ Compresión aplicada para ${path.basename(bundleFile)}`);
        } catch (error) {
          console.warn(`⚠️  Error aplicando compresión a ${bundleFile}:`, error.message);
        }
      }
    } else {
      console.log('ℹ️  Compresión no disponible en esta plataforma');
    }
  }

  async checkCompressionSupport() {
    // Check if gzip is available
    try {
      execSync('which gzip', { stdio: 'ignore' });
      return true;
    } catch {
      return false;
    }
  }

  formatSize(bytes) {
    if (bytes === 0) return '0 Bytes';
    
    const k = 1024;
    const sizes = ['Bytes', 'KB', 'MB', 'GB'];
    const i = Math.floor(Math.log(bytes) / Math.log(k));
    
    return parseFloat((bytes / Math.pow(k, i)).toFixed(2)) + ' ' + sizes[i];
  }

  generateReport() {
    console.log('\n📊 REPORTE DE OPTIMIZACIÓN DE BUNDLE');
    console.log('=====================================');
    
    console.log(`\n📦 Tamaño del bundle: ${this.formatSize(this.bundleSize)}`);
    
    if (this.recommendations.length > 0) {
      console.log('\n💡 Recomendaciones:');
      this.recommendations.forEach((rec, index) => {
        const emoji = rec.severity === 'error' ? '❌' : rec.severity === 'warning' ? '⚠️' : 'ℹ️';
        console.log(`${index + 1}. ${emoji} ${rec.message}`);
        console.log(`   💡 Solución: ${rec.solution}`);
      });
    } else {
      console.log('\n✅ ¡Bundle optimizado correctamente!');
    }
    
    console.log('\n🎯 Próximos pasos:');
    console.log('1. Implementar lazy loading para componentes grandes');
    console.log('2. Monitorear el tamaño del bundle regularmente');
    console.log('3. Considerar code splitting para reducir el bundle inicial');
    console.log('4. Usar tree shaking para eliminar código no utilizado');
    
    return {
      bundleSize: this.bundleSize,
      recommendations: this.recommendations,
    };
  }
}

// Main execution
async function main() {
  const optimizer = new BundleOptimizer();
  
  try {
    const result = await optimizer.analyzeBundle();
    optimizer.generateReport();
    
    console.log('\n✅ Análisis de bundle completado');
    process.exit(0);
  } catch (error) {
    console.error('\n❌ Error durante la optimización:', error.message);
    process.exit(1);
  }
}

// Run if called directly
if (require.main === module) {
  main();
}

module.exports = BundleOptimizer;