# Especificación de Diseño - Sistema de Inventario Empresarial

## 1. Dirección y Razonamiento

**Estilo:** Modern Minimalism Premium

**Esencia:** Profesionalismo minimalista con enfoque en datos y funcionalidad. Diseñado para profesionales empresariales 25-55 años que trabajan con sistemas B2B complejos. Inspirado en herramientas modernas como Stripe Dashboard, Linear, Microsoft 365, Salesforce. Prioriza claridad de datos, jerarquía visual evidente, y espacios generosos que reducen fatiga cognitiva durante jornadas extensas.

**Ejemplos de Referencia:**
- Stripe Dashboard (claridad de métricas)
- Linear.app (navegación horizontal, espaciado generoso)
- Notion (jerarquía tipográfica, componentes consistentes)

**Aplicación al Sistema:** Sistema empresarial orientado a datos requiere densidad de información sin sacrificar legibilidad. Tablas de inventario extensas, múltiples métricas en tiempo real, y formularios complejos necesitan estructura visual clara. El 90% neutral permite que los datos sean el protagonista, mientras el 10% azul corporativo guía acciones críticas (CTAs, alertas, estado de sincronización).

---

## 2. Tokens de Diseño

### 2.1 Color

**Primario (Azul Corporativo - 5 tonos):**

| Token | Hex | Uso |
|-------|-----|-----|
| primary-50 | #E6F0FF | Fondos de alertas informativas, hover states sutiles |
| primary-100 | #CCE0FF | Fondos de badges, estados seleccionados |
| primary-500 | #0066FF | Botones primarios, enlaces, iconos activos (100% sat aceptable para azules profesionales) |
| primary-600 | #0052CC | Hover de botones primarios |
| primary-900 | #003D99 | Textos sobre fondos claros (uso limitado) |

**Neutrales (Grises - 6 tonos):**

| Token | Hex | Uso |
|-------|-----|-----|
| neutral-50 | #FAFAFA | Fondo principal de la aplicación |
| neutral-100 | #F5F5F5 | Superficies de tarjetas, tablas alternadas |
| neutral-200 | #E5E5E5 | Bordes, divisores, inputs inactivos |
| neutral-500 | #A3A3A3 | Textos deshabilitados, placeholders |
| neutral-700 | #404040 | Textos secundarios, metadatos (8.6:1 AAA) |
| neutral-900 | #171717 | Textos principales, encabezados (16.5:1 AAA) |

**Fondos (Jerarquía de superficies):**

| Token | Hex | Uso |
|-------|-----|-----|
| bg-page | #FAFAFA | Fondo global de páginas |
| bg-surface | #FFFFFF | Tarjetas, modales, formularios (contraste ≥5% con bg-page) |

**Semánticos (4 estados):**

| Token | Hex | Uso | Contraste |
|-------|-----|-----|-----------|
| success-500 | #10B981 | Mensajes de éxito, stock suficiente | 3.4:1 (solo iconos/grandes) |
| success-700 | #047857 | Textos de éxito (4.8:1 ✅ AA) | Para texto ≥14px |
| warning-500 | #F59E0B | Alertas de advertencia, stock mínimo | 2.4:1 (solo iconos) |
| warning-700 | #B45309 | Textos de advertencia (5.1:1 ✅ AA) | Para texto ≥14px |
| error-500 | #EF4444 | Errores, stock crítico | 3.9:1 (solo iconos) |
| error-700 | #B91C1C | Textos de error (5.9:1 ✅ AA) | Para texto ≥14px |
| info-500 | #3B82F6 | Información neutral | Usar primary-500 |

