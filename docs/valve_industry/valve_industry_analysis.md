# Válvulas hidráulicas para inventarios empresariales: tipos, especificaciones, normas, trazabilidad y gestión de inventario

## Resumen ejecutivo y alcance

Este informe aborda, de manera integrada, el portafolio, las especificaciones, las normas aplicables, la trazabilidad y la gestión de inventarios de válvulas hidráulicas y relacionadas en empresas de mantenimiento, reparación y operaciones (MRO), plantas industriales y distribuidores técnicos. El objetivo es alinear selección técnica, cumplimiento normativo y operación de almacén para minimizar riesgos de calidad, evitar paradas y optimizar costos de ciclo de vida.

Tres hallazgos marcan la pauta operativa. Primero, la selección de tipo de válvula y sus condiciones límite (presión–temperatura) condicionan la seguridad y el costo total de propiedad: una válvula mal dimensionada o con rating insuficiente acelera fallas, aumenta fugas y eleva costes de mantenimiento. Segundo, el cumplimiento de normas (ANSI/ASME, API, ISO, DIN) y certificaciones (ISO 9001, CE, API, SIL) es requisito de acceso a mercados y sectores críticos, y un mecanismo probado para reducir defectos y retrabajos. Tercero, la trazabilidad end‑to‑end (del lote de material al número de serie) y la gestión de inventario basada en atributos y SKUs robustos permiten recuentos cíclicos confiables, picking sin errores y reposición ágil, con impacto directo en disponibilidad y costo operativo.[^1][^7]

Para efectos de este análisis se distingue entre: a) válvulas hidráulicas de circuito (direccionales, de presión y de caudal, con interfaces de montaje según ISO 4401), b) válvulas de proceso en tuberías (compuerta, globo, bola, mariposa, retención, diafragma, aguja, etc.), y c) válvulas de seguridad/alivio. En sectores oil & gas, marino y utilities, la frontera entre hydraulics y piping es operativa: la gestión de stock debe contemplar ambos mundos.

Cómo usar este informe: como guía de especificación y homologación de proveedores, manual de trazabilidad y aceptación en recibo, plantilla de SKUs y políticas de min/max, y como marco de pruebas de aceptación y mantenimiento preventivo. La sección de anexos incluye plantillas operativas listas para adaptar.

---

## Mapa del negocio de válvulas hidráulicas y tipologías

La oferta se agrupa en válvulas de aislamiento (on/off), de control/modulación (throttling), antirretorno (check) y de seguridad/alivio. La distinción operacional clave reside en el movimiento del obturador (lineal vs. rotativo) y en la función primaria (aislar, regular, retener o aliviar). En aplicaciones hidráulicas de máquina, predominan las válvulas direccionales, de presión y de caudal sobre planos de montaje con patrón ISO 4401, a menudo en configuraciones modulares o monobloque. En planta de proceso, la cartera típica incluye compuerta, globo, bola, mariposa, retención y diafragma, seleccionadas por caída de presión admisible, rangos P–T, facilidad de automatización y espacio disponible.[^3][^5][^15]

Para ilustrar el encaje tipo–función–aplicación, la Tabla 1 sintetiza el uso preferente y las limitaciones que importan a inventarios y reposición.

Tabla 1. Tipologías de válvulas: función, aplicación, ventajas y limitaciones
| Tipo | Función principal | Aplicaciones típicas | Ventajas | Limitaciones |
|---|---|---|---|---|
| Compuerta (gate) | Aislamiento on/off | Líneas generales, agua/saneamiento | Caída de presión muy baja cuando está fully open | No adecuado para estrangulación; desgaste del asiento por deslizamiento; cierre lento[^3][^10] |
| Globo (globe) | Regulación/estrangulación | Control de caudal, vapor, agua caliente | Buen control de modulación | Caída de presión mayor; tamaño/peso mayores[^3][^10] |
| Bola (ball) | On/off rápido | Hidráulica, instrumentación, alimentaria | Operación 90°, bajo torque, bajo ΔP | Estrangulación limitada; posibles fugas a alta T con asientos blandos[^3][^10] |
| Mariposa (butterfly) | Aislamiento/regulación en espacios reducidos | Agua, HVAC, marino | Compacta y ligera; instalación tipo wafer | Sellado menos robusto a altas P; cavitación/erosión en estrangulación severa[^3][^10] |
| Retención (check) | Antirretorno | Protección de bombas y líneas | Operación automática | Riesgo de golpe de ariete si se selecciona mal[^3][^10] |
| Diafragma (diaphragm) | Aislamiento/regulación de fluidos corrosivos/sanitarios | Alimentaria/farmacéutica, químicos | Excelente sellado; facilita limpieza | Limitada en alta presión/temperatura[^3][^10] |
| Aguja (needle) | Regulación fina en pequeños caudales | Instrumentación | Control de微小 caudal | No apto para alto caudal[^3][^10] |
| Macho (plug) | On/off económico | Servicios generales | Cierre confiable; altas P/T | Estrangulación limitada[^3] |
| Cuchilla (knife gate) | Aislamiento de sólidos/lodos | Aguas residuales, pulpa | Compuerta delgada corta sólidos | No para altas presiones[^3] |
| Pellizco (pinch) | Aislamiento/regulación con sólidos | Lodos, pastas | Sello con funda interna | Limitado en P/T; mantenimiento de funda[^3] |

