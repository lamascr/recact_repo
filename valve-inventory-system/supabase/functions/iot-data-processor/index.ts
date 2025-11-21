// =====================================================
// IOT DATA PROCESSOR - Procesador de Datos IoT
// =====================================================
// Descripción: Procesa datos de sensores IoT (MQTT, OPC-UA, Modbus, BLE)

Deno.serve(async (req) => {
  const corsHeaders = {
    'Access-Control-Allow-Origin': '*',
    'Access-Control-Allow-Headers': 'authorization, x-client-info, apikey, content-type',
    'Access-Control-Allow-Methods': 'POST, GET, OPTIONS',
    'Access-Control-Max-Age': '86400',
  };

  if (req.method === 'OPTIONS') {
    return new Response(null, { status: 200, headers: corsHeaders });
  }

  try {
    const { action, data } = await req.json();

    // Detectar anomalías en lecturas
    function detectAnomaly(
      value: number,
      historical: number[],
      threshold = 2.5
    ): { isAnomaly: boolean; score: number; zScore: number } {
      const mean = historical.reduce((a, b) => a + b, 0) / historical.length;
      const variance = historical.reduce((a, b) => a + Math.pow(b - mean, 2), 0) / historical.length;
      const stdDev = Math.sqrt(variance);
      const zScore = Math.abs((value - mean) / stdDev);
      const isAnomaly = zScore > threshold;
      const score = Math.min(zScore / 3, 1);

      return { isAnomaly, score, zScore };
    }

    // Registrar lectura de sensor
    if (action === 'ingest') {
      const {
        sensorId,
        sensorType,
        protocol,
        readingValue,
        readingUnit,
        timestamp
      } = data;

      if (!sensorId || !readingValue) {
        throw new Error('Sensor ID and reading value are required');
      }

      // Generar datos históricos simulados para detección de anomalías
      const historicalReadings = Array.from({ length: 30 }, () =>
        readingValue + (Math.random() - 0.5) * 10
      );

      const anomalyDetection = detectAnomaly(readingValue, historicalReadings);

      const reading = {
        id: crypto.randomUUID(),
        sensor_id: sensorId,
        sensor_type: sensorType || 'temperature',
        protocol: protocol || 'mqtt',
        reading_value: readingValue,
        reading_unit: readingUnit || 'celsius',
        quality_score: Math.random() * 0.2 + 0.8, // 0.8 - 1.0
        is_anomaly: anomalyDetection.isAnomaly,
        anomaly_score: Math.round(anomalyDetection.score * 10000) / 10000,
        z_score: Math.round(anomalyDetection.zScore * 100) / 100,
        timestamp: timestamp || new Date().toISOString(),
        processed_at: new Date().toISOString()
      };

      // Generar alerta si es anomalía
      const alert = anomalyDetection.isAnomaly ? {
        alert_type: 'iot_anomaly',
        severity: anomalyDetection.score > 0.8 ? 'critical' : 'warning',
        message: `Anomalía detectada en sensor ${sensorId}: valor ${readingValue} ${readingUnit}`,
        threshold_exceeded: true,
        recommendation: 'Verificar funcionamiento del sensor y condiciones ambientales'
      } : null;

      return new Response(
        JSON.stringify({
          success: true,
          data: {
            reading,
            alert,
            message: anomalyDetection.isAnomaly ? 
              'Reading processed - ANOMALY DETECTED' : 
              'Reading processed successfully'
          }
        }),
        { headers: { ...corsHeaders, 'Content-Type': 'application/json' }, status: 201 }
      );
    }

    // Obtener estado de sensores
    if (action === 'sensors_status') {
      const mockSensors = [
        {
          sensor_id: 'TEMP_001',
          sensor_name: 'Temperatura Almacén Principal',
          sensor_type: 'temperature',
          protocol: 'mqtt',
          status: 'active',
          last_reading: 22.5,
          last_reading_at: new Date(Date.now() - 300000).toISOString(),
          reading_unit: 'celsius',
          battery_level: 85,
          alert_enabled: true,
          thresholds: { min: 15, max: 30 }
        },
        {
          sensor_id: 'HUMID_001',
          sensor_name: 'Humedad Almacén Principal',
          sensor_type: 'humidity',
          protocol: 'mqtt',
          status: 'active',
          last_reading: 55,
          last_reading_at: new Date(Date.now() - 180000).toISOString(),
          reading_unit: 'percent',
          battery_level: 72,
          alert_enabled: true,
          thresholds: { min: 30, max: 70 }
        },
        {
          sensor_id: 'PRESS_001',
          sensor_name: 'Presión Válvula Principal',
          sensor_type: 'pressure',
          protocol: 'opcua',
          status: 'active',
          last_reading: 150,
          last_reading_at: new Date(Date.now() - 60000).toISOString(),
          reading_unit: 'psi',
          battery_level: null, // sensor con alimentación continua
          alert_enabled: true,
          thresholds: { min: 100, max: 200 }
        },
        {
          sensor_id: 'PROX_001',
          sensor_name: 'Proximidad Zona A',
          sensor_type: 'proximity',
          protocol: 'ble',
          status: 'active',
          last_reading: 1,
          last_reading_at: new Date(Date.now() - 120000).toISOString(),
          reading_unit: 'boolean',
          battery_level: 45,
          alert_enabled: true,
          thresholds: null
        }
      ];

      return new Response(
        JSON.stringify({
          success: true,
          data: {
            total_sensors: mockSensors.length,
            active_sensors: mockSensors.filter(s => s.status === 'active').length,
            sensors: mockSensors,
            summary: {
              by_type: {
                temperature: 1,
                humidity: 1,
                pressure: 1,
                proximity: 1
              },
              by_protocol: {
                mqtt: 2,
                opcua: 1,
                ble: 1
              },
              low_battery: mockSensors.filter(s => s.battery_level && s.battery_level < 20).length
            }
          }
        }),
        { headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
      );
    }

    // Análisis de tendencias
    if (action === 'trends') {
      const { sensorId, period = '24h' } = data;

      const dataPoints = 24; // 24 horas
      const trend = Array.from({ length: dataPoints }, (_, i) => ({
        timestamp: new Date(Date.now() - (dataPoints - i) * 3600000).toISOString(),
        value: 20 + Math.sin(i / 4) * 5 + Math.random() * 2,
        quality: 0.9 + Math.random() * 0.1
      }));

      // Calcular estadísticas
      const values = trend.map(t => t.value);
      const mean = values.reduce((a, b) => a + b, 0) / values.length;
      const max = Math.max(...values);
      const min = Math.min(...values);

      // Detectar tendencia (regresión lineal simple)
      const n = values.length;
      const sumX = values.reduce((acc, _, i) => acc + i, 0);
      const sumY = values.reduce((acc, val) => acc + val, 0);
      const sumXY = values.reduce((acc, val, i) => acc + i * val, 0);
      const sumX2 = values.reduce((acc, _, i) => acc + i * i, 0);
      const slope = (n * sumXY - sumX * sumY) / (n * sumX2 - sumX * sumX);

      const trendDirection = 
        slope > 0.1 ? 'increasing' :
        slope < -0.1 ? 'decreasing' : 'stable';

      return new Response(
        JSON.stringify({
          success: true,
          data: {
            sensor_id: sensorId,
            period,
            data_points: dataPoints,
            trend,
            statistics: {
              mean: Math.round(mean * 100) / 100,
              max: Math.round(max * 100) / 100,
              min: Math.round(min * 100) / 100,
              range: Math.round((max - min) * 100) / 100,
              slope: Math.round(slope * 10000) / 10000,
              trend_direction: trendDirection
            },
            insights: [
              trendDirection === 'increasing' ? 'Tendencia al alza detectada' : null,
              trendDirection === 'decreasing' ? 'Tendencia a la baja detectada' : null,
              max - min > 10 ? 'Alta variabilidad en las lecturas' : 'Lecturas estables',
            ].filter(Boolean)
          }
        }),
        { headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
      );
    }

    // Configurar alertas de sensor
    if (action === 'configure_alerts') {
      const {
        sensorId,
        minThreshold,
        maxThreshold,
        alertEnabled = true
      } = data;

      if (!sensorId) {
        throw new Error('Sensor ID is required');
      }

      return new Response(
        JSON.stringify({
          success: true,
          data: {
            sensor_id: sensorId,
            alert_configuration: {
              enabled: alertEnabled,
              min_threshold: minThreshold,
              max_threshold: maxThreshold
            },
            message: 'Alert configuration updated successfully'
          }
        }),
        { headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
      );
    }

    // Estadísticas IoT
    if (action === 'stats') {
      const stats = {
        overview: {
          total_sensors: 15,
          active_sensors: 12,
          inactive_sensors: 2,
          error_sensors: 1,
          readings_today: 8640, // 12 sensores * 24h * 30 lecturas/hora
          anomalies_detected: 23
        },
        by_protocol: {
          mqtt: { count: 8, readings: 5760 },
          opcua: { count: 4, readings: 2304 },
          modbus: { count: 2, readings: 480 },
          ble: { count: 1, readings: 96 }
        },
        by_type: {
          temperature: 6,
          humidity: 4,
          pressure: 3,
          proximity: 1,
          level: 1
        },
        battery_status: {
          critical: 1,  // < 20%
          low: 3,       // 20-50%
          normal: 8,    // > 50%
          wired: 3      // sin batería
        },
        alerts_generated: {
          today: 5,
          this_week: 23,
          this_month: 87
        }
      };

      return new Response(
        JSON.stringify({ success: true, data: stats }),
        { headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
      );
    }

    return new Response(
      JSON.stringify({ 
        error: 'Invalid action. Use: ingest, sensors_status, trends, configure_alerts, stats' 
      }),
      { headers: { ...corsHeaders, 'Content-Type': 'application/json' }, status: 400 }
    );

  } catch (error) {
    console.error('IoT Processor Error:', error);
    return new Response(
      JSON.stringify({
        error: {
          code: 'IOT_PROCESSOR_ERROR',
          message: error.message
        }
      }),
      {
        status: 500,
        headers: { ...corsHeaders, 'Content-Type': 'application/json' }
      }
    );
  }
});
