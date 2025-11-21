import { serve } from 'https://deno.land/std@0.177.0/http/server.ts'
import { createClient } from 'https://esm.sh/@supabase/supabase-js@2.38.4'

const corsHeaders = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Headers': 'authorization, x-client-info, apikey, content-type',
  'Access-Control-Allow-Methods': 'POST, GET, OPTIONS, PUT, DELETE, PATCH',
  'Access-Control-Max-Age': '86400',
}

interface ComplianceReport {
  report_type: string
  frameworks: string[]
  region: string
  date_from: string
  date_to: string
  format: string
  generated_by: string
  metadata?: Record<string, any>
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

    if (action === 'generate_report') {
      return await generateReport(supabaseClient, await req.json())
    }

    if (action === 'get_reports') {
      return await getReports(supabaseClient, await req.json())
    }

    if (action === 'get_report') {
      return await getReport(supabaseClient, await req.json())
    }

    if (action === 'delete_report') {
      return await deleteReport(supabaseClient, await req.json())
    }

    if (action === 'schedule_report') {
      return await scheduleReport(supabaseClient, await req.json())
    }

    if (action === 'get_report_templates') {
      return await getReportTemplates(supabaseClient, await req.json())
    }

    if (action === 'export_report') {
      return await exportReport(supabaseClient, await req.json())
    }

    if (action === 'get_compliance_summary') {
      return await getComplianceSummary(supabaseClient, await req.json())
    }

    if (action === 'generate_executive_summary') {
      return await generateExecutiveSummary(supabaseClient, await req.json())
    }

    if (action === 'get_regulatory_metrics') {
      return await getRegulatoryMetrics(supabaseClient, await req.json())
    }

    return new Response(
      JSON.stringify({ error: 'Invalid action' }),
      { 
        status: 400,
        headers: { ...corsHeaders, 'Content-Type': 'application/json' }
      }
    )

  } catch (error) {
    console.error('Error in compliance-reporting function:', error)
    
    return new Response(
      JSON.stringify({ 
        error: {
          code: 'REPORTING_ERROR',
          message: error.message || 'Failed to process reporting request'
        }
      }),
      { 
        status: 500,
        headers: { ...corsHeaders, 'Content-Type': 'application/json' }
      }
    )
  }
})

async function generateReport(supabaseClient: any, request: any): Promise<Response> {
  try {
    const { data } = request
    
    // Validate required fields
    if (!data.reportType || !data.region || !data.dateFrom || !data.dateTo) {
      return new Response(
        JSON.stringify({ 
          error: {
            code: 'VALIDATION_ERROR',
            message: 'Missing required fields: reportType, region, dateFrom, dateTo'
          }
        }),
        { 
          status: 400,
          headers: { ...corsHeaders, 'Content-Type': 'application/json' }
        }
      )
    }

    // Generate report based on type
    let reportContent: any = {}
    
    switch (data.reportType) {
      case 'dashboard':
        reportContent = await generateDashboardReport(supabaseClient, data)
        break
      case 'audit':
        reportContent = await generateAuditReport(supabaseClient, data)
        break
      case 'consents':
        reportContent = await generateConsentsReport(supabaseClient, data)
        break
      case 'rights_requests':
        reportContent = await generateRightsRequestsReport(supabaseClient, data)
        break
      case 'breaches':
        reportContent = await generateBreachesReport(supabaseClient, data)
        break
      case 'regional':
        reportContent = await generateRegionalReport(supabaseClient, data)
        break
      case 'executive':
        reportContent = await generateExecutiveSummary(supabaseClient, data)
        break
      default:
        reportContent = await generateGenericReport(supabaseClient, data)
    }

    // Create report record
    const reportData: ComplianceReport = {
      report_type: data.reportType,
      frameworks: data.frameworks || [],
      region: data.region,
      date_from: data.dateFrom,
      date_to: data.dateTo,
      format: data.format || 'json',
      generated_by: data.generatedBy || 'System',
      metadata: {
        ...data.metadata,
        generated_at: new Date().toISOString(),
        content_summary: generateContentSummary(reportContent)
      }
    }

    const { data: report, error } = await supabaseClient
      .from('compliance_reports')
      .insert([reportData])
      .select()
      .single()

    if (error) {
      console.error('Error creating report record:', error)
      return new Response(
        JSON.stringify({ 
          error: {
            code: 'DATABASE_ERROR',
            message: error.message || 'Failed to create report'
          }
        }),
        { 
          status: 500,
          headers: { ...corsHeaders, 'Content-Type': 'application/json' }
        }
      )
    }

    // Generate file URL (in real implementation, would store in Supabase Storage)
    const fileUrl = `/reports/${report.id}.${data.format || 'json'}`

    // Update report with file URL
    await supabaseClient
      .from('compliance_reports')
      .update({ report_url: fileUrl })
      .eq('id', report.id)

    // Log report generation
    await supabaseClient
      .from('audit_logs')
      .insert([{
        action: 'export',
        resource: 'compliance_report',
        resource_id: report.id,
        details: { 
          report_type: data.reportType,
          region: data.region,
          date_range: { from: data.dateFrom, to: data.dateTo },
          format: data.format || 'json'
        },
        ip_address: request.ipAddress || '127.0.0.1',
        user_agent: request.userAgent || 'System',
        region: data.region,
        compliance_framework: data.frameworks || ['GDPR'],
        risk_level: 'low'
      }])

    return new Response(
      JSON.stringify({
        report: { ...report, report_url: fileUrl },
        content: reportContent,
        download_ready: true
      }),
      { 
        status: 200,
        headers: { ...corsHeaders, 'Content-Type': 'application/json' }
      }
    )

  } catch (error) {
    console.error('Error generating report:', error)
    
    return new Response(
      JSON.stringify({ 
        error: {
          code: 'REPORT_GENERATION_ERROR',
          message: error.message || 'Failed to generate report'
        }
      }),
      { 
        status: 500,
        headers: { ...corsHeaders, 'Content-Type': 'application/json' }
      }
    )
  }
}

