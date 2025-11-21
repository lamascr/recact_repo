# Plan de Estructura de Contenido - Sistema de Inventario Empresarial

## 1. Inventario de Materiales

**Nota**: Este es un sistema nuevo sin materiales preexistentes. El contenido se generará basado en los requisitos funcionales del sistema.

**Componentes del Sistema:**
- Sistema de inventario en tiempo real
- Integración con Navison Business Central
- Lectores de códigos de barras/QR
- Alertas automáticas (stock mínimo, vencimientos, productos sin movimiento)
- Reportes automáticos (PDF, Excel, Power BI)
- Sistema de licencias con expiración mensual
- Gestión de usuarios con autenticación
- Integraciones con Microsoft Office 365
- App móvil para conteo físico

## 2. Estructura del Sitio Web

**Tipo:** Multi-página (MPA)

**Razón:** Sistema empresarial complejo con múltiples módulos funcionales (Dashboard, Inventario, Reportes, Licencias, Administración), diferentes tipos de usuarios (Administradores, Usuarios estándar, Auditores), y gran volumen de funcionalidades que requieren separación lógica. MPA permite mejor organización, SEO por módulo, y carga progresiva de funcionalidades pesadas.

## 3. Desglose de Páginas/Secciones

### Página 1: Login / Autenticación (`/login`)

**Propósito:** Autenticación segura de usuarios con validación de licencia activa

**Mapeo de Contenido:**

| Sección | Patrón de Componente | Archivo de Datos | Contenido a Extraer | Activo Visual (Solo Contenido) |
|---------|---------------------|------------------|---------------------|--------------------------------|
| Hero de Login | Patrón de Login Centrado | - | Logo de la empresa + Nombre del sistema | Logo corporativo (a definir) |
| Formulario | Input Pattern + Primary Button | - | Campos: email, contraseña, "recordar sesión" | - |
| Información | Texto informativo | - | Versión del sistema, enlaces de ayuda | - |
| Footer | Footer minimalista | - | Copyright, términos de servicio, política de privacidad | - |

---

### Página 2: Dashboard Principal (`/dashboard`)

**Propósito:** Vista general del estado del inventario con métricas clave en tiempo real

**Mapeo de Contenido:**

| Sección | Patrón de Componente | Archivo de Datos | Contenido a Extraer | Activo Visual (Solo Contenido) |
|---------|---------------------|------------------|---------------------|--------------------------------|
| Header de Navegación | Navigation Bar Pattern | - | Logo, navegación principal, notificaciones, perfil de usuario | Logo corporativo |
| Métricas Principales | Data Card Grid (4 tarjetas) | API tiempo real | Total productos, valor inventario, alertas activas, productos críticos | - |
| Gráfico de Tendencias | Patrón de Gráfico de Línea | API histórico | Movimientos de inventario últimos 30 días | - |
| Alertas Recientes | Lista de Alertas con Badge | API alertas | Últimas 5 alertas: stock mínimo, vencimientos próximos, productos sin movimiento | - |
| Productos Más Movidos | Tabla Compacta (Top 10) | API productos | Productos con mayor rotación en período seleccionado | Miniaturas de productos (si disponibles) |
| Accesos Rápidos | Button Grid (6 acciones) | - | Nuevo producto, conteo rápido, generar reporte, escanear código, ver licencias, configuración | - |

---

### Página 3: Inventario (`/inventory`)

**Propósito:** Gestión completa del inventario con búsqueda, filtrado y edición de productos

**Mapeo de Contenido:**

| Sección | Patrón de Componente | Archivo de Datos | Contenido a Extraer | Activo Visual (Solo Contenido) |
|---------|---------------------|------------------|---------------------|--------------------------------|
| Header de Navegación | Navigation Bar Pattern | - | Igual que Dashboard | Logo corporativo |
| Barra de Búsqueda y Filtros | Search Bar Pattern + Horizontal Filters | - | Búsqueda por nombre/SKU/código barras, filtros: categoría, ubicación, estado stock | - |
| Tabla Principal de Productos | Data Table Pattern | API inventario | Columnas: Imagen, SKU, Nombre, Categoría, Stock actual, Stock mínimo, Ubicación, Precio, Última actualización, Acciones | Miniaturas de productos |
| Panel de Acciones | Floating Action Button + Dropdown | - | Agregar producto, importar Excel, exportar, escanear código QR/barras, conteo físico | - |
| Modal de Detalle de Producto | Modal Pattern | API producto individual | Información completa: datos básicos, historial de movimientos, alertas asociadas, integración Navison | Imagen del producto (si disponible) |
| Modal de Escaneo de Código | Modal con Cámara | - | Activación de cámara o lector USB, previsualización, resultado de escaneo | - |

---

### Página 4: Reportes (`/reports`)

**Propósito:** Generación y descarga de reportes automáticos en múltiples formatos

**Mapeo de Contenido:**

| Sección | Patrón de Componente | Archivo de Datos | Contenido a Extraer | Activo Visual (Solo Contenido) |
|---------|---------------------|------------------|---------------------|--------------------------------|
| Header de Navegación | Navigation Bar Pattern | - | Igual que Dashboard | Logo corporativo |
| Tipos de Reportes | Card Grid (3 columnas) | - | Reporte de stock, Reporte de movimientos, Reporte de vencimientos, Reporte de valorización, Reporte de productos sin movimiento, Reporte personalizado | Iconos SVG por tipo de reporte |
| Configurador de Reporte | Form Pattern en 2 columnas | - | Selección de tipo, rango de fechas, filtros, formato (PDF/Excel/Power BI), opciones avanzadas | - |
| Historial de Reportes | Table Pattern | API reportes generados | Reportes generados: nombre, fecha creación, usuario, tamaño archivo, descarga | - |
| Integración Power BI | Embed Pattern | Power BI API | Dashboard embebido de Power BI (si configurado) | - |
| Programación Automática | Schedule Pattern | API configuración | Reportes programados: frecuencia, destinatarios email, siguiente ejecución | - |

