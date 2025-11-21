import { ReactNode } from 'react';
import { LucideIcon } from 'lucide-react';

interface DataCardProps {
  icon: LucideIcon;
  label: string;
  value: string | number;
  trend?: {
    value: string;
    isPositive: boolean;
  };
  onClick?: () => void;
  className?: string;
  variant?: 'default' | 'gradient' | 'minimal';
  showIcon?: boolean;
  color?: 'primary' | 'success' | 'warning' | 'error' | 'info';
}

export function DataCard({ 
  icon: Icon, 
  label, 
  value, 
  trend, 
  onClick, 
  className = '',
  variant = 'default',
  showIcon = true,
  color = 'primary'
}: DataCardProps) {
  
  // Configuración de colores por variante
  const colorConfig = {
    primary: {
      bgGradient: 'bg-gradient-to-br from-primary-500 to-primary-600',
      bgLight: 'bg-primary-50 dark:bg-primary-900/20',
      text: 'text-primary-600 dark:text-primary-400',
      border: 'border-primary-200 dark:border-primary-800',
      icon: 'text-primary-600 dark:text-primary-400',
    },
    success: {
      bgGradient: 'bg-gradient-to-br from-green-500 to-green-600',
      bgLight: 'bg-green-50 dark:bg-green-900/20',
      text: 'text-green-600 dark:text-green-400',
      border: 'border-green-200 dark:border-green-800',
      icon: 'text-green-600 dark:text-green-400',
    },
    warning: {
      bgGradient: 'bg-gradient-to-br from-orange-500 to-orange-600',
      bgLight: 'bg-orange-50 dark:bg-orange-900/20',
      text: 'text-orange-600 dark:text-orange-400',
      border: 'border-orange-200 dark:border-orange-800',
      icon: 'text-orange-600 dark:text-orange-400',
    },
    error: {
      bgGradient: 'bg-gradient-to-br from-red-500 to-red-600',
      bgLight: 'bg-red-50 dark:bg-red-900/20',
      text: 'text-red-600 dark:text-red-400',
      border: 'border-red-200 dark:border-red-800',
      icon: 'text-red-600 dark:text-red-400',
    },
    info: {
      bgGradient: 'bg-gradient-to-br from-blue-500 to-blue-600',
      bgLight: 'bg-blue-50 dark:bg-blue-900/20',
      text: 'text-blue-600 dark:text-blue-400',
      border: 'border-blue-200 dark:border-blue-800',
      icon: 'text-blue-600 dark:text-blue-400',
    },
  };

  const currentColor = colorConfig[color];

  // Variantes de diseño
  const cardVariants = {
    default: `
      bg-white dark:bg-gray-800 border border-gray-200 dark:border-gray-700 
      rounded-2xl p-6 shadow-lg hover:shadow-xl
      transition-all duration-300 ease-out
      hover:-translate-y-1 hover:scale-[1.02]
      backdrop-blur-sm
    `,
    gradient: `
      bg-gradient-to-br ${currentColor.bgGradient} text-white
      rounded-2xl p-6 shadow-xl
      transition-all duration-300 ease-out
      hover:shadow-2xl hover:scale-[1.02]
      relative overflow-hidden
    `,
    minimal: `
      bg-gray-50 dark:bg-gray-900/50 border border-gray-200 dark:border-gray-700 
      rounded-xl p-4 shadow-sm
      transition-all duration-200 ease-out
      hover:bg-gray-100 dark:hover:bg-gray-800/70 hover:shadow-md
    `,
  };

  const handleClick = () => {
    if (onClick) {
      onClick();
    }
  };

  // Renderizar contenido según la variante
  const renderContent = () => {
    if (variant === 'gradient') {
      return (
        <>
          {/* Efecto de brillo en variante gradient */}
          <div className="absolute inset-0 bg-gradient-to-r from-transparent via-white/10 to-transparent -translate-x-full group-hover:translate-x-full transition-transform duration-1000"></div>
          
          <div className="relative z-10">
            {showIcon && (
              <div className="flex items-center justify-between mb-4">
                <div className="w-12 h-12 bg-white/20 backdrop-blur-sm rounded-xl flex items-center justify-center shadow-lg">
                  <Icon className="w-6 h-6 text-white" />
                </div>
              </div>
            )}
            
            <div className="space-y-3">
              <p className="text-sm font-medium text-white/80">{label}</p>
              <p className="text-3xl font-bold text-white">{value}</p>
              {trend && (
                <div className={`flex items-center gap-1 text-sm font-medium ${
                  trend.isPositive ? 'text-green-200' : 'text-red-200'
                }`}>
                  <span>{trend.isPositive ? '↗' : '↘'}</span>
                  <span>{trend.value}</span>
                </div>
              )}
            </div>
          </div>
        </>
      );
    }

    return (
      <>
        {showIcon && (
          <div className="flex items-center justify-between mb-4">
            <div className={`w-12 h-12 ${currentColor.bgLight} ${currentColor.border} border rounded-xl flex items-center justify-center transition-all duration-300 group-hover:scale-110`}>
              <Icon className={`w-6 h-6 ${currentColor.icon}`} />
            </div>
            {trend && (
              <div className={`px-2 py-1 rounded-full text-xs font-medium ${
                trend.isPositive 
                  ? 'bg-green-100 dark:bg-green-900/30 text-green-700 dark:text-green-400' 
                  : 'bg-red-100 dark:bg-red-900/30 text-red-700 dark:text-red-400'
              }`}>
                {trend.isPositive ? '↗' : '↘'}
              </div>
            )}
          </div>
        )}
        
        <div className="space-y-2">
          <p className="text-sm font-medium text-gray-600 dark:text-gray-400">{label}</p>
          <p className="text-3xl font-bold text-gray-900 dark:text-white">{value}</p>
          {trend && variant !== 'minimal' && (
            <p className={`text-sm font-medium flex items-center gap-1 ${
              trend.isPositive 
                ? 'text-green-600 dark:text-green-400' 
                : 'text-red-600 dark:text-red-400'
            }`}>
              <span>{trend.isPositive ? '↗' : '↘'}</span>
              <span>{trend.value}</span>
            </p>
          )}
        </div>
      </>
    );
  };

  return (
    <div
      className={`
        group cursor-pointer
        ${cardVariants[variant]}
        ${onClick ? 'hover:cursor-pointer' : ''}
        ${className}
      `}
      onClick={handleClick}
      role={onClick ? 'button' : undefined}
      tabIndex={onClick ? 0 : undefined}
      onKeyDown={(e) => {
        if (onClick && (e.key === 'Enter' || e.key === ' ')) {
          e.preventDefault();
          handleClick();
        }
      }}
    >
      {renderContent()}
    </div>
  );
}

