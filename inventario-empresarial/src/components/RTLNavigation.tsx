import React from 'react';
import { useTranslation } from 'react-i18next';
import { useAdvancedRTL } from '@/hooks/useAdvancedRTL';
import { 
  Home, 
  Package, 
  BarChart3, 
  Settings, 
  Users, 
  Bell, 
  Search,
  Menu,
  X,
  ChevronRight,
  ChevronLeft,
  ArrowLeft,
  ArrowRight
} from 'lucide-react';
import { Button } from '@/components/Button';
import { Input } from '@/components/Input';

interface NavigationItem {
  id: string;
  label: string;
  icon: React.ComponentType<{ className?: string }>;
  path?: string;
  children?: NavigationItem[];
  badge?: number;
  isActive?: boolean;
  isRTLSupported?: boolean;
}

interface RTLNavigationProps {
  items: NavigationItem[];
  activeItem?: string;
  onItemClick?: (item: NavigationItem) => void;
  onSearch?: (query: string) => void;
  className?: string;
  showSearch?: boolean;
  showBreadcrumbs?: boolean;
  compact?: boolean;
}

// Componente principal de navegación RTL
export const RTLNavigation: React.FC<RTLNavigationProps> = ({
  items,
  activeItem,
  onItemClick,
  onSearch,
  className = '',
  showSearch = true,
  showBreadcrumbs = true,
  compact = false
}) => {
  const { t } = useTranslation();
  const {
    direction,
    isRTL,
    getDirectionalClass,
    getDirectionalIcon,
    getBreadcrumbClasses,
    getNavigationClasses,
    getFormClasses,
    getOptimizedClasses
  } = useAdvancedRTL();

  const navigationClasses = getNavigationClasses();
  const formClasses = getFormClasses();

  // Configurar elementos de navegación
  const navigationItems: NavigationItem[] = [
    {
      id: 'dashboard',
      label: t('navigation.dashboard', 'Dashboard'),
      icon: Home,
      path: '/',
      isActive: activeItem === 'dashboard'
    },
    {
      id: 'inventory',
      label: t('navigation.inventory', 'Inventario'),
      icon: Package,
      children: [
        {
          id: 'products',
          label: t('inventory.products', 'Productos'),
          icon: Package,
          path: '/inventory/products',
          isActive: activeItem === 'products'
        },
        {
          id: 'categories',
          label: t('inventory.categories', 'Categorías'),
          icon: Package,
          path: '/inventory/categories',
          isActive: activeItem === 'categories'
        }
      ],
      isActive: activeItem?.startsWith('inventory')
    },
    {
      id: 'reports',
      label: t('navigation.reports', 'Reportes'),
      icon: BarChart3,
      path: '/reports',
      isActive: activeItem === 'reports'
    },
    {
      id: 'users',
      label: t('navigation.users', 'Usuarios'),
      icon: Users,
      path: '/users',
      isActive: activeItem === 'users'
    },
    {
      id: 'settings',
      label: t('navigation.settings', 'Configuración'),
      icon: Settings,
      path: '/settings',
      isActive: activeItem === 'settings'
    }
  ];

  // Renderizar icono direccional
  const renderDirectionalIcon = (icon: React.ComponentType<{ className?: string }>, type: 'arrow' | 'chevron' = 'chevron') => {
    const IconComponent = icon;
    const directionalIcon = getDirectionalIcon(type, 'right');
    
    return (
      <div className="flex items-center">
        <IconComponent className={getOptimizedClasses([compact ? 'w-4 h-4' : 'w-5 h-5'])} />
        <span className={`text-lg ${getDirectionalClass('ml-2', 'mr-2')}`}>
          {directionalIcon}
        </span>
      </div>
    );
  };

  // Renderizar elemento de navegación
  const renderNavigationItem = (item: NavigationItem, level: number = 0) => {
    const hasChildren = item.children && item.children.length > 0;
    const IconComponent = item.icon;
    const isActive = item.isActive;
    
    return (
      <div key={item.id} className={level > 0 ? 'ml-4' : ''}>
        <button
          onClick={() => onItemClick?.(item)}
          className={`
            w-full flex items-center justify-between px-3 py-2 rounded-lg
            text-sm font-medium transition-all duration-200
            ${isActive 
              ? 'bg-blue-500 text-white shadow-md' 
              : 'text-gray-700 hover:bg-gray-100'
            }
            ${level > 0 ? 'text-sm' : ''}
            ${getDirectionalClass('text-left', 'text-right')}
          `}
          dir="auto"
        >
          <div className={`flex items-center ${getDirectionalClass('flex-row', 'flex-row-reverse')}`}>
            <IconComponent className={getOptimizedClasses([compact ? 'w-4 h-4' : 'w-5 h-5'])} />
            <span className={getDirectionalClass('ml-2', 'mr-2')}>
              {item.label}
            </span>
            {item.badge && (
              <span className="inline-flex items-center justify-center px-2 py-1 text-xs font-bold leading-none text-white bg-red-500 rounded-full">
                {item.badge}
              </span>
            )}
          </div>
          
          {hasChildren && (
            <span className="text-xs">
              {getDirectionalIcon('chevron', 'right')}
            </span>
          )}
        </button>
        
        {/* Submenú */}
        {hasChildren && (
          <div className={`mt-1 space-y-1 ${getDirectionalClass('ml-4', 'mr-4')}`}>
            {item.children?.map(child => renderNavigationItem(child, level + 1))}
          </div>
        )}
      </div>
    );
  };

  // Renderizar breadcrumbs
  const renderBreadcrumbs = () => {
    if (!showBreadcrumbs) return null;
    
    const breadcrumbClasses = getBreadcrumbClasses();
    const pathItems = [
      { id: 'home', label: t('common.home', 'Inicio') },
      ...(activeItem ? [{ id: activeItem, label: t(`navigation.${activeItem}`, activeItem) }] : [])
    ];

    return (
      <nav className="flex items-center space-x-1 text-sm text-gray-600 mb-4">
        {pathItems.map((item, index) => (
          <React.Fragment key={item.id}>
            {index > 0 && (
              <span className="text-gray-400">
                {getDirectionalIcon('chevron', 'right')}
              </span>
            )}
            <button
              onClick={() => onItemClick?.(item as NavigationItem)}
              className={`
                hover:text-gray-900 transition-colors
                ${index === pathItems.length - 1 ? 'font-medium text-gray-900' : ''}
              `}
            >
              {item.label}
            </button>
          </React.Fragment>
        ))}
      </nav>
    );
  };

  // Renderizar búsqueda
  const renderSearch = () => {
    if (!showSearch) return null;
    
    return (
      <div className={`mb-4 ${getDirectionalClass('text-left', 'text-right')}`}>
        <div className="relative">
          <Input
            type="text"
            placeholder={t('common.search', 'Buscar...')}
            className={`
              w-full pl-10 pr-4 py-2
              ${getDirectionalClass('text-left', 'text-right')}
            `}
            onChange={(e) => onSearch?.(e.target.value)}
          />
          <Search className={`
            absolute top-1/2 transform -translate-y-1/2 w-4 h-4 text-gray-400
            ${getDirectionalClass('left-3', 'right-3')}
          `} />
        </div>
      </div>
    );
  };

  return (
    <nav className={`
      bg-white rounded-lg shadow-lg border p-4
      ${compact ? 'p-2' : 'p-4'}
      ${className}
    `} dir={direction}>
      {/* Breadcrumbs */}
      {renderBreadcrumbs()}
      
      {/* Búsqueda */}
      {renderSearch()}
      
      {/* Elementos de navegación */}
      <div className="space-y-1">
        {navigationItems.map(item => renderNavigationItem(item))}
      </div>
      
      {/* Indicador de dirección */}
      <div className={`
        mt-6 pt-4 border-t border-gray-200 text-xs text-gray-500 text-center
        ${getDirectionalClass('text-left', 'text-right')}
      `}>
        <div className="flex items-center justify-center gap-2">
          <span>{direction.toUpperCase()}</span>
          {direction === 'rtl' ? (
            <ArrowRight className="w-3 h-3" />
          ) : (
            <ArrowLeft className="w-3 h-3" />
          )}
        </div>
      </div>
    </nav>
  );
};

