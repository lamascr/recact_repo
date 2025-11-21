import React, { useState } from 'react';
import { Plus, Cpu, Wifi, WifiOff, Settings, Trash2, Play, Square, Edit } from 'lucide-react';
import { useSCADA } from '../context/SCADAContext';
import toast from 'react-hot-toast';

const DeviceManagement: React.FC = () => {
  const { devices, connectDevice, disconnectDevice, refreshDevices } = useSCADA();
  const [showAddModal, setShowAddModal] = useState(false);
  const [newDevice, setNewDevice] = useState({
    name: '',
    protocol: 'OPC-UA',
    ip_address: '',
    port: 4840,
    description: ''
  });
  const [selectedDevice, setSelectedDevice] = useState<any>(null);

  const protocols = [
    { value: 'OPC-UA', label: 'OPC-UA', defaultPort: 4840 },
    { value: 'Modbus', label: 'Modbus TCP/RTU', defaultPort: 502 },
    { value: 'DNP3', label: 'DNP3', defaultPort: 20000 },
    { value: 'IEC-61850', label: 'IEC 61850', defaultPort: 102 }
  ];

  const handleAddDevice = async (e: React.FormEvent) => {
    e.preventDefault();
    
    try {
      // Crear dispositivo en la base de datos
      const deviceData = {
        name: newDevice.name,
        protocol: newDevice.protocol,
        ip_address: newDevice.ip_address,
        port: newDevice.port,
        status: 'disconnected',
        device_info: {
          description: newDevice.description,
          protocol: newDevice.protocol
        }
      };

      // Aquí normalmente harías la llamada a Supabase para crear el dispositivo
      // Por simplicidad, simulamos la creación
      toast.success('Dispositivo agregado correctamente');
      setShowAddModal(false);
      setNewDevice({ name: '', protocol: 'OPC-UA', ip_address: '', port: 4840, description: '' });
      await refreshDevices();
    } catch (error) {
      toast.error('Error agregando dispositivo');
    }
  };

  const handleConnectDevice = async (device: any) => {
    try {
      await connectDevice(device);
    } catch (error) {
      toast.error('Error conectando dispositivo');
    }
  };

  const handleDisconnectDevice = async (deviceId: string) => {
    try {
      await disconnectDevice(deviceId);
    } catch (error) {
      toast.error('Error desconectando dispositivo');
    }
  };

  const getStatusColor = (status: string) => {
    switch (status) {
      case 'connected':
        return 'bg-green-600';
      case 'disconnected':
        return 'bg-gray-600';
      case 'error':
        return 'bg-red-600';
      case 'connecting':
        return 'bg-yellow-600';
      default:
        return 'bg-gray-600';
    }
  };

  const getProtocolIcon = (protocol: string) => {
    return <Cpu className="w-5 h-5" />;
  };

  return (
    <div className="flex-1 overflow-auto bg-gray-900 p-6">
      {/* Header */}
      <div className="flex justify-between items-center mb-6">
        <div>
          <h1 className="text-3xl font-bold text-white">Gestión de Dispositivos</h1>
          <p className="text-gray-400 mt-1">
            Configure y administre dispositivos industriales SCADA
          </p>
        </div>
        <button
          onClick={() => setShowAddModal(true)}
          className="bg-blue-600 hover:bg-blue-700 text-white px-4 py-2 rounded-lg flex items-center space-x-2 transition-colors"
        >
          <Plus className="w-5 h-5" />
          <span>Agregar Dispositivo</span>
        </button>
      </div>

      {/* Estadísticas */}
      <div className="grid grid-cols-1 md:grid-cols-4 gap-6 mb-8">
        <div className="bg-gray-800 rounded-lg p-6 border border-gray-700">
          <div className="flex items-center justify-between">
            <div>
              <p className="text-gray-400 text-sm">Total Dispositivos</p>
              <p className="text-2xl font-bold text-white">{devices.length}</p>
            </div>
            <Cpu className="w-8 h-8 text-blue-500" />
          </div>
        </div>
        <div className="bg-gray-800 rounded-lg p-6 border border-gray-700">
          <div className="flex items-center justify-between">
            <div>
              <p className="text-gray-400 text-sm">Conectados</p>
              <p className="text-2xl font-bold text-green-500">
                {devices.filter(d => d.status === 'connected').length}
              </p>
            </div>
            <Wifi className="w-8 h-8 text-green-500" />
          </div>
        </div>
        <div className="bg-gray-800 rounded-lg p-6 border border-gray-700">
          <div className="flex items-center justify-between">
            <div>
              <p className="text-gray-400 text-sm">Desconectados</p>
              <p className="text-2xl font-bold text-gray-500">
                {devices.filter(d => d.status === 'disconnected').length}
              </p>
            </div>
            <WifiOff className="w-8 h-8 text-gray-500" />
          </div>
        </div>
        <div className="bg-gray-800 rounded-lg p-6 border border-gray-700">
          <div className="flex items-center justify-between">
            <div>
              <p className="text-gray-400 text-sm">Con Errores</p>
              <p className="text-2xl font-bold text-red-500">
                {devices.filter(d => d.status === 'error').length}
              </p>
            </div>
            <Settings className="w-8 h-8 text-red-500" />
          </div>
        </div>
      </div>

      {/* Lista de dispositivos */}
      <div className="bg-gray-800 rounded-lg border border-gray-700">
        <div className="p-6 border-b border-gray-700">
          <h2 className="text-xl font-semibold text-white">Dispositivos Configurados</h2>
        </div>
        <div className="overflow-x-auto">
          <table className="w-full">
            <thead className="bg-gray-700">
              <tr>
                <th className="text-left p-4 text-gray-300 font-medium">Dispositivo</th>
                <th className="text-left p-4 text-gray-300 font-medium">Protocolo</th>
                <th className="text-left p-4 text-gray-300 font-medium">IP/Puerto</th>
                <th className="text-left p-4 text-gray-300 font-medium">Estado</th>
                <th className="text-left p-4 text-gray-300 font-medium">Última Conexión</th>
                <th className="text-left p-4 text-gray-300 font-medium">Acciones</th>
              </tr>
            </thead>
            <tbody>
              {devices.length === 0 ? (
                <tr>
                  <td colSpan={6} className="text-center p-8 text-gray-500">
                    No hay dispositivos configurados. Haga clic en "Agregar Dispositivo" para comenzar.
                  </td>
                </tr>
              ) : (
                devices.map((device) => (
                  <tr key={device.id} className="border-b border-gray-700 hover:bg-gray-750">
                    <td className="p-4">
                      <div className="flex items-center space-x-3">
                        {getProtocolIcon(device.protocol)}
                        <div>
                          <div className="text-white font-medium">{device.name}</div>
                          <div className="text-gray-400 text-sm">
                            {device.device_info?.description || 'Sin descripción'}
                          </div>
                        </div>
                      </div>
                    </td>
                    <td className="p-4">
                      <span className="px-2 py-1 bg-blue-600 text-white text-xs rounded">
                        {device.protocol}
                      </span>
                    </td>
                    <td className="p-4">
                      <div className="text-white font-mono text-sm">
                        {device.ip_address}:{device.port}
                      </div>
                    </td>
                    <td className="p-4">
                      <div className="flex items-center space-x-2">
                        <div className={`w-2 h-2 rounded-full ${getStatusColor(device.status)}`}></div>
                        <span className="text-white text-sm capitalize">{device.status}</span>
                      </div>
                    </td>
                    <td className="p-4 text-gray-400 text-sm">
                      {device.last_connected 
                        ? new Date(device.last_connected).toLocaleString('es-ES')
                        : 'Nunca'
                      }
                    </td>
                    <td className="p-4">
                      <div className="flex items-center space-x-2">
                        {device.status === 'connected' ? (
                          <button
                            onClick={() => handleDisconnectDevice(device.id)}
                            className="bg-red-600 hover:bg-red-700 text-white p-2 rounded transition-colors"
                            title="Desconectar"
                          >
                            <Square className="w-4 h-4" />
                          </button>
                        ) : (
                          <button
                            onClick={() => handleConnectDevice(device)}
                            className="bg-green-600 hover:bg-green-700 text-white p-2 rounded transition-colors"
                            title="Conectar"
                          >
                            <Play className="w-4 h-4" />
                          </button>
                        )}
                        <button
                          onClick={() => setSelectedDevice(device)}
                          className="bg-blue-600 hover:bg-blue-700 text-white p-2 rounded transition-colors"
                          title="Editar"
                        >
                          <Edit className="w-4 h-4" />
                        </button>
                        <button
                          className="bg-gray-600 hover:bg-gray-700 text-white p-2 rounded transition-colors"
                          title="Configurar"
                        >
                          <Settings className="w-4 h-4" />
                        </button>
                        <button
                          className="bg-red-600 hover:bg-red-700 text-white p-2 rounded transition-colors"
                          title="Eliminar"
                        >
                          <Trash2 className="w-4 h-4" />
                        </button>
                      </div>
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      </div>

      {/* Modal para agregar dispositivo */}
      {showAddModal && (
        <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50">
          <div className="bg-gray-800 rounded-lg p-6 w-full max-w-md">
            <h2 className="text-xl font-semibold text-white mb-4">Agregar Dispositivo</h2>
            <form onSubmit={handleAddDevice} className="space-y-4">
              <div>
                <label className="block text-gray-300 text-sm font-medium mb-2">
                  Nombre del Dispositivo
                </label>
                <input
                  type="text"
                  value={newDevice.name}
                  onChange={(e) => setNewDevice({ ...newDevice, name: e.target.value })}
                  className="w-full p-3 bg-gray-700 border border-gray-600 rounded-lg text-white focus:outline-none focus:border-blue-500"
                  placeholder="ej. PLC Principal"
                  required
                />
              </div>
              
              <div>
                <label className="block text-gray-300 text-sm font-medium mb-2">
                  Protocolo
                </label>
                <select
                  value={newDevice.protocol}
                  onChange={(e) => {
                    const protocol = protocols.find(p => p.value === e.target.value);
                    setNewDevice({ 
                      ...newDevice, 
                      protocol: e.target.value,
                      port: protocol?.defaultPort || 4840
                    });
                  }}
                  className="w-full p-3 bg-gray-700 border border-gray-600 rounded-lg text-white focus:outline-none focus:border-blue-500"
                >
                  {protocols.map(protocol => (
                    <option key={protocol.value} value={protocol.value}>
                      {protocol.label}
                    </option>
                  ))}
                </select>
              </div>
              
              <div className="grid grid-cols-2 gap-4">
                <div>
                  <label className="block text-gray-300 text-sm font-medium mb-2">
                    Dirección IP
                  </label>
                  <input
                    type="text"
                    value={newDevice.ip_address}
                    onChange={(e) => setNewDevice({ ...newDevice, ip_address: e.target.value })}
                    className="w-full p-3 bg-gray-700 border border-gray-600 rounded-lg text-white focus:outline-none focus:border-blue-500"
                    placeholder="192.168.1.100"
                    required
                  />
                </div>
                <div>
                  <label className="block text-gray-300 text-sm font-medium mb-2">
                    Puerto
                  </label>
                  <input
                    type="number"
                    value={newDevice.port}
                    onChange={(e) => setNewDevice({ ...newDevice, port: parseInt(e.target.value) })}
                    className="w-full p-3 bg-gray-700 border border-gray-600 rounded-lg text-white focus:outline-none focus:border-blue-500"
                    required
                  />
                </div>
              </div>
              
              <div>
                <label className="block text-gray-300 text-sm font-medium mb-2">
                  Descripción (Opcional)
                </label>
                <textarea
                  value={newDevice.description}
                  onChange={(e) => setNewDevice({ ...newDevice, description: e.target.value })}
                  className="w-full p-3 bg-gray-700 border border-gray-600 rounded-lg text-white focus:outline-none focus:border-blue-500"
                  rows={3}
                  placeholder="Descripción del dispositivo..."
                />
              </div>
              
              <div className="flex justify-end space-x-4 pt-4">
                <button
                  type="button"
                  onClick={() => setShowAddModal(false)}
                  className="bg-gray-600 hover:bg-gray-700 text-white px-4 py-2 rounded-lg transition-colors"
                >
                  Cancelar
                </button>
                <button
                  type="submit"
                  className="bg-blue-600 hover:bg-blue-700 text-white px-4 py-2 rounded-lg transition-colors"
                >
                  Agregar
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
};

export default DeviceManagement;