import axios from 'axios';
import toast from 'react-hot-toast';

// Configuración base de la API
const API_BASE_URL = import.meta.env.VITE_API_URL || 'http://localhost:3000/api/edi';

// Crear instancia de axios
export const api = axios.create({
  baseURL: API_BASE_URL,
  timeout: 30000,
  headers: {
    'Content-Type': 'application/json',
  },
});

// Request interceptor para agregar token si existe
api.interceptors.request.use(
  (config) => {
    const token = localStorage.getItem('edi-token');
    if (token) {
      config.headers.Authorization = `Bearer ${token}`;
    }
    return config;
  },
  (error) => {
    return Promise.reject(error);
  }
);

// Response interceptor para manejo de errores global
api.interceptors.response.use(
  (response) => {
    return response;
  },
  (error) => {
    // Manejo de errores comunes
    if (error.response) {
      const { status, data } = error.response;
      
      switch (status) {
        case 401:
          toast.error('Sesión expirada. Por favor, inicie sesión nuevamente.');
          localStorage.removeItem('edi-token');
          window.location.href = '/login';
          break;
        
        case 403:
          toast.error('No tiene permisos para realizar esta acción.');
          break;
        
        case 404:
          toast.error('Recurso no encontrado.');
          break;
        
        case 422:
          toast.error('Datos de entrada inválidos.');
          break;
        
        case 500:
          toast.error('Error interno del servidor.');
          break;
        
        default:
          toast.error(data?.error || 'Error inesperado.');
      }
    } else if (error.request) {
      // Error de red
      toast.error('Error de conexión. Verifique su conexión a internet.');
    } else {
      // Error de configuración
      toast.error('Error de configuración de la aplicación.');
    }

    return Promise.reject(error);
  }
);

// Servicios para documentos EDI
export const documentService = {
  // Obtener documentos con filtros
  getDocuments: (filters = {}) => 
    api.get('/documents', { params: filters }),

  // Obtener documento por ID
  getDocument: (id: string) => 
    api.get(`/documents/${id}`),

  // Crear nuevo documento
  createDocument: (data: any) => 
    api.post('/documents', data),

  // Actualizar documento
  updateDocument: (id: string, data: any) => 
    api.put(`/documents/${id}`, data),

  // Eliminar documento
  deleteDocument: (id: string) => 
    api.delete(`/documents/${id}`),

  // Procesar documento
  processDocument: (id: string, options = {}) => 
    api.post(`/documents/${id}/process`, { options }),

  // Convertir documento
  convertDocument: (id: string, targetProtocol: string) => 
    api.post(`/documents/${id}/convert`, { targetProtocol }),

  // Obtener estadísticas de documentos
  getDocumentStats: (dateFrom?: string, dateTo?: string) => 
    api.get('/documents/stats', { params: { dateFrom, dateTo } }),
};

// Servicios para procesamiento EDI
export const processingService = {
  // Procesar mensaje directamente
  processMessage: (message: string, protocol: string, documentType: string, partnerInfo = {}) => 
    api.post('/process', { message, protocol, documentType, partnerInfo }),

  // Generar documento
  generateDocument: (data: any, protocol: string, documentType: string) => 
    api.post('/generate', { data, protocol, documentType }),

  // Validar mensaje
  validateMessage: (message: string, protocol: string, documentType: string) => 
    api.post('/validate', { message, protocol, documentType }),

  // Convertir formatos
  convertFormats: (message: string, fromProtocol: string, toProtocol: string, documentType: string) => 
    api.post('/convert', { message, fromProtocol, toProtocol, documentType }),

  // Obtener formatos soportados
  getSupportedFormats: () => 
    api.get('/formats'),
};

// Servicios para partners
export const partnerService = {
  // Obtener partners con filtros
  getPartners: (filters = {}) => 
    api.get('/partners', { params: filters }),

  // Obtener partner por ID
  getPartner: (id: string) => 
    api.get(`/partners/${id}`),

  // Crear nuevo partner
  createPartner: (data: any) => 
    api.post('/partners', data),

  // Actualizar partner
  updatePartner: (id: string, data: any) => 
    api.put(`/partners/${id}`, data),

  // Eliminar partner
  deletePartner: (id: string) => 
    api.delete(`/partners/${id}`),

  // Probar conexión con partner
  testConnection: (id: string, testMessage?: string) => 
    api.post(`/partners/${id}/test-connection`, { testMessage }),

  // Obtener configuración EDI del partner
  getEDIConfig: (id: string) => 
    api.get(`/partners/${id}/edi-config`),

  // Actualizar configuración EDI del partner
  updateEDIConfig: (id: string, ediConfig: any) => 
    api.put(`/partners/${id}/edi-config`, ediConfig),

  // Obtener estadísticas del partner
  getPartnerStats: (id: string) => 
    api.get(`/partners/${id}/stats`),

  // Obtener tipos de partners
  getPartnerTypes: () => 
    api.get('/partners/types'),

  // Obtener estados de partners
  getPartnerStatuses: () => 
    api.get('/partners/statuses'),
};

