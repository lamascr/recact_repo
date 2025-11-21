import { useState } from 'react';
import { cn } from '@/lib/utils';
import { useDevice } from '@/hooks/useDevice';

interface NavItem {
  id: string;
  label: string;
  icon: React.ReactNode;
  badge?: number;
}

interface BottomNavigationProps {
  items: NavItem[];
  activeItem: string;
  onItemChange: (itemId: string) => void;
}

export function BottomNavigation({ items, activeItem, onItemChange }: BottomNavigationProps) {
  const { isIndustrialTablet } = useDevice();

  if (isIndustrialTablet) {
    return null; // Los tablets industriales no necesitan navegación inferior
  }

  return (
    <nav className="fixed bottom-0 left-0 right-0 bg-white border-t border-gray-200 px-2 py-2 safe-area-pb">
      <div className="flex justify-around items-center max-w-md mx-auto">
        {items.map((item) => (
          <button
            key={item.id}
            onClick={() => onItemChange(item.id)}
            className={cn(
              'flex flex-col items-center justify-center px-3 py-2 rounded-xl transition-all duration-200',
              'min-w-[60px] relative',
              activeItem === item.id
                ? 'text-blue-600 bg-blue-50'
                : 'text-gray-600 hover:text-gray-900 hover:bg-gray-50'
            )}
          >
            <div className="relative">
              {item.icon}
              {item.badge && item.badge > 0 && (
                <span className="absolute -top-2 -right-2 bg-red-500 text-white text-xs rounded-full w-5 h-5 flex items-center justify-center">
                  {item.badge > 99 ? '99+' : item.badge}
                </span>
              )}
            </div>
            <span className="text-xs font-medium mt-1">{item.label}</span>
          </button>
        ))}
      </div>
    </nav>
  );
}

// Navegación lateral para tablets industriales
interface SideNavigationProps {
  items: NavItem[];
  activeItem: string;
  onItemChange: (itemId: string) => void;
  isOpen: boolean;
  onClose: () => void;
}

export function SideNavigation({ items, activeItem, onItemChange, isOpen, onClose }: SideNavigationProps) {
  const { isIndustrialTablet } = useDevice();

  if (!isIndustrialTablet) {
    return null;
  }

  return (
    <>
      {/* Overlay */}
      {isOpen && (
        <div 
          className="fixed inset-0 bg-black bg-opacity-50 z-40 lg:hidden"
          onClick={onClose}
        />
      )}
      
      {/* Sidebar */}
      <nav className={cn(
        'fixed left-0 top-0 h-full w-64 bg-white shadow-xl transform transition-transform duration-300 z-50 lg:relative lg:translate-x-0',
        isOpen ? 'translate-x-0' : '-translate-x-full'
      )}>
        <div className="p-6">
          <h2 className="text-xl font-bold text-gray-900 mb-8">Inventario</h2>
          <div className="space-y-2">
            {items.map((item) => (
              <button
                key={item.id}
                onClick={() => {
                  onItemChange(item.id);
                  onClose();
                }}
                className={cn(
                  'w-full flex items-center px-4 py-3 text-left rounded-xl transition-all duration-200',
                  activeItem === item.id
                    ? 'text-blue-600 bg-blue-50'
                    : 'text-gray-700 hover:bg-gray-50'
                )}
              >
                <div className="relative mr-4">
                  {item.icon}
                  {item.badge && item.badge > 0 && (
                    <span className="absolute -top-2 -right-2 bg-red-500 text-white text-xs rounded-full w-5 h-5 flex items-center justify-center">
                      {item.badge}
                    </span>
                  )}
                </div>
                <span className="font-medium">{item.label}</span>
              </button>
            ))}
          </div>
        </div>
      </nav>
    </>
  );
}