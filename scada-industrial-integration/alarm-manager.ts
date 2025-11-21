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
        const requestData = await req.json();
        const { action, alarmData, tagId, thresholds, userId } = requestData;

        let result;

        switch (action) {
            case 'create_alarm':
                result = await createAlarm(alarmData);
                break;
            case 'acknowledge_alarm':
                result = await acknowledgeAlarm(requestData.alarmId, userId);
                break;
            case 'clear_alarm':
                result = await clearAlarm(requestData.alarmId);
                break;
            case 'evaluate_alarms':
                result = await evaluateAlarms(tagId, thresholds);
                break;
            case 'get_active_alarms':
                result = await getActiveAlarms(requestData.filters);
                break;
            case 'get_alarm_history':
                result = await getAlarmHistory(requestData.timeRange, requestData.filters);
                break;
            case 'alarm_statistics':
                result = await getAlarmStatistics(requestData.timeRange);
                break;
            case 'suppress_alarm':
                result = await suppressAlarm(requestData.alarmId, requestData.suppressionConfig);
                break;
            case 'alarm_escalation':
                result = await processAlarmEscalation(requestData.alarmId);
                break;
            case 'bulk_acknowledge':
                result = await bulkAcknowledgeAlarms(requestData.alarmIds, userId);
                break;
            default:
                throw new Error('Acción no válida');
        }

        return new Response(JSON.stringify({ 
            success: true, 
            data: result,
            timestamp: new Date().toISOString()
        }), {
            headers: { ...corsHeaders, 'Content-Type': 'application/json' }
        });

    } catch (error) {
        console.error('Error en gestión de alarmas:', error);
        
        const errorResponse = {
            error: {
                code: 'ALARM_MANAGER_ERROR',
                message: error.message,
                details: error.stack
            }
        };

        return new Response(JSON.stringify(errorResponse), {
            status: 500,
            headers: { ...corsHeaders, 'Content-Type': 'application/json' }
        });
    }
});

// Crear nueva alarma
async function createAlarm(alarmData: any) {
    try {
        console.log('Creando nueva alarma:', alarmData);
        
        const alarm = {
            id: `alarm_${Date.now()}`,
            tagId: alarmData.tagId,
            alarmType: alarmData.type || 'LIMIT',
            conditionType: alarmData.condition || 'ABOVE',
            thresholdValue: alarmData.threshold,
            message: alarmData.message || 'Alarma generada',
            severity: alarmData.severity || 'warning',
            active: true,
            acknowledged: false,
            acknowledgedBy: null,
            acknowledgedAt: null,
            suppressed: false,
            suppressionReason: null,
            createdAt: new Date().toISOString(),
            updatedAt: new Date().toISOString(),
            priority: calculateAlarmPriority(alarmData),
            actions: alarmData.actions || []
        };
        
        // Guardar en base de datos
        const saved = await saveAlarm(alarm);
        
        if (saved) {
            // Disparar notificaciones
            await triggerAlarmNotifications(alarm);
            
            // Registrar evento
            await logAlarmEvent(alarm, 'CREATED');
        }
        
        return {
            success: saved,
            alarm: alarm,
            message: 'Alarma creada correctamente'
        };
        
    } catch (error) {
        return {
            success: false,
            error: error.message
        };
    }
}

// Reconocer alarma
async function acknowledgeAlarm(alarmId: string, userId: string) {
    try {
        console.log('Reconociendo alarma:', alarmId, 'por usuario:', userId);
        
        // Obtener alarma actual
        const currentAlarm = await getAlarmById(alarmId);
        
        if (!currentAlarm) {
            throw new Error('Alarma no encontrada');
        }
        
        if (currentAlarm.acknowledged) {
            return {
                success: false,
                message: 'La alarma ya ha sido reconocida',
                alarm: currentAlarm
            };
        }
        
        // Actualizar alarma
        const updatedAlarm = {
            ...currentAlarm,
            acknowledged: true,
            acknowledgedBy: userId,
            acknowledgedAt: new Date().toISOString(),
            updatedAt: new Date().toISOString()
        };
        
        const saved = await updateAlarm(updatedAlarm);
        
        if (saved) {
            await logAlarmEvent(updatedAlarm, 'ACKNOWLEDGED', userId);
            await triggerAlarmNotifications(updatedAlarm, 'ACKNOWLEDGED');
        }
        
        return {
            success: saved,
            alarm: updatedAlarm,
            message: 'Alarma reconocida correctamente'
        };
        
    } catch (error) {
        return {
            success: false,
            error: error.message
        };
    }
}

