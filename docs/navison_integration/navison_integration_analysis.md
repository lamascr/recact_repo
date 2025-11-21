# Integración con Microsoft Dynamics NAV/ Business Central para sincronización automática de inventarios

## 1. Resumen ejecutivo y alcance

Este informe técnico presenta un blueprint integral para diseñar e implementar una sincronización automática de inventarios entre Microsoft Dynamics NAV y/o Dynamics 365 Business Central y sistemas externos (por ejemplo, e‑commerce, WMS, marketplaces y OMS). La propuesta cubre qué integrar (productos/ítems, ubicaciones, unidades de medida y movimientos/inventarios), con qué APIs (REST/JSON, OData v4, SOAP), cómo asegurar la integración (autenticación moderna con OAuth 2.0, seguridad en tránsito y permisos mínimos), y bajo qué patrones (event‑driven con webhooks, batch programado, y enfoques híbridos para alta并发 y resiliencia).

Business Central (BC) expone tres modalidades de servicios web: API (REST/JSON), OData v4 y SOAP. La recomendación oficial es priorizar la API REST (v2.0) por su optimización de rendimiento, ecosistema y gobernanza, mientras que OData v4 se emplea como alternativa para lecturas eficientes o para integraciones que dependan de su modelo tabular; SOAP permanece como opción legada sobre todo para entornos on‑premises, pero está en trayectoria de desuso y debe considerarse de transición[^1][^3][^10].

La arquitectura de integración debe balancear inmediatez y robustez: usar webhooks para notificaciones casi en tiempo real y reducir el acoplamiento, y complementar con procesos batch para reconciliaciones completas, cargas masivas y recuperación ante incidencias. La toma de decisiones descansa sobre límites operativos (por ejemplo, protección de servicio, ventanas de reintento, umbrales de notificación de colección) y sobre la naturaleza transaccional del submayor de inventario, que exige controles de concurrencia y consistencia de datos[^5][^12][^14][^21].

Alcance:
- Datos: ítems y variantes, ubicaciones (Location), unidades de medida (Unit of Measure), movimientos (Item Ledger Entry) y documentos de compra/venta; dimensionamiento y trazabilidad.
- Operaciones: lecturas incrementales y completas, escrituras controladas, ajustes de inventario y validaciones; sincronización bidireccional con reglas de precedencia y reconciliación.
- Despliegues: BC Online (SaaS) y BC/NAV on‑premises, incluyendo habilitación y administración de servicios.

La guía propone un enfoque pragmático y alineado a mejores prácticas, con referencias verificables y un plan de implementación factible.

[^1]: Business Central web services - Microsoft Learn. https://learn.microsoft.com/en-us/dynamics365/business-central/dev-itpro/webservices/web-services  
[^3]: REST API web services - Business Central - Microsoft Learn. https://learn.microsoft.com/en-us/dynamics365/business-central/dev-itpro/webservices/api-overview  
[^10]: Web services authentication - Business Central - Microsoft Learn. https://learn.microsoft.com/en-us/dynamics365/business-central/dev-itpro/webservices/web-services-authentication  
[^5]: Working with Webhooks in Dynamics 365 Business Central - Microsoft Learn. https://learn.microsoft.com/en-us/dynamics365/business-central/dev-itpro/api-reference/v2.0/dynamics-subscriptions  
[^12]: Working with API Limits in Dynamics 365 Business Central - Microsoft Learn. https://learn.microsoft.com/en-us/dynamics365/business-central/dev-itpro/api-reference/v2.0/dynamics-rate-limits  
[^14]: Current API Limits in Dynamics 365 Business Central - Microsoft Learn. https://learn.microsoft.com/en-us/dynamics365/business-central/dev-itpro/api-reference/v2.0/dynamics-current-limits  
[^21]: Item Ledger Entry (Tabla) - Microsoft Learn. https://learn.microsoft.com/en-us/dynamics365/business-central/application/base-application/table/microsoft.inventory.ledger.item-ledger-entry  

## 2. Panorama de APIs: REST (API v2.0), OData v4 y SOAP

La familia de servicios web de Business Central ofrece tres vías de acceso a datos y operaciones: REST/JSON (API v2.0), OData v4 y SOAP. Todas son sin estado y orientadas a recursos o entidades, pero difieren en rendimiento, ergonomía de desarrollo, capacidades y estrategia de soporte a futuro[^1][^3][^10].

Para inventarios, la pauta general es:
- Usar API v2.0 para operaciones CRUD, lecturas y escrituras optimizadas, y para integraciones modernas que requieran filtrado eficiente, paginación y consumo desde cualquier lenguaje vía HTTP/JSON[^1][^3].
- Emplear OData v4 para reportes o extracciones complejas que se beneficien de su modelo tabular y $select/$expand, así como consultas de solo lectura mediante API queries; su consumo JSON está soportado[^1][^26].
- Mantener SOAP solo en escenarios legados o on‑premises con dependencias específicas; planificar su migración a OData o REST en el corto/mediano plazo[^1][^33].

