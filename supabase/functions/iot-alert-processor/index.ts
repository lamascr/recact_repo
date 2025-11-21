// Edge Function: iot-alert-processor
// Procesador de alertas IoT con notificaciones push geolocalizadas

Deno.serve(async (req) => {
  const corsHeaders = {
    'Access-Control-Allow-Origin': '*',
    'Access-Control-Allow-Headers': 'authorization, x-client-info, apikey, content-type',
    'Access-Control-Allow-Methods': 'POST, GET, OPTIONS, PUT, DELETE, PATCH',
    'Access-Control-Max-Age': '86400',
    'Access-Control-Allow-Credentials': 'false'
  };

  if (req.method === 'OPTIONS') {
    return new Response(null, { status: 200, headers: corsHeaders });
  }

  try {
    const { 
      action,
      device_id,
      sensor_data,
      location_data = {}
    } = await req.json();

    const supabaseUrl = Deno.env.get('SUPABASE_URL')!;
    const supabaseServiceKey = Deno.env.get('SUPABASE_SERVICE_ROLE_KEY')!;

    let result = {};

    switch (action) {
      case 'process_sensor_data':
        result = await processSensorData(supabaseUrl, supabaseServiceKey, device_id, sensor_data, location_data);
        break;
      
      case 'check_device_status':
        result = await checkDeviceStatus(supabaseUrl, supabaseServiceKey, device_id);
        break;
      
      case 'send_maintenance_alert':
        result = await sendMaintenanceAlert(supabaseUrl, supabaseServiceKey, device_id, sensor_data);
        break;
      
      case 'generate_iot_report':
        result = await generateIoTReport(supabaseUrl, supabaseServiceKey);
        break;
      
      default:
        throw new Error(`Acción no válida: ${action}`);
    }

    return new Response(JSON.stringify({ success: true, data: result }), {
      headers: { ...corsHeaders, 'Content-Type': 'application/json' }
    });

  } catch (error) {
    console.error('Error procesando alertas IoT:', error);
    
    return new Response(JSON.stringify({
      error: {
        code: 'IOT_ALERT_PROCESSOR_ERROR',
        message: error.message
      }
    }), {
      status: 500,
      headers: { ...corsHeaders, 'Content-Type': 'application/json' }
    });
  }
});

// Procesar datos de sensor IoT
async function processSensorData(supabaseUrl: string, serviceKey: string, deviceId: string, sensorData: any, locationData: any) {
  // Obtener información del dispositivo
  const deviceResponse = await fetch(
    `${supabaseUrl}/rest/v1/iot_devices?device_id=eq.${deviceId}&select=*`,
    {
      headers: {
        'Authorization': `Bearer ${serviceKey}`,
        'apikey': serviceKey
      }
    }
  );

  const devices = await deviceResponse.json();
  if (devices.length === 0) {
    throw new Error('Dispositivo IoT no encontrado');
  }

  const device = devices[0];
  const alerts = [];

  // Procesar diferentes tipos de sensores
  switch (device.sensor_type) {
    case 'temperature':
      alerts.push(...await processTemperatureSensor(supabaseUrl, serviceKey, device, sensorData, locationData));
      break;
    
    case 'pressure':
      alerts.push(...await processPressureSensor(supabaseUrl, serviceKey, device, sensorData, locationData));
      break;
    
    case 'vibration':
      alerts.push(...await processVibrationSensor(supabaseUrl, serviceKey, device, sensorData, locationData));
      break;
    
    case 'flow':
      alerts.push(...await processFlowSensor(supabaseUrl, serviceKey, device, sensorData, locationData));
      break;
    
    case 'humidity':
      alerts.push(...await processHumiditySensor(supabaseUrl, serviceKey, device, sensorData, locationData));
      break;
    
    default:
      alerts.push(...await processGenericSensor(supabaseUrl, serviceKey, device, sensorData, locationData));
  }

  // Enviar notificaciones push para alertas críticas
  const criticalAlerts = alerts.filter(a => a.severity === 'critical');
  if (criticalAlerts.length > 0) {
    for (const alert of criticalAlerts) {
      await sendIoTAlertNotification(supabaseUrl, serviceKey, alert);
    }
  }

  // Registrar datos del sensor
  await logSensorData(supabaseUrl, serviceKey, deviceId, sensorData, locationData);

  return {
    device_id: deviceId,
    device_name: device.device_name,
    sensor_type: device.sensor_type,
    alerts_generated: alerts.length,
    alerts: alerts,
    data_logged: true,
    processed_at: new Date().toISOString()
  };
}

