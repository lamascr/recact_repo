# 📋 Documentación de Testing - ValveInventoryMobile

## 🎯 Objetivos de Testing

La suite de testing de ValveInventoryMobile tiene como objetivos:

- **Garantizar la calidad**: Validar que la aplicación funciona correctamente en todas las plataformas
- **Prevenir regresiones**: Detectar errores introducidos por nuevos cambios
- **Optimizar performance**: Identificar problemas de rendimiento y memory leaks
- **Validar integraciones**: Verificar el correcto funcionamiento con Supabase y APIs externas
- **Asegurar conectividad**: Validar funcionamiento offline/online
- **Automatizar deployment**: Facilitar releases confiables con CI/CD

## 🏗️ Arquitectura de Testing

### Niveles de Testing

```
┌─────────────────────────────────────┐
│           E2E Testing               │ ← Test de flujos completos de usuario
├─────────────────────────────────────┤
│        Integration Testing          │ ← Test de integraciones y APIs
├─────────────────────────────────────┤
│         Performance Testing         │ ← Test de rendimiento y memoria
├─────────────────────────────────────┤
│         Network Testing             │ ← Test de conectividad
├─────────────────────────────────────┤
│          Unit Testing               │ ← Test de componentes individuales
└─────────────────────────────────────┘
```

### Filosofía de Testing

1. **Test Early, Test Often**: Tests ejecutados desde el desarrollo
2. **Testing Pyramid**: Más tests unitarios, menos E2E
3. **Shift-Left Testing**: Testing integrado en el desarrollo
4. **Continuous Testing**: Validación continua en CI/CD

## 🧪 Types de Testing

### 1. Unit Testing (Jest)

**Objetivo**: Validar componentes individuales en aislamiento

**Cobertura objetivo**: 90%+

**Ubicación**: `/tests/unit/`

**Ejemplos de casos de prueba**:
```typescript
// Componentes React
- LoginScreen: Validación de formularios, manejo de errores
- InventoryScreen: Renderizado de listas, filtros, búsqueda
- Components: Button, Input, Modal, etc.

// Hooks personalizados
- useAuth: Autenticación, manejo de tokens
- useValves: CRUD de válvulas, cache
- useNetworkStatus: Detección de conectividad

// Servicios
- supabaseService: Operaciones de base de datos
- offlineSync: Sincronización offline
- storageService: Gestión de archivos
```

**Comandos**:
```bash
npm run test:unit
npm run test:unit -- --coverage
npm run test:unit -- --watch
```

### 2. Integration Testing

**Objetivo**: Validar integraciones entre componentes y servicios externos

**Ubicación**: `/tests/integration/`

**Casos de prueba**:
```typescript
// Supabase Integration
- Database operations: CRUD de válvulas
- Authentication: Login, logout, token refresh
- Real-time subscriptions: Updates en tiempo real
- File storage: Upload, download de imágenes
- Edge functions: Barcode generation, QR codes

// Redux Integration
- Store actions: Dispatching y state updates
- Middleware: Persistencia, sincronización
- Selectors: Data transformation
```

**Comandos**:
```bash
npm run test:integration
npm run test:integration -- --testNamePattern="Supabase"
```

### 3. E2E Testing (Detox)

**Objetivo**: Validar flujos completos de usuario desde la perspectiva del usuario final

**Plataformas soportadas**: iOS y Android

**Ubicación**: `/tests/e2e/specs/`

**Flujos de prueba**:
```typescript
describe('User Journey', () => {
  test('Login → Browse Inventory → Add Valve → Logout')
  test('Search → Filter → Edit → Delete Valve')
  test('Scan Barcode → View Details → Generate Report')
  test('Offline Mode → Queue Operations → Sync on Reconnect')
})
```

**Comandos**:
```bash
# iOS
npm run test:e2e:ios

# Android
npm run test:e2e:android

# Ambos
npm run test:e2e
```

### 4. Performance Testing

**Objetivo**: Detectar problemas de rendimiento y memory leaks

**Ubicación**: `/tests/performance/`

**Métricas monitoreadas**:
```typescript
// Memory Usage
- Heap size growth
- Memory leaks detection
- Component unmounting cleanup
- Event listener cleanup

// Rendering Performance
- Component render time
- List virtualization effectiveness
- Animation frame rate
- Bundle size optimization

// API Performance
- Request response times
- Cache hit/miss ratios
- Network timeout handling
- Batch operation efficiency

// Startup Performance
- App launch time < 2s
- Login time < 1s
- Data load time < 500ms
```

**Comandos**:
```bash
npm run test:performance
npm run test:performance -- --memory-profiling
```

### 5. Network/Connectivity Testing

**Objetivo**: Validar funcionamiento en diferentes estados de conectividad

**Ubicación**: `/tests/network/`

**Escenarios de prueba**:
```typescript
describe('Network States', () => {
  test('Online to Offline transition')
  test('Offline to Online reconnection')
  test('Slow network optimization')
  test('Connection recovery with retry logic')
  test('Offline data caching')
  test('Background sync operations')
  test('Conflict resolution during sync')
})
```

