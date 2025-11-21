import React from 'react';
import { Link, useLocation } from 'react-router-dom';
import { 
  LayoutDashboard, 
  Cpu, 
  Tags, 
  AlertTriangle, 
  FileText, 
  Settings, 
  User, 
  Activity,
  Wifi,
  WifiOff
} from 'lucide-react';
import { useSCADA } from '../context/SCADAContext';

const Sidebar: React.FC = () => {
  const location = useLocation();
  const { isConnected, connectionStatus, currentUser, alarms } = useSCADA();

  const menuItems = [
    { path: '/dashboard', icon: LayoutDashboard, label: 'Dashboard', badge: null },
    { path: '/devices', icon: Cpu, label: 'Dispositivos', badge: null },
    { path: '/tags', icon: Tags, label: 'Tags/Puntos', badge: null },
    { path: '/alarms', icon: AlertTriangle, label: 'Alarmas', badge: alarms.filter(a => a.active && !a.acknowledged).length },
    { path: '/reports', icon: FileText, label: 'Reportes', badge: null },
    { path: '/configuration', icon: Settings, label: 'Configuración', badge: null },
    { path: '/profile', icon: User, label: 'Perfil', badge: null },
  ];

  const getStatusColor = () => {
    if (isConnected) return 'text-green-400';
    return 'text-red-400';
  };

  const getStatusIcon = () => {
    if (isConnected) return <Wifi className="w-4 h-4" />;
    return <WifiOff className="w-4 h-4" />;
  };

  return (
    <div className="w-64 bg-gray-800 text-white flex flex-col">
      {/* Header */}
      <div className="p-6 border-b border-gray-700">
        <div className="flex items-center space-x-3">
          <Activity className="w-8 h-8 text-blue-500" />
          <div>
            <h1 className="text-xl font-bold">SCADA Industrial</h1>
            <div className={`flex items-center space-x-2 text-sm ${getStatusColor()}`}>
              {getStatusIcon()}
              <span>{connectionStatus}</span>
            </div>
          </div>
        </div>
      </div>

      {/* User Info */}
      <div className="p-4 border-b border-gray-700">
        <div className="flex items-center space-x-3">
          <div className="w-10 h-10 bg-blue-600 rounded-full flex items-center justify-center">
            <User className="w-6 h-6" />
          </div>
          <div>
            <p className="text-sm font-medium">{currentUser?.username}</p>
            <p className="text-xs text-gray-400">{currentUser?.role}</p>
          </div>
        </div>
      </div>

      {/* Navigation */}
      <nav className="flex-1 p-4">
        <ul className="space-y-2">
          {menuItems.map((item) => {
            const isActive = location.pathname === item.path || 
                           (location.pathname === '/' && item.path === '/dashboard');
            const Icon = item.icon;
            
            return (
              <li key={item.path}>
                <Link
                  to={item.path}
                  className={`
                    flex items-center space-x-3 px-4 py-3 rounded-lg transition-colors duration-200
                    ${isActive 
                      ? 'bg-blue-600 text-white' 
                      : 'text-gray-300 hover:bg-gray-700 hover:text-white'
                    }
                  `}
                >
                  <Icon className="w-5 h-5" />
                  <span className="flex-1">{item.label}</span>
                  {item.badge && item.badge > 0 && (
                    <span className="bg-red-500 text-white text-xs px-2 py-1 rounded-full">
                      {item.badge}
                    </span>
                  )}
                </Link>
              </li>
            );
          })}
        </ul>
      </nav>

      {/* Status Footer */}
      <div className="p-4 border-t border-gray-700">
        <div className="text-xs text-gray-400">
          <div className="flex justify-between items-center">
            <span>Protocolos Activos</span>
            <span className="text-green-400">4</span>
          </div>
          <div className="flex justify-between items-center mt-1">
            <span>Tags Monitoreados</span>
            <span className="text-blue-400">156</span>
          </div>
          <div className="flex justify-between items-center mt-1">
            <span>Alarmas Pendientes</span>
            <span className={alarms.filter(a => a.active && !a.acknowledged).length > 0 ? 'text-red-400' : 'text-green-400'}>
              {alarms.filter(a => a.active && !a.acknowledged).length}
            </span>
          </div>
        </div>
      </div>
    </div>
  );
};

export default Sidebar;