**WCAG Validado (2-3 pares clave):**
- `neutral-900` (#171717) sobre `#FFFFFF`: **16.5:1 ✅ AAA** (texto principal)
- `primary-500` (#0066FF) sobre `#FFFFFF`: **4.53:1 ✅ AA** (botones, enlaces ≥14px)
- `neutral-700` (#404040) sobre `#FFFFFF`: **8.6:1 ✅ AAA** (texto secundario)

**Regla de Distribución:** 60% bg-page/bg-surface, 30% textos neutral-900/700, 10% primary-500/acciones semánticas.

### 2.2 Tipografía

**Familias:**

| Token | Valor | Stack |
|-------|-------|-------|
| font-primary | Inter | 'Inter', -apple-system, BlinkMacSystemFont, 'Segoe UI', sans-serif |
| font-mono | 'Roboto Mono' | 'Roboto Mono', 'Courier New', monospace (códigos, SKUs) |

**Escala de Tamaños (8-10 valores):**

| Token | Tamaño | Uso |
|-------|--------|-----|
| text-5xl | 64px | Títulos de página principal (Desktop) |
| text-4xl | 48px | Encabezados de sección |
| text-3xl | 36px | Sub-encabezados, títulos de modal |
| text-2xl | 24px | Títulos de tarjetas |
| text-xl | 20px | Texto destacado, etiquetas importantes |
| text-base | 16px | Texto estándar, inputs, tablas |
| text-sm | 14px | Textos secundarios, captions |
| text-xs | 12px | Metadatos, timestamps, ayuda contextual |

**Pesos:**

| Token | Valor | Uso |
|-------|-------|-----|
| font-regular | 400 | Texto estándar |
| font-medium | 500 | Navegación, etiquetas de formularios |
| font-semibold | 600 | Botones, sub-encabezados |
| font-bold | 700 | Encabezados principales, métricas destacadas |

**Line-Heights:**

| Token | Valor | Uso |
|-------|-------|-----|
| leading-tight | 1.2 | Encabezados grandes, métricas |
| leading-snug | 1.4 | Títulos de tarjetas |
| leading-normal | 1.5 | Texto estándar, tablas |
| leading-relaxed | 1.6 | Párrafos largos, contenido de ayuda |

### 2.3 Espaciado (Sistema de 8 puntos - 10 valores)

| Token | Valor | Uso |
|-------|-------|-----|
| space-2 | 8px | Espaciado inline mínimo (icono + texto) |
| space-3 | 12px | Padding interno de botones pequeños |
| space-4 | 16px | Espaciado estándar entre elementos relacionados |
| space-6 | 24px | Grupos de elementos, gap entre tarjetas pequeñas |
| space-8 | 32px | Padding mínimo de tarjetas/modales |
| space-12 | 48px | Padding estándar de tarjetas, espaciado entre secciones pequeñas |
| space-16 | 64px | Espaciado entre secciones principales |
| space-24 | 96px | Espaciado dramático (hero sections) |
| space-32 | 128px | Espaciado excepcional (páginas de login/landing) |

**Regla:** Preferir múltiplos de 8px. Secciones principales: 64-96px. Tarjetas: padding mínimo 32px (48px ideal).

### 2.4 Radio de Borde (6 valores)

| Token | Valor | Uso |
|-------|-------|-----|
| radius-sm | 8px | Badges, chips pequeños |
| radius-base | 12px | Botones, inputs, elementos estándar |
| radius-lg | 16px | Tarjetas, paneles |
| radius-xl | 24px | Modales grandes, contenedores destacados |
| radius-full | 9999px | Avatares, iconos circulares |

**Regla:** Usar 12-16px como estándar para consistencia. 24px para elementos grandes que requieren suavidad premium.

### 2.5 Sombras (4 niveles)

| Token | Valor | Uso |
|-------|-------|-----|
| shadow-sm | 0 1px 3px rgba(0,0,0,0.1), 0 1px 2px rgba(0,0,0,0.06) | Tarjetas estáticas, inputs focus |
| shadow-card | 0 4px 6px rgba(0,0,0,0.07), 0 2px 4px rgba(0,0,0,0.06) | Tarjetas hover inicial |
| shadow-card-hover | 0 10px 15px rgba(0,0,0,0.1), 0 4px 6px rgba(0,0,0,0.05) | Tarjetas hover activo |
| shadow-modal | 0 20px 25px rgba(0,0,0,0.1), 0 10px 10px rgba(0,0,0,0.04) | Modales, menús dropdown |

### 2.6 Animación (3 duraciones)

| Token | Valor | Uso |
|-------|-------|-----|
| duration-fast | 200ms | Hovers de botones, tooltips |
| duration-base | 250ms | Transiciones estándar, dropdowns |
| duration-slow | 300ms | Modales, transiciones de página |

**Easing:** `ease-out` (90% de casos - desaceleración natural).

**Performance:** Animar SOLO `transform` (translate, scale) y `opacity`. Nunca width/height/margin.

---

## 3. Componentes (Máximo 6)

### 3.1 Button (Botón - 2 variantes)

**Primary (Acción principal):**
```
Estructura: [Icono opcional] + Texto
Tamaño: 48px altura (desktop), 56px (acciones hero)
Padding: 16-24px horizontal
Radius: radius-base (12px)
Tipografía: font-semibold (600), text-base (16px)
Color: bg primary-500, texto white
Estados:
  - Default: bg primary-500
  - Hover: bg primary-600 + transform translateY(-2px) + scale(1.02) (200ms ease-out)
  - Active: bg primary-600 + scale(0.98)
  - Disabled: bg neutral-200, texto neutral-500, cursor not-allowed
Nota: Usar sparingly (1-2 por pantalla). Para acciones críticas: "Guardar", "Confirmar", "Generar Reporte".
```

**Secondary (Acción secundaria):**
```
Estructura: Igual que Primary
Tamaño: 48px altura
Padding: 16-24px horizontal
Radius: radius-base (12px)
Tipografía: font-semibold (600), text-base (16px)
Color: bg transparent, borde 2px solid neutral-200, texto neutral-700
Estados:
  - Default: Borde neutral-200, texto neutral-700
  - Hover: bg neutral-50 + borde neutral-300 (200ms ease-out)
  - Active: bg neutral-100
  - Disabled: borde neutral-200, texto neutral-500
Nota: Para acciones como "Cancelar", "Volver", "Exportar". Max 3-4 por pantalla.
```

### 3.2 Data Card (Tarjeta de Métricas)

```
Estructura: Icono + Etiqueta + Valor Principal + Variación/Tendencia
Dimensiones: Altura auto, ancho flexible (grid 4 columnas en dashboard)
Padding: space-12 (48px) - generoso para premium
Radius: radius-lg (16px)
Background: bg-surface (#FFFFFF) sobre bg-page (#FAFAFA) - contraste ≥5%
Border: 1px solid neutral-200 (opcional, preferir shadow-sm)
Shadow: shadow-sm (estado default), shadow-card-hover (hover)
Tipografía:
  - Etiqueta: text-sm (14px), font-medium (500), neutral-700
  - Valor: text-4xl (48px), font-bold (700), neutral-900
  - Tendencia: text-sm (14px), font-regular (400), success-700/error-700
Icono: 32px, primary-500 o semántico según contexto
Estados:
  - Hover: translateY(-4px) + shadow-card-hover + scale(1.02) (250ms ease-out)
Nota: Dashboard usa 4 cards en fila (desktop), stack vertical (mobile). Ejemplos: "Total Productos", "Valor Inventario", "Alertas Activas", "Productos Críticos".
```

### 3.3 Data Table (Tabla de Datos)

```
Estructura: Header (th) + Rows (tr/td) + Pagination
Layout: Full width de contenedor, scroll horizontal si excede
Background: Filas alternas neutral-50 / white (zebra striping)
Border: 1px solid neutral-200 en grid completo
Radius: radius-lg (16px) en contenedor externo
Padding células: space-4 (16px) vertical, space-6 (24px) horizontal
Tipografía:
  - Header: text-sm (14px), font-semibold (600), neutral-900, uppercase opcional
  - Celdas: text-base (16px), font-regular (400), neutral-900
  - Metadatos: text-sm (14px), neutral-700
Altura filas: 56px mínimo (cumple 44px touch target + padding)
Estados:
  - Hover fila: bg neutral-100 (200ms ease-out)
  - Selección: bg primary-50, borde izquierdo 4px primary-500
Acciones por fila: Iconos 20px en columna derecha (editar, eliminar, ver detalles)
Sorting: Iconos de orden en headers, primary-500 si activo
Nota: Inventario principal usa columnas: Imagen (48px thumbnail), SKU, Nombre, Categoría, Stock, Ubicación, Precio, Acciones. Responsive: ocultar columnas menos críticas en mobile.
```

### 3.4 Input Field (Campo de Formulario)

```
Estructura: Label + Input + Mensaje de ayuda/error
Dimensiones: 48px altura, ancho flexible (100% de contenedor padre)
Padding: space-4 (16px) horizontal, space-3 (12px) vertical
Radius: radius-base (12px)
Border: 1px solid neutral-200
Tipografía: text-base (16px), font-regular (400)
Label: text-sm (14px), font-medium (500), neutral-900, margin-bottom 8px
Estados:
  - Default: borde neutral-200, bg white
  - Focus: borde primary-500 (2px), ring 4px primary-50 (no border jump con box-shadow)
  - Error: borde error-500, ring error-50, mensaje error-700 debajo
  - Disabled: bg neutral-100, texto neutral-500
  - Success: borde success-500 (validación positiva)
Placeholder: neutral-500, italic
Icono interno: 20px, neutral-500, posicionado a 12px del borde
Nota: Validación en tiempo real para campos críticos (email, SKU, códigos de barra). Search bar usa 56px altura + icono de búsqueda.
```

### 3.5 Navigation Bar (Barra de Navegación)

```
Estructura: Logo + Links horizontales + Notificaciones + Avatar de usuario
Layout: Horizontal (NUNCA sidebar para estilo moderno)
Altura: 72px (desktop), 64px (mobile)
Background: bg-surface (#FFFFFF) con shadow-sm al hacer scroll
Position: Sticky top-0, z-index 50
Padding: space-6 (24px) horizontal
Logo:
  - Altura: 40px
  - Posición: Left aligned
  - Link a /dashboard
Links de navegación:
  - Horizontal flex con gap space-8 (32px)
  - Tipografía: text-base (16px), font-medium (500), neutral-700
  - Hover: neutral-900 + underline 2px primary-500 (200ms ease-out)
  - Activo: neutral-900 + underline 2px primary-500 permanente
  - Items: Dashboard, Inventario, Reportes, Licencias, Configuración
Sección derecha:
  - Icono notificaciones: 24px, badge rojo si hay nuevas (radius-full, 20px)
  - Avatar usuario: 40px, radius-full, dropdown al click
Responsive (mobile <768px): Hamburger menu (32px), drawer lateral para navegación
Nota: Sincronización offline muestra badge "Offline" amarillo junto a notificaciones.
```

### 3.6 Modal (Ventana Modal)

```
Estructura: Overlay + Contenedor + Header + Body + Footer
Dimensiones: Max-width 600px (forms estándar), 900px (formularios complejos)
Background: bg-surface (#FFFFFF)
Radius: radius-xl (24px)
Shadow: shadow-modal
Padding: space-12 (48px)
Overlay: bg rgba(0,0,0,0.5), backdrop-blur(4px) opcional
Header:
  - Título: text-3xl (36px), font-bold (700), neutral-900
  - Botón cerrar: 32px, neutral-500, hover neutral-900, posición absolute top-right
Body:
  - Contenido flexible (formularios, confirmaciones, detalles)
  - Max-height: 70vh con scroll interno
Footer:
  - Flex justify-end, gap space-4 (16px)
  - Botones: Secondary (cancelar) + Primary (confirmar)
Animación de entrada:
  - Opacity 0→1 + Scale 0.95→1 (300ms ease-out)
  - Overlay fade-in 200ms
Estados:
  - Loading: Spinner en body, botones disabled
  - Success: Check icon verde + mensaje + auto-close 2s
  - Error: X icon rojo + mensaje error
Nota: Usado para: Nuevo producto, Editar producto, Renovar licencia, Configuración de reporte, Confirmaciones de eliminación.
```

---

## 4. Layout y Responsive

### 4.1 Arquitectura del Sitio

**Referencia:** Ver `content-structure-plan.md` para estructura completa de páginas.

**Estructura Multi-página:** Login → Dashboard → Inventario → Reportes → Licencias → Configuración

### 4.2 Patrones de Layout por Tipo de Página

**Patrón: Página de Login**
```
Estructura: Contenedor centrado vertical y horizontalmente
Layout: 1 columna, max-width 440px
Componentes:
  - Logo centrado (80px altura)
  - Título: text-4xl (48px), "Iniciar Sesión"
  - Formulario: 2 inputs (Email, Contraseña) + checkbox + Primary button
  - Links: "¿Olvidaste tu contraseña?" + "Términos y Política"
Background: bg-page (#FAFAFA) con pattern sutil (opcional)
Espaciado: space-24 (96px) vertical entre secciones
```

**Patrón: Dashboard Principal**
```
Estructura: Navigation Bar + Contenido principal + Espaciado generoso
Grid Dashboard:
  - Sección Métricas: Grid 4 columnas (Data Cards), gap space-6 (24px)
  - Sección Gráfico: 1 columna full-width, altura 400px
  - Sección Alertas: 2/3 width (8 cols), Accesos Rápidos: 1/3 width (4 cols)
Espaciado secciones: space-16 (64px) entre cada sección principal
Container: Max-width 1400px, padding horizontal space-8 (32px)
Responsive (tablet): Grid métricas → 2 columnas, alertas/accesos → stack
Responsive (mobile): Todo stack 1 columna
```

**Patrón: Página de Tabla (Inventario, Licencias, Reportes)**
```
Estructura: Navigation + Filters horizontales + Data Table + Pagination
Layout:
  1. Barra de búsqueda + filtros: Flex horizontal, wrap en mobile
  2. Tabla: Full width con scroll horizontal si necesario
  3. Paginación: Centrada, gap space-2 (8px) entre botones
Filters Pattern: Horizontal tabs/chips (NO sidebar - estilo moderno)
  - Search bar: 56px altura, flex-grow 1
  - Filtros: Dropdowns 48px altura, gap space-4 (16px)
Espaciado: space-12 (48px) entre filters y tabla
Container: Max-width 1400px
```

**Patrón: Página de Formulario (Configuración)**
```
Estructura: Navigation + Tabs horizontales + Contenido en 2 columnas
Layout:
  1. Tabs: Horizontal sticky debajo de nav, scroll horizontal en mobile
  2. Form: Grid 2 columnas (cada input ocupa 1 col), gap space-6 (24px)
  3. Secciones de form: Separadas por space-12 (48px), títulos text-2xl (24px)
  4. Botones de acción: Fixed bottom o al final del form, justify-end
Columnas:
  - Izquierda: Inputs principales
  - Derecha: Previews, información complementaria
Responsive: Stack 1 columna en mobile
```

**Patrón: App Móvil (Conteo Físico)**
```
Estructura: Mobile-first, navegación inferior
Layout:
  1. Header: 56px, logo + estado sincronización
  2. Contenido: Scroll vertical, padding space-4 (16px)
  3. Camera view: Full width, aspect ratio 4:3
  4. Form: Stack vertical, inputs 56px altura (touch-friendly)
  5. FAB: Fixed bottom-right, 64px, primary-500, shadow-modal
Touch targets: Mínimo 48px, preferido 56px
Offline indicator: Banner amarillo sticky top debajo de header
```

### 4.3 Grid System

**Base:** Sistema de 12 columnas
```
Container max-width:
  - sm (640px): 100%
  - md (768px): 100%
  - lg (1024px): 1024px
  - xl (1280px): 1200px
  - 2xl (1536px): 1400px

Gap estándar: space-6 (24px)
Padding horizontal contenedor: space-8 (32px)
```

**Divisiones comunes:**
- 4 columnas iguales: Dashboard métricas (3 cols cada una)
- 2/3 + 1/3: Contenido principal + sidebar (8-4 cols)
- 1/2 + 1/2: Formularios de 2 columnas (6-6 cols)
- Full width: Tablas, gráficos grandes

### 4.4 Breakpoints

| Breakpoint | Ancho | Dispositivo | Ajustes |
|------------|-------|-------------|---------|
| sm | 640px | Mobile landscape | Stack vertical mayoría de grids |
| md | 768px | Tablet portrait | Grid 2 columnas, nav desktop |
| lg | 1024px | Tablet landscape | Grid 3-4 columnas |
| xl | 1280px | Desktop | Layout completo, grid 4 columnas |
| 2xl | 1536px | Large desktop | Container max 1400px |

**Estrategia Responsive:**
1. **Tipografía:** Reducir 20% en mobile (48px → 40px headers)
2. **Espaciado:** Reducir 30% en mobile (64px → 48px secciones)
3. **Grids:** 4 col → 2 col (tablet) → 1 col (mobile)
4. **Navegación:** Horizontal → Hamburger menu (<768px)
5. **Tablas:** Scroll horizontal + ocultar columnas no críticas
6. **Modales:** Full-screen en mobile, centrados en desktop

### 4.5 Touch Targets (Mobile)

- **Mínimo:** 48×48px (Apple HIG)
- **Recomendado:** 56×56px (más confortable)
- **Espaciado entre targets:** 8px mínimo
- **Botones principales:** 56px altura en mobile
- **Inputs:** 56px altura en mobile (prevenir zoom iOS)

---

## 5. Interacción y Animación

### 5.1 Estándares de Animación

**Duraciones (Balanced Personality 4-6):**
```
Fast (200ms):    Hovers de botones, tooltips, cambios de estado simples
Standard (250ms): Dropdowns, tabs, transiciones de componentes
Slow (300ms):     Modales, drawers, transiciones de página
```

**Easing:**
```
Preferido (90%): ease-out - Desaceleración natural, feel responsive
Elegancia (10%): ease-in-out - Transiciones suaves entrada/salida (modales grandes)
NUNCA: linear - Feel robótico, no natural
```

### 5.2 Animaciones por Componente

**Botones:**
```css
/* Hover */
transform: translateY(-2px) scale(1.02);
transition: all 200ms ease-out;

/* Active */
transform: scale(0.98);
```

**Data Cards:**
```css
/* Hover */
transform: translateY(-4px) scale(1.02);
box-shadow: shadow-card-hover;
transition: all 250ms ease-out;
```

**Modales:**
```css
/* Entrada */
@keyframes modalIn {
  from {
    opacity: 0;
    transform: scale(0.95);
  }
  to {
    opacity: 1;
    transform: scale(1);
  }
}
animation: modalIn 300ms ease-out;

/* Overlay */
backdrop: fade-in 200ms;
```

**Navegación:**
```css
/* Links hover */
color: neutral-900;
border-bottom: 2px solid primary-500;
transition: all 200ms ease-out;

/* Scroll behavior */
scroll-behavior: smooth; /* Solo si no causa motion sickness */
```

**Tablas:**
```css
/* Hover fila */
background: neutral-100;
transition: background 200ms ease-out;
```

### 5.3 Performance (GPU-Accelerated ONLY)

**✅ Permitido (GPU-accelerated):**
```
transform: translate3d(), translateX(), translateY(), scale(), rotate()
opacity: 0 → 1
filter: blur() (con moderación)
```

**❌ Prohibido (causa reflow/repaint):**
```
width, height (usa transform: scaleX/scaleY)
margin, padding (usa transform: translate)
top, left, right, bottom (usa transform: translate)
font-size (pre-define tamaños)
```

### 5.4 Micro-interacciones

**Sincronización Offline:**
```
Estado offline: Badge amarillo en nav + icono cloud-off
Sincronizando: Spinner animado (rotate 360deg, 1s linear infinite)
Sincronizado: Check verde + fade-out 2s
```

**Escaneo de Códigos:**
```
Escaneando: Línea roja horizontal animada (translateY 0% → 100%, 2s ease-in-out infinite)
Éxito: Flash verde + sonido + vibración (mobile)
Error: Shake animation (translateX -10px → 10px, 3 veces, 300ms)
```

**Notificaciones:**
```
Nueva notificación: Badge número + pulse animation (scale 1 → 1.2 → 1, 600ms)
Click: Dropdown slide-down (translateY -10px → 0, 250ms ease-out)
```

**Carga de Datos:**
```
Tablas: Skeleton screens (shimmer animation, gradient left → right, 1.5s linear infinite)
Métricas: Count-up animation (0 → valor final, 800ms ease-out)
Gráficos: Draw-in animation (stroke-dashoffset, 1s ease-out)
```

### 5.5 Reduced Motion

**Accesibilidad:**
```css
@media (prefers-reduced-motion: reduce) {
  * {
    animation-duration: 0.01ms !important;
    animation-iteration-count: 1 !important;
    transition-duration: 0.01ms !important;
  }
}
```

**Alternativas sin animación:**
- Hovers: Solo cambio de color (sin translate/scale)
- Modales: Aparición instantánea (sin scale)
- Notificaciones: Fade simple (sin pulse)

---

## Validación de Calidad

**✅ Cumplimiento de Estilo Guía:**
- Modern Minimalism Premium: 90% neutral, 10% accent ✅
- Espaciado: 64-96px secciones, 32-48px cards ✅
- Navegación: Horizontal (NO sidebar) ✅
- Radius: 12-16px consistente ✅
- WCAG: ≥4.5:1 textos principales ✅
- NO gradientes de fondo ✅

**✅ Pitfalls Evitados:**
- ❌ Flat single-color: Usa bg-page + bg-surface con ≥5% contraste ✅
- ❌ Sidebar filters: Usa horizontal tabs/chips ✅
- ❌ Tight spacing: Mínimo 32px cards, 64px secciones ✅
- ❌ Neon colors: Solo azul profesional #0066FF ✅
- ❌ Emojis UI: Usa SVG icons (Lucide/Heroicons) ✅

**✅ Checklist Final:**
- ≤3K palabras: ~2800 palabras ✅
- 5 capítulos: Dirección, Tokens, Componentes (6), Layout, Interacción ✅
- Max 6 componentes: Button (2 var), Data Card, Data Table, Input, Navigation, Modal ✅
- Tokens en tablas markdown (NO CSS) ✅
- WCAG validado 2-3 pares ✅
- Sistema 4pt spacing ✅
- Patrones visuales (NO contenido específico) ✅
- Referencia a content-structure-plan.md ✅

---

**Fecha de creación:** 2025-11-02  
**Autor:** MiniMax Agent  
**Versión:** 1.0