**Comandos**:
```bash
npm run test:network
npm run test:network -- --connectivity-scenarios
```

## 🚀 Configuración y Setup

### Prerequisites

```bash
# Instalar dependencias del proyecto
npm install

# Instalar Detox CLI globalmente
npm install -g detox-cli

# Configurar entorno de testing
cp .env.example .env.test
```

### Variables de entorno necesarias

```bash
# .env.test
SUPABASE_URL=https://your-project.supabase.co
SUPABASE_ANON_KEY=your-anon-key
TEST_DATABASE_URL=your-test-db-url
```

### Configuración de dispositivos

#### Android
```bash
# Crear y configurar emulador
avdmanager create avd -n test_device -k "system-images;android-30;google_apis;x86_64"

# Iniciar emulador para E2E
emulator -avd test_device
```

#### iOS
```bash
# Instalar simuladores
xcodebuild -downloadPlatform iOS

# Crear simulador si es necesario
xcrun simctl create test_device "iPhone 14" iOS15.0
```

## 📊 Métricas y Reporting

### Cobertura de Código

**Objetivos**:
- Statements: 85%
- Branches: 85%
- Functions: 85%
- Lines: 85%

**Ubicación de reportes**:
- HTML: `test-results/coverage/lcov-report/index.html`
- JSON: `test-results/coverage/coverage-final.json`
- XML: `test-results/coverage/cobertura-coverage.xml`

### Test Reports

**JUnit XML**: Compatible con CI/CD systems
**HTML Reports**: Para análisis manual
**SonarQube**: Para métricas de calidad

### Performance Benchmarks

| Métrica | Objetivo | Umbral |
|---------|----------|--------|
| App Launch | < 2s | 3s |
| Login Time | < 1s | 2s |
| List Load | < 500ms | 1s |
| Search Response | < 200ms | 500ms |
| Memory Usage | < 50MB | 100MB |

## 🔧 CI/CD Integration

### GitHub Actions Pipeline

El pipeline automatizado incluye:

1. **Code Quality Check**
   - ESLint
   - TypeScript type checking
   - SonarQube analysis

2. **Unit Tests**
   - Jest execution
   - Coverage collection
   - Report generation

3. **Integration Tests**
   - Supabase integration
   - API testing
   - Database operations

4. **Performance Tests**
   - Memory leak detection
   - Performance benchmarking
   - Bundle analysis

5. **E2E Tests**
   - Android: Emulator testing
   - iOS: Simulator testing
   - Full user journeys

6. **Security Scan**
   - npm audit
   - Dependency vulnerabilities
   - Secrets detection

7. **Build & Deploy**
   - Android APK/AAB
   - iOS IPA
   - Firebase/App Store deployment

### Workflow

```yaml
name: Mobile CI/CD
on: [push, pull_request]

jobs:
  quality-check:
  unit-tests:
  integration-tests:
  performance-tests:
  e2e-android:
  e2e-ios:
  security-scan:
  build-and-deploy:
```

## 📝 Casos de Prueba Empresariales

### 1. Gestión de Inventario

```typescript
describe('Enterprise Inventory Management', () => {
  test('Should handle bulk valve operations', async () => {
    // Login with enterprise account
    await login('enterprise@test.com', 'password');
    
    // Import multiple valves from CSV
    await importValves('bulk-valves.csv');
    
    // Verify batch import success
    expect(await getValveCount()).toBeGreaterThan(1000);
    
    // Generate inventory report
    const report = await generateInventoryReport();
    expect(report.status).toBe('completed');
    
    // Export to ERP system
    await exportToERP(report.id);
  });
  
  test('Should handle stock alerts for critical inventory', async () => {
    const valve = await createTestValve({ stock: 5, minStock: 10 });
    
    // Simulate stock decrease
    await updateStock(valve.id, 3);
    
    // Verify alert is generated
    const alerts = await getStockAlerts();
    expect(alerts).toContainEqual(
      expect.objectContaining({
        valveId: valve.id,
        severity: 'critical'
      })
    );
  });
});
```

### 2. Multi-warehouse Operations

```typescript
describe('Multi-Warehouse Operations', () => {
  test('Should transfer inventory between warehouses', async () => {
    await login('warehouse.manager@test.com');
    
    // Select valve for transfer
    const valve = await getValve('valve-123');
    
    // Initiate transfer
    await initiateTransfer({
      valveId: valve.id,
      fromWarehouse: 'warehouse-a',
      toWarehouse: 'warehouse-b',
      quantity: 50
    });
    
    // Verify transfer status
    const transfer = await getTransferStatus();
    expect(transfer.status).toBe('in_transit');
    
    // Complete transfer
    await completeTransfer(transfer.id);
    
    // Verify stock updates
    const updatedValve = await getValve('valve-123');
    expect(updatedValve.stock).toBe(valve.stock - 50);
  });
});
```

### 3. Compliance and Audit

