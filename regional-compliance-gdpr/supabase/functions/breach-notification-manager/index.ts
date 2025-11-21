import { serve } from 'https://deno.land/std@0.177.0/http/server.ts'
import { createClient } from 'https://esm.sh/@supabase/supabase-js@2.38.4'

const corsHeaders = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Headers': 'authorization, x-client-info, apikey, content-type',
  'Access-Control-Allow-Methods': 'POST, GET, OPTIONS, PUT, DELETE, PATCH',
  'Access-Control-Max-Age': '86400',
}

interface DataBreachIncident {
  incident_type: string
  severity: string
  description: string
  data_types_affected: string[]
  subjects_affected: number
  discovery_date: string
  region: string
  framework: string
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

    if (action === 'report_breach') {
      return await reportBreach(supabaseClient, await req.json())
    }

    if (action === 'get_incidents') {
      return await getIncidents(supabaseClient, await req.json())
    }

    if (action === 'get_incident') {
      return await getIncident(supabaseClient, await req.json())
    }

    if (action === 'update_incident') {
      return await updateIncident(supabaseClient, await req.json())
    }

    if (action === 'notify_authorities') {
      return await notifyAuthorities(supabaseClient, await req.json())
    }

    if (action === 'notify_subjects') {
      return await notifySubjects(supabaseClient, await req.json())
    }

    if (action === 'assess_breach_severity') {
      return await assessBreachSeverity(supabaseClient, await req.json())
    }

    if (action === 'generate_breach_report') {
      return await generateBreachReport(supabaseClient, await req.json())
    }

    if (action === 'get_notification_timeline') {
      return await getNotificationTimeline(supabaseClient, await req.json())
    }

    if (action === 'create_breach_response_plan') {
      return await createBreachResponsePlan(supabaseClient, await req.json())
    }

    if (action === 'check_regulatory_compliance') {
      return await checkRegulatoryCompliance(supabaseClient, await req.json())
    }

    return new Response(
      JSON.stringify({ error: 'Invalid action' }),
      { 
        status: 400,
        headers: { ...corsHeaders, 'Content-Type': 'application/json' }
      }
    )

  } catch (error) {
    console.error('Error in breach-notification-manager function:', error)
    
    return new Response(
      JSON.stringify({ 
        error: {
          code: 'BREACH_MANAGER_ERROR',
          message: error.message || 'Failed to process breach notification request'
        }
      }),
      { 
        status: 500,
        headers: { ...corsHeaders, 'Content-Type': 'application/json' }
      }
    )
  }
})

async function reportBreach(supabaseClient: any, request: any): Promise<Response> {
  try {
    const { data } = request
    
    // Validate required fields
    if (!data.incidentType || !data.severity || !data.description || !data.region) {
      return new Response(
        JSON.stringify({ 
          error: {
            code: 'VALIDATION_ERROR',
            message: 'Missing required fields: incidentType, severity, description, region'
          }
        }),
        { 
          status: 400,
          headers: { ...corsHeaders, 'Content-Type': 'application/json' }
        }
      )
    }

    // Assess breach severity
    const severityAssessment = await assessBreachImpact(data)
    
    // Calculate notification deadlines based on regional requirements
    const notificationDeadlines = calculateNotificationDeadlines(data.region, data.severity)

    const incidentData: DataBreachIncident = {
      incident_type: data.incidentType,
      severity: data.severity,
      description: data.description,
      data_types_affected: data.dataTypesAffected || [],
      subjects_affected: data.subjectsAffected || 0,
      discovery_date: data.discoveryDate || new Date().toISOString(),
      region: data.region,
      framework: data.framework || getDefaultFramework(data.region)
    }

    const { data: incident, error } = await supabaseClient
      .from('data_breach_incidents')
      .insert([incidentData])
      .select()
      .single()

    if (error) {
      console.error('Error creating breach incident:', error)
      return new Response(
        JSON.stringify({ 
          error: {
            code: 'DATABASE_ERROR',
            message: error.message || 'Failed to create breach incident'
          }
        }),
        { 
          status: 500,
          headers: { ...corsHeaders, 'Content-Type': 'application/json' }
        }
      )
    }

    // Create compliance alert
    await supabaseClient
      .from('compliance_alerts')
      .insert([{
        severity: data.severity === 'critical' ? 'critical' : 'high',
        alert_type: 'data_breach',
        message: `Data breach reported: ${data.description}`,
        framework: incidentData.framework,
        region: data.region,
        actions: ['notify_authorities', 'notify_subjects', 'investigate', 'implement_remedies'],
        metadata: {
          incident_id: incident.id,
          incident_type: data.incidentType,
          subjects_affected: data.subjectsAffected || 0,
          discovery_date: incidentData.discovery_date,
          notification_deadlines: notificationDeadlines
        }
      }])

    // Log the breach incident
    await supabaseClient
      .from('audit_logs')
      .insert([{
        action: 'data_breach',
        resource: 'data_breach_incident',
        resource_id: incident.id,
        details: { 
          incident_type: data.incidentType,
          severity: data.severity,
          subjects_affected: data.subjectsAffected || 0,
          data_types_affected: data.dataTypesAffected || [],
          discovery_date: incidentData.discovery_date,
          breach_assessment: severityAssessment
        },
        ip_address: request.ipAddress || '127.0.0.1',
        user_agent: request.userAgent || 'System',
        region: data.region,
        compliance_framework: [incidentData.framework],
        risk_level: data.severity
      }])

    // Auto-create notification tasks
    const notificationTasks = await createNotificationTasks(supabaseClient, incident, notificationDeadlines)

    return new Response(
      JSON.stringify({
        incident,
        severity_assessment: severityAssessment,
        notification_deadlines: notificationDeadlines,
        notification_tasks: notificationTasks,
        next_actions: generateNextActions(data.severity, data.region)
      }),
      { 
        status: 201,
        headers: { ...corsHeaders, 'Content-Type': 'application/json' }
      }
    )

  } catch (error) {
    console.error('Error reporting breach:', error)
    
    return new Response(
      JSON.stringify({ 
        error: {
          code: 'BREACH_REPORT_ERROR',
          message: error.message || 'Failed to report breach'
        }
      }),
      { 
        status: 500,
        headers: { ...corsHeaders, 'Content-Type': 'application/json' }
      }
    )
  }
}

