import React from 'react';
import { 
  Menu, 
  Bell, 
  Search, 
  Sun, 
  Moon, 
  Settings,
  RefreshCw,
  AlertCircle
} from 'lucide-react';
import { useEDISystem } from '../contexts/EDISystemContext';

export function Header() {
  const { state, toggleSidebar, setTheme } = useEDISystem();

  const handleThemeToggle = () => {
    setTheme(state.theme === 'light' ? 'dark' : 'light');
  };

  const handleRefresh = () => {
    // Recargar métricas y estado de salud
    window.location.reload();
  };

  return (
    <header className="bg-white shadow-sm border-b border-gray-200">
      <div className="flex items-center justify-between h-16 px-6">
        {/* Left side */}
        <div className="flex items-center space-x-4">
          {/* Mobile menu button */}
          <button
            onClick={toggleSidebar}
            className="lg:hidden p-2 rounded-md text-gray-400 hover:text-gray-500 hover:bg-gray-100"
          >
            <Menu className="h-6 w-6" />
          </button>

          {/* Search */}
          <div className="hidden md:block">
            <div className="relative">
              <div className="absolute inset-y-0 left-0 pl-3 flex items-center pointer-events-none">
                <Search className="h-5 w-5 text-gray-400" />
              </div>
              <input
                type="text"
                className="block w-full pl-10 pr-3 py-2 border border-gray-300 rounded-md leading-5 bg-white placeholder-gray-500 focus:outline-none focus:placeholder-gray-400 focus:ring-1 focus:ring-blue-500 focus:border-blue-500 sm:text-sm"
                placeholder="Buscar documentos, partners..."
              />
            </div>
          </div>
        </div>

        {/* Right side */}
        <div className="flex items-center space-x-4">
          {/* Health status indicator */}
          <div className="hidden sm:flex items-center space-x-2">
            <div className={`
              w-2 h-2 rounded-full
              ${state.healthStatus?.status === 'healthy' ? 'bg-green-400' : 'bg-red-400'}
            `} />
            <span className="text-sm text-gray-600">
              {state.healthStatus?.status === 'healthy' ? 'Sistema Operativo' : 'Sistema con Errores'}
            </span>
          </div>

          {/* Refresh button */}
          <button
            onClick={handleRefresh}
            className="p-2 text-gray-400 hover:text-gray-500 hover:bg-gray-100 rounded-md"
            title="Actualizar"
          >
            <RefreshCw className="h-5 w-5" />
          </button>

          {/* Theme toggle */}
          <button
            onClick={handleThemeToggle}
            className="p-2 text-gray-400 hover:text-gray-500 hover:bg-gray-100 rounded-md"
            title={state.theme === 'light' ? 'Cambiar a modo oscuro' : 'Cambiar a modo claro'}
          >
            {state.theme === 'light' ? (
              <Moon className="h-5 w-5" />
            ) : (
              <Sun className="h-5 w-5" />
            )}
          </button>

          {/* Notifications */}
          <button className="p-2 text-gray-400 hover:text-gray-500 hover:bg-gray-100 rounded-md relative">
            <Bell className="h-5 w-5" />
            {/* Notification badge */}
            <span className="absolute top-1 right-1 block h-2 w-2 rounded-full bg-red-400 ring-2 ring-white"></span>
          </button>

          {/* Settings */}
          <button className="p-2 text-gray-400 hover:text-gray-500 hover:bg-gray-100 rounded-md">
            <Settings className="h-5 w-5" />
          </button>

          {/* User menu */}
          <div className="relative">
            <button className="flex items-center space-x-2 text-sm text-gray-700 hover:text-gray-900">
              <div className="w-8 h-8 bg-blue-500 rounded-full flex items-center justify-center">
                <span className="text-white font-medium">U</span>
              </div>
              <span className="hidden md:block">Usuario Admin</span>
            </button>
          </div>
        </div>
      </div>

      {/* Status bar for alerts */}
      {state.healthStatus?.status !== 'healthy' && (
        <div className="bg-red-50 border-t border-red-200 px-6 py-2">
          <div className="flex items-center space-x-2">
            <AlertCircle className="h-4 w-4 text-red-500" />
            <span className="text-sm text-red-700">
              Sistema con problemas: {state.healthStatus?.checks?.database?.message || 'Verificar estado'}
            </span>
          </div>
        </div>
      )}

      {/* Loading bar for system operations */}
      {state.documentsLoading || state.partnersLoading || state.monitoringLoading ? (
        <div className="h-1 bg-blue-50">
          <div className="h-1 bg-blue-500 animate-pulse" style={{ width: '60%' }}></div>
        </div>
      ) : null}
    </header>
  );
}