```typescript
describe('Compliance and Audit Trail', () => {
  test('Should maintain complete audit trail', async () => {
    await login('compliance.officer@test.com');
    
    // Perform multiple operations
    await createValve(testValve);
    await updateValve(testValve.id, { stock: 100 });
    await deleteValve(testValve.id);
    
    // Generate audit report
    const auditReport = await generateAuditReport();
    
    // Verify all operations are logged
    expect(auditReport.operations).toHaveLength(3);
    expect(auditReport.operations[0].action).toBe('CREATE_VALVE');
    expect(auditReport.operations[1].action).toBe('UPDATE_VALVE');
    expect(auditReport.operations[2].action).toBe('DELETE_VALVE');
    
    // Verify user and timestamp tracking
    expect(auditReport.operations[0].userId).toBe(currentUser.id);
    expect(auditReport.operations[0].timestamp).toBeDefined();
  });
  
  test('Should enforce data retention policies', async () => {
    // Set retention policy
    await setRetentionPolicy({
      table: 'valves',
      retentionPeriod: '7 years'
    });
    
    // Attempt to delete old data
    const oldValve = await createTestValve({ createdAt: '2016-01-01' });
    await deleteValve(oldValve.id);
    
    // Verify deletion is blocked
    const error = await deleteOldValve(oldValve.id);
    expect(error.message).toContain('Retention policy violation');
  });
});
```

### 4. Integration Testing

```typescript
describe('ERP Integration', () => {
  test('Should sync with Navision ERP', async () => {
    await login('erp.admin@test.com');
    
    // Sync inventory data
    const syncResult = await syncWithNavision();
    expect(syncResult.status).toBe('success');
    expect(syncResult.recordsSynced).toBeGreaterThan(0);
    
    // Verify bidirectionality
    const localValves = await getAllValves();
    const navisionData = await getNavisionData();
    
    expect(localValves).toEqual(navisionData);
  });
  
  test('Should handle ERP connection failures gracefully', async () => {
    // Simulate ERP system outage
    await mockERPConnectionFailure();
    
    // Operations should queue for later sync
    const result = await createValve(testValve);
    expect(result.status).toBe('queued_for_sync');
    
    // Restore connection and verify sync
    await restoreERPConnection();
    await processQueuedOperations();
    
    expect(await getSyncQueueLength()).toBe(0);
  });
});
```

## 🔍 Debugging y Troubleshooting

### Logs de Testing

```bash
# Ver logs detallados de Jest
npm run test:unit -- --verbose --logHeapUsage

# Ver logs de Detox
detox test --configuration android.emu.debug --loglevel trace

# Ver logs de emulador
adb logcat | grep -E "(ReactNativeJS|ReactNative)"
```

### Common Issues

#### Memory Leaks en Tests
```typescript
// Problema: Event listeners no se limpian
afterEach(() => {
  // Limpiar todos los listeners
  jest.clearAllMocks();
  cleanup();
});

// Problema: Timers pendientes
afterEach(() => {
  jest.clearAllTimers();
});
```

#### Flaky E2E Tests
```typescript
// Problema: Tests que fallan intermitentemente
beforeEach(async () => {
  // Esperar a que la app esté completamente cargada
  await waitFor(element(by.id('app-ready')))
    .toBeVisible()
    .withTimeout(10000);
});

// Usar waitFor en lugar de expect directas
await waitFor(element(by.id('loading-indicator')))
  .toBeNotVisible()
  .withTimeout(30000);
```

#### Network Timeouts
```typescript
// Aumentar timeout para operaciones de red
test('should handle slow network', async () => {
  jest.setTimeout(60000); // 1 minuto
  
  // Usar retry logic
  await retry(async () => {
    const result = await fetchData();
    expect(result).toBeDefined();
  }, 3);
});
```

## 📈 Continuous Improvement

### Métricas de Calidad

**Monitorear**:
- Test pass rate > 95%
- Code coverage > 85%
- Performance benchmarks
- User-reported bugs
- Test execution time

**Reviews Semanales**:
- Análisis de flakiness
- Review de nuevos test cases
- Optimización de performance
- Actualización de documentación

### Best Practices

1. **Test Independence**: Cada test debe ser independiente
2. **Descriptive Names**: Nombres claros que describen qué se prueba
3. **AAA Pattern**: Arrange, Act, Assert
4. **Mock External Dependencies**: Usar mocks para APIs externas
5. **Test Data Management**: Usar factories para crear datos de prueba
6. **Continuous Maintenance**: Mantener tests actualizados

## 📚 Recursos Adicionales

### Documentación
- [Jest Documentation](https://jestjs.io/docs)
- [Detox Documentation](https://wix.github.io/Detox/)
- [React Testing Library](https://testing-library.com/docs/react-native-testing-library/)
- [React Native Testing](https://react-native-community.github.io/testing/)

### Herramientas
- [MSW (Mock Service Worker)](https://mswjs.io/)
- [React Native Debugger](https://github.com/jhen0409/react-native-debugger)
- [Flipper](https://fbflipper.com/)

### Training
- **Testing Best Practices**: [Frontend Testing](https://frontendmasters.com/courses/testing-javascript/)
- **Detox Advanced**: [E2E Testing Guide](https://wix.github.io/Detox/introduction/device-configuration/)
- **Performance Testing**: [Web Performance Testing](https://web.dev/performance-reference/)