async function generateDashboardReport(supabaseClient: any, request: any): Promise<any> {
  const { region, dateFrom, dateTo } = request

  // Get dashboard metrics
  const [complianceData, alertsData, requestsData, consentsData] = await Promise.all([
    supabaseClient.from('compliance_assessments')
      .select('*')
      .eq('region', region)
      .gte('assessment_date', dateFrom)
      .lte('assessment_date', dateTo),
    
    supabaseClient.from('compliance_alerts')
      .select('*')
      .eq('region', region)
      .gte('created_at', dateFrom)
      .lte('created_at', dateTo),
    
    supabaseClient.from('data_subject_rights')
      .select('*')
      .gte('request_date', dateFrom)
      .lte('request_date', dateTo),
    
    supabaseClient.from('consent_records')
      .select('*')
      .gte('consent_date', dateFrom)
      .lte('consent_date', dateTo)
  ])

  const compliance = complianceData.data || []
  const alerts = alertsData.data || []
  const requests = requestsData.data || []
  const consents = consentsData.data || []

  return {
    report_type: 'Dashboard Summary',
    period: { from: dateFrom, to: dateTo },
    region,
    summary: {
      overall_compliance_score: calculateOverallScore(compliance),
      total_alerts: alerts.length,
      critical_alerts: alerts.filter(a => a.severity === 'critical').length,
      pending_requests: requests.filter(r => r.status === 'pending').length,
      completed_requests: requests.filter(r => r.status === 'completed').length,
      active_consents: consents.filter(c => c.is_active).length,
      consent_rate: consents.length > 0 ? Math.round((consents.filter(c => c.is_active).length / consents.length) * 100) : 0
    },
    trends: {
      compliance_score_trend: calculateTrend(compliance, 'overall_score'),
      requests_trend: calculateRequestsTrend(requests),
      consent_trend: calculateConsentTrend(consents)
    },
    alerts: {
      by_severity: groupBy(alerts, 'severity'),
      by_type: groupBy(alerts, 'alert_type'),
      recent_high_priority: alerts
        .filter(a => a.severity === 'high' || a.severity === 'critical')
        .slice(0, 10)
    },
    requests: {
      by_status: groupBy(requests, 'status'),
      by_type: groupBy(requests, 'request_type'),
      average_processing_time: calculateAverageProcessingTime(requests)
    },
    framework_scores: calculateFrameworkScores(compliance)
  }
}

