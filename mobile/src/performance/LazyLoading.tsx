import React, { Suspense, useState, useEffect, lazy } from 'react';
import { View, ActivityIndicator, Text, StyleSheet } from 'react-native';
import { performanceManager } from './PerformanceManager';

export interface LazyLoadConfig {
  threshold?: number; // Distance from viewport to start loading
  placeholder?: React.ComponentType<any>;
  preload?: boolean;
  retryAttempts?: number;
}

interface LazyLoadComponentProps {
  importFunction: () => Promise<{ default: React.ComponentType<any> }>;
  config?: LazyLoadConfig;
  fallback?: React.ComponentType<any>;
  [key: string]: any;
}

export const LazyLoadComponent: React.FC<LazyLoadComponentProps> = ({
  importFunction,
  config = {},
  fallback: FallbackComponent,
  ...props
}) => {
  const [Component, setComponent] = useState<React.ComponentType<any> | null>(null);
  const [error, setError] = useState<Error | null>(null);
  const [isLoading, setIsLoading] = useState(false);

  const {
    threshold = 100,
    placeholder: PlaceholderComponent,
    preload = false,
    retryAttempts = 3,
  } = config;

  const loadComponent = async (retryCount = 0): Promise<void> => {
    if (isLoading) return;
    
    setIsLoading(true);
    const startTime = performance.now();

    try {
      const module = await importFunction();
      const renderTime = performance.now() - startTime;
      
      performanceManager.recordRenderTime(renderTime);
      setComponent(() => module.default);
      setError(null);
    } catch (err) {
      const error = err as Error;
      setError(error);
      
      if (retryCount < retryAttempts) {
        console.warn(`Lazy load failed, retrying... (${retryCount + 1}/${retryAttempts})`);
        setTimeout(() => loadComponent(retryCount + 1), 1000 * Math.pow(2, retryCount));
      }
    } finally {
      setIsLoading(false);
    }
  };

  useEffect(() => {
    if (preload) {
      loadComponent();
    }
  }, []);

  useEffect(() => {
    const intersectionObserver = new IntersectionObserver(
      (entries) => {
        entries.forEach((entry) => {
          if (entry.isIntersecting && !Component && !isLoading && !error) {
            loadComponent();
          }
        });
      },
      {
        threshold: 0.1,
        rootMargin: `${threshold}px`,
      }
    );

    const element = document?.getElementById('lazy-component-container');
    if (element) {
      intersectionObserver.observe(element);
    }

    return () => {
      intersectionObserver.disconnect();
    };
  }, [Component, isLoading, error, threshold]);

  if (error) {
    return (
      <View style={styles.errorContainer}>
        <Text style={styles.errorText}>Error al cargar el componente</Text>
        <Text style={styles.errorDetails}>{error.message}</Text>
        <ActivityIndicator style={styles.retryLoader} />
        <Text style={styles.retryText}>Reintentando...</Text>
      </View>
    );
  }

  if (isLoading && !Component) {
    if (FallbackComponent) {
      return <FallbackComponent />;
    }
    
    if (PlaceholderComponent) {
      return <PlaceholderComponent />;
    }

    return (
      <View style={styles.loadingContainer}>
        <ActivityIndicator size="large" color="#007AFF" />
        <Text style={styles.loadingText}>Cargando...</Text>
      </View>
    );
  }

  if (Component) {
    return <Component {...props} />;
  }

  // Default placeholder
  return PlaceholderComponent ? (
    <PlaceholderComponent />
  ) : (
    <View style={styles.placeholderContainer}>
      <ActivityIndicator size="small" color="#CCCCCC" />
    </View>
  );
};

// Hook para lazy loading con visibility detection
export const useLazyLoad = (importFunction: () => Promise<{ default: React.ComponentType<any> }>) => {
  const [Component, setComponent] = useState<React.ComponentType<any> | null>(null);
  const [isLoading, setIsLoading] = useState(false);
  const [error, setError] = useState<Error | null>(null);

  const load = async () => {
    if (Component || isLoading) return;

    setIsLoading(true);
    try {
      const module = await importFunction();
      setComponent(() => module.default);
      setError(null);
    } catch (err) {
      setError(err as Error);
    } finally {
      setIsLoading(false);
    }
  };

  return { Component, isLoading, error, load };
};