// Componente de navegación lateral RTL
export const RTLSidebar: React.FC<RTLNavigationProps & {
  isCollapsed?: boolean;
  onToggleCollapse?: () => void;
}> = ({ 
  items,
  activeItem,
  onItemClick,
  onSearch,
  className = '',
  showSearch = true,
  isCollapsed = false,
  onToggleCollapse,
  compact = false
}) => {
  const { t } = useTranslation();
  const {
    direction,
    isRTL,
    getDirectionalClass,
    getNavigationClasses,
    getOptimizedClasses
  } = useAdvancedRTL();

  const navigationClasses = getNavigationClasses();

  return (
    <aside className={`
      bg-white shadow-lg border h-full flex flex-col
      ${isCollapsed ? 'w-16' : 'w-64'}
      transition-all duration-300
      ${getDirectionalClass('border-r', 'border-l')}
      ${className}
    `}>
      {/* Header del sidebar */}
      <div className={`
        p-4 border-b border-gray-200 flex items-center justify-between
        ${getDirectionalClass('text-left', 'text-right')}
      `}>
        {!isCollapsed && (
          <h2 className="text-lg font-semibold text-gray-900">
            {t('navigation.title', 'Navegación')}
          </h2>
        )}
        <Button
          variant="ghost"
          size="sm"
          onClick={onToggleCollapse}
          className={`
            p-1 rounded-md hover:bg-gray-100
            ${getDirectionalClass('ml-2', 'mr-2')}
          `}
        >
          {isRTL ? (
            isCollapsed ? <ChevronLeft className="w-4 h-4" /> : <ChevronRight className="w-4 h-4" />
          ) : (
            isCollapsed ? <ChevronRight className="w-4 h-4" /> : <ChevronLeft className="w-4 h-4" />
          )}
        </Button>
      </div>
      
      {/* Contenido del sidebar */}
      <div className="flex-1 overflow-y-auto p-4">
        <RTLNavigation
          items={items}
          activeItem={activeItem}
          onItemClick={onItemClick}
          onSearch={onSearch}
          showSearch={showSearch && !isCollapsed}
          showBreadcrumbs={false}
          compact={compact || isCollapsed}
          className="shadow-none border-0 p-0"
        />
      </div>
    </aside>
  );
};