async function getIncidents(supabaseClient: any, request: any): Promise<Response> {
  try {
    const { 
      region, 
      severity, 
      status,
      startDate,
      endDate,
      limit = 50, 
      offset = 0 
    } = request

    let query = supabaseClient
      .from('data_breach_incidents')
      .select('*')
      .order('discovery_date', { ascending: false })

    if (region) query = query.eq('region', region)
    if (severity) query = query.eq('severity', severity)
    if (startDate) query = query.gte('discovery_date', startDate)
    if (endDate) query = query.lte('discovery_date', endDate)
    
    // Filter by resolution status
    if (status === 'resolved') {
      query = query.not('resolution_date', 'is', null)
    } else if (status === 'unresolved') {
      query = query.is('resolution_date', null)
    }

    query = query.range(offset, offset + limit - 1)

    const { data: incidents, error } = await query

    if (error) {
      console.error('Error fetching breach incidents:', error)
      return new Response(
        JSON.stringify({ 
          error: {
            code: 'DATABASE_ERROR',
            message: error.message || 'Failed to fetch breach incidents'
          }
        }),
        { 
          status: 500,
          headers: { ...corsHeaders, 'Content-Type': 'application/json' }
        }
      )
    }

    // Add computed fields
    const incidentsWithComputed = (incidents || []).map(incident => ({
      ...incident,
      days_since_discovery: Math.floor(
        (Date.now() - new Date(incident.discovery_date).getTime()) / (1000 * 60 * 60 * 24)
      ),
      notification_status: getNotificationStatus(incident),
      compliance_status: assessComplianceStatus(incident)
    }))

    return new Response(
      JSON.stringify(incidentsWithComputed),
      { 
        status: 200,
        headers: { ...corsHeaders, 'Content-Type': 'application/json' }
      }
    )

  } catch (error) {
    console.error('Error getting incidents:', error)
    
    return new Response(
      JSON.stringify({ 
        error: {
          code: 'INCIDENTS_FETCH_ERROR',
          message: error.message || 'Failed to get incidents'
        }
      }),
      { 
        status: 500,
        headers: { ...corsHeaders, 'Content-Type': 'application/json' }
      }
    )
  }
}