// Limpiar alarma
async function clearAlarm(alarmId: string) {
    try {
        console.log('Limpiando alarma:', alarmId);
        
        const currentAlarm = await getAlarmById(alarmId);
        
        if (!currentAlarm) {
            throw new Error('Alarma no encontrada');
        }
        
        const updatedAlarm = {
            ...currentAlarm,
            active: false,
            updatedAt: new Date().toISOString(),
            clearedAt: new Date().toISOString()
        };
        
        const saved = await updateAlarm(updatedAlarm);
        
        if (saved) {
            await logAlarmEvent(updatedAlarm, 'CLEARED');
            await triggerAlarmNotifications(updatedAlarm, 'CLEARED');
        }
        
        return {
            success: saved,
            alarm: updatedAlarm,
            message: 'Alarma limpiada correctamente'
        };
        
    } catch (error) {
        return {
            success: false,
            error: error.message
        };
    }
}

// Evaluar alarmas basado en valores de tags
async function evaluateAlarms(tagId: string, thresholds: any) {
    try {
        console.log('Evaluando alarmas para tag:', tagId, 'con umbrales:', thresholds);
        
        const currentValue = await getCurrentTagValue(tagId);
        const evaluatedAlarms = [];
        
        for (const threshold of thresholds) {
            const shouldAlarm = evaluateThreshold(currentValue, threshold);
            
            if (shouldAlarm) {
                // Verificar si ya existe una alarma activa
                const existingAlarm = await getActiveAlarmForTag(tagId, threshold.type);
                
                if (!existingAlarm) {
                    // Crear nueva alarma
                    const newAlarm = await createAlarm({
                        tagId: tagId,
                        type: threshold.type,
                        condition: threshold.condition,
                        threshold: threshold.value,
                        message: `${threshold.type}: ${currentValue} ${threshold.condition} ${threshold.value}`,
                        severity: threshold.severity || 'warning'
                    });
                    
                    evaluatedAlarms.push(newAlarm.alarm);
                }
            } else {
                // Verificar si hay alarma activa que debe limpiarse
                const existingAlarm = await getActiveAlarmForTag(tagId, threshold.type);
                
                if (existingAlarm && existingAlarm.active) {
                    const clearedAlarm = await clearAlarm(existingAlarm.id);
                    evaluatedAlarms.push(clearedAlarm.alarm);
                }
            }
        }
        
        return {
            success: true,
            currentValue: currentValue,
            evaluatedAlarms: evaluatedAlarms,
            evaluationTime: new Date().toISOString()
        };
        
    } catch (error) {
        return {
            success: false,
            error: error.message
        };
    }
}

// Obtener alarmas activas
async function getActiveAlarms(filters: any = {}) {
    try {
        console.log('Obteniendo alarmas activas con filtros:', filters);
        
        await new Promise(resolve => setTimeout(resolve, 200));
        
        const activeAlarms = generateMockActiveAlarms(filters);
        
        // Simular filtrado
        let filteredAlarms = activeAlarms;
        
        if (filters.severity) {
            filteredAlarms = filteredAlarms.filter(alarm => alarm.severity === filters.severity);
        }
        
        if (filters.tagId) {
            filteredAlarms = filteredAlarms.filter(alarm => alarm.tagId === filters.tagId);
        }
        
        if (filters.timeRange) {
            const cutoff = new Date(Date.now() - filters.timeRange * 60000);
            filteredAlarms = filteredAlarms.filter(alarm => 
                new Date(alarm.createdAt) > cutoff
            );
        }
        
        return {
            success: true,
            alarms: filteredAlarms,
            totalCount: filteredAlarms.length,
            unacknowledgedCount: filteredAlarms.filter(a => !a.acknowledged).length,
            criticalCount: filteredAlarms.filter(a => a.severity === 'critical').length,
            fetchTime: new Date().toISOString()
        };
        
    } catch (error) {
        return {
            success: false,
            error: error.message
        };
    }
}

// Obtener historial de alarmas
async function getAlarmHistory(timeRange: any, filters: any = {}) {
    try {
        console.log('Obteniendo historial de alarmas:', timeRange, filters);
        
        await new Promise(resolve => setTimeout(resolve, 300));
        
        const history = generateMockAlarmHistory(timeRange, filters);
        
        return {
            success: true,
            history: history,
            totalCount: history.length,
            timeRange: timeRange,
            fetchTime: new Date().toISOString()
        };
        
    } catch (error) {
        return {
            success: false,
            error: error.message
        };
    }
}