// Procesar sensor de temperatura
async function processTemperatureSensor(supabaseUrl: string, serviceKey: string, device: any, sensorData: any, locationData: any) {
  const alerts = [];
  const { temperature } = sensorData;
  const { min_threshold, max_threshold, critical_min, critical_max } = device.thresholds || {};

  if (critical_max && temperature >= critical_max) {
    alerts.push(await createIoTAlert(supabaseUrl, serviceKey, {
      ...device,
      alert_type: 'critical_temperature_high',
      severity: 'critical',
      message: `Temperatura crítica: ${temperature}°C (crítico: ≥${critical_max}°C)`,
      sensor_value: temperature,
      threshold_value: critical_max
    }));
  } else if (critical_min && temperature <= critical_min) {
    alerts.push(await createIoTAlert(supabaseUrl, serviceKey, {
      ...device,
      alert_type: 'critical_temperature_low',
      severity: 'critical',
      message: `Temperatura crítica baja: ${temperature}°C (crítico: ≤${critical_min}°C)`,
      sensor_value: temperature,
      threshold_value: critical_min
    }));
  } else if (max_threshold && temperature >= max_threshold) {
    alerts.push(await createIoTAlert(supabaseUrl, serviceKey, {
      ...device,
      alert_type: 'temperature_high',
      severity: 'high',
      message: `Temperatura alta: ${temperature}°C (máximo: ${max_threshold}°C)`,
      sensor_value: temperature,
      threshold_value: max_threshold
    }));
  } else if (min_threshold && temperature <= min_threshold) {
    alerts.push(await createIoTAlert(supabaseUrl, serviceKey, {
      ...device,
      alert_type: 'temperature_low',
      severity: 'high',
      message: `Temperatura baja: ${temperature}°C (mínimo: ${min_threshold}°C)`,
      sensor_value: temperature,
      threshold_value: min_threshold
    }));
  }

  // Verificar cambios bruscos de temperatura
  await checkTemperatureFluctuation(supabaseUrl, serviceKey, device, temperature, alerts);

  return alerts;
}

// Procesar sensor de presión
async function processPressureSensor(supabaseUrl: string, serviceKey: string, device: any, sensorData: any, locationData: any) {
  const alerts = [];
  const { pressure } = sensorData;
  const { min_threshold, max_threshold, critical_min, critical_max } = device.thresholds || {};

  if (critical_max && pressure >= critical_max) {
    alerts.push(await createIoTAlert(supabaseUrl, serviceKey, {
      ...device,
      alert_type: 'critical_pressure_high',
      severity: 'critical',
      message: `Presión crítica: ${pressure} bar (crítico: ≥${critical_max} bar)`,
      sensor_value: pressure,
      threshold_value: critical_max
    }));
  } else if (critical_min && pressure <= critical_min) {
    alerts.push(await createIoTAlert(supabaseUrl, serviceKey, {
      ...device,
      alert_type: 'critical_pressure_low',
      severity: 'critical',
      message: `Presión crítica baja: ${pressure} bar (crítico: ≤${critical_min} bar)`,
      sensor_value: pressure,
      threshold_value: critical_min
    }));
  } else if (max_threshold && pressure >= max_threshold) {
    alerts.push(await createIoTAlert(supabaseUrl, serviceKey, {
      ...device,
      alert_type: 'pressure_high',
      severity: 'high',
      message: `Presión alta: ${pressure} bar (máximo: ${max_threshold} bar)`,
      sensor_value: pressure,
      threshold_value: max_threshold
    }));
  } else if (min_threshold && pressure <= min_threshold) {
    alerts.push(await createIoTAlert(supabaseUrl, serviceKey, {
      ...device,
      alert_type: 'pressure_low',
      severity: 'high',
      message: `Presión baja: ${pressure} bar (mínimo: ${min_threshold} bar)`,
      sensor_value: pressure,
      threshold_value: min_threshold
    }));
  }

  return alerts;
}

