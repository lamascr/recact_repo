/**
 * Utilidades avanzadas para el sistema de sincronización offline
 * 
 * Incluye:
 * - Compresión de datos
 * - Serialización optimizada
 * - Deduplicación de operaciones
 * - Validación de integridad
 * - Optimización de queries
 */

import { Binary Serialization } from '@/utils/binarySerialization';

// ====================
// COMPRESIÓN DE DATOS
// ====================

export class DataCompressor {
  private static readonly COMPRESSION_THRESHOLD = 1024; // 1KB
  
  /**
   * Comprimir datos para transmisión
   */
  static async compress(data: any): Promise<{ compressed: Uint8Array; originalSize: number; method: string }> {
    const serialized = JSON.stringify(data);
    const originalSize = serialized.length;
    
    // Para datos pequeños, no comprimir
    if (originalSize < this.COMPRESSION_THRESHOLD) {
      return {
        compressed: new TextEncoder().encode(serialized),
        originalSize,
        method: 'none'
      };
    }
    
    try {
      // Usar CompressionStream si está disponible
      if ('CompressionStream' in globalThis) {
        const compressed = await this.compressWithStream(serialized, 'gzip');
        return {
          compressed,
          originalSize,
          method: 'gzip'
        };
      }
      
      // Fallback: compresión simple
      const compressed = this.simpleCompress(serialized);
      return {
        compressed,
        originalSize,
        method: 'simple'
      };
    } catch (error) {
      console.warn('Error en compresión, enviando sin comprimir:', error);
      return {
        compressed: new TextEncoder().encode(serialized),
        originalSize,
        method: 'none'
      };
    }
  }
  
  /**
   * Descomprimir datos recibidos
   */
  static async decompress(compressed: Uint8Array, method: string): Promise<any> {
    try {
      switch (method) {
        case 'gzip':
          if ('DecompressionStream' in globalThis) {
            return await this.decompressWithStream(compressed, 'gzip');
          }
          break;
          
        case 'simple':
          return JSON.parse(this.simpleDecompress(compressed));
          
        case 'none':
        default:
          return JSON.parse(new TextDecoder().decode(compressed));
      }
    } catch (error) {
      console.error('Error descomprimiendo datos:', error);
      throw new Error('Datos corruptos o formato no soportado');
    }
  }
  
  private static async compressWithStream(data: string, algorithm: string): Promise<Uint8Array> {
    const stream = new (globalThis as any).CompressionStream(algorithm);
    const writer = stream.writable.getWriter();
    await writer.write(new TextEncoder().encode(data));
    await writer.close();
    
    const chunks: Uint8Array[] = [];
    const reader = stream.readable.getReader();
    
    while (true) {
      const { done, value } = await reader.read();
      if (done) break;
      chunks.push(value);
    }
    
    // Concatenar chunks
    const totalLength = chunks.reduce((sum, chunk) => sum + chunk.length, 0);
    const result = new Uint8Array(totalLength);
    let offset = 0;
    
    for (const chunk of chunks) {
      result.set(chunk, offset);
      offset += chunk.length;
    }
    
    return result;
  }
  
  private static async decompressWithStream(compressed: Uint8Array, algorithm: string): Promise<any> {
    const stream = new (globalThis as any).DecompressionStream(algorithm);
    const writer = stream.writable.getWriter();
    await writer.write(compressed);
    await writer.close();
    
    const chunks: Uint8Array[] = [];
    const reader = stream.readable.getReader();
    
    while (true) {
      const { done, value } = await reader.read();
      if (done) break;
      chunks.push(value);
    }
    
    // Concatenar y decodificar
    const totalLength = chunks.reduce((sum, chunk) => sum + chunk.length, 0);
    const result = new Uint8Array(totalLength);
    let offset = 0;
    
    for (const chunk of chunks) {
      result.set(chunk, offset);
      offset += chunk.length;
    }
    
    return JSON.parse(new TextDecoder().decode(result));
  }
  
  private static simpleCompress(data: string): Uint8Array {
    // Compresión simple usando RLE (Run-Length Encoding)
    const encoded = [];
    let count = 1;
    let current = data[0];
    
    for (let i = 1; i < data.length; i++) {
      if (data[i] === current && count < 255) {
        count++;
      } else {
        encoded.push(count, current.charCodeAt(0));
        current = data[i];
        count = 1;
      }
    }
    encoded.push(count, current.charCodeAt(0));
    
    return new Uint8Array(encoded);
  }
  
