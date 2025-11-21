import React, { useState } from 'react';
import { User, Settings, Shield, Bell, LogOut, Edit, Save, X } from 'lucide-react';
import { useSCADA } from '../context/SCADAContext';
import toast from 'react-hot-toast';

const UserProfile: React.FC = () => {
  const { currentUser, logout } = useSCADA();
  const [isEditing, setIsEditing] = useState(false);
  const [editedUser, setEditedUser] = useState(currentUser);

  const handleSave = () => {
    // Simular guardado
    toast.success('Perfil actualizado correctamente');
    setIsEditing(false);
  };

  const handleCancel = () => {
    setEditedUser(currentUser);
    setIsEditing(false);
  };

  const handleLogout = () => {
    if (window.confirm('¿Está seguro que desea cerrar sesión?')) {
      logout();
    }
  };

  const recentActivities = [
    { action: 'Reconoció alarma TEMP_001', time: 'Hace 5 minutos', type: 'alarm' },
    { action: 'Modificó configuración del dispositivo PLC_01', time: 'Hace 15 minutos', type: 'config' },
    { action: 'Generó reporte de rendimiento', time: 'Hace 1 hora', type: 'report' },
    { action: 'Conectó dispositivo DNP3_02', time: 'Hace 2 horas', type: 'device' },
    { action: 'Creó nuevo tag PRESSURE_003', time: 'Hace 3 horas', type: 'tag' },
  ];

  const userPermissions = [
    { module: 'Dispositivos', read: true, write: true, admin: false },
    { module: 'Tags/Puntos', read: true, write: true, admin: false },
    { module: 'Alarmas', read: true, write: true, admin: false },
    { module: 'Reportes', read: true, write: false, admin: false },
    { module: 'Configuración', read: true, write: false, admin: true },
    { module: 'Usuarios', read: false, write: false, admin: false },
  ];

  const getActivityIcon = (type: string) => {
    switch (type) {
      case 'alarm':
        return <Bell className="w-4 h-4 text-red-500" />;
      case 'config':
        return <Settings className="w-4 h-4 text-blue-500" />;
      case 'report':
        return <Edit className="w-4 h-4 text-green-500" />;
      case 'device':
        return <Shield className="w-4 h-4 text-purple-500" />;
      case 'tag':
        return <User className="w-4 h-4 text-yellow-500" />;
      default:
        return <User className="w-4 h-4 text-gray-500" />;
    }
  };

  return (
    <div className="flex-1 overflow-auto bg-gray-900 p-6">
      <div className="flex justify-between items-center mb-6">
        <div>
          <h1 className="text-3xl font-bold text-white">Perfil de Usuario</h1>
          <p className="text-gray-400 mt-1">Gestione su información personal y configuraciones</p>
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        {/* Información del usuario */}
        <div className="lg:col-span-2 space-y-6">
          {/* Tarjeta principal de perfil */}
          <div className="bg-gray-800 rounded-lg border border-gray-700">
            <div className="p-6 border-b border-gray-700">
              <div className="flex justify-between items-center">
                <h2 className="text-xl font-semibold text-white">Información Personal</h2>
                {!isEditing ? (
                  <button
                    onClick={() => setIsEditing(true)}
                    className="bg-blue-600 hover:bg-blue-700 text-white px-3 py-2 rounded-lg flex items-center space-x-2"
                  >
                    <Edit className="w-4 h-4" />
                    <span>Editar</span>
                  </button>
                ) : (
                  <div className="flex space-x-2">
                    <button
                      onClick={handleSave}
                      className="bg-green-600 hover:bg-green-700 text-white px-3 py-2 rounded-lg flex items-center space-x-2"
                    >
                      <Save className="w-4 h-4" />
                      <span>Guardar</span>
                    </button>
                    <button
                      onClick={handleCancel}
                      className="bg-gray-600 hover:bg-gray-700 text-white px-3 py-2 rounded-lg flex items-center space-x-2"
                    >
                      <X className="w-4 h-4" />
                      <span>Cancelar</span>
                    </button>
                  </div>
                )}
              </div>
            </div>
            <div className="p-6">
              <div className="flex items-center space-x-6 mb-6">
                <div className="w-20 h-20 bg-blue-600 rounded-full flex items-center justify-center">
                  <User className="w-10 h-10 text-white" />
                </div>
                <div>
                  <h3 className="text-xl font-semibold text-white">
                    {editedUser?.username || 'Usuario'}
                  </h3>
                  <p className="text-gray-400">{editedUser?.email || 'email@empresa.com'}</p>
                  <span className="inline-block mt-2 px-3 py-1 bg-blue-600 text-white text-sm rounded-full">
                    {editedUser?.role || 'operator'}
                  </span>
                </div>
              </div>

              <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                <div>
                  <label className="block text-gray-300 text-sm font-medium mb-2">
                    Nombre de Usuario
                  </label>
                  {isEditing ? (
                    <input
                      type="text"
                      value={editedUser?.username || ''}
                      onChange={(e) => setEditedUser({ ...editedUser!, username: e.target.value })}
                      className="w-full p-3 bg-gray-700 border border-gray-600 rounded-lg text-white focus:outline-none focus:border-blue-500"
                    />
                  ) : (
                    <p className="text-white">{currentUser?.username}</p>
                  )}
                </div>
                <div>
                  <label className="block text-gray-300 text-sm font-medium mb-2">
                    Email
                  </label>
                  {isEditing ? (
                    <input
                      type="email"
                      value={editedUser?.email || ''}
                      onChange={(e) => setEditedUser({ ...editedUser!, email: e.target.value })}
                      className="w-full p-3 bg-gray-700 border border-gray-600 rounded-lg text-white focus:outline-none focus:border-blue-500"
                    />
                  ) : (
                    <p className="text-white">{currentUser?.email}</p>
                  )}
                </div>
                <div>
                  <label className="block text-gray-300 text-sm font-medium mb-2">
                    Rol
                  </label>
                  <p className="text-white capitalize">{currentUser?.role}</p>
                </div>
                <div>
                  <label className="block text-gray-300 text-sm font-medium mb-2">
                    Último Acceso
                  </label>
                  <p className="text-white">
                    {currentUser?.last_login 
                      ? new Date(currentUser.last_login).toLocaleString('es-ES')
                      : 'Nunca'
                    }
                  </p>
                </div>
              </div>
            </div>
          </div>

          {/* Actividad reciente */}
          <div className="bg-gray-800 rounded-lg border border-gray-700">
            <div className="p-6 border-b border-gray-700">
              <h2 className="text-xl font-semibold text-white">Actividad Reciente</h2>
            </div>
            <div className="p-6">
              <div className="space-y-4">
                {recentActivities.map((activity, index) => (
                  <div key={index} className="flex items-center space-x-4 p-4 bg-gray-700 rounded-lg">
                    {getActivityIcon(activity.type)}
                    <div className="flex-1">
                      <p className="text-white">{activity.action}</p>
                      <p className="text-gray-400 text-sm">{activity.time}</p>
                    </div>
                  </div>
                ))}
              </div>
            </div>
          </div>
        </div>

        {/* Panel lateral */}
        <div className="space-y-6">
          {/* Permisos */}
          <div className="bg-gray-800 rounded-lg border border-gray-700">
            <div className="p-6 border-b border-gray-700">
              <h3 className="text-lg font-semibold text-white flex items-center space-x-2">
                <Shield className="w-5 h-5" />
                <span>Permisos</span>
              </h3>
            </div>
            <div className="p-6">
              <div className="space-y-3">
                {userPermissions.map((permission, index) => (
                  <div key={index} className="flex items-center justify-between">
                    <span className="text-gray-300 text-sm">{permission.module}</span>
                    <div className="flex space-x-1">
                      {permission.read && (
                        <span className="px-2 py-1 bg-green-600 text-green-100 text-xs rounded">R</span>
                      )}
                      {permission.write && (
                        <span className="px-2 py-1 bg-blue-600 text-blue-100 text-xs rounded">W</span>
                      )}
                      {permission.admin && (
                        <span className="px-2 py-1 bg-purple-600 text-purple-100 text-xs rounded">A</span>
                      )}
                    </div>
                  </div>
                ))}
              </div>
            </div>
          </div>

          {/* Estadísticas */}
          <div className="bg-gray-800 rounded-lg border border-gray-700">
            <div className="p-6 border-b border-gray-700">
              <h3 className="text-lg font-semibold text-white">Estadísticas</h3>
            </div>
            <div className="p-6 space-y-4">
              <div className="flex justify-between">
                <span className="text-gray-400">Alarmas reconocidas</span>
                <span className="text-white font-semibold">127</span>
              </div>
              <div className="flex justify-between">
                <span className="text-gray-400">Reportes generados</span>
                <span className="text-white font-semibold">45</span>
              </div>
              <div className="flex justify-between">
                <span className="text-gray-400">Dispositivos configurados</span>
                <span className="text-white font-semibold">23</span>
              </div>
              <div className="flex justify-between">
                <span className="text-gray-400">Tiempo de sesión</span>
                <span className="text-white font-semibold">4h 32m</span>
              </div>
            </div>
          </div>

          {/* Acciones rápidas */}
          <div className="bg-gray-800 rounded-lg border border-gray-700">
            <div className="p-6 border-b border-gray-700">
              <h3 className="text-lg font-semibold text-white">Acciones</h3>
            </div>
            <div className="p-6 space-y-3">
              <button className="w-full bg-blue-600 hover:bg-blue-700 text-white px-4 py-2 rounded-lg flex items-center space-x-2">
                <Settings className="w-4 h-4" />
                <span>Cambiar Contraseña</span>
              </button>
              <button className="w-full bg-gray-600 hover:bg-gray-700 text-white px-4 py-2 rounded-lg flex items-center space-x-2">
                <Bell className="w-4 h-4" />
                <span>Notificaciones</span>
              </button>
              <button 
                onClick={handleLogout}
                className="w-full bg-red-600 hover:bg-red-700 text-white px-4 py-2 rounded-lg flex items-center space-x-2"
              >
                <LogOut className="w-4 h-4" />
                <span>Cerrar Sesión</span>
              </button>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};

export default UserProfile;