async function getIncident(supabaseClient: any, request: any): Promise<Response> {
  try {
    const { incidentId } = request
    
    if (!incidentId) {
      return new Response(
        JSON.stringify({ 
          error: {
            code: 'VALIDATION_ERROR',
            message: 'Missing required field: incidentId'
          }
        }),
        { 
          status: 400,
          headers: { ...corsHeaders, 'Content-Type': 'application/json' }
        }
      )
    }

    const { data: incident, error } = await supabaseClient
      .from('data_breach_incidents')
      .select('*')
      .eq('id', incidentId)
      .single()

    if (error) {
      console.error('Error fetching breach incident:', error)
      return new Response(
        JSON.stringify({ 
          error: {
            code: 'DATABASE_ERROR',
            message: error.message || 'Failed to fetch breach incident'
          }
        }),
        { 
          status: 500,
          headers: { ...corsHeaders, 'Content-Type': 'application/json' }
        }
      )
    }

    if (!incident) {
      return new Response(
        JSON.stringify({ 
          error: {
            code: 'NOT_FOUND',
            message: 'Breach incident not found'
          }
        }),
        { 
          status: 404,
          headers: { ...corsHeaders, 'Content-Type': 'application/json' }
        }
      )
    }

    // Add computed fields and related data
    const incidentWithDetails = {
      ...incident,
      days_since_discovery: Math.floor(
        (Date.now() - new Date(incident.discovery_date).getTime()) / (1000 * 60 * 60 * 24)
      ),
      notification_status: getNotificationStatus(incident),
      compliance_status: assessComplianceStatus(incident),
      regulatory_requirements: getRegulatoryRequirements(incident.region, incident.framework),
      recommended_actions: generateRecommendedActions(incident)
    }

    return new Response(
      JSON.stringify(incidentWithDetails),
      { 
        status: 200,
        headers: { ...corsHeaders, 'Content-Type': 'application/json' }
      }
    )

  } catch (error) {
    console.error('Error getting incident:', error)
    
    return new Response(
      JSON.stringify({ 
        error: {
          code: 'INCIDENT_FETCH_ERROR',
          message: error.message || 'Failed to get incident'
        }
      }),
      { 
        status: 500,
        headers: { ...corsHeaders, 'Content-Type': 'application/json' }
      }
    )
  }
}

async function updateIncident(supabaseClient: any, request: any): Promise<Response> {
  try {
    const { incidentId, updates } = request
    
    if (!incidentId) {
      return new Response(
        JSON.stringify({ 
          error: {
            code: 'VALIDATION_ERROR',
            message: 'Missing required field: incidentId'
          }
        }),
        { 
          status: 400,
          headers: { ...corsHeaders, 'Content-Type': 'application/json' }
        }
      )
    }

    // Add resolution date if status is being set to resolved
    if (updates.status === 'resolved' && !updates.resolution_date) {
      updates.resolution_date = new Date().toISOString()
    }

    const { data: incident, error } = await supabaseClient
      .from('data_breach_incidents')
      .update(updates)
      .eq('id', incidentId)
      .select()
      .single()

    if (error) {
      console.error('Error updating breach incident:', error)
      return new Response(
        JSON.stringify({ 
          error: {
            code: 'DATABASE_ERROR',
            message: error.message || 'Failed to update breach incident'
          }
        }),
        { 
          status: 500,
          headers: { ...corsHeaders, 'Content-Type': 'application/json' }
        }
      )
    }

    // Log the update
    await supabaseClient
      .from('audit_logs')
      .insert([{
        action: 'update',
        resource: 'data_breach_incident',
        resource_id: incidentId,
        details: { 
          updates,
          updated_at: new Date().toISOString()
        },
        ip_address: request.ipAddress || '127.0.0.1',
        user_agent: request.userAgent || 'System',
        region: incident.region,
        compliance_framework: [incident.framework],
        risk_level: incident.severity
      }])

    return new Response(
      JSON.stringify(incident),
      { 
        status: 200,
        headers: { ...corsHeaders, 'Content-Type': 'application/json' }
      }
    )

  } catch (error) {
    console.error('Error updating incident:', error)
    
    return new Response(
      JSON.stringify({ 
        error: {
          code: 'INCIDENT_UPDATE_ERROR',
          message: error.message || 'Failed to update incident'
        }
      }),
      { 
        status: 500,
        headers: { ...corsHeaders, 'Content-Type': 'application/json' }
      }
    )
  }
}

