# Ejemplos de Uso - Sistema de Adaptación Cultural

Esta carpeta contiene ejemplos completos de cómo usar el Sistema de Adaptación Cultural en diferentes escenarios.

## Ejemplos Disponibles

### 1. Ejemplo Básico (`CulturalAdaptationExample.tsx`)

Demostración completa del sistema con:
- Selector de región interactivo
- Formulario con validación cultural
- Paleta de colores adaptativa
- Formateo cultural de datos
- Horarios laborales regionales

### 2. Uso con React Query

```typescript
import { useQuery } from 'react-query';
import { getRegionalConfig, changeRegion } from '../src';

function UseQueryExample() {
  const { data, isLoading, error } = useQuery(
    ['cultural-config', region],
    () => getRegionalConfig(region),
    {
      staleTime: 1000 * 60 * 5, // 5 minutos
      cacheTime: 1000 * 60 * 10, // 10 minutos
    }
  );

  if (isLoading) return <div>Cargando...</div>;
  if (error) return <div>Error al cargar configuración</div>;
  
  return <div>Configuración: {data.name}</div>;
}
```

### 3. Uso con Context API

```typescript
import React, { createContext, useContext, useReducer } from 'react';
import { CulturalSystemService } from '../src';

interface CulturalContextType {
  state: any;
  setRegion: (region: string) => void;
  config: any;
}

const CulturalContext = createContext<CulturalContextType | undefined>(undefined);

export function CulturalProvider({ children }: { children: React.ReactNode }) {
  const [state, dispatch] = useReducer(culturalReducer, initialState);
  
  const culturalSystem = CulturalSystemService.getInstance();
  
  const setRegion = async (region: string) => {
    try {
      await culturalSystem.setRegion(region);
      dispatch({ type: 'SET_REGION', payload: region });
    } catch (error) {
      dispatch({ type: 'SET_ERROR', payload: error.message });
    }
  };
  
  const config = culturalSystem.getRegionConfig(state.currentRegion);
  
  return (
    <CulturalContext.Provider value={{ state, setRegion, config }}>
      {children}
    </CulturalContext.Provider>
  );
}

export function useCulturalContext() {
  const context = useContext(CulturalContext);
  if (!context) {
    throw new Error('useCulturalContext debe usarse dentro de CulturalProvider');
  }
  return context;
}
```

### 4. Integración con Next.js

```typescript
// pages/_app.tsx
import { useEffect } from 'react';
import { CulturalSystemService } from '../src';

function MyApp({ Component, pageProps }) {
  useEffect(() => {
    // Inicializar sistema en el cliente
    const system = CulturalSystemService.getInstance();
    system.initialize();
  }, []);

  return <Component {...pageProps} />;
}

export default MyApp;
```

```typescript
// components/CulturalLayout.tsx
import { useSystem } from '../src';

export default function CulturalLayout({ children }) {
  const { config, format } = useSystem();
  
  return (
    <div dir={config?.language.direction} data-region={config?.id}>
      <header>
        <h1>{config?.name}</h1>
        <p>Moneda: {format.currency(1000)}</p>
      </header>
      <main>{children}</main>
    </div>
  );
}
```

### 5. Uso con Styled Components

```typescript
import styled from 'styled-components';
import { useCulturalColors } from '../src';

const StyledButton = styled.button`
  background-color: ${props => props.theme.primary};
  color: white;
  border: none;
  padding: 0.75rem 1.5rem;
  border-radius: 0.5rem;
  transition: all 0.2s ease;
  
  &:hover {
    background-color: ${props => props.theme.secondary};
    transform: translateY(-1px);
  }
`;

function StyledExample() {
  const colors = useCulturalColors();
  
  return (
    <div>
      <StyledButton theme={colors}>
        Botón Adaptativo
      </StyledButton>
    </div>
  );
}
```

### 6. Uso con Material-UI

