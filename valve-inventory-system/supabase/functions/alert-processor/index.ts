import { serve } from "https://deno.land/std@0.168.0/http/server.ts"

const corsHeaders = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Headers': 'authorization, x-client-info, apikey, content-type',
  'Access-Control-Allow-Methods': 'POST, GET, OPTIONS, PUT, DELETE, PATCH',
  'Access-Control-Max-Age': '86400',
  'Access-Control-Allow-Credentials': 'false'
}

interface AlertProcessorRequest {
  action: 'process' | 'escalate' | 'acknowledge' | 'resolve' | 'stats';
  alert_id?: string;
  alert_data?: any;
  escalation_level?: number;
  resolution_notes?: string;
}

serve(async (req) => {
  if (req.method === 'OPTIONS') {
    return new Response(null, { status: 200, headers: corsHeaders })
  }

  try {
    const requestData: AlertProcessorRequest = await req.json()
    const { action, alert_id, alert_data, escalation_level = 1, resolution_notes } = requestData

    const supabaseUrl = Deno.env.get('SUPABASE_URL')
    const supabaseKey = Deno.env.get('SUPABASE_SERVICE_ROLE_KEY')

    if (action === 'process') {
      // Procesar nueva alerta
      if (!alert_data) {
        return new Response(
          JSON.stringify({
            error: {
              code: 'MISSING_ALERT_DATA',
              message: 'Se requiere alert_data para procesar alertas'
            }
          }),
          {
            headers: { ...corsHeaders, 'Content-Type': 'application/json' },
            status: 400
          }
        )
      }

      const newAlert = {
        alert_type: alert_data.alert_type || 'GENERAL',
        severity: alert_data.severity || 'medium',
        title: alert_data.title || 'Nueva Alerta de Seguridad',
        description: alert_data.description || 'Alerta generada automáticamente',
        source_ip: alert_data.source_ip,
        target_resource: alert_data.target_resource,
        triggering_user_id: alert_data.triggering_user_id,
        alert_data: alert_data,
        status: 'active'
      }

      // Insertar alerta
      const alertResponse = await fetch(`${supabaseUrl}/rest/v1/security_alerts`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'apikey': supabaseKey!,
          'Authorization': `Bearer ${supabaseKey}`,
          'Prefer': 'return=representation'
        },
        body: JSON.stringify(newAlert)
      })

      if (!alertResponse.ok) {
        throw new Error(`Error creando alerta: ${await alertResponse.text()}`)
      }

      const createdAlert = await alertResponse.json()
      const alert = Array.isArray(createdAlert) ? createdAlert[0] : createdAlert

      // Determinar acciones automáticas según severidad
      const autoActions: any[] = []
      
      if (alert.severity === 'critical') {
        autoActions.push('IMMEDIATE_ESCALATION')
        autoActions.push('SEND_EMAIL_NOTIFICATION')
        autoActions.push('LOCK_AFFECTED_ACCOUNTS')
      } else if (alert.severity === 'high') {
        autoActions.push('ESCALATE_TO_SECURITY_TEAM')
        autoActions.push('ENHANCED_MONITORING')
      }

      // Ejecutar acciones automáticas
      for (const action of autoActions) {
        await executeAutoAction(action, alert, supabaseUrl, supabaseKey!)
      }

      // Registrar en logs de auditoría
      await fetch(`${supabaseUrl}/functions/v1/audit-logger`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'Authorization': `Bearer ${supabaseKey}`
        },
        body: JSON.stringify({
          action_type: 'SECURITY_ALERT_CREATED',
          metadata: {
            alert_id: alert.id,
            alert_type: alert.alert_type,
            severity: alert.severity,
            auto_actions: autoActions
          },
          severity: alert.severity,
          success: true
        })
      })

      return new Response(
        JSON.stringify({
          success: true,
          message: 'Alerta procesada exitosamente',
          data: {
            alert: alert,
            auto_actions_performed: autoActions,
            processing_time: new Date().toISOString()
          }
        }),
        {
          headers: { ...corsHeaders, 'Content-Type': 'application/json' },
          status: 200
        }
      )

    } else if (action === 'escalate') {
      // Escalar alerta existente
      if (!alert_id) {
        return new Response(
          JSON.stringify({
            error: {
              code: 'MISSING_ALERT_ID',
              message: 'Se requiere alert_id para escalar alertas'
            }
          }),
          {
            headers: { ...corsHeaders, 'Content-Type': 'application/json' },
            status: 400
          }
        )
      }

      // Obtener alerta actual
      const alertResponse = await fetch(
        `${supabaseUrl}/rest/v1/security_alerts?id=eq.${alert_id}&select=*`,
        {
          headers: {
            'apikey': supabaseKey!,
            'Authorization': `Bearer ${supabaseKey}`
          }
        }
      )

      const alerts = await alertResponse.json()
      const alert = alerts[0]

      if (!alert) {
        return new Response(
          JSON.stringify({
            error: {
              code: 'ALERT_NOT_FOUND',
              message: 'Alerta no encontrada'
            }
          }),
          {
            headers: { ...corsHeaders, 'Content-Type': 'application/json' },
            status: 404
          }
        )
      }

      // Definir niveles de escalación
      const escalationLevels = {
        1: { name: 'Team Lead', email: 'security-lead@company.com' },
        2: { name: 'Security Manager', email: 'security-manager@company.com' },
        3: { name: 'CTO', email: 'cto@company.com' },
        4: { name: 'CEO', email: 'ceo@company.com' }
      }

      const escalationInfo = escalationLevels[escalation_level as keyof typeof escalationLevels] || escalationLevels[1]

      // Actualizar alerta con información de escalación
      await fetch(`${supabaseUrl}/rest/v1/security_alerts?id=eq.${alert_id}`, {
        method: 'PATCH',
        headers: {
          'Content-Type': 'application/json',
          'apikey': supabaseKey!,
          'Authorization': `Bearer ${supabaseKey}`
        },
        body: JSON.stringify({
          escalated_to: escalationInfo.name,
          escalated_at: new Date().toISOString(),
          alert_data: {
            ...alert.alert_data,
            escalation_history: [
              ...(alert.alert_data?.escalation_history || []),
              {
                level: escalation_level,
                escalated_to: escalationInfo.name,
                escalated_at: new Date().toISOString(),
                reason: 'Escalación automática por políticas de seguridad'
              }
            ]
          },
          updated_at: new Date().toISOString()
        })
      })

      // Ejecutar acciones de escalación
      const escalationActions = await executeEscalationActions(alert, escalation_level, supabaseUrl, supabaseKey!)

      return new Response(
        JSON.stringify({
          success: true,
          message: 'Alerta escalada exitosamente',
          data: {
            escalation_level: escalation_level,
            escalated_to: escalationInfo.name,
            actions_performed: escalationActions
          }
        }),
        {
          headers: { ...corsHeaders, 'Content-Type': 'application/json' },
          status: 200
        }
      )

    } else if (action === 'acknowledge') {
      // Reconocer alerta
      if (!alert_id) {
        return new Response(
          JSON.stringify({
            error: {
              code: 'MISSING_ALERT_ID',
              message: 'Se requiere alert_id para reconocer alertas'
            }
          }),
          {
            headers: { ...corsHeaders, 'Content-Type': 'application/json' },
            status: 400
          }
        )
      }

      // Obtener usuario actual (en implementación real, se obtendría del token)
      const currentUserId = '00000000-0000-0000-0000-000000000000'

      await fetch(`${supabaseUrl}/rest/v1/security_alerts?id=eq.${alert_id}`, {
        method: 'PATCH',
        headers: {
          'Content-Type': 'application/json',
          'apikey': supabaseKey!,
          'Authorization': `Bearer ${supabaseKey}`
        },
        body: JSON.stringify({
          acknowledged_by: currentUserId,
          acknowledged_at: new Date().toISOString(),
          updated_at: new Date().toISOString()
        })
      })

      return new Response(
        JSON.stringify({
          success: true,
          message: 'Alerta reconocida exitosamente',
          data: {
            alert_id: alert_id,
            acknowledged_at: new Date().toISOString()
          }
        }),
        {
          headers: { ...corsHeaders, 'Content-Type': 'application/json' },
          status: 200
        }
      )

    } else if (action === 'resolve') {
      // Resolver alerta
      if (!alert_id) {
        return new Response(
          JSON.stringify({
            error: {
              code: 'MISSING_ALERT_ID',
              message: 'Se requiere alert_id para resolver alertas'
            }
          }),
          {
            headers: { ...corsHeaders, 'Content-Type': 'application/json' },
            status: 400
          }
        )
      }

      const currentUserId = '00000000-0000-0000-0000-000000000000'

      await fetch(`${supabaseUrl}/rest/v1/security_alerts?id=eq.${alert_id}`, {
        method: 'PATCH',
        headers: {
          'Content-Type': 'application/json',
          'apikey': supabaseKey!,
          'Authorization': `Bearer ${supabaseKey}`
        },
        body: JSON.stringify({
          status: 'resolved',
          resolution_notes: resolution_notes || 'Alerta resuelta',
          updated_at: new Date().toISOString()
        })
      })

      // Registrar resolución en logs
      await fetch(`${supabaseUrl}/functions/v1/audit-logger`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'Authorization': `Bearer ${supabaseKey}`
        },
        body: JSON.stringify({
          action_type: 'SECURITY_ALERT_RESOLVED',
          metadata: {
            alert_id: alert_id,
            resolved_by: currentUserId,
            resolution_notes: resolution_notes
          },
          severity: 'info',
          success: true
        })
      })

      return new Response(
        JSON.stringify({
          success: true,
          message: 'Alerta resuelta exitosamente',
          data: {
            alert_id: alert_id,
            resolved_at: new Date().toISOString()
          }
        }),
        {
          headers: { ...corsHeaders, 'Content-Type': 'application/json' },
          status: 200
        }
      )

    } else if (action === 'stats') {
      // Obtener estadísticas de alertas
      const alertsResponse = await fetch(
        `${supabaseUrl}/rest/v1/security_alerts?select=*&order=created_at.desc&limit=100`,
        {
          headers: {
            'apikey': supabaseKey!,
            'Authorization': `Bearer ${supabaseKey}`
          }
        }
      )

      const alerts = await alertsResponse.json()

      // Calcular estadísticas
      const stats = {
        total_alerts: alerts.length,
        active_alerts: alerts.filter((a: any) => a.status === 'active').length,
        resolved_alerts: alerts.filter((a: any) => a.status === 'resolved').length,
        escalated_alerts: alerts.filter((a: any) => a.escalated_at !== null).length,
        severity_breakdown: {
          critical: alerts.filter((a: any) => a.severity === 'critical').length,
          high: alerts.filter((a: any) => a.severity === 'high').length,
          medium: alerts.filter((a: any) => a.severity === 'medium').length,
          low: alerts.filter((a: any) => a.severity === 'low').length
        },
        alert_type_breakdown: {},
        average_resolution_time: 0,
        top_source_ips: {},
        recent_trends: []
      }

      // Breakdown por tipo de alerta
      const alertTypes = [...new Set(alerts.map((a: any) => a.alert_type))]
      for (const type of alertTypes) {
        stats.alert_type_breakdown[type] = alerts.filter((a: any) => a.alert_type === type).length
      }

      // IPs más problemáticas
      const ipCounts: { [key: string]: number } = {}
      alerts.forEach((alert: any) => {
        if (alert.source_ip) {
          ipCounts[alert.source_ip] = (ipCounts[alert.source_ip] || 0) + 1
        }
      })
      stats.top_source_ips = Object.entries(ipCounts)
        .sort(([,a], [,b]) => b - a)
        .slice(0, 5)
        .reduce((obj, [ip, count]) => ({ ...obj, [ip]: count }), {})

      // Tendencias recientes (últimos 7 días)
      const last7Days = Array.from({ length: 7 }, (_, i) => {
        const date = new Date()
        date.setDate(date.getDate() - i)
        return date.toISOString().split('T')[0]
      }).reverse()

      stats.recent_trends = last7Days.map(date => ({
        date,
        alerts_count: alerts.filter((a: any) => a.created_at.startsWith(date)).length
      }))

      return new Response(
        JSON.stringify({
          success: true,
          data: stats
        }),
        {
          headers: { ...corsHeaders, 'Content-Type': 'application/json' },
          status: 200
        }
      )
    }

    return new Response(
      JSON.stringify({
        error: {
          code: 'INVALID_ACTION',
          message: 'Acción no válida. Use: process, escalate, acknowledge, resolve, stats'
        }
      }),
      {
        headers: { ...corsHeaders, 'Content-Type': 'application/json' },
        status: 400
      }
    )

  } catch (error) {
    console.error('Error in alert-processor:', error)
    
    return new Response(
      JSON.stringify({
        error: {
          code: 'ALERT_PROCESSOR_ERROR',
          message: error.message
        }
      }),
      {
        headers: { ...corsHeaders, 'Content-Type': 'application/json' },
        status: 500
      }
    )
  }
})