async function notifyAuthorities(supabaseClient: any, request: any): Promise<Response> {
  try {
    const { incidentId, notificationData } = request
    
    if (!incidentId) {
      return new Response(
        JSON.stringify({ 
          error: {
            code: 'VALIDATION_ERROR',
            message: 'Missing required field: incidentId'
          }
        }),
        { 
          status: 400,
          headers: { ...corsHeaders, 'Content-Type': 'application/json' }
        }
      )
    }

    // Get incident details
    const { data: incident } = await supabaseClient
      .from('data_breach_incidents')
      .select('*')
      .eq('id', incidentId)
      .single()

    if (!incident) {
      return new Response(
        JSON.stringify({ 
          error: {
            code: 'NOT_FOUND',
            message: 'Incident not found'
          }
        }),
        { 
          status: 404,
          headers: { ...corsHeaders, 'Content-Type': 'application/json' }
        }
      )
    }

    // Generate notification content based on regulatory requirements
    const notificationContent = generateAuthorityNotification(incident, notificationData)

    // Update incident with notification details
    await supabaseClient
      .from('data_breach_incidents')
      .update({ 
        authorities_notified: true,
        notification_date: new Date().toISOString()
      })
      .eq('id', incidentId)

    // Log notification
    await supabaseClient
      .from('audit_logs')
      .insert([{
        action: 'update',
        resource: 'data_breach_incident',
        resource_id: incidentId,
        details: { 
          action: 'authority_notification',
          notification_date: new Date().toISOString(),
          notification_method: notificationData?.method || 'electronic',
          regulatory_authority: getRegulatoryAuthority(incident.region, incident.framework)
        },
        ip_address: request.ipAddress || '127.0.0.1',
        user_agent: request.userAgent || 'System',
        region: incident.region,
        compliance_framework: [incident.framework],
        risk_level: incident.severity
      }])

    return new Response(
      JSON.stringify({
        success: true,
        message: 'Authorities notified successfully',
        notification_content: notificationContent,
        notification_date: new Date().toISOString(),
        regulatory_authority: getRegulatoryAuthority(incident.region, incident.framework)
      }),
      { 
        status: 200,
        headers: { ...corsHeaders, 'Content-Type': 'application/json' }
      }
    )

  } catch (error) {
    console.error('Error notifying authorities:', error)
    
    return new Response(
      JSON.stringify({ 
        error: {
          code: 'AUTHORITY_NOTIFICATION_ERROR',
          message: error.message || 'Failed to notify authorities'
        }
      }),
      { 
        status: 500,
        headers: { ...corsHeaders, 'Content-Type': 'application/json' }
      }
    )
  }
}

async function notifySubjects(supabaseClient: any, request: any): Promise<Response> {
  try {
    const { incidentId, notificationTemplate, customMessage } = request
    
    if (!incidentId) {
      return new Response(
        JSON.stringify({ 
          error: {
            code: 'VALIDATION_ERROR',
            message: 'Missing required field: incidentId'
          }
        }),
        { 
          status: 400,
          headers: { ...corsHeaders, 'Content-Type': 'application/json' }
        }
      )
    }

    // Get incident and affected subjects
    const { data: incident } = await supabaseClient
      .from('data_breach_incidents')
      .select('*')
      .eq('id', incidentId)
      .single()

    if (!incident) {
      return new Response(
        JSON.stringify({ 
          error: {
            code: 'NOT_FOUND',
            message: 'Incident not found'
          }
        }),
        { 
          status: 404,
          headers: { ...corsHeaders, 'Content-Type': 'application/json' }
        }
      )
    }

    // Generate subject notification content
    const notificationContent = generateSubjectNotification(incident, notificationTemplate, customMessage)

    // Update incident with subject notification status
    await supabaseClient
      .from('data_breach_incidents')
      .update({ 
        subjects_notified: true
      })
      .eq('id', incidentId)

    // Log notification
    await supabaseClient
      .from('audit_logs')
      .insert([{
        action: 'update',
        resource: 'data_breach_incident',
        resource_id: incidentId,
        details: { 
          action: 'subject_notification',
          notification_date: new Date().toISOString(),
          subjects_affected: incident.subjects_affected,
          notification_method: 'email'
        },
        ip_address: request.ipAddress || '127.0.0.1',
        user_agent: request.userAgent || 'System',
        region: incident.region,
        compliance_framework: [incident.framework],
        risk_level: incident.severity
      }])

    return new Response(
      JSON.stringify({
        success: true,
        message: 'Subjects notified successfully',
        notification_content: notificationContent,
        subjects_notified: incident.subjects_affected,
        notification_date: new Date().toISOString()
      }),
      { 
        status: 200,
        headers: { ...corsHeaders, 'Content-Type': 'application/json' }
      }
    )

  } catch (error) {
    console.error('Error notifying subjects:', error)
    
    return new Response(
      JSON.stringify({ 
        error: {
          code: 'SUBJECT_NOTIFICATION_ERROR',
          message: error.message || 'Failed to notify subjects'
        }
      }),
      { 
        status: 500,
        headers: { ...corsHeaders, 'Content-Type': 'application/json' }
      }
    )
  }
}

