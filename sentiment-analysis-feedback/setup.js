#!/usr/bin/env node

/**
 * Script de instalación y configuración del Sistema de Análisis de Sentimientos
 * 
 * Este script automatiza la configuración inicial del sistema:
 * 1. Verifica dependencias
 * 2. Configura variables de entorno
 * 3. Aplica migraciones de base de datos
 * 4. Despliega Edge Functions
 * 5. Ejecuta pruebas de conectividad
 */

const fs = require('fs');
const path = require('path');
const { execSync } = require('child_process');

class SentimentAnalysisSetup {
  constructor() {
    this.projectRoot = process.cwd();
    this.envFile = path.join(this.projectRoot, '.env');
    this.configFile = path.join(this.projectRoot, 'supabase', 'config.toml');
  }

  log(message, type = 'info') {
    const colors = {
      info: '\x1b[36m',    // Cyan
      success: '\x1b[32m', // Green
      warning: '\x1b[33m', // Yellow
      error: '\x1b[31m',   // Red
      reset: '\x1b[0m'     // Reset
    };

    const prefix = {
      info: 'ℹ️  INFO:',
      success: '✅ SUCCESS:',
      warning: '⚠️  WARNING:',
      error: '❌ ERROR:'
    };

    console.log(`${colors[type]}${prefix[type]} ${message}${colors.reset}`);
  }

  async run() {
    this.log('Iniciando configuración del Sistema de Análisis de Sentimientos...');
    
    try {
      await this.checkPrerequisites();
      await this.setupEnvironment();
      await this.installDependencies();
      await this.setupSupabase();
      await this.deployEdgeFunctions();
      await this.runInitialTests();
      this.showCompletionMessage();
    } catch (error) {
      this.log(`Error durante la configuración: ${error.message}`, 'error');
      process.exit(1);
    }
  }

  async checkPrerequisites() {
    this.log('Verificando prerrequisitos...');
    
    // Verificar Node.js
    const nodeVersion = process.version;
    const majorVersion = parseInt(nodeVersion.slice(1).split('.')[0]);
    if (majorVersion < 18) {
      throw new Error(`Node.js 18+ requerido. Versión actual: ${nodeVersion}`);
    }
    this.log(`Node.js ${nodeVersion} ✓`);
    
    // Verificar npm
    try {
      execSync('npm --version', { stdio: 'ignore' });
      this.log('npm disponible ✓');
    } catch {
      throw new Error('npm no está disponible');
    }
    
    // Verificar Supabase CLI
    try {
      execSync('supabase --version', { stdio: 'ignore' });
      this.log('Supabase CLI disponible ✓');
    } catch {
      throw new Error('Supabase CLI no está instalado. Instalar con: npm install -g supabase');
    }
  }

  async setupEnvironment() {
    this.log('Configurando variables de entorno...');
    
    if (fs.existsSync(this.envFile)) {
      this.log('Archivo .env ya existe', 'warning');
      return;
    }
    
    const envTemplate = `# Sistema de Análisis de Sentimientos
# Copiar de .env.example y completar con valores reales

# Supabase Configuration
VITE_SUPABASE_URL=https://your-project-id.supabase.co
VITE_SUPABASE_ANON_KEY=your_anon_key_here
VITE_SUPABASE_SERVICE_ROLE_KEY=your_service_role_key_here

# Application Settings
VITE_APP_NAME=SentimentAI Pro
VITE_APP_VERSION=1.0.0
VITE_ENVIRONMENT=development

# Feature Flags
VITE_ENABLE_BATCH_ANALYSIS=true
VITE_ENABLE_ALERTS=true
VITE_ENABLE_TRENDS=true

# Performance Settings
VITE_CACHE_SIZE=1000
VITE_RATE_LIMIT_REQUESTS=100
VITE_RATE_LIMIT_WINDOW=60000
`;

    fs.writeFileSync(this.envFile, envTemplate);
    this.log('Archivo .env creado. Por favor editar con tus credenciales.', 'warning');
  }

  async installDependencies() {
    this.log('Instalando dependencias...');
    
    try {
      execSync('npm install', { stdio: 'inherit' });
      this.log('Dependencias instaladas correctamente', 'success');
    } catch (error) {
      throw new Error('Error instalando dependencias');
    }
  }

  async setupSupabase() {
    this.log('Configurando Supabase...');
    
    // Verificar si Supabase está inicializado
    const configExists = fs.existsSync(this.configFile);
    if (!configExists) {
      this.log('Inicializando Supabase...');
      try {
        execSync('supabase init', { stdio: 'inherit' });
      } catch (error) {
        throw new Error('Error inicializando Supabase');
      }
    }
    
    // Aplicar migraciones
    this.log('Aplicando migraciones de base de datos...');
    try {
      execSync('supabase db push', { stdio: 'inherit' });
      this.log('Migraciones aplicadas correctamente', 'success');
    } catch (error) {
      this.log('Error aplicando migraciones. Verificar configuración de Supabase.', 'warning');
    }
  }

  async deployEdgeFunctions() {
    this.log('Desplegando Edge Functions...');
    
    const functions = [
      'sentiment-analyzer',
      'batch-sentiment-analyzer', 
      'alert-manager',
      'dashboard-stats'
    ];
    
    for (const func of functions) {
      try {
        this.log(`Desplegando ${func}...`);
        execSync(`supabase functions deploy ${func}`, { stdio: 'inherit' });
        this.log(`${func} desplegado correctamente`, 'success');
      } catch (error) {
        this.log(`Error desplegando ${func}. Verificar configuración.`, 'warning');
      }
    }
  }

  async runInitialTests() {
    this.log('Ejecutando pruebas iniciales...');
    
    try {
      // Prueba de compilación
      execSync('npm run build --silent', { stdio: 'inherit' });
      this.log('Compilación exitosa', 'success');
      
      // Prueba de lint
      execSync('npm run lint --silent', { stdio: 'inherit' });
      this.log('Linting pasado', 'success');
      
    } catch (error) {
      this.log('Algunas pruebas fallaron. Revisar configuración.', 'warning');
    }
  }

  showCompletionMessage() {
    console.log('\n' + '='.repeat(60));
    this.log('🎉 Configuración completada exitosamente!', 'success');
    console.log('='.repeat(60));
    
    console.log('\n📋 Próximos pasos:');
    console.log('1. Editar archivo .env con tus credenciales de Supabase');
    console.log('2. Ejecutar: npm run dev');
    console.log('3. Abrir http://localhost:3000 en el navegador');
    
    console.log('\n🛠️ Comandos útiles:');
    console.log('• npm run dev          - Iniciar servidor de desarrollo');
    console.log('• npm run build        - Construir para producción');
    console.log('• npm test             - Ejecutar pruebas');
    console.log('• supabase functions logs - Ver logs de Edge Functions');
    
    console.log('\n📚 Documentación:');
    console.log('• Guía completa: IMPLEMENTATION_GUIDE.md');
    console.log('• API Reference: ./docs/api-reference.md');
    
    console.log('\n🐛 Problemas:');
    console.log('• Verificar variables de entorno en .env');
    console.log('• Revisar logs: supabase functions logs');
    console.log('• Documentación: ./IMPLEMENTATION_GUIDE.md');
    
    console.log('\n' + '='.repeat(60) + '\n');
  }
}

// Ejecutar si es llamado directamente
if (require.main === module) {
  const setup = new SentimentAnalysisSetup();
  setup.run().catch(error => {
    console.error('Error fatal:', error.message);
    process.exit(1);
  });
}

module.exports = SentimentAnalysisSetup;