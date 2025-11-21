import {
  SensorReading,
  SensorType,
  SensorProtocol,
  ParsingRule,
  DataType,
  BluetoothDevice,
} from '../../types/iot';

/**
 * Sistema de parsers para datos de sensores industriales BLE
 * Soporta múltiples protocolos y formatos de datos
 */
export class SensorParsers {
  // Configuraciones de protocolos industriales
  private protocols: Map<string, SensorProtocol> = new Map();
  
  // Mapeo de tipos de sensor a protocolos
  private sensorTypeProtocols: Map<SensorType, string[]> = new Map();

  constructor() {
    this.initializeProtocols();
  }

  /**
   * Inicializa los protocolos industriales soportados
   */
  private initializeProtocols() {
    // Protocolo estándar para sensores de temperatura
    this.registerProtocol({
      name: 'Standard Temperature',
      uuid: '1800F000-0001-0001-0001-000000000001',
      version: '1.0',
      characteristics: [
        {
          uuid: '20000000-0001-0001-0001-000000000001',
          name: 'Temperature Data',
          type: 'float32',
          read: true,
          write: false,
          notify: true,
          unit: '°C',
        },
      ],
      parsingRules: [
        {
          name: 'Standard Temperature',
          pattern: 'IEEE754_FLOAT',
          length: 4,
          endianness: 'little',
          fields: [
            { name: 'temperature', start: 0, length: 4, type: 'float32', unit: '°C' },
            { name: 'timestamp', start: 4, length: 4, type: 'uint32', scale: 1000 },
            { name: 'quality', start: 8, length: 1, type: 'uint8' },
          ],
        },
      ],
    });

    // Protocolo para sensores de presión
    this.registerProtocol({
      name: 'Industrial Pressure',
      uuid: '1800F000-0002-0001-0001-000000000002',
      version: '1.0',
      characteristics: [
        {
          uuid: '20000000-0001-0001-0001-000000000001',
          name: 'Pressure Data',
          type: 'float32',
          read: true,
          write: false,
          notify: true,
          unit: 'bar',
        },
      ],
      parsingRules: [
        {
          name: 'Pressure with Status',
          pattern: 'PRESSURE_STATUS',
          length: 12,
          endianness: 'little',
          fields: [
            { name: 'pressure', start: 0, length: 4, type: 'float32', unit: 'bar' },
            { name: 'status', start: 4, length: 1, type: 'uint8' },
            { name: 'deviceId', start: 5, length: 4, type: 'uint32' },
            { name: 'checksum', start: 9, length: 1, type: 'uint8' },
            { name: 'timestamp', start: 10, length: 2, type: 'uint16' },
          ],
        },
      ],
    });

    // Protocolo para sensores de vibración
    this.registerProtocol({
      name: 'Vibration Monitor',
      uuid: '1800F000-0003-0001-0001-000000000003',
      version: '2.0',
      characteristics: [
        {
          uuid: '20000000-0001-0001-0001-000000000001',
          name: 'Vibration Data',
          type: 'float32',
          read: true,
          write: false,
          notify: true,
          unit: 'mm/s',
        },
        {
          uuid: '20000000-0001-0001-0001-000000000002',
          name: 'Frequency Data',
          type: 'float32',
          read: true,
          write: false,
          notify: true,
          unit: 'Hz',
        },
      ],
      parsingRules: [
        {
          name: 'FFT Vibration',
          pattern: 'FFT_SPECTRUM',
          length: 32,
          endianness: 'little',
          fields: [
            { name: 'rms', start: 0, length: 4, type: 'float32', unit: 'mm/s' },
            { name: 'peak', start: 4, length: 4, type: 'float32', unit: 'mm/s' },
            { name: 'frequency', start: 8, length: 4, type: 'float32', unit: 'Hz' },
            { name: 'spectrum', start: 12, length: 20, type: 'hex' },
          ],
        },
      ],
    });

    // Protocolo para humedad
    this.registerProtocol({
      name: 'Humidity Sensor',
      uuid: '1800F000-0004-0001-0001-000000000004',
      version: '1.0',
      characteristics: [
        {
          uuid: '20000000-0001-0001-0001-000000000001',
          name: 'Humidity Data',
          type: 'uint16',
          read: true,
          write: false,
          notify: true,
          unit: '%RH',
          scale: 100,
        },
      ],
      parsingRules: [
        {
          name: 'Humidity with Temperature',
          pattern: 'HUMIDITY_TEMP',
          length: 8,
          endianness: 'little',
          fields: [
            { name: 'humidity', start: 0, length: 2, type: 'uint16', scale: 100, unit: '%RH' },
            { name: 'temperature', start: 2, length: 2, type: 'uint16', scale: 100, unit: '°C' },
            { name: 'dewPoint', start: 4, length: 2, type: 'uint16', scale: 100, unit: '°C' },
            { name: 'timestamp', start: 6, length: 2, type: 'uint16' },
          ],
        },
      ],
    });

    // Mapeo de tipos de sensor a protocolos
    this.sensorTypeProtocols.set('temperature', ['Standard Temperature']);
    this.sensorTypeProtocols.set('pressure', ['Industrial Pressure']);
    this.sensorTypeProtocols.set('vibration', ['Vibration Monitor']);
    this.sensorTypeProtocols.set('humidity', ['Humidity Sensor']);
  }