// Servicios para monitoreo
export const monitoringService = {
  // Obtener logs del sistema
  getLogs: (filters = {}) => 
    api.get('/logs', { params: filters }),

  // Obtener métricas del sistema
  getMetrics: () => 
    api.get('/metrics'),

  // Obtener estado de salud
  getHealth: () => 
    api.get('/health'),

  // Obtener estado de cola
  getQueueStatus: () => 
    api.get('/queue-status'),

  // Limpiar cola
  clearQueue: (status = 'completed') => 
    api.delete('/queue/clear', { data: { status } }),

  // Obtener estadísticas de notificaciones
  getNotificationStats: () => 
    api.get('/notifications/stats'),
};

// Servicios para configuración
export const configService = {
  // Obtener configuraciones
  getConfigurations: (type?: string) => 
    api.get('/config', { params: { type } }),

  // Actualizar configuración
  updateConfiguration: (key: string, value: any, description?: string, type?: string) => 
    api.put(`/config/${key}`, { value, description, type }),
};

// Utilidades de API
export const apiUtils = {
  // Subir archivo
  uploadFile: (file: File, onProgress?: (progress: number) => void) => {
    const formData = new FormData();
    formData.append('file', file);

    return axios.post(`${API_BASE_URL}/upload`, formData, {
      headers: {
        'Content-Type': 'multipart/form-data',
      },
      onUploadProgress: (progressEvent) => {
        if (onProgress && progressEvent.total) {
          const progress = Math.round((progressEvent.loaded * 100) / progressEvent.total);
          onProgress(progress);
        }
      },
    });
  },

  // Descargar archivo
  downloadFile: (url: string, filename: string) => {
    const link = document.createElement('a');
    link.href = url;
    link.download = filename;
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
  },

  // Exportar datos
  exportData: (data: any[], format: 'csv' | 'excel', filename: string) => {
    // Implementar exportación según formato
    // Por ahora solo CSV simple
    if (format === 'csv') {
      const csv = convertToCSV(data);
      const blob = new Blob([csv], { type: 'text/csv;charset=utf-8;' });
      const link = document.createElement('a');
      link.href = URL.createObjectURL(blob);
      link.download = `${filename}.csv`;
      link.click();
    }
  },

  // Convertir a CSV
  convertToCSV: (data: any[]) => {
    if (data.length === 0) return '';
    
    const headers = Object.keys(data[0]);
    const csvContent = [
      headers.join(','),
      ...data.map(row => 
        headers.map(header => {
          const value = row[header];
          return typeof value === 'string' && value.includes(',') 
            ? `"${value}"` 
            : value;
        }).join(',')
      )
    ].join('\n');
    
    return csvContent;
  },
};

// Convertir a CSV (función auxiliar)
function convertToCSV(data: any[]): string {
  if (data.length === 0) return '';
  
  const headers = Object.keys(data[0]);
  const csvContent = [
    headers.join(','),
    ...data.map(row => 
      headers.map(header => {
        const value = row[header];
        return typeof value === 'string' && value.includes(',') 
          ? `"${value}"` 
          : value;
      }).join(',')
    )
  ].join('\n');
  
  return csvContent;
}

// Configurar polling para datos en tiempo real
export const pollingService = {
  startPolling: (endpoint: string, interval: number, callback: (data: any) => void) => {
    const poll = async () => {
      try {
        const response = await api.get(endpoint);
        callback(response.data.data);
      } catch (error) {
        console.error(`Error polling ${endpoint}:`, error);
      }
    };

    // Ejecutar inmediatamente
    poll();
    
    // Configurar intervalo
    const intervalId = setInterval(poll, interval);
    
    // Retornar función para detener polling
    return () => clearInterval(intervalId);
  },

  stopPolling: (intervalId: NodeJS.Timeout) => {
    clearInterval(intervalId);
  },
};

export default api;
