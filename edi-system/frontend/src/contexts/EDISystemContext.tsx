import React, { createContext, useContext, useReducer, ReactNode } from 'react';
import { api } from '../services/api';

// Tipos de estado
interface EDISystemState {
  // Documentos
  documents: any[];
  currentDocument: any | null;
  documentsLoading: boolean;
  documentsError: string | null;

  // Partners
  partners: any[];
  currentPartner: any | null;
  partnersLoading: boolean;
  partnersError: string | null;

  // Métricas y monitoreo
  metrics: any;
  healthStatus: any;
  logs: any[];
  monitoringLoading: boolean;

  // Configuración
  configurations: any[];
  systemConfig: any;

  // UI
  sidebarOpen: boolean;
  theme: 'light' | 'dark';
  activeView: string;
}

type EDISystemAction = 
  // Documentos
  | { type: 'SET_DOCUMENTS_LOADING'; payload: boolean }
  | { type: 'SET_DOCUMENTS'; payload: any[] }
  | { type: 'ADD_DOCUMENT'; payload: any }
  | { type: 'UPDATE_DOCUMENT'; payload: any }
  | { type: 'DELETE_DOCUMENT'; payload: string }
  | { type: 'SET_CURRENT_DOCUMENT'; payload: any | null }
  | { type: 'SET_DOCUMENTS_ERROR'; payload: string | null }

  // Partners
  | { type: 'SET_PARTNERS_LOADING'; payload: boolean }
  | { type: 'SET_PARTNERS'; payload: any[] }
  | { type: 'ADD_PARTNER'; payload: any }
  | { type: 'UPDATE_PARTNER'; payload: any }
  | { type: 'DELETE_PARTNER'; payload: string }
  | { type: 'SET_CURRENT_PARTNER'; payload: any | null }
  | { type: 'SET_PARTNERS_ERROR'; payload: string | null }

  // Métricas y monitoreo
  | { type: 'SET_METRICS'; payload: any }
  | { type: 'SET_HEALTH_STATUS'; payload: any }
  | { type: 'SET_LOGS'; payload: any[] }
  | { type: 'SET_MONITORING_LOADING'; payload: boolean }

  // Configuración
  | { type: 'SET_CONFIGURATIONS'; payload: any[] }
  | { type: 'UPDATE_CONFIGURATION'; payload: any }

  // UI
  | { type: 'TOGGLE_SIDEBAR' }
  | { type: 'SET_THEME'; payload: 'light' | 'dark' }
  | { type: 'SET_ACTIVE_VIEW'; payload: string };

// Estado inicial
const initialState: EDISystemState = {
  // Documentos
  documents: [],
  currentDocument: null,
  documentsLoading: false,
  documentsError: null,

  // Partners
  partners: [],
  currentPartner: null,
  partnersLoading: false,
  partnersError: null,

  // Métricas y monitoreo
  metrics: null,
  healthStatus: null,
  logs: [],
  monitoringLoading: false,

  // Configuración
  configurations: [],
  systemConfig: {},

  // UI
  sidebarOpen: true,
  theme: 'light',
  activeView: 'dashboard'
};

