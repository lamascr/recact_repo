import React, { useEffect } from 'react';
import { View, ActivityIndicator, StyleSheet, Alert, Text } from 'react-native';
import { AppProvider, useApp } from './context/AppContext';
import { useAuth } from './hooks/useAuth';
import { useOfflineSync } from './hooks/useOfflineSync';
import { useDatabaseConnection } from './hooks/useRealtime';
import LoginScreen from './screens/LoginScreen';
import DashboardScreen from './screens/DashboardScreen';
import ProductsScreen from './screens/ProductsScreen';

// Pantallas adicionales simples
const InventoryScreen = ({ onNavigate }: any) => (
  <View style={styles.screenContainer}>
    <DashboardScreen onNavigate={onNavigate} />
  </View>
);

const AlertsScreen = ({ onNavigate }: any) => (
  <View style={styles.screenContainer}>
    <DashboardScreen onNavigate={onNavigate} />
  </View>
);

const NotificationsScreen = ({ onNavigate }: any) => (
  <View style={styles.screenContainer}>
    <DashboardScreen onNavigate={onNavigate} />
  </View>
);

const ScannerScreen = ({ onNavigate }: any) => (
  <View style={styles.screenContainer}>
    <DashboardScreen onNavigate={onNavigate} />
  </View>
);

const SettingsScreen = ({ onNavigate }: any) => (
  <View style={styles.screenContainer}>
    <DashboardScreen onNavigate={onNavigate} />
  </View>
);

// Componente principal de navegación
function MainApp() {
  const { state, setActiveScreen } = useApp();
  const { user, loading: authLoading } = useAuth();
  const { isOnline, isConnected, pendingChanges, isSyncing } = useOfflineSync();
  const { isConnected: dbConnected } = useDatabaseConnection();

  // Verificar conexión inicial
  useEffect(() => {
    if (!isOnline) {
      Alert.alert(
        'Sin Conexión',
        'La aplicación funcionará en modo offline. Los cambios se sincronizarán cuando vuelva la conexión.',
        [{ text: 'OK' }]
      );
    }
  }, [isOnline]);

  // Manejar navegación
  const handleNavigate = (screen: string, params?: any) => {
    setActiveScreen(screen);
    // En una aplicación real, aquí se manejaría la navegación con React Navigation
    console.log('Navigate to:', screen, params);
  };

  // Mostrar loading mientras se autentica
  if (authLoading || state.isLoading) {
    return (
      <View style={styles.loadingContainer}>
        <ActivityIndicator size="large" color="#007AFF" />
        <View style={styles.loadingTextContainer}>
          <Text style={styles.loadingText}>Cargando...</Text>
          {!isOnline && (
            <Text style={styles.offlineText}>Modo offline activo</Text>
          )}
        </View>
      </View>
    );
  }

  // Mostrar pantalla de login si no está autenticado
  if (!state.isAuthenticated || !user) {
    return (
      <LoginScreen 
        onLoginSuccess={() => {
          console.log('Login successful');
        }} 
      />
    );
  }

  // Renderizar pantalla actual
  const renderCurrentScreen = () => {
    switch (state.activeScreen) {
      case 'Dashboard':
        return <DashboardScreen onNavigate={handleNavigate} />;
      case 'Products':
        return <ProductsScreen onNavigate={handleNavigate} />;
      case 'Inventory':
        return <InventoryScreen onNavigate={handleNavigate} />;
      case 'Alerts':
        return <AlertsScreen onNavigate={handleNavigate} />;
      case 'Notifications':
        return <NotificationsScreen onNavigate={handleNavigate} />;
      case 'Scanner':
        return <ScannerScreen onNavigate={handleNavigate} />;
      case 'Settings':
        return <SettingsScreen onNavigate={handleNavigate} />;
      default:
        return <DashboardScreen onNavigate={handleNavigate} />;
    }
  };

  return (
    <View style={styles.container}>
      {renderCurrentScreen()}
      
      {/* Indicador de estado global */}
      <View style={styles.statusBar}>
        <View style={styles.statusLeft}>
          <Text style={styles.statusText}>
            {isOnline ? '🟢' : '🔴'} 
            {dbConnected ? ' DB' : ' No DB'}
          </Text>
        </View>
        
        <View style={styles.statusRight}>
          {pendingChanges > 0 && (
            <Text style={styles.pendingText}>
              {isSyncing ? '🔄 Sync...' : `☁️ ${pendingChanges} pendientes`}
            </Text>
          )}
        </View>
      </View>
    </View>
  );
}

// Componente raíz de la aplicación
export default function App() {
  return (
    <AppProvider>
      <MainApp />
    </AppProvider>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#F2F2F7',
  },
  screenContainer: {
    flex: 1,
  },
  loadingContainer: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    backgroundColor: '#F2F2F7',
  },
  loadingTextContainer: {
    marginTop: 20,
    alignItems: 'center',
  },
  loadingText: {
    fontSize: 16,
    color: '#8E8E93',
    marginTop: 8,
  },
  offlineText: {
    fontSize: 14,
    color: '#FF9500',
    marginTop: 4,
  },
  statusBar: {
    position: 'absolute',
    bottom: 0,
    left: 0,
    right: 0,
    height: 30,
    backgroundColor: 'rgba(0, 0, 0, 0.8)',
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingHorizontal: 12,
  },
  statusLeft: {
    flex: 1,
  },
  statusRight: {
    flex: 1,
    alignItems: 'flex-end',
  },
  statusText: {
    color: '#FFFFFF',
    fontSize: 12,
  },
  pendingText: {
    color: '#FF9500',
    fontSize: 12,
  },
});

// Exportar tipos principales
export type { AppState, AppAction } from './context/AppContext';
export type { Product, InventoryStock, Alert, Notification } from './types/supabase';
