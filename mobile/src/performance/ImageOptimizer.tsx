import React, { useState, useEffect, useRef } from 'react';
import { 
  Image, 
  ImageSourcePropType, 
  StyleSheet, 
  View, 
  ActivityIndicator, 
  Animated,
  Dimensions,
  PixelRatio,
  Platform,
  Text
} from 'react-native';
import { performanceManager } from './PerformanceManager';
import { MMKV } from 'react-native-mmkv';

export interface ImageOptimizationConfig {
  quality?: number; // 0.1 to 1.0
  maxWidth?: number;
  maxHeight?: number;
  format?: 'auto' | 'webp' | 'jpeg' | 'png';
  progressive?: boolean;
  placeholder?: ImageSourcePropType;
  enableCaching?: boolean;
  cacheSize?: number; // in MB
  lazy?: boolean;
  lowQualityPlaceholder?: ImageSourcePropType;
}

export interface ImageMetrics {
  loadTime: number;
  fileSize: number;
  compressionRatio: number;
  cacheHit: boolean;
  dimensions: { width: number; height: number };
}

class ImageOptimizer {
  private cache: Map<string, string> = new Map();
  private cacheStats = {
    hits: 0,
    misses: 0,
    size: 0,
  };
  private mmkvStorage: MMKV;

  constructor() {
    this.mmkvStorage = new MMKV({
      id: 'image-cache',
      encryptionKey: 'valve-image-cache',
    });

    this.initializeCache();
  }

  private initializeCache(): void {
    try {
      const cachedImages = this.mmkvStorage.getString('cached-images');
      if (cachedImages) {
        const imageList = JSON.parse(cachedImages);
        imageList.forEach((item: { uri: string; timestamp: number }) => {
          this.cache.set(item.uri, item.uri);
        });
      }
    } catch (error) {
      console.warn('Failed to initialize image cache:', error);
    }
  }

  public optimizeImageSource(source: ImageSourcePropType, config: ImageOptimizationConfig): Promise<string> {
    return new Promise((resolve, reject) => {
      const { quality = 0.8, maxWidth = 800, maxHeight = 600 } = config;

      // For remote images, we'd implement actual optimization
      // This is a simplified version for demonstration
      if (typeof source === 'string') {
        const optimizedUri = this.optimizeRemoteImage(source, config);
        resolve(optimizedUri);
      } else {
        resolve(source as string);
      }
    });
  }

  private optimizeRemoteImage(uri: string, config: ImageOptimizationConfig): string {
    // Cache check
    if (this.isCached(uri)) {
      this.cacheStats.hits++;
      return this.getCachedImage(uri);
    }

    // In a real implementation, this would resize and optimize the image
    const optimizedUri = this.generateOptimizedUrl(uri, config);
    
    // Cache the optimized image
    this.cacheImage(uri, optimizedUri);
    
    this.cacheStats.misses++;
    return optimizedUri;
  }

  private generateOptimizedUrl(uri: string, config: ImageOptimizationConfig): string {
    const { quality = 0.8, maxWidth = 800, maxHeight = 600 } = config;
    
    // Simulate URL transformation for optimization
    const params = new URLSearchParams();
    params.append('quality', Math.round(quality * 100).toString());
    params.append('width', maxWidth.toString());
    params.append('height', maxHeight.toString());
    
    return `${uri}?${params.toString()}`;
  }

  private isCached(uri: string): boolean {
    return this.cache.has(uri);
  }

  private getCachedImage(uri: string): string {
    return this.cache.get(uri) || uri;
  }

  private cacheImage(originalUri: string, optimizedUri: string): void {
    this.cache.set(originalUri, optimizedUri);
    this.saveCacheToStorage();
  }

  private saveCacheToStorage(): void {
    try {
      const imageList = Array.from(this.cache.entries()).map(([uri]) => ({
        uri,
        timestamp: Date.now(),
      }));
      this.mmkvStorage.set('cached-images', JSON.stringify(imageList));
    } catch (error) {
      console.warn('Failed to save image cache:', error);
    }
  }

  public getCacheStats() {
    return { ...this.cacheStats };
  }

  public clearCache(): void {
    this.cache.clear();
    this.mmkvStorage.delete('cached-images');
    this.cacheStats = { hits: 0, misses: 0, size: 0 };
  }

  public getCacheSize(): number {
    return this.cacheStats.size;
  }
}

