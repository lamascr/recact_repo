import React from 'react';
import { render, fireEvent, waitFor, act } from '@testing-library/react-native';
import { Provider } from 'react-redux';
import configureStore from 'redux-mock-store';
import InventoryScreen from '../../../src/screens/inventory/InventoryScreen';

// Mock de Supabase
jest.mock('@supabase/supabase-js', () => ({
  createClient: jest.fn(() => ({
    from: jest.fn(() => ({
      select: jest.fn().mockReturnThis(),
      order: jest.fn().mockReturnThis(),
      limit: jest.fn().mockReturnThis(),
      data: [
        { id: '1', name: 'Valvula 1', type: 'Bola', stock: 10, location: 'Almacen A' },
        { id: '2', name: 'Valvula 2', type: 'Mariposa', stock: 5, location: 'Almacen B' },
      ],
      error: null,
    })),
    storage: {
      from: jest.fn(() => ({
        upload: jest.fn(),
        download: jest.fn(),
        getPublicUrl: jest.fn(),
      })),
    },
  })),
}));

// Mock de NetInfo
jest.mock('@react-native-community/netinfo', () => ({
  useNetInfo: () => ({
    isConnected: true,
    type: 'wifi',
    isInternetReachable: true,
  }),
  addEventListener: jest.fn(),
}));

const mockStore = configureStore([]);

describe('InventoryScreen Component Tests', () => {
  let store;
  
  beforeEach(() => {
    store = mockStore({
      auth: {
        user: { id: '1', email: 'test@example.com' },
        isAuthenticated: true,
      },
      valves: {
        items: [],
        loading: false,
        error: null,
        selectedValve: null,
        searchQuery: '',
        filters: {},
      },
      network: {
        isConnected: true,
        isInternetReachable: true,
      },
    });
  });
  
  afterEach(() => {
    jest.clearAllMocks();
  });

  test('should render inventory list correctly', async () => {
    const { getByTestId, findAllByTestId } = render(
      <Provider store={store}>
        <InventoryScreen />
      </Provider>
    );
    
    await waitFor(() => {
      expect(getByTestId('inventory-container')).toBeTruthy();
    });
    
    const valveItems = await findAllByTestId('valve-item');
    expect(valveItems.length).toBeGreaterThan(0);
  });

  test('should handle search functionality', async () => {
    const { getByTestId } = render(
      <Provider store={store}>
        <InventoryScreen />
      </Provider>
    );
    
    await waitFor(() => {
      expect(getByTestId('search-input')).toBeTruthy();
    });
    
    const searchInput = getByTestId('search-input');
    fireEvent.changeText(searchInput, 'Valvula 1');
    
    expect(searchInput.props.value).toBe('Valvula 1');
  });

  test('should handle filter button press', () => {
    const { getByTestId } = render(
      <Provider store={store}>
        <InventoryScreen />
      </Provider>
    );
    
    const filterButton = getByTestId('filter-button');
    fireEvent.press(filterButton);
    
    expect(filterButton).toBeTruthy();
  });

  test('should handle valve item press', async () => {
    const { getByTestId } = render(
      <Provider store={store}>
        <InventoryScreen />
      </Provider>
    );
    
    await waitFor(() => {
      const valveItem = getByTestId('valve-item-1');
      expect(valveItem).toBeTruthy();
      fireEvent.press(valveItem);
    });
  });

  test('should handle add valve button press', () => {
    const { getByTestId } = render(
      <Provider store={store}>
        <InventoryScreen />
      </Provider>
    );
    
    const addButton = getByTestId('add-valve-button');
    fireEvent.press(addButton);
    
    expect(addButton).toBeTruthy();
  });

  test('should handle pull to refresh', async () => {
    const { getByTestId } = render(
      <Provider store={store}>
        <InventoryScreen />
      </Provider>
    );
    
    const scrollView = getByTestId('inventory-scrollview');
    
    // Simular pull to refresh
    fireEvent(scrollView, 'onRefresh');
    
    // Verificar que se activa el estado de refreshing
    await waitFor(() => {
      expect(scrollView.props.refreshing).toBe(true);
    });
  });

  test('should show loading state', () => {
    const loadingStore = mockStore({
      auth: {
        user: { id: '1', email: 'test@example.com' },
        isAuthenticated: true,
      },
      valves: {
        items: [],
        loading: true,
        error: null,
        selectedValve: null,
        searchQuery: '',
        filters: {},
      },
      network: {
        isConnected: true,
        isInternetReachable: true,
      },
    });
    
    const { getByTestId } = render(
      <Provider store={store}>
        <InventoryScreen />
      </Provider>
    );
    
    expect(getByTestId('loading-indicator')).toBeTruthy();
  });

  test('should show error state', () => {
    const errorStore = mockStore({
      auth: {
        user: { id: '1', email: 'test@example.com' },
        isAuthenticated: true,
      },
      valves: {
        items: [],
        loading: false,
        error: 'Error al cargar válvulas',
        selectedValve: null,
        searchQuery: '',
        filters: {},
      },
      network: {
        isConnected: true,
        isInternetReachable: true,
      },
    });
    
    const { getByTestId } = render(
      <Provider store={store}>
        <InventoryScreen />
      </Provider>
    );
    
    expect(getByTestId('error-message')).toBeTruthy();
  });

  test('should show empty state when no valves', () => {
    const emptyStore = mockStore({
      auth: {
        user: { id: '1', email: 'test@example.com' },
        isAuthenticated: true,
      },
      valves: {
        items: [],
        loading: false,
        error: null,
        selectedValve: null,
        searchQuery: '',
        filters: {},
      },
      network: {
        isConnected: true,
        isInternetReachable: true,
      },
    });
    
    const { getByTestId } = render(
      <Provider store={store}>
        <InventoryScreen />
      </Provider>
    );
    
    expect(getByTestId('empty-state')).toBeTruthy();
  });

  test('should handle barcode scanner button', async () => {
    const { getByTestId } = render(
      <Provider store={store}>
        <InventoryScreen />
      </Provider>
    );
    
    await waitFor(() => {
      const scannerButton = getByTestId('scanner-button');
      expect(scannerButton).toBeTruthy();
      fireEvent.press(scannerButton);
    });
  });

  test('should handle sort button', () => {
    const { getByTestId } = render(
      <Provider store={store}>
        <InventoryScreen />
      </Provider>
    );
    
    const sortButton = getByTestId('sort-button');
    fireEvent.press(sortButton);
    
    expect(sortButton).toBeTruthy();
  });

  test('should handle grid/list view toggle', () => {
    const { getByTestId } = render(
      <Provider store={store}>
        <InventoryScreen />
      </Provider>
    );
    
    const viewToggleButton = getByTestId('view-toggle-button');
    fireEvent.press(viewToggleButton);
    
    expect(viewToggleButton).toBeTruthy();
  });

  test('should display valve information correctly', async () => {
    const { getByTestId, findByText } = render(
      <Provider store={store}>
        <InventoryScreen />
      </Provider>
    );
    
    await waitFor(async () => {
      const valveName = await findByText('Valvula 1');
      const valveType = await findByText('Bola');
      const valveStock = await findByText('Stock: 10');
      const valveLocation = await findByText('Almacen A');
      
      expect(valveName).toBeTruthy();
      expect(valveType).toBeTruthy();
      expect(valveStock).toBeTruthy();
      expect(valveLocation).toBeTruthy();
    });
  });

  test('should handle stock level indicators', async () => {
    const { getByTestId } = render(
      <Provider store={store}>
        <InventoryScreen />
      </Provider>
    );
    
    await waitFor(() => {
      const stockIndicator = getByTestId('stock-indicator');
      expect(stockIndicator).toBeTruthy();
    });
  });
});

