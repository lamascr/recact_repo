module.exports = {
  presets: [
    'module:metro-react-native-babel-preset',
    [
      '@babel/preset-env',
      {
        targets: {
          node: 'current',
          ios: '11',
          android: '5',
        },
        useBuiltIns: 'usage',
        corejs: 3,
        shippedProposals: true,
        spec: false,
      },
    ],
  ],
  plugins: [
    'react-native-reanimated/plugin', // MUST be listed last
    
    // Performance optimizations
    [
      'transform-remove-console',
      {
        exclude: ['error', 'warn', 'info'], // Keep important logs in production
        production: true,
      },
    ],
    
    [
      'transform-define',
      {
        'process.env.NODE_ENV': process.env.NODE_ENV || 'development',
        __DEV__: process.env.NODE_ENV !== 'production',
        __PROD__: process.env.NODE_ENV === 'production',
      },
    ],

    // Code optimization plugins
    [
      'transform-inline-environment-variables',
      {
        include: [
          'REACT_NATIVE_PACKAGER_HOSTNAME',
          'METRO_SERVER_PORT',
          'API_URL',
        ],
      },
    ],

    [
      'transform-remove-debugger',
      {
        production: true,
      },
    ],

    // Import optimization
    [
      'transform-remove-debug',
      {
        production: true,
      },
    ],

    // Modern JavaScript features
    [
      'transform-optional-chaining',
      {
        production: true,
      },
    ],

    [
      'transform-nullish-coalescing-operator',
      {
        production: true,
      },
    ],

    [
      'transform-object-rest-spread',
      {
        loose: true,
        useBuiltIns: true,
      },
    ],

    [
      'transform-class-properties',
      {
        loose: true,
      },
    ],

    // React specific optimizations
    [
      'transform-react-jsx',
      {
        runtime: 'automatic',
        development: process.env.NODE_ENV !== 'production',
      },
    ],

    [
      'transform-react-display-name',
      {
        production: process.env.NODE_ENV === 'production',
      },
    ],

    [
      'transform-react-pure-class-component',
      {
        development: process.env.NODE_ENV !== 'production',
      },
    ],

    // Bundle optimization
    [
      'transform-runtime',
      {
        helpers: true,
        polyfill: true,
        regenerator: true,
        useBuiltIns: 'usage',
      },
    ],

    // Dead code elimination
    ...(process.env.NODE_ENV === 'production' ? [
      'transform-remove-unreachable-code',
      'transform-remove-unused-expressions',
      'transform-constant-folding',
      'transform-simplify-comparison-operators',
      'transform-simplify-boolean-expressions',
    ] : []),

    // Module resolver
    [
      'module-resolver',
      {
        root: ['./src'],
        alias: {
          '@': './src',
          '@components': './src/components',
          '@screens': './src/screens',
          '@navigation': './src/navigation',
          '@services': './src/services',
          '@store': './src/store',
          '@utils': './src/utils',
          '@types': './src/types',
          '@hooks': './src/hooks',
          '@assets': './src/assets',
          '@constants': './src/constants',
          '@theme': './src/theme',
          '@config': './src/config',
          '@performance': './src/performance',
        },
      },
    ],

    // Bundle analyzer (development only)
    ...(process.env.ANALYZE_BUNDLE
      ? [
          [
            'transform-define',
            {
              'process.env.ANALYZE_BUNDLE': 'true',
            },
          ],
        ]
      : []),

    // Performance monitoring (development only)
    ...(__DEV__
      ? [
          [
            'transform-define',
            {
              __PERFORMANCE_MONITORING__: 'true',
            },
          ],
        ]
      : []),
  ],

  env: {
    production: {
      plugins: [
        // Additional production optimizations
        'transform-remove-console',
        'transform-remove-debugger',
        'transform-remove-debug-statements',
        'transform-remove-unreachable-code',
        'transform-remove-unused-expressions',
        'transform-dead-code-elimination',
        'transform-constant-folding',
        'transform-minify-booleans',
        'transform-minify-numbers',
        'transform-minify-strings',
      ].filter(Boolean),
    },
  },
};