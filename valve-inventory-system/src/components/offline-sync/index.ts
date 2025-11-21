/**
 * Archivo índice para exportar todos los componentes del sistema offline
 * Facilita las importaciones en otros archivos
 */

// Componentes principales
export { default as OfflineSyncMain } from './OfflineSyncMain';
export { 
  AdvancedOfflineStatusIndicator,
  OfflineSyncDashboard,
  OfflineSyncSettings,
  ConflictManager
} from './AdvancedOfflineComponents';

// Componente de integración completa
export { default as OfflineInventoryIntegration } from '../OfflineIntegration';

// Instancia del gestor principal
export { offlineSyncManager } from '@/lib/offline-sync-advanced';