En hidráulica industrial (máquinas), la clasificación funcional se organiza en tres familias: válvulas direccionales (definen rutas del flujo), de presión (limitan, reducen, secuencian) y de caudal (establilizan o dividen caudales). Estas funciones se implementan con diseños de asiento o carrete, en montaje placa o sobre plano ISO 4401, y pueden estar gobernadas manualmente, por solenoide o de forma proporcional/servo para control fino.[^5]

### Tipologías hidráulicas (direccionales, presión, caudal)

- Direccionales. Cambian el camino del flujo;常见的是 solenoides de carrete (on/off o proporcionales) y válvulas de asiento para aplicaciones de alto caudal o bajo leakage. Son la columna vertebral de la automatización hidráulica.[^5]
- De presión. Incluyen válvulas de alivio (protección y estabilización), reductoras (mantienen presión aguas abajo), de secuencia (ordenan actuadores) y de descarga (descargan la bomba a tanque). Su ajuste y estabilidad son críticos para evitar fatiga de sistema.[^5]
- De caudal. Reguladoras de velocidad con compensación de presión y válvulas divisorias/colectoras para sincronizar actuadores, incluso con cargas desiguales. Su estabilidad reduce la necesidad de sobredimensionado de bomba y filtros.[^5]

### Tipologías de proceso (compuerta, globo, bola, mariposa, retención, diafragma)

Estas válvulas gobiernan el transporte y tratamiento de fluidos en planta. La elección gira en torno a: caída de presión admisible, rango P–T, necesidad de modulación, espacio y modo de operación (manual, actuado). La Tabla 2 condensa su desempeño comparativo.

Tabla 2. Comparativa técnica de válvulas de proceso
| Tipo | Caída de presión | Estrangulación | Rango P–T típico | Modo de operación | Aplicaciones destacadas |
|---|---|---|---|---|---|
| Compuerta | Muy baja (full open) | No | Amplio | Manual/actuado | Aislamiento en líneas generales[^3] |
| Globo | Media/alta | Sí (buena) | Amplio | Manual/actuado | Control de caudal, vapor[^3] |
| Bola | Baja | Limitada | Alto | 1/4 de vuelta manual/actuado | On/off hidráulico, instrumentación[^3] |
| Mariposa | Baja/media | Sí (moderada) | Medio | Manual/actuado | Espacios reducidos, agua/marino[^3][^10] |
| Retención | Baja | No | Amplio | Automática | Protección de bombas[^3] |
| Diafragma | Baja | Sí | Limitado | Manual | Sanitario y corrosivos[^3][^10] |

Implicación para inventarios: cada tipología exige stocks diferenciados de repuestos (asientos, sellos, vástagos, actuadores) y políticas de min/max específicas por criticidad y tasa de fallo.

---

## Especificaciones técnicas críticas para inventarios

La ficha técnica de una válvula concentra los parámetros que determinan su idoneidad y su costo de ciclo de vida: rating de presión–temperatura, material, conexión, tamaño, caudal (Cv/Kv) y tipo/estado de actuador. Seleccionar y gestionar stock sin cerrar estos campos conduce a compras subóptimas, devoluciones y paradas.

La Tabla 3 resume rangos de presión admisible por material, que orientan la segmentación ABC de inventarios y los márgenes de seguridad en reposición.

Tabla 3. Rangos de presión por material y nota de temperatura
| Material | Presión máxima típica | Notas de temperatura y uso |
|---|---|---|
| Latón | Hasta ~3,000 psi | Adecuado para agua, HVAC; no apto para agua potable sin especificación sin plomo; susceptible a deszincificación en medios ligeramente ácidos o alcalinos; costo intermedio.[^8] |
| Acero inoxidable | Hasta ~10,000 psi | Alta resistencia a corrosión; apto alimentario/farmacéutico; electropulido para superficies limpias; preferible en altas P/T y ambientes severos; mayor costo inicial.[^8] |
| Acero al carbono | Según clase/rating | Excelentes propiedades mecánicas y económicas cuando no se requiere alta resistencia a corrosión; propenso a oxidación sin protección; típico en hidráulica y planta química.[^8] |
| PVC | Limitado (no alta P) | Resistente a corrosión y químicos; no apto para alta temperatura (deforma >60°C); perderá integridad a bajas T; útil en agua y químicos suaves; instalación económica.[^8] |

