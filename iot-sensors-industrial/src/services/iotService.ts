import { io, Socket } from 'socket.io-client';
import { Sensor, SensorReading, IoTGateway, Alert, RealTimeMetrics, IndustrialProtocol } from '../types/iot';

class IoTIndustrialService {
  private socket: Socket | null = null;
  private baseUrl = process.env.REACT_APP_IOT_API_URL || 'ws://localhost:3001';
  private mqttClient: any = null;
  private subscribers = new Map<string, Function[]>();

  constructor() {
    this.initializeConnections();
  }

  private initializeConnections() {
    // Configurar conexión WebSocket para datos en tiempo real
    this.socket = io(this.baseUrl, {
      transports: ['websocket'],
      reconnection: true,
      reconnectionDelay: 1000,
      reconnectionAttempts: 5,
    });

    this.socket.on('connect', () => {
      console.log('Conectado al servidor IoT Industrial');
      this.emit('connection_status', { connected: true });
    });

    this.socket.on('disconnect', () => {
      console.log('Desconectado del servidor IoT Industrial');
      this.emit('connection_status', { connected: false });
    });

    this.socket.on('sensor_reading', (data: SensorReading) => {
      this.notifySubscribers('sensor_reading', data);
    });

    this.socket.on('alert', (data: Alert) => {
      this.notifySubscribers('alert', data);
    });

    this.socket.on('gateway_status', (data: IoTGateway) => {
      this.notifySubscribers('gateway_status', data);
    });

    this.socket.on('metrics', (data: RealTimeMetrics) => {
      this.notifySubscribers('metrics', data);
    });
  }