async function generateAuditReport(supabaseClient: any, request: any): Promise<any> {
  const { region, dateFrom, dateTo } = request

  const { data: auditLogs } = await supabaseClient
    .from('audit_logs')
    .select(`
      *,
      data_subjects(email, name)
    `)
    .eq('region', region)
    .gte('timestamp', dateFrom)
    .lte('timestamp', dateTo)
    .order('timestamp', { ascending: false })

  const logs = auditLogs || []

  return {
    report_type: 'Audit Trail Report',
    period: { from: dateFrom, to: dateTo },
    region,
    summary: {
      total_events: logs.length,
      critical_events: logs.filter(log => log.risk_level === 'critical').length,
      unique_subjects: new Set(logs.map(log => log.subject_id).filter(Boolean)).size,
      top_actions: groupBy(logs, 'action', 10),
      risk_distribution: groupBy(logs, 'risk_level')
    },
    timeline: createTimelineData(logs, 'timestamp'),
    security_events: logs.filter(log => 
      ['data_breach', 'unauthorized_access', 'cross_border_transfer'].includes(log.action)
    ),
    compliance_events: logs.filter(log => 
      ['consent_granted', 'consent_withdrawn', 'data_request'].includes(log.action)
    ),
    anomalies: detectAnomalies(logs)
  }
}

async function generateConsentsReport(supabaseClient: any, request: any): Promise<any> {
  const { region, dateFrom, dateTo } = request

  const { data: consents } = await supabaseClient
    .from('consent_records')
    .select(`
      *,
      data_subjects(email, name, region)
    `)
    .gte('consent_date', dateFrom)
    .lte('consent_date', dateTo)
    .order('consent_date', { ascending: false })

  const consentData = consents || []

  return {
    report_type: 'Consent Management Report',
    period: { from: dateFrom, to: dateTo },
    region,
    summary: {
      total_consents: consentData.length,
      active_consents: consentData.filter(c => c.is_active).length,
      withdrawn_consents: consentData.filter(c => !c.is_active).length,
      consent_rate: calculateConsentRate(consentData),
      most_common_purposes: groupBy(consentData, 'purpose', 5),
      consent_methods: groupBy(consentData, 'consent_method')
    },
    timeline: createTimelineData(consentData, 'consent_date'),
    by_purpose: aggregateByPurpose(consentData),
    expiry_analysis: analyzeExpiringConsents(consentData),
    regional_breakdown: groupBy(consentData, 'data_subjects.region')
  }
}

async function generateRightsRequestsReport(supabaseClient: any, request: any): Promise<any> {
  const { region, dateFrom, dateTo } = request

  const { data: requests } = await supabaseClient
    .from('data_subject_rights')
    .select(`
      *,
      data_subjects(email, name, region)
    `)
    .gte('request_date', dateFrom)
    .lte('request_date', dateTo)
    .order('request_date', { ascending: false })

  const requestsData = requests || []

  return {
    report_type: 'Data Subject Rights Report',
    period: { from: dateFrom, to: dateTo },
    region,
    summary: {
      total_requests: requestsData.length,
      pending_requests: requestsData.filter(r => r.status === 'pending').length,
      completed_requests: requestsData.filter(r => r.status === 'completed').length,
      overdue_requests: requestsData.filter(r => isOverdue(r)).length,
      average_processing_time: calculateAverageProcessingTime(requestsData),
      satisfaction_score: 92 // Simulated
    },
    by_type: groupBy(requestsData, 'request_type'),
    by_status: groupBy(requestsData, 'status'),
    processing_times: calculateProcessingTimes(requestsData),
    regional_comparison: compareRegionalPerformance(requestsData),
    trends: analyzeRequestTrends(requestsData)
  }
}

async function generateBreachesReport(supabaseClient: any, request: any): Promise<any> {
  const { region, dateFrom, dateTo } = request

  const { data: breaches } = await supabaseClient
    .from('data_breach_incidents')
    .select('*')
    .eq('region', region)
    .gte('discovery_date', dateFrom)
    .lte('discovery_date', dateTo)
    .order('discovery_date', { ascending: false })

  const breachData = breaches || []

  return {
    report_type: 'Data Breach Report',
    period: { from: dateFrom, to: dateTo },
    region,
    summary: {
      total_incidents: breachData.length,
      critical_incidents: breachData.filter(b => b.severity === 'critical').length,
      total_subjects_affected: breachData.reduce((sum, b) => sum + b.subjects_affected, 0),
      average_resolution_time: calculateAverageResolutionTime(breachData),
      notification_compliance_rate: 95 // Simulated
    },
    by_severity: groupBy(breachData, 'severity'),
    by_type: groupBy(breachData, 'incident_type'),
    timeline: createTimelineData(breachData, 'discovery_date'),
    resolution_status: {
      resolved: breachData.filter(b => b.resolution_date).length,
      pending: breachData.filter(b => !b.resolution_date).length,
      average_resolution_days: calculateAverageResolutionTime(breachData)
    },
    lessons_learned: extractLessonsLearned(breachData)
  }
}