Las clases de presión y su variación con temperatura gobernan la selección y el marcado. En el sistema ANSI/ASME, la Clase 150 soporta alrededor de 285 psi a 38°C, pero el límite admissible cae al subir la temperatura; ASME B16.34 define la matriz P–T por clase y material. En el sistema DIN/EN, PN indica presión nominal en bar a temperatura de referencia (típicamente entre −10°C y 120°C). La Tabla 4 contrasta ambos enfoques.[^1]

Tabla 4. Clases ANSI vs PN: significado y ejemplos
| Sistema | Denominación | Ejemplo de rating | Enfoque normativo y备注 |
|---|---|---|---|
| ANSI/ASME | Clase 150/300/600/900/1500/2500 | Clase 150 ≈ 285 psi a 38°C; el allowable disminuye al aumentar T | Basado en ASME B16.34 (P–T) y B16.5 (bridas); uso global en petróleo, petroquímica, energía.[^1] |
| DIN/EN | PN10/16/25/40/63/100 | PN indica presión nominal en bar a rango de T de referencia | Medición métrica, bridas según EN 1092; dominancia en Europa; valores basados en rango térmico de referencia.[^1] |

Además de la presión, el tamaño nominal (NPS/DN), la conexión final (roscado, bridado, soldable a tope/encaje, wafer/lug), y el caudal (Cv/Kv) impactan en pérdidas y control de proceso. La Tabla 5 ofrece una matriz de selección por tipo de conexión.

Tabla 5. Matriz de selección de conexiones finales
| Tipo de conexión | Uso preferente | Ventajas | Limitaciones | Normas asociadas |
|---|---|---|---|---|
| Roscado | Instrumentación, small bore | Costo bajo, montaje rápido | Riesgo de fuga en altas P/T; limitado en DN | ASME B16.34 (dimensiones relevantes) |
| Bridado | Procesos generales | Montaje confiable, mantenimiento fácil | Mayor costo y espacio | ASME B16.5 (caras y bridas)[^6] |
| Soldable a tope | Altas P/T | Integridad mecánica | Requiere soldadura calificada | ASME B16.34 (P–T)[^6] |
| Soldable de encaje | Small bore | Menos soldadura | Limitado en materiales | ASME B16.34 (diseño) |
| Wafer/Lug | Instalación compacta | Ahorro de espacio | Dependiente de clase y proveedor | API 609 (mariposa)[^4] |

Implicación para inventarios: estandarizar conexiones por circuito y clase reduce la variedad de SKUs y evita rupturas por incompatibilidad entre bridas, clases y normas.

---

## Normativas y estándares aplicables (ANSI/ASME, API, ISO, DIN)

El ecosistema normativo asegura compatibilidad, seguridad y capacidad de auditoría. ASME B16.34 fija ratings P–T para cuerpos de válvulas; ASME B16.5 y B16.10 cubren bridas y dimensiones cara‑a‑cara. API 6D rige válvulas de tubería (bola, retención, compuerta, macho); API 598 define inspección y pruebas; API 527 establece hermeticidad de asientos en válvulas de alivio; API 607 y API 6FA/6FC cubren pruebas de fuego para válvulas de cuarto de vuelta y diseños específicos. ISO 14313 es equivalente a API 6D; ISO 10434 se alinea con compuerta de acero. En la UE, la marca CE certifica conformidad con directivas de seguridad y presión. Sistemas de gestión de calidad certificados por ISO 9001 sostienen consistencia de proceso y documentación.[^4][^6][^1][^7]

La Tabla 6 mapea normas por tipo de válvula y alcance.

Tabla 6. Mapa de normas por válvula y alcance
| Norma | Tipo de válvula | Alcance principal |
|---|---|---|
| ASME B16.34 | Válvulas metálicas | Ratings P–T de cuerpos, materiales, pruebas de presión.[^6] |
| ASME B16.5 | Bridas | Dimensiones de bridas y caras.[^6] |
| ASME B16.10 | Face‑to‑face | Longitudes cara‑a‑cara.[^6] |
| API 6D / ISO 14313 | Bola, retención, compuerta, macho en tuberías | Diseño, fabricación, pruebas, documentación para líneas.[^4] |
| API 598 | Compuerta, globo, macho, bola, retención, mariposa | Inspección y pruebas (hidrostática, neumática, funcionales).[^4] |
| API 527 | Válvulas de alivio | Hermeticidad de asiento.[^4] |
| API 607 / 6FA / 6FC | Válvulas con asiento blando; pruebas de fuego | Ensayos y evaluación bajo fuego.[^4] |
| API 609 | Mariposa | Diseño, materiales, inspecciones y pruebas para doble bridado, lug y wafer.[^4] |
| CE (UE) | Válvulas sujetas a directivas | Seguridad mecánica y equipos a presión; acceso a mercado UE.[^7] |
| ISO 9001 | Sistemas de gestión | Gestión de calidad y mejora continua.[^7] |
| ISO 4401 (referencial hidráulica) | Válvulas hidráulicas | Interfaces de montaje para intercambiabilidad.[^9] |