// Obtener estadísticas de alarmas
async function getAlarmStatistics(timeRange: any) {
    try {
        console.log('Calculando estadísticas de alarmas:', timeRange);
        
        await new Promise(resolve => setTimeout(resolve, 400));
        
        const stats = {
            timeRange: timeRange,
            summary: {
                totalAlarms: Math.floor(Math.random() * 1000) + 500,
                activeAlarms: Math.floor(Math.random() * 50) + 10,
                acknowledgedAlarms: Math.floor(Math.random() * 200) + 100,
                clearedAlarms: Math.floor(Math.random() * 750) + 400
            },
            bySeverity: {
                critical: Math.floor(Math.random() * 20) + 5,
                warning: Math.floor(Math.random() * 100) + 50,
                info: Math.floor(Math.random() * 200) + 100
            },
            byType: {
                highLimit: Math.floor(Math.random() * 200) + 100,
                lowLimit: Math.floor(Math.random() * 150) + 80,
                quality: Math.floor(Math.random() * 100) + 50,
                communication: Math.floor(Math.random() * 50) + 20,
                system: Math.floor(Math.random() * 80) + 30
            },
            performance: {
                avgAcknowledgeTime: Math.floor(Math.random() * 300) + 60, // segundos
                avgClearTime: Math.floor(Math.random() * 600) + 120, // segundos
                falseAlarmRate: (Math.random() * 5).toFixed(2) + '%'
            },
            trends: {
                alarmsToday: Math.floor(Math.random() * 200) + 100,
                alarmsThisWeek: Math.floor(Math.random() * 1000) + 500,
                alarmsThisMonth: Math.floor(Math.random() * 5000) + 2000,
                trend: Math.random() > 0.5 ? 'increasing' : 'decreasing'
            },
            calculationTime: new Date().toISOString()
        };
        
        return {
            success: true,
            statistics: stats
        };
        
    } catch (error) {
        return {
            success: false,
            error: error.message
        };
    }
}

// Suprimir alarma
async function suppressAlarm(alarmId: string, suppressionConfig: any) {
    try {
        console.log('Suprimiendo alarma:', alarmId, suppressionConfig);
        
        const currentAlarm = await getAlarmById(alarmId);
        
        if (!currentAlarm) {
            throw new Error('Alarma no encontrada');
        }
        
        const updatedAlarm = {
            ...currentAlarm,
            suppressed: true,
            suppressionReason: suppressionConfig.reason,
            suppressedUntil: suppressionConfig.until,
            updatedAt: new Date().toISOString()
        };
        
        const saved = await updateAlarm(updatedAlarm);
        
        if (saved) {
            await logAlarmEvent(updatedAlarm, 'SUPPRESSED');
        }
        
        return {
            success: saved,
            alarm: updatedAlarm,
            message: 'Alarma suprimida correctamente'
        };
        
    } catch (error) {
        return {
            success: false,
            error: error.message
        };
    }
}

// Procesar escalación de alarmas
async function processAlarmEscalation(alarmId: string) {
    try {
        console.log('Procesando escalación de alarma:', alarmId);
        
        const currentAlarm = await getAlarmById(alarmId);
        
        if (!currentAlarm) {
            throw new Error('Alarma no encontrada');
        }
        
        const escalationResult = {
            alarmId: alarmId,
            currentSeverity: currentAlarm.severity,
            escalationLevel: calculateEscalationLevel(currentAlarm),
            timeToEscalation: calculateTimeToEscalation(currentAlarm),
            escalatedActions: generateEscalationActions(currentAlarm),
            nextCheck: new Date(Date.now() + 60000).toISOString()
        };
        
        return {
            success: true,
            escalation: escalationResult,
            message: 'Escalación procesada correctamente'
        };
        
    } catch (error) {
        return {
            success: false,
            error: error.message
        };
    }
}

// Reconocimiento masivo de alarmas
async function bulkAcknowledgeAlarms(alarmIds: string[], userId: string) {
    try {
        console.log('Reconocimiento masivo de alarmas:', alarmIds.length, 'alarmas');
        
        const results = [];
        let successCount = 0;
        
        for (const alarmId of alarmIds) {
            try {
                const result = await acknowledgeAlarm(alarmId, userId);
                results.push(result);
                
                if (result.success) {
                    successCount++;
                }
            } catch (error) {
                results.push({
                    alarmId: alarmId,
                    success: false,
                    error: error.message
                });
            }
        }
        
        return {
            success: successCount > 0,
            results: results,
            totalProcessed: alarmIds.length,
            successCount: successCount,
            failureCount: alarmIds.length - successCount,
            processingTime: new Date().toISOString()
        };
        
    } catch (error) {
        return {
            success: false,
            error: error.message
        };
    }
}