interface OptimizedImageProps extends ImageSourcePropType {
  style?: any;
  resizeMode?: 'cover' | 'contain' | 'stretch' | 'repeat' | 'center';
  config?: ImageOptimizationConfig;
  onLoad?: (metrics: ImageMetrics) => void;
  onError?: (error: Error) => void;
  testID?: string;
}

export const OptimizedImage: React.FC<OptimizedImageProps & React.ComponentProps<typeof Image>> = ({
  style,
  resizeMode = 'cover',
  config = {},
  onLoad,
  onError,
  testID,
  ...props
}) => {
  const [imageLoaded, setImageLoaded] = useState(false);
  const [loadError, setLoadError] = useState<string | null>(null);
  const [metrics, setMetrics] = useState<ImageMetrics | null>(null);
  const [showLowQuality, setShowLowQuality] = useState(false);
  
  const imageRef = useRef<Image>(null);
  const imageOptimizer = useRef(new ImageOptimizer()).current;
  const animatedOpacity = useRef(new Animated.Value(0)).current;

  const {
    quality = 0.8,
    maxWidth = 800,
    maxHeight = 600,
    format = 'auto',
    progressive = true,
    placeholder,
    enableCaching = true,
    lowQualityPlaceholder,
    lazy = false,
  } = config;

  const screenWidth = Dimensions.get('window').width;
  const pixelRatio = PixelRatio.get();

  useEffect(() => {
    // Check if low quality images are enabled (battery optimization)
    if (performanceManager.isLowQualityImagesEnabled()) {
      setShowLowQuality(true);
    }
  }, []);

  const handleLoadStart = () => {
    setLoadError(null);
  };

  const handleLoadEnd = () => {
    setImageLoaded(true);
    Animated.timing(animatedOpacity, {
      toValue: 1,
      duration: 300,
      useNativeDriver: true,
    }).start();
  };

  const handleError = (error: any) => {
    const errorMessage = error?.nativeEvent?.error || 'Error loading image';
    setLoadError(errorMessage);
    onError?.(new Error(errorMessage));
  };

  const getOptimizedImageSource = () => {
    const source = props as ImageSourcePropType;
    const optimizedQuality = showLowQuality ? Math.min(quality, 0.5) : quality;
    const optimizedMaxWidth = showLowQuality ? maxWidth / 2 : maxWidth;
    const optimizedMaxHeight = showLowQuality ? maxHeight / 2 : maxHeight;

    if (typeof source === 'string') {
      return imageOptimizer.optimizeImageSource(source, {
        quality: optimizedQuality,
        maxWidth: optimizedMaxWidth,
        maxHeight: optimizedMaxHeight,
        format,
        progressive,
        enableCaching,
      });
    }
    return Promise.resolve(source);
  };

  const optimizedStyle = [
    styles.base,
    style,
    {
      opacity: animatedOpacity,
      backgroundColor: imageLoaded ? 'transparent' : '#f0f0f0',
    },
  ];

  return (
    <View style={[styles.container, style]} testID={testID}>
      {/* Loading placeholder */}
      {!imageLoaded && !loadError && (
        <View style={styles.placeholder}>
          <ActivityIndicator size="small" color="#007AFF" />
          <Text style={styles.loadingText}>Cargando imagen...</Text>
        </View>
      )}

      {/* Error state */}
      {loadError && (
        <View style={styles.error}>
          <Text style={styles.errorText}>Error al cargar imagen</Text>
          <Text style={styles.errorDetails}>{loadError}</Text>
        </View>
      )}

      {/* Optimized Image */}
      {loadError && (
        <Image
          {...props}
          style={optimizedStyle}
          resizeMode={resizeMode}
        />
      )}

      {/* Low quality placeholder */}
      {showLowQuality && lowQualityPlaceholder && !imageLoaded && (
        <Image
          source={lowQualityPlaceholder}
          style={[styles.base, style]}
          resizeMode={resizeMode}
        />
      )}
    </View>
  );
};

