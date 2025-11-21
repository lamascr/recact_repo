/* eslint-disable no-undef */

// Importar configuración de Detox
const config = require('../config/detox.config.js');

describe('ValveInventoryMobile E2E Tests', () => {
  beforeAll(async () => {
    // Inicializar la aplicación antes de todos los tests
    await device.launchApp({
      newInstance: true,
      permissions: { notifications: 'YES', camera: 'YES' },
    });
  });

  beforeEach(async () => {
    // Reiniciar la aplicación antes de cada test
    await device.reloadReactNative();
    await waitFor(element(by.id('app-ready'))).toBeVisible().withTimeout(10000);
  });

  afterAll(async () => {
    // Limpiar después de todos los tests
    await device.terminateApp();
  });

  describe('Authentication Flow', () => {
    test('should display login screen on app launch', async () => {
      await expect(element(by.id('login-container'))).toBeVisible();
      await expect(element(by.id('email-input'))).toBeVisible();
      await expect(element(by.id('password-input'))).toBeVisible();
      await expect(element(by.id('login-button'))).toBeVisible();
    });

    test('should show validation errors for empty fields', async () => {
      const loginButton = element(by.id('login-button'));
      
      await loginButton.tap();
      
      await waitFor(element(by.text('Email y contraseña son requeridos')))
        .toBeVisible()
        .withTimeout(5000);
    });

    test('should show validation error for invalid email format', async () => {
      const emailInput = element(by.id('email-input'));
      const passwordInput = element(by.id('password-input'));
      const loginButton = element(by.id('login-button'));
      
      await emailInput.typeText('invalid-email');
      await passwordInput.typeText('password123');
      await loginButton.tap();
      
      await waitFor(element(by.text('Formato de email inválido')))
        .toBeVisible()
        .withTimeout(5000);
    });

    test('should successfully login with valid credentials', async () => {
      const emailInput = element(by.id('email-input'));
      const passwordInput = element(by.id('password-input'));
      const loginButton = element(by.id('login-button'));
      
      await emailInput.typeText('admin@test.com');
      await passwordInput.typeText('password123');
      await loginButton.tap();
      
      // Verificar que llegamos al dashboard
      await waitFor(element(by.id('dashboard-screen')))
        .toBeVisible()
        .withTimeout(15000);
      
      await expect(element(by.id('welcome-message'))).toBeVisible();
    });

    test('should show error for invalid credentials', async () => {
      const emailInput = element(by.id('email-input'));
      const passwordInput = element(by.id('password-input'));
      const loginButton = element(by.id('login-button'));
      
      await emailInput.typeText('invalid@test.com');
      await passwordInput.typeText('wrongpassword');
      await loginButton.tap();
      
      await waitFor(element(by.text('Credenciales inválidas')))
        .toBeVisible()
        .withTimeout(10000);
    });

    test('should toggle password visibility', async () => {
      const passwordInput = element(by.id('password-input'));
      const toggleButton = element(by.id('toggle-password-visibility'));
      
      await passwordInput.typeText('password123');
      
      // Password debería estar oculto inicialmente
      await expect(passwordInput).toHaveProp('secureTextEntry', true);
      
      // Togle para mostrar
      await toggleButton.tap();
      await expect(passwordInput).toHaveProp('secureTextEntry', false);
      
      // Toggle para ocultar de nuevo
      await toggleButton.tap();
      await expect(passwordInput).toHaveProp('secureTextEntry', true);
    });

    test('should logout successfully', async () => {
      // Primero hacer login
      await helperMethods.login();
      
      // Ir a perfil
      await helperMethods.navigateTo('settings');
      
      // Hacer logout
      const logoutButton = element(by.id('logout-button'));
      await logoutButton.tap();
      
      // Verificar que regresamos al login
      await waitFor(element(by.id('login-screen')))
        .toBeVisible()
        .withTimeout(10000);
      
      await expect(element(by.id('email-input'))).toBeVisible();
    });
  });

  describe('Navigation Flow', () => {
    beforeEach(async () => {
      await helperMethods.login();
    });

    test('should navigate between tabs correctly', async () => {
      // Verificar que estamos en home inicialmente
      await expect(element(by.id('home-tab-active'))).toBeVisible();
      
      // Navegar a inventario
      await element(by.id('inventory-tab')).tap();
      await expect(element(by.id('inventory-screen'))).toBeVisible();
      
      // Navegar a scanner
      await element(by.id('scanner-tab')).tap();
      await expect(element(by.id('scanner-screen'))).toBeVisible();
      
      // Navegar a reportes
      await element(by.id('reports-tab')).tap();
      await expect(element(by.id('reports-screen'))).toBeVisible();
      
      // Navegar a configuraciones
      await element(by.id('settings-tab')).tap();
      await expect(element(by.id('settings-screen'))).toBeVisible();
    });

    test('should show active tab indicator', async () => {
      const inventoryTab = element(by.id('inventory-tab'));
      
      await inventoryTab.tap();
      
      // Verificar que el tab activo está resaltado
      await expect(element(by.id('inventory-tab-active'))).toBeVisible();
      await expect(element(by.id('home-tab-active'))).toBeNotVisible();
    });

    test('should handle back button navigation', async () => {
      await helperMethods.navigateTo('inventory');
      
      const addButton = element(by.id('add-valve-button'));
      await addButton.tap();
      
      // Verificar que estamos en la pantalla de agregar válvula
      await expect(element(by.id('add-valve-screen'))).toBeVisible();
      
      // Usar botón de regresar
      const backButton = element(by.id('back-button'));
      await backButton.tap();
      
      // Verificar que regresamos al inventario
      await expect(element(by.id('inventory-screen'))).toBeVisible();
    });

    test('should handle drawer navigation', async () => {
      const menuButton = element(by.id('menu-button'));
      await menuButton.tap();
      
      // Verificar que el drawer se abre
      await expect(element(by.id('drawer-menu'))).toBeVisible();
      
      // Seleccionar una opción del drawer
      await element(by.id('drawer-analytics')).tap();
      
      // Verificar navegación
      await expect(element(by.id('analytics-screen'))).toBeVisible();
    });
  });

  describe('Inventory Management', () => {
    beforeEach(async () => {
      await helperMethods.login();
      await helperMethods.navigateTo('inventory');
    });

    test('should display valves list', async () => {
      // Verificar que la lista de válvulas es visible
      await expect(element(by.id('valves-list'))).toBeVisible();
      
      // Verificar que hay válvulas en la lista
      await waitFor(element(by.id('valve-item-1')))
        .toBeVisible()
        .withTimeout(10000);
    });

    test('should search for valves', async () => {
      const searchInput = element(by.id('search-input'));
      
      await searchInput.typeText('valvula');
      
      // Verificar que los resultados se filtran
      await waitFor(element(by.id('valve-search-results')))
        .toBeVisible()
        .withTimeout(5000);
    });

    test('should apply filters', async () => {
      const filterButton = element(by.id('filter-button'));
      await filterButton.tap();
      
      // Verificar que se abre el modal de filtros
      await expect(element(by.id('filter-modal'))).toBeVisible();
      
      // Aplicar filtro por tipo
      await element(by.id('filter-type-ball')).tap();
      await element(by.id('apply-filters-button')).tap();
      
      // Verificar que se aplicaron los filtros
      await expect(element(by.id('filter-applied-badge'))).toBeVisible();
    });

    test('should add new valve', async () => {
      const addButton = element(by.id('add-valve-button'));
      await addButton.tap();
      
      // Verificar que estamos en la pantalla de agregar
      await expect(element(by.id('add-valve-screen'))).toBeVisible();
      
      // Llenar el formulario
      await element(by.id('valve-name-input')).typeText('Test Valve E2E');
      await element(by.id('valve-type-input')).typeText('Ball');
      await element(by.id('valve-stock-input')).typeText('10');
      await element(by.id('valve-location-input')).typeText('Warehouse A');
      
      // Guardar
      await element(by.id('save-valve-button')).tap();
      
      // Verificar que regresamos a la lista
      await waitFor(element(by.id('inventory-screen')))
        .toBeVisible()
        .withTimeout(5000);
      
      // Verificar que la nueva válvula aparece
      await expect(element(by.text('Test Valve E2E'))).toBeVisible();
    });

    test('should edit existing valve', async () => {
      const valveItem = element(by.id('valve-item-1'));
      await valveItem.tap();
      
      // Verificar que estamos en detalles de la válvula
      await expect(element(by.id('valve-details-screen'))).toBeVisible();
      
      // Hacer tap en editar
      const editButton = element(by.id('edit-valve-button'));
      await editButton.tap();
      
      // Verificar que estamos en modo edición
      await expect(element(by.id('edit-valve-screen'))).toBeVisible();
      
      // Modificar datos
      await element(by.id('valve-stock-input')).clearText();
      await element(by.id('valve-stock-input')).typeText('15');
      
      // Guardar cambios
      await element(by.id('save-changes-button')).tap();
      
      // Verificar que regresamos a detalles
      await expect(element(by.id('valve-details-screen'))).toBeVisible();
    });

    test('should delete valve', async () => {
      const valveItem = element(by.id('valve-item-1'));
      await valveItem.tap();
      
      // Hacer tap en menú de opciones
      const optionsButton = element(by.id('options-button'));
      await optionsButton.tap();
      
      // Seleccionar eliminar
      await element(by.id('delete-valve-option')).tap();
      
      // Confirmar eliminación
      await element(by.id('confirm-delete-button')).tap();
      
      // Verificar que regresamos a la lista
      await expect(element(by.id('inventory-screen'))).toBeVisible();
    });

    test('should swipe to refresh', async () => {
      const listView = element(by.id('valves-list'));
      
      // Realizar pull-to-refresh
      await listView.swipe('down', 'fast', 1);
      
      // Verificar que se muestra el indicador de refresh
      await expect(element(by.id('refresh-indicator'))).toBeVisible();
      
      // Esperar a que termine el refresh
      await waitFor(element(by.id('refresh-indicator')))
        .toBeNotVisible()
        .withTimeout(10000);
    });
  });

  describe('Barcode Scanner', () => {
    beforeEach(async () => {
      await helperMethods.login();
    });

    test('should open scanner from inventory', async () => {
      await helperMethods.navigateTo('inventory');
      
      const scannerButton = element(by.id('scanner-button'));
      await scannerButton.tap();
      
      // Verificar que se abre la cámara
      await expect(element(by.id('scanner-screen'))).toBeVisible();
      await expect(element(by.id('camera-view'))).toBeVisible();
    });

    test('should scan barcode successfully', async () => {
      await helperMethods.navigateTo('inventory');
      
      const scannerButton = element(by.id('scanner-button'));
      await scannerButton.tap();
      
      // En un entorno real, aquí escanearíamos un código de barras
      // Para los tests, simulamos un código escaneado
      await element(by.id('simulate-scan-button')).tap();
      
      // Verificar que se muestra el resultado
      await waitFor(element(by.id('scan-result-modal')))
        .toBeVisible()
        .withTimeout(5000);
    });

    test('should handle scan error', async () => {
      await helperMethods.navigateTo('inventory');
      
      const scannerButton = element(by.id('scanner-button'));
      await scannerButton.tap();
      
      // Simular error de escaneo
      await element(by.id('simulate-scan-error')).tap();
      
      // Verificar que se muestra el error
      await expect(element(by.text('Error al escanear código'))).toBeVisible();
    });
  });

  describe('Reports Generation', () => {
    beforeEach(async () => {
      await helperMethods.login();
      await helperMethods.navigateTo('reports');
    });

    test('should display reports screen', async () => {
      await expect(element(by.id('reports-screen'))).toBeVisible();
      await expect(element(by.id('report-types-list'))).toBeVisible();
    });

    test('should generate inventory report', async () => {
      const inventoryReportButton = element(by.id('inventory-report-button'));
      await inventoryReportButton.tap();
      
      // Verificar que se muestra el formulario de reporte
      await expect(element(by.id('report-form-screen'))).toBeVisible();
      
      // Seleccionar fecha
      await element(by.id('date-from-input')).tap();
      await element(by.text('2023-01-01')).tap();
      await element(by.id('date-to-input')).tap();
      await element(by.text('2023-12-31')).tap();
      
      // Generar reporte
      await element(by.id('generate-report-button')).tap();
      
      // Verificar que se muestra el indicador de generación
      await expect(element(by.id('report-generating-indicator'))).toBeVisible();
      
      // Esperar a que termine
      await waitFor(element(by.id('report-generated-success')))
        .toBeVisible()
        .withTimeout(30000);
    });

    test('should export report to PDF', async () => {
      const generatedReport = element(by.id('generated-report-item'));
      await generatedReport.tap();
      
      // Hacer tap en exportar
      const exportButton = element(by.id('export-pdf-button'));
      await exportButton.tap();
      
      // Verificar que se inicia la exportación
      await expect(element(by.id('export-progress-indicator'))).toBeVisible();
      
      // Esperar a que termine
      await waitFor(element(by.text('Reporte exportado exitosamente')))
        .toBeVisible()
        .withTimeout(30000);
    });
  });

  describe('Settings & Configuration', () => {
    beforeEach(async () => {
      await helperMethods.login();
    });

    test('should display settings screen', async () => {
      await helperMethods.navigateTo('settings');
      
      await expect(element(by.id('settings-screen'))).toBeVisible();
      await expect(element(by.id('user-profile-section'))).toBeVisible();
      await expect(element(by.id('app-settings-section'))).toBeVisible();
      await expect(element(by.id('sync-settings-section'))).toBeVisible();
    });

    test('should update user profile', async () => {
      await helperMethods.navigateTo('settings');
      
      const editProfileButton = element(by.id('edit-profile-button'));
      await editProfileButton.tap();
      
      // Verificar que se abre el modal de edición
      await expect(element(by.id('edit-profile-modal'))).toBeVisible();
      
      // Actualizar nombre
      await element(by.id('full-name-input')).clearText();
      await element(by.id('full-name-input')).typeText('Test User Updated');
      
      // Guardar cambios
      await element(by.id('save-profile-button')).tap();
      
      // Verificar actualización exitosa
      await expect(element(by.text('Perfil actualizado exitosamente'))).toBeVisible();
    });

    test('should configure sync settings', async () => {
      await helperMethods.navigateTo('settings');
      
      const syncSettingsButton = element(by.id('sync-settings-button'));
      await syncSettingsButton.tap();
      
      // Verificar que se abre la configuración de sync
      await expect(element(by.id('sync-settings-screen'))).toBeVisible();
      
      // Configurar auto-sync
      const autoSyncToggle = element(by.id('auto-sync-toggle'));
      await autoSyncToggle.tap();
      
      // Configurar intervalo de sync
      const syncIntervalPicker = element(by.id('sync-interval-picker'));
      await syncIntervalPicker.tap();
      await element(by.text('30 minutos')).tap();
      
      // Guardar configuración
      await element(by.id('save-sync-settings-button')).tap();
      
      await expect(element(by.text('Configuración guardada'))).toBeVisible();
    });

    test('should handle logout from settings', async () => {
      await helperMethods.navigateTo('settings');
      
      const logoutButton = element(by.id('logout-button'));
      await logoutButton.tap();
      
      // Confirmar logout
      await element(by.id('confirm-logout-button')).tap();
      
      // Verificar que regresamos al login
      await waitFor(element(by.id('login-screen')))
        .toBeVisible()
        .withTimeout(10000);
    });
  });

  describe('Offline Functionality', () => {
    beforeEach(async () => {
      await helperMethods.login();
    });

    test('should show offline indicator when not connected', async () => {
      // Simular pérdida de conexión
      await device.setNetworkConnection(0); // Sin conexión
      
      // Verificar que se muestra el indicador offline
      await expect(element(by.id('offline-indicator'))).toBeVisible();
      
      // Verificar mensaje offline
      await expect(element(by.text('Sin conexión a internet'))).toBeVisible();
    });

    test('should cache data for offline access', async () => {
      // Asegurar que estamos online
      await device.setNetworkConnection(1); // WiFi
      
      // Ir a inventario y cargar datos
      await helperMethods.navigateTo('inventory');
      await waitFor(element(by.id('valve-item-1'))).toBeVisible().withTimeout(10000);
      
      // Simular pérdida de conexión
      await device.setNetworkConnection(0);
      
      // Verificar que aún se puede ver la lista cached
      await expect(element(by.id('valves-list'))).toBeVisible();
      await expect(element(by.text('Datos en caché disponibles'))).toBeVisible();
    });

    test('should queue operations when offline', async () => {
      await helperMethods.navigateTo('inventory');
      
      // Simular offline
      await device.setNetworkConnection(0);
      
      // Intentar agregar válvula
      const addButton = element(by.id('add-valve-button'));
      await addButton.tap();
      
      await element(by.id('valve-name-input')).typeText('Offline Valve');
      await element(by.id('valve-type-input')).typeText('Ball');
      await element(by.id('save-valve-button')).tap();
      
      // Verificar que se muestra mensaje de queue
      await expect(element(by.text('Operación guardada para sincronizar cuando haya conexión'))).toBeVisible();
      
      // Verificar que el sync queue tiene elementos
      await helperMethods.navigateTo('settings');
      await expect(element(by.text('1 operación pendiente de sincronizar'))).toBeVisible();
    });

    test('should sync when connection restored', async () => {
      await helperMethods.navigateTo('inventory');
      
      // Simular offline y agregar operación
      await device.setNetworkConnection(0);
      
      const addButton = element(by.id('add-valve-button'));
      await addButton.tap();
      
      await element(by.id('valve-name-input')).typeText('Queued Valve');
      await element(by.id('save-valve-button')).tap();
      
      // Restaurar conexión
      await device.setNetworkConnection(1); // WiFi
      
      // Verificar que se muestra indicador de sync
      await expect(element(by.id('sync-indicator'))).toBeVisible();
      await expect(element(by.text('Sincronizando datos...'))).toBeVisible();
      
      // Esperar a que termine el sync
      await waitFor(element(by.text('Sincronización completada')))
        .toBeVisible()
        .withTimeout(30000);
    });
  });

  describe('Performance & Memory', () => {
    beforeEach(async () => {
      await helperMethods.login();
    });

    test('should handle large datasets smoothly', async () => {
      await helperMethods.navigateTo('inventory');
      
      // Verificar que la lista se renderiza correctamente
      await waitFor(element(by.id('valves-list')))
        .toBeVisible()
        .withTimeout(10000);
      
      // Hacer scroll para verificar virtual scrolling
      const listView = element(by.id('valves-list'));
      
      for (let i = 0; i < 10; i++) {
        await listView.swipe('up', 'fast', 0.5);
        await listView.swipe('down', 'fast', 0.5);
      }
      
      // Verificar que la app sigue respondiendo
      const addButton = element(by.id('add-valve-button'));
      await addButton.tap();
      await expect(element(by.id('add-valve-screen'))).toBeVisible();
    });

    test('should handle memory pressure gracefully', async () => {
      await helperMethods.navigateTo('inventory');
      
      // Simular presión de memoria (solo en test)
      await device.sendToHome();
      await device.launchApp(); // Reiniciar app
      
      // Verificar que la app se recupera correctamente
      await waitFor(element(by.id('dashboard-screen')))
        .toBeVisible()
        .withTimeout(15000);
    });
  });

  describe('Accessibility', () => {
    beforeEach(async () => {
      await helperMethods.login();
    });

    test('should support voice search', async () => {
      await helperMethods.navigateTo('inventory');
      
      const voiceSearchButton = element(by.id('voice-search-button'));
      await voiceSearchButton.tap();
      
      // Verificar que se activa la búsqueda por voz
      await expect(element(by.text('Escuchando...'))).toBeVisible();
      
      // En test, simulamos resultado de voz
      await element(by.id('simulate-voice-result')).tap();
      
      // Verificar que se aplica la búsqueda
      await expect(element(by.text('Buscando: valvula'))).toBeVisible();
    });

    test('should support screen reader', async () => {
      // Verificar elementos con labels de accesibilidad
      const emailInput = element(by.id('email-input'));
      const passwordInput = element(by.id('password-input'));
      const loginButton = element(by.id('login-button'));
      
      await expect(emailInput).toHaveProp('accessibilityLabel', 'Email');
      await expect(passwordInput).toHaveProp('accessibilityLabel', 'Contraseña');
      await expect(loginButton).toHaveProp('accessibilityLabel', 'Iniciar Sesión');
    });

    test('should support keyboard navigation', async () => {
      // Verificar que los campos tienen returnKeyType correcto
      const emailInput = element(by.id('email-input'));
      const passwordInput = element(by.id('password-input'));
      
      await expect(emailInput).toHaveProp('returnKeyType', 'next');
      await expect(passwordInput).toHaveProp('returnKeyType', 'done');
    });
  });
});