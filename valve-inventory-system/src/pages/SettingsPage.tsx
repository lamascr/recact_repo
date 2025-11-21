import { useEffect, useState } from 'react';
import { supabase } from '../lib/supabase';
import { Settings as SettingsIcon, Save, Loader2, Shield, Bell, Cloud, Palette, Database } from 'lucide-react';
import { ThemeToggle } from '../features/theme/ThemeToggle';
import { TwoFactorSetup } from '../features/two-factor-auth/TwoFactorAuth';
import { NotificationSettings } from '../features/notifications/PushNotifications';
import { OfflineSyncSettings } from '../features/offline-sync/OfflineSync';

type TabType = 'general' | 'theme' | 'security' | 'notifications' | 'offline';

export default function SettingsPage() {
  const [activeTab, setActiveTab] = useState<TabType>('general');
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [userId, setUserId] = useState<string>('');
  const [config, setConfig] = useState<any>({
    company_name: 'ValveTech Solutions',
    default_currency: 'USD',
    default_language: 'es',
    timezone: 'America/Mexico_City',
    low_stock_percentage: 30,
    critical_stock_percentage: 10,
    send_email_alerts: true,
    navison_api_url: 'https://api.businesscentral.dynamics.com/v2.0',
    navison_enabled: false,
    navison_tenant_id: '',
    navison_client_id: '',
    navison_client_secret: '',
    navison_sync_interval: 5,
    navison_auto_sync: false,
  });

  useEffect(() => {
    fetchConfig();
    fetchUserId();
  }, []);

  const fetchUserId = async () => {
    const { data: { user } } = await supabase.auth.getUser();
    if (user) {
      setUserId(user.id);
    }
  };

  const fetchConfig = async () => {
    try {
      const { data, error } = await supabase
        .from('system_config')
        .select('*');

      if (error) throw error;

      const configObj: any = { ...config };
      data?.forEach((item) => {
        let value = item.config_value;
        if (typeof value === 'string') {
          try {
            value = JSON.parse(value);
          } catch {
            // Si no es JSON válido, usar tal cual
          }
        }
        configObj[item.config_key] = value;
      });

      setConfig(configObj);
    } catch (error) {
      console.error('Error fetching config:', error);
    } finally {
      setLoading(false);
    }
  };

  const handleSave = async () => {
    setSaving(true);

    try {
      const configUpdates = [
        { config_key: 'company_name', config_value: JSON.stringify(config.company_name), category: 'system' },
        { config_key: 'default_currency', config_value: JSON.stringify(config.default_currency), category: 'system' },
        { config_key: 'default_language', config_value: JSON.stringify(config.default_language), category: 'system' },
        { config_key: 'timezone', config_value: JSON.stringify(config.timezone), category: 'system' },
        { config_key: 'low_stock_percentage', config_value: JSON.stringify(config.low_stock_percentage), category: 'alerts' },
        { config_key: 'critical_stock_percentage', config_value: JSON.stringify(config.critical_stock_percentage), category: 'alerts' },
        { config_key: 'send_email_alerts', config_value: JSON.stringify(config.send_email_alerts), category: 'alerts' },
        { config_key: 'navison_api_url', config_value: JSON.stringify(config.navison_api_url), category: 'navison_integration' },
        { config_key: 'navison_enabled', config_value: JSON.stringify(config.navison_enabled), category: 'navison_integration' },
        { config_key: 'navison_tenant_id', config_value: JSON.stringify(config.navison_tenant_id), category: 'navison_integration' },
        { config_key: 'navison_client_id', config_value: JSON.stringify(config.navison_client_id), category: 'navison_integration' },
        { config_key: 'navison_client_secret', config_value: JSON.stringify(config.navison_client_secret), category: 'navison_integration' },
        { config_key: 'navison_sync_interval', config_value: JSON.stringify(config.navison_sync_interval), category: 'navison_integration' },
        { config_key: 'navison_auto_sync', config_value: JSON.stringify(config.navison_auto_sync), category: 'navison_integration' },
      ];

      for (const item of configUpdates) {
        const { error } = await supabase
          .from('system_config')
          .upsert(item, {
            onConflict: 'config_key',
          });

        if (error) throw error;
      }

      alert('Configuración guardada exitosamente');
    } catch (error: any) {
      alert('Error al guardar configuración: ' + error.message);
    } finally {
      setSaving(false);
    }
  };

  const tabs = [
    { id: 'general', name: 'General', icon: Database },
    { id: 'theme', name: 'Apariencia', icon: Palette },
    { id: 'security', name: 'Seguridad', icon: Shield },
    { id: 'notifications', name: 'Notificaciones', icon: Bell },
    { id: 'offline', name: 'Modo Offline', icon: Cloud },
  ];

  if (loading) {
    return (
      <div className="min-h-screen flex items-center justify-center">
        <Loader2 className="h-8 w-8 animate-spin text-blue-600" />
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-gray-50 dark:bg-gray-900 py-8 px-4">
      <div className="max-w-6xl mx-auto">
        {/* Header */}
        <div className="mb-8">
          <div className="flex items-center gap-3 mb-2">
            <SettingsIcon className="h-8 w-8 text-blue-600 dark:text-blue-400" />
            <h1 className="text-3xl font-bold text-gray-900 dark:text-white">
              Configuración del Sistema
            </h1>
          </div>
          <p className="text-gray-600 dark:text-gray-400">
            Gestiona las preferencias y configuraciones del sistema
          </p>
        </div>

        {/* Tabs */}
        <div className="bg-white dark:bg-gray-800 rounded-lg shadow-lg overflow-hidden">
          <div className="border-b border-gray-200 dark:border-gray-700">
            <nav className="flex overflow-x-auto">
              {tabs.map((tab) => (
                <button
                  key={tab.id}
                  onClick={() => setActiveTab(tab.id as TabType)}
                  className={`flex items-center gap-2 px-6 py-4 font-medium text-sm whitespace-nowrap border-b-2 transition-colors ${
                    activeTab === tab.id
                      ? 'border-blue-600 text-blue-600 dark:text-blue-400'
                      : 'border-transparent text-gray-600 dark:text-gray-400 hover:text-gray-900 dark:hover:text-gray-300'
                  }`}
                >
                  <tab.icon className="h-5 w-5" />
                  {tab.name}
                </button>
              ))}
            </nav>
          </div>

          <div className="p-6">
            {/* Tab: General */}
            {activeTab === 'general' && (
              <div className="space-y-6">
                <h2 className="text-xl font-semibold mb-4 dark:text-white">Configuración General</h2>
                
                {/* Configuración de la empresa */}
                <div className="space-y-4">
                  <h3 className="font-medium text-gray-900 dark:text-white">Información de la Empresa</h3>
                  <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                    <div>
                      <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-2">
                        Nombre de la Empresa
                      </label>
                      <input
                        type="text"
                        value={config.company_name}
                        onChange={(e) => setConfig({ ...config, company_name: e.target.value })}
                        className="w-full px-3 py-2 border border-gray-300 dark:border-gray-600 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent dark:bg-gray-700 dark:text-white"
                      />
                    </div>
                    <div>
                      <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-2">
                        Moneda Predeterminada
                      </label>
                      <select
                        value={config.default_currency}
                        onChange={(e) => setConfig({ ...config, default_currency: e.target.value })}
                        className="w-full px-3 py-2 border border-gray-300 dark:border-gray-600 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent dark:bg-gray-700 dark:text-white"
                      >
                        <option value="USD">USD - Dólar Estadounidense</option>
                        <option value="MXN">MXN - Peso Mexicano</option>
                        <option value="EUR">EUR - Euro</option>
                      </select>
                    </div>
                    <div>
                      <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-2">
                        Idioma Predeterminado
                      </label>
                      <select
                        value={config.default_language}
                        onChange={(e) => setConfig({ ...config, default_language: e.target.value })}
                        className="w-full px-3 py-2 border border-gray-300 dark:border-gray-600 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent dark:bg-gray-700 dark:text-white"
                      >
                        <option value="es">Español</option>
                        <option value="en">English</option>
                      </select>
                    </div>
                    <div>
                      <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-2">
                        Zona Horaria
                      </label>
                      <select
                        value={config.timezone}
                        onChange={(e) => setConfig({ ...config, timezone: e.target.value })}
                        className="w-full px-3 py-2 border border-gray-300 dark:border-gray-600 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent dark:bg-gray-700 dark:text-white"
                      >
                        <option value="America/Mexico_City">Ciudad de México</option>
                        <option value="America/New_York">Nueva York</option>
                        <option value="Europe/Madrid">Madrid</option>
                      </select>
                    </div>
                  </div>
                </div>

                {/* Alertas de Stock */}
                <div className="space-y-4">
                  <h3 className="font-medium text-gray-900 dark:text-white">Alertas de Stock</h3>
                  <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                    <div>
                      <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-2">
                        % Stock Bajo
                      </label>
                      <input
                        type="number"
                        value={config.low_stock_percentage}
                        onChange={(e) => setConfig({ ...config, low_stock_percentage: Number(e.target.value) })}
                        className="w-full px-3 py-2 border border-gray-300 dark:border-gray-600 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent dark:bg-gray-700 dark:text-white"
                        min="0"
                        max="100"
                      />
                    </div>
                    <div>
                      <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-2">
                        % Stock Crítico
                      </label>
                      <input
                        type="number"
                        value={config.critical_stock_percentage}
                        onChange={(e) => setConfig({ ...config, critical_stock_percentage: Number(e.target.value) })}
                        className="w-full px-3 py-2 border border-gray-300 dark:border-gray-600 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent dark:bg-gray-700 dark:text-white"
                        min="0"
                        max="100"
                      />
                    </div>
                    <div className="flex items-center">
                      <label className="flex items-center space-x-2 cursor-pointer">
                        <input
                          type="checkbox"
                          checked={config.send_email_alerts}
                          onChange={(e) => setConfig({ ...config, send_email_alerts: e.target.checked })}
                          className="w-4 h-4 text-blue-600 border-gray-300 rounded focus:ring-blue-500"
                        />
                        <span className="text-sm font-medium text-gray-700 dark:text-gray-300">
                          Enviar alertas por email
                        </span>
                      </label>
                    </div>
                  </div>
                </div>

                {/* Botón guardar */}
                <div className="flex justify-end pt-4">
                  <button
                    onClick={handleSave}
                    disabled={saving}
                    className="flex items-center gap-2 px-6 py-2 bg-blue-600 text-white rounded-lg hover:bg-blue-700 transition-colors disabled:bg-gray-400"
                  >
                    {saving ? (
                      <>
                        <Loader2 className="h-5 w-5 animate-spin" />
                        Guardando...
                      </>
                    ) : (
                      <>
                        <Save className="h-5 w-5" />
                        Guardar Cambios
                      </>
                    )}
                  </button>
                </div>
              </div>
            )}

            {/* Tab: Tema */}
            {activeTab === 'theme' && (
              <div className="space-y-6">
                <h2 className="text-xl font-semibold mb-4 dark:text-white">Apariencia y Tema</h2>
                <div className="space-y-6">
                  <div>
                    <h3 className="font-medium mb-3 dark:text-white">Tema de Color</h3>
                    <ThemeToggle />
                    <p className="text-sm text-gray-600 dark:text-gray-400 mt-2">
                      Selecciona el tema que prefieras para la interfaz. El tema del sistema usa las preferencias de tu dispositivo.
                    </p>
                  </div>
                </div>
              </div>
            )}

            {/* Tab: Seguridad */}
            {activeTab === 'security' && userId && (
              <div className="space-y-6">
                <h2 className="text-xl font-semibold mb-4 dark:text-white">Seguridad</h2>
                <TwoFactorSetup
                  userId={userId}
                  onSuccess={() => alert('Configuración 2FA actualizada exitosamente')}
                  onError={(error) => alert(`Error: ${error}`)}
                />
              </div>
            )}

            {/* Tab: Notificaciones */}
            {activeTab === 'notifications' && (
              <div className="space-y-6">
                <h2 className="text-xl font-semibold mb-4 dark:text-white">Notificaciones</h2>
                <NotificationSettings />
              </div>
            )}

            {/* Tab: Offline */}
            {activeTab === 'offline' && (
              <div className="space-y-6">
                <h2 className="text-xl font-semibold mb-4 dark:text-white">Modo Offline</h2>
                <OfflineSyncSettings />
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