// Progressive Image Component
export const ProgressiveImage: React.FC<OptimizedImageProps> = (props) => {
  const [thumbnailLoaded, setThumbnailLoaded] = useState(false);
  const [fullImageLoaded, setFullImageLoaded] = useState(false);
  const fullImageRef = useRef<Image>(null);
  const thumbnailOpacity = useRef(new Animated.Value(0)).current;
  const fullImageOpacity = useRef(new Animated.Value(0)).current;

  useEffect(() => {
    if (fullImageLoaded) {
      Animated.parallel([
        Animated.timing(thumbnailOpacity, {
          toValue: 0,
          duration: 300,
          useNativeDriver: true,
        }),
        Animated.timing(fullImageOpacity, {
          toValue: 1,
          duration: 300,
          useNativeDriver: true,
        }),
      ]).start();
    }
  }, [fullImageLoaded]);

  return (
    <View style={{ position: 'relative' }}>
      {/* Low quality thumbnail */}
      <OptimizedImage
        {...props}
        config={{
          ...props.config,
          quality: 0.3,
          maxWidth: 50,
          maxHeight: 50,
        }}
        style={[styles.base, styles.thumbnail, { opacity: thumbnailOpacity }]}
        onLoad={() => setThumbnailLoaded(true)}
      />

      {/* Full quality image */}
      <OptimizedImage
        {...props}
        ref={fullImageRef}
        config={{
          ...props.config,
          quality: 0.9,
        }}
        style={[styles.base, { opacity: fullImageOpacity }]}
        onLoad={() => setFullImageLoaded(true)}
      />
    </View>
  );
};

// Image Cache Manager
export class ImageCacheManager {
  private static instance: ImageCacheManager;
  private cache = new Map<string, string>();
  private cacheLimit = 50; // MB
  private currentCacheSize = 0;

  private constructor() {}

  public static getInstance(): ImageCacheManager {
    if (!ImageCacheManager.instance) {
      ImageCacheManager.instance = new ImageCacheManager();
    }
    return ImageCacheManager.instance;
  }

  public addImage(uri: string, data: string): void {
    if (this.currentCacheSize >= this.cacheLimit * 1024 * 1024) {
      this.cleanupCache();
    }

    this.cache.set(uri, data);
  }

  public getImage(uri: string): string | undefined {
    return this.cache.get(uri);
  }

  private cleanupCache(): void {
    // Remove oldest entries to stay within cache limit
    const keysToRemove = Math.floor(this.cache.size * 0.2);
    let removed = 0;

    for (const [key] of this.cache.entries()) {
      this.cache.delete(key);
      removed++;
      if (removed >= keysToRemove) break;
    }
  }

  public clearCache(): void {
    this.cache.clear();
    this.currentCacheSize = 0;
  }

  public getCacheSize(): number {
    return this.currentCacheSize;
  }
}

export const imageCacheManager = ImageCacheManager.getInstance();

// Image optimization utilities
export const optimizeImageForDevice = (
  source: ImageSourcePropType,
  config: ImageOptimizationConfig
): ImageSourcePropType => {
  const screenWidth = Dimensions.get('window').width;
  const pixelRatio = PixelRatio.get();
  
  // Adjust dimensions based on device pixel ratio
  const devicePixelRatio = Platform.OS === 'ios' ? pixelRatio : Math.min(pixelRatio, 3);
  
  const optimizedConfig = {
    ...config,
    maxWidth: config.maxWidth || Math.min(screenWidth, 800),
    quality: showLowQuality(config) ? Math.min(config.quality || 0.8, 0.5) : config.quality,
  };

  return source;
};

const showLowQuality = (config: ImageOptimizationConfig): boolean => {
  return performanceManager.isBatteryOptimized();
};

const imageOptimizer = new ImageOptimizer();

const styles = StyleSheet.create({
  container: {
    position: 'relative',
  },
  base: {
    width: '100%',
    height: '100%',
  },
  placeholder: {
    position: 'absolute',
    top: 0,
    left: 0,
    right: 0,
    bottom: 0,
    justifyContent: 'center',
    alignItems: 'center',
    backgroundColor: '#f8f9fa',
  },
  error: {
    position: 'absolute',
    top: 0,
    left: 0,
    right: 0,
    bottom: 0,
    justifyContent: 'center',
    alignItems: 'center',
    backgroundColor: '#fff5f5',
    padding: 16,
  },
  thumbnail: {
    position: 'absolute',
    top: 0,
    left: 0,
    right: 0,
    bottom: 0,
  },
  loadingText: {
    marginTop: 8,
    fontSize: 12,
    color: '#666',
  },
  errorText: {
    fontSize: 14,
    fontWeight: '600',
    color: '#e53e3e',
    marginBottom: 4,
  },
  errorDetails: {
    fontSize: 12,
    color: '#718096',
    textAlign: 'center',
  },
});

export default OptimizedImage;