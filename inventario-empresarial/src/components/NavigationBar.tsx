import { Link, useLocation } from 'react-router-dom';
import { Bell, User, Menu, Moon, Sun, Settings, ChevronDown, Search, Plus, Home, Package, BarChart3, CreditCard, Smartphone } from 'lucide-react';
import { useState } from 'react';
import { useTranslation } from 'react-i18next';
import { useAuth } from '@/contexts/AuthContext';
import { useTheme } from '@/contexts/ThemeContext';
import { useDirection } from '@/contexts/DirectionContext';
import { useRTL } from '@/hooks/useRTL';
import LanguageSelector from '@/components/LanguageSelector';

export function NavigationBar() {
  const location = useLocation();
  const { user, signOut } = useAuth();
  const { theme, toggleTheme } = useTheme();
  const { t } = useTranslation();
  const { isRTL, getDirectionalClasses } = useRTL();
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const [userMenuOpen, setUserMenuOpen] = useState(false);
  const [languageMenuOpen, setLanguageMenuOpen] = useState(false);
  const [notificationsOpen, setNotificationsOpen] = useState(false);

  const navItems = [
    { 
      name: t('navigation.dashboard'), 
      path: '/dashboard', 
      icon: Home,
      description: 'Panel principal y métricas'
    },
    { 
      name: t('navigation.inventory'), 
      path: '/inventory', 
      icon: Package,
      description: 'Gestión de productos'
    },
    { 
      name: t('navigation.reports'), 
      path: '/reports', 
      icon: BarChart3,
      description: 'Reportes y análisis'
    },
    { 
      name: t('navigation.licenses'), 
      path: '/licenses', 
      icon: CreditCard,
      description: 'Licencias y permisos'
    },
    { 
      name: t('navigation.settings'), 
      path: '/settings', 
      icon: Settings,
      description: 'Configuración del sistema'
    },
  ];

  const quickActions = [
    { name: 'Nuevo Producto', icon: Plus, action: () => {} },
    { name: 'App Móvil', icon: Smartphone, action: () => {} },
  ];

  const isActive = (path: string) => location.pathname === path;
  const getActiveItem = () => navItems.find(item => isActive(item.path));

  return (
    <nav className="sticky top-0 z-50 bg-white/80 dark:bg-gray-900/80 backdrop-blur-xl border-b border-gray-200/50 dark:border-gray-700/50 shadow-lg" dir={isRTL ? 'rtl' : 'ltr'}>
      {/* Contenedor Principal */}
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="flex items-center justify-between h-16">
          
          {/* === SECCIÓN IZQUIERDA: Logo y Navegación === */}
          <div className={`flex items-center gap-8 ${getDirectionalClasses('', 'flex-row-reverse')}`}>
            
            {/* Logo Corporativo */}
            <Link to="/dashboard" className="flex items-center gap-3 group">
              <div className="relative">
                <div className="w-10 h-10 bg-gradient-to-br from-primary-600 to-primary-800 rounded-xl flex items-center justify-center shadow-lg group-hover:shadow-xl transition-all duration-300">
                  <span className="text-white font-bold text-lg">SI</span>
                </div>
                <div className="absolute inset-0 bg-gradient-to-br from-primary-400 to-primary-600 rounded-xl blur opacity-0 group-hover:opacity-30 transition-opacity duration-300"></div>
              </div>
              <div className="hidden sm:block">
                <h1 className="text-xl font-bold text-gray-900 dark:text-white group-hover:text-primary-600 dark:group-hover:text-primary-400 transition-colors duration-300">
                  {t('app.title')}
                </h1>
                <p className="text-xs text-gray-500 dark:text-gray-400 -mt-1">Sistema de Inventario</p>
              </div>
            </Link>

            {/* Navegación Desktop - Solo en pantallas grandes */}
            <div className="hidden lg:flex items-center gap-1">
              {navItems.map((item) => {
                const IconComponent = item.icon;
                const isItemActive = isActive(item.path);
                
                return (
                  <Link
                    key={item.path}
                    to={item.path}
                    className={`
                      relative group flex items-center gap-2 px-4 py-2 rounded-xl text-sm font-medium transition-all duration-300
                      ${getDirectionalClasses('text-left', 'text-right')}
                      ${isItemActive
                        ? 'text-primary-700 dark:text-primary-300 bg-primary-50 dark:bg-primary-900/20 shadow-sm'
                        : 'text-gray-700 dark:text-gray-300 hover:text-primary-600 dark:hover:text-primary-400 hover:bg-gray-50 dark:hover:bg-gray-800/50'
                      }
                    `}
                  >
                    <IconComponent className={`w-4 h-4 transition-colors duration-300 ${
                      isItemActive ? 'text-primary-600 dark:text-primary-400' : 'text-gray-500 dark:text-gray-400 group-hover:text-primary-500'
                    }`} />
                    <span className="hidden xl:block">{item.name}</span>
                    
                    {/* Indicador activo */}
                    {isItemActive && (
                      <div className="absolute bottom-0 left-1/2 transform -translate-x-1/2 w-8 h-0.5 bg-primary-600 dark:bg-primary-400 rounded-full"></div>
                    )}
                    
                    {/* Tooltip para pantallas medianas */}
                    <div className="xl:hidden absolute bottom-full left-1/2 transform -translate-x-1/2 mb-2 px-2 py-1 bg-gray-900 text-white text-xs rounded-lg opacity-0 group-hover:opacity-100 transition-opacity duration-200 pointer-events-none whitespace-nowrap">
                      {item.description}
                      <div className="absolute top-full left-1/2 transform -translate-x-1/2 border-4 border-transparent border-t-gray-900"></div>
                    </div>
                  </Link>
                );
              })}
            </div>
          </div>

          {/* === SECCIÓN DERECHA: Acciones y Usuario === */}
          <div className={`flex items-center gap-2 ${getDirectionalClasses('', 'flex-row-reverse')}`}>
            
            {/* Barra de Búsqueda Rápida - Solo en desktop */}
            <div className="hidden md:block relative">
              <Search className="absolute left-3 top-1/2 transform -translate-y-1/2 w-4 h-4 text-gray-400" />
              <input
                type="text"
                placeholder="Buscar productos..."
                className="pl-10 pr-4 py-2 w-64 bg-gray-50 dark:bg-gray-800 border border-gray-200 dark:border-gray-700 rounded-xl text-sm focus:outline-none focus:ring-2 focus:ring-primary-500 focus:border-transparent transition-all duration-300"
              />
            </div>

            {/* Acciones Rápidas - Dropdown */}
            <div className="relative">
              <button className="p-2 text-gray-700 dark:text-gray-300 hover:text-primary-600 dark:hover:text-primary-400 hover:bg-gray-100 dark:hover:bg-gray-800 rounded-xl transition-all duration-300">
                <Plus className="w-5 h-5" />
              </button>
            </div>

            {/* Selector de Idioma */}
            <div className="relative">
              <button
                onClick={() => setLanguageMenuOpen(!languageMenuOpen)}
                className="p-2 text-gray-700 dark:text-gray-300 hover:text-primary-600 dark:hover:text-primary-400 hover:bg-gray-100 dark:hover:bg-gray-800 rounded-xl transition-all duration-300"
                title={t('settings.language')}
              >
                <Settings className="w-5 h-5" />
              </button>

              {languageMenuOpen && (
                <div 
                  className={`
                    absolute top-full mt-2 w-56 bg-white dark:bg-gray-800 rounded-xl shadow-2xl border border-gray-200 dark:border-gray-700 py-2 z-50
                    ${isRTL ? 'right-0' : 'left-0'}
                    animate-scale-in
                  `}
                >
                  <div className="px-4 py-3 border-b border-gray-100 dark:border-gray-700">
                    <h3 className="text-sm font-semibold text-gray-900 dark:text-white rtl-text">
                      {t('settings.language')}
                    </h3>
                    <p className="text-xs text-gray-500 dark:text-gray-400 mt-1">Selecciona tu idioma</p>
                  </div>
                  <div className="px-2 py-2">
                    <LanguageSelector 
                      variant="list" 
                      showFlags={true}
                      className="space-y-1"
                    />
                  </div>
                </div>
              )}
            </div>

            {/* Toggle de Tema */}
            <button
              onClick={toggleTheme}
              className="p-2 text-gray-700 dark:text-gray-300 hover:text-primary-600 dark:hover:text-primary-400 hover:bg-gray-100 dark:hover:bg-gray-800 rounded-xl transition-all duration-300"
              title={theme === 'light' ? t('settings.dark_mode') : t('settings.light_mode')}
            >
              {theme === 'light' ? (
                <Moon className="w-5 h-5" />
              ) : (
                <Sun className="w-5 h-5" />
              )}
            </button>

            {/* Notificaciones */}
            <div className="relative">
              <button 
                onClick={() => setNotificationsOpen(!notificationsOpen)}
                className="relative p-2 text-gray-700 dark:text-gray-300 hover:text-primary-600 dark:hover:text-primary-400 hover:bg-gray-100 dark:hover:bg-gray-800 rounded-xl transition-all duration-300"
              >
                <Bell className="w-5 h-5" />
                <span className={`absolute -top-1 -right-1 w-3 h-3 bg-gradient-to-r from-red-500 to-red-600 rounded-full flex items-center justify-center`}>
                  <span className="text-xs text-white font-bold">2</span>
                </span>
              </button>

              {/* Dropdown de Notificaciones */}
              {notificationsOpen && (
                <div className={`absolute top-full mt-2 w-80 bg-white dark:bg-gray-800 rounded-xl shadow-2xl border border-gray-200 dark:border-gray-700 z-50 ${isRTL ? 'right-0' : 'left-0'}`}>
                  <div className="px-4 py-3 border-b border-gray-100 dark:border-gray-700">
                    <h3 className="text-sm font-semibold text-gray-900 dark:text-white">Notificaciones Recientes</h3>
                  </div>
                  <div className="p-2 max-h-64 overflow-y-auto">
                    <div className="p-3 hover:bg-gray-50 dark:hover:bg-gray-700 rounded-lg cursor-pointer transition-colors duration-200">
                      <p className="text-sm font-medium text-gray-900 dark:text-white">Stock bajo detectado</p>
                      <p className="text-xs text-gray-500 dark:text-gray-400 mt-1">Producto: Válvula Hidráulica HP-200</p>
                    </div>
                    <div className="p-3 hover:bg-gray-50 dark:hover:bg-gray-700 rounded-lg cursor-pointer transition-colors duration-200">
                      <p className="text-sm font-medium text-gray-900 dark:text-white">Nueva licencia generada</p>
                      <p className="text-xs text-gray-500 dark:text-gray-400 mt-1">Orden #INV-2024-001</p>
                    </div>
                  </div>
                </div>
              )}
            </div>

            {/* Perfil de Usuario */}
            <div className="relative">
              <button
                onClick={() => setUserMenuOpen(!userMenuOpen)}
                className="flex items-center gap-2 p-2 hover:bg-gray-100 dark:hover:bg-gray-800 rounded-xl transition-all duration-300 group"
              >
                <div className="w-8 h-8 bg-gradient-to-br from-primary-500 to-primary-700 rounded-full flex items-center justify-center shadow-md group-hover:shadow-lg transition-all duration-300">
                  <User className="w-4 h-4 text-white" />
                </div>
                <div className="hidden md:block text-left">
                  <p className="text-sm font-medium text-gray-900 dark:text-white truncate max-w-32">
                    {user?.email?.split('@')[0] || 'Usuario'}
                  </p>
                  <p className="text-xs text-gray-500 dark:text-gray-400">Administrador</p>
                </div>
                <ChevronDown className="w-4 h-4 text-gray-400 group-hover:text-primary-500 transition-colors duration-300" />
              </button>

              {userMenuOpen && (
                <div 
                  className={`
                    absolute top-full mt-2 w-56 bg-white dark:bg-gray-800 rounded-xl shadow-2xl border border-gray-200 dark:border-gray-700 py-2 z-50
                    ${isRTL ? 'right-0' : 'left-0'}
                    animate-scale-in
                  `}
                >
                  <div className="px-4 py-3 border-b border-gray-100 dark:border-gray-700">
                    <p className="text-sm font-medium text-gray-900 dark:text-white rtl-text truncate">{user?.email}</p>
                    <p className="text-xs text-gray-500 dark:text-gray-400 mt-1">Administrador del Sistema</p>
                  </div>
                  <div className="py-1">
                    <Link
                      to="/settings"
                      className={`flex items-center gap-3 px-4 py-2 text-sm text-gray-700 dark:text-gray-300 hover:bg-gray-50 dark:hover:bg-gray-700 transition-colors duration-200 rtl-text ${getDirectionalClasses('text-left', 'text-right')}`}
                    >
                      <Settings className="w-4 h-4" />
                      Configuración
                    </Link>
                    <button
                      onClick={() => signOut()}
                      className={`w-full flex items-center gap-3 px-4 py-2 text-sm text-red-600 dark:text-red-400 hover:bg-red-50 dark:hover:bg-red-900/20 transition-colors duration-200 rtl-text ${getDirectionalClasses('text-left', 'text-right')}`}
                    >
                      <User className="w-4 h-4" />
                      {t('common.logout')}
                    </button>
                  </div>
                </div>
              )}
            </div>

            {/* Botón Menú Móvil */}
            <button
              className="lg:hidden p-2 text-gray-700 dark:text-gray-300 hover:text-primary-600 dark:hover:text-primary-400 hover:bg-gray-100 dark:hover:bg-gray-800 rounded-xl transition-all duration-300"
              onClick={() => setMobileMenuOpen(!mobileMenuOpen)}
            >
              <Menu className="w-5 h-5" />
            </button>
          </div>
        </div>

        {/* === MENÚ MÓVIL MEJORADO === */}
        {mobileMenuOpen && (
          <div className="lg:hidden border-t border-gray-200 dark:border-gray-700 bg-white/95 dark:bg-gray-900/95 backdrop-blur-xl animate-fade-in-down">
            {/* Búsqueda móvil */}
            <div className="p-4 border-b border-gray-100 dark:border-gray-700">
              <div className="relative">
                <Search className="absolute left-3 top-1/2 transform -translate-y-1/2 w-4 h-4 text-gray-400" />
                <input
                  type="text"
                  placeholder="Buscar productos..."
                  className="w-full pl-10 pr-4 py-3 bg-gray-50 dark:bg-gray-800 border border-gray-200 dark:border-gray-700 rounded-xl text-sm focus:outline-none focus:ring-2 focus:ring-primary-500 focus:border-transparent"
                />
              </div>
            </div>

            {/* Navegación móvil */}
            <div className="p-2">
              {navItems.map((item) => {
                const IconComponent = item.icon;
                const isItemActive = isActive(item.path);
                
                return (
                  <Link
                    key={item.path}
                    to={item.path}
                    onClick={() => setMobileMenuOpen(false)}
                    className={`
                      flex items-center gap-3 p-3 rounded-xl text-sm font-medium transition-all duration-300 group
                      ${getDirectionalClasses('text-left', 'text-right')}
                      ${isItemActive
                        ? 'text-primary-700 dark:text-primary-300 bg-primary-50 dark:bg-primary-900/20 shadow-sm'
                        : 'text-gray-700 dark:text-gray-300 hover:text-primary-600 dark:hover:text-primary-400 hover:bg-gray-50 dark:hover:bg-gray-800/50'
                      }
                    `}
                  >
                    <IconComponent className={`w-5 h-5 transition-colors duration-300 ${
                      isItemActive ? 'text-primary-600 dark:text-primary-400' : 'text-gray-500 dark:text-gray-400 group-hover:text-primary-500'
                    }`} />
                    <div className="flex-1">
                      <div className="font-medium">{item.name}</div>
                      <div className={`text-xs mt-0.5 ${
                        isItemActive ? 'text-primary-600 dark:text-primary-400' : 'text-gray-500 dark:text-gray-400'
                      }`}>
                        {item.description}
                      </div>
                    </div>
                    {isItemActive && (
                      <div className="w-2 h-2 bg-primary-600 dark:bg-primary-400 rounded-full"></div>
                    )}
                  </Link>
                );
              })}
            </div>

            {/* Acciones rápidas móviles */}
            <div className="p-4 border-t border-gray-100 dark:border-gray-700">
              <h3 className="text-sm font-medium text-gray-900 dark:text-white mb-3">Acciones Rápidas</h3>
              <div className="grid grid-cols-2 gap-2">
                {quickActions.map((action) => {
                  const IconComponent = action.icon;
                  return (
                    <button
                      key={action.name}
                      onClick={action.action}
                      className="flex items-center gap-2 p-3 bg-gray-50 dark:bg-gray-800 hover:bg-primary-50 dark:hover:bg-primary-900/20 rounded-xl text-sm font-medium text-gray-700 dark:text-gray-300 hover:text-primary-600 dark:hover:text-primary-400 transition-all duration-300"
                    >
                      <IconComponent className="w-4 h-4" />
                      {action.name}
                    </button>
                  );
                })}
              </div>
            </div>
          </div>
        )}
      </div>

      {/* Overlay para cerrar menús */}
      {(userMenuOpen || languageMenuOpen || notificationsOpen) && (
        <div 
          className="fixed inset-0 z-40 bg-black/10 backdrop-blur-sm"
          onClick={() => {
            setUserMenuOpen(false);
            setLanguageMenuOpen(false);
            setNotificationsOpen(false);
          }}
        />
      )}
    </nav>
  );
}