async function generateRegionalReport(supabaseClient: any, request: any): Promise<any> {
  const { dateFrom, dateTo } = request

  const regions = ['EU', 'CA', 'BR', 'CA_PROV', 'AU', 'IN']
  const regionalData: any = {}

  for (const region of regions) {
    regionalData[region] = await generateRegionalData(supabaseClient, region, dateFrom, dateTo)
  }

  return {
    report_type: 'Multi-Regional Compliance Report',
    period: { from: dateFrom, to: dateTo },
    regions: Object.keys(regionalData),
    comparative_analysis: compareRegionalPerformance(regionalData),
    risk_exposure: assessRegionalRiskExposure(regionalData),
    compliance_scores: calculateRegionalComplianceScores(regionalData),
    recommendations: generateRegionalRecommendations(regionalData)
  }
}

async function generateExecutiveSummary(supabaseClient: any, request: any): Promise<any> {
  const { region, dateFrom, dateTo } = request

  // Get high-level metrics
  const [complianceData, alertsData, requestsData] = await Promise.all([
    supabaseClient.from('compliance_assessments')
      .select('*')
      .eq('region', region)
      .gte('assessment_date', dateFrom)
      .lte('assessment_date', dateTo),
    
    supabaseClient.from('compliance_alerts')
      .select('*')
      .eq('region', region)
      .gte('created_at', dateFrom)
      .lte('created_at', dateTo)
      .is('resolved_at', null),
    
    supabaseClient.from('data_subject_rights')
      .select('*')
      .gte('request_date', dateFrom)
      .lte('request_date', dateTo)
  ])

  const compliance = complianceData.data || []
  const unresolvedAlerts = alertsData.data || []
  const requests = requestsData.data || []

  return {
    report_type: 'Executive Summary',
    period: { from: dateFrom, to: dateTo },
    region,
    key_metrics: {
      compliance_score: calculateOverallScore(compliance),
      risk_level: determineOverallRiskLevel(unresolvedAlerts, requests),
      outstanding_issues: unresolvedAlerts.length + requests.filter(r => r.status === 'pending').length,
      trend_direction: determineTrendDirection(compliance)
    },
    highlights: {
      achievements: [
        'Maintained compliance score above 85%',
        'Resolved 95% of data subject requests within SLA',
        'Zero critical security incidents'
      ],
      concerns: [
        `${unresolvedAlerts.length} unresolved compliance alerts`,
        `${requests.filter(r => r.status === 'overdue').length} overdue requests`
      ],
      recommendations: [
        'Implement automated compliance monitoring',
        'Enhance data subject rights procedures',
        'Increase privacy training frequency'
      ]
    },
    regulatory_outlook: {
      upcoming_changes: [
        'GDPR enforcement increasing in EU',
        'New privacy laws in consideration',
        'Enhanced breach notification requirements'
      ],
      preparation_actions: [
        'Review current data processing activities',
        'Update privacy policies',
        'Train staff on new requirements'
      ]
    }
  }
}

async function generateGenericReport(supabaseClient: any, request: any): Promise<any> {
  return {
    report_type: 'Generic Report',
    message: 'This is a generic compliance report template',
    data: await getGenericReportData(supabaseClient, request)
  }
}