// Reducer
function ediSystemReducer(state: EDISystemState, action: EDISystemAction): EDISystemState {
  switch (action.type) {
    // Documentos
    case 'SET_DOCUMENTS_LOADING':
      return { ...state, documentsLoading: action.payload };
    case 'SET_DOCUMENTS':
      return { ...state, documents: action.payload, documentsLoading: false };
    case 'ADD_DOCUMENT':
      return { ...state, documents: [action.payload, ...state.documents] };
    case 'UPDATE_DOCUMENT':
      return {
        ...state,
        documents: state.documents.map(doc => 
          doc.id === action.payload.id ? { ...doc, ...action.payload } : doc
        )
      };
    case 'DELETE_DOCUMENT':
      return {
        ...state,
        documents: state.documents.filter(doc => doc.id !== action.payload)
      };
    case 'SET_CURRENT_DOCUMENT':
      return { ...state, currentDocument: action.payload };
    case 'SET_DOCUMENTS_ERROR':
      return { ...state, documentsError: action.payload, documentsLoading: false };

    // Partners
    case 'SET_PARTNERS_LOADING':
      return { ...state, partnersLoading: action.payload };
    case 'SET_PARTNERS':
      return { ...state, partners: action.payload, partnersLoading: false };
    case 'ADD_PARTNER':
      return { ...state, partners: [action.payload, ...state.partners] };
    case 'UPDATE_PARTNER':
      return {
        ...state,
        partners: state.partners.map(partner => 
          partner.id === action.payload.id ? { ...partner, ...action.payload } : partner
        )
      };
    case 'DELETE_PARTNER':
      return {
        ...state,
        partners: state.partners.filter(partner => partner.id !== action.payload)
      };
    case 'SET_CURRENT_PARTNER':
      return { ...state, currentPartner: action.payload };
    case 'SET_PARTNERS_ERROR':
      return { ...state, partnersError: action.payload, partnersLoading: false };

    // Métricas y monitoreo
    case 'SET_METRICS':
      return { ...state, metrics: action.payload };
    case 'SET_HEALTH_STATUS':
      return { ...state, healthStatus: action.payload };
    case 'SET_LOGS':
      return { ...state, logs: action.payload };
    case 'SET_MONITORING_LOADING':
      return { ...state, monitoringLoading: action.payload };

    // Configuración
    case 'SET_CONFIGURATIONS':
      return { ...state, configurations: action.payload };
    case 'UPDATE_CONFIGURATION':
      return {
        ...state,
        configurations: state.configurations.map(config => 
          config.key === action.payload.key ? action.payload : config
        )
      };

    // UI
    case 'TOGGLE_SIDEBAR':
      return { ...state, sidebarOpen: !state.sidebarOpen };
    case 'SET_THEME':
      return { ...state, theme: action.payload };
    case 'SET_ACTIVE_VIEW':
      return { ...state, activeView: action.payload };

    default:
      return state;
  }
}

// Context
interface EDISystemContextType {
  state: EDISystemState;
  dispatch: React.Dispatch<EDISystemAction>;
  
  // Documentos
  loadDocuments: (filters?: any) => Promise<void>;
  createDocument: (data: any) => Promise<any>;
  updateDocument: (id: string, data: any) => Promise<any>;
  deleteDocument: (id: string) => Promise<void>;
  processDocument: (id: string) => Promise<void>;
  validateDocument: (message: string, protocol: string, documentType: string) => Promise<any>;

  // Partners
  loadPartners: (filters?: any) => Promise<void>;
  createPartner: (data: any) => Promise<any>;
  updatePartner: (id: string, data: any) => Promise<any>;
  deletePartner: (id: string) => Promise<void>;
  testPartnerConnection: (id: string) => Promise<any>;

  // Monitoreo
  loadMetrics: () => Promise<void>;
  loadHealthStatus: () => Promise<void>;
  loadLogs: (filters?: any) => Promise<void>;

  // Configuración
  loadConfigurations: () => Promise<void>;
  updateConfiguration: (key: string, value: any) => Promise<void>;

  // Utilidades
  toggleSidebar: () => void;
  setTheme: (theme: 'light' | 'dark') => void;
  setActiveView: (view: string) => void;
}

const EDISystemContext = createContext<EDISystemContextType | undefined>(undefined);

// Provider
interface EDISystemProviderProps {
  children: ReactNode;
}

