import { BleManager, Device, Characteristic, Service } from 'react-native-ble-plx';
import { PermissionsAndroid, Platform, Alert } from 'react-native';
import { Subject, Observable } from 'rxjs';
import { filter, map } from 'rxjs/operators';
import { 
  SensorDevice, 
  BluetoothDevice, 
  DeviceConnection, 
  ConnectionState,
  SensorReading,
  AlarmCondition
} from '../types/iot';
import { SensorParsers } from './parsers/SensorParsers';
import { AlertService } from './AlertService';

export class BLEManager {
  private manager: BleManager;
  private deviceConnections: Map<string, DeviceConnection> = new Map();
  private connectedDevices: Map<string, Device> = new Map();
  private scanSubscription: Subject<BluetoothDevice> = new Subject();
  private connectionSubscription: Subject<string> = new Subject();
  private dataSubscription: Subject<SensorReading> = new Subject();
  private alarmSubscription: Subject<AlarmCondition> = new Subject();
  
  private readonly SERVICE_UUIDS = {
    TEMPERATURE: '1800F000-0001-0001-0001-000000000001',
    PRESSURE: '1800F000-0002-0001-0001-000000000002',
    VIBRATION: '1800F000-0003-0001-0001-000000000003',
    HUMIDITY: '1800F000-0004-0001-0001-000000000004',
    FLOW: '1800F000-0005-0001-0001-000000000005',
    POWER: '1800F000-0006-0001-0001-000000000006',
  };

  private readonly CHARACTERISTIC_UUIDS = {
    DATA: '20000000-0001-0001-0001-000000000001',
    CONFIG: '20000000-0001-0001-0001-000000000002',
    BATTERY: '0000180F-0000-1000-8000-00805F9B34FB',
    STATUS: '20000000-0001-0001-0001-000000000003',
  };

  private parsers: SensorParsers;
  private alertService: AlertService;
  private isScanning = false;
  private scanInterval: NodeJS.Timeout | null = null;

  constructor() {
    this.manager = new BleManager();
    this.parsers = new SensorParsers();
    this.alertService = new AlertService();
    this.initializeManager();
  }

  private async initializeManager() {
    try {
      if (Platform.OS === 'android') {
        const granted = await PermissionsAndroid.request(
          PermissionsAndroid.PERMISSIONS.ACCESS_FINE_LOCATION,
          {
            title: 'Permisos de ubicación',
            message: 'La aplicación necesita acceso a la ubicación para escanear dispositivos BLE',
            buttonNeutral: 'Preguntar más tarde',
            buttonNegative: 'Cancelar',
            buttonPositive: 'Aceptar',
          }
        );
        
        if (granted !== PermissionsAndroid.RESULTS.GRANTED) {
          throw new Error('Permisos de ubicación denegados');
        }
      }

      await this.manager.setLogLevel('Debug');
      console.log('BLE Manager inicializado correctamente');
    } catch (error) {
      console.error('Error inicializando BLE Manager:', error);
      throw error;
    }
  }

  public async requestPermissions(): Promise<boolean> {
    try {
      if (Platform.OS === 'android') {
        const permissions = [
          PermissionsAndroid.PERMISSIONS.ACCESS_FINE_LOCATION,
          PermissionsAndroid.PERMISSIONS.BLUETOOTH_SCAN,
          PermissionsAndroid.PERMISSIONS.BLUETOOTH_CONNECT,
        ];

        const results = await PermissionsAndroid.requestMultiple(permissions);
        
        const allGranted = Object.values(results).every(
          result => result === PermissionsAndroid.RESULTS.GRANTED
        );

        if (!allGranted) {
          Alert.alert(
            'Permisos requeridos',
            'La aplicación necesita permisos de Bluetooth para funcionar correctamente.',
            [{ text: 'OK' }]
          );
          return false;
        }
      }
      
      return true;
    } catch (error) {
      console.error('Error solicitando permisos:', error);
      return false;
    }
  }