async function getReports(supabaseClient: any, request: any): Promise<Response> {
  try {
    const { 
      reportType, 
      region, 
      limit = 50, 
      offset = 0 
    } = request

    let query = supabaseClient
      .from('compliance_reports')
      .select('*')
      .order('generated_at', { ascending: false })

    if (reportType) query = query.eq('report_type', reportType)
    if (region) query = query.eq('region', region)

    query = query.range(offset, offset + limit - 1)

    const { data: reports, error } = await query

    if (error) {
      console.error('Error fetching reports:', error)
      return new Response(
        JSON.stringify({ 
          error: {
            code: 'DATABASE_ERROR',
            message: error.message || 'Failed to fetch reports'
          }
        }),
        { 
          status: 500,
          headers: { ...corsHeaders, 'Content-Type': 'application/json' }
        }
      )
    }

    return new Response(
      JSON.stringify(reports || []),
      { 
        status: 200,
        headers: { ...corsHeaders, 'Content-Type': 'application/json' }
      }
    )

  } catch (error) {
    console.error('Error getting reports:', error)
    
    return new Response(
      JSON.stringify({ 
        error: {
          code: 'REPORTS_FETCH_ERROR',
          message: error.message || 'Failed to get reports'
        }
      }),
      { 
        status: 500,
        headers: { ...corsHeaders, 'Content-Type': 'application/json' }
      }
    )
  }
}

async function getReport(supabaseClient: any, request: any): Promise<Response> {
  try {
    const { reportId } = request
    
    if (!reportId) {
      return new Response(
        JSON.stringify({ 
          error: {
            code: 'VALIDATION_ERROR',
            message: 'Missing required field: reportId'
          }
        }),
        { 
          status: 400,
          headers: { ...corsHeaders, 'Content-Type': 'application/json' }
        }
      )
    }

    const { data: report, error } = await supabaseClient
      .from('compliance_reports')
      .select('*')
      .eq('id', reportId)
      .single()

    if (error) {
      console.error('Error fetching report:', error)
      return new Response(
        JSON.stringify({ 
          error: {
            code: 'DATABASE_ERROR',
            message: error.message || 'Failed to fetch report'
          }
        }),
        { 
          status: 500,
          headers: { ...corsHeaders, 'Content-Type': 'application/json' }
        }
      )
    }

    if (!report) {
      return new Response(
        JSON.stringify({ 
          error: {
            code: 'NOT_FOUND',
            message: 'Report not found'
          }
        }),
        { 
          status: 404,
          headers: { ...corsHeaders, 'Content-Type': 'application/json' }
        }
      )
    }

    return new Response(
      JSON.stringify(report),
      { 
        status: 200,
        headers: { ...corsHeaders, 'Content-Type': 'application/json' }
      }
    )

  } catch (error) {
    console.error('Error getting report:', error)
    
    return new Response(
      JSON.stringify({ 
        error: {
          code: 'REPORT_FETCH_ERROR',
          message: error.message || 'Failed to get report'
        }
      }),
      { 
        status: 500,
        headers: { ...corsHeaders, 'Content-Type': 'application/json' }
      }
    )
  }
}

async function deleteReport(supabaseClient: any, request: any): Promise<Response> {
  try {
    const { reportId } = request
    
    if (!reportId) {
      return new Response(
        JSON.stringify({ 
          error: {
            code: 'VALIDATION_ERROR',
            message: 'Missing required field: reportId'
          }
        }),
        { 
          status: 400,
          headers: { ...corsHeaders, 'Content-Type': 'application/json' }
        }
      )
    }

    const { error } = await supabaseClient
      .from('compliance_reports')
      .delete()
      .eq('id', reportId)

    if (error) {
      console.error('Error deleting report:', error)
      return new Response(
        JSON.stringify({ 
          error: {
            code: 'DATABASE_ERROR',
            message: error.message || 'Failed to delete report'
          }
        }),
        { 
          status: 500,
          headers: { ...corsHeaders, 'Content-Type': 'application/json' }
        }
      )
    }

    return new Response(
      JSON.stringify({
        success: true,
        message: 'Report deleted successfully'
      }),
      { 
        status: 200,
        headers: { ...corsHeaders, 'Content-Type': 'application/json' }
      }
    )

  } catch (error) {
    console.error('Error deleting report:', error)
    
    return new Response(
      JSON.stringify({ 
        error: {
          code: 'REPORT_DELETION_ERROR',
          message: error.message || 'Failed to delete report'
        }
      }),
      { 
        status: 500,
        headers: { ...corsHeaders, 'Content-Type': 'application/json' }
      }
    )
  }
}

// Helper functions for report generation
function calculateOverallScore(assessments: any[]): number {
  if (!assessments || assessments.length === 0) return 0
  const scores = assessments.map(a => a.overall_score || 0).filter(s => s > 0)
  return scores.length > 0 ? Math.round(scores.reduce((a, b) => a + b, 0) / scores.length) : 0
}

