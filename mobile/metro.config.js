const { getDefaultConfig, mergeConfig } = require('@react-native/metro-config');
const { withNativeWind } = require('nativewind/metro');

const defaultConfig = getDefaultConfig(__dirname);

/**
 * Metro configuration for React Native
 * https://facebook.github.io/metro/docs/configuration
 *
 * @type {import('metro-config').MetroConfig}
 */

const config = {
  // Performance optimizations
  transformer: {
    babelTransformerPath: require.resolve('react-native-svg-transformer'),
    svgAssetExts: ['svg', 'png', 'jpg', 'jpeg', 'gif'],
    getTransformOptions: async () => ({
      transform: {
        experimentalImportSupport: false,
        inlineRequires: true,
      },
    }),
  },
  
  resolver: {
    assetExts: defaultConfig.resolver.assetExts.concat([
      // Add more asset types for optimization
      'ttf', 'otf', 'woff', 'woff2',
      'mp4', 'avi', 'mov', '3gp',
      'mp3', 'wav', 'm4a', 'aac',
      'json', 'yaml', 'yml',
    ]),
    blockList: [
      // Ignore metro warnings about node_modules
      /node_modules\/.*/,
      /__tests__\/.*/,
      /__mocks__\/.*/,
    ],
  },

  // Cache configuration for performance
  cacheStores: ['memory', 'file'],

  // Network configuration for better performance
  server: {
    port: 8081,
  },

  // Max workers based on CPU cores
  maxWorkers: Math.floor(require('os').cpus().length / 2),

  // Asset resolution optimization
  resolverMainFields: ['react-native', 'browser', 'main'],

  // Optimize bundling
  serializer: {
    createModuleIdFactory: require('metro-config/src/defaults/createModuleIdFactory'),
    createModuleId: function(path) {
      // Custom module ID generation for better caching
      return path.replace(/[^\w]/g, '_').substring(0, 20);
    },
  },

  // Minify configuration
  minifier: require('metro-config/src/defaults/minifier'),

  // Source map configuration
  serializerOptions: {
    inlineRequires: true,
    createModuleIdFactory: require('metro-config/src/defaults/createModuleIdFactory'),
  },

  // Performance monitoring
  // Uncomment if you want to add performance monitoring
  // logger: {
  //   createModuleNameFactory: () => (path) => path.replace(/[^\w]/g, '_').substring(0, 20),
  // },

  // Bundle splitting for better performance
  async loadConfig() {
    const baseConfig = mergeConfig(defaultConfig, {
      transformer: {
        getTransformOptions: async () => ({
          transform: {
            experimentalImportSupport: false,
            inlineRequires: true,
          },
        }),
      },
      serializer: {
        createModuleIdFactory: () => {
          // Custom module ID factory for better code splitting
          const moduleIdCache = new Map();
          let nextId = 0;
          return (path) => {
            if (!moduleIdCache.has(path)) {
              moduleIdCache.set(path, nextId++);
            }
            return moduleIdCache.get(path).toString();
          };
        },
      },
    });

    return baseConfig;
  },

  // Haste configuration for faster resolution
  haste: {
    providesModuleNodeModules: [
      'react',
      'react-native',
      '@react-native',
      'react-navigation',
      'react-native-gesture-handler',
      'react-native-reanimated',
    ],
    platforms: ['ios', 'android', 'native', 'web'],
  },
};

// Enable code splitting for performance
if (!global.__CODE_SPLITTING_ENABLED__) {
  global.__CODE_SPLITTING_ENABLED__ = true;
}

// Performance monitoring hooks
if (__DEV__) {
  // Add performance monitoring in development
  console.log('React Native Metro config loaded with optimizations');
}

module.exports = mergeConfig(defaultConfig, config);

// Export additional utilities for performance optimization
module.exports.getOptimizedConfig = () => ({
  // Enable hermes engine for better performance
  transformer: {
    babelTransformerPath: require.resolve('react-native-svg-transformer'),
    minifierConfig: {
      keep_fnames: true,
      mangle: {
        keep_fnames: true,
      },
      output: {
        ascii_only: true,
        quote_keys: true,
        wrap_iife: true,
      },
      sourceMap: {
        includeSources: false,
      },
    },
  },

  // Bundle splitting configuration
  resolver: {
    alias: {
      // Alias for better performance
      '@': './src',
      '@components': './src/components',
      '@screens': './src/screens',
      '@hooks': './src/hooks',
      '@services': './src/services',
      '@utils': './src/utils',
      '@types': './src/types',
    },
  },
});

module.exports.enhanceConfig = (config) => {
  // Add performance enhancements based on environment
  if (process.env.NODE_ENV === 'production') {
    config.transformer.minifierConfig = {
      mangle: {
        keep_fnames: true,
        keep_classnames: true,
        keep_fns: true,
      },
      output: {
        ascii_only: true,
        quote_keys: true,
        wrap_iife: true,
        comments: false,
      },
      sourceMap: {
        includeSources: false,
      },
    };
  }

  // Add custom bundle analysis
  if (process.env.ANALYZE_BUNDLE) {
    config.transformer.babelTransformerPath = require.resolve('metro-transform-bundle-analyzer');
  }

  return config;
};