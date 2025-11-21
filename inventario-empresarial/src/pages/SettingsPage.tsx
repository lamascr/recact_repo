import { useState, useEffect } from 'react';
import { useTranslation } from 'react-i18next';
import { NavigationBar } from '@/components/NavigationBar';
import { Button } from '@/components/Button';
import { Input } from '@/components/Input';
import { Modal } from '@/components/Modal';
import { RegionalSettingsSection } from '@/components/RegionalSettingsSection';
import RTLTestSuite from '@/components/RTLTestSuite';
import LanguageSelector from '@/components/LanguageSelector';
import { supabase } from '@/lib/supabase';
import { Building, Users, Zap, Bell, Shield, Globe, Plus, Trash2, Edit, Languages } from 'lucide-react';

export function SettingsPage() {
  const [activeTab, setActiveTab] = useState('general');
  const [users, setUsers] = useState<any[]>([]);
  const [showNewUserModal, setShowNewUserModal] = useState(false);
  const [loading, setLoading] = useState(false);
  
  const [settings, setSettings] = useState({
    company_name: '',
    language: 'es',
    timezone: 'America/Santiago',
    currency: 'USD',
  });

  const [integrations, setIntegrations] = useState({
    navision: { enabled: false, endpoint: '', apiKey: '' },
    office365: { enabled: false, clientId: '', tenantId: '' },
    printers: { enabled: false, devices: [] },
  });

  const [notifications, setNotifications] = useState({
    email_alerts: true,
    sms_alerts: false,
    low_stock: true,
    expiry_warnings: true,
    daily_reports: false,
  });

  const [security, setSecurity] = useState({
    require_2fa: false,
    password_expiry_days: 90,
    min_password_length: 8,
    session_timeout: 30,
  });

  const [newUser, setNewUser] = useState({
    email: '',
    full_name: '',
    role: 'user',
  });

  useEffect(() => {
    if (activeTab === 'users') {
      loadUsers();
    } else if (activeTab === 'general') {
      loadGeneralSettings();
    } else if (activeTab === 'regional') {
      // La configuración regional se maneja internamente
    } else if (activeTab === 'integrations') {
      loadIntegrations();
    } else if (activeTab === 'notifications') {
      loadNotifications();
    } else if (activeTab === 'security') {
      loadSecurity();
    }
  }, [activeTab]);

  // Cargar configuraciones desde base de datos
  async function loadGeneralSettings() {
    try {
      const { data } = await supabase
        .from('system_config')
        .select('config_value')
        .eq('config_key', 'general_settings')
        .single();
      
      if (data?.config_value) {
        setSettings(data.config_value as any);
      }
    } catch (error) {
      console.error('Error loading settings:', error);
    }
  }

  async function loadIntegrations() {
    try {
      const [navisionData, office365Data, printersData] = await Promise.all([
        supabase.from('system_config').select('config_value').eq('config_key', 'navision_integration').single(),
        supabase.from('system_config').select('config_value').eq('config_key', 'office365_integration').single(),
        supabase.from('system_config').select('config_value').eq('config_key', 'printers_integration').single(),
      ]);

      setIntegrations({
        navision: navisionData.data?.config_value as any || { enabled: false, endpoint: '', apiKey: '' },
        office365: office365Data.data?.config_value as any || { enabled: false, clientId: '', tenantId: '' },
        printers: printersData.data?.config_value as any || { enabled: false, devices: [] },
      });
    } catch (error) {
      console.error('Error loading integrations:', error);
    }
  }

  async function loadNotifications() {
    try {
      const { data } = await supabase
        .from('system_config')
        .select('config_value')
        .eq('config_key', 'notification_settings')
        .single();
      
      if (data?.config_value) {
        setNotifications(data.config_value as any);
      }
    } catch (error) {
      console.error('Error loading notifications:', error);
    }
  }

  async function loadSecurity() {
    try {
      const { data } = await supabase
        .from('system_config')
        .select('config_value')
        .eq('config_key', 'security_settings')
        .single();
      
      if (data?.config_value) {
        setSecurity(data.config_value as any);
      }
    } catch (error) {
      console.error('Error loading security:', error);
    }
  }

  async function loadUsers() {
    try {
      const { data } = await supabase
        .from('profiles')
        .select('*')
        .order('created_at', { ascending: false });
      
      if (data) setUsers(data);
    } catch (error) {
      console.error('Error loading users:', error);
    }
  }

  async function handleCreateUser(e: React.FormEvent) {
    e.preventDefault();
    setLoading(true);
    
    try {
      const { data, error } = await supabase.functions.invoke('manage-users', {
        body: {
          action: 'create',
          userData: newUser
        }
      });

      if (error) throw error;

      if (data?.data?.success) {
        alert(data.data.message);
        setShowNewUserModal(false);
        setNewUser({ email: '', full_name: '', role: 'user' });
        loadUsers();
      } else {
        throw new Error('Failed to create user');
      }
    } catch (error: any) {
      alert('Error al crear usuario: ' + (error.message || 'Error desconocido'));
    } finally {
      setLoading(false);
    }
  }

  async function handleDeleteUser(userId: string) {
    if (!confirm('¿Está seguro de eliminar este usuario?')) return;

    try {
      const { data, error } = await supabase.functions.invoke('manage-users', {
        body: {
          action: 'delete',
          userData: { id: userId }
        }
      });

      if (error) throw error;

      if (data?.data?.success) {
        alert(data.data.message);
        loadUsers();
      }
    } catch (error: any) {
      alert('Error al eliminar usuario: ' + error.message);
    }
  }

  async function handleSaveSettings() {
    try {
      const { error } = await supabase
        .from('system_config')
        .update({ 
          config_value: settings,
          updated_at: new Date().toISOString()
        })
        .eq('config_key', 'general_settings');

      if (error) throw error;

      alert('Configuración guardada exitosamente');
    } catch (error: any) {
      alert('Error al guardar: ' + error.message);
    }
  }

  async function handleToggleIntegration(integration: string) {
    try {
      const integrationKey = `${integration}_integration`;
      const currentState = integrations[integration as keyof typeof integrations];
      const newState = { ...currentState, enabled: !currentState.enabled };

      const { error } = await supabase
        .from('system_config')
        .update({ 
          config_value: newState,
          updated_at: new Date().toISOString()
        })
        .eq('config_key', integrationKey);

      if (error) throw error;

      setIntegrations({
        ...integrations,
        [integration]: newState
      });

      alert(`Integración ${newState.enabled ? 'habilitada' : 'deshabilitada'} exitosamente`);
    } catch (error: any) {
      alert('Error: ' + error.message);
    }
  }

  async function handleSaveIntegration(integration: string) {
    try {
      const integrationKey = `${integration}_integration`;
      const integrationData = integrations[integration as keyof typeof integrations];

      const { error } = await supabase
        .from('system_config')
        .update({ 
          config_value: integrationData,
          updated_at: new Date().toISOString()
        })
        .eq('config_key', integrationKey);

      if (error) throw error;

      alert('Integración guardada exitosamente');
    } catch (error: any) {
      alert('Error al guardar integración: ' + error.message);
    }
  }

  async function handleSaveNotifications() {
    try {
      const { error } = await supabase
        .from('system_config')
        .update({ 
          config_value: notifications,
          updated_at: new Date().toISOString()
        })
        .eq('config_key', 'notification_settings');

      if (error) throw error;

      alert('Preferencias de notificaciones guardadas');
    } catch (error: any) {
      alert('Error: ' + error.message);
    }
  }

  async function handleSaveSecurity() {
    try {
      const { error } = await supabase
        .from('system_config')
        .update({ 
          config_value: security,
          updated_at: new Date().toISOString()
        })
        .eq('config_key', 'security_settings');

      if (error) throw error;

      alert('Configuración de seguridad actualizada');
    } catch (error: any) {
      alert('Error: ' + error.message);
    }
  }

  const tabs = [
    { id: 'general', name: 'General', icon: Building },
    { id: 'regional', name: 'Región', icon: Globe },
    { id: 'rtl', name: 'RTL/L10n', icon: Languages },
    { id: 'users', name: 'Usuarios', icon: Users },
    { id: 'integrations', name: 'Integraciones', icon: Zap },
    { id: 'notifications', name: 'Notificaciones', icon: Bell },
    { id: 'security', name: 'Seguridad', icon: Shield },
  ];

  return (
    <div className="min-h-screen bg-bg-page">
      <NavigationBar />

      <div className="container mx-auto px-8 py-16">
        <div className="mb-8">
          <h1 className="text-4xl font-bold text-neutral-900 mb-2">Configuración</h1>
          <p className="text-base text-neutral-700">
            Configuración del sistema, usuarios, integraciones y preferencias
          </p>
        </div>

        {/* Tabs */}
        <div className="flex gap-4 mb-8 border-b border-neutral-200 overflow-x-auto">
          {tabs.map((tab) => {
            const Icon = tab.icon;
            return (
              <button
                key={tab.id}
                onClick={() => setActiveTab(tab.id)}
                className={`
                  flex items-center gap-2 px-6 py-3 font-medium text-base
                  transition-all duration-fast border-b-2
                  ${activeTab === tab.id
                    ? 'text-primary-500 border-primary-500'
                    : 'text-neutral-700 border-transparent hover:text-neutral-900'
                  }
                `}
              >
                <Icon className="w-5 h-5" />
                {tab.name}
              </button>
            );
          })}
        </div>

        {/* Tab Content */}
        <div className="bg-bg-surface rounded-lg p-12 border border-neutral-200 shadow-sm">
          {/* GENERAL */}
          {activeTab === 'general' && (
            <div className="space-y-6">
              <h2 className="text-2xl font-bold text-neutral-900 mb-6">Configuración General</h2>
              <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                <Input 
                  label="Nombre de la Empresa" 
                  value={settings.company_name}
                  onChange={(e) => setSettings({...settings, company_name: e.target.value})}
                  placeholder="Mi Empresa S.A." 
                />
                <div>
                  <label className="block text-sm font-medium text-neutral-700 mb-2">Idioma</label>
                  <select
                    value={settings.language}
                    onChange={(e) => setSettings({...settings, language: e.target.value})}
                    className="w-full px-4 py-3 rounded-lg border border-neutral-300 focus:border-primary-500 focus:ring-2 focus:ring-primary-500/20 transition-all"
                  >
                    <option value="es">Español</option>
                    <option value="en">English</option>
                    <option value="pt">Português</option>
                  </select>
                </div>
                <Input 
                  label="Zona Horaria" 
                  value={settings.timezone}
                  onChange={(e) => setSettings({...settings, timezone: e.target.value})}
                  placeholder="America/Santiago" 
                />
                <div>
                  <label className="block text-sm font-medium text-neutral-700 mb-2">Moneda</label>
                  <select
                    value={settings.currency}
                    onChange={(e) => setSettings({...settings, currency: e.target.value})}
                    className="w-full px-4 py-3 rounded-lg border border-neutral-300 focus:border-primary-500 focus:ring-2 focus:ring-primary-500/20 transition-all"
                  >
                    <option value="USD">USD - Dólar</option>
                    <option value="EUR">EUR - Euro</option>
                    <option value="CLP">CLP - Peso Chileno</option>
                    <option value="MXN">MXN - Peso Mexicano</option>
                  </select>
                </div>
              </div>
              <Button variant="primary" className="mt-6" onClick={handleSaveSettings}>
                Guardar Cambios
              </Button>
            </div>
          )}

          {/* REGIONAL */}
          {activeTab === 'regional' && (
            <RegionalSettingsSection />
          )}

          {/* RTL/L10N */}
          {activeTab === 'rtl' && (
            <div className="space-y-8">
              <div>
                <h2 className="text-2xl font-bold text-neutral-900 mb-2">Soporte RTL e Internacionalización</h2>
                <p className="text-base text-neutral-700">
                  Configuración de idiomas, direcciones de texto y soporte para idiomas RTL
                </p>
              </div>

              {/* Selector de Idioma Principal */}
              <div className="bg-gray-50 rounded-lg p-6">
                <h3 className="text-lg font-semibold mb-4">Idioma Principal</h3>
                <div className="max-w-md">
                  <LanguageSelector 
                    variant="list"
                    showFlags={true}
                    className="w-full"
                  />
                </div>
                <p className="text-sm text-neutral-600 mt-2">
                  Cambiará la dirección del texto automáticamente según el idioma seleccionado
                </p>
              </div>

              {/* Idiomas Soportados */}
              <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
                <div className="p-4 border rounded-lg">
                  <div className="flex items-center gap-2 mb-2">
                    <span className="text-2xl">🇪🇸</span>
                    <h4 className="font-semibold">Español</h4>
                  </div>
                  <p className="text-sm text-neutral-600">Idioma por defecto, dirección LTR</p>
                  <div className="mt-2 text-xs text-green-600">✓ Soportado</div>
                </div>

                <div className="p-4 border rounded-lg">
                  <div className="flex items-center gap-2 mb-2">
                    <span className="text-2xl">🇸🇦</span>
                    <h4 className="font-semibold">العربية</h4>
                  </div>
                  <p className="text-sm text-neutral-600">Idioma RTL, fuentes específicas</p>
                  <div className="mt-2 text-xs text-green-600">✓ Soportado</div>
                </div>

                <div className="p-4 border rounded-lg">
                  <div className="flex items-center gap-2 mb-2">
                    <span className="text-2xl">🇮🇱</span>
                    <h4 className="font-semibold">עברית</h4>
                  </div>
                  <p className="text-sm text-neutral-600">Idioma RTL, fuentes hebreas</p>
                  <div className="mt-2 text-xs text-green-600">✓ Soportado</div>
                </div>

                <div className="p-4 border rounded-lg">
                  <div className="flex items-center gap-2 mb-2">
                    <span className="text-2xl">🇮🇷</span>
                    <h4 className="font-semibold">فارسی</h4>
                  </div>
                  <p className="text-sm text-neutral-600">Idioma RTL, fuentes persas</p>
                  <div className="mt-2 text-xs text-green-600">✓ Soportado</div>
                </div>

                <div className="p-4 border rounded-lg">
                  <div className="flex items-center gap-2 mb-2">
                    <span className="text-2xl">🇺🇸</span>
                    <h4 className="font-semibold">English</h4>
                  </div>
                  <p className="text-sm text-neutral-600">Idioma LTR, internacional</p>
                  <div className="mt-2 text-xs text-green-600">✓ Soportado</div>
                </div>
              </div>

              {/* Configuraciones Avanzadas */}
              <div className="space-y-6">
                <h3 className="text-lg font-semibold">Configuraciones Avanzadas</h3>
                
                <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                  <div className="p-4 border rounded-lg">
                    <h4 className="font-medium mb-2">Detección Automática</h4>
                    <label className="flex items-center gap-3">
                      <input 
                        type="checkbox" 
                        defaultChecked={true}
                        className="w-4 h-4"
                      />
                      <span className="text-sm">Detectar idioma del navegador</span>
                    </label>
                  </div>

                  <div className="p-4 border rounded-lg">
                    <h4 className="font-medium mb-2">Persistencia</h4>
                    <label className="flex items-center gap-3">
                      <input 
                        type="checkbox" 
                        defaultChecked={true}
                        className="w-4 h-4"
                      />
                      <span className="text-sm">Recordar selección de idioma</span>
                    </label>
                  </div>

                  <div className="p-4 border rounded-lg">
                    <h4 className="font-medium mb-2">Fuentes Personalizadas</h4>
                    <label className="flex items-center gap-3">
                      <input 
                        type="checkbox" 
                        defaultChecked={true}
                        className="w-4 h-4"
                      />
                      <span className="text-sm">Cargar fuentes específicas para cada idioma</span>
                    </label>
                  </div>

                  <div className="p-4 border rounded-lg">
                    <h4 className="font-medium mb-2">Modo de Prueba</h4>
                    <label className="flex items-center gap-3">
                      <input 
                        type="checkbox" 
                        defaultChecked={false}
                        className="w-4 h-4"
                      />
                      <span className="text-sm">Habilitar herramientas de desarrollo RTL</span>
                    </label>
                  </div>
                </div>
              </div>

              {/* Test Suite */}
              <div>
                <h3 className="text-lg font-semibold mb-4">Suite de Pruebas RTL</h3>
                <RTLTestSuite />
              </div>
            </div>
          )}

          {/* USUARIOS */}
          {activeTab === 'users' && (
            <div>
              <div className="flex items-center justify-between mb-6">
                <h2 className="text-2xl font-bold text-neutral-900">Gestión de Usuarios</h2>
                <Button
                  variant="primary"
                  icon={<Plus className="w-5 h-5" />}
                  onClick={() => setShowNewUserModal(true)}
                >
                  Nuevo Usuario
                </Button>
              </div>
              
              <div className="space-y-4">
                {users.map(user => (
                  <div key={user.id} className="flex items-center justify-between p-4 border border-neutral-200 rounded-lg">
                    <div>
                      <p className="font-semibold text-neutral-900">{user.full_name || 'Usuario'}</p>
                      <p className="text-sm text-neutral-700">{user.email || 'Sin email'}</p>
                      <p className="text-xs text-neutral-600">Rol: {user.role || 'Usuario'}</p>
                    </div>
                    <div className="flex gap-2">
                      <button 
                        className="p-2 hover:bg-error-50 rounded transition-colors"
                        onClick={() => handleDeleteUser(user.id)}
                      >
                        <Trash2 className="w-5 h-5 text-error-700" />
                      </button>
                    </div>
                  </div>
                ))}
                
                {users.length === 0 && (
                  <p className="text-center text-neutral-700 py-8">
                    No hay usuarios registrados. Agregue el primer usuario.
                  </p>
                )}
              </div>
            </div>
          )}

          {/* INTEGRACIONES */}
          {activeTab === 'integrations' && (
            <div className="space-y-6">
              <h2 className="text-2xl font-bold text-neutral-900 mb-6">Integraciones</h2>
              
              <div className="grid grid-cols-1 gap-6">
                {/* Navision */}
                <div className="border border-neutral-200 rounded-lg p-6">
                  <div className="flex items-center justify-between mb-4">
                    <div>
                      <h3 className="text-xl font-semibold text-neutral-900">Navision Business Central</h3>
                      <p className="text-sm text-neutral-700">Sincronización bidireccional de inventario</p>
                    </div>
                    <div 
                      className={`px-4 py-2 rounded-lg ${
                        integrations.navision.enabled 
                          ? 'bg-success-500 text-white' 
                          : 'bg-neutral-200 text-neutral-700'
                      }`}
                    >
                      <span className="text-sm font-medium">
                        {integrations.navision.enabled ? 'Habilitado' : 'Deshabilitado'}
                      </span>
                    </div>
                  </div>
                  <div className="space-y-4">
                    <Input 
                      label="API Endpoint" 
                      placeholder="https://api.navision.com"
                      value={integrations.navision.endpoint}
                      onChange={(e) => setIntegrations({
                        ...integrations,
                        navision: {...integrations.navision, endpoint: e.target.value}
                      })}
                    />
                    <Input 
                      label="API Key" 
                      type="password"
                      placeholder="••••••••••••••••"
                      value={integrations.navision.apiKey}
                      onChange={(e) => setIntegrations({
                        ...integrations,
                        navision: {...integrations.navision, apiKey: e.target.value}
                      })}
                    />
                  </div>
                  <div className="flex gap-3 mt-4">
                    <Button 
                      variant="secondary"
                      onClick={() => handleSaveIntegration('navision')}
                    >
                      Guardar Configuración
                    </Button>
                    <Button 
                      variant={integrations.navision.enabled ? 'secondary' : 'primary'}
                      onClick={() => handleToggleIntegration('navision')}
                    >
                      {integrations.navision.enabled ? 'Deshabilitar' : 'Habilitar'}
                    </Button>
                  </div>
                </div>

                {/* Office 365 */}
                <div className="border border-neutral-200 rounded-lg p-6">
                  <div className="flex items-center justify-between mb-4">
                    <div>
                      <h3 className="text-xl font-semibold text-neutral-900">Microsoft Office 365</h3>
                      <p className="text-sm text-neutral-700">Integración con Excel, Power BI y SharePoint</p>
                    </div>
                    <div 
                      className={`px-4 py-2 rounded-lg ${
                        integrations.office365.enabled 
                          ? 'bg-success-500 text-white' 
                          : 'bg-neutral-200 text-neutral-700'
                      }`}
                    >
                      <span className="text-sm font-medium">
                        {integrations.office365.enabled ? 'Habilitado' : 'Deshabilitado'}
                      </span>
                    </div>
                  </div>
                  <div className="space-y-4">
                    <Input 
                      label="Client ID" 
                      placeholder="xxxxxxxx-xxxx-xxxx-xxxx-xxxxxxxxxxxx"
                      value={integrations.office365.clientId}
                      onChange={(e) => setIntegrations({
                        ...integrations,
                        office365: {...integrations.office365, clientId: e.target.value}
                      })}
                    />
                    <Input 
                      label="Tenant ID" 
                      placeholder="xxxxxxxx-xxxx-xxxx-xxxx-xxxxxxxxxxxx"
                      value={integrations.office365.tenantId}
                      onChange={(e) => setIntegrations({
                        ...integrations,
                        office365: {...integrations.office365, tenantId: e.target.value}
                      })}
                    />
                  </div>
                  <div className="flex gap-3 mt-4">
                    <Button 
                      variant="secondary"
                      onClick={() => handleSaveIntegration('office365')}
                    >
                      Guardar Configuración
                    </Button>
                    <Button 
                      variant={integrations.office365.enabled ? 'secondary' : 'primary'}
                      onClick={() => handleToggleIntegration('office365')}
                    >
                      {integrations.office365.enabled ? 'Desconectar' : 'Conectar'}
                    </Button>
                  </div>
                </div>

                {/* Impresoras */}
                <div className="border border-neutral-200 rounded-lg p-6">
                  <div className="flex items-center justify-between mb-4">
                    <div>
                      <h3 className="text-xl font-semibold text-neutral-900">Impresoras de Etiquetas</h3>
                      <p className="text-sm text-neutral-700">Configuración de impresoras para códigos de barras/QR</p>
                    </div>
                    <div 
                      className={`px-4 py-2 rounded-lg ${
                        integrations.printers.enabled 
                          ? 'bg-success-500 text-white' 
                          : 'bg-neutral-200 text-neutral-700'
                      }`}
                    >
                      <span className="text-sm font-medium">
                        {integrations.printers.enabled ? 'Habilitado' : 'Deshabilitado'}
                      </span>
                    </div>
                  </div>
                  <Button 
                    variant="secondary" 
                    className="mt-4"
                    onClick={() => {
                      alert('Buscando impresoras disponibles...');
                      handleToggleIntegration('printers');
                    }}
                  >
                    Detectar Impresoras
                  </Button>
                </div>
              </div>
            </div>
          )}

          {/* NOTIFICACIONES */}
          {activeTab === 'notifications' && (
            <div className="space-y-6">
              <h2 className="text-2xl font-bold text-neutral-900 mb-6">Notificaciones</h2>
              
              <div className="space-y-4">
                <label className="flex items-center justify-between p-4 border border-neutral-200 rounded-lg cursor-pointer hover:border-primary-500 transition-all">
                  <div>
                    <p className="font-semibold text-neutral-900">Alertas por Email</p>
                    <p className="text-sm text-neutral-700">Recibir notificaciones importantes por correo electrónico</p>
                  </div>
                  <input
                    type="checkbox"
                    checked={notifications.email_alerts}
                    onChange={(e) => setNotifications({...notifications, email_alerts: e.target.checked})}
                    className="w-5 h-5"
                  />
                </label>

                <label className="flex items-center justify-between p-4 border border-neutral-200 rounded-lg cursor-pointer hover:border-primary-500 transition-all">
                  <div>
                    <p className="font-semibold text-neutral-900">Alertas por SMS</p>
                    <p className="text-sm text-neutral-700">Recibir alertas críticas por mensaje de texto</p>
                  </div>
                  <input
                    type="checkbox"
                    checked={notifications.sms_alerts}
                    onChange={(e) => setNotifications({...notifications, sms_alerts: e.target.checked})}
                    className="w-5 h-5"
                  />
                </label>

                <label className="flex items-center justify-between p-4 border border-neutral-200 rounded-lg cursor-pointer hover:border-primary-500 transition-all">
                  <div>
                    <p className="font-semibold text-neutral-900">Stock Bajo</p>
                    <p className="text-sm text-neutral-700">Alertas cuando productos estén por debajo del stock mínimo</p>
                  </div>
                  <input
                    type="checkbox"
                    checked={notifications.low_stock}
                    onChange={(e) => setNotifications({...notifications, low_stock: e.target.checked})}
                    className="w-5 h-5"
                  />
                </label>

                <label className="flex items-center justify-between p-4 border border-neutral-200 rounded-lg cursor-pointer hover:border-primary-500 transition-all">
                  <div>
                    <p className="font-semibold text-neutral-900">Avisos de Vencimiento</p>
                    <p className="text-sm text-neutral-700">Notificaciones de productos próximos a vencer</p>
                  </div>
                  <input
                    type="checkbox"
                    checked={notifications.expiry_warnings}
                    onChange={(e) => setNotifications({...notifications, expiry_warnings: e.target.checked})}
                    className="w-5 h-5"
                  />
                </label>

                <label className="flex items-center justify-between p-4 border border-neutral-200 rounded-lg cursor-pointer hover:border-primary-500 transition-all">
                  <div>
                    <p className="font-semibold text-neutral-900">Reportes Diarios</p>
                    <p className="text-sm text-neutral-700">Recibir resumen diario del estado del inventario</p>
                  </div>
                  <input
                    type="checkbox"
                    checked={notifications.daily_reports}
                    onChange={(e) => setNotifications({...notifications, daily_reports: e.target.checked})}
                    className="w-5 h-5"
                  />
                </label>
              </div>

              <Button variant="primary" onClick={handleSaveNotifications}>
                Guardar Preferencias
              </Button>
            </div>
          )}

          {/* SEGURIDAD */}
          {activeTab === 'security' && (
            <div className="space-y-6">
              <h2 className="text-2xl font-bold text-neutral-900 mb-6">Seguridad</h2>
              
              <div className="space-y-6">
                <label className="flex items-center justify-between p-4 border border-neutral-200 rounded-lg">
                  <div>
                    <p className="font-semibold text-neutral-900">Autenticación de Dos Factores (2FA)</p>
                    <p className="text-sm text-neutral-700">Requerir verificación adicional al iniciar sesión</p>
                  </div>
                  <input
                    type="checkbox"
                    checked={security.require_2fa}
                    onChange={(e) => setSecurity({...security, require_2fa: e.target.checked})}
                    className="w-5 h-5"
                  />
                </label>

                <div>
                  <label className="block text-sm font-medium text-neutral-700 mb-2">
                    Expiración de Contraseña (días)
                  </label>
                  <input
                    type="number"
                    value={security.password_expiry_days}
                    onChange={(e) => setSecurity({...security, password_expiry_days: parseInt(e.target.value)})}
                    className="w-full px-4 py-3 rounded-lg border border-neutral-300 focus:border-primary-500 focus:ring-2 focus:ring-primary-500/20 transition-all"
                  />
                  <p className="text-xs text-neutral-600 mt-1">
                    Las contraseñas deben cambiarse cada {security.password_expiry_days} días
                  </p>
                </div>

                <div>
                  <label className="block text-sm font-medium text-neutral-700 mb-2">
                    Longitud Mínima de Contraseña
                  </label>
                  <input
                    type="number"
                    value={security.min_password_length}
                    onChange={(e) => setSecurity({...security, min_password_length: parseInt(e.target.value)})}
                    className="w-full px-4 py-3 rounded-lg border border-neutral-300 focus:border-primary-500 focus:ring-2 focus:ring-primary-500/20 transition-all"
                  />
                </div>

                <div>
                  <label className="block text-sm font-medium text-neutral-700 mb-2">
                    Tiempo de Inactividad para Cierre de Sesión (minutos)
                  </label>
                  <input
                    type="number"
                    value={security.session_timeout}
                    onChange={(e) => setSecurity({...security, session_timeout: parseInt(e.target.value)})}
                    className="w-full px-4 py-3 rounded-lg border border-neutral-300 focus:border-primary-500 focus:ring-2 focus:ring-primary-500/20 transition-all"
                  />
                </div>
              </div>

              <Button variant="primary" onClick={handleSaveSecurity}>
                Guardar Configuración
              </Button>
            </div>
          )}
        </div>
      </div>

      {/* Modal Nuevo Usuario */}
      <Modal
        isOpen={showNewUserModal}
        onClose={() => setShowNewUserModal(false)}
        title="Nuevo Usuario"
        size="md"
      >
        <form onSubmit={handleCreateUser} className="space-y-6">
          <Input
            label="Email *"
            type="email"
            value={newUser.email}
            onChange={(e) => setNewUser({...newUser, email: e.target.value})}
            required
          />
          <Input
            label="Nombre Completo *"
            value={newUser.full_name}
            onChange={(e) => setNewUser({...newUser, full_name: e.target.value})}
            required
          />
          <div>
            <label className="block text-sm font-medium text-neutral-700 mb-2">
              Rol *
            </label>
            <select
              value={newUser.role}
              onChange={(e) => setNewUser({...newUser, role: e.target.value})}
              className="w-full px-4 py-3 rounded-lg border border-neutral-300 focus:border-primary-500 focus:ring-2 focus:ring-primary-500/20 transition-all"
              required
            >
              <option value="user">Usuario</option>
              <option value="manager">Gerente</option>
              <option value="admin">Administrador</option>
            </select>
          </div>

          <div className="flex justify-end gap-4 pt-4 border-t border-neutral-200">
            <Button
              type="button"
              variant="secondary"
              onClick={() => setShowNewUserModal(false)}
            >
              Cancelar
            </Button>
            <Button type="submit" variant="primary" loading={loading}>
              Crear Usuario
            </Button>
          </div>
        </form>
      </Modal>
    </div>
  );
}
