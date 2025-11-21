import React, { createContext, useContext, useReducer, ReactNode } from 'react';
import { useAuth } from '../hooks/useAuth';
import { useOfflineSync } from '../hooks/useOfflineSync';
import { useNotifications } from '../hooks/useData';

// Estado de la aplicación
interface AppState {
  isLoading: boolean;
  isAuthenticated: boolean;
  user: any;
  isOnline: boolean;
  isConnected: boolean;
  pendingSyncChanges: number;
  unreadNotifications: number;
  activeScreen: string;
  theme: 'light' | 'dark';
}

// Acciones de la aplicación
type AppAction =
  | { type: 'SET_LOADING'; payload: boolean }
  | { type: 'SET_AUTHENTICATED'; payload: boolean }
  | { type: 'SET_USER'; payload: any }
  | { type: 'SET_ONLINE_STATUS'; payload: { isOnline: boolean; isConnected: boolean } }
  | { type: 'SET_PENDING_CHANGES'; payload: number }
  | { type: 'SET_UNREAD_NOTIFICATIONS'; payload: number }
  | { type: 'SET_ACTIVE_SCREEN'; payload: string }
  | { type: 'SET_THEME'; payload: 'light' | 'dark' }
  | { type: 'RESET_APP' };

// Estado inicial
const initialState: AppState = {
  isLoading: true,
  isAuthenticated: false,
  user: null,
  isOnline: true,
  isConnected: true,
  pendingSyncChanges: 0,
  unreadNotifications: 0,
  activeScreen: 'Dashboard',
  theme: 'light',
};

// Reducer para manejar el estado
function appReducer(state: AppState, action: AppAction): AppState {
  switch (action.type) {
    case 'SET_LOADING':
      return { ...state, isLoading: action.payload };
    
    case 'SET_AUTHENTICATED':
      return { ...state, isAuthenticated: action.payload };
    
    case 'SET_USER':
      return { ...state, user: action.payload };
    
    case 'SET_ONLINE_STATUS':
      return { 
        ...state, 
        isOnline: action.payload.isOnline,
        isConnected: action.payload.isConnected,
      };
    
    case 'SET_PENDING_CHANGES':
      return { ...state, pendingSyncChanges: action.payload };
    
    case 'SET_UNREAD_NOTIFICATIONS':
      return { ...state, unreadNotifications: action.payload };
    
    case 'SET_ACTIVE_SCREEN':
      return { ...state, activeScreen: action.payload };
    
    case 'SET_THEME':
      return { ...state, theme: action.payload };
    
    case 'RESET_APP':
      return initialState;
    
    default:
      return state;
  }
}

// Contexto de la aplicación
interface AppContextType {
  state: AppState;
  dispatch: React.Dispatch<AppAction>;
}

const AppContext = createContext<AppContextType | undefined>(undefined);

// Provider del contexto
interface AppProviderProps {
  children: ReactNode;
}

export function AppProvider({ children }: AppProviderProps) {
  const [state, dispatch] = useReducer(appReducer, initialState);

  // Integrar con hooks externos
  const { user, loading: authLoading } = useAuth();
  const { isOnline, isConnected, pendingChanges } = useOfflineSync();
  const { unreadCount: notificationCount } = useNotifications({ 
    is_read: false,
    realtime: true,
  });

  // Actualizar estado cuando cambien los hooks
  React.useEffect(() => {
    dispatch({ type: 'SET_AUTHENTICATED', payload: !!user });
    dispatch({ type: 'SET_USER', payload: user });
  }, [user]);

  React.useEffect(() => {
    dispatch({ type: 'SET_ONLINE_STATUS', payload: { isOnline, isConnected } });
  }, [isOnline, isConnected]);

  React.useEffect(() => {
    dispatch({ type: 'SET_PENDING_CHANGES', payload: pendingChanges.length });
  }, [pendingChanges.length]);

  React.useEffect(() => {
    dispatch({ type: 'SET_UNREAD_NOTIFICATIONS', payload: notificationCount });
  }, [notificationCount]);

  React.useEffect(() => {
    dispatch({ type: 'SET_LOADING', payload: authLoading });
  }, [authLoading]);

  return (
    <AppContext.Provider value={{ state, dispatch }}>
      {children}
    </AppContext.Provider>
  );
}

// Hook para usar el contexto
export function useAppContext() {
  const context = useContext(AppContext);
  if (context === undefined) {
    throw new Error('useAppContext must be used within an AppProvider');
  }
  return context;
}

// Hook personalizado para componentes que necesitan acceso al estado global
export function useApp() {
  const { state, dispatch } = useAppContext();
  
  // Métodos útiles
  const setActiveScreen = (screen: string) => {
    dispatch({ type: 'SET_ACTIVE_SCREEN', payload: screen });
  };

  const setTheme = (theme: 'light' | 'dark') => {
    dispatch({ type: 'SET_THEME', payload: theme });
  };

  const resetApp = () => {
    dispatch({ type: 'RESET_APP' });
  };

  return {
    // Estado
    state,
    isLoading: state.isLoading,
    isAuthenticated: state.isAuthenticated,
    user: state.user,
    isOnline: state.isOnline,
    isConnected: state.isConnected,
    pendingSyncChanges: state.pendingSyncChanges,
    unreadNotifications: state.unreadNotifications,
    activeScreen: state.activeScreen,
    theme: state.theme,
    
    // Acciones
    dispatch,
    setActiveScreen,
    setTheme,
    resetApp,
  };
}

export default AppProvider;