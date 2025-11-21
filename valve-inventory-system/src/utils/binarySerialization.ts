// Tipos para serialización binaria
export interface SerializationOptions {
  includeMetadata?: boolean;
  compression?: boolean;
  checksum?: boolean;
  version?: number;
}

export interface SerializedData {
  data: Uint8Array;
  metadata?: {
    type: string;
    version: number;
    timestamp: number;
    checksum?: string;
    originalSize: number;
    compressed: boolean;
  };
}

// Clase para serialización binaria eficiente
export class BinarySerialization {
  private static readonly MAGIC_NUMBER = 0x5642; // 'VB' para Valve Binary
  private static readonly VERSION = 1;

  // Serializar objeto a binario
  static encode(obj: any, options: SerializationOptions = {}): Uint8Array {
    const {
      includeMetadata = true,
      checksum = true,
      version = BinarySerialization.VERSION
    } = options;

    // Convertir objeto a datos serializables
    const serializable = BinarySerialization.prepareForSerialization(obj);
    
    // Serializar a JSON primero (más tarde se puede optimizar)
    const jsonString = JSON.stringify(serializable);
    const jsonBytes = new TextEncoder().encode(jsonString);

    // Calcular checksum si está habilitado
    let checksumValue = 0;
    if (checksum) {
      checksumValue = BinarySerialization.calculateChecksum(jsonBytes);
    }

    // Crear header
    const headerSize = includeMetadata ? 12 : 8; // 4 bytes magic + 2 version + 2 flags + 4 length + optional checksum
    const data = new Uint8Array(headerSize + jsonBytes.length);
    const view = new DataView(data.buffer);

    // Magic number
    view.setUint16(0, BinarySerialization.MAGIC_NUMBER, false);
    
    // Version
    view.setUint16(2, version, false);
    
    // Flags (bit 0: metadata, bit 1: checksum, bit 2: compressed)
    let flags = 0;
    if (includeMetadata) flags |= 1;
    if (checksum) flags |= 2;
    view.setUint16(4, flags, false);
    
    // Length
    view.setUint32(6, jsonBytes.length, false);

    // Checksum
    if (checksum) {
      view.setUint32(headerSize - 4, checksumValue, false);
    }

    // Datos JSON
    data.set(jsonBytes, headerSize);

    return data;
  }

  // Deserializar de binario a objeto
  static decode(binaryData: Uint8Array, options: SerializationOptions = {}): any {
    if (binaryData.length < 8) {
      throw new Error('Datos binarios muy cortos');
    }

    const view = new DataView(binaryData.buffer, binaryData.byteOffset, binaryData.byteLength);

    // Verificar magic number
    const magic = view.getUint16(0, false);
    if (magic !== BinarySerialization.MAGIC_NUMBER) {
      throw new Error('Magic number inválido');
    }

    // Version
    const version = view.getUint16(2, false);
    if (version > BinarySerialization.VERSION) {
      throw new Error('Versión no soportada');
    }

    // Flags
    const flags = view.getUint16(4, false);
    const hasMetadata = !!(flags & 1);
    const hasChecksum = !!(flags & 2);
    const isCompressed = !!(flags & 4);

    // Length
    const dataLength = view.getUint32(6, false);
    const headerSize = hasMetadata ? 12 : 8;
    const checksumSize = hasChecksum ? 4 : 0;
    
    if (binaryData.length < headerSize + dataLength + checksumSize) {
      throw new Error('Datos binarios corruptos');
    }

    // Verificar checksum si está habilitado
    if (hasChecksum) {
      const storedChecksum = view.getUint32(headerSize + dataLength, false);
      const calculatedChecksum = BinarySerialization.calculateChecksum(
        binaryData.slice(headerSize, headerSize + dataLength)
      );
      
      if (storedChecksum !== calculatedChecksum) {
        throw new Error('Checksum inválido');
      }
    }

    // Extraer datos JSON
    const jsonBytes = binaryData.slice(headerSize, headerSize + dataLength);
    const jsonString = new TextDecoder().decode(jsonBytes);
    const deserialized = JSON.parse(jsonString);

    // Restaurar objetos complejos
    const result = BinarySerialization.restoreFromSerialization(deserialized);

    return result;
  }