  /**
   * Registra un nuevo protocolo
   */
  public registerProtocol(protocol: SensorProtocol): void {
    this.protocols.set(protocol.name, protocol);
  }

  /**
   * Obtiene protocolos para un tipo de sensor
   */
  public getProtocolsForSensorType(sensorType: SensorType): SensorProtocol[] {
    const protocolNames = this.sensorTypeProtocols.get(sensorType) || [];
    return protocolNames.map(name => this.protocols.get(name)!).filter(Boolean);
  }

  /**
   * Parsea datos raw de un sensor
   */
  public parseRawData(
    deviceId: string,
    rawData: Buffer,
    characteristicUUID: string
  ): SensorReading | null {
    try {
      // Detectar tipo de sensor basado en la característica
      const sensorType = this.detectSensorType(characteristicUUID);
      if (!sensorType) {
        console.warn('Tipo de sensor no reconocido:', characteristicUUID);
        return null;
      }

      // Buscar protocolo apropiado
      const protocols = this.getProtocolsForSensorType(sensorType);
      if (protocols.length === 0) {
        console.warn('No hay protocolos disponibles para el tipo de sensor:', sensorType);
        return this.createBasicReading(deviceId, sensorType, rawData);
      }

      // Intentar parsear con cada protocolo
      for (const protocol of protocols) {
        const parsedData = this.parseWithProtocol(rawData, protocol);
        if (parsedData) {
          return this.createSensorReading(deviceId, sensorType, parsedData, rawData);
        }
      }

      // Si ningún protocolo funciona, crear lectura básica
      return this.createBasicReading(deviceId, sensorType, rawData);

    } catch (error) {
      console.error('Error parseando datos del sensor:', error);
      return null;
    }
  }

  /**
   * Detecta el tipo de sensor basado en la UUID de la característica
   */
  private detectSensorType(characteristicUUID: string): SensorType | null {
    // Mapeo de UUIDs de características a tipos de sensor
    const characteristicToSensorType: Map<string, SensorType> = new Map([
      // Temperatura
      ['20000000-0001-0001-0001-000000000001', 'temperature'],
      
      // Presión
      ['1800F000-0002-0001-0001-000000000002', 'pressure'],
      
      // Vibración
      ['1800F000-0003-0001-0001-000000000003', 'vibration'],
      
      // Humedad
      ['1800F000-0004-0001-0001-000000000004', 'humidity'],
      
      // Flujo
      ['1800F000-0005-0001-0001-000000000005', 'flow'],
      
      // Potencia
      ['1800F000-0006-0001-0001-000000000006', 'power'],
      
      // Batería (para cualquier sensor)
      ['0000180F-0000-1000-8000-00805F9B34FB', 'power'],
    ]);

    return characteristicToSensorType.get(characteristicUUID) || null;
  }

