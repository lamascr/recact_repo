import React, { useState } from 'react';
import { Settings, Network, Shield, Database, Bell, Globe } from 'lucide-react';

const Configuration: React.FC = () => {
  const [activeTab, setActiveTab] = useState('general');

  const tabs = [
    { id: 'general', name: 'General', icon: Settings },
    { id: 'network', name: 'Red', icon: Network },
    { id: 'security', name: 'Seguridad', icon: Shield },
    { id: 'database', name: 'Base de Datos', icon: Database },
    { id: 'alarms', name: 'Alarmas', icon: Bell },
    { id: 'protocols', name: 'Protocolos', icon: Globe },
  ];

  const renderGeneralConfig = () => (
    <div className="space-y-6">
      <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
        <div>
          <label className="block text-gray-300 text-sm font-medium mb-2">
            Nombre del Sistema
          </label>
          <input
            type="text"
            defaultValue="Sistema SCADA Industrial"
            className="w-full p-3 bg-gray-700 border border-gray-600 rounded-lg text-white focus:outline-none focus:border-blue-500"
          />
        </div>
        <div>
          <label className="block text-gray-300 text-sm font-medium mb-2">
            Zona Horaria
          </label>
          <select className="w-full p-3 bg-gray-700 border border-gray-600 rounded-lg text-white focus:outline-none focus:border-blue-500">
            <option>America/Mexico_City</option>
            <option>UTC</option>
            <option>America/New_York</option>
          </select>
        </div>
      </div>
      
      <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
        <div>
          <label className="block text-gray-300 text-sm font-medium mb-2">
            Idioma de Interfaz
          </label>
          <select className="w-full p-3 bg-gray-700 border border-gray-600 rounded-lg text-white focus:outline-none focus:border-blue-500">
            <option>Español</option>
            <option>English</option>
            <option>Français</option>
          </select>
        </div>
        <div>
          <label className="block text-gray-300 text-sm font-medium mb-2">
            Tema de Interfaz
          </label>
          <select className="w-full p-3 bg-gray-700 border border-gray-600 rounded-lg text-white focus:outline-none focus:border-blue-500">
            <option>Oscuro</option>
            <option>Claro</option>
            <option>Automático</option>
          </select>
        </div>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
        <div>
          <label className="block text-gray-300 text-sm font-medium mb-2">
            Auto-refresh (segundos)
          </label>
          <input
            type="number"
            defaultValue="5"
            min="1"
            max="60"
            className="w-full p-3 bg-gray-700 border border-gray-600 rounded-lg text-white focus:outline-none focus:border-blue-500"
          />
        </div>
        <div>
          <label className="block text-gray-300 text-sm font-medium mb-2">
            Timeout de Conexión (segundos)
          </label>
          <input
            type="number"
            defaultValue="30"
            min="5"
            max="300"
            className="w-full p-3 bg-gray-700 border border-gray-600 rounded-lg text-white focus:outline-none focus:border-blue-500"
          />
        </div>
      </div>
    </div>
  );

  const renderNetworkConfig = () => (
    <div className="space-y-6">
      <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
        <div>
          <label className="block text-gray-300 text-sm font-medium mb-2">
            Puerto OPC-UA
          </label>
          <input
            type="number"
            defaultValue="4840"
            className="w-full p-3 bg-gray-700 border border-gray-600 rounded-lg text-white focus:outline-none focus:border-blue-500"
          />
        </div>
        <div>
          <label className="block text-gray-300 text-sm font-medium mb-2">
            Puerto Modbus
          </label>
          <input
            type="number"
            defaultValue="502"
            className="w-full p-3 bg-gray-700 border border-gray-600 rounded-lg text-white focus:outline-none focus:border-blue-500"
          />
        </div>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
        <div>
          <label className="block text-gray-300 text-sm font-medium mb-2">
            Puerto DNP3
          </label>
          <input
            type="number"
            defaultValue="20000"
            className="w-full p-3 bg-gray-700 border border-gray-600 rounded-lg text-white focus:outline-none focus:border-blue-500"
          />
        </div>
        <div>
          <label className="block text-gray-300 text-sm font-medium mb-2">
            Puerto IEC 61850
          </label>
          <input
            type="number"
            defaultValue="102"
            className="w-full p-3 bg-gray-700 border border-gray-600 rounded-lg text-white focus:outline-none focus:border-blue-500"
          />
        </div>
      </div>

      <div>
        <label className="block text-gray-300 text-sm font-medium mb-2">
          Interfaz de Red
        </label>
        <select className="w-full p-3 bg-gray-700 border border-gray-600 rounded-lg text-white focus:outline-none focus:border-blue-500">
          <option>0.0.0.0 (Todas las interfaces)</option>
          <option>192.168.1.100 (LAN)</option>
          <option>10.0.0.100 (DMZ)</option>
        </select>
      </div>
    </div>
  );

  const renderSecurityConfig = () => (
    <div className="space-y-6">
      <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
        <div>
          <label className="block text-gray-300 text-sm font-medium mb-2">
            Autenticación Requerida
          </label>
          <select className="w-full p-3 bg-gray-700 border border-gray-600 rounded-lg text-white focus:outline-none focus:border-blue-500">
            <option>Habilitada</option>
            <option>Deshabilitada</option>
            <option>Solo administradores</option>
          </select>
        </div>
        <div>
          <label className="block text-gray-300 text-sm font-medium mb-2">
            Sesión Timeout (minutos)
          </label>
          <input
            type="number"
            defaultValue="30"
            min="5"
            max="480"
            className="w-full p-3 bg-gray-700 border border-gray-600 rounded-lg text-white focus:outline-none focus:border-blue-500"
          />
        </div>
      </div>

      <div className="space-y-4">
        <div className="flex items-center justify-between p-4 bg-gray-700 rounded-lg">
          <span className="text-gray-300">HTTPS Forzado</span>
          <input type="checkbox" defaultChecked className="w-4 h-4 text-blue-600" />
        </div>
        <div className="flex items-center justify-between p-4 bg-gray-700 rounded-lg">
          <span className="text-gray-300">Registro de Auditoría</span>
          <input type="checkbox" defaultChecked className="w-4 h-4 text-blue-600" />
        </div>
        <div className="flex items-center justify-between p-4 bg-gray-700 rounded-lg">
          <span className="text-gray-300">Firewall Activo</span>
          <input type="checkbox" defaultChecked className="w-4 h-4 text-blue-600" />
        </div>
        <div className="flex items-center justify-between p-4 bg-gray-700 rounded-lg">
          <span className="text-gray-300">Cifrado de Datos</span>
          <input type="checkbox" defaultChecked className="w-4 h-4 text-blue-600" />
        </div>
      </div>
    </div>
  );

  const renderDatabaseConfig = () => (
    <div className="space-y-6">
      <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
        <div>
          <label className="block text-gray-300 text-sm font-medium mb-2">
            Host de Base de Datos
          </label>
          <input
            type="text"
            defaultValue="localhost"
            className="w-full p-3 bg-gray-700 border border-gray-600 rounded-lg text-white focus:outline-none focus:border-blue-500"
          />
        </div>
        <div>
          <label className="block text-gray-300 text-sm font-medium mb-2">
            Puerto
          </label>
          <input
            type="number"
            defaultValue="5432"
            className="w-full p-3 bg-gray-700 border border-gray-600 rounded-lg text-white focus:outline-none focus:border-blue-500"
          />
        </div>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
        <div>
          <label className="block text-gray-300 text-sm font-medium mb-2">
            Base de Datos
          </label>
          <input
            type="text"
            defaultValue="scada_system"
            className="w-full p-3 bg-gray-700 border border-gray-600 rounded-lg text-white focus:outline-none focus:border-blue-500"
          />
        </div>
        <div>
          <label className="block text-gray-300 text-sm font-medium mb-2">
            Retención de Datos (días)
          </label>
          <input
            type="number"
            defaultValue="365"
            min="30"
            className="w-full p-3 bg-gray-700 border border-gray-600 rounded-lg text-white focus:outline-none focus:border-blue-500"
          />
        </div>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
        <div>
          <label className="block text-gray-300 text-sm font-medium mb-2">
            Conexiones Máximas
          </label>
          <input
            type="number"
            defaultValue="100"
            min="10"
            className="w-full p-3 bg-gray-700 border border-gray-600 rounded-lg text-white focus:outline-none focus:border-blue-500"
          />
        </div>
        <div>
          <label className="block text-gray-300 text-sm font-medium mb-2">
            Pool de Conexiones
          </label>
          <input
            type="number"
            defaultValue="10"
            min="1"
            className="w-full p-3 bg-gray-700 border border-gray-600 rounded-lg text-white focus:outline-none focus:border-blue-500"
          />
        </div>
      </div>
    </div>
  );

  const renderAlarmConfig = () => (
    <div className="space-y-6">
      <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
        <div>
          <label className="block text-gray-300 text-sm font-medium mb-2">
            Umbral de Alarma Crítica
          </label>
          <input
            type="number"
            defaultValue="90"
            min="0"
            max="100"
            className="w-full p-3 bg-gray-700 border border-gray-600 rounded-lg text-white focus:outline-none focus:border-blue-500"
          />
        </div>
        <div>
          <label className="block text-gray-300 text-sm font-medium mb-2">
            Umbral de Advertencia
          </label>
          <input
            type="number"
            defaultValue="75"
            min="0"
            max="100"
            className="w-full p-3 bg-gray-700 border border-gray-600 rounded-lg text-white focus:outline-none focus:border-blue-500"
          />
        </div>
      </div>

      <div className="space-y-4">
        <div className="flex items-center justify-between p-4 bg-gray-700 rounded-lg">
          <span className="text-gray-300">Notificaciones por Email</span>
          <input type="checkbox" defaultChecked className="w-4 h-4 text-blue-600" />
        </div>
        <div className="flex items-center justify-between p-4 bg-gray-700 rounded-lg">
          <span className="text-gray-300">Notificaciones por SMS</span>
          <input type="checkbox" className="w-4 h-4 text-blue-600" />
        </div>
        <div className="flex items-center justify-between p-4 bg-gray-700 rounded-lg">
          <span className="text-gray-300">Notificaciones Push</span>
          <input type="checkbox" defaultChecked className="w-4 h-4 text-blue-600" />
        </div>
        <div className="flex items-center justify-between p-4 bg-gray-700 rounded-lg">
          <span className="text-gray-300">Sonidos de Alarma</span>
          <input type="checkbox" defaultChecked className="w-4 h-4 text-blue-600" />
        </div>
      </div>
    </div>
  );

  const renderProtocolConfig = () => (
    <div className="space-y-6">
      <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
        <div>
          <label className="block text-gray-300 text-sm font-medium mb-2">
            Intervalo de Escaneo OPC-UA (ms)
          </label>
          <input
            type="number"
            defaultValue="1000"
            min="100"
            className="w-full p-3 bg-gray-700 border border-gray-600 rounded-lg text-white focus:outline-none focus:border-blue-500"
          />
        </div>
        <div>
          <label className="block text-gray-300 text-sm font-medium mb-2">
            Intervalo de Escaneo Modbus (ms)
          </label>
          <input
            type="number"
            defaultValue="500"
            min="100"
            className="w-full p-3 bg-gray-700 border border-gray-600 rounded-lg text-white focus:outline-none focus:border-blue-500"
          />
        </div>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
        <div>
          <label className="block text-gray-300 text-sm font-medium mb-2">
            Reintentos de Conexión
          </label>
          <input
            type="number"
            defaultValue="3"
            min="1"
            max="10"
            className="w-full p-3 bg-gray-700 border border-gray-600 rounded-lg text-white focus:outline-none focus:border-blue-500"
          />
        </div>
        <div>
          <label className="block text-gray-300 text-sm font-medium mb-2">
            Timeout de Reintento (segundos)
          </label>
          <input
            type="number"
            defaultValue="10"
            min="1"
            className="w-full p-3 bg-gray-700 border border-gray-600 rounded-lg text-white focus:outline-none focus:border-blue-500"
          />
        </div>
      </div>

      <div className="space-y-4">
        <div className="flex items-center justify-between p-4 bg-gray-700 rounded-lg">
          <span className="text-gray-300">Reconexión Automática</span>
          <input type="checkbox" defaultChecked className="w-4 h-4 text-blue-600" />
        </div>
        <div className="flex items-center justify-between p-4 bg-gray-700 rounded-lg">
          <span className="text-gray-300">Buffer de Datos</span>
          <input type="checkbox" defaultChecked className="w-4 h-4 text-blue-600" />
        </div>
        <div className="flex items-center justify-between p-4 bg-gray-700 rounded-lg">
          <span className="text-gray-300">Compresión de Datos</span>
          <input type="checkbox" className="w-4 h-4 text-blue-600" />
        </div>
      </div>
    </div>
  );

  const renderTabContent = () => {
    switch (activeTab) {
      case 'general':
        return renderGeneralConfig();
      case 'network':
        return renderNetworkConfig();
      case 'security':
        return renderSecurityConfig();
      case 'database':
        return renderDatabaseConfig();
      case 'alarms':
        return renderAlarmConfig();
      case 'protocols':
        return renderProtocolConfig();
      default:
        return renderGeneralConfig();
    }
  };

  return (
    <div className="flex-1 overflow-auto bg-gray-900 p-6">
      <div className="flex justify-between items-center mb-6">
        <div>
          <h1 className="text-3xl font-bold text-white">Configuración del Sistema</h1>
          <p className="text-gray-400 mt-1">Configure los parámetros del sistema SCADA</p>
        </div>
        <div className="flex space-x-4">
          <button className="bg-gray-600 hover:bg-gray-700 text-white px-4 py-2 rounded-lg">
            Restaurar Valores
          </button>
          <button className="bg-green-600 hover:bg-green-700 text-white px-4 py-2 rounded-lg">
            Guardar Configuración
          </button>
        </div>
      </div>

      <div className="flex flex-col lg:flex-row gap-6">
        {/* Sidebar de tabs */}
        <div className="lg:w-64">
          <nav className="space-y-2">
            {tabs.map((tab) => {
              const Icon = tab.icon;
              return (
                <button
                  key={tab.id}
                  onClick={() => setActiveTab(tab.id)}
                  className={`w-full flex items-center space-x-3 px-4 py-3 rounded-lg transition-colors ${
                    activeTab === tab.id
                      ? 'bg-blue-600 text-white'
                      : 'text-gray-300 hover:bg-gray-700'
                  }`}
                >
                  <Icon className="w-5 h-5" />
                  <span>{tab.name}</span>
                </button>
              );
            })}
          </nav>
        </div>

        {/* Contenido del tab */}
        <div className="flex-1 bg-gray-800 rounded-lg border border-gray-700">
          <div className="p-6 border-b border-gray-700">
            <h2 className="text-xl font-semibold text-white">
              {tabs.find(tab => tab.id === activeTab)?.name}
            </h2>
          </div>
          <div className="p-6">
            {renderTabContent()}
          </div>
        </div>
      </div>
    </div>
  );
};

export default Configuration;