  // Simulación de sensores IoT industriales
  generateMockSensorData(): Sensor[] {
    return [
      {
        id: 'temp-001',
        name: 'Sensor Temperatura - Zona A',
        type: 'temperature',
        location: 'Zona A - Línea Producción 1',
        gatewayId: 'gateway-001',
        status: 'online',
        thresholds: {
          warning: { min: 15, max: 35 },
          critical: { min: 10, max: 40 }
        },
        protocol: 'modbus',
        configuration: {
          pollingInterval: 5,
          precision: 2,
          firmware: '2.1.0',
          protocolConfig: {
            modbus: {
              deviceAddress: 1,
              functionCode: 3,
              registerAddress: 40001,
              registerCount: 2,
              dataType: 'float32',
              endianness: 'big',
              connectionTimeout: 5000
            }
          }
        }
      },
      {
        id: 'temp-002',
        name: 'Sensor Temperatura - Zona B',
        type: 'temperature',
        location: 'Zona B - Motor Principal',
        gatewayId: 'gateway-002',
        status: 'online',
        thresholds: {
          warning: { min: 20, max: 80 },
          critical: { min: 15, max: 90 }
        },
        protocol: 'opcua',
        configuration: {
          pollingInterval: 3,
          precision: 2,
          firmware: '2.1.0',
          protocolConfig: {
            opcua: {
              endpointUrl: 'opc.tcp://192.168.1.100:4840',
              nodeId: 'ns=2;s=Sensor.Temperature',
              namespaceIndex: 2,
              securityPolicy: 'None',
              securityMode: 'None',
              connectionTimeout: 10000
            }
          }
        }
      },
      {
        id: 'humidity-001',
        name: 'Sensor Humedad - Zona A',
        type: 'humidity',
        location: 'Zona A - Línea Producción 1',
        gatewayId: 'gateway-001',
        status: 'online',
        thresholds: {
          warning: { min: 30, max: 70 },
          critical: { min: 20, max: 80 }
        },
        protocol: 'modbus',
        configuration: {
          pollingInterval: 10,
          precision: 1,
          firmware: '2.1.0',
          protocolConfig: {
            modbus: {
              deviceAddress: 2,
              functionCode: 3,
              registerAddress: 40003,
              registerCount: 2,
              dataType: 'float32',
              endianness: 'big',
              connectionTimeout: 5000
            }
          }
        }
      },
      {
        id: 'vibration-001',
        name: 'Sensor Vibración - Motor Principal',
        type: 'vibration',
        location: 'Zona B - Motor Principal',
        gatewayId: 'gateway-002',
        status: 'online',
        thresholds: {
          warning: { max: 5 },
          critical: { max: 10 }
        },
        protocol: 'opcua',
        configuration: {
          pollingInterval: 1,
          precision: 3,
          firmware: '1.5.2',
          protocolConfig: {
            opcua: {
              endpointUrl: 'opc.tcp://192.168.1.100:4840',
              nodeId: 'ns=2;s=Sensor.Vibration',
              namespaceIndex: 2,
              securityPolicy: 'None',
              securityMode: 'None',
              connectionTimeout: 10000
            }
          }
        }
      },
      {
        id: 'pressure-001',
        name: 'Sensor Presión - Sistema Hidráulico',
        type: 'pressure',
        location: 'Zona C - Sistema Hidráulico',
        gatewayId: 'gateway-002',
        status: 'online',
        thresholds: {
          warning: { min: 80, max: 120 },
          critical: { min: 70, max: 130 }
        },
        protocol: 'modbus',
        configuration: {
          pollingInterval: 2,
          precision: 2,
          firmware: '2.0.1',
          protocolConfig: {
            modbus: {
              deviceAddress: 3,
              functionCode: 3,
              registerAddress: 40005,
              registerCount: 2,
              dataType: 'float32',
              endianness: 'big',
              connectionTimeout: 5000
            }
          }
        }
      },
      {
        id: 'flow-001',
        name: 'Sensor Flujo - Tubería Principal',
        type: 'flow',
        location: 'Zona D - Tubería Principal',
        gatewayId: 'gateway-003',
        status: 'online',
        thresholds: {
          warning: { min: 100, max: 500 },
          critical: { min: 50, max: 600 }
        },
        protocol: 'mqtt',
        configuration: {
          pollingInterval: 3,
          precision: 1,
          firmware: '1.3.0',
          protocolConfig: {
            mqtt: {
              brokerUrl: 'mqtt://192.168.1.200:1883',
              topic: 'sensors/flow/001',
              qos: 1,
              clientId: 'flow-sensor-001',
              keepAliveInterval: 60
            }
          }
        }
      },
      {
        id: 'air-quality-001',
        name: 'Calidad Aire - Zona Administrativa',
        type: 'air_quality',
        location: 'Zona E - Oficinas',
        gatewayId: 'gateway-003',
        status: 'online',
        thresholds: {
          warning: { min: 50 },
          critical: { min: 100 }
        },
        protocol: 'http',
        configuration: {
          pollingInterval: 15,
          precision: 0,
          firmware: '3.0.0',
          protocolConfig: {
            http: {
              url: 'http://192.168.1.150/api/air-quality',
              method: 'GET',
              headers: { 'Content-Type': 'application/json' },
              timeout: 5000
            }
          }
        }
      },
      {
        id: 'co2-001',
        name: 'CO2 - Zona de Reuniones',
        type: 'co2',
        location: 'Zona F - Sala de Reuniones',
        gatewayId: 'gateway-004',
        status: 'online',
        thresholds: {
          warning: { min: 1000 },
          critical: { min: 1500 }
        },
        protocol: 'mqtt',
        configuration: {
          pollingInterval: 30,
          precision: 0,
          firmware: '2.2.1',
          protocolConfig: {
            mqtt: {
              brokerUrl: 'mqtt://192.168.1.200:1883',
              topic: 'sensors/co2/001',
              qos: 1,
              clientId: 'co2-sensor-001',
              keepAliveInterval: 60
            }
          }
        }
      },
      {
        id: 'pm25-001',
        name: 'PM2.5 - Zona de Producción',
        type: 'pm25',
        location: 'Zona A - Línea Producción 2',
        gatewayId: 'gateway-001',
        status: 'online',
        thresholds: {
          warning: { min: 35 },
          critical: { min: 55 }
        },
        protocol: 'opcua',
        configuration: {
          pollingInterval: 20,
          precision: 1,
          firmware: '2.1.3',
          protocolConfig: {
            opcua: {
              endpointUrl: 'opc.tcp://192.168.1.101:4840',
              nodeId: 'ns=2;s=AirQuality.PM25',
              namespaceIndex: 2,
              securityPolicy: 'Basic256Sha256',
              securityMode: 'SignAndEncrypt',
              connectionTimeout: 10000
            }
          }
        }
      },
      {
        id: 'energy-001',
        name: 'Monitor Energía - Panel Principal',
        type: 'power',
        location: 'Zona A - Panel Eléctrico',
        gatewayId: 'gateway-001',
        status: 'online',
        thresholds: {
          warning: { min: 80 },
          critical: { min: 95 }
        },
        protocol: 'modbus',
        configuration: {
          pollingInterval: 2,
          precision: 1,
          firmware: '2.0.5',
          protocolConfig: {
            modbus: {
              deviceAddress: 4,
              functionCode: 3,
              registerAddress: 40010,
              registerCount: 4,
              dataType: 'float32',
              endianness: 'big',
              connectionTimeout: 5000
            }
          }
        }
      },
      {
        id: 'noise-001',
        name: 'Monitor Ruido - Área de Trabajo',
        type: 'noise',
        location: 'Zona C - Área de Trabajo',
        gatewayId: 'gateway-002',
        status: 'online',
        thresholds: {
          warning: { min: 85 },
          critical: { min: 95 }
        },
        protocol: 'mqtt',
        configuration: {
          pollingInterval: 5,
          precision: 1,
          firmware: '1.2.1',
          protocolConfig: {
            mqtt: {
              brokerUrl: 'mqtt://192.168.1.200:1883',
              topic: 'sensors/noise/001',
              qos: 1,
              clientId: 'noise-sensor-001',
              keepAliveInterval: 60
            }
          }
        }
      },
      {
        id: 'voltage-001',
        name: 'Monitor Voltaje - Transformador',
        type: 'voltage',
        location: 'Zona D - Transformador Principal',
        gatewayId: 'gateway-003',
        status: 'online',
        thresholds: {
          warning: { min: 380, max: 420 },
          critical: { min: 360, max: 440 }
        },
        protocol: 'modbus',
        configuration: {
          pollingInterval: 1,
          precision: 1,
          firmware: '2.0.3',
          protocolConfig: {
            modbus: {
              deviceAddress: 5,
              functionCode: 3,
              registerAddress: 40020,
              registerCount: 2,
              dataType: 'float32',
              endianness: 'big',
              connectionTimeout: 5000
            }
          }
        }
      }
    ];
  }

