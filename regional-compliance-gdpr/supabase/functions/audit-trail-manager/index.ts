import { serve } from 'https://deno.land/std@0.177.0/http/server.ts'
import { createClient } from 'https://esm.sh/@supabase/supabase-js@2.38.4'

const corsHeaders = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Headers': 'authorization, x-client-info, apikey, content-type',
  'Access-Control-Allow-Methods': 'POST, GET, OPTIONS, PUT, DELETE, PATCH',
  'Access-Control-Max-Age': '86400',
}

interface AuditLogEntry {
  subject_id?: string
  user_id?: string
  action: string
  resource: string
  resource_id?: string
  details: Record<string, any>
  ip_address?: string
  user_agent?: string
  timestamp?: string
  region: string
  compliance_framework: string[]
  risk_level: string
}

serve(async (req) => {
  if (req.method === 'OPTIONS') {
    return new Response(null, { headers: corsHeaders })
  }

  try {
    const supabaseClient = createClient(
      Deno.env.get('SUPABASE_URL') ?? '',
      Deno.env.get('SUPABASE_ANON_KEY') ?? ''
    )

    const { action } = await req.json()

    if (action === 'create_log') {
      return await createAuditLog(supabaseClient, await req.json())
    }

    if (action === 'get_logs') {
      return await getAuditLogs(supabaseClient, await req.json())
    }

    if (action === 'search_logs') {
      return await searchAuditLogs(supabaseClient, await req.json())
    }

    if (action === 'export_logs') {
      return await exportAuditLogs(supabaseClient, await req.json())
    }

    if (action === 'cleanup_logs') {
      return await cleanupOldLogs(supabaseClient, await req.json())
    }

    if (action === 'get_compliance_timeline') {
      return await getComplianceTimeline(supabaseClient, await req.json())
    }

    return new Response(
      JSON.stringify({ error: 'Invalid action' }),
      { 
        status: 400,
        headers: { ...corsHeaders, 'Content-Type': 'application/json' }
      }
    )

  } catch (error) {
    console.error('Error in audit-trail-manager function:', error)
    
    return new Response(
      JSON.stringify({ 
        error: {
          code: 'AUDIT_MANAGER_ERROR',
          message: error.message || 'Failed to process audit request'
        }
      }),
      { 
        status: 500,
        headers: { ...corsHeaders, 'Content-Type': 'application/json' }
      }
    )
  }
})

async function createAuditLog(supabaseClient: any, request: any): Promise<Response> {
  try {
    const { data } = request
    
    // Validate required fields
    if (!data.action || !data.resource || !data.region) {
      return new Response(
        JSON.stringify({ 
          error: {
            code: 'VALIDATION_ERROR',
            message: 'Missing required fields: action, resource, region'
          }
        }),
        { 
          status: 400,
          headers: { ...corsHeaders, 'Content-Type': 'application/json' }
        }
      )
    }

    // Create audit log entry
    const auditData: AuditLogEntry = {
      subject_id: data.subjectId || null,
      user_id: data.userId || null,
      action: data.action,
      resource: data.resource,
      resource_id: data.resourceId || null,
      details: data.details || {},
      ip_address: data.ipAddress || '127.0.0.1',
      user_agent: data.userAgent || 'Unknown',
      timestamp: new Date().toISOString(),
      region: data.region,
      compliance_framework: data.complianceFramework || ['GDPR'],
      risk_level: data.riskLevel || 'low'
    }

    const { data: log, error } = await supabaseClient
      .from('audit_logs')
      .insert([auditData])
      .select()
      .single()

    if (error) {
      console.error('Error inserting audit log:', error)
      return new Response(
        JSON.stringify({ 
          error: {
            code: 'DATABASE_ERROR',
            message: error.message || 'Failed to create audit log'
          }
        }),
        { 
          status: 500,
          headers: { ...corsHeaders, 'Content-Type': 'application/json' }
        }
      )
    }

    // Check if this audit event should trigger an alert
    await checkForAuditAlerts(supabaseClient, log)

    return new Response(
      JSON.stringify(log),
      { 
        status: 201,
        headers: { ...corsHeaders, 'Content-Type': 'application/json' }
      }
    )

  } catch (error) {
    console.error('Error creating audit log:', error)
    
    return new Response(
      JSON.stringify({ 
        error: {
          code: 'AUDIT_CREATION_ERROR',
          message: error.message || 'Failed to create audit log'
        }
      }),
      { 
        status: 500,
        headers: { ...corsHeaders, 'Content-Type': 'application/json' }
      }
    )
  }
}

