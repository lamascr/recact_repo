# Suite de Testing - ValveInventoryMobile

## 📋 Descripción

Suite completa de testing para la aplicación móvil ValveInventoryMobile, que incluye testing automatizado, unitario, de integración, performance y conectividad.

## 🏗️ Estructura de Testing

```
tests/
├── e2e/                    # Testing E2E con Detox
│   ├── config/            # Configuraciones de Detox
│   ├── fixtures/          # Datos de prueba
│   ├── specs/             # Especificaciones de testing E2E
│   └── utils/             # Utilidades E2E
├── unit/                   # Testing Unitario con Jest
│   ├── components/        # Tests de componentes
│   ├── hooks/            # Tests de hooks personalizados
│   ├── services/         # Tests de servicios
│   ├── store/            # Tests de Redux store
│   ├── utils/            # Tests de utilidades
│   └── __mocks__/        # Mocks para tests
├── integration/           # Testing de Integración
│   ├── supabase/         # Tests de integración Supabase
│   ├── navigation/       # Tests de navegación
│   ├── auth/            # Tests de autenticación
│   └── api/             # Tests de APIs
├── performance/          # Testing de Performance
│   ├── memory-leaks/    # Tests de memory leaks
│   ├── performance/     # Tests de rendimiento
│   └── profiling/       # Herramientas de profiling
├── network/              # Testing de Conectividad
│   ├── offline/         # Tests offline
│   ├── online/          # Tests online
│   └── sync/            # Tests de sincronización
└── ci-cd/               # Configuración CI/CD
    ├── github-actions/  # GitHub Actions
    └── scripts/         # Scripts de automatización
```

## 🎯 Objetivos de Testing

- **Testing Automatizado E2E**: Validación completa de flujos de usuario
- **Testing Unitario**: Cobertura del 90%+ del código
- **Testing de Integración**: Validación de integraciones con Supabase
- **Testing de Performance**: Detección de memory leaks y optimizaciones
- **Testing de Conectividad**: Validación de funcionamiento offline/online
- **CI/CD Automático**: Deployment automatizado con validaciones

## 🚀 Comandos de Testing

```bash
# Testing Unitario
npm run test:unit

# Testing E2E
npm run test:e2e:android
npm run test:e2e:ios

# Testing de Integración
npm run test:integration

# Testing de Performance
npm run test:performance

# Testing de Conectividad
npm run test:network

# Testing Completo
npm run test:all

# Cobertura de Tests
npm run test:coverage
```

## 📊 Métricas de Calidad

- **Cobertura**: Mínimo 90%
- **Tests E2E**: Validación de todos los flujos críticos
- **Performance**: Tiempo de respuesta < 3s
- **Memory Leaks**: Cero leaks detectados
- **Conectividad**: Funcionamiento offline completo

## 🔧 Configuración

Ver archivos de configuración específicos en cada directorio:
- `jest.config.js` - Configuración Jest
- `detox.config.js` - Configuración Detox
- `.github/workflows/` - Pipeline CI/CD