  // Generar lecturas simuladas de sensores
  generateMockSensorReadings(sensors: Sensor[]): SensorReading[] {
    const readings: SensorReading[] = [];
    const now = new Date();

    sensors.forEach(sensor => {
      let value: number;
      
      switch (sensor.type) {
        case 'temperature':
          value = 20 + Math.random() * 20; // 20-40°C
          break;
        case 'humidity':
          value = 40 + Math.random() * 40; // 40-80%
          break;
        case 'vibration':
          value = Math.random() * 8; // 0-8 mm/s
          break;
        case 'pressure':
          value = 90 + Math.random() * 40; // 90-130 bar
          break;
        case 'flow':
          value = 200 + Math.random() * 300; // 200-500 L/min
          break;
        case 'air_quality':
          value = Math.random() * 150; // 0-150 AQI
          break;
        case 'co2':
          value = 800 + Math.random() * 1200; // 800-2000 ppm
          break;
        case 'pm25':
          value = Math.random() * 80; // 0-80 µg/m³
          break;
        default:
          value = Math.random() * 100;
      }

      // Determinar el estado basado en los umbrales
      let status: 'normal' | 'warning' | 'critical' | 'offline' = 'normal';
      
      if (sensor.type === 'vibration' || sensor.type === 'air_quality' || sensor.type === 'co2' || sensor.type === 'pm25') {
        // Para estos sensores, valores altos son problemáticos
        if (sensor.thresholds.critical.max && value > sensor.thresholds.critical.max) {
          status = 'critical';
        } else if (sensor.thresholds.warning.max && value > sensor.thresholds.warning.max) {
          status = 'warning';
        }
      } else {
        // Para temperatura, humedad, presión, flujo verificar min/max
        if ((sensor.thresholds.critical.min && value < sensor.thresholds.critical.min) ||
            (sensor.thresholds.critical.max && value > sensor.thresholds.critical.max)) {
          status = 'critical';
        } else if ((sensor.thresholds.warning.min && value < sensor.thresholds.warning.min) ||
                   (sensor.thresholds.warning.max && value > sensor.thresholds.warning.max)) {
          status = 'warning';
        }
      }

      readings.push({
        id: `reading-${sensor.id}-${now.getTime()}`,
        sensorId: sensor.id,
        timestamp: now,
        value: Number(value.toFixed(sensor.configuration.precision)),
        unit: this.getUnitForSensorType(sensor.type),
        status,
        location: sensor.location,
        gatewayId: sensor.gatewayId
      });
    });

    return readings;
  }