  private static simpleDecompress(compressed: Uint8Array): string {
    const decoded = [];
    
    for (let i = 0; i < compressed.length; i += 2) {
      const count = compressed[i];
      const char = String.fromCharCode(compressed[i + 1]);
      decoded.push(char.repeat(count));
    }
    
    return decoded.join('');
  }
  
  /**
   * Calcular ratio de compresión
   */
  static getCompressionRatio(originalSize: number, compressedSize: number): number {
    if (originalSize === 0) return 0;
    return ((originalSize - compressedSize) / originalSize) * 100;
  }
}

// ====================
// DEDUPLICACIÓN DE OPERACIONES
// ====================

export class OperationDeduplicator {
  private static seenOperations = new Set<string>();
  private static readonly MAX_CACHE_SIZE = 1000;
  
  /**
   * Generar hash único para operación
   */
  static generateOperationHash(operation: any): string {
    const key = `${operation.table}:${operation.operation}:${operation.record_id}:${JSON.stringify(operation.data)}`;
    return this.simpleHash(key);
  }
  
  /**
   * Verificar si operación ya fue procesada
   */
  static isDuplicate(operation: any): boolean {
    const hash = this.generateOperationHash(operation);
    return this.seenOperations.has(hash);
  }
  
  /**
   * Marcar operación como procesada
   */
  static markAsProcessed(operation: any): void {
    const hash = this.generateOperationHash(operation);
    
    // Limpiar cache si está muy grande
    if (this.seenOperations.size >= this.MAX_CACHE_SIZE) {
      const operations = Array.from(this.seenOperations);
      operations.slice(0, operations.length - this.MAX_CACHE_SIZE / 2).forEach(op => {
        this.seenOperations.delete(op);
      });
    }
    
    this.seenOperations.add(hash);
  }
  
  /**
   * Limpiar cache de operaciones
   */
  static clearCache(): void {
    this.seenOperations.clear();
  }
  
  private static simpleHash(str: string): string {
    let hash = 0;
    for (let i = 0; i < str.length; i++) {
      const char = str.charCodeAt(i);
      hash = ((hash << 5) - hash) + char;
      hash = hash & hash; // Convertir a 32bit integer
    }
    return Math.abs(hash).toString(36);
  }
}

// ====================
// VALIDACIÓN DE INTEGRIDAD
// ====================

export class DataIntegrityValidator {
  /**
   * Validar esquema de datos
   */
  static validateSchema(data: any, schema: any): { isValid: boolean; errors: string[] } {
    const errors: string[] = [];
    
    // Validar campos requeridos
    if (schema.required) {
      for (const field of schema.required) {
        if (!(field in data) || data[field] === null || data[field] === undefined) {
          errors.push(`Campo requerido faltante: ${field}`);
        }
      }
    }
    
    // Validar tipos
    if (schema.types) {
      for (const [field, expectedType] of Object.entries(schema.types)) {
        if (field in data && data[field] !== null && data[field] !== undefined) {
          const actualType = Array.isArray(data[field]) ? 'array' : typeof data[field];
          if (actualType !== expectedType) {
            errors.push(`Tipo incorrecto para ${field}: esperado ${expectedType}, recibido ${actualType}`);
          }
        }
      }
    }
    
    // Validar rangos
    if (schema.ranges) {
      for (const [field, range] of Object.entries(schema.ranges)) {
        if (field in data && data[field] !== null) {
          const value = data[field];
          if (typeof value === 'number') {
            if (range.min !== undefined && value < range.min) {
              errors.push(`Valor de ${field} menor que mínimo: ${value} < ${range.min}`);
            }
            if (range.max !== undefined && value > range.max) {
              errors.push(`Valor de ${field} mayor que máximo: ${value} > ${range.max}`);
            }
          }
        }
      }
    }
    
    return {
      isValid: errors.length === 0,
      errors
    };
  }
  
  /**
   * Calcular checksum para validar integridad
   */
  static calculateChecksum(data: any): string {
    const serialized = JSON.stringify(data, Object.keys(data).sort());
    return this.simpleHash(serialized);
  }
  