  /**
   * Parsea datos usando un protocolo específico
   */
  private parseWithProtocol(rawData: Buffer, protocol: SensorProtocol): Record<string, any> | null {
    for (const rule of protocol.parsingRules) {
      const parsed = this.parseWithRule(rawData, rule);
      if (parsed) {
        return parsed;
      }
    }
    return null;
  }

  /**
   * Parsea datos usando una regla específica
   */
  private parseWithRule(rawData: Buffer, rule: ParsingRule): Record<string, any> | null {
    try {
      // Verificar longitud mínima
      if (rawData.length < rule.length) {
        console.warn(`Datos insuficientes. Esperados: ${rule.length}, Recibidos: ${rawData.length}`);
        return null;
      }

      const parsed: Record<string, any> = {};

      for (const field of rule.fields) {
        let value: any = null;

        // Extraer datos según el tipo
        switch (field.type) {
          case 'uint8':
            value = rawData.readUInt8(field.start);
            break;
          case 'uint16':
            value = rule.endianness === 'little' 
              ? rawData.readUInt16LE(field.start)
              : rawData.readUInt16BE(field.start);
            break;
          case 'uint32':
            value = rule.endianness === 'little'
              ? rawData.readUInt32LE(field.start)
              : rawData.readUInt32BE(field.start);
            break;
          case 'int8':
            value = rawData.readInt8(field.start);
            break;
          case 'int16':
            value = rule.endianness === 'little'
              ? rawData.readInt16LE(field.start)
              : rawData.readInt16BE(field.start);
            break;
          case 'int32':
            value = rule.endianness === 'little'
              ? rawData.readInt32LE(field.start)
              : rawData.readInt32BE(field.start);
            break;
          case 'float32':
            value = rawData.readFloatLE(field.start);
            break;
          case 'ascii':
          case 'utf8':
            value = rawData.slice(field.start, field.start + field.length).toString('ascii');
            break;
          case 'hex':
            value = rawData.slice(field.start, field.start + field.length).toString('hex');
            break;
          default:
            console.warn(`Tipo de datos no soportado: ${field.type}`);
            continue;
        }

        // Aplicar escala y offset
        if (value !== null && typeof value === 'number') {
          if (field.scale !== undefined) {
            value = value / field.scale;
          }
          if (field.offset !== undefined) {
            value = value + field.offset;
          }
        }

        parsed[field.name] = value;
      }

      return parsed;

    } catch (error) {
      console.error('Error parseando regla:', error);
      return null;
    }
  }

  /**
   * Crea una lectura de sensor básica sin parsing específico
   */
  private createBasicReading(
    deviceId: string, 
    sensorType: SensorType, 
    rawData: Buffer
  ): SensorReading {
    // Intentar extraer un valor numérico básico
    let value = 0;
    let unit = this.getDefaultUnit(sensorType);

    try {
      if (rawData.length >= 4) {
        value = rawData.readFloatLE(0);
      } else if (rawData.length >= 2) {
        value = rawData.readUInt16LE(0);
      } else if (rawData.length >= 1) {
        value = rawData.readUInt8(0);
      }
    } catch (error) {
      console.warn('Error extrayendo valor básico:', error);
    }

    return {
      id: `${deviceId}-${Date.now()}`,
      deviceId,
      timestamp: new Date(),
      type: sensorType,
      value,
      unit,
      rawData,
      quality: 'unknown',
    };
  }

