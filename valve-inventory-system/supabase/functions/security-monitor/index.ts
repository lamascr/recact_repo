import { serve } from "https://deno.land/std@0.168.0/http/server.ts"

const corsHeaders = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Headers': 'authorization, x-client-info, apikey, content-type',
  'Access-Control-Allow-Methods': 'POST, GET, OPTIONS, PUT, DELETE, PATCH',
  'Access-Control-Max-Age': '86400',
  'Access-Control-Allow-Credentials': 'false'
}

interface SecurityMonitorRequest {
  user_id?: string;
  ip_address?: string;
  event_type: string;
  event_data?: any;
  action?: 'check' | 'log' | 'alert';
}

serve(async (req) => {
  if (req.method === 'OPTIONS') {
    return new Response(null, { status: 200, headers: corsHeaders })
  }

  try {
    const requestData: SecurityMonitorRequest = await req.json()
    const { user_id, ip_address, event_type, event_data, action = 'check' } = requestData

    const supabaseUrl = Deno.env.get('SUPABASE_URL')
    const supabaseKey = Deno.env.get('SUPABASE_SERVICE_ROLE_KEY')

    // Obtener configuración de monitoreo
    const configResponse = await fetch(`${supabaseUrl}/rest/v1/system_config?config_key=security_monitoring&select=*`, {
      headers: {
        'apikey': supabaseKey!,
        'Authorization': `Bearer ${supabaseKey}`
      }
    })
    
    const securityConfig = await configResponse.json()
    const config = securityConfig?.[0]?.config_value || {
      max_login_attempts: 5,
      suspicious_ip_threshold: 10,
      rate_limit_window: 15, // minutos
      geolocation_check: true,
      session_timeout: 30, // minutos
      privileged_user_monitoring: true
    }

    let securityResults: any = {
      risk_score: 0,
      threats_detected: [],
      actions_required: [],
      monitoring_status: 'normal'
    }

    // 1. Verificar múltiples intentos de login fallidos
    if (event_type === 'LOGIN_FAILED' && user_id) {
      const failedAttemptsResponse = await fetch(
        `${supabaseUrl}/rest/v1/audit_logs?action=eq.LOGIN_FAILED&user_id=eq.${user_id}&select=*&order=created_at.desc&limit=10`,
        {
          headers: {
            'apikey': supabaseKey!,
            'Authorization': `Bearer ${supabaseKey}`
          }
        }
      )
      
      const failedAttempts = await failedAttemptsResponse.json()
      const recentFailures = failedAttempts.filter((attempt: any) => {
        const attemptTime = new Date(attempt.created_at).getTime()
        const fifteenMinutesAgo = Date.now() - (15 * 60 * 1000)
        return attemptTime > fifteenMinutesAgo
      })

      if (recentFailures.length >= config.max_login_attempts) {
        securityResults.risk_score += 30
        securityResults.threats_detected.push({
          type: 'BRUTE_FORCE_ATTACK',
          severity: 'high',
          description: `${recentFailures.length} intentos de login fallidos en 15 minutos`,
          source_ip: recentFailures[0]?.ip_address,
          user_id: user_id
        })

        // Crear alerta de seguridad
        await fetch(`${supabaseUrl}/rest/v1/security_alerts`, {
          method: 'POST',
          headers: {
            'Content-Type': 'application/json',
            'apikey': supabaseKey!,
            'Authorization': `Bearer ${supabaseKey}`,
            'Prefer': 'return=minimal'
          },
          body: JSON.stringify({
            alert_type: 'BRUTE_FORCE',
            severity: 'high',
            title: 'Intento de ataque de fuerza bruta',
            description: `Múltiples intentos de login fallidos detectados para usuario ${user_id}`,
            source_ip: recentFailures[0]?.ip_address,
            triggering_user_id: user_id,
            alert_data: {
              failed_attempts: recentFailures.length,
              time_window: '15 minutos',
              last_attempt: recentFailures[0]?.created_at
            }
          })
        })

        securityResults.actions_required.push('ACCOUNT_LOCKOUT_RECOMMENDED')
      }
    }

    // 2. Verificar actividad desde IPs sospechosas
    if (ip_address) {
      const ipActivityResponse = await fetch(
        `${supabaseUrl}/rest/v1/audit_logs?ip_address=eq.${ip_address}&select=*&order=created_at.desc&limit=20`,
        {
          headers: {
            'apikey': supabaseKey!,
            'Authorization': `Bearer ${supabaseKey}`
          }
        }
      )
      
      const ipActivity = await ipActivityResponse.json()
      const recentActivity = ipActivity.filter((activity: any) => {
        const activityTime = new Date(activity.created_at).getTime()
        const oneHourAgo = Date.now() - (60 * 60 * 1000)
        return activityTime > oneHourAgo
      })

      if (recentActivity.length >= config.suspicious_ip_threshold) {
        securityResults.risk_score += 25
        securityResults.threats_detected.push({
          type: 'HIGH_VOLUME_ACTIVITY',
          severity: 'medium',
          description: `${recentActivity.length} operaciones en 1 hora desde IP ${ip_address}`,
          source_ip: ip_address,
          activity_count: recentActivity.length
        })

        securityResults.actions_required.push('IP_RATE_LIMITING')
      }

      // Verificar cambios súbitos en patrones geográficos
      if (user_id) {
        const userLocationsResponse = await fetch(
          `${supabaseUrl}/rest/v1/user_activity_logs?user_id=eq.${user_id}&select=location&order=created_at.desc&limit=10`,
          {
            headers: {
              'apikey': supabaseKey!,
              'Authorization': `Bearer ${supabaseKey}`
            }
          }
        )
        
        const userLocations = await userLocationsResponse.json()
        const recentLocations = userLocations.map((log: any) => log.location).filter(Boolean)
        
        if (recentLocations.length > 1) {
          const currentLocation = recentLocations[0]
          const previousLocation = recentLocations[1]
          
          if (currentLocation?.country !== previousLocation?.country || 
              currentLocation?.city !== previousLocation?.city) {
            securityResults.risk_score += 20
            securityResults.threats_detected.push({
              type: 'GEOLOCATION_CHANGE',
              severity: 'medium',
              description: 'Cambio súbito en ubicación geográfica',
              previous_location: previousLocation,
              current_location: currentLocation,
              user_id: user_id
            })

            securityResults.actions_required.push('MULTIFACTOR_AUTH_REQUIRED')
          }
        }
      }
    }

    // 3. Verificar intentos de acceso a recursos privilegiados
    if (event_data?.is_privileged_action) {
      const privilegedAccessResponse = await fetch(
        `${supabaseUrl}/rest/v1/access_controls?user_id=eq.${user_id}&is_active=eq.true&select=*`,
        {
          headers: {
            'apikey': supabaseKey!,
            'Authorization': `Bearer ${supabaseKey}`
          }
        }
      )
      
      const accessControls = await privilegedAccessResponse.json()
      
      if (!accessControls || accessControls.length === 0) {
        securityResults.risk_score += 40
        securityResults.threats_detected.push({
          type: 'UNAUTHORIZED_PRIVILEGED_ACCESS',
          severity: 'critical',
          description: 'Intento de acceso a recursos privilegiados sin autorización',
          user_id: user_id,
          resource: event_data?.resource
        })

        securityResults.actions_required.push('IMMEDIATE_ACCOUNT_SUSPENSION')
      } else {
        // Verificar si el acceso ha expirado
        const activeAccess = accessControls.find((control: any) => {
          if (!control.expires_at) return true
          return new Date(control.expires_at) > new Date()
        })

        if (!activeAccess) {
          securityResults.risk_score += 25
          securityResults.threats_detected.push({
            type: 'EXPIRED_PRIVILEGED_ACCESS',
            severity: 'high',
            description: 'Intento de acceso con permisos privilegios expirados',
            user_id: user_id
          })
        }
      }
    }

    // 4. Detectar operaciones masivas inusuales
    if (event_type.includes('BULK') || event_data?.bulk_operation) {
      const bulkOperationsResponse = await fetch(
        `${supabaseUrl}/rest/v1/audit_logs?action=eq.${event_type}&user_id=eq.${user_id}&created_at=gte.${new Date(Date.now() - 60*60*1000).toISOString()}&select=*`,
        {
          headers: {
            'apikey': supabaseKey!,
            'Authorization': `Bearer ${supabaseKey}`
          }
        }
      )
      
      const bulkOperations = await bulkOperationsResponse.json()
      
      if (bulkOperations.length > 3) { // Más de 3 operaciones masivas en 1 hora
        securityResults.risk_score += 35
        securityResults.threats_detected.push({
          type: 'EXCESSIVE_BULK_OPERATIONS',
          severity: 'high',
          description: `${bulkOperations.length} operaciones masivas en la última hora`,
          user_id: user_id,
          operations_count: bulkOperations.length
        })

        securityResults.actions_required.push('ADMIN_NOTIFICATION')
      }
    }

    // 5. Verificar patrones de acceso fuera de horario
    const currentHour = new Date().getHours()
    const businessHoursStart = 8 // 8 AM
    const businessHoursEnd = 18 // 6 PM
    const businessDays = [1, 2, 3, 4, 5] // Lunes a Viernes
    
    const currentDay = new Date().getDay()
    const isOutsideBusinessHours = currentHour < businessHoursStart || currentHour > businessHoursEnd || !businessDays.includes(currentDay)

    if (isOutsideBusinessHours && (event_type === 'LOGIN_SUCCESS' || event_type === 'DATA_EXPORT')) {
      securityResults.risk_score += 15
      securityResults.threats_detected.push({
        type: 'AFTER_HOURS_ACCESS',
        severity: 'low',
        description: 'Acceso fuera del horario comercial normal',
        access_time: new Date().toISOString(),
        user_id: user_id
      })

      securityResults.actions_required.push('ENHANCED_LOGGING')
    }

    // Determinar nivel de riesgo general
    if (securityResults.risk_score >= 70) {
      securityResults.monitoring_status = 'critical'
    } else if (securityResults.risk_score >= 40) {
      securityResults.monitoring_status = 'high'
    } else if (securityResults.risk_score >= 20) {
      securityResults.monitoring_status = 'medium'
    } else {
      securityResults.monitoring_status = 'normal'
    }

    // Registrar evento de seguridad si se requiere
    if (action === 'log' || securityResults.risk_score > 0) {
      await fetch(`${supabaseUrl}/rest/v1/security_events`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'apikey': supabaseKey!,
          'Authorization': `Bearer ${supabaseKey}`,
          'Prefer': 'return=minimal'
        },
        body: JSON.stringify({
          event_type: event_type,
          severity: securityResults.monitoring_status,
          source_ip: ip_address,
          target_user_id: user_id,
          description: `Análisis de seguridad - Riesgo: ${securityResults.risk_score}/100`,
          event_data: {
            security_analysis: securityResults,
            original_event: requestData
          },
          status: securityResults.monitoring_status === 'critical' ? 'active' : 'monitoring'
        })
      })
    }

    // Enviar respuesta
    return new Response(
      JSON.stringify({
        success: true,
        data: securityResults
      }),
      {
        headers: { ...corsHeaders, 'Content-Type': 'application/json' },
        status: 200
      }
    )

  } catch (error) {
    console.error('Error in security-monitor:', error)
    
    return new Response(
      JSON.stringify({
        error: {
          code: 'SECURITY_MONITOR_ERROR',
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