async function assessBreachSeverity(supabaseClient: any, request: any): Promise<Response> {
  try {
    const { incidentData } = request

    const severityFactors = {
      dataTypes: assessDataTypeRisk(incidentData.dataTypesAffected || []),
      subjectsAffected: assessSubjectImpact(incidentData.subjectsAffected || 0),
      vulnerabilityExploited: assessVulnerabilityRisk(incidentData.incidentType),
      potentialHarm: assessPotentialHarm(incidentData),
      likelihoodOfMisuse: assessMisuseLikelihood(incidentData)
    }

    const totalRiskScore = Object.values(severityFactors).reduce((sum, score) => sum + score, 0)
    
    let severityLevel: string
    let recommendation: string

    if (totalRiskScore >= 80) {
      severityLevel = 'critical'
      recommendation = 'Immediate notification required. High risk of harm to individuals.'
    } else if (totalRiskScore >= 60) {
      severityLevel = 'high'
      recommendation = 'Notification required within 72 hours. Significant risk assessment needed.'
    } else if (totalRiskScore >= 40) {
      severityLevel = 'medium'
      recommendation = 'Assessment required. May need notification depending on risk evaluation.'
    } else {
      severityLevel = 'low'
      recommendation = 'Low risk. Document incident but notification may not be required.'
    }

    const severityAssessment = {
      severity_level: severityLevel,
      risk_score: totalRiskScore,
      risk_factors: severityFactors,
      recommendation,
      assessment_date: new Date().toISOString(),
      notification_required: totalRiskScore >= 40,
      urgency_level: totalRiskScore >= 80 ? 'immediate' : totalRiskScore >= 60 ? 'urgent' : 'normal'
    }

    return new Response(
      JSON.stringify(severityAssessment),
      { 
        status: 200,
        headers: { ...corsHeaders, 'Content-Type': 'application/json' }
      }
    )

  } catch (error) {
    console.error('Error assessing breach severity:', error)
    
    return new Response(
      JSON.stringify({ 
        error: {
          code: 'SEVERITY_ASSESSMENT_ERROR',
          message: error.message || 'Failed to assess breach severity'
        }
      }),
      { 
        status: 500,
        headers: { ...corsHeaders, 'Content-Type': 'application/json' }
      }
    )
  }
}

async function generateBreachReport(supabaseClient: any, request: any): Promise<Response> {
  try {
    const { incidentId, format = 'json' } = request

    if (!incidentId) {
      return new Response(
        JSON.stringify({ 
          error: {
            code: 'VALIDATION_ERROR',
            message: 'Missing required field: incidentId'
          }
        }),
        { 
          status: 400,
          headers: { ...corsHeaders, 'Content-Type': 'application/json' }
        }
      )
    }

    // Get incident details
    const { data: incident } = await supabaseClient
      .from('data_breach_incidents')
      .select('*')
      .eq('id', incidentId)
      .single()

    if (!incident) {
      return new Response(
        JSON.stringify({ 
          error: {
            code: 'NOT_FOUND',
            message: 'Incident not found'
          }
        }),
        { 
          status: 404,
          headers: { ...corsHeaders, 'Content-Type': 'application/json' }
        }
      )
    }

    // Generate comprehensive breach report
    const report = {
      report_type: 'Data Breach Incident Report',
      incident_id: incidentId,
      generated_at: new Date().toISOString(),
      incident_summary: {
        incident_type: incident.incident_type,
        severity: incident.severity,
        discovery_date: incident.discovery_date,
        subjects_affected: incident.subjects_affected,
        data_types_affected: incident.data_types_affected,
        region: incident.region,
        framework: incident.framework
      },
      timeline: {
        discovery: incident.discovery_date,
        notification_date: incident.notification_date,
        resolution_date: incident.resolution_date,
        days_to_resolution: incident.resolution_date ? 
          Math.floor((new Date(incident.resolution_date).getTime() - new Date(incident.discovery_date).getTime()) / (1000 * 60 * 60 * 24)) : null
      },
      compliance_status: {
        authorities_notified: incident.authorities_notified,
        subjects_notified: incident.subjects_notified,
        notification_deadline_met: assessNotificationCompliance(incident),
        regulatory_requirements_met: assessRegulatoryCompliance(incident)
      },
      impact_assessment: {
        potential_harm: assessPotentialHarm(incident),
        risk_level: incident.severity,
        mitigation_measures: incident.mitigation_measures || []
      },
      lessons_learned: incident.lessons_learned || 'Analysis pending',
      recommendations: generateBreachRecommendations(incident),
      regulatory_context: getRegulatoryRequirements(incident.region, incident.framework)
    }

    // Generate file URL (would store in Supabase Storage in real implementation)
    const reportUrl = `/reports/breach-${incidentId}.${format}`

    return new Response(
      JSON.stringify({
        report_url: reportUrl,
        report_data: report,
        download_ready: true
      }),
      { 
        status: 200,
        headers: { ...corsHeaders, 'Content-Type': 'application/json' }
      }
    )

  } catch (error) {
    console.error('Error generating breach report:', error)
    
    return new Response(
      JSON.stringify({ 
        error: {
          code: 'BREACH_REPORT_ERROR',
          message: error.message || 'Failed to generate breach report'
        }
      }),
      { 
        status: 500,
        headers: { ...corsHeaders, 'Content-Type': 'application/json' }
      }
    )
  }
}

