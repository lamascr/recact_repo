import { configureStore, combineReducers } from '@reduxjs/toolkit';
import { persistStore, persistReducer } from 'redux-persist';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { FLUSH, REHYDRATE, PAUSE, PERSIST, PURGE, REGISTER } from 'redux-persist';

// Import reducers
import authReducer from './slices/authSlice';
import valvesReducer from './slices/valvesSlice';
import iotReducer from './slices/iotSlice';
import arReducer from './slices/arSlice';
// import inventoryReducer from './slices/inventorySlice';
// import maintenanceReducer from './slices/maintenanceSlice';
// import notificationsReducer from './slices/notificationsSlice';
// import settingsReducer from './slices/settingsSlice';

// Persist configuration
const persistConfig = {
  key: 'root',
  storage: AsyncStorage,
  whitelist: ['auth', 'iot', 'ar'], // Only persist these reducers
  blacklist: ['valves', 'inventory', 'maintenance', 'notifications'], // Don't persist these
};

// Root reducer
const rootReducer = combineReducers({
  auth: authReducer,
  valves: valvesReducer,
  iot: iotReducer,
  ar: arReducer,
  // inventory: inventoryReducer,
  // maintenance: maintenanceReducer,
  // notifications: notificationsReducer,
  // settings: settingsReducer,
});

// Persisted reducer
const persistedReducer = persistReducer(persistConfig, rootReducer);

// Configure store
export const store = configureStore({
  reducer: persistedReducer,
  middleware: (getDefaultMiddleware) =>
    getDefaultMiddleware({
      serializableCheck: {
        ignoredActions: [FLUSH, REHYDRATE, PAUSE, PERSIST, PURGE, REGISTER],
      },
    }),
});

// Setup persistor
export const persistor = persistStore(store);

// Types
export type RootState = ReturnType<typeof store.getState>;
export type AppDispatch = typeof store.dispatch;

// Export types for async thunks
export type RootStateWithRouter = RootState;