  public scanDevices(
    serviceUUIDs?: string[], 
    scanDuration: number = 10000
  ): Observable<BluetoothDevice> {
    if (this.isScanning) {
      console.warn('Ya hay un escaneo en curso');
      return this.scanSubscription.asObservable();
    }

    this.isScanning = true;
    console.log('Iniciando escaneo de dispositivos BLE...');

    this.manager.startDeviceScan(serviceUUIDs, null, (error, device) => {
      if (error) {
        console.error('Error durante escaneo:', error);
        this.scanSubscription.error(error);
        return;
      }

      if (device) {
        const bleDevice: BluetoothDevice = {
          id: device.id,
          name: device.name,
          localName: device.localName,
          rssi: device.rssi || 0,
          serviceUUIDs: device.serviceUUIDs || [],
          manufacturerData: device.manufacturerData,
          serviceData: device.serviceData,
          txPowerLevel: device.txPowerLevel,
          connected: false,
        };

        this.scanSubscription.next(bleDevice);
      }
    });

    // Detener escaneo después del tiempo especificado
    setTimeout(() => {
      this.stopScanning();
    }, scanDuration);

    return this.scanSubscription.asObservable();
  }

  public stopScanning() {
    if (this.isScanning) {
      this.manager.stopDeviceScan();
      this.isScanning = false;
      console.log('Escaneo de dispositivos detenido');
    }
  }

  public async connectToDevice(deviceId: string): Promise<DeviceConnection> {
    try {
      console.log(`Conectando a dispositivo: ${deviceId}`);
      
      const device = this.connectedDevices.get(deviceId);
      if (device) {
        throw new Error('El dispositivo ya está conectado');
      }

      const connection: DeviceConnection = {
        deviceId,
        connected: false,
        connectionState: 'connecting',
        reconnectionAttempts: 0,
        characteristics: new Map(),
      };

      this.deviceConnections.set(deviceId, connection);

      const connectedDevice = await this.manager.connectToDevice(deviceId);
      
      // Descubrir servicios y características
      const services = await connectedDevice.discoverAllServicesAndCharacteristics();
      
      // Configurar monitoreo de cambios en características
      await this.setupCharacteristicMonitoring(connectedDevice);

      this.connectedDevices.set(deviceId, connectedDevice);
      
      connection.connected = true;
      connection.connectionState = 'connected';
      connection.characteristics = await this.getCharacteristicsMap(connectedDevice);

      this.connectionSubscription.next(deviceId);
      
      console.log(`Dispositivo conectado exitosamente: ${deviceId}`);
      return connection;

    } catch (error) {
      console.error(`Error conectando a dispositivo ${deviceId}:`, error);
      
      const connection = this.deviceConnections.get(deviceId);
      if (connection) {
        connection.connected = false;
        connection.connectionState = 'error';
        connection.error = error.message;
        connection.lastError = new Date();
      }
      
      throw error;
    }
  }

  public async disconnectDevice(deviceId: string): Promise<void> {
    try {
      const device = this.connectedDevices.get(deviceId);
      if (!device) {
        throw new Error('Dispositivo no encontrado o ya desconectado');
      }

      await device.cancelConnection();
      
      this.connectedDevices.delete(deviceId);
      this.deviceConnections.delete(deviceId);
      
      console.log(`Dispositivo desconectado: ${deviceId}`);
      this.connectionSubscription.next(deviceId);
      
    } catch (error) {
      console.error(`Error desconectando dispositivo ${deviceId}:`, error);
      throw error;
    }
  }

  public getConnectionState(deviceId: string): ConnectionState | undefined {
    return this.deviceConnections.get(deviceId)?.connectionState;
  }

  public isDeviceConnected(deviceId: string): boolean {
    return this.connectedDevices.has(deviceId);
  }

  public getAllConnectedDevices(): Device[] {
    return Array.from(this.connectedDevices.values());
  }

  public async readCharacteristic(
    deviceId: string, 
    serviceUUID: string, 
    characteristicUUID: string
  ): Promise<Buffer | null> {
    try {
      const device = this.connectedDevices.get(deviceId);
      if (!device) {
        throw new Error('Dispositivo no conectado');
      }

      const characteristic = await device.readCharacteristicForUUID(
        characteristicUUID,
        serviceUUID
      );

      return characteristic.value;
    } catch (error) {
      console.error(`Error leyendo característica ${characteristicUUID}:`, error);
      throw error;
    }
  }

  public async writeCharacteristic(
    deviceId: string,
    serviceUUID: string,
    characteristicUUID: string,
    value: Buffer
  ): Promise<void> {
    try {
      const device = this.connectedDevices.get(deviceId);
      if (!device) {
        throw new Error('Dispositivo no conectado');
      }

      await device.writeCharacteristicWithResponseForUUID(
        characteristicUUID,
        serviceUUID,
        value
      );
    } catch (error) {
      console.error(`Error escribiendo característica ${characteristicUUID}:`, error);
      throw error;
    }
  }