Para ilustrar las diferencias, la Tabla 1 resume los atributos clave.

Tabla 1. Comparativa REST vs OData vs SOAP para sincronización de inventarios

| Dimensión | REST (API v2.0) | OData v4 | SOAP |
|---|---|---|---|
| Formato | JSON | JSON (EDMX para metadatos) | XML (WSDL) |
| Operaciones | CRUD completos en entidades estándar y personalizadas (API pages/queries) | Lecturas eficientes (API queries) y CRUD si página editable; acciones no ligadas | CRUD vía páginas y codeunits; RPC clásico |
| Consultas | Filtros, $select/$orderby/$top/$skip, paginación | Filtros OData, $select/$expand; consultas de solo lectura | ReadMultiple y métodos expuestos en codeunits |
| Rendimiento | Pila optimizada para rendimiento; recomendado por Microsoft | Rendimiento robusto para lecturas y agregaciones | Legado; en desuso relativo |
| Estado de soporte | Recomendado; v2.0 soporta entornos múltiples | Sostenido; alternativa moderna | En transición/deprecación, especialmente en Online |
| Uso típico | Integraciones de inventario operacionales | Reportes, ETL y extracciones eficientes | Entornos on‑premises legados y herramientas específicas |

Fuente: síntesis técnica con base en documentación oficial[^1][^3][^10][^26][^33].

La lectura detallada de la tabla indica una regla práctica: si la integración requiere inmediatez, idempotencia y múltiples escrituras/lecturas de entidades, REST es la opción preferente. Si el objetivo es un pipeline de lectura/consulta analítica, OData y API queries maximizan eficiencia con menor superficie de datos. SOAP conserva valor en ciertos nichos de on‑premises, pero su roadmap aconseja migración progresiva.

### 2.1 REST API (Business Central v2.0)

La API v2.0 es la vía preferida para integrar Business Central con sistemas externos. Expone un conjunto amplio de entidades estándar y permite extender mediante páginas API y API queries (AL). La estructura de endpoints está estandarizada, con URIs que incluyen empresa y entorno, filtros OData en query params y compatibilidad con cualquier stack cliente que hable HTTP/JSON[^3][^6][^8]. Entre las entidades clave para inventarios se encuentran: items, locations, unitsOfMeasure, itemCategories, salesInvoices/lines, purchaseInvoices/lines, salesOrders/lines, journal y journalLine, generalLedgerEntries y generalLedgerEntries, con capacidades CRUD y de filtrado; las páginas y consultas API de AL habilitan contratos personalizados cuando sea necesario[^6][^8].

Para seguridad y operación, se recomienda:
- Filtrar todo lo posible para reducir payloads (por fecha de modificación, estado, ubicación).
- Paginación por$top/$skip y cursores cuando la solución del cliente lo requiera.
- Gobernanza de campos system-managed (SystemId, timestamps, rowVersion) para concilia­ción e idempotencia.
- Transición ordenada desde v1.0 cuando aplique, aprovechando mejoras de v2.0[^29].

### 2.2 OData v4

OData v4 en BC ofrece un modelo tabular consistente, útil para reportes y consultas complejas con $select/$expand y filtros. Las API queries (Read‑only) son especialmente eficientes para leer datos agregados o normalizados a partir de múltiples tablas, minimizando tráfico y cálculos en el cliente. Aunque SOAP también puede exponer páginas y codeunits, en escenarios modernos la combinación OData v4 + API queries permite acercarse al rendimiento y la selectividad de REST sin sacrificar simplicidad en el acceso a datos tabulares[^1][^26].

### 2.3 SOAP (Legacy)

SOAP en BC/NAV expone páginas y codeunits como servicios RPC con contratos WSDL. Su trayectoria es de deprecación progresiva en entornos Online, por lo que se recomienda migrar integraciones a OData v4 o REST. No obstante, en NAV/BC on‑premises legacy aún puede ser la opción pragmática para conectar herramientas específicas o integraciones históricas de lectura (por ejemplo, ReadMultiple), siempre con un plan de transición a estándares modernos[^1][^33].

## 3. Estructura de datos de productos y movimientos de inventario

El corazón de la sincronización de inventarios se apoya en un modelo transaccional coherente y trazable. Para inventarios, los objetos clave en Business Central son: Item (producto), Location (almacén/ubicación), Unit of Measure (unidad de medida), Item Ledger Entry (movimiento), Item Application Entry (aplicaciones entre movimientos), Value Entry (valorización) y las relaciones con documentos comerciales (compras/ventas) y el Mayor (G/L). La API v2.0 expone los recursos operativos necesarios para CRUD y consulta; las páginas/consultas API personalizadas completan el diseño cuando el contrato estándar no se ajusta[^6][^8][^21].