// Componente especializado para KPIs principales
export function KPICard({ icon, title, value, change, changeType = 'percentage' }: {
  icon: LucideIcon;
  title: string;
  value: string | number;
  change?: {
    value: string;
    type: 'increase' | 'decrease' | 'neutral';
  };
  changeType?: 'percentage' | 'absolute' | 'text';
}) {
  const changeConfig = {
    increase: {
      bg: 'bg-green-100 dark:bg-green-900/30',
      text: 'text-green-700 dark:text-green-400',
      icon: '↗',
    },
    decrease: {
      bg: 'bg-red-100 dark:bg-red-900/30',
      text: 'text-red-700 dark:text-red-400',
      icon: '↘',
    },
    neutral: {
      bg: 'bg-gray-100 dark:bg-gray-700',
      text: 'text-gray-700 dark:text-gray-300',
      icon: '→',
    },
  };

  const currentChange = change ? changeConfig[change.type] : null;

  return (
    <div className="group bg-white dark:bg-gray-800 border border-gray-200 dark:border-gray-700 rounded-2xl p-6 shadow-lg hover:shadow-xl transition-all duration-300 ease-out hover:-translate-y-1 hover:scale-[1.02]">
      <div className="flex items-center justify-between mb-4">
        <div className="w-12 h-12 bg-primary-50 dark:bg-primary-900/20 border border-primary-200 dark:border-primary-800 rounded-xl flex items-center justify-center transition-all duration-300 group-hover:scale-110">
          <Icon className="w-6 h-6 text-primary-600 dark:text-primary-400" />
        </div>
        {change && (
          <div className={`px-3 py-1 rounded-full text-sm font-medium flex items-center gap-1 ${currentChange!.bg} ${currentChange!.text}`}>
            <span>{currentChange!.icon}</span>
            <span>{change.value}</span>
          </div>
        )}
      </div>
      
      <div className="space-y-1">
        <p className="text-sm font-medium text-gray-600 dark:text-gray-400">{title}</p>
        <p className="text-3xl font-bold text-gray-900 dark:text-white">{value}</p>
      </div>
    </div>
  );
}
