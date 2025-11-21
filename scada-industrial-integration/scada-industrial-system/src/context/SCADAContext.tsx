import React, { createContext, useContext, useState, useEffect, ReactNode } from 'react';
import { SupabaseClient } from '@supabase/supabase-js';
import toast from 'react-hot-toast';

interface SCADAContextType {
  supabase: SupabaseClient;
  devices: Device[];
  tags: Tag[];
  alarms: Alarm[];
  users: User[];
  currentUser: User | null;
  isConnected: boolean;
  connectionStatus: string;
  
  // Device functions
  connectDevice: (device: Partial<Device>) => Promise<void>;
  disconnectDevice: (deviceId: string) => Promise<void>;
  refreshDevices: () => Promise<void>;
  
  // Tag functions
  createTag: (tag: Partial<Tag>) => Promise<void>;
  updateTag: (tagId: string, updates: Partial<Tag>) => Promise<void>;
  deleteTag: (tagId: string) => Promise<void>;
  refreshTags: () => Promise<void>;
  
  // Alarm functions
  acknowledgeAlarm: (alarmId: string) => Promise<void>;
  clearAlarm: (alarmId: string) => Promise<void>;
  getActiveAlarms: () => Promise<void>;
  
  // User functions
  setCurrentUser: (user: User | null) => void;
  logout: () => void;
}

interface Device {
  id: string;
  name: string;
  protocol: string;
  ip_address: string;
  port: number;
  status: string;
  last_connected: string | null;
  device_info: any;
  created_at: string;
  updated_at: string;
}

interface Tag {
  id: string;
  device_id: string;
  tag_name: string;
  tag_type: string;
  data_type: string;
  description: string;
  address: string;
  quality: string;
  scan_rate: number;
  enabled: boolean;
  created_at: string;
  updated_at: string;
  current_value?: number;
  timestamp?: string;
}

interface Alarm {
  id: string;
  tag_id: string;
  alarm_type: string;
  condition_type: string;
  threshold_value: number;
  message: string;
  severity: string;
  active: boolean;
  acknowledged: boolean;
  acknowledged_by: string | null;
  acknowledged_at: string | null;
  created_at: string;
  updated_at: string;
}

interface User {
  id: string;
  username: string;
  email: string;
  role: string;
  permissions: any;
  is_active: boolean;
  last_login: string | null;
  created_at: string;
  updated_at: string;
}

const SCADAContext = createContext<SCADAContextType | undefined>(undefined);

export const useSCADA = () => {
  const context = useContext(SCADAContext);
  if (context === undefined) {
    throw new Error('useSCADA debe ser usado dentro de un SCADAProvider');
  }
  return context;
};

interface SCADAProviderProps {
  children: ReactNode;
  supabase: SupabaseClient;
}