La Tabla 2 sintetiza los campos mínimos y su propósito para ítems y movimientos.

Tabla 2. Campos mínimos para sincronización de ítems y movimientos de inventario

| Entidad | Campo | Tipo | Obligatorio | Uso |
|---|---|---|---|---|
| Item | SystemId | Guid | Sí | Clave estable para idempotencia e integraciones |
| Item | No. (Item No.) | Code[20] | Sí | Clave de negocio para referenciación externa |
| Item | Description | Text | No | Descripción canónica |
| Item | Base Unit of Measure | Code[10] | Sí (opcional según proceso) | Conversiones con UoM |
| Item | Item Category Code | Code[20] | No | Clasificación |
| Item | Variant Code | Code[10] | No | Variantes del producto |
| Item Ledger Entry (ILE) | Entry No. | Integer | Sí | Identificador del movimiento |
| ILE | Item No. | Code[20] | Sí | Referencia al Item |
| ILE | Location Code | Code[10] | Sí | Ubicación del movimiento |
| ILE | Posting Date | Date | Sí | Fecha contable del movimiento |
| ILE | Entry Type | Enum | Sí | Tipo de movimiento (compra, venta, ajuste, etc.) |
| ILE | Quantity | Decimal | Sí | Cantidad del movimiento |
| ILE | Remaining Quantity | Decimal | No | Cantidad pendiente |
| ILE | Open | Boolean | No | Estado de apertura |
| ILE | Serial/Lot No. | Code[50] | No | Trazabilidad (si aplica) |
| ILE | Variant Code | Code[10] | No | Variante implicada |
| ILE | Unit of Measure Code | Code[10] | No | Unidad del movimiento |
| ILE | Document No./Line No. | Code/Integer | No | Origen documentado |
| ILE | SystemId | Guid | Sí | Clave estable para delta y correlación |

Nota: Items, locations y unitsOfMeasure están expuestos en la API v2.0. ILE es la tabla transaccional que registra todos los movimientos; Value Entry complementa para valorización; Item Application Entry relaciona aplicaciones entre movimientos, relevante para consistencia y reconciliaciones[^6][^21].

### 3.1 Ítems, categorías, variantes y unidades de medida

En BC, el recurso items de la API v2.0 proporciona acceso a atributos clave del producto, incluyendo categorías, variantes, unidad base y dimensiones predeterminadas. Las unidades de medida (unitsOfMeasure) se integran mediante un modelo explícito que permite conversiones correctas entre unidades, esencial para evitar discrepancias de cantidad en procesos cross‑dock o picking en UoM distinta a la de compra/venta[^6][^8]. La consistencia entre ítems y UoM debe validarse al momento del registro de movimientos para garantizar coherencia en cálculos de disponibilidad.

### 3.2 Movimientos de inventario (Item Ledger Entry) y aplicaciones

La tabla Item Ledger Entry (ID 32) es la fuente de verdad de los movimientos de inventario. Registra cada cambio de cantidad por motivo (compra, venta, ajuste, transferencia, transformación), fecha, ubicación, documento origen y, cuando aplica, trazas de lote/serie y fechas de caducidad. Value Entry captura la valorización asociada a esos movimientos; Item Application Entry guarda las aplicaciones entre entradas (por ejemplo, consumo de una recepción por una venta), elemento crítico para reconciliar saldo físico y valorizado, especialmente bajo FIFO o promedio[^21].

Para sincronización operativa, el enfoque recomendado es incremental: delta por fecha de modificación o por cursor de SystemId/rowVersion, con validaciones de consistencia (signo de cantidades, UoM, ubicación) y reconciliación periódica. Los picos de movimiento por ráfagas (por ejemplo, importaciones masivas o cierres) deben processarse con batch y límites de consumo para evitar saturación y cotas de API[^12][^14].

## 4. Autenticación y seguridad de la integración

La seguridad en tránsito y la identidad son fundamentales. Para Business Central Online, OAuth 2.0 con Microsoft Entra ID es el método recomendado; la autenticación básica con claves de acceso web está deprecada desde octubre de 2022 en entornos cloud. En Business Central/NAV on‑premises, sigue siendo habitual el uso de NavUserPassword y claves de acceso, siempre bajo HTTPS y controles reforzados. Las integraciones de servicio a servicio pueden operar sin licencias de usuario final, apoyándose en aplicaciones registradas y permisos granulares en los objetos expuestos por la API[^10][^31].

La Tabla 3 resume métodos de autenticación.

Tabla 3. Métodos de autenticación y casos de uso