  // Preparar objeto para serialización
  private static prepareForSerialization(obj: any): any {
    if (obj === null || obj === undefined) {
      return obj;
    }

    if (typeof obj === 'string' || typeof obj === 'number' || typeof obj === 'boolean') {
      return obj;
    }

    if (obj instanceof Date) {
      return { _type: 'Date', value: obj.toISOString() };
    }

    if (obj instanceof RegExp) {
      return { _type: 'RegExp', value: obj.source, flags: obj.flags };
    }

    if (obj instanceof Error) {
      return {
        _type: 'Error',
        name: obj.name,
        message: obj.message,
        stack: obj.stack
      };
    }

    if (Array.isArray(obj)) {
      return obj.map(item => BinarySerialization.prepareForSerialization(item));
    }

    if (typeof obj === 'object') {
      const result: any = {};
      
      for (const [key, value] of Object.entries(obj)) {
        // Filtrar propiedades no serializables
        if (value instanceof Function || key.startsWith('_') || key === 'constructor') {
          continue;
        }
        
        result[key] = BinarySerialization.prepareForSerialization(value);
      }
      
      return result;
    }

    return obj;
  }

  // Restaurar objeto desde serialización
  private static restoreFromSerialization(obj: any): any {
    if (obj === null || obj === undefined) {
      return obj;
    }

    if (typeof obj === 'string' || typeof obj === 'number' || typeof obj === 'boolean') {
      return obj;
    }

    if (obj._type) {
      switch (obj._type) {
        case 'Date':
          return new Date(obj.value);
        case 'RegExp':
          return new RegExp(obj.value, obj.flags);
        case 'Error':
          const error = new Error(obj.message);
          error.name = obj.name;
          if (obj.stack) error.stack = obj.stack;
          return error;
      }
    }

    if (Array.isArray(obj)) {
      return obj.map(item => BinarySerialization.restoreFromSerialization(item));
    }

    if (typeof obj === 'object') {
      const result: any = {};
      
      for (const [key, value] of Object.entries(obj)) {
        result[key] = BinarySerialization.restoreFromSerialization(value);
      }
      
      return result;
    }

    return obj;
  }

  // Calcular checksum simple (CRC32-like)
  private static calculateChecksum(data: Uint8Array): number {
    let checksum = 0;
    
    for (let i = 0; i < data.length; i++) {
      checksum ^= data[i];
      for (let j = 0; j < 8; j++) {
        if (checksum & 1) {
          checksum = (checksum >>> 1) ^ 0xEDB88320;
        } else {
          checksum >>>= 1;
        }
      }
    }
    
    return checksum >>> 0; // Convertir a unsigned
  }

  // Serializar arrays de objetos eficientemente
  static encodeArray<T>(array: T[], options: SerializationOptions = {}): Uint8Array {
    if (array.length === 0) {
      return new Uint8Array([0]);
    }

    // Detectar tipo común del array
    const firstItem = array[0];
    const itemType = typeof firstItem;
    
    // Optimización para arrays homogéneos simples
    if (itemType === 'number') {
      return BinarySerialization.encodeNumberArray(array as number[]);
    } else if (itemType === 'string') {
      return BinarySerialization.encodeStringArray(array as string[]);
    } else if (itemType === 'boolean') {
      return BinarySerialization.encodeBooleanArray(array as boolean[]);
    }

    // Fallback a serialización genérica
    return BinarySerialization.encode(array, options);
  }

  // Deserializar arrays
  static decodeArray(binaryData: Uint8Array): any[] {
    if (binaryData.length === 1 && binaryData[0] === 0) {
      return [];
    }

    // Intentar decodificar como array específico
    try {
      // Los primeros bytes indican el tipo
      const typeId = binaryData[0];
      
      switch (typeId) {
        case 1: // numbers
          return BinarySerialization.decodeNumberArray(binaryData);
        case 2: // strings
          return BinarySerialization.decodeStringArray(binaryData);
        case 3: // booleans
          return BinarySerialization.decodeBooleanArray(binaryData);
        default:
          // Fallback a decodificación genérica
          return BinarySerialization.decode(binaryData);
      }
    } catch {
      return BinarySerialization.decode(binaryData);
    }
  }

  // Codificar array de números eficientemente
  private static encodeNumberArray(numbers: number[]): Uint8Array {
    const buffer = new ArrayBuffer(1 + numbers.length * 4);
    const view = new DataView(buffer);
    
    // Type ID
    view.setUint8(0, 1);
    
    // Números (4 bytes cada uno)
    numbers.forEach((num, index) => {
      view.setFloat32(1 + index * 4, num, false);
    });
    
    return new Uint8Array(buffer);
  }

  // Decodificar array de números
  private static decodeNumberArray(binaryData: Uint8Array): number[] {
    const count = (binaryData.length - 1) / 4;
    const numbers: number[] = [];
    const view = new DataView(binaryData.buffer, binaryData.byteOffset + 1);
    
    for (let i = 0; i < count; i++) {
      numbers.push(view.getFloat32(i * 4, false));
    }
    
    return numbers;
  }