// Procesar sensor de vibración
async function processVibrationSensor(supabaseUrl: string, serviceKey: string, device: any, sensorData: any, locationData: any) {
  const alerts = [];
  const { vibration_level } = sensorData;
  const { max_threshold, critical_threshold } = device.thresholds || {};

  if (critical_threshold && vibration_level >= critical_threshold) {
    alerts.push(await createIoTAlert(supabaseUrl, serviceKey, {
      ...device,
      alert_type: 'critical_vibration',
      severity: 'critical',
      message: `Vibración crítica detectada: ${vibration_level} mm/s (crítico: ${critical_threshold} mm/s)`,
      sensor_value: vibration_level,
      threshold_value: critical_threshold
    }));
  } else if (max_threshold && vibration_level >= max_threshold) {
    alerts.push(await createIoTAlert(supabaseUrl, serviceKey, {
      ...device,
      alert_type: 'vibration_high',
      severity: 'high',
      message: `Vibración alta: ${vibration_level} mm/s (máximo: ${max_threshold} mm/s)`,
      sensor_value: vibration_level,
      threshold_value: max_threshold
    }));
  }

  return alerts;
}

// Procesar sensor de flujo
async function processFlowSensor(supabaseUrl: string, serviceKey: string, device: any, sensorData: any, locationData: any) {
  const alerts = [];
  const { flow_rate } = sensorData;
  const { min_threshold, max_threshold } = device.thresholds || {};

  if (max_threshold && flow_rate >= max_threshold) {
    alerts.push(await createIoTAlert(supabaseUrl, serviceKey, {
      ...device,
      alert_type: 'flow_rate_high',
      severity: 'medium',
      message: `Flujo alto: ${flow_rate} L/min (máximo: ${max_threshold} L/min)`,
      sensor_value: flow_rate,
      threshold_value: max_threshold
    }));
  } else if (min_threshold && flow_rate <= min_threshold) {
    alerts.push(await createIoTAlert(supabaseUrl, serviceKey, {
      ...device,
      alert_type: 'flow_rate_low',
      severity: 'high',
      message: `Flujo bajo: ${flow_rate} L/min (mínimo: ${min_threshold} L/min)`,
      sensor_value: flow_rate,
      threshold_value: min_threshold
    }));
  }

  return alerts;
}

// Procesar sensor de humedad
async function processHumiditySensor(supabaseUrl: string, serviceKey: string, device: any, sensorData: any, locationData: any) {
  const alerts = [];
  const { humidity } = sensorData;
  const { min_threshold, max_threshold } = device.thresholds || {};

  if (max_threshold && humidity >= max_threshold) {
    alerts.push(await createIoTAlert(supabaseUrl, serviceKey, {
      ...device,
      alert_type: 'humidity_high',
      severity: 'medium',
      message: `Humedad alta: ${humidity}% (máximo: ${max_threshold}%)`,
      sensor_value: humidity,
      threshold_value: max_threshold
    }));
  } else if (min_threshold && humidity <= min_threshold) {
    alerts.push(await createIoTAlert(supabaseUrl, serviceKey, {
      ...device,
      alert_type: 'humidity_low',
      severity: 'medium',
      message: `Humedad baja: ${humidity}% (mínimo: ${min_threshold}%)`,
      sensor_value: humidity,
      threshold_value: min_threshold
    }));
  }

  return alerts;
}

// Procesar sensor genérico
async function processGenericSensor(supabaseUrl: string, serviceKey: string, device: any, sensorData: any, locationData: any) {
  const alerts = [];
  
  // Detectar valores fuera de rango
  for (const [sensorKey, value] of Object.entries(sensorData)) {
    if (typeof value === 'number') {
      const thresholds = device.thresholds?.[sensorKey];
      if (thresholds) {
        if (thresholds.critical_max && value >= thresholds.critical_max) {
          alerts.push(await createIoTAlert(supabaseUrl, serviceKey, {
            ...device,
            alert_type: `critical_${sensorKey}_high`,
            severity: 'critical',
            message: `${sensorKey} crítico: ${value} (crítico: ≥${thresholds.critical_max})`,
            sensor_value: value,
            threshold_value: thresholds.critical_max
          }));
        } else if (thresholds.max && value >= thresholds.max) {
          alerts.push(await createIoTAlert(supabaseUrl, serviceKey, {
            ...device,
            alert_type: `${sensorKey}_high`,
            severity: 'high',
            message: `${sensorKey} alto: ${value} (máximo: ${thresholds.max})`,
            sensor_value: value,
            threshold_value: thresholds.max
          }));
        } else if (thresholds.critical_min && value <= thresholds.critical_min) {
          alerts.push(await createIoTAlert(supabaseUrl, serviceKey, {
            ...device,
            alert_type: `critical_${sensorKey}_low`,
            severity: 'critical',
            message: `${sensorKey} crítico bajo: ${value} (crítico: ≤${thresholds.critical_min})`,
            sensor_value: value,
            threshold_value: thresholds.critical_min
          }));
        } else if (thresholds.min && value <= thresholds.min) {
          alerts.push(await createIoTAlert(supabaseUrl, serviceKey, {
            ...device,
            alert_type: `${sensorKey}_low`,
            severity: 'high',
            message: `${sensorKey} bajo: ${value} (mínimo: ${thresholds.min})`,
            sensor_value: value,
            threshold_value: thresholds.min
          }));
        }
      }
    }
  }

  return alerts;
}