| Entorno | Método | Soporte | MFA | Notas |
|---|---|---|---|---|
| BC Online | OAuth 2.0 (Entra ID) | Recomendado | Sí | Tokens de corta duración; sin claves de acceso; SSO con Microsoft 365 |
| BC Online | Basic/Web Service Access Key | Deprecado (Online) | No | No recomendado; deprecado desde 10/2022 |
| BC/NAV On‑Premises | NavUserPassword | Sí | Depende de configuración | Requiere HTTPS; credenciales gestionadas en BC |
| BC/NAV On‑Premises | AccessControlService | Sí | Depende de configuración | Similar a NavUserPassword; considerar cifrado en tránsito |
| Servicio a servicio | OAuth 2.0 (S2S) | Sí | N/A | Apps registradas; permisos mínimos en objetos API |

Fuentes: documentación oficial de autenticación de servicios web y automatización con autenticación S2S[^10][^31].

Buenas prácticas:
- Encriptación en tránsito con HTTPS obligatoria; evitar credenciales en texto claro en cabeceras o logs.
- Principio de menor privilegio: scopes y permisos a nivel de objetos/operaciones API.
- Rotación de secretos y tokens; supervisión de accesos.
- Gestión de errores de autenticación y seguimiento de auditoría.

## 5. Patrones de sincronización: tiempo real vs batch

La elección entre eventos (webhooks) y procesos batch depende de la naturaleza del flujo y de la sensibilidad a la latencia. Business Central soporta webhooks basados en la API v2.0, con suscripción, handshake, expiración y reintentos. En paralelo, OData/API queries y cargas por lotes permiten ejecutar lecturas masivas y reconciliaciones completas. La arquitectura más robusta suele ser híbrida: webhooks para notificaciones casi en tiempo real (por ejemplo, actualizaciones de stock tras ventas o recepciones) y batch para conciliación contable y de submayor, normalización de datos y recuperación ante incidencias[^5][^26][^35].

Tabla 4. Decisión de patrón por escenario

| Escenario | Latencia objetivo | Volumen | Consistencia | Reintentos | Patrón recomendado |
|---|---|---|---|---|---|
| Publicación de venta con decremento de stock inmediato | Segundos | Alto (picos) | Fuerte | Necesarios | Webhooks + lectura incremental; fallback batch para corrección |
| Recepción de compra con incremento de stock | Segundos/minutos | Medio | Fuerte | Necesarios | Webhooks sobre purchaseInvoice/salesInvoice y delta ILE |
| Reconciliación diaria submayor‑mayor | Horas | Alto | Fuerte | Necesarios | Batch nocturno con API queries y validaciones |
| Carga inicial de catálogo (ítems, UoM, ubicaciones) | Horas | Alto | Fuerte | Necesarios | Batch con paginación y control de límites |
| Ajustes masivos de inventario | Minutos | Alto | Fuerte | Necesarios | Batch con rate‑limit y colas; validar contra ILE |

Fuentes: capacidades de webhooks, OData/API queries y sincronización de ajustes externos[^5][^26][^35].

### 5.1 Sincronización basada en webhooks (event‑driven)

El flujo de suscripción incluye un POST de registro, la recepción de un validationToken que el suscriptor debe devolver con 200 OK, y la renovación periódica (PATCH) ya que las suscripciones expiran por defecto a los tres días. BC consolida cambios y, por defecto, envía notificaciones aproximadamente 30 segundos después del primer cambio; si se modifican más de 1.000 registros, emite una notificación de tipo “collection” que el conector de Power Automate no puede procesar, por lo que se requiere un manejo alternativo en esos casos[^5].

El diseño del endpoint del suscriptor debe ser seguro (HTTPS, verificación de clientState, autenticación por token), idempotente (ignorando duplicados) y con capacidad de reintentos: BC reintenta durante 36 horas ante 408 (Request Timeout), 429 (Too Many Requests) o 5xx; otros códigos borran la suscripción. Para inventario, se recomiendan suscripciones a items y journals para disparar lecturas incrementales; para documentos, conviene suscribirse a cambios en líneas relevantes (por ejemplo, salesInvoiceLine), ya que la plataforma notifica el encabezado cuando cambian sus líneas[^5].

### 5.2 Sincronización batch ( ETL incremental )

El batch emplea lecturas incrementales con filtros (por ejemplo, por lastModifiedDateTime), API queries para agregaciones eficientes y cargas por paginación. Es esencial cumplir los límites de la plataforma (rate limits, concurrencia, ventanas) y aplicar backoff exponencial ante 429/5xx, reintentos con jitter y deduplicación. La conciliación de inventario debe comparar el saldo calculado desde Item Ledger Entry con el mayor (G/L) y corregir discrepancias con políticas de corrección documentadas[^12][^14][^37].

## 6. Manejo de conflictos de datos y resolución de colisiones

En sincronización bidireccional, la concurrencia y la resolución de conflictos son inevitables. Business Central gestiona concurrencia optimista a nivel de API, validando SystemRowVersion yemetiendo errores de actualización si la versión subyacente cambió; el consumidor debe implementar logic de retry, diferenciando errores técnicos (timeouts, 429/5xx) de errores de negocio (validaciones fallidas). Las validaciones de negocio deben ejecutarse antes de confirmar transacciones, y las correcciones deben apoyarse en flujos documentados de conciliación[^5][^24][^37].