async function getAuditLogs(supabaseClient: any, request: any): Promise<Response> {
  try {
    const { 
      subjectId, 
      action, 
      region, 
      framework, 
      riskLevel,
      startDate,
      endDate,
      limit = 100,
      offset = 0 
    } = request

    let query = supabaseClient
      .from('audit_logs')
      .select(`
        *,
        data_subjects(email, name, region)
      `)
      .order('timestamp', { ascending: false })

    if (subjectId) query = query.eq('subject_id', subjectId)
    if (action) query = query.eq('action', action)
    if (region) query = query.eq('region', region)
    if (riskLevel) query = query.eq('risk_level', riskLevel)
    if (startDate) query = query.gte('timestamp', startDate)
    if (endDate) query = query.lte('timestamp', endDate)

    query = query.range(offset, offset + limit - 1)

    const { data: logs, error } = await query

    if (error) {
      console.error('Error fetching audit logs:', error)
      return new Response(
        JSON.stringify({ 
          error: {
            code: 'DATABASE_ERROR',
            message: error.message || 'Failed to fetch audit logs'
          }
        }),
        { 
          status: 500,
          headers: { ...corsHeaders, 'Content-Type': 'application/json' }
        }
      )
    }

    return new Response(
      JSON.stringify(logs || []),
      { 
        status: 200,
        headers: { ...corsHeaders, 'Content-Type': 'application/json' }
      }
    )

  } catch (error) {
    console.error('Error getting audit logs:', error)
    
    return new Response(
      JSON.stringify({ 
        error: {
          code: 'AUDIT_FETCH_ERROR',
          message: error.message || 'Failed to fetch audit logs'
        }
      }),
      { 
        status: 500,
        headers: { ...corsHeaders, 'Content-Type': 'application/json' }
      }
    )
  }
}

async function searchAuditLogs(supabaseClient: any, request: any): Promise<Response> {
  try {
    const { searchTerm, searchFields, startDate, endDate, limit = 50 } = request

    if (!searchTerm) {
      return new Response(
        JSON.stringify({ 
          error: {
            code: 'VALIDATION_ERROR',
            message: 'Missing required field: searchTerm'
          }
        }),
        { 
          status: 400,
          headers: { ...corsHeaders, 'Content-Type': 'application/json' }
        }
      )
    }

    let query = supabaseClient
      .from('audit_logs')
      .select(`
        *,
        data_subjects(email, name, region)
      `)
      .or(
        `details::text.ilike.%${searchTerm}%,action.ilike.%${searchTerm}%,resource.ilike.%${searchTerm}`
      )
      .order('timestamp', { ascending: false })
      .limit(limit)

    if (startDate) query = query.gte('timestamp', startDate)
    if (endDate) query = query.lte('timestamp', endDate)

    const { data: logs, error } = await query

    if (error) {
      console.error('Error searching audit logs:', error)
      return new Response(
        JSON.stringify({ 
          error: {
            code: 'DATABASE_ERROR',
            message: error.message || 'Failed to search audit logs'
          }
        }),
        { 
          status: 500,
          headers: { ...corsHeaders, 'Content-Type': 'application/json' }
        }
      )
    }

    return new Response(
      JSON.stringify(logs || []),
      { 
        status: 200,
        headers: { ...corsHeaders, 'Content-Type': 'application/json' }
      }
    )

  } catch (error) {
    console.error('Error searching audit logs:', error)
    
    return new Response(
      JSON.stringify({ 
        error: {
          code: 'AUDIT_SEARCH_ERROR',
          message: error.message || 'Failed to search audit logs'
        }
      }),
      { 
        status: 500,
        headers: { ...corsHeaders, 'Content-Type': 'application/json' }
      }
    )
  }
}