---

### Página 5: Licencias (`/licenses`)

**Propósito:** Administración de licencias con expiración mensual y control de acceso único

**Mapeo de Contenido:**

| Sección | Patrón de Componente | Archivo de Datos | Contenido a Extraer | Activo Visual (Solo Contenido) |
|---------|---------------------|------------------|---------------------|--------------------------------|
| Header de Navegación | Navigation Bar Pattern | - | Igual que Dashboard | Logo corporativo |
| Resumen de Licencias | Data Card Grid (3 tarjetas) | API licencias | Total licencias, activas, por vencer (próximos 7 días) | - |
| Tabla de Licencias | Data Table Pattern | API licencias | Usuario, email, fecha activación, fecha expiración, días restantes, estado (activa/vencida/por vencer), acciones | Avatar de usuario |
| Modal de Nueva Licencia | Modal Pattern con Form | - | Selección de usuario, duración (30 días por defecto), permisos asociados | - |
| Modal de Renovación | Modal Pattern | - | Confirmación de renovación, nueva fecha expiración, notificación al usuario | - |
| Alertas de Vencimiento | Alert Pattern | API alertas licencias | Licencias que vencen en menos de 7 días | - |
| Sistema de Verificación | Info Card Pattern | - | Explicación del sistema de verificación única, política de bloqueo automático | - |

---

### Página 6: Configuración (`/settings`)

**Propósito:** Configuración del sistema, usuarios, integraciones y preferencias

**Mapeo de Contenido:**

| Sección | Patrón de Componente | Archivo de Datos | Contenido a Extraer | Activo Visual (Solo Contenido) |
|---------|---------------------|------------------|---------------------|--------------------------------|
| Header de Navegación | Navigation Bar Pattern | - | Igual que Dashboard | Logo corporativo |
| Tabs de Configuración | Horizontal Tabs Pattern | - | General, Usuarios, Integraciones, Notificaciones, Seguridad, Avanzado | - |
| Tab General | Form Pattern en 2 columnas | API configuración | Nombre empresa, logo, colores corporativos, idioma, zona horaria, moneda | Logo corporativo (editable) |
| Tab Usuarios | Table Pattern + Modal | API usuarios | Lista usuarios: nombre, email, rol, licencia activa, último acceso, acciones | Avatar de usuario |
| Tab Integraciones | Card Grid + Toggle | API integraciones | Navison Business Central (credenciales API), Microsoft 365 (OAuth), APIs proveedores, Power BI (workspace), impresoras etiquetas | Logos de servicios integrados |
| Tab Notificaciones | Toggle List Pattern | API configuración | Configuración de alertas: stock mínimo (umbral), vencimientos (días previos), productos sin movimiento (días), email/SMS | - |
| Tab Seguridad | Form Pattern | API configuración | Políticas de contraseña, 2FA, sesiones simultáneas, auditoría de accesos | - |

---

### Página 7: App Móvil - Conteo Físico (Mobile App View)

**Propósito:** Aplicación móvil para conteo físico con cámara y sincronización offline

**Mapeo de Contenido:**

| Sección | Patrón de Componente | Archivo de Datos | Contenido a Extraer | Activo Visual (Solo Contenido) |
|---------|---------------------|------------------|---------------------|--------------------------------|
| Header Móvil | Mobile Header Pattern | - | Logo, título de tarea, estado de sincronización (online/offline) | Logo corporativo |
| Escáner de Códigos | Camera Pattern | - | Activación de cámara, captura de código QR/barras, resultado | - |
| Formulario de Conteo | Mobile Form Pattern | API producto | Producto identificado, stock actual (sistema), nuevo conteo (input), diferencia calculada, captura de foto | - |
| Captura de Foto | Camera Pattern | - | Activación de cámara, foto del producto, previsualización | - |
| Lista de Conteos Pendientes | Mobile List Pattern | LocalStorage + API | Conteos realizados pendientes de sincronización | Miniaturas de fotos capturadas |
| Botón de Sincronización | Floating Action Button | - | Sincronizar conteos con servidor, indicador de progreso | - |

---

## 4. Análisis de Contenido

**Densidad de Información:** Alta
- Sistema empresarial con múltiples módulos funcionales
- Gran volumen de datos tabulares (productos, licencias, reportes, usuarios)
- Métricas en tiempo real que requieren actualización constante
- Formularios complejos con múltiples campos de configuración

**Balance de Contenido:**
- Imágenes: Bajo (~10%) - Logos corporativos, avatares de usuario, miniaturas de productos
- Datos/Gráficos: Alto (~60%) - Tablas extensas, gráficos de tendencias, métricas en tiempo real
- Texto: Medio (~30%) - Etiquetas de interfaz, mensajes de ayuda, descripciones de configuración
- **Tipo de Contenido:** Orientado a datos (Data-driven)

**Características Especiales:**
- **Tiempo Real:** Dashboard y alertas requieren actualización en vivo (WebSockets/polling)
- **Sincronización Offline:** App móvil debe funcionar sin conexión y sincronizar posteriormente
- **Exportación:** Múltiples formatos de salida (PDF, Excel, Power BI)
- **Integraciones Externas:** APIs de terceros (Navison, Microsoft 365, proveedores)
- **Escaneo de Códigos:** Integración con cámara web/móvil y lectores USB
- **Control de Acceso:** Sistema de licencias con verificación estricta