Tabla 5. Estrategias de resolución de conflictos

| Origen del cambio | Política de precedencia | Regla de negocio | Auditoría |
|---|---|---|---|
| Cambio externo posterior | Last‑write‑wins | Aceptar último cambio verificado | Log con SystemId, rowVersion, timestamp, actor |
| Cambio BC posterior | BC como fuente de verdad | Rechazar actualización externa; reprogramar | Idem; captura de diferencias |
| Cambios concurrentes sobre mismo campo | Evitar | Merge por campo con validación de dominio | Registro de decisiones y razón |
| Falla de validación (UoM, ubicación) | Rechazar | No sobrescribir; corregir y reintentar | Traza de errores de negocio |
| Colisión por idempotencia | Ignorar | Detectar por SystemId/correlationId | Métricas de duplicados evitados |

Fuentes: mejores prácticas de servicios web, sincronización entre compañías y lineamientos de seguridad web[^24][^22][^32].

La idempotencia se garantiza con SystemId y claves externas persistentes; la auditoría exige capturar quién, cuándo y qué campos cambiaron, preferentemente en un almacén inmutable para trazabilidad completa.

## 7. Webhooks y eventos en Business Central

La plataforma de webhooks de BC permite suscribirse a entidades de la API v2.0 y recibir notificaciones de cambios. El proceso de alta requiere handshake y renovación periódica (por defecto, expiración a tres días). El sistema aplica un retraso de notificación para consolidar cambios y, si se supera el umbral de cambios, emite notificaciones tipo “collection”. Los reintentos cubren 36 horas ante determinados códigos; otros errorescancelan la suscripción. En escenarios con Power Automate, se debe considerar la limitación de procesamiento de notificaciones “collection”. Además, existen limitaciones técnicas que impiden webhooks en ciertas configuraciones (por ejemplo, páginas temporales, claves compuestas, tablas de sistema)[^5].

Tabla 6. Parámetros operativos de webhooks y efectos

| Parámetro | Valor por defecto | Efecto operacional |
|---|---|---|
| Expiración | 3 días | Requiere renovación periódica con handshake |
| Delay de notificación | ~30 segundos | Consolida cambios y reduce ráfagas |
| Umbral “collection” | > 1.000 cambios | Emite notificación genérica; no procesable por conector PA |
| Reintentos | 36 horas | Ante 408, 429 y 5xx; otros códigos borran suscripción |
| Limitaciones de entidad | Varias | Impiden suscripción en ciertos tipos de páginas/consultas |

Fuente: especificación de webhooks y comportamiento de notificaciones[^5].

Diseño recomendado: endpoints idempotentes, verificación de clientState, control de notificaciones repetidas y reconciliación periódica por batch para asegurar convergencia.

## 8. Mejores prácticas para sincronización bidireccional de inventarios

Una sincronización limpia y mantenible requiere reglas claras de negocio, partición de responsabilidades y operaciones seguras y eficientes. Los principios clave incluyen:

- Minimizar el conjunto de campos sincronizados y su scope (solo lo esencial).
- Reglas de precedencia por entidad (por ejemplo, BC como “source of truth” para stock y costos, mientras que el canal externo lo es para precios y disponibilidad promocional).
- Validaciones previas a transacciones (UoM, ubicación, dimensiones).
- Telemetría operativa y auditoría (SystemId/rowVersion, correlación).
- Optimización de rendimiento (filtrar en origen, minimizar lookups, usar API queries para agregaciones).
- Controles de seguridad (HTTPS, OAuth, scopes y permisos mínimos).

Tabla 7. Checklist de mejores prácticas

| Categoría | Acción |
|---|---|
| Identidad | Usar OAuth 2.0 (Entra ID); apps registradas; S2S cuando aplique |
| Seguridad | HTTPS obligatorio; no exponer secretos; principio de menor privilegio |
| Datos | Definir campos mínimos; validar UoM/ubicaciones; dimension sets consistentes |
| Patrón | Webhooks para delta; batch para reconciliación |
| Rendimiento | Filtrar en origen; paginar; evitar lookups innecesarios; API queries para agregaciones |
| Resiliencia | Reintentos/backoff; idempotencia por SystemId; deduplicación |
| Auditoría | Registrar SystemId/rowVersion/timestamps/actor; trazas por correlación |
| Pruebas | Validar consistencia ILE vs mayor; ambientes sandbox; umbrales de rate limit |

Fuentes: mejores prácticas de web services, telemetría y rendimiento en integraciones con BC/NAV[^32][^18][^15][^25].

## 9. Documentación oficial y recursos de referencia

La ejecución exitosa de una integración de inventarios con BC/NAV requiere apoyarse en documentación oficial y guías técnicas. A continuación, un mapa de recursos esenciales:

- Servicios web en BC: visión general, REST/JSON, OData v4 y SOAP[^1][^3][^10].
- API v2.0: referencia completa de endpoints para items, locations, unitsOfMeasure, journals, sales/purchase documents, generalLedgerEntries[^6][^8][^29].
- Endpoints y habilitación en on‑premises: estructura de URIs, administración y configuración de servicios (incluye PowerShell para publicar servicios)[^7][^11][^39].
- Webhooks: creación/renovación/borrado de suscripciones, límites y reintentos[^5].
- Telemetría y rendimiento: guías operativas para diagnosticar y optimizar[^18][^16].
- Límites de API: rate limits y límites operativos; manejo de 429 y ventanas[^12][^14].

Tabla 8. Mapa de documentación oficial

| Tema | Recurso |
|---|---|
| Visión general de servicios web | Business Central web services[^1] |
| REST/JSON y API v2.0 | REST API overview; API v2.0 reference; Endpoint structure[^3][^6][^8][^29] |
| OData y API queries | OData performance; API QueryType AL[^26] |
| Autenticación | Web services authentication; OAuth walkthrough; S2S[^10][^30][^31] |
| Publicación de servicios | Publish Web Service; PowerShell New‑NAVWebService[^2][^39] |
| Webhooks y eventos | Working with Webhooks; Suscripciones API[^5] |
| Telemetría y rendimiento | Web Service Telemetry; Web service performance[^18][^16] |
| Límites operativos | API rate limits; Current limits[^12][^14] |
| Casos de sincronización de inventarios | Inventory Visibility (ajustes externos)[^35] |
| Seguridad | Web service security[^32] |

## 10. Casos de uso y patrones de integración exitosos

La práctica demuestra que los mejores resultados se obtienen combinando extracción eficiente con sincronización basada en eventos y procesos de conciliación. Conectores y herramientas especializadas ilustran patrones exitosos:

- Integración SOAP para extracción histórica de datos (por ejemplo, Customer Card) con métodos ReadMultiple, útil para migraciones iniciales y sincronizaciones batch en entornos on‑premises con dependencia legada[^33].
- OData como opción preferente en integraciones modernas para lecturas y agregaciones, proporcionando mejores mecanismos de filtrado y rendimiento con grandes conjuntos de datos; API queries refuerzan eficiencia y “no lock” para lecturas[^26].
- Integración de inventarios en tiempo real con ETL y consumo de BC/NAV orientada a flujos de negocio inmediatos, combinada con mecanismos de reintento, colas y reconciliación por batch[^34][^36].

Tabla 9. Patrones de caso de uso

| Tipo | Herramienta/Conector | Entidades | Modo | Observaciones |
|---|---|---|---|---|
| Extracción histórica (legacy) | SOAP (Data Sync) | Customer, Items (ejemplos) | Batch | Útil para entornos on‑premises y migración inicial[^33] |
| Lecturas eficientes | OData/API queries | ILE, items, locations | Batch | Filtrado y $select/$expand mejoran rendimiento[^26] |
| Inventario en tiempo real | ETL/Conectores | Items, journals, ILE | Eventos + delta | Reintentos y colas para resiliencia[^34][^36] |
| Ajustes externos | Inventory Visibility | ILE (ajustes) | Batch/Evento | Sincroniza ajustes registrados externamente[^35] |

Estos patrones, bien instrumentados, permiten adaptar la integración al contexto de negocio, al nivel de personalización del ERP y a las exigencias de latencia y consistencia.

## 11. Limitaciones técnicas y consideraciones de diseño

Una arquitectura sostenible debe considerar límites operativos, protección de servicio, seguridad y la evolución de modalidades (SOAP→REST/OData). Business Central Online aplica rate limits y límites de concurrencia para evitar el “noisy neighbor”; esto impacta en el diseño de consumidores y en la planificación de capacidad. SOAP está en desuso en entornos online, mientras que OData y REST consolidan el soporte y la optimización[^12][^14][^1][^32].

Tabla 10. Resumen de límites y mitigaciones

| Límite | Efecto | Mitigaciones |
|---|---|---|
| Rate limits por ventana | 429 Too Many Requests | Backoff exponencial con jitter; colas; reducción de lookups; filtrar en origen; paginar[^12] |
| Concurrencia máxima | Timeouts/408 | Limitar hilos; batch; programar ventanas; particionar por entidad/fecha[^14] |
| Umbrales “collection” (webhooks) | Notificación genérica no procesable por PA | Endpoint propio; lecturas incrementales; fallback batch[^5] |
| SOAP deprecación | Riesgo de soporte futuro | Migrar a OData v4 o REST; modularizar contratos[^1] |
| Seguridad en tránsito | Riesgo de exposición | HTTPS obligatorio; OAuth; permisos mínimos; no secrets en logs[^32][^10] |