  private getUnitForSensorType(type: string): string {
    const units = {
      temperature: '°C',
      humidity: '%',
      vibration: 'mm/s',
      pressure: 'bar',
      flow: 'L/min',
      air_quality: 'AQI',
      co2: 'ppm',
      pm25: 'µg/m³',
      noise: 'dB',
      power: 'kW',
      voltage: 'V',
      current: 'A'
    };
    return units[type as keyof typeof units] || '';
  }

  // Obtener gateways simulados
  getMockGateways(): IoTGateway[] {
    const now = new Date();
    return [
      {
        id: 'gateway-001',
        name: 'Gateway Industrial - Zona A',
        location: 'Zona A - Panel Eléctrico Principal',
        status: 'online',
        ipAddress: '192.168.1.100',
        macAddress: '00:1B:44:11:3A:B7',
        firmware: 'v3.2.1',
        protocol: 'modbus',
        connectedSensors: ['temp-001', 'humidity-001', 'pm25-001'],
        edgeComputing: {
          enabled: true,
          processingInterval: 5,
          localStorage: 32,
          cpuUsage: 45,
          memoryUsage: 62,
          storageUsage: 38,
          algorithms: [
            {
              id: 'temp-anomaly',
              name: 'Detección de Anomalías de Temperatura',
              type: 'anomaly_detection',
              enabled: true,
              configuration: { sensitivity: 0.8, window_size: 50 }
            }
          ]
        },
        lastHeartbeat: now
      },
      {
        id: 'gateway-002',
        name: 'Gateway Industrial - Zona B',
        location: 'Zona B - Sala de Máquinas',
        status: 'online',
        ipAddress: '192.168.1.101',
        macAddress: '00:1B:44:11:3A:B8',
        firmware: 'v3.2.1',
        protocol: 'opcua',
        connectedSensors: ['vibration-001', 'pressure-001'],
        edgeComputing: {
          enabled: true,
          processingInterval: 2,
          localStorage: 64,
          cpuUsage: 38,
          memoryUsage: 55,
          storageUsage: 42,
          algorithms: [
            {
              id: 'vibration-filter',
              name: 'Filtro de Vibración',
              type: 'filtering',
              enabled: true,
              configuration: { cutoff_frequency: 100, filter_order: 4 }
            }
          ]
        },
        lastHeartbeat: now
      },
      {
        id: 'gateway-003',
        name: 'Gateway Industrial - Zona C',
        location: 'Zona C - Infraestructura',
        status: 'online',
        ipAddress: '192.168.1.102',
        macAddress: '00:1B:44:11:3A:B9',
        firmware: 'v3.1.5',
        protocol: 'mqtt',
        connectedSensors: ['flow-001', 'air-quality-001'],
        edgeComputing: {
          enabled: true,
          processingInterval: 10,
          localStorage: 16,
          cpuUsage: 52,
          memoryUsage: 48,
          storageUsage: 25,
          algorithms: [
            {
              id: 'flow-aggregation',
              name: 'Agregación de Flujo',
              type: 'aggregation',
              enabled: true,
              configuration: { interval: 60, method: 'average' }
            }
          ]
        },
        lastHeartbeat: now
      },
      {
        id: 'gateway-004',
        name: 'Gateway Administrativo',
        location: 'Zona E - Centro de Datos',
        status: 'online',
        ipAddress: '192.168.1.103',
        macAddress: '00:1B:44:11:3A:BA',
        firmware: 'v3.0.8',
        protocol: 'mqtt',
        connectedSensors: ['co2-001'],
        edgeComputing: {
          enabled: false,
          processingInterval: 30,
          localStorage: 8,
          cpuUsage: 15,
          memoryUsage: 22,
          storageUsage: 12,
          algorithms: []
        },
        lastHeartbeat: now
      }
    ];
  }

