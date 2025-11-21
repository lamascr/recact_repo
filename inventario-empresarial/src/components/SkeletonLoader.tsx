import React from 'react';

interface SkeletonProps {
  className?: string;
  variant?: 'text' | 'rectangular' | 'circular';
  width?: string;
  height?: string;
}

export const Skeleton: React.FC<SkeletonProps> = ({ 
  className = '', 
  variant = 'text',
  width,
  height 
}) => {
  const baseClasses = 'animate-pulse bg-neutral-200';
  
  const variantClasses = {
    text: 'h-4 rounded',
    rectangular: 'rounded-lg',
    circular: 'rounded-full',
  };

  const style: React.CSSProperties = {};
  if (width) style.width = width;
  if (height) style.height = height;

  return (
    <div 
      className={`${baseClasses} ${variantClasses[variant]} ${className}`}
      style={style}
    />
  );
};

interface TableSkeletonProps {
  rows?: number;
  columns?: number;
}

export const TableSkeleton: React.FC<TableSkeletonProps> = ({ 
  rows = 5, 
  columns = 5 
}) => {
  return (
    <div className="space-y-4">
      <div className="grid gap-4" style={{ gridTemplateColumns: `repeat(${columns}, 1fr)` }}>
        {Array.from({ length: columns }).map((_, i) => (
          <Skeleton key={`header-${i}`} height="20px" />
        ))}
      </div>
      {Array.from({ length: rows }).map((_, rowIndex) => (
        <div key={`row-${rowIndex}`} className="grid gap-4" style={{ gridTemplateColumns: `repeat(${columns}, 1fr)` }}>
          {Array.from({ length: columns }).map((_, colIndex) => (
            <Skeleton key={`cell-${rowIndex}-${colIndex}`} height="16px" />
          ))}
        </div>
      ))}
    </div>
  );
};

interface CardSkeletonProps {
  count?: number;
}

export const CardSkeleton: React.FC<CardSkeletonProps> = ({ count = 4 }) => {
  return (
    <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6">
      {Array.from({ length: count }).map((_, index) => (
        <div key={index} className="bg-bg-surface rounded-lg p-8 border border-neutral-200">
          <Skeleton variant="circular" width="48px" height="48px" className="mb-4" />
          <Skeleton height="16px" width="60%" className="mb-2" />
          <Skeleton height="32px" width="80%" />
        </div>
      ))}
    </div>
  );
};

interface DashboardSkeletonProps {}

export const DashboardSkeleton: React.FC<DashboardSkeletonProps> = () => {
  return (
    <div className="space-y-16">
      <CardSkeleton count={4} />
      
      <div className="bg-bg-surface rounded-lg p-12 border border-neutral-200">
        <Skeleton height="24px" width="40%" className="mb-8" />
        <Skeleton variant="rectangular" height="400px" />
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        <div className="lg:col-span-2 bg-bg-surface rounded-lg p-12 border border-neutral-200">
          <Skeleton height="24px" width="30%" className="mb-6" />
          <div className="space-y-4">
            {Array.from({ length: 3 }).map((_, i) => (
              <div key={i} className="flex gap-4">
                <Skeleton variant="circular" width="40px" height="40px" />
                <div className="flex-1 space-y-2">
                  <Skeleton height="16px" width="70%" />
                  <Skeleton height="14px" width="90%" />
                </div>
              </div>
            ))}
          </div>
        </div>

        <div className="bg-bg-surface rounded-lg p-12 border border-neutral-200">
          <Skeleton height="24px" width="60%" className="mb-6" />
          <div className="space-y-3">
            {Array.from({ length: 5 }).map((_, i) => (
              <Skeleton key={i} variant="rectangular" height="48px" />
            ))}
          </div>
        </div>
      </div>
    </div>
  );
};
