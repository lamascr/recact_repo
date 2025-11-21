# Inventario Mobile - UI/UX Enterprise

Una aplicación móvil-first para gestión de inventario empresarial con soporte para tablets industriales.

## 🚀 Características Principales

### Mobile-First Design
- **Responsive Design**: Optimizado para dispositivos móviles y tablets
- **Design System**: Componentes reutilizables con Tailwind CSS
- **Interfaz Adaptativa**: Navegación diferente para móviles y tablets industriales
- **Safe Areas**: Soporte para dispositivos con notch

### Funcionalidades Core
- ✅ **Pantalla de Login**: Autenticación móvil optimizada
- ✅ **Dashboard Principal**: Métricas y vista general
- ✅ **Lista de Productos**: Con filtros avanzados
- ✅ **Detalles de Producto**: Gestión completa
- ✅ **Gestión de Stock**: Movimientos de entrada/salida
- ✅ **Scanner QR/Barcode**: Integración con html5-qrcode
- ✅ **Búsqueda por Voz**: React Speech Kit
- ✅ **Navegación Intuitiva**: Bottom nav para móvil, sidebar para tablets

### Optimizaciones para Tablets Industriales
- Interfaz adaptada para pantallas más grandes
- Navegación lateral en lugar de bottom navigation
- Elementos más grandes para mejor usabilidad táctil
- Layout optimizado para resolución industrial

## 🛠️ Stack Tecnológico

### Frontend
- **React 18.3** + TypeScript
- **Vite 6.0** (Build tool)
- **Tailwind CSS 3.4** (Styling)
- **React Router 6** (Routing)
- **Lucide React** (Iconos)

### Funcionalidades Específicas
- **@zxing/library**: Lectura de códigos QR/barcode
- **html5-qrcode**: Scanner QR avanzado
- **react-speech-kit**: Búsqueda por voz
- **framer-motion**: Animaciones suaves
- **react-webcam**: Acceso a cámara

### Herramientas de Desarrollo
- **ESLint 9.15**: Linting
- **TypeScript 5.6**: Type safety
- **PostCSS**: Procesamiento CSS
- **pnpm**: Package manager

## 📱 Arquitectura de la Aplicación

### Estructura de Componentes
```
src/
├── components/
│   ├── ui/                 # Componentes base del design system
│   │   ├── Button.tsx      # Botón con variantes y estados
│   │   ├── Input.tsx       # Campo de entrada móvil
│   │   ├── Navigation.tsx  # Navegación adaptativa
│   │   ├── ProductCard.tsx # Tarjeta de producto
│   │   ├── QRBarcodeScanner.tsx # Scanner móvil
│   │   ├── VoiceSearch.tsx # Búsqueda por voz
│   │   └── AdvancedFilters.tsx # Filtros avanzados
│   └── ErrorBoundary.tsx   # Manejo de errores
├── pages/                  # Páginas principales
│   ├── LoginPage.tsx       # Autenticación
│   ├── DashboardPage.tsx   # Dashboard principal
│   ├── InventoryPage.tsx   # Lista de productos
│   ├── ProductDetailsPage.tsx # Detalles de producto
│   └── StockManagementPage.tsx # Gestión de stock
├── contexts/               # Contextos globales
│   └── AuthContext.tsx     # Autenticación
├── hooks/                  # Hooks personalizados
│   └── useDevice.ts        # Detección de dispositivos
├── types/                  # Tipos TypeScript
│   └── index.ts           # Tipos principales
└── lib/                   # Utilidades
    └── utils.ts           # Funciones auxiliares
```

### Sistema de Navegación
- **Móviles (< 768px)**: Bottom Navigation con 5 tabs principales
- **Tablets (768px - 1024px)**: Bottom Navigation compacta
- **Tablets Industriales (1024px - 1440px)**: Sidebar navigation
- **Desktop (> 1440px)**: Sidebar navigation

## 🎨 Design System

### Componentes Principales

#### Button
```typescript
<Button 
  variant="primary|secondary|outline|ghost|danger"
  size="sm|md|lg|xl"
  isLoading={boolean}
>
  Contenido
</Button>
```

#### Input
```typescript
<Input 
  label="Label"
  error="Error message"
  icon={<Icon />}
  {...props}
/>
```

#### ProductCard
```typescript
<ProductCard 
  product={Product}
  onClick={() => {}}
  onStockUpdate={(id, stock) => {}}
/>
```

### Paleta de Colores
- **Primary**: Blue 600 (#2563eb)
- **Success**: Green 500 (#10b981)
- **Warning**: Orange 500 (#f97316)
- **Error**: Red 500 (#ef4444)
- **Neutral**: Gray 50-900

### Tipografía
- **Mobile**: Base font size 16px para evitar zoom
- **Tablet**: Escalado automático
- **Industrial**: Tamaños más grandes

## 📋 Funcionalidades Implementadas

### 1. Autenticación
- Login con credenciales
- Validación de formularios
- Estados de carga
- Modo demostración (admin@empresa.com / 123456)

### 2. Dashboard
- Métricas principales en cards
- Alertas de stock crítico
- Acciones rápidas
- Responsive para diferentes tamaños

### 3. Inventario
- Lista de productos con vista grid/list
- Búsqueda en tiempo real
- Filtros avanzados:
  - Categoría
  - Ubicación
  - Estado
  - Nivel de stock
- Ordenamiento múltiple

### 4. Scanner QR/Barcode
- Interfaz móvil optimizada
- Soporte para flash
- Cambiar cámara
- Detección automática
- Manejo de errores

### 5. Búsqueda por Voz
- Reconocimiento de speech
- Comandos rápidos
- Reproducción de resultados
- Estados visuales (escuchando, error)
- Fallback manual

### 6. Gestión de Stock
- Movimientos de entrada/salida
- Ajustes de inventario
- Historial de movimientos
- Validaciones de stock
- Múltiples motivos

## 🔧 Configuración y Uso

### Instalación
```bash
cd mobile-inventory-ui
pnpm install
```

### Desarrollo
```bash
pnpm dev
```

### Build
```bash
pnpm build
```

### Preview
```bash
pnpm preview
```

## 📱 Responsive Breakpoints

- **Mobile**: < 768px
- **Tablet**: 768px - 1024px
- **Industrial Tablet**: 1024px - 1440px
- **Desktop**: > 1440px

## 🎯 Optimizaciones Móviles

### Performance
- Lazy loading de componentes
- Optimización de imágenes
- Minimización de bundle
- Code splitting

### UX Móvil
- Touch targets de 44px mínimo
- Scroll optimizado
- Feedback háptico
- Estados de carga
- Error boundaries

### Accesibilidad
- Contraste de colores WCAG AA
- Navegación por teclado
- Soporte para lectores de pantalla
- Focus visible
- ARIA labels

## 🔮 Funcionalidades Futuras

- [ ] PWA (Progressive Web App)
- [ ] Offline sync
- [ ] Push notifications
- [ ] Modo oscuro
- [ ] Multi-idioma
- [ ] Exportación de datos
- [ ] Integración con APIs reales
- [ ] Autenticación biométrica
- [ ] Geolocalización
- [ ] Sincronización en tiempo real

## 📞 Soporte

Para problemas técnicos o sugerencias, contactar al equipo de desarrollo.

---

**Desarrollado con ❤️ para dispositivos móviles empresariales**