  // Simular protocolo Modbus
  async simulateModbusReading(config: any): Promise<number> {
    // Simular tiempo de respuesta Modbus
    await new Promise(resolve => setTimeout(resolve, Math.random() * 100 + 50));
    
    // Simular valor aleatorio basado en el tipo de sensor
    const baseValue = config.baseValue || 100;
    return baseValue + (Math.random() - 0.5) * baseValue * 0.2;
  }

  // Simular protocolo OPC-UA
  async simulateOPCUAReading(config: any): Promise<number> {
    // Simular tiempo de respuesta OPC-UA
    await new Promise(resolve => setTimeout(resolve, Math.random() * 50 + 20));
    
    const baseValue = config.baseValue || 50;
    return baseValue + (Math.random() - 0.5) * baseValue * 0.15;
  }

  // Simular protocolo MQTT
  async simulateMQTTReading(config: any): Promise<number> {
    // Simular latencia MQTT
    await new Promise(resolve => setTimeout(resolve, Math.random() * 30 + 10));
    
    const baseValue = config.baseValue || 75;
    return baseValue + (Math.random() - 0.5) * baseValue * 0.25;
  }

  // Obtener métricas en tiempo real simuladas
  getMockRealTimeMetrics(): RealTimeMetrics {
    return {
      timestamp: new Date(),
      dataPoints: Math.floor(Math.random() * 1000) + 500,
      processedPoints: Math.floor(Math.random() * 800) + 400,
      errors: Math.floor(Math.random() * 10),
      latency: Math.random() * 50 + 10, // 10-60ms
      throughput: Math.random() * 200 + 100 // 100-300 puntos/segundo
    };
  }

  // Sistema de suscripción de eventos
  subscribe(event: string, callback: Function) {
    if (!this.subscribers.has(event)) {
      this.subscribers.set(event, []);
    }
    this.subscribers.get(event)!.push(callback);
  }

  unsubscribe(event: string, callback: Function) {
    const callbacks = this.subscribers.get(event);
    if (callbacks) {
      const index = callbacks.indexOf(callback);
      if (index > -1) {
        callbacks.splice(index, 1);
      }
    }
  }

  private notifySubscribers(event: string, data: any) {
    const callbacks = this.subscribers.get(event);
    if (callbacks) {
      callbacks.forEach(callback => callback(data));
    }
  }

  private emit(event: string, data: any) {
    if (this.socket && this.socket.connected) {
      this.socket.emit(event, data);
    }
  }

  // Procesamiento de datos en tiempo real
  processRealTimeData(reading: SensorReading): SensorReading {
    // Aplicar filtros y validación
    const processed = { ...reading };
    
    // Detección de anomalías básica
    if (reading.status === 'critical') {
      processed.value = reading.value; // Mantener valor pero marcar como crítico
    }

    // Calibración en tiempo real (simplificada)
    processed.value = this.applyCalibration(processed);

    return processed;
  }

  private applyCalibration(reading: SensorReading): number {
    // Simular factores de calibración por sensor
    const calibrationFactors = {
      'temp-001': 0.98,
      'humidity-001': 1.02,
      'vibration-001': 1.05,
      'pressure-001': 0.99,
      'flow-001': 1.01
    };

    const factor = calibrationFactors[reading.sensorId as keyof typeof calibrationFactors] || 1.0;
    return reading.value * factor;
  }

  // Enviar comando a sensor
  async sendCommand(sensorId: string, command: string, parameters?: any): Promise<boolean> {
    try {
      if (this.socket && this.socket.connected) {
        this.socket.emit('sensor_command', { sensorId, command, parameters });
        return true;
      }
      return false;
    } catch (error) {
      console.error('Error enviando comando:', error);
      return false;
    }
  }

  // Reconectar servicios
  reconnect() {
    if (this.socket) {
      this.socket.disconnect();
      this.socket.connect();
    }
  }

  // Limpiar recursos
  disconnect() {
    if (this.socket) {
      this.socket.disconnect();
    }
    if (this.mqttClient) {
      this.mqttClient.end();
    }
    this.subscribers.clear();
  }
}

export const iotService = new IoTIndustrialService();