// Funciones auxiliares
async function executeAutoAction(action: string, alert: any, supabaseUrl: string, supabaseKey: string) {
  switch (action) {
    case 'SEND_EMAIL_NOTIFICATION':
      console.log(`Enviando notificación por email para alerta crítica: ${alert.id}`)
      // En implementación real, integrar con servicio de email
      break
      
    case 'LOCK_AFFECTED_ACCOUNTS':
      if (alert.triggering_user_id) {
        await fetch(`${supabaseUrl}/rest/v1/access_controls?user_id=eq.${alert.triggering_user_id}`, {
          method: 'PATCH',
          headers: {
            'Content-Type': 'application/json',
            'apikey': supabaseKey,
            'Authorization': `Bearer ${supabaseKey}`
          },
          body: JSON.stringify({
            is_active: false,
            revoked_at: new Date().toISOString(),
            updated_at: new Date().toISOString()
          })
        })
      }
      break
      
    case 'ENHANCED_MONITORING':
      console.log(`Activando monitoreo intensivo para recurso: ${alert.target_resource}`)
      break
      
    default:
      console.log(`Acción automática no implementada: ${action}`)
  }
}

async function executeEscalationActions(alert: any, level: number, supabaseUrl: string, supabaseKey: string) {
  const actions: string[] = []
  
  switch (level) {
    case 1:
      actions.push('NOTIFY_SECURITY_TEAM')
      actions.push('INCREASE_MONITORING_FREQUENCY')
      break
    case 2:
      actions.push('NOTIFY_MANAGEMENT')
      actions.push('ACTIVATE_INCIDENT_RESPONSE')
      break
    case 3:
      actions.push('NOTIFY_EXECUTIVES')
      actions.push('PREPARE_PUBLIC_STATEMENT')
      break
    case 4:
      actions.push('LEGAL_NOTIFICATION')
      actions.push('REGULATORY_REPORTING')
      break
  }
  
  // Registrar acciones en logs
  for (const action of actions) {
    await fetch(`${supabaseUrl}/functions/v1/audit-logger`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'Authorization': `Bearer ${supabaseKey}`
      },
      body: JSON.stringify({
        action_type: 'ESCALATION_ACTION',
        metadata: {
          alert_id: alert.id,
          escalation_level: level,
          action: action
        },
        severity: 'high',
        success: true
      })
    })
  }
  
  return actions
}
