#!/usr/bin/env node

/**
 * Script de optimización de imágenes para PWA
 * Optimiza y convierte imágenes a formatos modernos (WebP, AVIF)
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

class ImageOptimizer {
  constructor() {
    this.processed = 0;
    this.errors = 0;
    this.supportedFormats = ['.png', '.jpg', '.jpeg', '.webp', '.avif'];
  }

  async run() {
    console.log(`${colors.blue}${colors.bold}=== Optimizador de Imágenes PWA ===${colors.reset}\n`);
    
    await this.optimizeIcons();
    await this.generateResponsiveImages();
    await this.createImageManifest();
    
    this.printSummary();
  }

  async optimizeIcons() {
    console.log(`${colors.blue}Optimizando iconos PWA...${colors.reset}`);
    
    const iconsDir = path.join(projectRoot, 'public', 'icons');
    
    if (!fs.existsSync(iconsDir)) {
      console.log(`${colors.yellow}Directorio de iconos no encontrado${colors.reset}`);
      return;
    }
    
    const iconFiles = fs.readdirSync(iconsDir)
      .filter(file => this.supportedFormats.includes(path.extname(file).toLowerCase()));
    
    console.log(`Encontrados ${iconFiles.length} archivos de iconos\n`);
    
    for (const file of iconFiles) {
      await this.optimizeImage(path.join(iconsDir, file));
    }
  }

  async generateResponsiveImages() {
    console.log(`${colors.blue}Generando imágenes responsivas...${colors.reset}`);
    
    // Esta es una implementación básica
    // En un entorno real, usarías sharp o imagemin
    const sizes = [400, 800, 1200, 1600];
    
    console.log(`${colors.yellow}Nota: Implementación básica - usar herramientas como Sharp en producción${colors.reset}`);
    
    // Crear estructura de directorios para imágenes responsivas
    const responsiveDir = path.join(projectRoot, 'public', 'images', 'responsive');
    this.ensureDir(responsiveDir);
    
    // Crear archivos de ejemplo (en implementación real procesarías las imágenes)
    for (const size of sizes) {
      const placeholderPath = path.join(responsiveDir, `placeholder-${size}w.webp`);
      if (!fs.existsSync(placeholderPath)) {
        fs.writeFileSync(placeholderPath, `# Placeholder for ${size}w image`);
        console.log(`${colors.green}✓${colors.reset} Creado placeholder ${size}w`);
      }
    }
  }

  async createImageManifest() {
    console.log(`${colors.blue}Creando manifest de imágenes...${colors.reset}`);
    
    const manifest = {
      version: '1.0',
      generated: new Date().toISOString(),
      formats: {
        original: 'PNG/JPEG',
        optimized: ['WebP', 'AVIF'],
        thumbnails: ['72x72', '96x96', '128x128', '144x144', '152x152', '192x192', '384x384', '512x512']
      },
      pwa: {
        icons: {
          '72x72': '/icons/icon-72x72.png',
          '96x96': '/icons/icon-96x96.png',
          '128x128': '/icons/icon-128x128.png',
          '144x144': '/icons/icon-144x144.png',
          '152x152': '/icons/icon-152x152.png',
          '192x192': '/icons/icon-192x192.png',
          '384x384': '/icons/icon-384x384.png',
          '512x512': '/icons/icon-512x512.png'
        },
        shortcuts: {
          dashboard: '/icons/dashboard-shortcut.png',
          inventory: '/icons/inventory-shortcut.png',
          reports: '/icons/reports-shortcut.png',
          alerts: '/icons/alerts-shortcut.png'
        }
      }
    };
    
    const manifestPath = path.join(projectRoot, 'public', 'images-manifest.json');
    fs.writeFileSync(manifestPath, JSON.stringify(manifest, null, 2));
    
    console.log(`${colors.green}✓${colors.reset} Manifest de imágenes creado: ${manifestPath}\n`);
  }

  async optimizeImage(filePath) {
    try {
      const stats = fs.statSync(filePath);
      const fileName = path.basename(filePath);
      const ext = path.extname(filePath);
      
      console.log(`${colors.yellow}Procesando:${colors.reset} ${fileName} (${this.formatBytes(stats.size)})`);
      
      // Simulación de optimización
      // En implementación real usarías bibliotecas como sharp o imagemin
      await this.simulateOptimization(filePath);
      
      this.processed++;
      
    } catch (error) {
      console.log(`${colors.red}Error procesando ${filePath}:${colors.reset} ${error.message}`);
      this.errors++;
    }
  }

  async simulateOptimization(filePath) {
    // Simulación de tiempo de procesamiento
    await new Promise(resolve => setTimeout(resolve, 100));
    
    const optimizedPath = filePath.replace(path.extname(filePath), '-optimized' + path.extname(filePath));
    
    // En implementación real, aquí optimizarías la imagen
    console.log(`${colors.green}✓${colors.reset} Optimización simulada para ${path.basename(filePath)}`);
  }

  ensureDir(dirPath) {
    if (!fs.existsSync(dirPath)) {
      fs.mkdirSync(dirPath, { recursive: true });
    }
  }

  formatBytes(bytes) {
    if (bytes === 0) return '0 Bytes';
    const k = 1024;
    const sizes = ['Bytes', 'KB', 'MB', 'GB'];
    const i = Math.floor(Math.log(bytes) / Math.log(k));
    return parseFloat((bytes / Math.pow(k, i)).toFixed(2)) + ' ' + sizes[i];
  }

  printSummary() {
    console.log(`\n${colors.blue}${colors.bold}=== Resumen de Optimización ===${colors.reset}\n`);
    
    console.log(`${colors.green}✓ Procesadas: ${this.processed}${colors.reset}`);
    console.log(`${colors.red}✗ Errores: ${this.errors}${colors.reset}`);
    
    console.log(`\n${colors.blue}Recomendaciones para producción:${colors.reset}`);
    console.log('1. Usar Sharp para optimización real de imágenes');
    console.log('2. Implementar lazy loading con Intersection Observer');
    console.log('3. Configurar CDN para delivery óptimo');
    console.log('4. Usar formatos modernos (WebP, AVIF) cuando sea posible\n');
  }
}

// Ejecutar optimización
const optimizer = new ImageOptimizer();
optimizer.run().catch(console.error);