// Verificar fluctuación de temperatura
async function checkTemperatureFluctuation(supabaseUrl: string, serviceKey: string, device: any, currentTemp: number, alerts: any[]) {
  // Obtener datos de las últimas horas para analizar fluctuación
  const dataResponse = await fetch(
    `${supabaseUrl}/rest/v1/iot_sensor_data?device_id=eq.${device.device_id}&order=created_at.desc&limit=10`,
    {
      headers: {
        'Authorization': `Bearer ${serviceKey}`,
        'apikey': serviceKey
      }
    }
  );

  const recentData = await dataResponse.json();
  if (recentData.length < 3) return;

  const temps = recentData
    .map(d => parseFloat(d.data?.temperature || 0))
    .filter(t => t > 0);

  if (temps.length < 3) return;

  // Calcular variación máxima
  const maxTemp = Math.max(...temps);
  const minTemp = Math.min(...temps);
  const fluctuation = maxTemp - minTemp;

  if (fluctuation > 5) { // Variación de más de 5 grados
    alerts.push(await createIoTAlert(supabaseUrl, serviceKey, {
      ...device,
      alert_type: 'temperature_fluctuation',
      severity: 'medium',
      message: `Fluctuación de temperatura detectada: ${fluctuation.toFixed(1)}°C de variación`,
      sensor_value: fluctuation,
      threshold_value: 5
    }));
  }
}

// Crear alerta IoT
async function createIoTAlert(supabaseUrl: string, serviceKey: string, alertData: any) {
  // Verificar si ya existe una alerta activa similar
  const existingAlertResponse = await fetch(
    `${supabaseUrl}/rest/v1/iot_alerts?device_id=eq.${alertData.device_id}&alert_type=eq.${alertData.alert_type}&is_active=eq.true&select=id`,
    {
      headers: {
        'Authorization': `Bearer ${serviceKey}`,
        'apikey': serviceKey
      }
    }
  );

  const existingAlerts = await existingAlertResponse.json();

  const alert = {
    device_id: alertData.device_id,
    device_name: alertData.device_name,
    sensor_type: alertData.sensor_type,
    alert_type: alertData.alert_type,
    severity: alertData.severity,
    message: alertData.message,
    sensor_value: alertData.sensor_value,
    threshold_value: alertData.threshold_value,
    location_id: alertData.location_id,
    is_active: true,
    acknowledged: false
  };

  if (existingAlerts.length > 0) {
    // Actualizar alerta existente
    await fetch(`${supabaseUrl}/rest/v1/iot_alerts?id=eq.${existingAlerts[0].id}`, {
      method: 'PATCH',
      headers: {
        'Authorization': `Bearer ${serviceKey}`,
        'apikey': serviceKey,
        'Content-Type': 'application/json'
      },
      body: JSON.stringify({
        ...alert,
        updated_at: new Date().toISOString()
      })
    });

    return {
      ...alert,
      alert_id: existingAlerts[0].id,
      action: 'updated'
    };
  } else {
    // Crear nueva alerta
    const createResponse = await fetch(`${supabaseUrl}/rest/v1/iot_alerts`, {
      method: 'POST',
      headers: {
        'Authorization': `Bearer ${serviceKey}`,
        'apikey': serviceKey,
        'Content-Type': 'application/json'
      },
      body: JSON.stringify(alert)
    });

    const created = await createResponse.json();

    return {
      ...alert,
      alert_id: created[0]?.id,
      action: 'created'
    };
  }
}

