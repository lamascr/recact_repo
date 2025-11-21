import React, { useEffect } from 'react';
import { Provider } from 'react-redux';
import { PersistGate } from 'redux-persist/integration/react';
import { ActivityIndicator, View, StatusBar } from 'react-native';
import { PaperProvider } from 'react-native-paper';
import Icon from 'react-native-vector-icons/MaterialIcons';

// Store
import { store, persistor } from './src/store';

// Navigation
import AppNavigator from './src/navigation/AppNavigator';

// Theme and styles
import { Colors } from './src/theme';

// Services
import { subscriptionService } from './src/services/supabase';

const App: React.FC = () => {
  useEffect(() => {
    // Setup real-time subscriptions
    const unsubscribeValves = subscriptionService.subscribeToValves((payload) => {
      console.log('Valve updated:', payload);
      // Handle real-time valve updates
    });

    const unsubscribeInventory = subscriptionService.subscribeToInventory((payload) => {
      console.log('Inventory updated:', payload);
      // Handle real-time inventory updates
    });

    const unsubscribeMaintenance = subscriptionService.subscribeToMaintenance((payload) => {
      console.log('Maintenance updated:', payload);
      // Handle real-time maintenance updates
    });

    // Cleanup subscriptions on unmount
    return () => {
      unsubscribeValves();
      unsubscribeInventory();
      unsubscribeMaintenance();
    };
  }, []);

  const LoadingScreen = () => (
    <View style={{
      flex: 1,
      justifyContent: 'center',
      alignItems: 'center',
      backgroundColor: Colors.background,
    }}>
      <ActivityIndicator size="large" color={Colors.primary} />
    </View>
  );

  return (
    <Provider store={store}>
      <PersistGate loading={<LoadingScreen />} persistor={persistor}>
        <PaperProvider>
          <StatusBar 
            barStyle="light-content" 
            backgroundColor={Colors.primary}
          />
          <AppNavigator />
        </PaperProvider>
      </PersistGate>
    </Provider>
  );
};

export default App;