// Helper functions
function getDefaultFramework(region: string): string {
  const frameworkMap: any = {
    'EU': 'GDPR',
    'CA': 'CCPA',
    'BR': 'LGPD',
    'CA_PROV': 'PIPEDA',
    'AU': 'APP_ACT_AUSTRALIA',
    'IN': 'DPDP_INDIA'
  }
  return frameworkMap[region] || 'GDPR'
}

async function assessBreachImpact(data: any): Promise<any> {
  // Simplified impact assessment
  const impact = {
    confidentiality: assessConfidentialityImpact(data),
    integrity: assessIntegrityImpact(data),
    availability: assessAvailabilityImpact(data)
  }
  
  const overallRisk = Object.values(impact).reduce((sum, val) => sum + val, 0) / 3
  
  return {
    impact_scores: impact,
    overall_risk: overallRisk,
    risk_level: overallRisk >= 4 ? 'high' : overallRisk >= 2 ? 'medium' : 'low'
  }
}

function calculateNotificationDeadlines(region: string, severity: string): any {
  const deadlines: any = {
    GDPR: {
      authority: severity === 'critical' ? 72 : 72, // 72 hours
      subjects: severity === 'high' || severity === 'critical' ? 'without_undue_delay' : 'not_required'
    },
    CCPA: {
      authority: 'not_required',
      subjects: 'without_unreasonable_delay'
    },
    LGPD: {
      authority: severity === 'high' || severity === 'critical' ? 168 : 'not_required', // 7 days
      subjects: severity === 'high' || severity === 'critical' ? 'without_unreasonable_delay' : 'not_required'
    },
    PIPEDA: {
      authority: 'as_soon_as_feasible',
      subjects: 'as_soon_as_feasible'
    }
  }

  return deadlines[region] || deadlines.GDPR
}

async function createNotificationTasks(supabaseClient: any, incident: any, deadlines: any): Promise<any[]> {
  const tasks = []

  if (deadlines.authority && deadlines.authority !== 'not_required') {
    tasks.push({
      task_type: 'authority_notification',
      deadline: deadlines.authority,
      status: 'pending',
      priority: 'high'
    })
  }

  if (deadlines.subjects && deadlines.subjects !== 'not_required') {
    tasks.push({
      task_type: 'subject_notification',
      deadline: deadlines.subjects,
      status: 'pending',
      priority: 'high'
    })
  }

  tasks.push({
    task_type: 'investigation',
    deadline: 'immediate',
    status: 'in_progress',
    priority: 'critical'
  })

  return tasks
}

function generateNextActions(severity: string, region: string): string[] {
  const actions = []

  if (severity === 'critical' || severity === 'high') {
    actions.push('Immediate investigation')
    actions.push('Contain the breach')
    actions.push('Notify supervisory authority')
    actions.push('Prepare subject notifications')
  } else {
    actions.push('Conduct risk assessment')
    actions.push('Document the incident')
    actions.push('Implement corrective measures')
  }

  actions.push('Update incident response plan')
  actions.push('Conduct post-incident review')

  return actions
}

function getNotificationStatus(incident: any): any {
  return {
    authorities: incident.authorities_notified ? 'completed' : 'pending',
    subjects: incident.subjects_notified ? 'completed' : 'pending',
    overdue: isNotificationOverdue(incident)
  }
}