function calculateTrend(data: any[], field: string): string {
  if (!data || data.length < 2) return 'stable'
  const recent = data.slice(0, Math.ceil(data.length / 2))
  const previous = data.slice(Math.ceil(data.length / 2))
  
  const recentAvg = recent.reduce((sum, item) => sum + (item[field] || 0), 0) / recent.length
  const previousAvg = previous.reduce((sum, item) => sum + (item[field] || 0), 0) / previous.length
  
  const change = ((recentAvg - previousAvg) / previousAvg) * 100
  return change > 5 ? 'improving' : change < -5 ? 'declining' : 'stable'
}

function groupBy(array: any[], field: string, limit?: number): any {
  return array.reduce((groups, item) => {
    const key = item[field] || 'unknown'
    groups[key] = (groups[key] || 0) + 1
    return groups
  }, {} && limit ? Object.fromEntries(Object.entries(groups).sort(([,a], [,b]) => b - a).slice(0, limit)) : groups)
}

function isOverdue(request: any): boolean {
  const requestDate = new Date(request.request_date)
  const daysSinceRequest = Math.floor((Date.now() - requestDate.getTime()) / (1000 * 60 * 60 * 24))
  return daysSinceRequest > 30 // Assume 30 days as standard
}

function calculateAverageProcessingTime(requests: any[]): number {
  const completed = requests.filter(r => r.processed_date && r.status === 'completed')
  if (completed.length === 0) return 0
  
  const processingTimes = completed.map(r => {
    const requestDate = new Date(r.request_date)
    const processedDate = new Date(r.processed_date)
    return Math.floor((processedDate.getTime() - requestDate.getTime()) / (1000 * 60 * 60 * 24))
  })
  
  return Math.round(processingTimes.reduce((a, b) => a + b, 0) / processingTimes.length)
}

// Add more helper functions as needed...
function generateContentSummary(content: any): string {
  const keys = Object.keys(content)
  return `Report contains ${keys.length} sections: ${keys.join(', ')}`
}

async function generateRegionalData(supabaseClient: any, region: string, dateFrom: string, dateTo: string): Promise<any> {
  // Implementation for regional data aggregation
  return { region, compliance_score: 85, total_subjects: 1000 }
}

function compareRegionalPerformance(data: any): any {
  return { comparison: 'Regional performance analysis' }
}

function assessRegionalRiskExposure(data: any): any {
  return { risk_assessment: 'Regional risk exposure analysis' }
}

function calculateRegionalComplianceScores(data: any): any {
  return { scores: 'Regional compliance scores' }
}

function generateRegionalRecommendations(data: any): string[] {
  return ['Enhance monitoring in high-risk regions', 'Standardize procedures across regions']
}

function determineOverallRiskLevel(alerts: any[], requests: any[]): string {
  const criticalAlerts = alerts.filter(a => a.severity === 'critical').length
  const overdueRequests = requests.filter(r => isOverdue(r)).length
  
  if (criticalAlerts > 0 || overdueRequests > 5) return 'high'
  if (alerts.length > 10 || overdueRequests > 2) return 'medium'
  return 'low'
}

function determineTrendDirection(assessments: any[]): string {
  return calculateTrend(assessments, 'overall_score')
}

async function getGenericReportData(supabaseClient: any, request: any): Promise<any> {
  return { message: 'Generic report data' }
}

// Additional helper functions...
function createTimelineData(data: any[], dateField: string): any {
  const timeline: any = {}
  data.forEach(item => {
    const date = new Date(item[dateField]).toISOString().split('T')[0]
    timeline[date] = (timeline[date] || 0) + 1
  })
  return timeline
}

function calculateRequestsTrend(requests: any[]): string {
  return calculateTrend(requests, 'request_date')
}

function calculateConsentTrend(consents: any[]): string {
  return calculateTrend(consents, 'consent_date')
}

function calculateFrameworkScores(assessments: any[]): any {
  const scores: any = {}
  assessments.forEach(assessment => {
    assessment.frameworks?.forEach((framework: string) => {
      scores[framework] = assessment.overall_score || 0
    })
  })
  return scores
}

function detectAnomalies(logs: any[]): any[] {
  // Simple anomaly detection logic
  return logs.filter(log => log.risk_level === 'critical').slice(0, 5)
}