// Funciones auxiliares

// Calcular prioridad de alarma
function calculateAlarmPriority(alarmData: any) {
    const basePriority = 5;
    const severityMultiplier = {
        'critical': 3,
        'warning': 2,
        'info': 1
    }[alarmData.severity] || 1;
    
    return Math.min(10, basePriority * severityMultiplier);
}

// Guardar alarma en base de datos
async function saveAlarm(alarm: any) {
    const supabaseUrl = Deno.env.get('SUPABASE_URL');
    const serviceRoleKey = Deno.env.get('SUPABASE_SERVICE_ROLE_KEY');
    
    const response = await fetch(`${supabaseUrl}/rest/v1/scada_alarms`, {
        method: 'POST',
        headers: {
            'Authorization': `Bearer ${serviceRoleKey}`,
            'Content-Type': 'application/json',
            'apikey': serviceRoleKey
        },
        body: JSON.stringify({
            tag_id: alarm.tagId,
            alarm_type: alarm.alarmType,
            condition_type: alarm.conditionType,
            threshold_value: alarm.thresholdValue,
            message: alarm.message,
            severity: alarm.severity,
            active: alarm.active,
            acknowledged: alarm.acknowledged,
            acknowledged_by: alarm.acknowledgedBy,
            acknowledged_at: alarm.acknowledgedAt,
            created_at: alarm.createdAt,
            updated_at: alarm.updatedAt
        })
    });
    
    return response.ok;
}

// Actualizar alarma
async function updateAlarm(alarm: any) {
    const supabaseUrl = Deno.env.get('SUPABASE_URL');
    const serviceRoleKey = Deno.env.get('SUPABASE_SERVICE_ROLE_KEY');
    
    const response = await fetch(`${supabaseUrl}/rest/v1/scada_alarms?id=eq.${alarm.id}`, {
        method: 'PATCH',
        headers: {
            'Authorization': `Bearer ${serviceRoleKey}`,
            'Content-Type': 'application/json',
            'apikey': serviceRoleKey
        },
        body: JSON.stringify({
            active: alarm.active,
            acknowledged: alarm.acknowledged,
            acknowledged_by: alarm.acknowledgedBy,
            acknowledged_at: alarm.acknowledgedAt,
            suppressed: alarm.suppressed,
            updated_at: alarm.updatedAt
        })
    });
    
    return response.ok;
}

// Obtener alarma por ID
async function getAlarmById(alarmId: string) {
    const supabaseUrl = Deno.env.get('SUPABASE_URL');
    const serviceRoleKey = Deno.env.get('SUPABASE_SERVICE_ROLE_KEY');
    
    const response = await fetch(`${supabaseUrl}/rest/v1/scada_alarms?id=eq.${alarmId}`, {
        method: 'GET',
        headers: {
            'Authorization': `Bearer ${serviceRoleKey}`,
            'apikey': serviceRoleKey
        }
    });
    
    if (response.ok) {
        const alarms = await response.json();
        return alarms[0] || null;
    }
    
    return null;
}

// Evaluar umbral
function evaluateThreshold(currentValue: number, threshold: any) {
    switch (threshold.condition) {
        case 'ABOVE':
            return currentValue > threshold.value;
        case 'BELOW':
            return currentValue < threshold.value;
        case 'EQUALS':
            return currentValue === threshold.value;
        case 'NOT_EQUALS':
            return currentValue !== threshold.value;
        default:
            return false;
    }
}

// Obtener valor actual del tag
async function getCurrentTagValue(tagId: string) {
    // Simular obtención de valor actual
    await new Promise(resolve => setTimeout(resolve, 10));
    return Math.random() * 100;
}

// Obtener alarma activa para tag
async function getActiveAlarmForTag(tagId: string, type: string) {
    // Simular búsqueda de alarma activa
    return Math.random() > 0.7 ? { id: 'alarm1', active: true, type: type } : null;
}