### API y pruebas de fuego/hermeticidad

Las válvulas de alivio deben cumplir hermeticidad de asiento (API 527) y, cuando se ubiquen en áreas con riesgo de incendio, demostrar resistencia al fuego (API 607/6FA/6FC). Para válvulas de tubería, API 6D integra diseño, fabricación y pruebas, con documentación exigible al fabricante. Estas exigencias afectan stock y reposición: en ambientes con potencial de fuego, la selección de válvulas con pruebas de fuego certificadas es obligatoria y acota la sustitución por equivalentes no certificados.[^4]

### ASME/ANSI y DIN/EN

ASME B16.34 es la columna vertebral de ratings P–T y materiales, y se complementa con B16.5 (bridas) y B16.10 (caras). En entornos métricos, las bridas y clases PN (EN 1092) guían la selección. La correcta conversión Clase↔PN exige considerar material y temperatura, evitando extrapolaciones simples. La Tabla 7 esquematiza esta relación con la salvedad de que los valores dependen de la temperatura específica.

Tabla 7. Conversión de referencia Clase↔PN (orientativa)
| Material/temperatura de referencia | Clase ANSI | PN orientativo (EN) | Comentario |
|---|---|---|---|
| Acero al carbono (≈38°C) | 150 | PN 20 | Basado en tabla de ratings; varía con T.[^1] |
| Acero al carbono (≈38°C) | 300 | PN 50 | Conversión aproximada.[^1] |
| Acero al carbono (≈38°C) | 600 | PN 100 | — |
| Aceros inoxidables (≈38°C) | 150/300/600 | PN 16/40/63 | Confirmar por material y T según B16.34/EN.[^1] |

Nota de gestión: registrar siempre la condición de temperatura de diseño para evitar errores en reposición cross‑standard.

---

## Gestión de inventario de válvulas y repuestos

Una gestión de inventario eficaz debe traducir atributos técnicos en un identificador único (SKU) y en una estructura de datos que permita min/max dinámicos, sustituciones seguras y trazabilidad interna. El código de unidad de mantenimiento de stock (SKU) es un identificador alfanumérico interno de 8–12 caracteres que distingue cada variante y habilita recuentos cíclicos y picking de precisión. A diferencia del UPC, el SKU es específico de la empresa y debe reflejar atributos del producto (tipo, tamaño, clase, material, conexión, actuador), no códigos externos.[^14]

La Tabla 8 propone un esquema de codificación SKU orientado a válvulas.

Tabla 8. Esquema sugerido de codificación SKU
| Posición | Atributo | Valores ejemplo | Regla de negocio |
|---|---|---|---|
| 1–2 | Familia | GV (globo), GT (compuerta), BL (bola), BF (mariposa), CH (check), DV (diafragma), ND (aguja), PR (presión), FC (caudal), DR (direccional) | Estándar por familia |
| 3–4 | Tamaño | DN/NPS en dos dígitos (20, 32, 50) o representación interna | Normalizar unidades |
| 5–6 | Clase/PN | 16 (PN16), 150 (Cl150), 300 (Cl300), 600 (Cl600) | Evitarmezcla de sistemas |
| 7–8 | Material | SS (inox), CS (carbon steel), BR (latón), PVC (PVC) | Unívoco y legible |
| 9 | Conexión | T (rosca), F (brida), B (butt weld), S (socket), W (wafer), L (lug) | Patrón único |
| 10 | Actuador | M (manual), P (neumático), E (eléctrico), H (hidráulico), S (solenoide), X (sin actuador) | Consistencia |
| 11–12 | Opciones | LT (baja temp), HF (asiento duro), FW (fire‑safe), EG (electropulido) | Sufijos controlados |

Ejemplo: BL‑50‑300‑SS‑F‑M‑FW. Su lectura inmediata reduce errores de picking y facilita sustituciones bajo criterios técnicos.

Para vincular stock crítico con criticidad de proceso, la Tabla 9 recomienda parámetros min/max y sustituciones.

Tabla 9. Política min/max y sustituciones recomendadas
| Criticidad (-planta) | Cobertura objetivo | Lead time (LT) | Min | Max | Sustitución | Notas |
|---|---|---|---|---|---|---|
| Alta (línea crítica) | 2× LT | <4 sem | 2× LT | 4× LT | Clase/material equivalente (misma norma), validado por ingeniería | Mantener lote de calor y PMI en recepción |
| Media | 1× LT | 4–8 sem | 1× LT | 2× LT | Alternativa por familias compatibles (p. ej., mariposa ↔ bola en servicios de agua) | Requiere ficha técnica |
| Baja | 0.5× LT | >8 sem | 0.5× LT | 1× LT | Alternativa genérica | Revisión semestral |