async function exportAuditLogs(supabaseClient: any, request: any): Promise<Response> {
  try {
    const { format = 'json', startDate, endDate, filters = {} } = request

    // Get filtered logs
    let query = supabaseClient
      .from('audit_logs')
      .select(`
        *,
        data_subjects(email, name, region)
      `)
      .order('timestamp', { ascending: false })

    if (startDate) query = query.gte('timestamp', startDate)
    if (endDate) query = query.lte('timestamp', endDate)
    
    Object.entries(filters).forEach(([key, value]) => {
      if (value) query = query.eq(key, value)
    })

    const { data: logs, error } = await query

    if (error) {
      console.error('Error fetching logs for export:', error)
      return new Response(
        JSON.stringify({ 
          error: {
            code: 'DATABASE_ERROR',
            message: error.message || 'Failed to fetch logs for export'
          }
        }),
        { 
          status: 500,
          headers: { ...corsHeaders, 'Content-Type': 'application/json' }
        }
      )
    }

    const exportData = {
      export_info: {
        format,
        generated_at: new Date().toISOString(),
        total_logs: logs?.length || 0,
        date_range: { startDate, endDate }
      },
      logs: logs || []
    }

    // In a real implementation, this would create a file in Supabase Storage
    const exportUrl = `/exports/audit-logs-${Date.now()}.${format}`

    // Log the export action
    await supabaseClient
      .from('audit_logs')
      .insert([{
        action: 'export',
        resource: 'audit_logs',
        details: { 
          export_format: format,
          export_url: exportUrl,
          total_logs: logs?.length || 0
        },
        ip_address: request.ipAddress || '127.0.0.1',
        user_agent: request.userAgent || 'System',
        region: 'SYSTEM',
        compliance_framework: ['GDPR'],
        risk_level: 'low'
      }])

    return new Response(
      JSON.stringify({
        export_url: exportUrl,
        export_data: exportData,
        download_ready: true
      }),
      { 
        status: 200,
        headers: { ...corsHeaders, 'Content-Type': 'application/json' }
      }
    )

  } catch (error) {
    console.error('Error exporting audit logs:', error)
    
    return new Response(
      JSON.stringify({ 
        error: {
          code: 'EXPORT_ERROR',
          message: error.message || 'Failed to export audit logs'
        }
      }),
      { 
        status: 500,
        headers: { ...corsHeaders, 'Content-Type': 'application/json' }
      }
    )
  }
}

async function cleanupOldLogs(supabaseClient: any, request: any): Promise<Response> {
  try {
    const { retentionDays = 365, dryRun = true } = request

    const cutoffDate = new Date()
    cutoffDate.setDate(cutoffDate.getDate() - retentionDays)
    const cutoffISO = cutoffDate.toISOString()

    if (dryRun) {
      // Count logs that would be deleted
      const { count, error } = await supabaseClient
        .from('audit_logs')
        .select('*', { count: 'exact', head: true })
        .lt('timestamp', cutoffISO)

      if (error) {
        throw error
      }

      return new Response(
        JSON.stringify({ 
          message: 'Dry run completed',
          logs_to_delete: count || 0,
          retention_days: retentionDays,
          cutoff_date: cutoffISO
        }),
        { 
          status: 200,
          headers: { ...corsHeaders, 'Content-Type': 'application/json' }
        }
      )
    } else {
      // Actually delete old logs
      const { data, error, count } = await supabaseClient
        .from('audit_logs')
        .delete()
        .lt('timestamp', cutoffISO)
        .select('*', { count: 'exact' })

      if (error) {
        throw error
      }

      // Log the cleanup action
      await supabaseClient
        .from('audit_logs')
        .insert([{
          action: 'cleanup',
          resource: 'audit_logs',
          details: { 
            retention_days: retentionDays,
            cutoff_date: cutoffISO,
            logs_deleted: count || 0,
            cleanup_date: new Date().toISOString()
          },
          ip_address: '127.0.0.1',
          user_agent: 'System',
          region: 'SYSTEM',
          compliance_framework: ['GDPR'],
          risk_level: 'low'
        }])

      return new Response(
        JSON.stringify({
          message: 'Cleanup completed successfully',
          logs_deleted: count || 0,
          retention_days: retentionDays,
          cutoff_date: cutoffISO
        }),
        { 
          status: 200,
          headers: { ...corsHeaders, 'Content-Type': 'application/json' }
        }
      )
    }

  } catch (error) {
    console.error('Error cleaning up old logs:', error)
    
    return new Response(
      JSON.stringify({ 
        error: {
          code: 'CLEANUP_ERROR',
          message: error.message || 'Failed to cleanup old logs'
        }
      }),
      { 
        status: 500,
        headers: { ...corsHeaders, 'Content-Type': 'application/json' }
      }
    )
  }
}