```typescript
import React from 'react';
import { ThemeProvider, createMuiTheme } from '@mui/material/styles';
import { useCulturalColors } from '../src';

function MaterialUIExample() {
  const colors = useCulturalColors();
  
  const theme = createMuiTheme({
    palette: {
      primary: {
        main: colors.primary,
      },
      secondary: {
        main: colors.secondary,
      },
    },
  });
  
  return (
    <ThemeProvider theme={theme}>
      <Button variant="contained" color="primary">
        Botón Material-UI
      </Button>
    </ThemeProvider>
  );
}
```

### 7. Testing con Jest

```typescript
// __tests__/cultural-system.test.ts
import { 
  CulturalSystemService, 
  validateCulturalAppropriateness,
  getCulturalGreeting 
} from '../src';

describe('Cultural System', () => {
  test('debería cambiar región correctamente', async () => {
    const system = CulturalSystemService.getInstance();
    await system.setRegion('en-US');
    
    expect(system.getCurrentRegion()).toBe('en-US');
  });

  test('debería validar colores culturalmente', () => {
    const validation = validateCulturalAppropriateness(
      'color-choice', 
      'zh-CN', 
      { color: '#FF0000', type: 'positive' }
    );
    
    expect(validation.appropriate).toBe(true);
  });

  test('debería obtener saludo apropiado', () => {
    const greeting = getCulturalGreeting('morning', 'es-ES', 'formal');
    expect(greeting).toBe('Buenos días');
  });

  test('debería formatear moneda correctamente', () => {
    const system = CulturalSystemService.getInstance();
    system.setRegion('es-ES');
    
    const formatted = system.formatCurrency(999.99);
    expect(formatted).toMatch(/€/);
  });
});
```

### 8. Configuración con Redux

```typescript
// store/culturalSlice.ts
import { createSlice, createAsyncThunk } from '@reduxjs/toolkit';
import { CulturalSystemService } from '../src';

export const changeRegionAsync = createAsyncThunk(
  'cultural/changeRegion',
  async (regionId: string) => {
    const system = CulturalSystemService.getInstance();
    await system.setRegion(regionId);
    return {
      regionId,
      config: system.getRegionConfig(regionId)
    };
  }
);

const culturalSlice = createSlice({
  name: 'cultural',
  initialState: {
    currentRegion: 'es-ES',
    config: null,
    loading: false,
    error: null
  },
  reducers: {},
  extraReducers: (builder) => {
    builder
      .addCase(changeRegionAsync.pending, (state) => {
        state.loading = true;
      })
      .addCase(changeRegionAsync.fulfilled, (state, action) => {
        state.loading = false;
        state.currentRegion = action.payload.regionId;
        state.config = action.payload.config;
      })
      .addCase(changeRegionAsync.rejected, (state, action) => {
        state.loading = false;
        state.error = action.error.message;
      });
  }
});

export default culturalSlice.reducer;
```

### 9. Configuración con Zustand

```typescript
// store/culturalStore.ts
import { create } from 'zustand';
import { CulturalSystemService } from '../src';

interface CulturalState {
  currentRegion: string;
  config: any;
  loading: boolean;
  error: string | null;
  setRegion: (region: string) => void;
  initialize: () => void;
}

export const useCulturalStore = create<CulturalState>((set, get) => ({
  currentRegion: 'es-ES',
  config: null,
  loading: false,
  error: null,
  
  setRegion: async (region) => {
    set({ loading: true, error: null });
    try {
      const system = CulturalSystemService.getInstance();
      await system.setRegion(region);
      set({
        currentRegion: region,
        config: system.getRegionConfig(region),
        loading: false
      });
    } catch (error) {
      set({ error: error.message, loading: false });
    }
  },
  
  initialize: () => {
    const system = CulturalSystemService.getInstance();
    set({
      currentRegion: system.getCurrentRegion(),
      config: system.getRegionConfig()
    });
  }
}));
```

### 10. Ejemplo con PWA