### Modelado de atributos y datos maestros

El catálogo debe incluir: tipo, tamaño (NPS/DN), clase o PN, material, conexión, rating P–T, Cv/Kv, actuador (tipo, voltaje), norma aplicable, certificados, número de serie y lote/heat number. Esta estructura soporta filtros avanzados, sustituciones y compras estandarizadas.[^14]

### Almacenamiento y manejo

Estandarizar ubicaciones por familias y clases, segregar por material (acero al carbono vs inoxidable), y asegurar condiciones ambientales (control de humedad, protección contra corrosión) y procedimientos LOTO durante manipulación. Esto preserva integridad superficial, roscas y recubrimientos y reduce daños en tránsito interno.

---

## Trazabilidad, certificaciones y control de calidad

La trazabilidad end‑to‑end inicia en el material base: cada componente (cuerpos, discos, vástagos, resortes, tapones) debe ser trazable a su lote de fundición o forja (heat number), con informes de ensayo de material (MTR) y, cuando aplique, PMI para confirmar grado (p. ej., SS316L). En recepción, la verificación documental (MTR, NDT, pruebas de presión) y el marcado interno de lote/serie consolidan la cadena de custodia.[^11][^6]

La Tabla 10 organiza la documentación por etapa y阀类型.

Tabla 10. Checklist documental de trazabilidad
| Etapa | Documentos clave | Válvulas típicas |
|---|---|---|
| Recepción | MTR/MTC (química y mecánica), PMI, NDT (MT/PT/UT/RT según componente), certificado de pruebas de presión | Todas |
| Fabricación | Registros de soldadura (WPS/PQR), reportes NDT post‑soldadura, tratamiento térmico, dureza final | Compuerta, globo, bola, mariposa |
| Ensayos | Pruebas hidrostáticas/neumáticas,API 598, hermeticidad de asiento, funcional (apertura/cierre) | Todas |
| Emisión | Certificado de conformidad, números de serie y heat numbers transferidos, liste de empaque | Todas |

Los ensayos funcionales y de presión son obligatorios en la mayoría de válvulas metálicas. La Tabla 11 resume valores de prueba típicos referenciados en prácticas de inspección y debe adaptarse a la especificación de cada válvula y norma aplicable (API 598, ASME B16.34).

Tabla 11. Pruebas de presión y funcionales (valores típicos)
| Prueba | Medio | Valor típico | Propósito |
|---|---|---|---|
| Cierre de baja presión del asiento | Aire | 0.6 MPa | Detectar fugas por asiento en baja carga[^6] |
| Respaldo asiento (hidrostática) | Agua | 5.7 MPa | Verificar integridad del asiento trasero[^6] |
| Cierre de alta presión del asiento | Agua | 5.7 MPa | Asegurar estanqueidad bajo alta presión[^6] |
| Prueba de carcasa | Agua | 7.8 MPa | Verificar resistencia del cuerpo[^6] |
| Operación/torque | — | Especificación del fabricante | Confirmar suavidad de operación[^6] |

En contextos de seguridad, válvulas con asientos blandos deben ensayarse contra fuego (API 607) cuando formen parte de sistemas críticos; las válvulas de alivio deben cumplir API 527 para hermeticidad de asiento.[^4] Un QMS certificado según ISO 9001, la marca CE (cuando aplique) y, en contextos de seguridad funcional, la evaluación SIL, consolidan el cumplimiento y la consistencia documental.[^7][^9]

### Heat numbers y MTR

El heat number estampado en el material permite rastrear un lote de producción y vincula la materia prima con el producto final. En accesorios y válvulas, se exige trazabilidad por componente: cuerpos, internos (bola, disco), vástagos, resortes y tapones deben tener identificación única con registros asociados (MTR/NDT), posibilitando aislamiento de lotes en caso de no conformidades y gestión de recall eficiente.[^11]

### Ensayos, NDT y PMI

Además de las pruebas de presión, los NDT (VT, MT, PT, UT, RT) verifican integridad superficial e interna en fundición, forja y soldaduras. El PMI (p. ej., SS316L) confirma el grado y evita sustituciones indebidas. La Tabla 12 vincula componente–NDT–criterio de aceptación.

Tabla 12. Matriz de NDT por componente
| Componente | NDT | Criterio de aceptación | Observaciones |
|---|---|---|---|
| Cuerpo fundido/forjado | VT, UT/RT | Sin grietas ni inclusiones significativas | RT/UT según criticidad |
| Soldaduras de asiento | MT/PT | Sin discontinuidades abiertas | Post‑soldadura y final |
| Vástagos y discos | VT, MT/PT | Superficie libre de grietas | Endurecimiento superficial según diseño |
| Resortes | VT, pruebas mecánicas | Dureza y elasticidad conforme | Reemplazo por fatiga |
| Bridas/roscas | VT, galgas | Dimensiones y roscas OK | Evitar daños en manipulación |