En escenarios con latencia alta, la recomendación es particionar la carga, aplicar filtros agresivos en origen, y utilizar API queries para minimizar datos transferidos. La telemetría y el monitoreo continuo son fundamentales para detectar cuellos de botella y ajustar parámetros de consumo[^16][^18].

## 12. Plan de implementación paso a paso

Un plan ordenado y verificable es crítico para entregar valor temprano y minimizar riesgos. La hoja de ruta recomendada:

Fase 1. Habilitación de servicios y seguridad:
- Registrar la aplicación en Entra ID (BC Online) y configurar OAuth 2.0; para on‑premises, configurar NavUserPassword/AccessControlService.
- Habilitar y publicar servicios (REST/OData; SOAP si es imprescindible); validar endpoints y contratos[^2][^39][^31][^10].

Fase 2. Definición de entidades y mapeos:
- Seleccionar entidades: items, locations, unitsOfMeasure, journals, sales/purchase docs e ILE para delta.
- Diseñar mapeos mínimos (SystemId, claves de negocio, UoM, Location), reglas de validación y precedencia[^6][^8][^21].

Fase 3. Patrones y pipelines:
- Configurar webhooks para items y journals; diseñar endpoint idempotente; establecer renovación de suscripciones.
- Construir pipelines batch con filtros incrementales, paginación y API queries para agregaciones; preparar reconciliación diaria ILE vs G/L[^5][^26][^37].

Fase 4. Pruebas y validación:
- Ejecutar pruebas de concurrencia y conflictos; validar idempotencia y deduplicación.
- Ensayar recuperación ante 429/5xx; verificar políticas de seguridad y permisos mínimos.
- Validar consistencia con reportes de reconciliación (submayor‑mayor)[^37][^24][^25].

Fase 5. Observabilidad, SLA y runbook:
- Definir métricas, umbrales de alerta y logging; instrumentar telemetría de servicios web.
- Establecer acuerdos de nivel de servicio y un runbook de operación (reintentos, rotación de claves, mantenimiento de suscripciones)[^18][^16].

Fase 6. Puesta en producción y mejora continua:
- Desplegar en producción con monitoreo intensificado durante el periodo de estabilización.
- Revisar periódicamente límites y rendimiento; ajustar filtros, ventanas y colas.

Este plan integra seguridad, calidad de datos y operación, con entregables claros por fase y criterios de aceptación verificables.

---

### Información que requiere confirmación en el entorno del cliente (gaps)

- Esquemas completos y campos obligatorios para Items, Locations, Units of Measure y Journal Lines en la versión específica del tenant (varían por localized application y extensiones).
- Políticas de rate limit exactas por entorno/sandbox/producción para el tenant (pueden variar en el tiempo).
- Parámetros corporativos de seguridad (certificados TLS, restricciones IP, requisitos de MFA y políticas de Entra ID).
- SLA de sincronización y tolerancias de latencia del negocio.
- Estrategia de resolución de conflictos entre sistemas (prioridad por entidad/campo y política de merge).
- Disponibilidad de entornos sandbox y entorno de pruebas con datasets representativos.
- Mapa final de dependencias con complementos/ extensiones que afecten las entidades de inventario (custom fields, flujos de aprobación).

---

## Referencias