  /**
   * Verificar integridad de datos
   */
  static verifyIntegrity(data: any, expectedChecksum: string): boolean {
    const actualChecksum = this.calculateChecksum(data);
    return actualChecksum === expectedChecksum;
  }
  
  private static simpleHash(str: string): string {
    let hash = 0;
    for (let i = 0; i < str.length; i++) {
      const char = str.charCodeAt(i);
      hash = ((hash << 5) - hash) + char;
      hash = hash & hash; // Convertir a 32bit integer
    }
    return Math.abs(hash).toString(16);
  }
}

// ====================
// OPTIMIZACIÓN DE QUERIES
// ====================

export class QueryOptimizer {
  /**
   * Optimizar query para sincronización incremental
   */
  static optimizeIncrementalQuery(baseQuery: string, lastSync: Date, options?: any): string {
    const timestamp = lastSync.toISOString();
    const conditions = [`updated_at > '${timestamp}'`];
    
    // Agregar filtros adicionales
    if (options?.deleted) {
      conditions.push('deleted = false');
    }
    
    if (options?.limit) {
      conditions.push(`limit ${options.limit}`);
    }
    
    // Combinar con query base
    const whereClause = conditions.join(' AND ');
    
    if (baseQuery.includes('WHERE')) {
      return baseQuery.replace(/WHERE\s+([^;]+)/, `WHERE $1 AND ${whereClause}`);
    } else {
      return `${baseQuery} WHERE ${whereClause}`;
    }
  }
  
  /**
   * Optimizar query para paginación
   */
  static optimizePaginatedQuery(baseQuery: string, page: number, pageSize: number): string {
    const offset = (page - 1) * pageSize;
    return `${baseQuery} LIMIT ${pageSize} OFFSET ${offset}`;
  }
  
  /**
   * Construir query de búsqueda optimizada
   */
  static buildSearchQuery(table: string, searchTerm: string, fields: string[]): string {
    const searchConditions = fields
      .map(field => `${field} ILIKE '%${searchTerm.replace(/'/g, "''")}%'`)
      .join(' OR ');
    
    return `SELECT * FROM ${table} WHERE ${searchConditions} ORDER BY updated_at DESC`;
  }
  
  /**
   * Optimizar batch operations
   */
  static optimizeBatchOperations(operations: any[]): any[][] {
    // Agrupar por tabla y tipo de operación
    const groups = new Map<string, any[]>();
    
    operations.forEach(op => {
      const key = `${op.table}:${op.operation}`;
      if (!groups.has(key)) {
        groups.set(key, []);
      }
      groups.get(key)!.push(op);
    });
    
    // Convertir a arrays de batches optimizados
    return Array.from(groups.values());
  }
}

// ====================
// UTILIDADES DE SERIALIZACIÓN
// ====================

export class SerializationUtils {
  /**
   * Serializar datos para almacenamiento offline
   */
  static serializeForOffline(data: any): Uint8Array {
    // Usar serialización binaria para datos grandes
    if (JSON.stringify(data).length > 1024) {
      return Binary Serialization.serialize(data);
    }
    
    // Usar JSON para datos pequeños
    return new TextEncoder().encode(JSON.stringify(data));
  }
  
  /**
   * Deserializar datos del almacenamiento offline
   */
  static deserializeFromOffline(serialized: Uint8Array): any {
    try {
      // Intentar deserialización binaria primero
      return Binary Serialization.deserialize(serialized);
    } catch (error) {
      // Fallback a JSON
      return JSON.parse(new TextDecoder().decode(serialized));
    }
  }
  
  /**
   * Detectar si datos están serializados binariamente
   */
  static isBinarySerialized(data: Uint8Array): boolean {
    return data.length > 0 && data[0] === 0x42; // 'B' en ASCII
  }
}

// ====================
// UTILIDADES DE PERFORMANCE
// ====================

export class PerformanceUtils {
  private static metrics: Map<string, number[]> = new Map();
  
  /**
   * Iniciar medición de performance
   */
  static startTimer(operation: string): string {
    const id = `${operation}-${Date.now()}-${Math.random()}`;
    const start = performance.now();
    
    if (!this.metrics.has(id)) {
      this.metrics.set(id, []);
    }
    this.metrics.get(id)!.push(start);
    
    return id;
  }
  