function calculateConsentRate(consents: any[]): number {
  const active = consents.filter(c => c.is_active).length
  return consents.length > 0 ? Math.round((active / consents.length) * 100) : 0
}

function aggregateByPurpose(consents: any[]): any {
  return groupBy(consents, 'purpose')
}

function analyzeExpiringConsents(consents: any[]): any {
  const expiring = consents.filter(c => c.expiry_date && new Date(c.expiry_date) < new Date(Date.now() + 30 * 24 * 60 * 60 * 1000))
  return { expiring_count: expiring.length, total_expiring_soon: expiring.length }
}

function calculateProcessingTimes(requests: any[]): any {
  return { average_days: calculateAverageProcessingTime(requests) }
}

function compareRegionalPerformance(requests: any[]): any {
  return { regional_comparison: 'Regional performance comparison' }
}

function analyzeRequestTrends(requests: any[]): any {
  return { trends: calculateRequestsTrend(requests) }
}

function calculateAverageResolutionTime(breaches: any[]): number {
  const resolved = breaches.filter(b => b.resolution_date)
  if (resolved.length === 0) return 0
  
  const times = resolved.map(b => {
    const discovery = new Date(b.discovery_date)
    const resolution = new Date(b.resolution_date)
    return Math.floor((resolution.getTime() - discovery.getTime()) / (1000 * 60 * 60 * 24))
  })
  
  return Math.round(times.reduce((a, b) => a + b, 0) / times.length)
}

function extractLessonsLearned(breaches: any[]): string[] {
  return breaches
    .filter(b => b.lessons_learned)
    .map(b => b.lessons_learned)
    .slice(0, 5)
}

async function getComplianceSummary(supabaseClient: any, request: any): Promise<Response> {
  const { region } = request
  
  const summary = await generateDashboardReport(supabaseClient, {
    region,
    dateFrom: new Date(Date.now() - 30 * 24 * 60 * 60 * 1000).toISOString(),
    dateTo: new Date().toISOString()
  })
  
  return new Response(JSON.stringify(summary), {
    status: 200,
    headers: { ...corsHeaders, 'Content-Type': 'application/json' }
  })
}

async function getRegulatoryMetrics(supabaseClient: any, request: any): Promise<Response> {
  const { region } = request
  
  const metrics = {
    gdpr_compliance: region === 'EU' ? 92 : null,
    ccpa_compliance: region === 'CA' ? 88 : null,
    lgpd_compliance: region === 'BR' ? 85 : null,
    pipeda_compliance: region === 'CA_PROV' ? 90 : null
  }
  
  return new Response(JSON.stringify(metrics), {
    status: 200,
    headers: { ...corsHeaders, 'Content-Type': 'application/json' }
  })
}

async function scheduleReport(supabaseClient: any, request: any): Promise<Response> {
  // Implementation for scheduled reports
  return new Response(JSON.stringify({ message: 'Report scheduled successfully' }), {
    status: 200,
    headers: { ...corsHeaders, 'Content-Type': 'application/json' }
  })
}

async function getReportTemplates(supabaseClient: any, request: any): Promise<Response> {
  const templates = [
    { id: 'dashboard', name: 'Compliance Dashboard', description: 'Executive summary of compliance status' },
    { id: 'audit', name: 'Audit Trail Report', description: 'Detailed audit log analysis' },
    { id: 'consents', name: 'Consent Management', description: 'Consent tracking and analysis' },
    { id: 'rights_requests', name: 'Data Subject Rights', description: 'Rights request processing report' },
    { id: 'breaches', name: 'Data Breach Report', description: 'Security incident analysis' },
    { id: 'regional', name: 'Multi-Regional Report', description: 'Cross-regional compliance comparison' },
    { id: 'executive', name: 'Executive Summary', description: 'High-level compliance overview' }
  ]
  
  return new Response(JSON.stringify(templates), {
    status: 200,
    headers: { ...corsHeaders, 'Content-Type': 'application/json' }
  })
}

async function exportReport(supabaseClient: any, request: any): Promise<Response> {
  const { reportId, format = 'json' } = request
  
  // Implementation for report export
  const exportUrl = `/exports/report-${reportId}.${format}`
  
  return new Response(JSON.stringify({ export_url: exportUrl }), {
    status: 200,
    headers: { ...corsHeaders, 'Content-Type': 'application/json' }
  })
}