[^1]: Business Central web services - Microsoft Learn. https://learn.microsoft.com/en-us/dynamics365/business-central/dev-itpro/webservices/web-services  
[^2]: Publish a Web Service - Business Central - Microsoft Learn. https://learn.microsoft.com/en-us/dynamics365/business-central/dev-itpro/webservices/publish-web-service  
[^3]: REST API web services - Business Central - Microsoft Learn. https://learn.microsoft.com/en-us/dynamics365/business-central/dev-itpro/webservices/api-overview  
[^4]: Enabling APIs for Microsoft Dynamics 365 Business Central - Microsoft Learn. https://learn.microsoft.com/en-us/dynamics365/business-central/dev-itpro/api-reference/v2.0/enabling-apis-for-dynamics-nav  
[^5]: Working with Webhooks in Dynamics 365 Business Central - Microsoft Learn. https://learn.microsoft.com/en-us/dynamics365/business-central/dev-itpro/api-reference/v2.0/dynamics-subscriptions  
[^6]: Business Central API (v2.0) - Microsoft Learn. https://learn.microsoft.com/en-us/dynamics365/business-central/dev-itpro/api-reference/v2.0/  
[^7]: Endpoints for the APIs for Microsoft Dynamics 365 Business Central - Microsoft Learn. https://learn.microsoft.com/en-us/dynamics365/business-central/dev-itpro/api-reference/v2.0/endpoints-apis-for-dynamics  
[^8]: API endpoint structure - Business Central - Microsoft Learn. https://learn.microsoft.com/en-us/dynamics365/business-central/dev-itpro/webservices/api-endpoint-structure  
[^9]: Transitioning from API v1.0 to API v2.0 - Business Central - Microsoft Learn. https://learn.microsoft.com/en-us/dynamics365/business-central/dev-itpro/api-reference/v2.0/transition-to-api-v2.0  
[^10]: Web services authentication - Business Central - Microsoft Learn. https://learn.microsoft.com/en-us/dynamics365/business-central/dev-itpro/webservices/web-services-authentication  
[^11]: New-NAVWebServerInstance - Microsoft Dynamics NAV Management - Microsoft Learn. https://learn.microsoft.com/en-us/powershell/module/microsoft.dynamics.nav.management/new-navwebserverinstance?view=dynamicsnav-ps-2017  
[^12]: Working with API Limits in Dynamics 365 Business Central - Microsoft Learn. https://learn.microsoft.com/en-us/dynamics365/business-central/dev-itpro/api-reference/v2.0/dynamics-rate-limits  
[^13]: Current API Limits in Dynamics 365 Business Central - Microsoft Learn. https://learn.microsoft.com/en-us/dynamics365/business-central/dev-itpro/api-reference/v2.0/dynamics-current-limits  
[^14]: Current API Limits in Dynamics 365 Business Central - Microsoft Learn. https://learn.microsoft.com/en-us/dynamics365/business-central/dev-itpro/api-reference/v2.0/dynamics-current-limits  
[^15]: Web Services Performance - Business Central - Microsoft Learn. https://learn.microsoft.com/en-us/dynamics365/business-central/dev-itpro/webservices/web-service-performance  
[^16]: Web Services Performance - Business Central - Microsoft Learn. https://learn.microsoft.com/en-us/dynamics365/business-central/dev-itpro/webservices/web-service-performance  
[^18]: Web Service Telemetry - Business Central - Microsoft Learn. https://learn.microsoft.com/en-us/dynamics365/business-central/dev-itpro/webservices/web-service-telemetry  
[^21]: Item Ledger Entry (Tabla) - Microsoft Learn. https://learn.microsoft.com/en-us/dynamics365/business-central/application/base-application/table/microsoft.inventory.ledger.item-ledger-entry  
[^22]: Set up companies to synchronize master data - Business Central - Microsoft Learn. https://learn.microsoft.com/en-us/dynamics365/business-central/admin-set-up-data-sync  
[^24]: Web services best practices - Business Central - Microsoft Learn. https://learn.microsoft.com/en-us/dynamics365/business-central/dev-itpro/webservices/web-services-best-practices  
[^25]: Improve performance when connecting to Business Central/NAV - eOne Solutions. https://www.eonesolutions.com/blog/tech-tuesday-improve-bc-performance/  
[^26]: API QueryType (AL) - Business Central - Microsoft Learn. https://learn.microsoft.com/en-us/dynamics365/business-central/dev-itpro/developer/devenv-api-querytype  
[^29]: Transitioning from API v1.0 to API v2.0 - Business Central - Microsoft Learn. https://learn.microsoft.com/en-us/dynamics365/business-central/dev-itpro/api-reference/v2.0/transition-to-api-v2.0  
[^30]: Walkthrough: Authenticate Web Services Using OAuth - Business Central - Microsoft Learn. https://learn.microsoft.com/en-us/dynamics365/business-central/dev-itpro/webservices/walkthrough-authenticate-web-services-using-oauth  
[^31]: Automation APIs using S2S authentication - Business Central - Microsoft Learn. https://learn.microsoft.com/en-us/dynamics365/business-central/dev-itpro/administration/automation-apis-using-s2s-authentication  
[^32]: Web service security - Business Central - Microsoft Learn. https://learn.microsoft.com/en-us/dynamics365/business-central/dev-itpro/webservices/web-service-security  
[^33]: Synchronising with Dynamics Navision using SOAP Web Services - Simego. https://www.simego.com/blog/reading-data-from-dynamics-nav-web-service-connector  
[^34]: Microsoft Dynamics NAV Connector - Striim. https://www.striim.com/connectors/microsoft-dynamics-nav/  
[^35]: Sync external inventory adjustments through Inventory Visibility - Microsoft Learn. https://learn.microsoft.com/en-us/dynamics365/supply-chain/inventory/inventory-visibility-sync-changes  
[^36]: Real-time inventory tracking - MSDynamicsWorld. https://msdynamicsworld.com/blog-post/real-time-inventory-tracking-how-dynamics-365-helps-you-eliminate-stock-discrepancies  
[^37]: How to Perform Inventory Reconciliation in Business Central - Rand Group. https://www.randgroup.com/insights/microsoft/dynamics-365/business-central/how-to-perform-inventory-reconciliation-in-business-central/  
[^39]: New-NAVWebService (Microsoft.BusinessCentral.Management) - Microsoft Learn. https://learn.microsoft.com/en-us/powershell/module/Microsoft.BusinessCentral.Management/new-navwebservice?view=businesscentral-ps-26