// Componente de navegación superior RTL
export const RTLTopNavigation: React.FC<RTLNavigationProps & {
  onMobileMenuToggle?: () => void;
  isMobileMenuOpen?: boolean;
}> = ({
  items,
  activeItem,
  onItemClick,
  onSearch,
  className = '',
  showSearch = true,
  onMobileMenuToggle,
  isMobileMenuOpen
}) => {
  const { t } = useTranslation();
  const {
    direction,
    isRTL,
    getDirectionalClass,
    getNavigationClasses,
    getOptimizedClasses
  } = useAdvancedRTL();

  return (
    <header className={`
      bg-white shadow-sm border-b sticky top-0 z-50
      ${getDirectionalClass('border-r', 'border-l')}
      ${className}
    `}>
      <div className="flex items-center justify-between px-4 py-3">
        {/* Menú móvil y logo */}
        <div className={`flex items-center ${getDirectionalClass('flex-row', 'flex-row-reverse')}`}>
          <Button
            variant="ghost"
            size="sm"
            onClick={onMobileMenuToggle}
            className="md:hidden p-2"
          >
            <Menu className="w-5 h-5" />
          </Button>
          
          <div className={getDirectionalClass('ml-4', 'mr-4')}>
            <h1 className="text-xl font-semibold text-gray-900">
              {t('app.title', 'Sistema de Inventario')}
            </h1>
          </div>
        </div>
        
        {/* Navegación central (desktop) */}
        <nav className="hidden md:flex items-center space-x-1">
          {items.slice(0, 4).map(item => {
            const IconComponent = item.icon;
            return (
              <Button
                key={item.id}
                variant={item.isActive ? 'primary' : 'ghost'}
                onClick={() => onItemClick?.(item)}
                className={`
                  flex items-center gap-2 px-3 py-2
                  ${getDirectionalClass('text-left', 'text-right')}
                `}
              >
                <IconComponent className="w-4 h-4" />
                <span>{item.label}</span>
              </Button>
            );
          })}
        </nav>
        
        {/* Búsqueda y acciones */}
        <div className={`flex items-center gap-2 ${getDirectionalClass('flex-row', 'flex-row-reverse')}`}>
          {showSearch && (
            <div className="hidden sm:block relative">
              <Input
                type="text"
                placeholder={t('common.search', 'Buscar...')}
                className={`
                  w-64 pl-10 pr-4 py-2
                  ${getDirectionalClass('text-left', 'text-right')}
                `}
                onChange={(e) => onSearch?.(e.target.value)}
              />
              <Search className={`
                absolute top-1/2 transform -translate-y-1/2 w-4 h-4 text-gray-400
                ${getDirectionalClass('left-3', 'right-3')}
              `} />
            </div>
          )}
          
          {/* Notificaciones */}
          <Button variant="ghost" size="sm" className="p-2">
            <Bell className="w-5 h-5" />
          </Button>
          
          {/* Indicador RTL */}
          <div className={`
            hidden sm:flex items-center gap-1 px-2 py-1 rounded-md text-xs font-medium
            ${isRTL 
              ? 'bg-blue-100 text-blue-700' 
              : 'bg-green-100 text-green-700'
            }
          `}>
            <span>{direction.toUpperCase()}</span>
            {isRTL ? <ArrowRight className="w-3 h-3" /> : <ArrowLeft className="w-3 h-3" />}
          </div>
        </div>
      </div>
    </header>
  );
};

export default RTLNavigation;