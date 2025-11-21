import { useEffect, useState } from 'react';
import { supabase } from '../lib/supabase';
import { RefreshCw, CheckCircle, XCircle, Clock, Loader2, Settings as SettingsIcon } from 'lucide-react';

export default function NavisionPage() {
  const [syncLogs, setSyncLogs] = useState<any[]>([]);
  const [config, setConfig] = useState<any>({});
  const [loading, setLoading] = useState(false);
  const [syncing, setSyncing] = useState(false);

  const fetchSyncLogs = async () => {
    const { data } = await supabase
      .from('navison_sync_log')
      .select('*')
      .order('created_at', { ascending: false })
      .limit(10);

    setSyncLogs(data || []);
  };

  const fetchConfig = async () => {
    const { data } = await supabase
      .from('system_config')
      .select('*')
      .in('category', ['navison_integration']);

    const configObj: any = {};
    data?.forEach((item) => {
      configObj[item.config_key] = item.config_value;
    });
    setConfig(configObj);
  };

  useEffect(() => {
    fetchSyncLogs();
    fetchConfig();
  }, []);

  const handleSync = async (direction: string) => {
    setSyncing(true);

    try {
      const { data, error } = await supabase.functions.invoke('navison-sync', {
        body: { direction, entity_type: 'items' },
      });

      if (error) throw error;

      alert(data.message || 'Sincronización completada');
      await fetchSyncLogs();
    } catch (error: any) {
      alert('Error en sincronización: ' + error.message);
    } finally {
      setSyncing(false);
    }
  };

  const isEnabled = config.navison_enabled === 'true' || config.navison_enabled === true;

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold text-gray-900">Sincronización Navison</h1>
        <p className="text-gray-600">Integración con Microsoft Dynamics NAV/Business Central</p>
      </div>

      {/* Estado de la integración */}
      <div className="bg-white rounded-xl shadow-sm border border-gray-200 p-6">
        <div className="flex items-center justify-between mb-6">
          <div>
            <h2 className="text-lg font-semibold text-gray-900 mb-2">Estado de Integración</h2>
            <div className="flex items-center gap-2">
              {isEnabled ? (
                <>
                  <CheckCircle className="text-green-600" size={20} />
                  <span className="text-green-600 font-medium">Habilitada</span>
                </>
              ) : (
                <>
                  <XCircle className="text-gray-400" size={20} />
                  <span className="text-gray-600">Deshabilitada</span>
                </>
              )}
            </div>
          </div>
          <SettingsIcon className="text-gray-400" size={32} />
        </div>

        {isEnabled && (
          <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
            <button
              onClick={() => handleSync('to_navison')}
              disabled={syncing}
              className="flex items-center justify-center gap-2 px-4 py-3 bg-blue-600 hover:bg-blue-700 text-white rounded-lg transition-colors disabled:opacity-50"
            >
              {syncing ? <Loader2 className="animate-spin" size={20} /> : <RefreshCw size={20} />}
              Enviar a Navison
            </button>

            <button
              onClick={() => handleSync('from_navison')}
              disabled={syncing}
              className="flex items-center justify-center gap-2 px-4 py-3 bg-green-600 hover:bg-green-700 text-white rounded-lg transition-colors disabled:opacity-50"
            >
              {syncing ? <Loader2 className="animate-spin" size={20} /> : <RefreshCw size={20} />}
              Recibir de Navison
            </button>

            <button
              onClick={() => handleSync('both')}
              disabled={syncing}
              className="flex items-center justify-center gap-2 px-4 py-3 bg-purple-600 hover:bg-purple-700 text-white rounded-lg transition-colors disabled:opacity-50"
            >
              {syncing ? <Loader2 className="animate-spin" size={20} /> : <RefreshCw size={20} />}
              Sincronización Completa
            </button>
          </div>
        )}

        {!isEnabled && (
          <div className="bg-yellow-50 border border-yellow-200 rounded-lg p-4">
            <p className="text-yellow-800 text-sm">
              La integración con Navison está deshabilitada. Habilítela en la configuración del sistema.
            </p>
          </div>
        )}
      </div>

      {/* Historial de sincronización */}
      <div className="bg-white rounded-xl shadow-sm border border-gray-200 overflow-hidden">
        <div className="px-6 py-4 border-b border-gray-200">
          <h2 className="text-lg font-semibold text-gray-900">Historial de Sincronizaciones</h2>
        </div>

        <div className="overflow-x-auto">
          <table className="w-full">
            <thead className="bg-gray-50">
              <tr>
                <th className="px-6 py-3 text-left text-xs font-medium text-gray-700 uppercase">
                  Fecha
                </th>
                <th className="px-6 py-3 text-left text-xs font-medium text-gray-700 uppercase">
                  Tipo
                </th>
                <th className="px-6 py-3 text-left text-xs font-medium text-gray-700 uppercase">
                  Dirección
                </th>
                <th className="px-6 py-3 text-left text-xs font-medium text-gray-700 uppercase">
                  Procesados
                </th>
                <th className="px-6 py-3 text-left text-xs font-medium text-gray-700 uppercase">
                  Exitosos
                </th>
                <th className="px-6 py-3 text-left text-xs font-medium text-gray-700 uppercase">
                  Fallidos
                </th>
                <th className="px-6 py-3 text-left text-xs font-medium text-gray-700 uppercase">
                  Estado
                </th>
              </tr>
            </thead>
            <tbody className="divide-y divide-gray-200">
              {syncLogs.map((log) => (
                <tr key={log.id} className="hover:bg-gray-50">
                  <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-700">
                    {new Date(log.started_at).toLocaleString('es-ES')}
                  </td>
                  <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-700">
                    {log.sync_type}
                  </td>
                  <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-700">
                    {log.direction === 'to_navison' ? 'Envío' : log.direction === 'from_navison' ? 'Recepción' : 'Bidireccional'}
                  </td>
                  <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-700">
                    {log.records_processed}
                  </td>
                  <td className="px-6 py-4 whitespace-nowrap text-sm text-green-600">
                    {log.records_success}
                  </td>
                  <td className="px-6 py-4 whitespace-nowrap text-sm text-red-600">
                    {log.records_failed}
                  </td>
                  <td className="px-6 py-4 whitespace-nowrap">
                    <span
                      className={`inline-flex px-2 py-1 text-xs font-medium rounded-full ${
                        log.status === 'success'
                          ? 'bg-green-100 text-green-800'
                          : log.status === 'error'
                          ? 'bg-red-100 text-red-800'
                          : 'bg-yellow-100 text-yellow-800'
                      }`}
                    >
                      {log.status}
                    </span>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>

          {syncLogs.length === 0 && (
            <div className="text-center py-12 text-gray-500">
              No hay registros de sincronización
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
