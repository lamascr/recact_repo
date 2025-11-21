# Sistema EDI (Electronic Data Interchange) Completo

Sistema integral de intercambio electrónico de datos comerciales que soporta múltiples protocolos EDI, integración con proveedores/clientes, y gestión automática de documentos comerciales.

## Características Principales

### Protocolos Soportados
- **EDIFACT** (UN/EDIFACT) - Estándar internacional de la ONU
- **X12** (ANSI X12) - Estándar estadounidense
- **XML/JSON** - Formatos estructurados modernos

### Documentos Comerciales
- **Órdenes de Compra** (ORDERS/Purchase Orders)
- **Facturas** (INVOIC/Invoices)
- **Confirmaciones de Envío** (DESADV/Dispatch Advice)
- **Confirmaciones de Recepción** (CONTRL/Acknowledgement)
- **Listas de Precios** (PRICAT/Catalog)
- **Estados de Cuenta** (STATEMENT/Account Statement)

### Funcionalidades
- ✅ Validación automática de mensajes EDI
- ✅ Integración con proveedores y clientes
- ✅ Procesamiento asíncrono de documentos
- ✅ Sistema de colas para comunicación
- ✅ Monitor de estado y logs
- ✅ Gestión de configuraciones EDI
- ✅ APIs RESTful para integración
- ✅ Interface web de gestión
- ✅ Sistema de alertas y notificaciones
- ✅ Backup y recuperación de datos

## Arquitectura del Sistema

```
edi-system/
├── src/                    # Código fuente principal
│   ├── protocols/         # Implementación de protocolos EDI
│   ├── documents/         # Modelos de documentos
│   ├── services/          # Servicios de negocio
│   ├── api/              # APIs REST
│   ├── utils/            # Utilidades
│   └── config/           # Configuraciones
├── supabase/             # Base de datos y funciones edge
├── frontend/             # Interface web
├── docs/                 # Documentación
├── tests/                # Pruebas unitarias
└── scripts/              # Scripts de deployment
```

## Instalación

1. **Clonar repositorio**
```bash
git clone <repository>
cd edi-system
```

2. **Configurar base de datos**
```bash
# Ejecutar migraciones de Supabase
supabase db push
```

3. **Instalar dependencias**
```bash
npm install
```

4. **Configurar variables de entorno**
```bash
cp .env.example .env
# Editar .env con las configuraciones
```

5. **Ejecutar pruebas**
```bash
npm test
```

6. **Iniciar servidor**
```bash
npm run dev
```

## Uso

### API Endpoints

#### Gestión de Documentos
- `POST /api/edi/documents` - Crear nuevo documento EDI
- `GET /api/edi/documents` - Listar documentos
- `GET /api/edi/documents/:id` - Obtener documento específico
- `PUT /api/edi/documents/:id` - Actualizar documento
- `DELETE /api/edi/documents/:id` - Eliminar documento

#### Procesamiento EDI
- `POST /api/edi/process` - Procesar mensaje EDI
- `POST /api/edi/validate` - Validar mensaje EDI
- `GET /api/edi/formats` - Obtener formatos soportados
- `POST /api/edi/convert` - Convertir entre formatos

#### Integraciones
- `GET /api/edi/partners` - Listar partners de negocio
- `POST /api/edi/partners` - Agregar nuevo partner
- `PUT /api/edi/partners/:id` - Configurar partner
- `DELETE /api/edi/partners/:id` - Eliminar partner

#### Monitoreo
- `GET /api/edi/logs` - Logs del sistema
- `GET /api/edi/metrics` - Métricas de procesamiento
- `GET /api/edi/health` - Estado del sistema

### Ejemplo de Uso

#### Crear Orden de Compra EDIFACT

```javascript
// Crear documento
const purchaseOrder = {
  type: 'ORDERS',
  protocol: 'EDIFACT',
  partner: 'SUPPLIER_001',
  data: {
    OrderNumber: 'PO-2025-001',
    Date: '2025-11-03',
    Supplier: 'SUPPLIER_001',
    Items: [
      {
        ProductCode: 'VALVE-001',
        Quantity: 100,
        UnitPrice: 25.50,
        Currency: 'EUR'
      }
    ]
  }
};

const result = await fetch('/api/edi/documents', {
  method: 'POST',
  headers: { 'Content-Type': 'application/json' },
  body: JSON.stringify(purchaseOrder)
});
```

## Monitoreo y Logs

El sistema incluye:

- **Logs detallados** de procesamiento EDI
- **Métricas de rendimiento** (tiempo de procesamiento, errores)
- **Alertas automáticas** por fallos
- **Dashboard de monitoreo** en tiempo real
- **Reportes de estadísticas** EDI

## Soporte y Contribución

- **Documentación**: Ver carpeta `docs/`
- **Issues**: Reportar problemas en GitHub Issues
- **Contribución**: Ver `CONTRIBUTING.md`

## Licencia

MIT License - Ver `LICENSE` para detalles.

## Changelog

### v1.0.0 (2025-11-03)
- Implementación inicial del sistema EDI
- Soporte para EDIFACT, X12, XML/JSON
- Gestión completa de documentos comerciales
- APIs RESTful integradas
- Interface web de gestión
- Sistema de validaciones y confirmaciones
