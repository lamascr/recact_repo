#!/usr/bin/env node

/**
 * Script de verificación PWA para ValveTech Pro
 * Verifica la implementación completa de PWA y optimizaciones
 */

import fs from 'fs';
import path from 'path';
import { fileURLToPath } from 'url';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const projectRoot = path.resolve(__dirname, '..');

const colors = {
  green: '\x1b[32m',
  red: '\x1b[31m',
  yellow: '\x1b[33m',
  blue: '\x1b[34m',
  reset: '\x1b[0m',
  bold: '\x1b[1m'
};

class PWAChecker {
  constructor() {
    this.checks = [];
    this.passed = 0;
    this.failed = 0;
    this.warnings = 0;
  }

  async run() {
    console.log(`${colors.blue}${colors.bold}=== Verificación PWA - ValveTech Pro ===${colors.reset}\n`);
    
    await this.checkManifest();
    await this.checkServiceWorker();
    await this.checkIcons();
    await this.checkComponents();
    await this.checkDependencies();
    await this.checkViteConfig();
    await this.checkPerformanceOptimizations();
    
    this.printSummary();
  }

  addCheck(name, passed, message, type = 'check') {
    this.checks.push({ name, passed, message, type });
    if (passed) {
      this.passed++;
      console.log(`${colors.green}✓${colors.reset} ${name}`);
    } else {
      this.failed++;
      console.log(`${colors.red}✗${colors.reset} ${name}`);
    }
    
    if (message) {
      console.log(`  ${colors.gray}${message}${colors.reset}`);
    }
    console.log();
  }

  async checkManifest() {
    console.log(`${colors.blue}Verificando Web App Manifest...${colors.reset}`);
    
    const manifestPath = path.join(projectRoot, 'public', 'manifest.json');
    
    if (!fs.existsSync(manifestPath)) {
      this.addCheck('Manifest.json existe', false, 'Archivo manifest.json no encontrado');
      return;
    }

    this.addCheck('Manifest.json existe', true);
    
    try {
      const manifest = JSON.parse(fs.readFileSync(manifestPath, 'utf8'));
      
      // Verificar campos requeridos
      const requiredFields = ['name', 'short_name', 'icons', 'start_url', 'display'];
      for (const field of requiredFields) {
        const exists = manifest[field] !== undefined;
        this.addCheck(`Manifest.${field}`, exists, exists ? undefined : `Campo requerido faltante: ${field}`);
      }
      
      // Verificar iconos
      if (manifest.icons && Array.isArray(manifest.icons)) {
        const iconSizes = manifest.icons.map(icon => icon.sizes);
        this.addCheck('Iconos PWA múltiples tamaños', iconSizes.length >= 4, 
          `Encontrados ${iconSizes.length} tamaños de iconos`);
        
        // Verificar tamaños específicos
        const requiredSizes = ['192x192', '512x512'];
        for (const size of requiredSizes) {
          const hasSize = iconSizes.includes(size);
          this.addCheck(`Icono ${size}`, hasSize, 
            hasSize ? undefined : `Falta icono de ${size}`);
        }
      }
      
    } catch (error) {
      this.addCheck('Manifest.json válido', false, `Error parseando: ${error.message}`);
    }
  }

