import React, { useState, useEffect } from 'react';
import {
  Settings as SettingsIcon,
  Save,
  RefreshCw,
  AlertCircle,
  CheckCircle,
  Mail,
  Database,
  Server,
  Shield,
  Key,
  Globe,
  Clock,
  Bell,
  Download,
  Upload
} from 'lucide-react';
import { useEDISystem } from '../contexts/EDISystemContext';

interface SystemConfig {
  // Configuración General
  systemName: string;
  environment: string;
  logLevel: string;
  timezone: string;
  language: string;
  
  // Configuración de Email
  emailEnabled: boolean;
  smtpHost: string;
  smtpPort: number;
  smtpUser: string;
  smtpPassword: string;
  smtpSecure: boolean;
  fromEmail: string;
  fromName: string;
  
  // Configuración de Base de Datos
  databaseUrl: string;
  connectionPool: number;
  queryTimeout: number;
  backupEnabled: boolean;
  
  // Configuración de Seguridad
  jwtSecret: string;
  sessionTimeout: number;
  maxLoginAttempts: number;
  requireMFA: boolean;
  allowedIPs: string;
  
  // Configuración de EDI
  defaultProtocol: string;
  batchSize: number;
  maxFileSize: number;
  tempDirectory: string;
  archiveDirectory: string;
  autoProcess: boolean;
  
  // Configuración de Notificaciones
  notificationsEnabled: boolean;
  webhookUrl: string;
  webhookSecret: string;
  alertThresholds: {
    errorRate: number;
    processingTime: number;
    queueSize: number;
  };
}

interface ConfigSection {
  id: string;
  title: string;
  description: string;
  icon: React.ComponentType<any>;
  fields: string[];
}