// Disparar notificaciones de alarma
async function triggerAlarmNotifications(alarm: any, eventType?: string) {
    console.log(`Disparando notificaciones para alarma ${alarm.id} (${eventType || 'CREATED'})`);
    
    // Simular envío de notificaciones
    const notifications = [
        { type: 'email', recipients: ['operator@company.com'] },
        { type: 'sms', recipients: ['+1234567890'] },
        { type: 'push', recipients: ['mobile-app-users'] }
    ];
    
    for (const notification of notifications) {
        console.log(`Enviando ${notification.type} a ${notification.recipients.join(', ')}`);
    }
    
    return true;
}

// Registrar evento de alarma
async function logAlarmEvent(alarm: any, event: string, userId?: string) {
    const supabaseUrl = Deno.env.get('SUPABASE_URL');
    const serviceRoleKey = Deno.env.get('SUPABASE_SERVICE_ROLE_KEY');
    
    const response = await fetch(`${supabaseUrl}/rest/v1/scada_events`, {
        method: 'POST',
        headers: {
            'Authorization': `Bearer ${serviceRoleKey}`,
            'Content-Type': 'application/json',
            'apikey': serviceRoleKey
        },
        body: JSON.stringify({
            event_type: `ALARM_${event}`,
            event_data: alarm,
            source: 'alarm_manager',
            severity: alarm.severity,
            timestamp: new Date().toISOString(),
            user_id: userId || null
        })
    });
    
    return response.ok;
}

// Generar alarmas activas simuladas
function generateMockActiveAlarms(filters: any = []) {
    const alarmTypes = ['HIGH_LIMIT', 'LOW_LIMIT', 'QUALITY', 'COMMUNICATION'];
    const severities = ['critical', 'warning', 'info'];
    const tags = ['TAG001', 'TAG002', 'TAG003', 'TAG004', 'TAG005'];
    
    return Array.from({ length: Math.floor(Math.random() * 30) + 10 }, (_, i) => ({
        id: `alarm_${Date.now()}_${i}`,
        tagId: tags[Math.floor(Math.random() * tags.length)],
        alarmType: alarmTypes[Math.floor(Math.random() * alarmTypes.length)],
        severity: severities[Math.floor(Math.random() * severities.length)],
        message: `Alarma simulada ${i + 1}`,
        active: true,
        acknowledged: Math.random() > 0.6,
        createdAt: new Date(Date.now() - Math.random() * 3600000).toISOString(),
        updatedAt: new Date().toISOString()
    }));
}

// Generar historial de alarmas simulado
function generateMockAlarmHistory(timeRange: any, filters: any = []) {
    const events = ['CREATED', 'ACKNOWLEDGED', 'CLEARED', 'SUPPRESSED'];
    const alarmTypes = ['HIGH_LIMIT', 'LOW_LIMIT', 'QUALITY', 'COMMUNICATION', 'SYSTEM'];
    
    return Array.from({ length: Math.floor(Math.random() * 100) + 50 }, (_, i) => ({
        id: `hist_${Date.now()}_${i}`,
        alarmId: `alarm_${i}`,
        event: events[Math.floor(Math.random() * events.length)],
        alarmType: alarmTypes[Math.floor(Math.random() * alarmTypes.length)],
        timestamp: new Date(Date.now() - Math.random() * (timeRange?.hours || 24) * 3600000).toISOString(),
        userId: Math.random() > 0.5 ? `user_${Math.floor(Math.random() * 10)}` : null,
        details: `Evento simulado ${i + 1}`
    }));
}

// Calcular nivel de escalación
function calculateEscalationLevel(alarm: any) {
    if (alarm.severity === 'critical') return 3;
    if (alarm.severity === 'warning') return 2;
    return 1;
}

// Calcular tiempo para escalación
function calculateTimeToEscalation(alarm: any) {
    const now = new Date();
    const created = new Date(alarm.createdAt);
    const timeElapsed = now.getTime() - created.getTime();
    
    if (alarm.severity === 'critical') {
        return timeElapsed > 300000 ? 'OVERDUE' : 'NORMAL'; // 5 minutos
    }
    
    return 'NORMAL';
}

// Generar acciones de escalación
function generateEscalationActions(alarm: any) {
    const actions = [
        { type: 'email', level: 1, recipients: ['operator@company.com'] },
        { type: 'sms', level: 2, recipients: ['+1234567890'] },
        { type: 'call', level: 3, recipients: ['supervisor@company.com'] }
    ];
    
    return actions.filter(action => 
        action.level <= calculateEscalationLevel(alarm)
    );
}