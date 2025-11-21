import { serve } from "https://deno.land/std@0.168.0/http/server.ts"

const corsHeaders = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Headers': 'authorization, x-client-info, apikey, content-type',
  'Access-Control-Allow-Methods': 'POST, GET, OPTIONS, PUT, DELETE, PATCH',
  'Access-Control-Max-Age': '86400',
  'Access-Control-Allow-Credentials': 'false'
}

interface AuditLogData {
  user_id?: string;
  session_id?: string;
  action_type: string;
  table_name?: string;
  record_id?: string;
  old_values?: any;
  new_values?: any;
  ip_address?: string;
  user_agent?: string;
  device_info?: any;
  location_info?: any;
  severity?: string;
  success?: boolean;
  error_message?: string;
  execution_time_ms?: number;
  metadata?: any;
}

serve(async (req) => {
  if (req.method === 'OPTIONS') {
    return new Response(null, { status: 200, headers: corsHeaders })
  }

  try {
    const startTime = Date.now()
    const requestData: AuditLogData = await req.json()
    
    // Obtener información del cliente
    const clientIP = req.headers.get('x-forwarded-for') || req.headers.get('x-real-ip') || 'unknown'
    const userAgent = req.headers.get('user-agent') || 'unknown'
    const referer = req.headers.get('referer')
    
    // Enriquecer datos con información del contexto
    const enrichedData: AuditLogData = {
      ...requestData,
      ip_address: clientIP,
      user_agent: userAgent,
      execution_time_ms: requestData.execution_time_ms || (Date.now() - startTime),
      severity: requestData.severity || 'info',
      success: requestData.success !== false,
      created_at: new Date().toISOString()
    }

    // Determinar severidad basada en el tipo de acción
    const highSeverityActions = ['DELETE', 'LOGIN_FAILED', 'ACCESS_DENIED', 'SECURITY_BREACH', 'ADMIN_ACCESS']
    const mediumSeverityActions = ['UPDATE', 'CREATE', 'LOGOUT', 'PASSWORD_CHANGE', 'SETTINGS_CHANGE']
    
    if (!enrichedData.severity) {
      if (highSeverityActions.includes(enrichedData.action_type)) {
        enrichedData.severity = 'high'
      } else if (mediumSeverityActions.includes(enrichedData.action_type)) {
        enrichedData.severity = 'medium'
      } else {
        enrichedData.severity = 'low'
      }
    }

    // Hash de integridad para datos críticos
    let integrityHash = ''
    if (enrichedData.new_values || enrichedData.old_values) {
      const dataToHash = JSON.stringify({
        old: enrichedData.old_values,
        new: enrichedData.new_values,
        timestamp: enrichedData.created_at,
        action: enrichedData.action_type
      })
      const encoder = new TextEncoder()
      const data = encoder.encode(dataToHash)
      const hashBuffer = await crypto.subtle.digest('SHA-256', data)
      const hashArray = Array.from(new Uint8Array(hashBuffer))
      integrityHash = hashArray.map(b => b.toString(16).padStart(2, '0')).join('')
    }

    // Insertar en la tabla de auditoría
    const supabaseUrl = Deno.env.get('SUPABASE_URL')
    const supabaseKey = Deno.env.get('SUPABASE_SERVICE_ROLE_KEY')
    
    const auditLogResponse = await fetch(`${supabaseUrl}/rest/v1/audit_logs`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'apikey': supabaseKey!,
        'Authorization': `Bearer ${supabaseKey}`,
        'Prefer': 'return=minimal'
      },
      body: JSON.stringify({
        tenant_id: '00000000-0000-0000-0000-000000000000', // ID de tenant por defecto
        user_id: enrichedData.user_id,
        action: enrichedData.action_type,
        resource_type: enrichedData.table_name,
        resource_id: enrichedData.record_id,
        details: {
          old_values: enrichedData.old_values,
          new_values: enrichedData.new_values,
          ip_address: enrichedData.ip_address,
          user_agent: enrichedData.user_agent,
          device_info: enrichedData.device_info,
          location_info: enrichedData.location_info,
          severity: enrichedData.severity,
          success: enrichedData.success,
          error_message: enrichedData.error_message,
          execution_time_ms: enrichedData.execution_time_ms,
          integrity_hash: integrityHash,
          metadata: enrichedData.metadata,
          referer: referer,
          created_at: enrichedData.created_at
        },
        ip_address: enrichedData.ip_address,
        user_agent: enrichedData.user_agent
      })
    })

    if (!auditLogResponse.ok) {
      const error = await auditLogResponse.text()
      console.error('Error inserting audit log:', error)
    }

    // Registrar en user_activity_logs también
    if (enrichedData.user_id) {
      await fetch(`${supabaseUrl}/rest/v1/user_activity_logs`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'apikey': supabaseKey!,
          'Authorization': `Bearer ${supabaseKey}`,
          'Prefer': 'return=minimal'
        },
        body: JSON.stringify({
          user_id: enrichedData.user_id,
          activity_type: enrichedData.action_type,
          description: `${enrichedData.action_type} en ${enrichedData.table_name || 'sistema'}`,
          resource_type: enrichedData.table_name,
          resource_id: enrichedData.record_id,
          ip_address: enrichedData.ip_address,
          user_agent: enrichedData.user_agent,
          location: enrichedData.location_info,
          events: {
            old_values: enrichedData.old_values,
            new_values: enrichedData.new_values,
            success: enrichedData.success,
            error_message: enrichedData.error_message,
            metadata: enrichedData.metadata
          }
        })
      })
    }

    // Generar alerta de seguridad si es necesario
    if (enrichedData.severity === 'high' || enrichedData.action_type.includes('SECURITY')) {
      await fetch(`${supabaseUrl}/rest/v1/security_alerts`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'apikey': supabaseKey!,
          'Authorization': `Bearer ${supabaseKey}`,
          'Prefer': 'return=minimal'
        },
        body: JSON.stringify({
          alert_type: 'AUDIT_HIGH_SEVERITY',
          severity: enrichedData.severity,
          title: `Evento de alta severidad: ${enrichedData.action_type}`,
          description: `Acción crítica detectada: ${enrichedData.action_type}`,
          source_ip: enrichedData.ip_address,
          triggering_user_id: enrichedData.user_id,
          alert_data: {
            action_type: enrichedData.action_type,
            resource_type: enrichedData.table_name,
            resource_id: enrichedData.record_id,
            success: enrichedData.success,
            error_message: enrichedData.error_message
          }
        })
      })
    }

    const executionTime = Date.now() - startTime
    
    return new Response(
      JSON.stringify({ 
        success: true, 
        message: 'Audit log recorded successfully',
        execution_time_ms: executionTime,
        log_id: integrityHash || null
      }),
      {
        headers: { ...corsHeaders, 'Content-Type': 'application/json' },
        status: 200
      }
    )

  } catch (error) {
    console.error('Error in audit-logger:', error)
    
    return new Response(
      JSON.stringify({
        error: {
          code: 'AUDIT_LOG_ERROR',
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