  // Codificar array de strings
  private static encodeStringArray(strings: string[]): Uint8Array {
    // Calcular tamaño total
    let totalSize = 1; // type ID
    totalSize += 4; // count
    
    const offsets: number[] = [];
    let currentOffset = totalSize;
    
    // Calcular offsets y tamaño total
    strings.forEach(str => {
      offsets.push(currentOffset);
      currentOffset += 4 + str.length; // length (4 bytes) + string
    });
    
    totalSize = currentOffset;
    
    const buffer = new ArrayBuffer(totalSize);
    const view = new DataView(buffer);
    const data = new Uint8Array(buffer);
    
    // Type ID
    view.setUint8(0, 2);
    
    // Count
    view.setUint32(1, strings.length, false);
    
    // Strings
    strings.forEach((str, index) => {
      const offset = offsets[index];
      
      // Offset
      view.setUint32(offset, offset + 4, false);
      
      // String data
      const stringBytes = new TextEncoder().encode(str);
      data.set(stringBytes, offset + 4);
    });
    
    return data;
  }

  // Decodificar array de strings
  private static decodeStringArray(binaryData: Uint8Array): string[] {
    const count = new DataView(binaryData.buffer, binaryData.byteOffset + 1).getUint32(0, false);
    const strings: string[] = [];
    
    for (let i = 0; i < count; i++) {
      const offset = 5 + i * 4;
      const stringOffset = new DataView(binaryData.buffer, binaryData.byteOffset + offset).getUint32(0, false);
      const stringLengthOffset = stringOffset + 4;
      const stringDataOffset = stringLengthOffset + 4;
      
      const stringLength = new DataView(binaryData.buffer, binaryData.byteOffset + stringLengthOffset).getUint32(0, false);
      const stringBytes = binaryData.slice(stringDataOffset, stringDataOffset + stringLength);
      const string = new TextDecoder().decode(stringBytes);
      
      strings.push(string);
    }
    
    return strings;
  }

  // Codificar array de booleanos (muy eficiente)
  private static encodeBooleanArray(booleans: boolean[]): Uint8Array {
    const byteCount = Math.ceil(booleans.length / 8);
    const buffer = new ArrayBuffer(1 + byteCount);
    const view = new DataView(buffer);
    const data = new Uint8Array(buffer);
    
    // Type ID
    view.setUint8(0, 3);
    
    // Boolean bits
    booleans.forEach((bool, index) => {
      const byteIndex = Math.floor(index / 8);
      const bitIndex = index % 8;
      
      if (bool) {
        data[1 + byteIndex] |= (1 << bitIndex);
      }
    });
    
    return data;
  }

  // Decodificar array de booleanos
  private static decodeBooleanArray(binaryData: Uint8Array): boolean[] {
    const byteCount = binaryData.length - 1;
    const booleans: boolean[] = [];
    
    for (let i = 0; i < byteCount * 8; i++) {
      const byteIndex = Math.floor(i / 8);
      const bitIndex = i % 8;
      
      const value = (binaryData[1 + byteIndex] & (1 << bitIndex)) !== 0;
      booleans.push(value);
    }
    
    return booleans;
  }

  // Obtener información sobre datos serializados
  static getInfo(binaryData: Uint8Array): {
    isValid: boolean;
    version?: number;
    hasMetadata: boolean;
    hasChecksum: boolean;
    isCompressed: boolean;
    dataLength: number;
  } {
    try {
      if (binaryData.length < 8) {
        return { isValid: false, hasMetadata: false, hasChecksum: false, isCompressed: false, version: 0, dataLength: binaryData.length };
      }

      const view = new DataView(binaryData.buffer, binaryData.byteOffset, binaryData.byteLength);
      
      const magic = view.getUint16(0, false);
      const isValid = magic === BinarySerialization.MAGIC_NUMBER;
      
      if (!isValid) {
        return { isValid: false, hasMetadata: false, hasChecksum: false, isCompressed: false, version: 0, dataLength: binaryData.length };
      }

      const version = view.getUint16(2, false);
      const flags = view.getUint16(4, false);
      const dataLength = view.getUint32(6, false);
      
      return {
        isValid: true,
        version,
        hasMetadata: !!(flags & 1),
        hasChecksum: !!(flags & 2),
        isCompressed: !!(flags & 4),
        dataLength
      };
    } catch {
      return { isValid: false, hasMetadata: false, hasChecksum: false, isCompressed: false, version: 0, dataLength: binaryData.length };
    }
  }
}

// Funciones de conveniencia
export const encode = (obj: any, options?: SerializationOptions): Uint8Array => {
  return BinarySerialization.encode(obj, options);
};

export const decode = (binaryData: Uint8Array): any => {
  return BinarySerialization.decode(binaryData);
};

export default BinarySerialization;