---

## Gestión de garantías, vida útil y mantenimiento

La confiabilidad de válvulas hidráulicas aumenta con mantenimiento preventivo y control de temperatura del aceite. Mantener el fluido en 40–60°C prolonga vida de sellos y reduce oxidación; por encima de 70–80°C, el envejecimiento se acelera drásticamente. La selección de fluido, evitar mezclas de bases/aditivos, la limpieza en desmontajes y el cumplimiento de pares y secuencias de apriete son prácticas esenciales. La calibración periódica de válvulas de alivio y la vigilancia de ciclos anormales (presión, ruido, fugas) previenen fallas catastróficas y costosas reparaciones.[^13]

Criterios de reemplazo incluyen: aumento de fuga interna/externa, drift de presión, vibración/ruido anómalo, torque elevado, temperatura de operación persistentemente alta y degradación de sellos. Al reemplazar, validar compatibilidad de materiales y ratings P–T para evitar fallas tempranas.

Tabla 13. Checklist de mantenimiento preventivo
| Frecuencia | Tareas | Criterios de aceptación | Referencias |
|---|---|---|---|
| Diario | Inspección visual de fugas/ruidos; nivel/temperatura de aceite | Sin fugas; T en 40–60°C | Buenas prácticas hidráulicas[^13] |
| Semanal | Chequeo de filtros; purga de aire; ajuste de presiones | Diferencial de filtro OK; presión estable | Fabricante |
| Mensual | Operación de válvulas on/off; calibración alivio (si aplica) | Ciclos suaves; setpoint conforme | — |
| Trimestral | Muestreo de aceite; análisis de contaminación | ISO código aceptable | — |
| Semestral | Limpieza interna; revisión de sellos; PMI selectivo | Sin desgaste crítico; composición OK | — |
| Anual | Ensayo funcional completo; NDT selectivo en críticos | Resultados conforme a especificación | API 598[^4] |

---

## Repuestos y compatibilidad (OEM vs aftermarket)

En válvulas hidráulicas y monobloques, la gestión de repuestos se centra en kits de sellos (juntas tóricas, sellos labiales), cartuchos, vástagos, discos/asientos y resortes. La compatibilidad depende de plano de montaje (ISO 4401 en válvulas hidráulicas), materiales de sello (NBR/FKM/PTFE), tolerancias de asiento y, en válvulas de proceso, de cara‑a‑cara y bridas según ASME B16.10/B16.5. Los programas de remanufactura y retrofit pueden extender la vida útil de equipos legacy con evaluación de seguridad y pruebas funcionales post‑instalación.[^9][^6][^12]

Tabla 14. Compatibilidad de repuestos críticos
| Repuesto | Especificaciones clave | Compatibilidad | Notas de instalación |
|---|---|---|---|
| Sellos (O‑rings, labiales) | Material (NBR/FKM/PTFE), dureza, medidas | Depende de diseño del cuerpo/carrete | Usar herramientas lisas; evitar rayados; lubricación compatible[^13] |
| Cartuchos (dosificadores) | Caudal nominal, rango de presión, orificio | Reemplazo drop‑in según plano ISO 4401 | Verificar régimen de presión y cleanliness[^9] |
| Vástagos/discos/asientos | Material, endurecimiento, rugosidad | Según norma del cuerpo (B16.34) | Ajustar torques; verificar asientos |
| Resortes | Material, longitud, tasa | Específico de modelo | Reemplazar en overhauls |
| Kits de reparación monoblock | Tipología de válvula (4/2, 3/3, etc.) | Compatible por fabricante/familia | Ensayo de presión post‑montaje[^12] |

Políticas de equivalencia: un repuesto es equivalente si cumple material, rating P–T, dimensiones de interfaz, torque y desempeño probado. La sustitución debe validarse por ingeniería y quedar documentada en el expediente del equipo.

---

## Categorización por aplicaciones industriales

La segmentación por industria guía la selección técnica y el stock crítico. En oil & gas y offshore, dominan válvulas direccionales y manifolds para control de actuadores y sistemas de elevación/amarre; las válvulas deben soportar ambientes severos y, a menudo, certificaciones específicas de ubicación peligrosa. En alimentos y farmacéutica, la prioridad es higiene y resistencia a corrosión (diafragma, mariposa, bola con electropulido). En agua y utilities, compuerta, globo y retención son esenciales por su baja caída de presión y robustez; en marino, las aplicaciones de agua de mar y lastre exigen materiales y recubrimientos apropiados.[^16][^17][^10][^3]