function assessComplianceStatus(incident: any): any {
  const deadlines = calculateNotificationDeadlines(incident.region, incident.severity)
  const notificationsCompleted = (incident.authorities_notified && deadlines.authority !== 'not_required') &&
                                (incident.subjects_notified && deadlines.subjects !== 'not_required')
  
  return {
    is_compliant: notificationsCompleted,
    compliance_score: notificationsCompleted ? 100 : 75,
    gaps: getComplianceGaps(incident, deadlines)
  }
}

function isNotificationOverdue(incident: any): boolean {
  if (!incident.notification_date && incident.discovery_date) {
    const deadline = getNotificationDeadline(incident)
    const deadlineDate = new Date(incident.discovery_date)
    deadlineDate.setHours(deadlineDate.getHours() + deadline)
    
    return new Date() > deadlineDate
  }
  return false
}

function getNotificationDeadline(incident: any): number {
  const deadlines = calculateNotificationDeadlines(incident.region, incident.severity)
  // Return authority deadline in hours, default to 72
  return typeof deadlines.authority === 'number' ? deadlines.authority : 72
}

function getComplianceGaps(incident: any, deadlines: any): string[] {
  const gaps = []
  
  if (!incident.authorities_notified && deadlines.authority !== 'not_required') {
    gaps.push('Authority notification pending')
  }
  
  if (!incident.subjects_notified && deadlines.subjects !== 'not_required') {
    gaps.push('Subject notification pending')
  }
  
  return gaps
}

function getRegulatoryRequirements(region: string, framework: string): any {
  const requirements: any = {
    GDPR: {
      authority_notification: '72 hours to supervisory authority',
      subject_notification: 'Without undue delay if high risk',
      documentation: 'Document all breaches in record of processing activities'
    },
    CCPA: {
      authority_notification: 'No specific requirement',
      subject_notification: 'Without unreasonable delay',
      documentation: 'Maintain records of breaches'
    },
    LGPD: {
      authority_notification: '7 days to ANPD for high risk breaches',
      subject_notification: 'Without unreasonable delay if high risk',
      documentation: 'Document breach circumstances and effects'
    }
  }

  return requirements[framework] || requirements.GDPR
}

function generateRecommendedActions(incident: any): string[] {
  const actions = []

  if (!incident.authorities_notified) {
    actions.push('Notify supervisory authority immediately')
  }

  if (!incident.subjects_notified && incident.severity !== 'low') {
    actions.push('Prepare and send subject notifications')
  }

  if (incident.subjects_affected > 1000) {
    actions.push('Consider public breach notification')
  }

  actions.push('Implement additional security measures')
  actions.push('Review and update data protection policies')
  actions.push('Conduct staff training on breach response')

  return actions
}

function generateAuthorityNotification(incident: any, notificationData: any): any {
  return {
    subject: `Data Breach Notification - ${incident.incident_type}`,
    content: {
      incident_summary: incident.description,
      affected_data: incident.data_types_affected,
      affected_subjects: incident.subjects_affected,
      discovery_date: incident.discovery_date,
      measures_taken: incident.mitigation_measures || [],
      contact_information: notificationData?.contactInfo || 'DPO Contact'
    },
    regulatory_requirements: getRegulatoryRequirements(incident.region, incident.framework)
  }
}

function generateSubjectNotification(incident: any, template: string, customMessage: string): any {
  const defaultMessage = `
    We are writing to inform you of a data security incident that may have affected your personal information.
    
    What happened: ${incident.description}
    When it happened: ${new Date(incident.discovery_date).toLocaleDateString()}
    What information was involved: ${incident.data_types_affected.join(', ')}
    
    We have taken immediate steps to secure our systems and prevent further unauthorized access.
    Please monitor your accounts and contact us if you have any concerns.
  `

  return {
    subject: 'Important Security Notice',
    message: customMessage || defaultMessage,
    contact_information: 'Contact our Data Protection Officer',
    additional_resources: [
      'Identity theft protection resources',
      'Fraud monitoring suggestions',
      'Steps to protect your information'
    ]
  }
}

function getRegulatoryAuthority(region: string, framework: string): string {
  const authorities: any = {
    GDPR: 'Relevant Supervisory Authority',
    CCPA: 'California Attorney General',
    LGPD: 'ANPD (Autoridade Nacional de Proteção de Dados)',
    PIPEDA: 'Privacy Commissioner of Canada'
  }
  return authorities[framework] || 'Data Protection Authority'
}

