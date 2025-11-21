import { Outlet, Link, useLocation, useNavigate } from 'react-router-dom';
import { User } from '@supabase/supabase-js';
import { supabase } from '../../lib/supabase';
import { 
  LayoutDashboard, 
  Package, 
  FileText, 
  Settings, 
  LogOut, 
  RefreshCw,
  Menu,
  X,
  FolderOpen,
  Map,
  QrCode,
  BellRing,
  Search,
  Brain,
  Shield,
  Zap,
  Cpu,
  Workflow,
  Activity
} from 'lucide-react';
import { useState } from 'react';
import { ThemeSwitch } from '../../features/theme/ThemeToggle';
import { OfflineSyncIndicator } from '../../features/offline-sync/OfflineSync';

interface MainLayoutProps {
  user: User;
}

export default function MainLayout({ user }: MainLayoutProps) {
  const location = useLocation();
  const navigate = useNavigate();
  const [sidebarOpen, setSidebarOpen] = useState(false);

  const handleLogout = async () => {
    await supabase.auth.signOut();
    navigate('/login');
  };

  const menuItems = [
    { path: '/dashboard', icon: LayoutDashboard, label: 'Dashboard' },
    { path: '/inventory', icon: Package, label: 'Inventario' },
    { path: '/advanced-search', icon: Search, label: 'Búsqueda Inteligente' },
    { path: '/categories', icon: FolderOpen, label: 'Categorías' },
    { path: '/warehouse-map', icon: Map, label: 'Mapa de Almacén' },
    { path: '/qr-codes', icon: QrCode, label: 'Códigos QR' },
    { path: '/alerts', icon: BellRing, label: 'Alertas' },
    { path: '/audit', icon: Shield, label: 'Auditoría & Compliance' },
    { path: '/reports', icon: FileText, label: 'Reportes' },
    { path: '/navision', icon: RefreshCw, label: 'Navision Sync' },
    
    // Enterprise V5 Section
    { path: '/enterprise-apis', icon: Cpu, label: 'APIs Enterprise' },
    { path: '/ml-predictions', icon: Brain, label: 'ML Predictions' },
    { path: '/iot-monitoring', icon: Activity, label: 'IoT Monitoring' },
    { path: '/workflows', icon: Workflow, label: 'Workflows' },
    
    { path: '/settings', icon: Settings, label: 'Configuración' },
  ];

  return (
    <div className="min-h-screen bg-gray-50 dark:bg-gray-900">
      {/* Header */}
      <header className="bg-white dark:bg-gray-800 shadow-sm border-b border-gray-200 dark:border-gray-700 fixed top-0 left-0 right-0 z-30">
        <div className="flex items-center justify-between px-4 py-3">
          <div className="flex items-center gap-4">
            <button
              onClick={() => setSidebarOpen(!sidebarOpen)}
              className="lg:hidden p-2 hover:bg-gray-100 dark:hover:bg-gray-700 rounded-lg"
            >
              {sidebarOpen ? <X size={24} className="text-gray-900 dark:text-white" /> : <Menu size={24} className="text-gray-900 dark:text-white" />}
            </button>
            <h1 className="text-xl font-bold text-gray-900 dark:text-white">
              ValveTech <span className="text-blue-600 dark:text-blue-400">Pro</span>
            </h1>
          </div>
          
          <div className="flex items-center gap-3">
            {/* Indicador de sincronización offline */}
            <div className="hidden md:block">
              <OfflineSyncIndicator />
            </div>
            
            {/* Toggle de tema */}
            <ThemeSwitch />
            
            {/* Email y logout */}
            <span className="text-sm text-gray-600 dark:text-gray-400 hidden sm:inline">
              {user.email}
            </span>
            <button
              onClick={handleLogout}
              className="flex items-center gap-2 px-3 py-2 text-sm text-red-600 dark:text-red-400 hover:bg-red-50 dark:hover:bg-red-900/20 rounded-lg transition-colors"
            >
              <LogOut size={18} />
              <span className="hidden sm:inline">Salir</span>
            </button>
          </div>
        </div>
      </header>

      {/* Sidebar */}
      <aside
        className={`fixed top-16 left-0 bottom-0 w-64 bg-white dark:bg-gray-800 border-r border-gray-200 dark:border-gray-700 transition-transform duration-300 z-20 overflow-y-auto ${
          sidebarOpen ? 'translate-x-0' : '-translate-x-full'
        } lg:translate-x-0`}
      >
        <nav className="p-4 space-y-2">
          {menuItems.map((item) => {
            const Icon = item.icon;
            const isActive = location.pathname === item.path;
            
            return (
              <Link
                key={item.path}
                to={item.path}
                onClick={() => setSidebarOpen(false)}
                className={`flex items-center gap-3 px-4 py-3 rounded-lg transition-colors ${
                  isActive
                    ? 'bg-blue-50 dark:bg-blue-900/30 text-blue-600 dark:text-blue-400 font-medium'
                    : 'text-gray-700 dark:text-gray-300 hover:bg-gray-100 dark:hover:bg-gray-700'
                }`}
              >
                <Icon size={20} />
                <span>{item.label}</span>
              </Link>
            );
          })}
        </nav>
      </aside>

      {/* Overlay para mobile */}
      {sidebarOpen && (
        <div
          className="fixed inset-0 bg-black bg-opacity-50 z-10 lg:hidden"
          onClick={() => setSidebarOpen(false)}
        />
      )}

      {/* Main Content */}
      <main className="pt-16 lg:pl-64 min-h-screen">
        <div className="p-6">
          <Outlet />
        </div>
      </main>
    </div>
  );
}