// Higher-order component for lazy loading
export const withLazyLoad = <T extends object>(
  importFunction: () => Promise<{ default: React.ComponentType<any> }>,
  config?: LazyLoadConfig
) => {
  return (WrappedComponent: React.ComponentType<T>) => {
    const LazyWrapper = (props: T) => (
      <LazyLoadComponent
        importFunction={importFunction}
        config={config}
        {...props}
      />
    );

    LazyWrapper.displayName = `withLazyLoad(${WrappedComponent.displayName || WrappedComponent.name})`;
    
    return LazyWrapper;
  };
};

// Screen-level lazy loading component
export const LazyScreen: React.FC<{
  importFunction: () => Promise<{ default: React.ComponentType<any> }>;
  config?: LazyLoadConfig;
  preload?: boolean;
  [key: string]: any;
}> = ({ importFunction, config = {}, preload = false, ...props }) => {
  const { Component, isLoading, error, load } = useLazyLoad(importFunction);

  useEffect(() => {
    if (preload) {
      load();
    }
  }, [load, preload]);

  if (error) {
    return (
      <View style={styles.errorContainer}>
        <Text style={styles.errorText}>Error al cargar la pantalla</Text>
        <Text style={styles.errorDetails}>{error.message}</Text>
      </View>
    );
  }

  if (isLoading || !Component) {
    return (
      <View style={styles.loadingContainer}>
        <ActivityIndicator size="large" color="#007AFF" />
        <Text style={styles.loadingText}>Inicializando...</Text>
      </View>
    );
  }

  return <Component {...props} />;
};

// Code splitting utilities
export const createLazyComponent = <T extends object>(
  importFunction: () => Promise<{ default: React.ComponentType<T> }>,
  config?: LazyLoadConfig
) => {
  return React.lazy(() => 
    importFunction().then(module => ({
      default: (props: T) => (
        <LazyLoadComponent
          importFunction={() => importFunction()}
          config={config}
          {...props}
        />
      )
    }))
  );
};

// Smart preload manager
export class PreloadManager {
  private static instance: PreloadManager;
  private preloadQueue: Set<string> = new Set();
  private preloadedComponents: Map<string, boolean> = new Map();

  private constructor() {}

  public static getInstance(): PreloadManager {
    if (!PreloadManager.instance) {
      PreloadManager.instance = new PreloadManager();
    }
    return PreloadManager.instance;
  }

  public preloadComponent(id: string, importFunction: () => Promise<any>): Promise<void> {
    if (this.preloadedComponents.has(id)) {
      return Promise.resolve();
    }

    if (this.preloadQueue.has(id)) {
      return Promise.resolve();
    }

    this.preloadQueue.add(id);

    return importFunction().then(() => {
      this.preloadedComponents.set(id, true);
      this.preloadQueue.delete(id);
      console.log(`Component preloaded: ${id}`);
    }).catch((error) => {
      this.preloadQueue.delete(id);
      console.warn(`Failed to preload component ${id}:`, error);
    });
  }

  public isComponentPreloaded(id: string): boolean {
    return this.preloadedComponents.get(id) || false;
  }

  public clearPreloaded(): void {
    this.preloadedComponents.clear();
    this.preloadQueue.clear();
  }
}

export const preloadManager = PreloadManager.getInstance();

const styles = StyleSheet.create({
  loadingContainer: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    backgroundColor: '#F8F9FA',
  },
  loadingText: {
    marginTop: 12,
    fontSize: 16,
    color: '#666',
  },
  errorContainer: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    backgroundColor: '#FFF5F5',
    padding: 20,
  },
  errorText: {
    fontSize: 16,
    fontWeight: '600',
    color: '#E53E3E',
    marginBottom: 8,
  },
  errorDetails: {
    fontSize: 14,
    color: '#718096',
    textAlign: 'center',
    marginBottom: 16,
  },
  retryLoader: {
    marginTop: 12,
  },
  retryText: {
    fontSize: 14,
    color: '#666',
    marginTop: 8,
  },
  placeholderContainer: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    backgroundColor: '#F8F9FA',
    minHeight: 100,
  },
});