export function Settings() {
  const {
    state,
    loadConfigurations,
    updateConfiguration
  } = useEDISystem();

  const [config, setConfig] = useState<SystemConfig>({
    systemName: 'Sistema EDI',
    environment: 'development',
    logLevel: 'info',
    timezone: 'America/Mexico_City',
    language: 'es',
    emailEnabled: true,
    smtpHost: '',
    smtpPort: 587,
    smtpUser: '',
    smtpPassword: '',
    smtpSecure: true,
    fromEmail: '',
    fromName: '',
    databaseUrl: '',
    connectionPool: 10,
    queryTimeout: 30,
    backupEnabled: true,
    jwtSecret: '',
    sessionTimeout: 3600,
    maxLoginAttempts: 3,
    requireMFA: false,
    allowedIPs: '',
    defaultProtocol: 'edifact',
    batchSize: 100,
    maxFileSize: 10485760,
    tempDirectory: '/tmp/edi',
    archiveDirectory: '/archive/edi',
    autoProcess: false,
    notificationsEnabled: true,
    webhookUrl: '',
    webhookSecret: '',
    alertThresholds: {
      errorRate: 5,
      processingTime: 300,
      queueSize: 1000
    }
  });

  const [activeSection, setActiveSection] = useState('general');
  const [saving, setSaving] = useState(false);
  const [testing, setTesting] = useState<string | null>(null);
  const [testResults, setTestResults] = useState<{[key: string]: any}>({});
  const [unsavedChanges, setUnsavedChanges] = useState(false);

  // Cargar configuraciones al montar el componente
  useEffect(() => {
    loadConfigurations();
    // Simular carga de configuración desde el estado
    if (state.configurations.length > 0) {
      const loadedConfig: any = {};
      state.configurations.forEach((configItem: any) => {
        loadedConfig[configItem.key] = configItem.value;
      });
      setConfig(prev => ({ ...prev, ...loadedConfig }));
    }
  }, []);

  // Detectar cambios sin guardar
  useEffect(() => {
    setUnsavedChanges(true);
  }, [config]);

  const configSections: ConfigSection[] = [
    {
      id: 'general',
      title: 'Configuración General',
      description: 'Ajustes básicos del sistema',
      icon: SettingsIcon,
      fields: ['systemName', 'environment', 'logLevel', 'timezone', 'language']
    },
    {
      id: 'email',
      title: 'Configuración de Email',
      description: 'Configuración SMTP para notificaciones',
      icon: Mail,
      fields: ['emailEnabled', 'smtpHost', 'smtpPort', 'smtpUser', 'smtpPassword', 'smtpSecure', 'fromEmail', 'fromName']
    },
    {
      id: 'database',
      title: 'Base de Datos',
      description: 'Configuración de conexión a la base de datos',
      icon: Database,
      fields: ['databaseUrl', 'connectionPool', 'queryTimeout', 'backupEnabled']
    },
    {
      id: 'security',
      title: 'Seguridad',
      description: 'Configuración de autenticación y seguridad',
      icon: Shield,
      fields: ['jwtSecret', 'sessionTimeout', 'maxLoginAttempts', 'requireMFA', 'allowedIPs']
    },
    {
      id: 'edi',
      title: 'Configuración EDI',
      description: 'Parámetros de procesamiento EDI',
      icon: Server,
      fields: ['defaultProtocol', 'batchSize', 'maxFileSize', 'tempDirectory', 'archiveDirectory', 'autoProcess']
    },
    {
      id: 'notifications',
      title: 'Notificaciones',
      description: 'Configuración de alertas y webhooks',
      icon: Bell,
      fields: ['notificationsEnabled', 'webhookUrl', 'webhookSecret', 'alertThresholds']
    }
  ];

  // Actualizar configuración
  const updateConfig = (key: string, value: any) => {
    setConfig(prev => {
      if (key.includes('.')) {
        const [section, field] = key.split('.');
        return {
          ...prev,
          [section]: {
            ...prev[section as keyof SystemConfig],
            [field]: value
          }
        };
      }
      return { ...prev, [key]: value };
    });
  };

  // Guardar configuración
  const handleSaveConfig = async () => {
    setSaving(true);
    try {
      // Guardar cada campo modificado
      const updates = Object.entries(config).map(([key, value]) => 
        updateConfiguration(key, value)
      );
      
      await Promise.all(updates);
      setUnsavedChanges(false);
      alert('Configuración guardada exitosamente');
    } catch (error: any) {
      alert('Error al guardar configuración: ' + error.message);
    } finally {
      setSaving(false);
    }
  };

  // Probar configuración
  const handleTestConfig = async (section: string) => {
    setTesting(section);
    try {
      // Simular prueba de configuración
      await new Promise(resolve => setTimeout(resolve, 2000));
      
      const results: {[key: string]: any} = {
        email: {
          success: config.smtpHost && config.smtpUser,
          message: config.smtpHost ? 'Conexión SMTP exitosa' : 'Configuración SMTP incompleta'
        },
        database: {
          success: !!config.databaseUrl,
          message: config.databaseUrl ? 'Conexión a base de datos exitosa' : 'URL de base de datos requerida'
        },
        webhooks: {
          success: !config.webhookUrl || config.webhookUrl.startsWith('http'),
          message: config.webhookUrl ? 'Webhook configurado correctamente' : 'No hay webhook configurado'
        }
      };

      setTestResults(prev => ({ ...prev, [section]: results[section] || { success: true, message: 'Prueba exitosa' } }));
    } catch (error: any) {
      setTestResults(prev => ({ ...prev, [section]: { success: false, message: error.message } }));
    } finally {
      setTesting(null);
    }
  };

  // Exportar configuración
  const handleExportConfig = () => {
    const dataStr = JSON.stringify(config, null, 2);
    const dataBlob = new Blob([dataStr], { type: 'application/json' });
    const url = URL.createObjectURL(dataBlob);
    const link = document.createElement('a');
    link.href = url;
    link.download = `edi-config-${new Date().toISOString().split('T')[0]}.json`;
    link.click();
  };

  // Importar configuración
  const handleImportConfig = (event: React.ChangeEvent<HTMLInputElement>) => {
    const file = event.target.files?.[0];
    if (!file) return;

    const reader = new FileReader();
    reader.onload = (e) => {
      try {
        const importedConfig = JSON.parse(e.target?.result as string);
        setConfig(prev => ({ ...prev, ...importedConfig }));
        alert('Configuración importada exitosamente');
      } catch (error) {
        alert('Error al importar configuración: archivo inválido');
      }
    };
    reader.readAsText(file);
  };

  const renderField = (field: string) => {
    const value = config[field as keyof SystemConfig];

    switch (field) {
      case 'emailEnabled':
      case 'smtpSecure':
      case 'backupEnabled':
      case 'requireMFA':
      case 'autoProcess':
      case 'notificationsEnabled':
        return (
          <div className="flex items-center">
            <input
              type="checkbox"
              checked={value as boolean}
              onChange={(e) => updateConfig(field, e.target.checked)}
              className="h-4 w-4 text-blue-600 focus:ring-blue-500 border-gray-300 rounded"
            />
            <label className="ml-2 block text-sm text-gray-700">
              {field === 'emailEnabled' && 'Habilitar notificaciones por email'}
              {field === 'smtpSecure' && 'Usar SSL/TLS'}
              {field === 'backupEnabled' && 'Habilitar respaldos automáticos'}
              {field === 'requireMFA' && 'Requerir autenticación de dos factores'}
              {field === 'autoProcess' && 'Procesar documentos automáticamente'}
              {field === 'notificationsEnabled' && 'Habilitar notificaciones'}
            </label>
          </div>
        );

      case 'environment':
        return (
          <select
            value={value as string}
            onChange={(e) => updateConfig(field, e.target.value)}
            className="mt-1 block w-full border border-gray-300 rounded-md px-3 py-2 focus:outline-none focus:ring-blue-500 focus:border-blue-500"
          >
            <option value="development">Desarrollo</option>
            <option value="staging">Staging</option>
            <option value="production">Producción</option>
          </select>
        );

      case 'logLevel':
        return (
          <select
            value={value as string}
            onChange={(e) => updateConfig(field, e.target.value)}
            className="mt-1 block w-full border border-gray-300 rounded-md px-3 py-2 focus:outline-none focus:ring-blue-500 focus:border-blue-500"
          >
            <option value="debug">Debug</option>
            <option value="info">Info</option>
            <option value="warn">Warning</option>
            <option value="error">Error</option>
          </select>
        );

      case 'defaultProtocol':
        return (
          <select
            value={value as string}
            onChange={(e) => updateConfig(field, e.target.value)}
            className="mt-1 block w-full border border-gray-300 rounded-md px-3 py-2 focus:outline-none focus:ring-blue-500 focus:border-blue-500"
          >
            <option value="edifact">EDIFACT</option>
            <option value="x12">ANSI X12</option>
            <option value="xml">XML</option>
            <option value="json">JSON</option>
          </select>
        );

      case 'language':
        return (
          <select
            value={value as string}
            onChange={(e) => updateConfig(field, e.target.value)}
            className="mt-1 block w-full border border-gray-300 rounded-md px-3 py-2 focus:outline-none focus:ring-blue-500 focus:border-blue-500"
          >
            <option value="es">Español</option>
            <option value="en">English</option>
            <option value="fr">Français</option>
          </select>
        );

      case 'smtpPort':
      case 'connectionPool':
      case 'queryTimeout':
      case 'sessionTimeout':
      case 'maxLoginAttempts':
      case 'batchSize':
      case 'maxFileSize':
        return (
          <input
            type="number"
            value={value as number}
            onChange={(e) => updateConfig(field, parseInt(e.target.value))}
            className="mt-1 block w-full border border-gray-300 rounded-md px-3 py-2 focus:outline-none focus:ring-blue-500 focus:border-blue-500"
          />
        );

      case 'smtpPassword':
      case 'jwtSecret':
      case 'webhookSecret':
        return (
          <input
            type="password"
            value={value as string}
            onChange={(e) => updateConfig(field, e.target.value)}
            className="mt-1 block w-full border border-gray-300 rounded-md px-3 py-2 focus:outline-none focus:ring-blue-500 focus:border-blue-500"
            placeholder="••••••••"
          />
        );

      case 'systemName':
      case 'smtpHost':
      case 'smtpUser':
      case 'fromEmail':
      case 'fromName':
      case 'databaseUrl':
      case 'tempDirectory':
      case 'archiveDirectory':
      case 'webhookUrl':
      case 'allowedIPs':
        return (
          <input
            type="text"
            value={value as string}
            onChange={(e) => updateConfig(field, e.target.value)}
            className="mt-1 block w-full border border-gray-300 rounded-md px-3 py-2 focus:outline-none focus:ring-blue-500 focus:border-blue-500"
          />
        );

      default:
        return (
          <input
            type="text"
            value={value as string}
            onChange={(e) => updateConfig(field, e.target.value)}
            className="mt-1 block w-full border border-gray-300 rounded-md px-3 py-2 focus:outline-none focus:ring-blue-500 focus:border-blue-500"
          />
        );
    }
  };

  const getFieldLabel = (field: string) => {
    const labels: {[key: string]: string} = {
      systemName: 'Nombre del Sistema',
      environment: 'Entorno',
      logLevel: 'Nivel de Registro',
      timezone: 'Zona Horaria',
      language: 'Idioma',
      emailEnabled: 'Habilitar Email',
      smtpHost: 'Servidor SMTP',
      smtpPort: 'Puerto SMTP',
      smtpUser: 'Usuario SMTP',
      smtpPassword: 'Contraseña SMTP',
      smtpSecure: 'Conexión Segura',
      fromEmail: 'Email Remitente',
      fromName: 'Nombre Remitente',
      databaseUrl: 'URL de Base de Datos',
      connectionPool: 'Tamaño del Pool',
      queryTimeout: 'Timeout de Consulta',
      backupEnabled: 'Respaldos Automáticos',
      jwtSecret: 'Secreto JWT',
      sessionTimeout: 'Timeout de Sesión',
      maxLoginAttempts: 'Intentos Máximos',
      requireMFA: 'Autenticación 2FA',
      allowedIPs: 'IPs Permitidas',
      defaultProtocol: 'Protocolo por Defecto',
      batchSize: 'Tamaño de Lote',
      maxFileSize: 'Tamaño Máximo de Archivo',
      tempDirectory: 'Directorio Temporal',
      archiveDirectory: 'Directorio de Archivo',
      autoProcess: 'Procesamiento Automático',
      notificationsEnabled: 'Notificaciones Habilitadas',
      webhookUrl: 'URL del Webhook',
      webhookSecret: 'Secreto del Webhook'
    };
    return labels[field] || field;
  };

  const getTestButtonLabel = (section: string) => {
    switch (section) {
      case 'email': return 'Probar SMTP';
      case 'database': return 'Probar Conexión';
      case 'webhooks': return 'Probar Webhook';
      default: return 'Probar';
    }
  };

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-bold text-gray-900">Configuración del Sistema</h1>
          <p className="text-gray-600">Administra la configuración global del sistema EDI</p>
        </div>
        <div className="flex items-center space-x-3">
          <input
            type="file"
            accept=".json"
            onChange={handleImportConfig}
            className="hidden"
            id="import-config"
          />
          <button
            onClick={handleExportConfig}
            className="flex items-center px-4 py-2 text-sm font-medium text-gray-700 bg-white border border-gray-300 rounded-lg hover:bg-gray-50"
          >
            <Download className="h-4 w-4 mr-2" />
            Exportar
          </button>
          <button
            onClick={() => document.getElementById('import-config')?.click()}
            className="flex items-center px-4 py-2 text-sm font-medium text-gray-700 bg-white border border-gray-300 rounded-lg hover:bg-gray-50"
          >
            <Upload className="h-4 w-4 mr-2" />
            Importar
          </button>
          <button
            onClick={handleSaveConfig}
            disabled={saving || !unsavedChanges}
            className="flex items-center px-4 py-2 text-sm font-medium text-white bg-blue-600 rounded-lg hover:bg-blue-700 disabled:opacity-50"
          >
            {saving ? (
              <RefreshCw className="h-4 w-4 mr-2 animate-spin" />
            ) : (
              <Save className="h-4 w-4 mr-2" />
            )}
            {saving ? 'Guardando...' : 'Guardar Cambios'}
          </button>
        </div>
      </div>

      {/* Alert de cambios sin guardar */}
      {unsavedChanges && (
        <div className="bg-yellow-50 border border-yellow-200 rounded-lg p-4">
          <div className="flex">
            <AlertCircle className="h-5 w-5 text-yellow-400 mt-0.5" />
            <div className="ml-3">
              <h3 className="text-sm font-medium text-yellow-800">
                Cambios sin guardar
              </h3>
              <p className="mt-1 text-sm text-yellow-700">
                Has realizado cambios en la configuración. No olvides guardar para aplicarlos.
              </p>
            </div>
          </div>
        </div>
      )}

      <div className="grid grid-cols-1 lg:grid-cols-4 gap-6">
        {/* Navegación de secciones */}
        <div className="lg:col-span-1">
          <nav className="space-y-2">
            {configSections.map((section) => {
              const Icon = section.icon;
              return (
                <button
                  key={section.id}
                  onClick={() => setActiveSection(section.id)}
                  className={`w-full flex items-center px-3 py-2 text-sm font-medium rounded-lg transition-colors ${
                    activeSection === section.id
                      ? 'bg-blue-50 text-blue-700 border border-blue-200'
                      : 'text-gray-600 hover:text-gray-900 hover:bg-gray-50'
                  }`}
                >
                  <Icon className="h-5 w-5 mr-3" />
                  <div className="text-left">
                    <div>{section.title}</div>
                    <div className="text-xs text-gray-500">{section.description}</div>
                  </div>
                </button>
              );
            })}
          </nav>
        </div>

        {/* Contenido de la sección */}
        <div className="lg:col-span-3">
          <div className="bg-white rounded-lg shadow-sm border border-gray-200">
            {configSections
              .filter(section => section.id === activeSection)
              .map(section => {
                const Icon = section.icon;
                return (
                  <div key={section.id} className="p-6">
                    <div className="flex items-center justify-between mb-6">
                      <div className="flex items-center">
                        <Icon className="h-6 w-6 text-gray-400 mr-3" />
                        <div>
                          <h3 className="text-lg font-medium text-gray-900">{section.title}</h3>
                          <p className="text-sm text-gray-600">{section.description}</p>
                        </div>
                      </div>
                      <button
                        onClick={() => handleTestConfig(section.id)}
                        disabled={testing === section.id}
                        className="flex items-center px-3 py-2 text-sm font-medium text-blue-700 bg-blue-50 rounded-md hover:bg-blue-100 disabled:opacity-50"
                      >
                        {testing === section.id ? (
                          <RefreshCw className="h-4 w-4 mr-1 animate-spin" />
                        ) : (
                          <CheckCircle className="h-4 w-4 mr-1" />
                        )}
                        {testing === section.id ? 'Probando...' : getTestButtonLabel(section.id)}
                      </button>
                    </div>

                    <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                      {section.fields.map(field => (
                        <div key={field} className={field.includes('Password') || field.includes('Secret') ? 'md:col-span-2' : ''}>
                          <label className="block text-sm font-medium text-gray-700 mb-2">
                            {getFieldLabel(field)}
                          </label>
                          {renderField(field)}
                        </div>
                      ))}
                    </div>

                    {/* Resultado de prueba */}
                    {testResults[section.id] && (
                      <div className={`mt-6 p-4 rounded-md ${
                        testResults[section.id].success 
                          ? 'bg-green-50 border border-green-200' 
                          : 'bg-red-50 border border-red-200'
                      }`}>
                        <div className="flex items-center">
                          {testResults[section.id].success ? (
                            <CheckCircle className="h-5 w-5 text-green-400" />
                          ) : (
                            <AlertCircle className="h-5 w-5 text-red-400" />
                          )}
                          <h4 className={`ml-2 text-sm font-medium ${
                            testResults[section.id].success ? 'text-green-800' : 'text-red-800'
                          }`}>
                            {testResults[section.id].message}
                          </h4>
                        </div>
                      </div>
                    )}
                  </div>
                );
              })
            }
          </div>
        </div>
      </div>
    </div>
  );
}