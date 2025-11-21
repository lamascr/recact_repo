const { execSync } = require('child_process');
const path = require('path');

beforeAll(async () => {
  // Inicializar Detox
  await device.launchApp();
  
  // Limpiar datos de la app para test limpio
  await device.terminateApp();
  await device.launchApp({ delete: true });
  
  console.log('🚀 Detox initialized and app launched');
}, 300000);

afterAll(async () => {
  // Limpiar después de todos los tests
  await device.terminateApp();
  console.log('✅ All E2E tests completed');
}, 300000);

beforeEach(async () => {
  // Reiniciar app antes de cada test
  await device.reloadReactNative();
  
  // Esperar a que la app esté completamente cargada
  await waitFor(element(by.id('app-ready'))).toBeVisible().withTimeout(5000);
}, 300000);

// Utilidades globales para E2E tests
global.waitFor = waitFor;
global.element = element;
global.by = by;
global.expect = expect;

// Configuraciones personalizadas
global.testConfig = {
  timeout: {
    short: 5000,
    medium: 15000,
    long: 30000,
  },
  credentials: {
    validUser: {
      email: 'test@example.com',
      password: 'password123',
    },
    invalidUser: {
      email: 'invalid@example.com',
      password: 'wrongpassword',
    },
  },
};

// Matcher personalizado para verificar que el elemento es visible y habilitado
global.toBeEnabledAndVisible = () => ({
  compare: async (element) => {
    const isVisible = await element.isVisible();
    const isEnabled = await element.isEnabled();
    
    return {
      pass: isVisible && isEnabled,
      message: `Expected element to be enabled and visible, but was ${!isEnabled ? 'disabled' : 'visible'} and ${!isVisible ? 'invisible' : 'visible'}`,
    };
  },
});

// Funciones de utilidad para common test scenarios
global.helperMethods = {
  // Login helper
  async login(credentials = global.testConfig.credentials.validUser) {
    const emailInput = element(by.id('email-input'));
    const passwordInput = element(by.id('password-input'));
    const loginButton = element(by.id('login-button'));
    
    await waitFor(emailInput).toBeVisible().withTimeout(10000);
    await emailInput.typeText(credentials.email);
    await passwordInput.typeText(credentials.password);
    await loginButton.tap();
    
    // Esperar a que el login se complete
    await waitFor(element(by.id('dashboard-screen'))).toBeVisible().withTimeout(30000);
  },
  
  // Logout helper
  async logout() {
    const menuButton = element(by.id('menu-button'));
    const logoutButton = element(by.id('logout-button'));
    
    await menuButton.tap();
    await logoutButton.tap();
    
    // Verificar que estamos en la pantalla de login
    await waitFor(element(by.id('login-screen'))).toBeVisible().withTimeout(10000);
  },
  
  // Navegación helper
  async navigateTo(screenName) {
    const navigationMap = {
      'inventory': element(by.id('inventory-tab')),
      'scanner': element(by.id('scanner-tab')),
      'reports': element(by.id('reports-tab')),
      'settings': element(by.id('settings-tab')),
    };
    
    const targetTab = navigationMap[screenName];
    if (targetTab) {
      await targetTab.tap();
    }
  },
  
  // Swipe gestures helper
  async swipe(elementSelector, direction = 'left', distance = 0.5) {
    const targetElement = element(by.id(elementSelector));
    await targetElement.swipe(direction, 'slow', distance);
  },
  
  // Pull to refresh helper
  async pullToRefresh() {
    const scrollView = element(by.id('scroll-view'));
    await scrollView.swipe('down', 'fast', 1);
  },
};

// Configurar reportes personalizados
jasmine.getEnv().addReporter({
  specStarted: (result) => {
    console.log(`🧪 Starting E2E test: ${result.fullName}`);
  },
  specDone: (result) => {
    if (result.status === 'passed') {
      console.log(`✅ E2E test passed: ${result.fullName}`);
    } else if (result.status === 'failed') {
      console.log(`❌ E2E test failed: ${result.fullName}`);
      console.log(`Error: ${result.failedExpectations[0]?.message}`);
    }
  },
});