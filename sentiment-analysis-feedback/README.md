# Sistema de Análisis de Sentimientos para Feedback

## Descripción del Proyecto

Sistema avanzado de análisis de sentimientos para feedback de usuarios que incluye:

- **Procesamiento de comentarios** con NLP avanzado
- **Análisis multiidioma** usando transformers
- **Detección de emociones** y satisfacción del cliente
- **Reportes de tendencias** de feedback
- **Alertas automáticas** para feedback negativo
- **Integración** con sistema de feedback existente

## Características Principales

### 🌍 Soporte Multiidioma
- Análisis en español, inglés, francés, alemán, italiano, portugués
- Detección automática del idioma
- Transformers pre-entrenados para cada idioma

### 🎭 Análisis Emocional Avanzado
- 7 emociones principales: alegría, tristeza, ira, miedo, disgusto, sorpresa, neutral
- Nivel de satisfacción del cliente (1-10)
- Confianza del análisis
- Puntuación de sentiment (-1 a 1)

### 📊 Dashboard de Tendencias
- Visualización de tendencias temporales
- Análisis de satisfacción por producto/servicio
- Métricas de evolución del sentiment
- Comparativas por período

### 🚨 Sistema de Alertas
- Alertas automáticas para feedback crítico
- Configuración de umbrales personalizables
- Notificaciones en tiempo real
- Escalado automático de problemas críticos

### 🔧 Integración Flexible
- APIs REST para integración
- Webhooks para notificaciones
- Compatible con sistemas existentes
- Exportación de datos en múltiples formatos

## Arquitectura del Sistema

```
sentiment-analysis-feedback/
├── src/
│   ├── services/           # Lógica de negocio
│   ├── components/         # Componentes React
│   ├── utils/             # Utilidades
│   └── types/             # Tipos TypeScript
├── supabase/
│   ├── functions/         # Edge Functions
│   └── migrations/        # Migraciones de BD
├── docs/                  # Documentación
└── tests/                 # Pruebas
```

## Tecnologías Utilizadas

- **Frontend**: React + TypeScript + Vite
- **Backend**: Supabase Edge Functions
- **NLP**: Transformers.js (mBERT, XLM-RoBERTa)
- **Base de Datos**: PostgreSQL (Supabase)
- **Visualización**: Chart.js, Recharts
- **Notificaciones**: Supabase Realtime

## Instalación y Configuración

```bash
# Instalar dependencias
npm install

# Configurar variables de entorno
cp .env.example .env

# Inicializar base de datos
npm run migrate

# Iniciar desarrollo
npm run dev
```

## Uso del Sistema

### 1. Análisis de Sentimientos
```typescript
const result = await analyzeSentiment("Me encanta este producto", "es");
// Resultado: { sentiment: 0.8, emotion: "joy", confidence: 0.95 }
```

### 2. Análisis por Lotes
```typescript
const results = await batchAnalysis([
  "Excelente servicio",
  "El producto llegó dañado",
  "Muy satisfecho con la compra"
], ["es", "es", "es"]);
```

### 3. Dashboard de Tendencias
```typescript
const trends = await getSentimentTrends({
  startDate: "2024-01-01",
  endDate: "2024-12-31",
  groupBy: "month"
});
```

## API Reference

### Endpoints Principales

- `POST /api/sentiment/analyze` - Análisis individual
- `POST /api/sentiment/batch` - Análisis por lotes
- `GET /api/sentiment/trends` - Tendencias
- `POST /api/feedback` - Procesar feedback
- `GET /api/alerts` - Obtener alertas

## Licencia

Este proyecto está bajo licencia MIT.