  /**
   * Finalizar medición de performance
   */
  static endTimer(id: string, operation?: string): number | null {
    const times = this.metrics.get(id);
    if (!times || times.length === 0) {
      return null;
    }
    
    const start = times[times.length - 1];
    const duration = performance.now() - start;
    
    // Limpiar
    this.metrics.delete(id);
    
    // Registrar métrica
    if (operation) {
      this.recordMetric(operation, duration);
    }
    
    return duration;
  }
  
  /**
   * Registrar métrica de performance
   */
  static recordMetric(operation: string, duration: number): void {
    if (!this.metrics.has(operation)) {
      this.metrics.set(operation, []);
    }
    
    const times = this.metrics.get(operation)!;
    times.push(duration);
    
    // Mantener solo las últimas 100 mediciones
    if (times.length > 100) {
      times.shift();
    }
  }
  
  /**
   * Obtener estadísticas de performance
   */
  static getPerformanceStats(operation: string): {
    average: number;
    min: number;
    max: number;
    count: number;
    p95: number;
  } {
    const times = this.metrics.get(operation) || [];
    
    if (times.length === 0) {
      return {
        average: 0,
        min: 0,
        max: 0,
        count: 0,
        p95: 0
      };
    }
    
    const sorted = [...times].sort((a, b) => a - b);
    const sum = times.reduce((a, b) => a + b, 0);
    const count = times.length;
    
    return {
      average: sum / count,
      min: sorted[0],
      max: sorted[sorted.length - 1],
      count,
      p95: sorted[Math.floor(count * 0.95)]
    };
  }
  
  /**
   * Limpiar todas las métricas
   */
  static clearMetrics(): void {
    this.metrics.clear();
  }
}

// ====================
// UTILIDADES DE RECUPERACIÓN
// ====================

export class RecoveryUtils {
  /**
   * Crear punto de recuperación
   */
  static createRecoveryPoint(data: any): string {
    const recoveryPoint = {
      timestamp: Date.now(),
      data,
      checksum: DataIntegrityValidator.calculateChecksum(data),
      version: '1.0'
    };
    
    return JSON.stringify(recoveryPoint);
  }
  
  /**
   * Restaurar desde punto de recuperación
   */
  static restoreFromRecoveryPoint(recoveryPointString: string): { success: boolean; data?: any; error?: string } {
    try {
      const recoveryPoint = JSON.parse(recoveryPointString);
      
      // Verificar integridad
      const isValid = DataIntegrityValidator.verifyIntegrity(
        recoveryPoint.data,
        recoveryPoint.checksum
      );
      
      if (!isValid) {
        return { success: false, error: 'Punto de recuperación corrupto' };
      }
      
      return { success: true, data: recoveryPoint.data };
    } catch (error) {
      return { success: false, error: 'Error procesando punto de recuperación' };
    }
  }
  
  /**
   * Auto-recuperación desde backup local
   */
  static async autoRecover(): Promise<{ success: boolean; recovered: number; errors: string[] }> {
    const errors: string[] = [];
    let recovered = 0;
    
    try {
      // Intentar recuperar desde IndexedDB
      const db = await this.openRecoveryDB();
      const transaction = db.transaction(['recovery_points'], 'readonly');
      const store = transaction.objectStore('recovery_points');
      
      const recoveryPoints = await store.getAll();
      
      for (const point of recoveryPoints) {
        try {
          const result = this.restoreFromRecoveryPoint(point.data);
          if (result.success) {
            recovered++;
          } else {
            errors.push(result.error || 'Error desconocido');
          }
        } catch (error) {
          errors.push(`Error restaurando punto ${point.id}: ${error}`);
        }
      }
      
    } catch (error) {
      errors.push(`Error abriendo base de datos de recuperación: ${error}`);
    }
    
    return { success: recovered > 0, recovered, errors };
  }
  
  private static openRecoveryDB(): Promise<IDBDatabase> {
    return new Promise((resolve, reject) => {
      const request = indexedDB.open('Recovery_DB', 1);
      
      request.onerror = () => reject(request.error);
      request.onsuccess = () => resolve(request.result);
      
      request.onupgradeneeded = (event) => {
        const db = (event.target as IDBOpenDBRequest).result;
        if (!db.objectStoreNames.contains('recovery_points')) {
          db.createObjectStore('recovery_points', { keyPath: 'id' });
        }
      };
    });
  }
}