```typescript
// service-worker.js
import { CulturalSystemService } from '../src';

self.addEventListener('fetch', (event) => {
  const system = CulturalSystemService.getInstance();
  const currentRegion = system.getCurrentRegion();
  
  // Adaptar respuestas basado en la región
  if (event.request.url.includes('/api/data')) {
    event.respondWith(
      fetch(event.request)
        .then(response => {
          // Modificar respuesta basada en cultura
          const clonedResponse = response.clone();
          return clonedResponse;
        })
        .catch(() => {
          // Fallback con datos culturalmente apropiados
          return new Response('Datos no disponibles');
        })
    );
  }
});
```

### 11. Integración con GraphQL

```typescript
// schema.ts
import { gql } from 'apollo-server-express';
import { CulturalSystemService } from '../src';

export const typeDefs = gql`
  type CulturalConfig {
    id: String!
    name: String!
    currency: String!
    timezone: String!
    primaryColor: String!
    luckyNumbers: [Int!]!
  }
  
  type Query {
    culturalConfig(region: String!): CulturalConfig
    availableRegions: [CulturalConfig!]!
  }
`;

export const resolvers = {
  Query: {
    culturalConfig: (_, { region }) => {
      const system = CulturalSystemService.getInstance();
      return system.getRegionConfig(region);
    },
    availableRegions: () => {
      const system = CulturalSystemService.getInstance();
      return system.getAvailableRegions().map(region => 
        system.getRegionConfig(region.id)
      );
    }
  }
};
```

### 12. Ejemplo de Internacionalización

```typescript
// i18n/cultural-translations.ts
import { useCulturalSystem } from '../src';

export const useCulturalTranslations = () => {
  const { config } = useCulturalSystem();
  
  const translations = {
    'es-ES': {
      welcome: 'Bienvenido',
      loading: 'Cargando...',
      error: 'Error',
      success: 'Éxito'
    },
    'en-US': {
      welcome: 'Welcome',
      loading: 'Loading...',
      error: 'Error',
      success: 'Success'
    },
    'zh-CN': {
      welcome: '欢迎',
      loading: '加载中...',
      error: '错误',
      success: '成功'
    }
  };
  
  const t = (key: string) => {
    return translations[config?.id || 'es-ES']?.[key] || key;
  };
  
  return { t };
};
```

## Comandos de Ejecución

```bash
# Instalar dependencias
npm install

# Ejecutar ejemplo básico
npm start:example

# Ejecutar tests
npm test

# Ejecutar tests con coverage
npm run test:coverage

# Ejecutar linting
npm run lint

# Construir documentación
npm run docs

# Ejecutar Storybook
npm run storybook
```

## Estructura de Archivos de Ejemplo

```
examples/
├── CulturalAdaptationExample.tsx    # Ejemplo completo
├── useQuery-example.tsx            # Integración con React Query
├── context-example.tsx             # Integración con Context API
├── nextjs-example.tsx              # Integración con Next.js
├── styled-components-example.tsx   # Integración con Styled Components
├── material-ui-example.tsx         # Integración con Material-UI
├── testing-example.test.ts         # Ejemplos de testing
├── redux-example.tsx               # Integración con Redux
├── zustand-example.tsx             # Integración con Zustand
├── pwa-example.ts                  # Configuración PWA
├── graphql-example.ts              # Integración con GraphQL
├── i18n-example.ts                 # Internacionalización
└── README.md                       # Este archivo
```

## Notas Importantes

1. **Performance**: Usar memoización para evitar re-renders innecesarios
2. **Caching**: El sistema incluye cache automático para configuraciones
3. **Error Handling**: Siempre incluir fallbacks para configuraciones no disponibles
4. **Accessibility**: El sistema incluye configuraciones de accesibilidad automáticas
5. **Testing**: Incluir tests unitarios para validación cultural
6. **Documentation**: Documentar configuraciones específicas de cada región

Para más ejemplos y casos de uso avanzados, consulta la documentación principal en `/docs`.