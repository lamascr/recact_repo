import React from 'react';

interface LoadingSpinnerProps {
  size?: 'sm' | 'md' | 'lg' | 'xl';
  color?: 'blue' | 'green' | 'red' | 'gray' | 'white';
  text?: string;
  fullScreen?: boolean;
  overlay?: boolean;
}

export function LoadingSpinner({ 
  size = 'md', 
  color = 'blue', 
  text,
  fullScreen = false,
  overlay = false 
}: LoadingSpinnerProps) {
  const sizeClasses = {
    sm: 'h-4 w-4',
    md: 'h-8 w-8',
    lg: 'h-12 w-12',
    xl: 'h-16 w-16'
  };

  const colorClasses = {
    blue: 'border-blue-200 border-t-blue-600',
    green: 'border-green-200 border-t-green-600',
    red: 'border-red-200 border-t-red-600',
    gray: 'border-gray-200 border-t-gray-600',
    white: 'border-white border-t-white'
  };

  const textSizeClasses = {
    sm: 'text-sm',
    md: 'text-base',
    lg: 'text-lg',
    xl: 'text-xl'
  };

  const spinner = (
    <div className="flex flex-col items-center justify-center space-y-3">
      <div className="relative">
        <div className={`${sizeClasses[size]} border-4 rounded-full animate-spin ${colorClasses[color]}`}></div>
        <div className={`absolute top-0 left-0 ${sizeClasses[size]} border-4 border-transparent rounded-full opacity-30`}></div>
      </div>
      {text && (
        <p className={`${textSizeClasses[size]} text-gray-600 font-medium text-center`}>
          {text}
        </p>
      )}
    </div>
  );

  if (fullScreen) {
    return (
      <div className="fixed inset-0 z-50 flex items-center justify-center bg-white bg-opacity-90">
        {spinner}
      </div>
    );
  }

  if (overlay) {
    return (
      <div className="absolute inset-0 z-10 flex items-center justify-center bg-white bg-opacity-80">
        {spinner}
      </div>
    );
  }

  return spinner;
}

interface LoadingSkeletonProps {
  count?: number;
  height?: string;
  width?: string;
  className?: string;
}

export function LoadingSkeleton({ 
  count = 1, 
  height = 'h-4', 
  width = 'w-full', 
  className = '' 
}: LoadingSkeletonProps) {
  return (
    <div className={`space-y-2 ${className}`}>
      {Array.from({ length: count }).map((_, index) => (
        <div
          key={index}
          className={`bg-gray-200 rounded animate-pulse ${height} ${width}`}
        />
      ))}
    </div>
  );
}

interface LoadingCardProps {
  title?: string;
  showImage?: boolean;
  imageHeight?: string;
  lines?: number;
}

export function LoadingCard({ 
  title = 'Cargando...', 
  showImage = false, 
  imageHeight = 'h-48', 
  lines = 3 
}: LoadingCardProps) {
  return (
    <div className="bg-white rounded-lg border border-gray-200 shadow-sm overflow-hidden">
      {showImage && (
        <div className={`bg-gray-200 animate-pulse ${imageHeight}`} />
      )}
      <div className="p-4">
        <div className="flex items-center justify-between mb-2">
          <div className="h-6 bg-gray-200 rounded animate-pulse w-32"></div>
          <div className="h-4 bg-gray-200 rounded animate-pulse w-16"></div>
        </div>
        <LoadingSkeleton count={lines} />
      </div>
    </div>
  );
}

interface LoadingGridProps {
  cards?: number;
  columns?: number;
  cardHeight?: string;
}

export function LoadingGrid({ 
  cards = 6, 
  columns = 3, 
  cardHeight = 'h-64' 
}: LoadingGridProps) {
  const gridCols = {
    1: 'grid-cols-1',
    2: 'grid-cols-1 md:grid-cols-2',
    3: 'grid-cols-1 md:grid-cols-2 lg:grid-cols-3',
    4: 'grid-cols-1 md:grid-cols-2 lg:grid-cols-4'
  };

  return (
    <div className={`grid ${gridCols[columns as keyof typeof gridCols]} gap-6`}>
      {Array.from({ length: cards }).map((_, index) => (
        <div
          key={index}
          className={`bg-white rounded-lg border border-gray-200 shadow-sm ${cardHeight}`}
        >
          <div className="p-4 h-full">
            <div className="space-y-4">
              <div className="flex justify-between items-start">
                <div className="h-6 bg-gray-200 rounded animate-pulse w-3/4"></div>
                <div className="h-8 w-8 bg-gray-200 rounded animate-pulse"></div>
              </div>
              <div className="space-y-2">
                <div className="h-4 bg-gray-200 rounded animate-pulse"></div>
                <div className="h-4 bg-gray-200 rounded animate-pulse w-5/6"></div>
                <div className="h-4 bg-gray-200 rounded animate-pulse w-2/3"></div>
              </div>
            </div>
          </div>
        </div>
      ))}
    </div>
  );
}

interface LoadingTableProps {
  rows?: number;
  columns?: number;
}

export function LoadingTable({ rows = 5, columns = 4 }: LoadingTableProps) {
  return (
    <div className="bg-white rounded-lg border border-gray-200 shadow-sm overflow-hidden">
      <div className="overflow-x-auto">
        <table className="min-w-full divide-y divide-gray-200">
          <thead className="bg-gray-50">
            <tr>
              {Array.from({ length: columns }).map((_, index) => (
                <th key={index} className="px-6 py-3">
                  <div className="h-4 bg-gray-200 rounded animate-pulse"></div>
                </th>
              ))}
            </tr>
          </thead>
          <tbody className="bg-white divide-y divide-gray-200">
            {Array.from({ length: rows }).map((_, rowIndex) => (
              <tr key={rowIndex}>
                {Array.from({ length: columns }).map((_, colIndex) => (
                  <td key={colIndex} className="px-6 py-4">
                    <div className="h-4 bg-gray-200 rounded animate-pulse"></div>
                  </td>
                ))}
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
}

// Componente para estados de carga específicos del dashboard
export function DashboardLoading() {
  return (
    <div className="p-6 space-y-8">
      {/* Header de carga */}
      <div className="flex justify-between items-center">
        <div className="h-8 bg-gray-200 rounded animate-pulse w-64"></div>
        <div className="flex space-x-2">
          <div className="h-8 w-20 bg-gray-200 rounded animate-pulse"></div>
          <div className="h-8 w-20 bg-gray-200 rounded animate-pulse"></div>
        </div>
      </div>

      {/* KPIs de carga */}
      <LoadingGrid cards={6} columns={3} cardHeight="h-32" />

      {/* Gráficos de carga */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        <LoadingCard title="Stock por Categoría" lines={4} />
        <LoadingCard title="Tendencias" lines={4} />
      </div>

      {/* Alertas de carga */}
      <LoadingCard title="Alertas Recientes" lines={3} />
    </div>
  );
}