// Enviar notificación push de alerta IoT
async function sendIoTAlertNotification(supabaseUrl: string, serviceKey: string, alertData: any) {
  try {
    const notificationResponse = await fetch(`${supabaseUrl}/functions/v1/geolocated-push-notifications`, {
      method: 'POST',
      headers: {
        'Authorization': `Bearer ${serviceKey}`,
        'Content-Type': 'application/json'
      },
      body: JSON.stringify({
        action: 'send_iot_alert',
        notification_data: {
          device_id: alertData.device_id,
          device_name: alertData.device_name,
          sensor_type: alertData.sensor_type,
          sensor_value: alertData.sensor_value,
          threshold_value: alertData.threshold_value,
          location_id: alertData.location_id,
          severity: alertData.severity
        }
      })
    });

    return await notificationResponse.json();
  } catch (error) {
    console.error('Error enviando notificación IoT:', error);
    throw error;
  }
}

// Registrar datos del sensor
async function logSensorData(supabaseUrl: string, serviceKey: string, deviceId: string, sensorData: any, locationData: any) {
  try {
    await fetch(`${supabaseUrl}/rest/v1/iot_sensor_data`, {
      method: 'POST',
      headers: {
        'Authorization': `Bearer ${serviceKey}`,
        'apikey': serviceKey,
        'Content-Type': 'application/json'
      },
      body: JSON.stringify({
        device_id: deviceId,
        sensor_data: sensorData,
        location_data: locationData,
        recorded_at: new Date().toISOString()
      })
    });
  } catch (error) {
    console.error('Error registrando datos del sensor:', error);
  }
}

// Verificar estado del dispositivo
async function checkDeviceStatus(supabaseUrl: string, serviceKey: string, deviceId: string) {
  const deviceResponse = await fetch(
    `${supabaseUrl}/rest/v1/iot_devices?device_id=eq.${deviceId}&select=*`,
    {
      headers: {
        'Authorization': `Bearer ${serviceKey}`,
        'apikey': serviceKey
      }
    }
  );

  const devices = await deviceResponse.json();
  if (devices.length === 0) {
    throw new Error('Dispositivo no encontrado');
  }

  const device = devices[0];
  
  // Verificar si el dispositivo ha enviado datos recientemente
  const dataResponse = await fetch(
    `${supabaseUrl}/rest/v1/iot_sensor_data?device_id=eq.${deviceId}&order=recorded_at.desc&limit=1`,
    {
      headers: {
        'Authorization': `Bearer ${serviceKey}`,
        'apikey': serviceKey
      }
    }
  );

  const recentData = await dataResponse.json();
  const lastDataTime = recentData.length > 0 ? new Date(recentData[0].recorded_at) : null;
  const timeSinceLastData = lastDataTime ? Date.now() - lastDataTime.getTime() : null;
  const isOffline = timeSinceLastData ? timeSinceLastData > 15 * 60 * 1000 : true; // 15 minutos

  // Verificar alertas activas
  const alertsResponse = await fetch(
    `${supabaseUrl}/rest/v1/iot_alerts?device_id=eq.${deviceId}&is_active=eq.true&select=*`,
    {
      headers: {
        'Authorization': `Bearer ${serviceKey}`,
        'apikey': serviceKey
      }
    }
  );

  const activeAlerts = await alertsResponse.json();

  return {
    device_id: deviceId,
    device_name: device.device_name,
    status: isOffline ? 'offline' : 'online',
    last_data_received: lastDataTime?.toISOString() || null,
    minutes_since_last_data: timeSinceLastData ? Math.floor(timeSinceLastData / (1000 * 60)) : null,
    active_alerts: activeAlerts.length,
    alerts: activeAlerts,
    battery_level: recentData.length > 0 ? recentData[0].battery_level : null,
    signal_strength: recentData.length > 0 ? recentData[0].signal_strength : null,
    checked_at: new Date().toISOString()
  };
}