export const SCADAProvider: React.FC<SCADAProviderProps> = ({ children, supabase }) => {
  const [devices, setDevices] = useState<Device[]>([]);
  const [tags, setTags] = useState<Tag[]>([]);
  const [alarms, setAlarms] = useState<Alarm[]>([]);
  const [users, setUsers] = useState<User[]>([]);
  const [currentUser, setCurrentUser] = useState<User | null>(null);
  const [isConnected, setIsConnected] = useState(false);
  const [connectionStatus, setConnectionStatus] = useState('Desconectado');

  // Funciones de dispositivo
  const connectDevice = async (device: Partial<Device>) => {
    try {
      setConnectionStatus('Conectando...');
      
      // Simular conexión según el protocolo
      const protocol = device.protocol;
      let endpoint = '';
      
      switch (protocol) {
        case 'OPC-UA':
          endpoint = `https://acrbnuaggpldadqbrlzm.supabase.co/functions/v1/opcua-connector`;
          break;
        case 'Modbus':
          endpoint = `https://acrbnuaggpldadqbrlzm.supabase.co/functions/v1/modbus-connector`;
          break;
        case 'DNP3':
          endpoint = `https://acrbnuaggpldadqbrlzm.supabase.co/functions/v1/dnp3-connector`;
          break;
        case 'IEC-61850':
          endpoint = `https://acrbnuaggpldadqbrlzm.supabase.co/functions/v1/iec61850-connector`;
          break;
        default:
          throw new Error('Protocolo no soportado');
      }

      const response = await fetch(endpoint, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({
          action: 'connect',
          deviceId: device.id,
          ipAddress: device.ip_address,
          port: device.port,
          endpointUrl: `opc.tcp://${device.ip_address}:${device.port}`
        }),
      });

      const result = await response.json();
      
      if (result.success) {
        setIsConnected(true);
        setConnectionStatus('Conectado');
        toast.success(`Dispositivo ${device.name} conectado correctamente`);
        
        // Actualizar estado en la base de datos
        await updateDeviceStatus(device.id!, 'connected');
        await refreshDevices();
      } else {
        throw new Error(result.error?.message || 'Error de conexión');
      }
    } catch (error) {
      setIsConnected(false);
      setConnectionStatus('Error de conexión');
      toast.error(`Error conectando dispositivo: ${error}`);
    }
  };

  const disconnectDevice = async (deviceId: string) => {
    try {
      setConnectionStatus('Desconectando...');
      
      // Simular desconexión
      setIsConnected(false);
      setConnectionStatus('Desconectado');
      
      await updateDeviceStatus(deviceId, 'disconnected');
      await refreshDevices();
      
      toast.success('Dispositivo desconectado correctamente');
    } catch (error) {
      toast.error('Error desconectando dispositivo');
    }
  };

  const refreshDevices = async () => {
    try {
      const { data, error } = await supabase
        .from('scada_devices')
        .select('*')
        .order('created_at', { ascending: false });

      if (error) throw error;
      setDevices(data || []);
    } catch (error) {
      toast.error('Error cargando dispositivos');
    }
  };

  const updateDeviceStatus = async (deviceId: string, status: string) => {
    const { error } = await supabase
      .from('scada_devices')
      .update({ 
        status, 
        last_connected: status === 'connected' ? new Date().toISOString() : null,
        updated_at: new Date().toISOString()
      })
      .eq('id', deviceId);

    if (error) {
      console.error('Error actualizando estado del dispositivo:', error);
    }
  };

  // Funciones de tags
  const createTag = async (tag: Partial<Tag>) => {
    try {
      const { error } = await supabase
        .from('scada_tags')
        .insert([tag]);

      if (error) throw error;
      
      toast.success('Tag creado correctamente');
      await refreshTags();
    } catch (error) {
      toast.error('Error creando tag');
    }
  };

  const updateTag = async (tagId: string, updates: Partial<Tag>) => {
    try {
      const { error } = await supabase
        .from('scada_tags')
        .update({ ...updates, updated_at: new Date().toISOString() })
        .eq('id', tagId);

      if (error) throw error;
      
      toast.success('Tag actualizado correctamente');
      await refreshTags();
    } catch (error) {
      toast.error('Error actualizando tag');
    }
  };

  const deleteTag = async (tagId: string) => {
    try {
      const { error } = await supabase
        .from('scada_tags')
        .delete()
        .eq('id', tagId);

      if (error) throw error;
      
      toast.success('Tag eliminado correctamente');
      await refreshTags();
    } catch (error) {
      toast.error('Error eliminando tag');
    }
  };

  const refreshTags = async () => {
    try {
      const { data, error } = await supabase
        .from('scada_tags')
        .select('*')
        .order('created_at', { ascending: false });

      if (error) throw error;
      
      // Simular valores actuales de tags
      const tagsWithValues = (data || []).map(tag => ({
        ...tag,
        current_value: Math.random() * 100,
        timestamp: new Date().toISOString()
      }));
      
      setTags(tagsWithValues);
    } catch (error) {
      toast.error('Error cargando tags');
    }
  };

  // Funciones de alarmas
  const acknowledgeAlarm = async (alarmId: string) => {
    try {
      const response = await fetch(`https://acrbnuaggpldadqbrlzm.supabase.co/functions/v1/alarm-manager`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({
          action: 'acknowledge_alarm',
          alarmId: alarmId,
          userId: currentUser?.id || 'current-user'
        }),
      });

      const result = await response.json();
      
      if (result.success) {
        toast.success('Alarma reconocida correctamente');
        await getActiveAlarms();
      } else {
        throw new Error(result.error?.message || 'Error reconociendo alarma');
      }
    } catch (error) {
      toast.error('Error reconociendo alarma');
    }
  };

  const clearAlarm = async (alarmId: string) => {
    try {
      const response = await fetch(`https://acrbnuaggpldadqbrlzm.supabase.co/functions/v1/alarm-manager`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({
          action: 'clear_alarm',
          alarmId: alarmId
        }),
      });

      const result = await response.json();
      
      if (result.success) {
        toast.success('Alarma limpiada correctamente');
        await getActiveAlarms();
      } else {
        throw new Error(result.error?.message || 'Error limpiando alarma');
      }
    } catch (error) {
      toast.error('Error limpiando alarma');
    }
  };

  const getActiveAlarms = async () => {
    try {
      const response = await fetch(`https://acrbnuaggpldadqbrlzm.supabase.co/functions/v1/alarm-manager`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({
          action: 'get_active_alarms',
          filters: { active: true }
        }),
      });

      const result = await response.json();
      
      if (result.success) {
        setAlarms(result.data.alarms || []);
      }
    } catch (error) {
      console.error('Error cargando alarmas:', error);
    }
  };

  // Funciones de usuario
  const logout = () => {
    setCurrentUser(null);
    toast.success('Sesión cerrada correctamente');
  };

  // Inicialización
  useEffect(() => {
    refreshDevices();
    refreshTags();
    getActiveAlarms();
    
    // Simular usuario actual
    setCurrentUser({
      id: '1',
      username: 'operador_industrial',
      email: 'operador@empresa.com',
      role: 'operator',
      permissions: { read: true, write: true, admin: false },
      is_active: true,
      last_login: new Date().toISOString(),
      created_at: new Date().toISOString(),
      updated_at: new Date().toISOString()
    });

    // Actualizar datos cada 5 segundos
    const interval = setInterval(() => {
      refreshTags();
      getActiveAlarms();
    }, 5000);

    return () => clearInterval(interval);
  }, []);

  const value: SCADAContextType = {
    supabase,
    devices,
    tags,
    alarms,
    users,
    currentUser,
    isConnected,
    connectionStatus,
    connectDevice,
    disconnectDevice,
    refreshDevices,
    createTag,
    updateTag,
    deleteTag,
    refreshTags,
    acknowledgeAlarm,
    clearAlarm,
    getActiveAlarms,
    setCurrentUser,
    logout,
  };

  return (
    <SCADAContext.Provider value={value}>
      {children}
    </SCADAContext.Provider>
  );
};