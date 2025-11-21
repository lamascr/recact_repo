import React from 'react';
import { Header } from './Header';
import { Sidebar } from './Sidebar';
import { useEDISystem } from '../contexts/EDISystemContext';

interface LayoutProps {
  children: React.ReactNode;
}

export function Layout({ children }: LayoutProps) {
  const { state } = useEDISystem();

  return (
    <div className={`min-h-screen bg-gray-50 ${state.theme === 'dark' ? 'dark' : ''}`}>
      <div className="flex h-screen bg-gray-50">
        {/* Sidebar */}
        <div className={`
          fixed inset-y-0 left-0 z-50 w-64 bg-white shadow-lg transform transition-transform duration-300 ease-in-out
          ${state.sidebarOpen ? 'translate-x-0' : '-translate-x-full'}
          lg:translate-x-0 lg:static lg:inset-0
        `}>
          <Sidebar />
        </div>

        {/* Main content */}
        <div className="flex-1 flex flex-col overflow-hidden">
          <Header />
          
          {/* Main content area */}
          <main className="flex-1 overflow-auto bg-gray-50 p-6">
            <div className="max-w-7xl mx-auto">
              {children}
            </div>
          </main>
        </div>
      </div>

      {/* Mobile sidebar overlay */}
      {state.sidebarOpen && (
        <div 
          className="fixed inset-0 bg-black bg-opacity-50 z-40 lg:hidden"
          onClick={() => {/* Toggle sidebar via context */}}
        />
      )}
    </div>
  );
}