// Enviar alerta de mantenimiento
async function sendMaintenanceAlert(supabaseUrl: string, serviceKey: string, deviceId: string, sensorData: any) {
  const deviceResponse = await fetch(
    `${supabaseUrl}/rest/v1/iot_devices?device_id=eq.${deviceId}&select=*`,
    {
      headers: {
        'Authorization': `Bearer ${serviceKey}`,
        'apikey': serviceKey
      }
    }
  );

  const devices = await deviceResponse.json();
  if (devices.length === 0) {
    throw new Error('Dispositivo no encontrado');
  }

  const device = devices[0];
  
  // Calcular días desde última maintenance
  const lastMaintenance = new Date(device.last_maintenance_date || device.created_at);
  const daysSinceMaintenance = Math.floor((Date.now() - lastMaintenance.getTime()) / (1000 * 60 * 60 * 24));
  const maintenanceInterval = device.maintenance_interval_days || 30;

  if (daysSinceMaintenance >= maintenanceInterval) {
    const alertData = {
      device_id: deviceId,
      device_name: device.device_name,
      sensor_type: device.sensor_type,
      alert_type: 'maintenance_due',
      severity: 'medium',
      message: `Mantenimiento programado: ${device.device_name} requiere mantenimiento (último: hace ${daysSinceMaintenance} días)`,
      sensor_value: daysSinceMaintenance,
      threshold_value: maintenanceInterval,
      location_id: device.location_id
    };

    await createIoTAlert(supabaseUrl, serviceKey, alertData);
    await sendIoTAlertNotification(supabaseUrl, serviceKey, alertData);

    return {
      device_id: deviceId,
      maintenance_status: 'due',
      days_overdue: daysSinceMaintenance - maintenanceInterval,
      alert_sent: true,
      checked_at: new Date().toISOString()
    };
  }

  return {
    device_id: deviceId,
    maintenance_status: 'ok',
    days_until_due: maintenanceInterval - daysSinceMaintenance,
    alert_sent: false,
    checked_at: new Date().toISOString()
  };
}

// Generar reporte IoT
async function generateIoTReport(supabaseUrl: string, serviceKey: string) {
  // Obtener todas las alertas IoT activas
  const alertsResponse = await fetch(
    `${supabaseUrl}/rest/v1/iot_alerts?is_active=eq.true&select=*`,
    {
      headers: {
        'Authorization': `Bearer ${serviceKey}`,
        'apikey': serviceKey
      }
    }
  );

  const alerts = await alertsResponse.json();

  // Obtener dispositivos
  const devicesResponse = await fetch(
    `${supabaseUrl}/rest/v1/iot_devices?select=*`,
    {
      headers: {
        'Authorization': `Bearer ${serviceKey}`,
        'apikey': serviceKey
      }
    }
  );

  const devices = await devicesResponse.json();

  // Categorizar alertas por tipo y severidad
  const categorizedAlerts = {
    critical: alerts.filter(a => a.severity === 'critical'),
    high: alerts.filter(a => a.severity === 'high'),
    medium: alerts.filter(a => a.severity === 'medium'),
    low: alerts.filter(a => a.severity === 'low')
  };

  const alertTypes = {};
  alerts.forEach(alert => {
    alertTypes[alert.alert_type] = (alertTypes[alert.alert_type] || 0) + 1;
  });

  return {
    report_date: new Date().toISOString(),
    summary: {
      total_devices: devices.length,
      total_alerts: alerts.length,
      critical_alerts: categorizedAlerts.critical.length,
      high_alerts: categorizedAlerts.high.length,
      medium_alerts: categorizedAlerts.medium.length,
      low_alerts: categorizedAlerts.low.length,
      devices_by_type: devices.reduce((acc, device) => {
        acc[device.sensor_type] = (acc[device.sensor_type] || 0) + 1;
        return acc;
      }, {})
    },
    alerts_by_severity: categorizedAlerts,
    alerts_by_type: alertTypes,
    recommendations: generateIoTRecommendations(alerts, devices)
  };
}

// Generar recomendaciones IoT
function generateIoTRecommendations(alerts: any[], devices: any[]) {
  const recommendations = [];

  const criticalCount = alerts.filter(a => a.severity === 'critical').length;
  if (criticalCount > 0) {
    recommendations.push({
      priority: 'high',
      category: 'immediate_action',
      message: `${criticalCount} alertas críticas requieren atención inmediata`,
      action: 'review_critical_iot_alerts'
    });
  }

  const temperatureAlerts = alerts.filter(a => a.alert_type.includes('temperature'));
  if (temperatureAlerts.length > 5) {
    recommendations.push({
      priority: 'medium',
      category: 'temperature_control',
      message: `${temperatureAlerts.length} alertas de temperatura detectadas`,
      action: 'check_hvac_systems'
    });
  }

  const vibrationAlerts = alerts.filter(a => a.alert_type.includes('vibration'));
  if (vibrationAlerts.length > 0) {
    recommendations.push({
      priority: 'medium',
      category: 'equipment_maintenance',
      message: `${vibrationAlerts.length} alertas de vibración - posible desgaste de equipos`,
      action: 'schedule_equipment_inspection'
    });
  }

  return recommendations;
}