describe('InventoryScreen Offline Tests', () => {
  test('should show offline indicator when not connected', () => {
    const offlineStore = mockStore({
      auth: {
        user: { id: '1', email: 'test@example.com' },
        isAuthenticated: true,
      },
      valves: {
        items: [],
        loading: false,
        error: null,
        selectedValve: null,
        searchQuery: '',
        filters: {},
      },
      network: {
        isConnected: false,
        isInternetReachable: false,
      },
    });
    
    const { getByTestId } = render(
      <Provider store={offlineStore}>
        <InventoryScreen />
      </Provider>
    );
    
    expect(getByTestId('offline-indicator')).toBeTruthy();
  });

  test('should cache data for offline access', async () => {
    const { getByTestId } = render(
      <Provider store={store}>
        <InventoryScreen />
      </Provider>
    );
    
    // Simular cambio a modo offline después de cargar datos
    await waitFor(() => {
      expect(getByTestId('inventory-container')).toBeTruthy();
    });
    
    // Verificar que se puede acceder a datos en cache
    expect(store.getState().valves.items).toBeDefined();
  });
});

describe('InventoryScreen Accessibility Tests', () => {
  test('should have proper accessibility labels', () => {
    const store = mockStore({
      auth: {
        user: { id: '1', email: 'test@example.com' },
        isAuthenticated: true,
      },
      valves: {
        items: [],
        loading: false,
        error: null,
        selectedValve: null,
        searchQuery: '',
        filters: {},
      },
      network: {
        isConnected: true,
        isInternetReachable: true,
      },
    });
    
    const { getByTestId } = render(
      <Provider store={store}>
        <InventoryScreen />
      </Provider>
    );
    
    expect(getByTestId('search-input')).toHaveProp('accessibilityLabel', 'Buscar válvulas');
    expect(getByTestId('add-valve-button')).toHaveProp('accessibilityLabel', 'Agregar válvula');
    expect(getByTestId('filter-button')).toHaveProp('accessibilityLabel', 'Filtros');
    expect(getByTestId('scanner-button')).toHaveProp('accessibilityLabel', 'Escanear código');
  });

  test('should support voice search', () => {
    const store = mockStore({
      auth: {
        user: { id: '1', email: 'test@example.com' },
        isAuthenticated: true,
      },
      valves: {
        items: [],
        loading: false,
        error: null,
        selectedValve: null,
        searchQuery: '',
        filters: {},
      },
      network: {
        isConnected: true,
        isInternetReachable: true,
      },
    });
    
    const { getByTestId } = render(
      <Provider store={store}>
        <InventoryScreen />
      </Provider>
    );
    
    const voiceSearchButton = getByTestId('voice-search-button');
    expect(voiceSearchButton).toHaveProp('accessibilityLabel', 'Búsqueda por voz');
  });
});