  public async enableNotifications(
    deviceId: string,
    serviceUUID: string,
    characteristicUUID: string
  ): Promise<void> {
    try {
      const device = this.connectedDevices.get(deviceId);
      if (!device) {
        throw new Error('Dispositivo no conectado');
      }

      await device.monitorCharacteristicForUUID(
        characteristicUUID,
        serviceUUID,
        (error, characteristic) => {
          if (error) {
            console.error('Error en notificación:', error);
            return;
          }

          if (characteristic && characteristic.value) {
            this.processSensorData(deviceId, characteristic.value, characteristicUUID);
          }
        }
      );
    } catch (error) {
      console.error(`Error habilitando notificaciones para ${characteristicUUID}:`, error);
      throw error;
    }
  }

  private async setupCharacteristicMonitoring(device: Device) {
    try {
      // Monitorear datos de sensores industriales
      for (const serviceUUID of Object.values(this.SERVICE_UUIDS)) {
        await this.enableNotifications(
          device.id,
          serviceUUID,
          this.CHARACTERISTIC_UUIDS.DATA
        );
      }

      // Monitorear nivel de batería
      await this.enableNotifications(
        device.id,
        this.CHARACTERISTIC_UUIDS.BATTERY,
        this.CHARACTERISTIC_UUIDS.BATTERY
      );

    } catch (error) {
      console.error('Error configurando monitoreo de características:', error);
    }
  }

  private async getCharacteristicsMap(device: Device): Promise<Map<string, Characteristic>> {
    const characteristics = new Map<string, Characteristic>();
    
    try {
      const services = await device.services();
      
      for (const service of services) {
        const serviceCharacteristics = await device.characteristicsForService(service.uuid);
        
        for (const characteristic of serviceCharacteristics) {
          characteristics.set(characteristic.uuid, {
            uuid: characteristic.uuid,
            serviceUUID: service.uuid,
            properties: {
              broadcast: characteristic.isBroadcastable,
              read: characteristic.isReadable,
              writeWithoutResponse: characteristic.isWritableWithResponse,
              write: characteristic.isWritableWithResponse,
              notify: characteristic.isNotifiable,
              indicate: characteristic.isIndicatable,
              authenticatedSignedWrites: false,
              reliableWrite: false,
              writableAuxiliaries: false,
            },
            descriptors: [],
          });
        }
      }
    } catch (error) {
      console.error('Error obteniendo características:', error);
    }
    
    return characteristics;
  }

  private processSensorData(
    deviceId: string, 
    data: Buffer, 
    characteristicUUID: string
  ) {
    try {
      const sensorReading = this.parsers.parseRawData(
        deviceId,
        data,
        characteristicUUID
      );

      if (sensorReading) {
        this.dataSubscription.next(sensorReading);
        
        // Verificar umbrales de alarma
        const alarms = this.alertService.checkThresholds(sensorReading);
        alarms.forEach(alarm => {
          this.alarmSubscription.next(alarm);
        });
      }
    } catch (error) {
      console.error('Error procesando datos del sensor:', error);
    }
  }

  // Observables para eventos
  public onDeviceScanned(): Observable<BluetoothDevice> {
    return this.scanSubscription.asObservable();
  }

  public onDeviceConnected(): Observable<string> {
    return this.connectionSubscription.asObservable().pipe(
      filter(deviceId => this.isDeviceConnected(deviceId))
    );
  }

  public onDeviceDisconnected(): Observable<string> {
    return this.connectionSubscription.asObservable().pipe(
      filter(deviceId => !this.isDeviceConnected(deviceId))
    );
  }

  public onSensorData(): Observable<SensorReading> {
    return this.dataSubscription.asObservable();
  }

  public onAlarm(): Observable<AlarmCondition> {
    return this.alarmSubscription.asObservable();
  }

  public async cleanup(): Promise<void> {
    try {
      this.stopScanning();
      
      // Desconectar todos los dispositivos
      for (const deviceId of this.connectedDevices.keys()) {
        await this.disconnectDevice(deviceId);
      }
      
      this.connectedDevices.clear();
      this.deviceConnections.clear();
      
      console.log('BLE Manager limpiado correctamente');
    } catch (error) {
      console.error('Error durante la limpieza:', error);
    }
  }
}