  /**
   * Crea una lectura de sensor completa con datos parseados
   */
  private createSensorReading(
    deviceId: string,
    sensorType: SensorType,
    parsedData: Record<string, any>,
    rawData: Buffer
  ): SensorReading {
    // Extraer valor principal y unidad
    const mainValue = this.extractMainValue(sensorType, parsedData);
    const unit = this.extractUnit(sensorType, parsedData);

    // Evaluar calidad de datos
    const quality = this.evaluateDataQuality(parsedData);

    return {
      id: `${deviceId}-${Date.now()}`,
      deviceId,
      timestamp: new Date(),
      type: sensorType,
      value: mainValue,
      unit,
      rawData,
      parsedData,
      quality,
    };
  }

  /**
   * Extrae el valor principal según el tipo de sensor
   */
  private extractMainValue(sensorType: SensorType, data: Record<string, any>): number {
    switch (sensorType) {
      case 'temperature':
        return data.temperature || 0;
      case 'pressure':
        return data.pressure || 0;
      case 'vibration':
        return data.rms || data.peak || 0;
      case 'humidity':
        return data.humidity || 0;
      case 'flow':
        return data.flowRate || 0;
      case 'power':
        return data.power || data.voltage || 0;
      default:
        return data.value || 0;
    }
  }

  /**
   * Extrae la unidad según el tipo de sensor
   */
  private extractUnit(sensorType: SensorType, data: Record<string, any>): string {
    return data.unit || this.getDefaultUnit(sensorType);
  }

  /**
   * Obtiene la unidad por defecto para cada tipo de sensor
   */
  private getDefaultUnit(sensorType: SensorType): string {
    const unitMap: Record<SensorType, string> = {
      temperature: '°C',
      pressure: 'bar',
      vibration: 'mm/s',
      humidity: '%RH',
      flow: 'L/min',
      level: 'm',
      power: 'W',
      current: 'A',
      voltage: 'V',
      ph: 'pH',
      conductivity: 'µS/cm',
      rpm: 'RPM',
      torque: 'Nm',
    };

    return unitMap[sensorType] || '';
  }

  /**
   * Evalúa la calidad de los datos parseados
   */
  private evaluateDataQuality(data: Record<string, any>): 'excellent' | 'good' | 'fair' | 'poor' | 'invalid' {
    // Verificar si hay campos de estado o calidad
    if (data.quality !== undefined) {
      const qualityMap = ['invalid', 'poor', 'fair', 'good', 'excellent'];
      return qualityMap[Math.min(data.quality, qualityMap.length - 1)] || 'good';
    }

    // Verificar checksum o suma de verificación
    if (data.checksum !== undefined) {
      // Implementar verificación de checksum aquí
      return 'good';
    }

    // Verificar rangos válidos
    if (data.status !== undefined && data.status > 0) {
      return 'poor';
    }

    return 'good';
  }

  /**
   * Valida y calibra datos de sensor
   */
  public calibrateReading(reading: SensorReading, calibrationFactor: number = 1.0): SensorReading {
    return {
      ...reading,
      value: reading.value * calibrationFactor,
      parsedData: {
        ...reading.parsedData,
        calibrated: true,
        calibrationFactor,
      },
    };
  }

  /**
   * Filtra y limpia datos ruidosos
   */
  public filterNoise(reading: SensorReading, threshold: number = 0.1): SensorReading | null {
    // Implementación básica de filtro de ruido
    if (Math.abs(reading.value) > threshold * 1000) {
      // Valor fuera de rango razonable
      return null;
    }

    return {
      ...reading,
      parsedData: {
        ...reading.parsedData,
        noiseFiltered: true,
      },
    };
  }

  /**
   * Convierte unidades de medida
   */
  public convertUnit(
    reading: SensorReading, 
    targetUnit: string,
    conversionFactor: number
  ): SensorReading {
    return {
      ...reading,
      value: reading.value * conversionFactor,
      unit: targetUnit,
      parsedData: {
        ...reading.parsedData,
        unitConverted: true,
        originalUnit: reading.unit,
      },
    };
  }
}