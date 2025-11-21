import React from 'react';
import { Link, useLocation } from 'react-router-dom';
import { 
  LayoutDashboard, 
  FileText, 
  Users, 
  Settings, 
  Activity,
  CheckCircle,
  Monitor,
  Database
} from 'lucide-react';
import { useEDISystem } from '../contexts/EDISystemContext';

interface NavItem {
  name: string;
  href: string;
  icon: React.ComponentType<any>;
  badge?: string;
}

const navigation: NavItem[] = [
  { name: 'Dashboard', href: '/', icon: LayoutDashboard },
  { name: 'Documentos', href: '/documents', icon: FileText },
  { name: 'Partners', href: '/partners', icon: Users },
  { name: 'Procesamiento', href: '/processing', icon: Activity },
  { name: 'Validación', href: '/validation', icon: CheckCircle },
  { name: 'Monitoreo', href: '/monitoring', icon: Monitor },
  { name: 'Configuración', href: '/settings', icon: Settings },
];

export function Sidebar() {
  const location = useLocation();
  const { state } = useEDISystem();

  return (
    <div className="flex flex-col h-full">
      {/* Logo */}
      <div className="flex items-center px-6 py-4 border-b border-gray-200">
        <Database className="h-8 w-8 text-blue-600" />
        <div className="ml-3">
          <h1 className="text-lg font-semibold text-gray-900">EDI System</h1>
          <p className="text-sm text-gray-500">Electronic Data Interchange</p>
        </div>
      </div>

      {/* Navigation */}
      <nav className="flex-1 px-4 py-6 space-y-2">
        {navigation.map((item) => {
          const isActive = location.pathname === item.href || 
            (item.href !== '/' && location.pathname.startsWith(item.href));
          
          return (
            <Link
              key={item.name}
              to={item.href}
              className={`
                group flex items-center px-3 py-2 text-sm font-medium rounded-lg transition-colors
                ${isActive
                  ? 'bg-blue-50 text-blue-700 border-r-2 border-blue-700'
                  : 'text-gray-600 hover:text-gray-900 hover:bg-gray-50'
                }
              `}
            >
              <item.icon
                className={`
                  mr-3 h-5 w-5 flex-shrink-0
                  ${isActive ? 'text-blue-500' : 'text-gray-400 group-hover:text-gray-500'}
                `}
              />
              {item.name}
              {item.badge && (
                <span className="ml-auto bg-blue-100 text-blue-600 px-2 py-1 text-xs rounded-full">
                  {item.badge}
                </span>
              )}
            </Link>
          );
        })}
      </nav>

      {/* Status indicator */}
      <div className="px-4 py-4 border-t border-gray-200">
        <div className="flex items-center space-x-3">
          <div className={`
            w-3 h-3 rounded-full
            ${state.healthStatus?.status === 'healthy' ? 'bg-green-400' : 'bg-red-400'}
          `} />
          <div className="flex-1">
            <p className="text-sm font-medium text-gray-900">
              Sistema {state.healthStatus?.status === 'healthy' ? 'Operativo' : 'Con Errores'}
            </p>
            <p className="text-xs text-gray-500">
              {state.healthStatus?.checks?.database?.message || 'Verificando...'}
            </p>
          </div>
        </div>

        {/* Quick stats */}
        <div className="mt-4 grid grid-cols-2 gap-4">
          <div className="bg-gray-50 rounded-lg p-3">
            <p className="text-xs text-gray-500">Documentos</p>
            <p className="text-lg font-semibold text-gray-900">
              {state.metrics?.documents?.total || 0}
            </p>
          </div>
          <div className="bg-gray-50 rounded-lg p-3">
            <p className="text-xs text-gray-500">Partners</p>
            <p className="text-lg font-semibold text-gray-900">
              {state.metrics?.partners?.total || 0}
            </p>
          </div>
        </div>
      </div>

      {/* Version info */}
      <div className="px-4 py-2 border-t border-gray-200">
        <p className="text-xs text-gray-400 text-center">
          EDI System v1.0.0
        </p>
      </div>
    </div>
  );
}
