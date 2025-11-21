/**
 * Integración del sistema offline-first con la aplicación principal
 * 
 * Este archivo muestra cómo integrar completamente el sistema de sincronización
 * offline con el sistema de inventario de válvulas existente.
 */

import React, { useEffect, useState } from 'react';
import { OfflineSyncMain, AdvancedOfflineStatusIndicator } from '@/components/offline-sync';
import { useOfflineSync, useProducts, usePerformanceMetrics } from '@/hooks/useOfflineSyncAdvanced';
import { offlineSyncManager } from '@/lib/offline-sync-advanced';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui';
import { 
  Package, 
  Plus, 
  Edit, 
  Trash2, 
  RefreshCw, 
  Cloud, 
  CloudOff,
  AlertTriangle,
  CheckCircle2,
  BarChart3
} from 'lucide-react';
import { Button } from '@/components/ui';

// ====================
// COMPONENTE DE INTEGRACIÓN PRINCIPAL
// ====================

export function OfflineInventoryIntegration() {
  const [activeTab, setActiveTab] = useState('inventory');
  const { isOnline, networkQuality, pendingOperations, conflicts, sync, isSyncing } = useOfflineSync();
  const { metrics } = usePerformanceMetrics();

  // Inicializar sistema offline al montar componente
  useEffect(() => {
    const initializeOfflineSystem = async () => {
      try {
        await offlineSyncManager.init();
        console.log('✅ Sistema offline inicializado correctamente');
        
        // Configurar callbacks de eventos
        offlineSyncManager.onSyncStart = (operations) => {
          console.log('🚀 Iniciando sincronización:', operations.length, 'operaciones');
        };
        
        offlineSyncManager.onSyncComplete = (result) => {
          console.log('✅ Sincronización completada:', result);
        };
        
        offlineSyncManager.onError = (error) => {
          console.error('❌ Error de sincronización:', error);
        };
        
        // Primera sincronización si está en línea
        if (isOnline) {
          setTimeout(() => {
            sync().catch(console.error);
          }, 2000);
        }
        
      } catch (error) {
        console.error('Error inicializando sistema offline:', error);
      }
    };

    initializeOfflineSystem();
  }, [isOnline, sync]);

  return (
    <div className="min-h-screen bg-gray-50 dark:bg-gray-900">
      {/* Header de la aplicación */}
      <header className="bg-white dark:bg-gray-800 shadow-sm border-b border-gray-200 dark:border-gray-700">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="flex items-center justify-between h-16">
            {/* Logo y título */}
            <div className="flex items-center gap-4">
              <Package className="h-8 w-8 text-blue-600" />
              <div>
                <h1 className="text-xl font-bold text-gray-900 dark:text-white">
                  Sistema de Inventario de Válvulas
                </h1>
                <p className="text-xs text-gray-600 dark:text-gray-400">
                  Modo Offline-First con Sincronización Inteligente
                </p>
              </div>
            </div>

            {/* Indicador de estado offline */}
            <AdvancedOfflineStatusIndicator />
          </div>
        </div>
      </header>

      {/* Alerta de conflictos */}
      {conflicts > 0 && (
        <div className="bg-orange-50 dark:bg-orange-900/20 border-b border-orange-200 dark:border-orange-800">
          <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
            <div className="flex items-center justify-between py-3">
              <div className="flex items-center gap-2">
                <AlertTriangle className="h-4 w-4 text-orange-500" />
                <span className="text-sm text-orange-700 dark:text-orange-300">
                  Hay {conflicts} conflicto{conflicts !== 1 ? 's' : ''} pendiente{conflicts !== 1 ? 's' : ''} de sincronización
                </span>
              </div>
              <Button 
                variant="outline" 
                size="sm"
                onClick={() => setActiveTab('sync')}
              >
                Resolver Conflictos
              </Button>
            </div>
          </div>
        </div>
      )}

      {/* Alerta de operaciones pendientes */}
      {pendingOperations > 0 && isOnline && (
        <div className="bg-blue-50 dark:bg-blue-900/20 border-b border-blue-200 dark:border-blue-800">
          <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
            <div className="flex items-center justify-between py-3">
              <div className="flex items-center gap-2">
                <RefreshCw className="h-4 w-4 text-blue-500" />
                <span className="text-sm text-blue-700 dark:text-blue-300">
                  {pendingOperations} operación{pendingOperations !== 1 ? 'es' : ''} pendiente{pendingOperations !== 1 ? 'es' : ''} de sincronización
                </span>
              </div>
              <Button 
                variant="outline" 
                size="sm"
                onClick={() => sync()}
                disabled={isSyncing}
              >
                Sincronizar Ahora
              </Button>
            </div>
          </div>
        </div>
      )}

      {/* Contenido principal */}
      <main className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
        <Tabs value={activeTab} onValueChange={setActiveTab} className="space-y-6">
          {/* Navegación de pestañas */}
          <TabsList className="grid w-full grid-cols-4">
            <TabsTrigger value="inventory" className="gap-2">
              <Package className="h-4 w-4" />
              Inventario
            </TabsTrigger>
            
            <TabsTrigger value="sync" className="gap-2">
              <RefreshCw className="h-4 w-4" />
              Sincronización
              {conflicts > 0 && (
                <span className="ml-1 px-1.5 py-0.5 text-xs bg-red-500 text-white rounded-full">
                  {conflicts}
                </span>
              )}
            </TabsTrigger>
            
            <TabsTrigger value="metrics" className="gap-2">
              <BarChart3 className="h-4 w-4" />
              Métricas
            </TabsTrigger>
            
            <TabsTrigger value="settings" className="gap-2">
              <CheckCircle2 className="h-4 w-4" />
              Configuración
            </TabsTrigger>
          </TabsList>

          {/* Pestaña de Inventario */}
          <TabsContent value="inventory" className="space-y-6">
            <InventoryWithOfflineSupport />
          </TabsContent>

          {/* Pestaña de Sincronización */}
          <TabsContent value="sync" className="space-y-6">
            <OfflineSyncMain />
          </TabsContent>

          {/* Pestaña de Métricas */}
          <TabsContent value="metrics" className="space-y-6">
            <OfflineMetricsDashboard />
          </TabsContent>

          {/* Pestaña de Configuración */}
          <TabsContent value="settings" className="space-y-6">
            <OfflineSettingsPanel />
          </TabsContent>
        </Tabs>
      </main>
    </div>
  );
}