Tabla 15. Matriz sector ↔ tipo de válvula y razones
| Sector | Tipos preferentes | Razones técnicas |
|---|---|---|
| Oil & Gas / Offshore | Direccionales, válvulas modulares/proporcionales; manifolds | Control fiable de actuadores; ambientes severos; certificaciones hazardous location[^16] |
| Alimentario/Farmacéutico | Diafragma, mariposa, bola | Higiene, limpieza CIP/SIP, resistencia a corrosión; electropulido cuando aplica[^17] |
| Agua/Utilities | Compuerta, globo, retención | Baja caída de presión, robustez, disponibilidad; bridas ASME/DIN según región[^17] |
| Químico/Petroquímico | Bola, compuerta, globo | Altas P/T, materiales resistentes, automatización; pruebas API cuando aplica[^17] |
| Marino | Mariposa, bola, retención | Diseño compacto, resistencia a agua de mar, peso contenido; mantenimiento inspeccionable[^10] |

Implicación de stock: mantener inventarios segregados por sector y normas dominantes (p. ej., ASME en Américas/OG; EN/DIN en Europa) para evitar cross‑fitting y errores de instalación.

---

## Conclusiones y recomendaciones operativas

- Especificación y compras. Exigir, en la ficha de compra, elrating P–T (ASME B16.34 o PN), material y conexión, Cv/Kv, actuador, normas aplicables (incluida prueba de fuego si aplica), y el paquete documental (MTR, NDT, pruebas de presión, PMI). Esto elimina ambigüedades y facilita la verificación en recepción.[^1][^6][^4]
- Inventarios y SKUs. Adoptar el esquema de atributos de la Tabla 8 y política min/max de la Tabla 9. Establecer equivalencias técnico‑normativas para sustituciones (ej., válvulas wafer/lug según API 609) con validación de ingeniería.[^14][^4]
- Trazabilidad. Institucionalizar la captura de heat numbers por componente, el PMI y los registros NDT/presión, vinculándolos al número de serie de la válvula. Esto habilita recalls selectivos y evita propagación de lotes defectuosos.[^11][^6]
- Calidad y pruebas. Implementar el checklist de pruebas (Tabla 11) por tipo/norma, y asegurar que proveedores clave cuenten con ISO 9001 y, cuando aplique, CE/SIL. Reducir variabilidad con plantillas de aceptación en recibo.[^7][^6][^9]
- Mantenimiento y vida útil. Establecer el programa de mantenimiento de la Tabla 13; controlar temperatura del aceite y calidad de filtrado; calibrar alivios con periodicidad definida; reemplazar sellos de forma preventiva.[^13]
- Roadmap. Crear un diccionario de datos maestro de válvulas y repuestos; codificar SKUs y ubicaciones; automatizar la verificación documental en recepción (registro de heat numbers y MTR); y programar auditorías trimestrales a proveedores con muestreo de PMI/NDT.

### Próximos pasos y plan de implementación

1) Diccionario de datos maestro (60–90 días). Definir atributos obligatorios y opcionales por familia, normalizar unidades y establecer catálogos de materiales, clases PN/Clase, actuadores y conexiones. Integrar al ERP/WMS.

2) SKUs y ubicaciones (30–45 días). Implantar el esquema de la Tabla 8, configurar reglas de unicidad y sufijos de opciones (LT, HF, FW, EG). Reetiquetar stock existente y zonificar almacén.

3) Procedimientos de trazabilidad y control de calidad (30 días). Establecer flujo de MTR/NDT/PMI en recepción, registro de heat numbers y pruebas funcionales mínimas (Tablas 10–12). Capacitar inspecciones.

4) Programa de mantenimiento y KPIs (continuo). Implementar el checklist de la Tabla 13; definir métricas: OTIF de entrega interna, % exactitud de inventario, tasa de fugas y retrabajos, cumplimiento de certificaciones, MTBF de válvulas críticas.

Limitaciones y brechas de información: este informe no incluye tablas completas P–T por Clase/material (referidas a ASME B16.34), ni datos Cv/Kv por tamaño/tipo más allá de conceptos; tampoco periodos de garantía estándar por tipo, ni un mapeo oficial ISO 4401 con numeración específica de planos y taladros. La conversión Clase↔PN exacta depende de material y temperatura y debe validarse con catálogos de fabricante y normas.

---

## Anexos operativos

Los siguientes formatos están listos para adaptación e implantación inmediata en planta y almacén.

Tabla A1. Plantilla de ficha técnica de válvula
| Campo | Contenido |
|---|---|
| Identificación | Tipo, modelo, fabricante |
| Tamaño | NPS/DN |
| Rating P–T | Clase/PN, temperatura máxima admissible |
| Materiales | Cuerpo, internos, sellos (NBR/FKM/PTFE) |
| Conexión | Roscado/brida/soldadura/wafer/lug |
| Caudal | Cv/Kv (si aplica) |
| Actuador | Manual/neumático/eléctrico/hidráulico; voltaje |
| Normas aplicables | ASME B16.34/B16.5/B16.10; API 6D/598/527/607; CE/ISO 9001/SIL (si aplica) |
| Pruebas | Hidrostática/neumática/funcional (valores y fecha) |
| Documentación | MTR, NDT, PMI, certificados de prueba |
| Trazabilidad | Heat number por componente, número de serie |
| Notas | Opciones (fire‑safe, electropulido), ambiente (ATEX, hazardous location) |