async function getComplianceTimeline(supabaseClient: any, request: any): Promise<Response> {
  try {
    const { region, days = 30 } = request

    const startDate = new Date()
    startDate.setDate(startDate.getDate() - days)
    const startISO = startDate.toISOString()

    let query = supabaseClient
      .from('audit_logs')
      .select(`
        *,
        data_subjects(email, name, region)
      `)
      .gte('timestamp', startISO)
      .order('timestamp', { ascending: false })

    if (region) query = query.eq('region', region)

    const { data: logs, error } = await query

    if (error) {
      console.error('Error fetching compliance timeline:', error)
      return new Response(
        JSON.stringify({ 
          error: {
            code: 'DATABASE_ERROR',
            message: error.message || 'Failed to fetch compliance timeline'
          }
        }),
        { 
          status: 500,
          headers: { ...corsHeaders, 'Content-Type': 'application/json' }
        }
      )
    }

    // Group logs by date for timeline view
    const timeline: Record<string, any[]> = {}
    
    logs?.forEach(log => {
      const date = log.timestamp.split('T')[0] // Get date part only
      if (!timeline[date]) {
        timeline[date] = []
      }
      timeline[date].push(log)
    })

    // Create summary statistics
    const stats = {
      total_events: logs?.length || 0,
      by_action: {},
      by_region: {},
      by_risk_level: {},
      critical_events: logs?.filter(log => log.risk_level === 'critical').length || 0
    }

    logs?.forEach(log => {
      // Count by action
      stats.by_action[log.action] = (stats.by_action[log.action] || 0) + 1
      
      // Count by region
      stats.by_region[log.region] = (stats.by_region[log.region] || 0) + 1
      
      // Count by risk level
      stats.by_risk_level[log.risk_level] = (stats.by_risk_level[log.risk_level] || 0) + 1
    })

    return new Response(
      JSON.stringify({
        timeline,
        stats,
        date_range: {
          start: startISO,
          end: new Date().toISOString()
        },
        region_filter: region
      }),
      { 
        status: 200,
        headers: { ...corsHeaders, 'Content-Type': 'application/json' }
      }
    )

  } catch (error) {
    console.error('Error getting compliance timeline:', error)
    
    return new Response(
      JSON.stringify({ 
        error: {
          code: 'TIMELINE_ERROR',
          message: error.message || 'Failed to get compliance timeline'
        }
      }),
      { 
        status: 500,
        headers: { ...corsHeaders, 'Content-Type': 'application/json' }
      }
    )
  }
}

async function checkForAuditAlerts(supabaseClient: any, log: any): Promise<void> {
  try {
    // Check for high-risk activities that should trigger alerts
    const alertConditions = [
      { action: 'data_breach', severity: 'critical', alert_type: 'data_breach' },
      { action: 'delete', severity: 'high', alert_type: 'control_failure' },
      { action: 'cross_border_transfer', severity: 'medium', alert_type: 'cross_border_violation' }
    ]

    const matchingCondition = alertConditions.find(condition => 
      condition.action === log.action
    )

    if (matchingCondition) {
      await supabaseClient
        .from('compliance_alerts')
        .insert([{
          subject_id: log.subject_id,
          severity: matchingCondition.severity,
          alert_type: matchingCondition.alert_type,
          message: `High-risk activity detected: ${log.action} on ${log.resource}`,
          framework: log.compliance_framework.join(', '),
          region: log.region,
          actions: ['notify_admin', 'review_activity'],
          metadata: {
            log_id: log.id,
            action: log.action,
            resource: log.resource,
            timestamp: log.timestamp
          }
        }])
    }
  } catch (error) {
    console.error('Error checking for audit alerts:', error)
  }
}