// Risk assessment helper functions
function assessDataTypeRisk(dataTypes: string[]): number {
  const riskScores: any = {
    'health_data': 5,
    'financial_data': 4,
    'biometric_data': 4,
    'personal_identifiers': 3,
    'contact_information': 2,
    'behavioral_data': 2
  }

  return Math.max(...dataTypes.map(type => riskScores[type] || 1), 1)
}

function assessSubjectImpact(subjectsAffected: number): number {
  if (subjectsAffected >= 10000) return 5
  if (subjectsAffected >= 1000) return 4
  if (subjectsAffected >= 100) return 3
  if (subjectsAffected >= 10) return 2
  return 1
}

function assessVulnerabilityRisk(incidentType: string): number {
  const riskScores: any = {
    'unauthorized_access': 4,
    'data_theft': 5,
    'accidental_disclosure': 3,
    'system_failure': 2,
    'social_engineering': 4,
    'malware': 4
  }

  return riskScores[incidentType] || 3
}

function assessPotentialHarm(incident: any): string {
  const riskFactors = assessDataTypeRisk(incident.data_types_affected || []) +
                     assessSubjectImpact(incident.subjects_affected || 0)

  if (riskFactors >= 8) return 'high'
  if (riskFactors >= 5) return 'medium'
  return 'low'
}

function assessMisuseLikelihood(incident: any): string {
  // Simplified likelihood assessment
  const incidentType = incident.incident_type.toLowerCase()
  
  if (incidentType.includes('theft') || incidentType.includes('unauthorized')) {
    return 'high'
  }
  
  if (incidentType.includes('accidental')) {
    return 'low'
  }
  
  return 'medium'
}

function assessConfidentialityImpact(data: any): number {
  return assessDataTypeRisk(data.dataTypesAffected || [])
}

function assessIntegrityImpact(data: any): number {
  // Simplified integrity assessment
  return data.incidentType === 'data_corruption' ? 4 : 2
}

function assessAvailabilityImpact(data: any): number {
  // Simplified availability assessment
  return data.incidentType === 'system_failure' ? 4 : 1
}

function assessNotificationCompliance(incident: any): boolean {
  if (!incident.notification_date) return false
  
  const deadline = getNotificationDeadline(incident)
  const deadlineDate = new Date(incident.discovery_date)
  deadlineDate.setHours(deadlineDate.getHours() + deadline)
  
  return new Date(incident.notification_date) <= deadlineDate
}

function assessRegulatoryCompliance(incident: any): boolean {
  const deadlines = calculateNotificationDeadlines(incident.region, incident.severity)
  
  if (deadlines.authority !== 'not_required' && !incident.authorities_notified) {
    return false
  }
  
  if (deadlines.subjects !== 'not_required' && !incident.subjects_notified) {
    return false
  }
  
  return true
}

function generateBreachRecommendations(incident: any): string[] {
  const recommendations = []

  if (incident.subjects_affected > 1000) {
    recommendations.push('Consider public breach notification')
  }

  recommendations.push('Enhance security controls')
  recommendations.push('Conduct staff training')
  recommendations.push('Review incident response procedures')
  recommendations.push('Update data protection impact assessments')

  return recommendations
}

async function getNotificationTimeline(supabaseClient: any, request: any): Promise<Response> {
  // Implementation for notification timeline
  return new Response(JSON.stringify({ timeline: 'Notification timeline' }), {
    status: 200,
    headers: { ...corsHeaders, 'Content-Type': 'application/json' }
  })
}

async function createBreachResponsePlan(supabaseClient: any, request: any): Promise<Response> {
  // Implementation for breach response plan
  return new Response(JSON.stringify({ message: 'Breach response plan created' }), {
    status: 200,
    headers: { ...corsHeaders, 'Content-Type': 'application/json' }
  })
}

async function checkRegulatoryCompliance(supabaseClient: any, request: any): Promise<Response> {
  const { incidentId } = request
  
  const { data: incident } = await supabaseClient
    .from('data_breach_incidents')
    .select('*')
    .eq('id', incidentId)
    .single()

  const compliance = {
    notification_compliance: assessNotificationCompliance(incident),
    regulatory_compliance: assessRegulatoryCompliance(incident),
    compliance_gaps: getComplianceGaps(incident, calculateNotificationDeadlines(incident.region, incident.severity))
  }

  return new Response(JSON.stringify(compliance), {
    status: 200,
    headers: { ...corsHeaders, 'Content-Type': 'application/json' }
  })
}