export function EDISystemProvider({ children }: EDISystemProviderProps) {
  const [state, dispatch] = useReducer(ediSystemReducer, initialState);

  // Documentos
  const loadDocuments = async (filters = {}) => {
    dispatch({ type: 'SET_DOCUMENTS_LOADING', payload: true });
    try {
      const response = await api.get('/documents', { params: filters });
      dispatch({ type: 'SET_DOCUMENTS', payload: response.data.data });
    } catch (error: any) {
      dispatch({ type: 'SET_DOCUMENTS_ERROR', payload: error.message });
    }
  };

  const createDocument = async (data: any) => {
    try {
      const response = await api.post('/documents', data);
      dispatch({ type: 'ADD_DOCUMENT', payload: response.data.data });
      return response.data.data;
    } catch (error: any) {
      throw error;
    }
  };

  const updateDocument = async (id: string, data: any) => {
    try {
      const response = await api.put(`/documents/${id}`, data);
      dispatch({ type: 'UPDATE_DOCUMENT', payload: response.data.data });
      return response.data.data;
    } catch (error: any) {
      throw error;
    }
  };

  const deleteDocument = async (id: string) => {
    try {
      await api.delete(`/documents/${id}`);
      dispatch({ type: 'DELETE_DOCUMENT', payload: id });
    } catch (error: any) {
      throw error;
    }
  };

  const processDocument = async (id: string) => {
    try {
      await api.post(`/documents/${id}/process`);
      // Recargar documentos para ver el estado actualizado
      await loadDocuments();
    } catch (error: any) {
      throw error;
    }
  };

  const validateDocument = async (message: string, protocol: string, documentType: string) => {
    try {
      const response = await api.post('/validate', {
        message,
        protocol,
        documentType
      });
      return response.data.data;
    } catch (error: any) {
      throw error;
    }
  };

  // Partners
  const loadPartners = async (filters = {}) => {
    dispatch({ type: 'SET_PARTNERS_LOADING', payload: true });
    try {
      const response = await api.get('/partners', { params: filters });
      dispatch({ type: 'SET_PARTNERS', payload: response.data.data });
    } catch (error: any) {
      dispatch({ type: 'SET_PARTNERS_ERROR', payload: error.message });
    }
  };

  const createPartner = async (data: any) => {
    try {
      const response = await api.post('/partners', data);
      dispatch({ type: 'ADD_PARTNER', payload: response.data.data });
      return response.data.data;
    } catch (error: any) {
      throw error;
    }
  };

  const updatePartner = async (id: string, data: any) => {
    try {
      const response = await api.put(`/partners/${id}`, data);
      dispatch({ type: 'UPDATE_PARTNER', payload: response.data.data });
      return response.data.data;
    } catch (error: any) {
      throw error;
    }
  };

  const deletePartner = async (id: string) => {
    try {
      await api.delete(`/partners/${id}`);
      dispatch({ type: 'DELETE_PARTNER', payload: id });
    } catch (error: any) {
      throw error;
    }
  };

  const testPartnerConnection = async (id: string) => {
    try {
      const response = await api.post(`/partners/${id}/test-connection`);
      return response.data.data;
    } catch (error: any) {
      throw error;
    }
  };

  // Monitoreo
  const loadMetrics = async () => {
    try {
      const response = await api.get('/metrics');
      dispatch({ type: 'SET_METRICS', payload: response.data.data });
    } catch (error: any) {
      console.error('Error loading metrics:', error);
    }
  };

  const loadHealthStatus = async () => {
    try {
      const response = await api.get('/health');
      dispatch({ type: 'SET_HEALTH_STATUS', payload: response.data.data });
    } catch (error: any) {
      console.error('Error loading health status:', error);
    }
  };

  const loadLogs = async (filters = {}) => {
    dispatch({ type: 'SET_MONITORING_LOADING', payload: true });
    try {
      const response = await api.get('/logs', { params: filters });
      dispatch({ type: 'SET_LOGS', payload: response.data.data });
    } catch (error: any) {
      console.error('Error loading logs:', error);
    } finally {
      dispatch({ type: 'SET_MONITORING_LOADING', payload: false });
    }
  };

  // Configuración
  const loadConfigurations = async () => {
    try {
      const response = await api.get('/config');
      dispatch({ type: 'SET_CONFIGURATIONS', payload: response.data.data });
    } catch (error: any) {
      console.error('Error loading configurations:', error);
    }
  };

  const updateConfiguration = async (key: string, value: any) => {
    try {
      const response = await api.put(`/config/${key}`, { value });
      dispatch({ type: 'UPDATE_CONFIGURATION', payload: response.data.data });
    } catch (error: any) {
      throw error;
    }
  };

  // Utilidades UI
  const toggleSidebar = () => {
    dispatch({ type: 'TOGGLE_SIDEBAR' });
  };

  const setTheme = (theme: 'light' | 'dark') => {
    dispatch({ type: 'SET_THEME', payload: theme });
  };

  const setActiveView = (view: string) => {
    dispatch({ type: 'SET_ACTIVE_VIEW', payload: view });
  };

  const value: EDISystemContextType = {
    state,
    dispatch,
    
    // Documentos
    loadDocuments,
    createDocument,
    updateDocument,
    deleteDocument,
    processDocument,
    validateDocument,

    // Partners
    loadPartners,
    createPartner,
    updatePartner,
    deletePartner,
    testPartnerConnection,

    // Monitoreo
    loadMetrics,
    loadHealthStatus,
    loadLogs,

    // Configuración
    loadConfigurations,
    updateConfiguration,

    // Utilidades
    toggleSidebar,
    setTheme,
    setActiveView
  };

  return (
    <EDISystemContext.Provider value={value}>
      {children}
    </EDISystemContext.Provider>
  );
}

// Hook personalizado
export function useEDISystem() {
  const context = useContext(EDISystemContext);
  if (context === undefined) {
    throw new Error('useEDISystem must be used within an EDISystemProvider');
  }
  return context;
}

export default EDISystemContext;