// ====================
// COMPONENTE DE INVENTARIO CON SOPORTE OFFLINE
// ====================

function InventoryWithOfflineSupport() {
  const { products, loading, createProduct, updateProduct, deleteProduct } = useProducts();
  const { isOnline } = useOfflineSync();
  const [showCreateForm, setShowCreateForm] = useState(false);
  const [newProduct, setNewProduct] = useState({
    name: '',
    category: 'valves',
    stock: 0,
    location: ''
  });

  const handleCreateProduct = async () => {
    try {
      await createProduct(newProduct);
      setNewProduct({ name: '', category: 'valves', stock: 0, location: '' });
      setShowCreateForm(false);
    } catch (error) {
      console.error('Error creando producto:', error);
    }
  };

  const handleDeleteProduct = async (id: string) => {
    if (confirm('¿Estás seguro de que deseas eliminar este producto?')) {
      try {
        await deleteProduct(id);
      } catch (error) {
        console.error('Error eliminando producto:', error);
      }
    }
  };

  return (
    <div className="space-y-6">
      {/* Header de inventario */}
      <div className="flex items-center justify-between">
        <div>
          <h2 className="text-2xl font-bold text-gray-900 dark:text-white">
            Inventario de Productos
          </h2>
          <p className="text-gray-600 dark:text-gray-400">
            Gestión de inventario con soporte offline completo
          </p>
        </div>
        
        <div className="flex items-center gap-4">
          {/* Indicador de estado */}
          <div className="flex items-center gap-2">
            {isOnline ? (
              <>
                <Cloud className="h-4 w-4 text-green-500" />
                <span className="text-sm text-green-600">En línea</span>
              </>
            ) : (
              <>
                <CloudOff className="h-4 w-4 text-orange-500" />
                <span className="text-sm text-orange-600">Sin conexión</span>
              </>
            )}
          </div>
          
          <Button onClick={() => setShowCreateForm(true)} className="gap-2">
            <Plus className="h-4 w-4" />
            Nuevo Producto
          </Button>
        </div>
      </div>

      {/* Formulario de creación */}
      {showCreateForm && (
        <div className="bg-white dark:bg-gray-800 rounded-lg border border-gray-200 dark:border-gray-700 p-6">
          <h3 className="text-lg font-semibold text-gray-900 dark:text-white mb-4">
            Crear Nuevo Producto
          </h3>
          
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <div>
              <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1">
                Nombre
              </label>
              <input
                type="text"
                value={newProduct.name}
                onChange={(e) => setNewProduct({ ...newProduct, name: e.target.value })}
                className="w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500"
                placeholder="Nombre del producto"
              />
            </div>
            
            <div>
              <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1">
                Categoría
              </label>
              <select
                value={newProduct.category}
                onChange={(e) => setNewProduct({ ...newProduct, category: e.target.value })}
                className="w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500"
              >
                <option value="valves">Válvulas</option>
                <option value="fittings">Accesorios</option>
                <option value="instruments">Instrumentos</option>
                <option value="automation">Automatización</option>
              </select>
            </div>
            
            <div>
              <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1">
                Stock
              </label>
              <input
                type="number"
                value={newProduct.stock}
                onChange={(e) => setNewProduct({ ...newProduct, stock: parseInt(e.target.value) })}
                className="w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500"
                placeholder="Cantidad en stock"
              />
            </div>
            
            <div>
              <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1">
                Ubicación
              </label>
              <input
                type="text"
                value={newProduct.location}
                onChange={(e) => setNewProduct({ ...newProduct, location: e.target.value })}
                className="w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500"
                placeholder="Ubicación en almacén"
              />
            </div>
          </div>
          
          <div className="flex gap-3 mt-6">
            <Button onClick={handleCreateProduct} disabled={!newProduct.name}>
              Crear Producto
            </Button>
            <Button 
              variant="secondary" 
              onClick={() => setShowCreateForm(false)}
            >
              Cancelar
            </Button>
          </div>
        </div>
      )}

      {/* Lista de productos */}
      {loading ? (
        <div className="flex items-center justify-center py-12">
          <RefreshCw className="h-8 w-8 animate-spin text-gray-400" />
        </div>
      ) : (
        <div className="bg-white dark:bg-gray-800 rounded-lg border border-gray-200 dark:border-gray-700">
          <div className="p-6 border-b border-gray-200 dark:border-gray-700">
            <h3 className="text-lg font-semibold text-gray-900 dark:text-white">
              Productos ({products.length})
            </h3>
          </div>
          
          {products.length === 0 ? (
            <div className="text-center py-12">
              <Package className="h-12 w-12 text-gray-400 mx-auto mb-4" />
              <p className="text-gray-600 dark:text-gray-400">
                No hay productos disponibles
              </p>
              <Button 
                variant="outline" 
                onClick={() => setShowCreateForm(true)}
                className="mt-4"
              >
                Crear primer producto
              </Button>
            </div>
          ) : (
            <div className="divide-y divide-gray-200 dark:divide-gray-700">
              {products.map((product) => (
                <div key={product.id} className="p-6 hover:bg-gray-50 dark:hover:bg-gray-700/50">
                  <div className="flex items-center justify-between">
                    <div className="flex-1">
                      <div className="flex items-center gap-3">
                        <h4 className="text-lg font-medium text-gray-900 dark:text-white">
                          {product.name}
                        </h4>
                        <span className={`px-2 py-1 rounded-full text-xs font-medium ${
                          product.sync_status === 'synced' 
                            ? 'bg-green-100 text-green-700'
                            : product.sync_status === 'pending'
                            ? 'bg-yellow-100 text-yellow-700'
                            : product.sync_status === 'conflict'
                            ? 'bg-red-100 text-red-700'
                            : 'bg-gray-100 text-gray-700'
                        }`}>
                          {product.sync_status}
                        </span>
                      </div>
                      
                      <div className="mt-1 flex items-center gap-4 text-sm text-gray-600 dark:text-gray-400">
                        <span>Categoría: {product.category}</span>
                        <span>Stock: {product.stock}</span>
                        <span>Ubicación: {product.location}</span>
                        <span>Actualizado: {new Date(product.updated_at).toLocaleDateString()}</span>
                      </div>
                    </div>
                    
                    <div className="flex items-center gap-2">
                      <Button variant="outline" size="sm" className="gap-2">
                        <Edit className="h-4 w-4" />
                        Editar
                      </Button>
                      <Button 
                        variant="outline" 
                        size="sm" 
                        onClick={() => handleDeleteProduct(product.id)}
                        className="gap-2 text-red-600 hover:text-red-700"
                      >
                        <Trash2 className="h-4 w-4" />
                        Eliminar
                      </Button>
                    </div>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      )}
    </div>
  );
}

// ====================
// DASHBOARD DE MÉTRICAS
// ====================

function OfflineMetricsDashboard() {
  const { metrics, loading, isGoodPerformance } = usePerformanceMetrics();
  const { networkQuality } = useOfflineSync();

  if (loading) {
    return (
      <div className="flex items-center justify-center py-12">
        <RefreshCw className="h-8 w-8 animate-spin text-gray-400" />
      </div>
    );
  }

  return (
    <div className="space-y-6">
      <div>
        <h2 className="text-2xl font-bold text-gray-900 dark:text-white">
          Métricas de Rendimiento
        </h2>
        <p className="text-gray-600 dark:text-gray-400">
          Análisis detallado del rendimiento del sistema offline
        </p>
      </div>

      {metrics && (
        <>
          {/* Métricas principales */}
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4">
            <div className="bg-white dark:bg-gray-800 rounded-lg border border-gray-200 dark:border-gray-700 p-6">
              <div className="flex items-center justify-between">
                <div>
                  <p className="text-sm text-gray-600 dark:text-gray-400">Tasa de Éxito</p>
                  <p className="text-2xl font-bold text-green-600">
                    {metrics.successRate.toFixed(1)}%
                  </p>
                </div>
                <CheckCircle2 className="h-8 w-8 text-green-500" />
              </div>
            </div>

            <div className="bg-white dark:bg-gray-800 rounded-lg border border-gray-200 dark:border-gray-700 p-6">
              <div className="flex items-center justify-between">
                <div>
                  <p className="text-sm text-gray-600 dark:text-gray-400">Tiempo Promedio</p>
                  <p className="text-2xl font-bold text-blue-600">
                    {metrics.averageSyncTime.toFixed(1)}s
                  </p>
                </div>
                <RefreshCw className="h-8 w-8 text-blue-500" />
              </div>
            </div>

            <div className="bg-white dark:bg-gray-800 rounded-lg border border-gray-200 dark:border-gray-700 p-6">
              <div className="flex items-center justify-between">
                <div>
                  <p className="text-sm text-gray-600 dark:text-gray-400">Registros</p>
                  <p className="text-2xl font-bold text-purple-600">
                    {metrics.databaseSize}
                  </p>
                </div>
                <Package className="h-8 w-8 text-purple-500" />
              </div>
            </div>

            <div className="bg-white dark:bg-gray-800 rounded-lg border border-gray-200 dark:border-gray-700 p-6">
              <div className="flex items-center justify-between">
                <div>
                  <p className="text-sm text-gray-600 dark:text-gray-400">Estado General</p>
                  <p className={`text-lg font-semibold ${
                    isGoodPerformance ? 'text-green-600' : 'text-orange-600'
                  }`}>
                    {isGoodPerformance ? 'Óptimo' : 'Mejorable'}
                  </p>
                </div>
                <BarChart3 className={`h-8 w-8 ${
                  isGoodPerformance ? 'text-green-500' : 'text-orange-500'
                }`} />
              </div>
            </div>
          </div>

          {/* Detalles adicionales */}
          <div className="bg-white dark:bg-gray-800 rounded-lg border border-gray-200 dark:border-gray-700 p-6">
            <h3 className="text-lg font-semibold text-gray-900 dark:text-white mb-4">
              Detalles del Sistema
            </h3>
            
            <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
              <div>
                <h4 className="font-medium text-gray-900 dark:text-white mb-2">Almacenamiento</h4>
                <div className="space-y-2">
                  <div className="flex justify-between">
                    <span className="text-sm text-gray-600 dark:text-gray-400">Registros almacenados</span>
                    <span className="font-medium">{metrics.databaseSize}</span>
                  </div>
                  <div className="flex justify-between">
                    <span className="text-sm text-gray-600 dark:text-gray-400">Tamaño de cola</span>
                    <span className="font-medium">{metrics.queueSize}</span>
                  </div>
                  <div className="flex justify-between">
                    <span className="text-sm text-gray-600 dark:text-gray-400">Conflictos pendientes</span>
                    <span className="font-medium">{metrics.conflictCount}</span>
                  </div>
                </div>
              </div>

              <div>
                <h4 className="font-medium text-gray-900 dark:text-white mb-2">Red</h4>
                <div className="space-y-2">
                  <div className="flex justify-between">
                    <span className="text-sm text-gray-600 dark:text-gray-400">Calidad actual</span>
                    <span className="font-medium capitalize">{networkQuality}</span>
                  </div>
                  <div className="flex justify-between">
                    <span className="text-sm text-gray-600 dark:text-gray-400">Historial de sync</span>
                    <span className="font-medium">{metrics.syncHistory.length}</span>
                  </div>
                  <div className="flex justify-between">
                    <span className="text-sm text-gray-600 dark:text-gray-400">Ancho de banda</span>
                    <span className="font-medium">
                      {metrics.networkBandwidth > 0 
                        ? `${(metrics.networkBandwidth / 1024 / 1024).toFixed(1)} Mbps`
                        : 'Calculando...'
                      }
                    </span>
                  </div>
                </div>
              </div>
            </div>
          </div>
        </>
      )}
    </div>
  );
}

// ====================
// PANEL DE CONFIGURACIÓN
// ====================

function OfflineSettingsPanel() {
  const { config, updateConfig, resetConfig, isModified } = useOfflineConfig();
  const { sync } = useOfflineSync();
  const [saving, setSaving] = useState(false);

  const handleSave = async () => {
    setSaving(true);
    try {
      await new Promise(resolve => setTimeout(resolve, 500));
    } finally {
      setSaving(false);
    }
  };

  const handleForceSync = async () => {
    await sync();
  };

  return (
    <div className="space-y-6">
      <div>
        <h2 className="text-2xl font-bold text-gray-900 dark:text-white">
          Configuración del Sistema Offline
        </h2>
        <p className="text-gray-600 dark:text-gray-400">
          Personaliza el comportamiento del sistema de sincronización
        </p>
      </div>

      {/* Sincronización automática */}
      <div className="bg-white dark:bg-gray-800 rounded-lg border border-gray-200 dark:border-gray-700 p-6">
        <h3 className="text-lg font-semibold text-gray-900 dark:text-white mb-4">
          Sincronización Automática
        </h3>
        
        <div className="space-y-4">
          <div className="flex items-center justify-between">
            <div>
              <label className="text-sm font-medium text-gray-900 dark:text-white">
                Sincronización automática
              </label>
              <p className="text-xs text-gray-600 dark:text-gray-400">
                Permite sincronizar automáticamente cuando hay cambios
              </p>
            </div>
            <input
              type="checkbox"
              checked={config.autoSync}
              onChange={(e) => updateConfig({ autoSync: e.target.checked })}
              className="h-4 w-4 text-blue-600 rounded border-gray-300"
            />
          </div>

          <div className="flex items-center justify-between">
            <div>
              <label className="text-sm font-medium text-gray-900 dark:text-white">
                Sincronizar al conectar
              </label>
              <p className="text-xs text-gray-600 dark:text-gray-400">
                Sincroniza automáticamente cuando se recupera la conexión
              </p>
            </div>
            <input
              type="checkbox"
              checked={config.syncOnConnect}
              onChange={(e) => updateConfig({ syncOnConnect: e.target.checked })}
              className="h-4 w-4 text-blue-600 rounded border-gray-300"
            />
          </div>

          <div>
            <label className="text-sm font-medium text-gray-900 dark:text-white block mb-2">
              Intervalo de sincronización
            </label>
            <select
              value={config.syncInterval}
              onChange={(e) => updateConfig({ syncInterval: parseInt(e.target.value) })}
              className="w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500"
            >
              <option value={15000}>15 segundos</option>
              <option value={30000}>30 segundos</option>
              <option value={60000}>1 minuto</option>
              <option value={300000}>5 minutos</option>
              <option value={600000}>10 minutos</option>
            </select>
          </div>
        </div>
      </div>

      {/* Configuración de red */}
      <div className="bg-white dark:bg-gray-800 rounded-lg border border-gray-200 dark:border-gray-700 p-6">
        <h3 className="text-lg font-semibold text-gray-900 dark:text-white mb-4">
          Optimización de Red
        </h3>
        
        <div className="space-y-4">
          <div className="flex items-center justify-between">
            <div>
              <label className="text-sm font-medium text-gray-900 dark:text-white">
                Compresión de datos
              </label>
              <p className="text-xs text-gray-600 dark:text-gray-400">
                Reduce el uso de ancho de banda comprimiendo datos
              </p>
            </div>
            <input
              type="checkbox"
              checked={config.compressionEnabled}
              onChange={(e) => updateConfig({ compressionEnabled: e.target.checked })}
              className="h-4 w-4 text-blue-600 rounded border-gray-300"
            />
          </div>

          <div>
            <label className="text-sm font-medium text-gray-900 dark:text-white block mb-2">
              Tamaño de lote
            </label>
            <p className="text-xs text-gray-600 dark:text-gray-400 mb-2">
              Número de registros a procesar por lote
            </p>
            <input
              type="range"
              min="1"
              max="50"
              value={config.batchSize}
              onChange={(e) => updateConfig({ batchSize: parseInt(e.target.value) })}
              className="w-full"
            />
            <div className="flex justify-between text-xs text-gray-500">
              <span>1</span>
              <span className="font-medium">{config.batchSize}</span>
              <span>50</span>
            </div>
          </div>
        </div>
      </div>

      {/* Acciones */}
      <div className="flex gap-4">
        <Button 
          onClick={handleSave}
          disabled={!isModified || saving}
          className="gap-2"
        >
          <CheckCircle2 className="h-4 w-4" />
          {saving ? 'Guardando...' : 'Guardar Configuración'}
        </Button>

        <Button 
          variant="secondary"
          onClick={resetConfig}
          disabled={!isModified}
        >
          Restaurar Predeterminados
        </Button>

        <Button 
          variant="outline"
          onClick={handleForceSync}
          className="gap-2"
        >
          <RefreshCw className="h-4 w-4" />
          Forzar Sincronización
        </Button>
      </div>
    </div>
  );
}

// ====================
// COMPONENTE DE EXPORTACIÓN
// ====================

export default OfflineInventoryIntegration;