Tabla A2. Plantilla de checklist de inspección en recepción
| Ítem | Verificación | Conforme (Sí/No) | Observaciones |
|---|---|---|---|
| Documentos | MTR, NDT, PMI, certificados |  |  |
| Marcado | Heat numbers y número de serie legibles |  |  |
| Dimensiones | Longitudes cara‑a‑cara, bridas, roscas (según planos) |  |  |
| Acabados | Pintura/recubrimiento, corrosión |  |  |
| Pruebas | Cierre baja P, asiento alta P, carcasa |  |  |
| Actividad | Operación suave, indicadores, actuador |  |  |
| Etiquetado | Placa de identificación, flecha de flujo |  |  |

Tabla A3. Modelo de código SKU y glosario de campos
| Campo | Descripción | Ejemplo |
|---|---|---|
| Familia | Tipo de válvula | BL (bola), GT (compuerta), DR (direccional) |
| Tamaño | DN/NPS | 50 |
| Clase/PN | Presión nominal | 300 (Cl300), PN40 |
| Material | Cuerpo/internos | SS (inox), CS (carbon steel), BR (latón), PVC |
| Conexión | Terminación | F (brida), T (rosca), B (butt weld), W (wafer) |
| Actuador | Accionamiento | M, P, E, H, S |
| Opciones | Sufijos | LT, HF, FW, EG |

---

## Referencias

[^1]: FCT Valve. Valve Pressure Ratings & Standards | ANSI, DIN, API Guide. https://www.fctvalve.com/library/valve-pressure-ratings-ansi-din-api
[^2]: Unified Alloys. Valves 101: Valve Types, Sizes, Standards & More. https://www.unifiedalloys.com/blog/valves-101
[^3]: Poocca. Classification and function of hydraulic valves. https://www.poocca.com/news/classification-and-function-of-hydraulic-contr-50117085.html
[^4]: Engineering ToolBox. API - Valve Standards. https://www.engineeringtoolbox.com/api-valve-standards-d_378.html
[^5]: GlobalSpec. Hydraulic Valves Selection Guide: Types, Features, Applications. https://www.globalspec.com/learnmore/flow_control_flow_transfer/valves/hydraulic_valves
[^6]: Pro QC. Valve Inspection: Quality Control Methods & Checklist. https://proqc.com/blog/valve-inspection-quality-control-method-checklist/
[^7]: Welco Valve. International Trade Compliance: Hydraulic Control Valve Certifications. https://www.welco-valve.com/blog/international-trade-compliance-hydraulic-control-valve-certificat/
[^8]: FS Welsford Co. PVC, Brass, Stainless or Carbon Steel? https://www.fswelsford.com/blog-and-articles/pvc-brass-stainless-or-carbon-steel
[^9]: Rekith Hydraulics. How to Evaluate the Quality of Hydraulic Valves? 4 International Certifications. https://www.rekithhydraulics.com/quality-of-hydraulic-valves/
[^10]: Dante Valve. 10 Types of Valves Used in Ship Building and Maintenance. https://dantevalve.com/blog/valves-ship-building-maintenance/
[^11]: Brennan. Importance of Traceability in Industrial Products. https://blog.brennaninc.com/importance-of-traceability-industrial-products
[^12]: Continental Hydraulics. Oil and Gas. https://continentalhydraulics.com/applications/oil-and-gas/
[^13]: Target Hydraulics. Hydraulic Valve Repair and Maintenance Guide. https://www.target-hydraulics.com/hydraulic-valve-repair-and-maintenance-guide/
[^14]: Logiwa. Manage Inventory with SKU. https://www.logiwa.com/blog/manage-inventory-with-sku
[^15]: Thomasnet. 39 Different Types of Valves. https://www.thomasnet.com/articles/pumps-valves-accessories/types-of-valves/
[^16]: Asimer Group. Types of industrial valves and their applications. https://www.asimergroup.com/en/types-of-industrial-valves-and-their-applications/
[^17]: Engineering Library. Valves | DOE Handbook. https://engineeringlibrary.org/reference/valves-doe-handbook
[^18]: DTA. Different types of hydraulic valves. https://dta.eu/hydraulics/hydraulic-valves

--- 

Nota sobre brechas de información: los datos cuantitativos completos de rating P–T por Clase/material (ASME B16.34), valores de Cv/Kv por tipo/tamaño, periodos de garantía por familia y un mapeo oficial de ISO 4401 a patrones de montaje específicos no se incluyen en las fuentes referenciadas y deben completarse con catálogos del fabricante y normas completas antes de decisiones de compra o reposición críticas.