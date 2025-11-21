import React, { useState, useEffect } from 'react';
import { 
  Key, 
  Plus, 
  Copy, 
  Eye, 
  EyeOff, 
  Trash2, 
  Activity,
  TrendingUp,
  Code,
  Shield
} from 'lucide-react';
import { supabase } from '../lib/supabase';

interface APIKey {
  id: string;
  key_name: string;
  api_key: string;
  key_type: string;
  is_active: boolean;
  usage_count: number;
  last_used_at: string;
  created_at: string;
}

export default function EnterpriseAPIsPage() {
  const [apiKeys, setApiKeys] = useState<APIKey[]>([]);
  const [loading, setLoading] = useState(true);
  const [showCreateModal, setShowCreateModal] = useState(false);
  const [newKey, setNewKey] = useState<any>(null);
  const [stats, setStats] = useState<any>(null);
  const [selectedKey, setSelectedKey] = useState<string | null>(null);

  // Cargar API keys
  useEffect(() => {
    loadAPIKeys();
    loadStats();
  }, []);

  const loadAPIKeys = async () => {
    setLoading(true);
    try {
      const { data: { user } } = await supabase.auth.getUser();
      if (!user) return;

      const response = await fetch(
        `https://ihxondlqswejvynileap.supabase.co/functions/v1/api-manager-enterprise`,
        {
          method: 'POST',
          headers: {
            'Content-Type': 'application/json',
            'Authorization': `Bearer ${(await supabase.auth.getSession()).data.session?.access_token}`
          },
          body: JSON.stringify({ action: 'list' })
        }
      );

      if (response.ok) {
        const result = await response.json();
        if (result.success) {
          setApiKeys(result.data);
        }
      }
    } catch (error) {
      console.error('Error loading API keys:', error);
    } finally {
      setLoading(false);
    }
  };

  const loadStats = async () => {
    try {
      const { data: { user } } = await supabase.auth.getUser();
      if (!user) return;

      const response = await fetch(
        `https://ihxondlqswejvynileap.supabase.co/functions/v1/api-manager-enterprise`,
        {
          method: 'POST',
          headers: {
            'Content-Type': 'application/json',
            'Authorization': `Bearer ${(await supabase.auth.getSession()).data.session?.access_token}`
          },
          body: JSON.stringify({ action: 'stats' })
        }
      );

      if (response.ok) {
        const result = await response.json();
        if (result.success) {
          setStats(result.data);
        }
      }
    } catch (error) {
      console.error('Error loading stats:', error);
    }
  };

  const createAPIKey = async (keyName: string, keyType: string, rateLimitPerMinute: number) => {
    try {
      const { data: { user } } = await supabase.auth.getUser();
      if (!user) return;

      const response = await fetch(
        `https://ihxondlqswejvynileap.supabase.co/functions/v1/api-manager-enterprise`,
        {
          method: 'POST',
          headers: {
            'Content-Type': 'application/json',
            'Authorization': `Bearer ${(await supabase.auth.getSession()).data.session?.access_token}`
          },
          body: JSON.stringify({
            action: 'create',
            data: {
              keyName,
              keyType,
              permissions: { read: true, write: true },
              rateLimitPerMinute
            }
          })
        }
      );

      if (response.ok) {
        const result = await response.json();
        if (result.success) {
          setNewKey(result.data);
          loadAPIKeys();
        }
      }
    } catch (error) {
      console.error('Error creating API key:', error);
    }
  };

  const copyToClipboard = (text: string) => {
    navigator.clipboard.writeText(text);
    alert('Copiado al portapapeles');
  };

  return (
    <div className="min-h-screen bg-gray-50 p-6">
      {/* Header */}
      <div className="mb-8">
        <h1 className="text-3xl font-bold text-gray-900 flex items-center gap-3">
          <Key className="h-8 w-8 text-blue-600" />
          APIs Enterprise
        </h1>
        <p className="mt-2 text-gray-600">
          Gestiona tus API keys, monitorea el uso y accede a la documentación
        </p>
      </div>

      {/* Stats Grid */}
      {stats && (
        <div className="grid grid-cols-1 md:grid-cols-4 gap-6 mb-8">
          <div className="bg-white p-6 rounded-lg shadow">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-sm text-gray-600">Requests Hoy</p>
                <p className="text-2xl font-bold text-gray-900">
                  {stats.total_requests_today.toLocaleString()}
                </p>
              </div>
              <Activity className="h-10 w-10 text-blue-500" />
            </div>
          </div>

          <div className="bg-white p-6 rounded-lg shadow">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-sm text-gray-600">Requests Mes</p>
                <p className="text-2xl font-bold text-gray-900">
                  {stats.total_requests_month.toLocaleString()}
                </p>
              </div>
              <TrendingUp className="h-10 w-10 text-green-500" />
            </div>
          </div>

          <div className="bg-white p-6 rounded-lg shadow">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-sm text-gray-600">API Keys Activas</p>
                <p className="text-2xl font-bold text-gray-900">
                  {stats.active_keys}
                </p>
              </div>
              <Shield className="h-10 w-10 text-purple-500" />
            </div>
          </div>

          <div className="bg-white p-6 rounded-lg shadow">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-sm text-gray-600">Tiempo Respuesta</p>
                <p className="text-2xl font-bold text-gray-900">
                  {stats.average_response_time_ms}ms
                </p>
              </div>
              <Code className="h-10 w-10 text-orange-500" />
            </div>
          </div>
        </div>
      )}

      {/* API Keys List */}
      <div className="bg-white rounded-lg shadow mb-8">
        <div className="p-6 border-b border-gray-200 flex justify-between items-center">
          <h2 className="text-xl font-semibold text-gray-900">API Keys</h2>
          <button
            onClick={() => setShowCreateModal(true)}
            className="flex items-center gap-2 px-4 py-2 bg-blue-600 text-white rounded-lg hover:bg-blue-700 transition-colors"
          >
            <Plus className="h-5 w-5" />
            Crear API Key
          </button>
        </div>

        {loading ? (
          <div className="p-12 text-center">
            <div className="inline-block animate-spin rounded-full h-12 w-12 border-b-2 border-blue-600"></div>
            <p className="mt-4 text-gray-600">Cargando API keys...</p>
          </div>
        ) : apiKeys.length === 0 ? (
          <div className="p-12 text-center">
            <Key className="h-16 w-16 text-gray-400 mx-auto mb-4" />
            <p className="text-gray-600">No tienes API keys creadas</p>
            <button
              onClick={() => setShowCreateModal(true)}
              className="mt-4 text-blue-600 hover:text-blue-700"
            >
              Crear tu primera API key
            </button>
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full">
              <thead className="bg-gray-50">
                <tr>
                  <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase">Nombre</th>
                  <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase">API Key</th>
                  <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase">Tipo</th>
                  <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase">Uso</th>
                  <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase">Último Uso</th>
                  <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase">Estado</th>
                  <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase">Acciones</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-gray-200">
                {apiKeys.map((key) => (
                  <tr key={key.id} className="hover:bg-gray-50">
                    <td className="px-6 py-4">
                      <p className="font-medium text-gray-900">{key.key_name}</p>
                      <p className="text-sm text-gray-500">Creada el {new Date(key.created_at).toLocaleDateString()}</p>
                    </td>
                    <td className="px-6 py-4">
                      <div className="flex items-center gap-2">
                        <code className="text-sm bg-gray-100 px-2 py-1 rounded">
                          {selectedKey === key.id ? key.api_key : `${key.api_key.substring(0, 20)}...`}
                        </code>
                        <button
                          onClick={() => setSelectedKey(selectedKey === key.id ? null : key.id)}
                          className="text-gray-400 hover:text-gray-600"
                        >
                          {selectedKey === key.id ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
                        </button>
                        <button
                          onClick={() => copyToClipboard(key.api_key)}
                          className="text-gray-400 hover:text-gray-600"
                        >
                          <Copy className="h-4 w-4" />
                        </button>
                      </div>
                    </td>
                    <td className="px-6 py-4">
                      <span className="px-2 py-1 text-xs bg-blue-100 text-blue-800 rounded-full">
                        {key.key_type.toUpperCase()}
                      </span>
                    </td>
                    <td className="px-6 py-4">
                      <p className="text-sm text-gray-900">{key.usage_count.toLocaleString()}</p>
                      <p className="text-xs text-gray-500">requests</p>
                    </td>
                    <td className="px-6 py-4">
                      <p className="text-sm text-gray-600">
                        {new Date(key.last_used_at).toLocaleString()}
                      </p>
                    </td>
                    <td className="px-6 py-4">
                      <span className={`px-2 py-1 text-xs rounded-full ${
                        key.is_active 
                          ? 'bg-green-100 text-green-800' 
                          : 'bg-red-100 text-red-800'
                      }`}>
                        {key.is_active ? 'Activa' : 'Inactiva'}
                      </span>
                    </td>
                    <td className="px-6 py-4">
                      <button
                        onClick={() => {
                          if (confirm('¿Estás seguro de revocar esta API key?')) {
                            // Implementar revocación
                          }
                        }}
                        className="text-red-600 hover:text-red-700"
                      >
                        <Trash2 className="h-5 w-5" />
                      </button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>

      {/* Top Endpoints */}
      {stats && stats.top_endpoints && (
        <div className="bg-white rounded-lg shadow">
          <div className="p-6 border-b border-gray-200">
            <h2 className="text-xl font-semibold text-gray-900">Endpoints Más Usados</h2>
          </div>
          <div className="p-6">
            <div className="space-y-4">
              {stats.top_endpoints.map((endpoint: any, index: number) => (
                <div key={index} className="flex items-center justify-between">
                  <div className="flex-1">
                    <p className="font-medium text-gray-900">{endpoint.endpoint}</p>
                    <div className="mt-1 w-full bg-gray-200 rounded-full h-2">
                      <div
                        className="bg-blue-600 h-2 rounded-full"
                        style={{ width: `${(endpoint.requests / stats.top_endpoints[0].requests) * 100}%` }}
                      ></div>
                    </div>
                  </div>
                  <div className="ml-6 text-right">
                    <p className="text-sm font-medium text-gray-900">{endpoint.requests.toLocaleString()}</p>
                    <p className="text-xs text-gray-500">{endpoint.avg_time_ms}ms avg</p>
                  </div>
                </div>
              ))}
            </div>
          </div>
        </div>
      )}

      {/* Modal Crear API Key */}
      {showCreateModal && (
        <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center p-4 z-50">
          <div className="bg-white rounded-lg max-w-md w-full p-6">
            <h3 className="text-xl font-semibold mb-4">Crear Nueva API Key</h3>
            <form
              onSubmit={(e) => {
                e.preventDefault();
                const form = e.target as HTMLFormElement;
                const keyName = (form.elements.namedItem('keyName') as HTMLInputElement).value;
                const keyType = (form.elements.namedItem('keyType') as HTMLSelectElement).value;
                const rateLimit = parseInt((form.elements.namedItem('rateLimit') as HTMLInputElement).value);
                createAPIKey(keyName, keyType, rateLimit);
                setShowCreateModal(false);
              }}
            >
              <div className="space-y-4">
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-1">
                    Nombre de la Key
                  </label>
                  <input
                    type="text"
                    name="keyName"
                    required
                    className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent"
                    placeholder="Production API Key"
                  />
                </div>

                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-1">
                    Tipo
                  </label>
                  <select
                    name="keyType"
                    className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent"
                  >
                    <option value="rest">REST API</option>
                    <option value="graphql">GraphQL</option>
                    <option value="websocket">WebSocket</option>
                  </select>
                </div>

                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-1">
                    Rate Limit (requests/min)
                  </label>
                  <input
                    type="number"
                    name="rateLimit"
                    defaultValue="100"
                    min="1"
                    max="10000"
                    className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent"
                  />
                </div>
              </div>

              <div className="mt-6 flex gap-3">
                <button
                  type="button"
                  onClick={() => setShowCreateModal(false)}
                  className="flex-1 px-4 py-2 border border-gray-300 rounded-lg hover:bg-gray-50"
                >
                  Cancelar
                </button>
                <button
                  type="submit"
                  className="flex-1 px-4 py-2 bg-blue-600 text-white rounded-lg hover:bg-blue-700"
                >
                  Crear
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Modal Mostrar Nueva Key */}
      {newKey && (
        <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center p-4 z-50">
          <div className="bg-white rounded-lg max-w-2xl w-full p-6">
            <h3 className="text-xl font-semibold mb-4 text-green-600">API Key Creada Exitosamente</h3>
            <div className="bg-yellow-50 border border-yellow-200 rounded-lg p-4 mb-4">
              <p className="text-sm text-yellow-800">
                ⚠ Guarda estos valores de forma segura. No se volverán a mostrar.
              </p>
            </div>

            <div className="space-y-4">
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">API Key</label>
                <div className="flex gap-2">
                  <code className="flex-1 bg-gray-100 px-3 py-2 rounded text-sm">
                    {newKey.api_key}
                  </code>
                  <button
                    onClick={() => copyToClipboard(newKey.api_key)}
                    className="px-3 py-2 bg-gray-200 rounded hover:bg-gray-300"
                  >
                    <Copy className="h-5 w-5" />
                  </button>
                </div>
              </div>

              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">API Secret</label>
                <div className="flex gap-2">
                  <code className="flex-1 bg-gray-100 px-3 py-2 rounded text-sm">
                    {newKey.api_secret}
                  </code>
                  <button
                    onClick={() => copyToClipboard(newKey.api_secret)}
                    className="px-3 py-2 bg-gray-200 rounded hover:bg-gray-300"
                  >
                    <Copy className="h-5 w-5" />
                  </button>
                </div>
              </div>
            </div>

            <button
              onClick={() => setNewKey(null)}
              className="mt-6 w-full px-4 py-2 bg-blue-600 text-white rounded-lg hover:bg-blue-700"
            >
              Entendido
            </button>
          </div>
        </div>
      )}
    </div>
  );
}