  async checkServiceWorker() {
    console.log(`${colors.blue}Verificando Service Worker...${colors.reset}`);
    
    const swPath = path.join(projectRoot, 'public', 'sw.js');
    
    if (!fs.existsSync(swPath)) {
      this.addCheck('Service Worker existe', false, 'Archivo sw.js no encontrado');
      return;
    }

    this.addCheck('Service Worker existe', true);
    
    try {
      const swContent = fs.readFileSync(swPath, 'utf8');
      
      // Verificar funcionalidades del SW
      const features = [
        { name: 'Cache API', pattern: /caches\./ },
        { name: 'Fetch API', pattern: /fetch\(/ },
        { name: 'Install event', pattern: /addEventListener\(['"]install['"]/ },
        { name: 'Activate event', pattern: /addEventListener\(['"]activate['"]/ },
        { name: 'Fetch event', pattern: /addEventListener\(['"]fetch['"]/ },
        { name: 'Push notifications', pattern: /push['"]/ },
        { name: 'Background sync', pattern: /sync['"]/ }
      ];
      
      for (const feature of features) {
        const hasFeature = feature.pattern.test(swContent);
        this.addCheck(`SW: ${feature.name}`, hasFeature);
      }
      
    } catch (error) {
      this.addCheck('Service Worker válido', false, `Error leyendo SW: ${error.message}`);
    }
  }

  async checkIcons() {
    console.log(`${colors.blue}Verificando iconos PWA...${colors.reset}`);
    
    const iconsDir = path.join(projectRoot, 'public', 'icons');
    
    if (!fs.existsSync(iconsDir)) {
      this.addCheck('Directorio de iconos existe', false, 'Directorio public/icons no encontrado');
      return;
    }

    this.addCheck('Directorio de iconos existe', true);
    
    const requiredIcons = [
      'icon-72x72.png',
      'icon-96x96.png', 
      'icon-128x128.png',
      'icon-144x144.png',
      'icon-152x152.png',
      'icon-192x192.png',
      'icon-384x384.png',
      'icon-512x512.png'
    ];
    
    for (const icon of requiredIcons) {
      const iconPath = path.join(iconsDir, icon);
      const exists = fs.existsSync(iconPath);
      this.addCheck(`Icono ${icon}`, exists, exists ? undefined : `Archivo no encontrado`);
    }
    
    // Verificar iconos de shortcuts
    const shortcuts = ['dashboard-shortcut.png', 'inventory-shortcut.png', 'reports-shortcut.png', 'alerts-shortcut.png'];
    for (const shortcut of shortcuts) {
      const shortcutPath = path.join(iconsDir, shortcut);
      const exists = fs.existsSync(shortcutPath);
      this.addCheck(`Shortcut ${shortcut}`, exists, exists ? undefined : `Archivo no encontrado`);
    }
  }

  async checkComponents() {
    console.log(`${colors.blue}Verificando componentes PWA...${colors.reset}`);
    
    const components = [
      'OfflineBanner',
      'PWAInstaller', 
      'PushNotificationManager',
      'PWAOptimizationCenter',
      'OptimizedImage',
      'LazyWrapper'
    ];
    
    for (const component of components) {
      const componentPath = path.join(projectRoot, 'src', 'components', `${component}.tsx`);
      const exists = fs.existsSync(componentPath);
      this.addCheck(`Componente ${component}`, exists, exists ? undefined : `Archivo no encontrado`);
    }
  }

  async checkHooks() {
    console.log(`${colors.blue}Verificando hooks PWA...${colors.reset}`);
    
    const hooks = [
      'useOffline',
      'usePerformanceMonitor'
    ];
    
    for (const hook of hooks) {
      const hookPath = path.join(projectRoot, 'src', 'hooks', `${hook}.ts`);
      const exists = fs.existsSync(hookPath);
      this.addCheck(`Hook ${hook}`, exists, exists ? undefined : `Archivo no encontrado`);
    }
  }

  async checkUtils() {
    console.log(`${colors.blue}Verificando utilidades PWA...${colors.reset}`);
    
    const utils = [
      'cacheManager',
      'performance',
      'dataCompression'
    ];
    
    for (const util of utils) {
      const utilPath = path.join(projectRoot, 'src', 'utils', `${util}.ts`);
      const exists = fs.existsSync(utilPath);
      this.addCheck(`Utilidad ${util}`, exists, exists ? undefined : `Archivo no encontrado`);
    }
  }

  async checkDependencies() {
    console.log(`${colors.blue}Verificando dependencias PWA...${colors.reset}`);
    
    const packageJsonPath = path.join(projectRoot, 'package.json');
    
    try {
      const packageJson = JSON.parse(fs.readFileSync(packageJsonPath, 'utf8'));
      const dependencies = { ...packageJson.dependencies, ...packageJson.devDependencies };
      
      const requiredDeps = [
        'vite-plugin-pwa',
        'workbox-window',
        'web-vitals',
        'react-intersection-observer',
        'idb'
      ];
      
      for (const dep of requiredDeps) {
        const hasDep = dependencies[dep] !== undefined;
        this.addCheck(`Dependencia ${dep}`, hasDep, 
          hasDep ? undefined : `Falta dependencia ${dep}`);
      }
      
    } catch (error) {
      this.addCheck('Package.json válido', false, `Error leyendo package.json: ${error.message}`);
    }
  }

  async checkViteConfig() {
    console.log(`${colors.blue}Verificando configuración Vite...${colors.reset}`);
    
    const viteConfigPath = path.join(projectRoot, 'vite.config.ts');
    
    if (!fs.existsSync(viteConfigPath)) {
      this.addCheck('Vite config existe', false, 'vite.config.ts no encontrado');
      return;
    }

    try {
      const viteConfig = fs.readFileSync(viteConfigPath, 'utf8');
      
      const checks = [
        { name: 'PWA plugin configurado', pattern: /vite-plugin-pwa/ },
        { name: 'Compresión habilitada', pattern: /vite-plugin-compression/ },
        { name: 'Bundle analyzer', pattern: /rollup-plugin-visualizer/ },
        { name: 'Manual chunks', pattern: /manualChunks/ },
        { name: 'Minificación', pattern: /minify/ }
      ];
      
      for (const check of checks) {
        const hasFeature = check.pattern.test(viteConfig);
        this.addCheck(`Vite: ${check.name}`, hasFeature);
      }
      
    } catch (error) {
      this.addCheck('Vite config válido', false, `Error leyendo vite.config.ts: ${error.message}`);
    }
  }

  async checkPerformanceOptimizations() {
    console.log(`${colors.blue}Verificando optimizaciones de rendimiento...${colors.reset}`);
    
    // Verificar estructura de archivos optimizados
    const optimizations = [
      { name: 'Lazy loading disponible', path: 'src/components/LazyWrapper.tsx' },
      { name: 'Image optimization', path: 'src/components/OptimizedImage.tsx' },
      { name: 'Cache management', path: 'src/utils/cacheManager.ts' },
      { name: 'Performance monitoring', path: 'src/utils/performance.ts' },
      { name: 'Data compression', path: 'src/utils/dataCompression.ts' }
    ];
    
    for (const opt of optimizations) {
      const optPath = path.join(projectRoot, opt.path);
      const exists = fs.existsSync(optPath);
      this.addCheck(opt.name, exists);
    }
  }

  printSummary() {
    console.log(`\n${colors.blue}${colors.bold}=== Resumen de Verificación PWA ===${colors.reset}\n`);
    
    console.log(`${colors.green}✓ Pasaron: ${this.passed}${colors.reset}`);
    console.log(`${colors.red}✗ Fallaron: ${this.failed}${colors.reset}`);
    console.log(`${colors.yellow}⚠ Advertencias: ${this.warnings}${colors.reset}`);
    
    const total = this.passed + this.failed + this.warnings;
    const passRate = total > 0 ? ((this.passed / total) * 100).toFixed(1) : '0';
    
    console.log(`\n${colors.blue}Tasa de éxito: ${passRate}%${colors.reset}\n`);
    
    if (this.failed === 0) {
      console.log(`${colors.green}${colors.bold}🎉 ¡Implementación PWA completa!${colors.reset}\n`);
    } else {
      console.log(`${colors.yellow}${colors.bold}⚠️ Hay elementos que necesitan atención${colors.reset}\n`);
    }
    
    // Recomendaciones
    console.log(`${colors.blue}Recomendaciones:${colors.reset}`);
    console.log('1. Ejecutar: npm run build:pwa');
    console.log('2. Probar en: npm run pwa:preview');
    console.log('3. Auditoría: npm run test:pwa');
    console.log('4. Performance: npm run performance\n');
  }
}

// Ejecutar verificación
const checker = new PWAChecker();
checker.run().catch(console.error);