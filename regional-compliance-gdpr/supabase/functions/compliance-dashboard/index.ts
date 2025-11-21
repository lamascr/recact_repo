import { serve } from 'https://deno.land/std@0.177.0/http/server.ts'
import { createClient } from 'https://esm.sh/@supabase/supabase-js@2.38.4'
import { corsHeaders } from '../_shared/cors.ts'

interface DashboardMetrics {
  overallScore: number;
  frameworkScores: Record<string, number>;
  activeDataSubjects: number;
  pendingRequests: number;
  overdueRequests: number;
  riskExposure: string;
  lastAssessment: Date;
  nextAssessment: Date;
  trend: 'improving' | 'stable' | 'declining';
  alerts: ComplianceAlert[];
  metrics: {
    consentRate: number;
    requestResponseTime: number;
    dataSubjectSatisfaction: number;
    complianceBreaches: number;
    trainingCompletion: number;
    riskMitigationRate: number;
  };
}

interface ComplianceAlert {
  id: string;
  severity: 'low' | 'medium' | 'high' | 'critical';
  type: string;
  message: string;
  framework: string;
  createdAt: string;
  resolvedAt?: string;
  actions: string[];
}

serve(async (req) => {
  // Handle CORS preflight requests
  if (req.method === 'OPTIONS') {
    return new Response(null, { headers: corsHeaders })
  }

  try {
    const supabaseClient = createClient(
      Deno.env.get('SUPABASE_URL') ?? '',
      Deno.env.get('SUPABASE_ANON_KEY') ?? ''
    )

    const { action, region } = await req.json()

    if (action === 'get_dashboard') {
      return await getComplianceDashboard(supabaseClient, region || 'GDPR')
    }

    if (action === 'get_alerts') {
      return await getComplianceAlerts(supabaseClient, region || 'GDPR')
    }

    if (action === 'generate_dashboard_report') {
      return await generateDashboardReport(supabaseClient, region || 'GDPR')
    }

    return new Response(
      JSON.stringify({ error: 'Invalid action' }),
      { 
        status: 400,
        headers: { ...corsHeaders, 'Content-Type': 'application/json' }
      }
    )

  } catch (error) {
    console.error('Error in compliance-dashboard function:', error)
    
    return new Response(
      JSON.stringify({ 
        error: {
          code: 'DASHBOARD_ERROR',
          message: error.message || 'Failed to process dashboard request'
        }
      }),
      { 
        status: 500,
        headers: { ...corsHeaders, 'Content-Type': 'application/json' }
      }
    )
  }
})

async function getComplianceDashboard(supabaseClient: any, region: string): Promise<Response> {
  try {
    // Get overall compliance score based on completed assessments
    const { data: assessments } = await supabaseClient
      .from('compliance_assessments')
      .select('*')
      .eq('region', region)
      .order('assessment_date', { ascending: false })
      .limit(12)

    // Calculate overall score
    let overallScore = 0
    if (assessments && assessments.length > 0) {
      const recentScores = assessments.slice(0, 3).map(a => a.overall_score || 0)
      overallScore = Math.round(recentScores.reduce((a, b) => a + b, 0) / recentScores.length)
    }

    // Get framework scores
    const frameworkScores: Record<string, number> = {
      'GDPR': 0,
      'CCPA': 0,
      'LGPD': 0,
      'PIPEDA': 0,
      'APP_ACT_AUSTRALIA': 0,
      'DPDP_INDIA': 0
    }

    // Simulate framework scores based on assessment data
    for (const framework in frameworkScores) {
      const frameworkAssessments = assessments?.filter(a => 
        a.frameworks?.includes(framework)
      ) || []
      
      if (frameworkAssessments.length > 0) {
        frameworkScores[framework] = Math.round(
          frameworkAssessments.slice(0, 3).reduce((sum, a) => sum + (a.overall_score || 0), 0) / 3
        )
      }
    }

    // Get active data subjects count
    const { count: activeDataSubjects } = await supabaseClient
      .from('data_subjects')
      .select('*', { count: 'exact', head: true })
      .eq('region', region)

    // Get pending requests count
    const { count: pendingRequests } = await supabaseClient
      .from('data_subject_rights')
      .select('*', { count: 'exact', head: true })
      .eq('status', 'pending')

    // Get overdue requests (requests past their due date)
    const { count: overdueRequests } = await supabaseClient
      .rpc('get_overdue_requests_count', { region_param: region })

    // Determine risk level
    let riskExposure: string = 'low'
    if (overdueRequests && overdueRequests > 0) {
      riskExposure = overdueRequests > 5 ? 'critical' : overdueRequests > 2 ? 'high' : 'medium'
    }

    // Calculate trend
    let trend: 'improving' | 'stable' | 'declining' = 'stable'
    if (assessments && assessments.length >= 2) {
      const recent = assessments[0].overall_score || 0
      const previous = assessments[1].overall_score || 0
      const improvement = recent - previous
      
      if (improvement > 5) trend = 'improving'
      else if (improvement < -5) trend = 'declining'
    }

    // Get key metrics
    const metrics = await getComplianceMetrics(supabaseClient, region)

    const dashboardData: DashboardMetrics = {
      overallScore,
      frameworkScores,
      activeDataSubjects: activeDataSubjects || 0,
      pendingRequests: pendingRequests || 0,
      overdueRequests: overdueRequests || 0,
      riskExposure,
      lastAssessment: assessments?.[0]?.assessment_date || new Date(),
      nextAssessment: new Date(Date.now() + 30 * 24 * 60 * 60 * 1000), // 30 days from now
      trend,
      alerts: [],
      metrics
    }

    return new Response(
      JSON.stringify(dashboardData),
      { 
        status: 200,
        headers: { ...corsHeaders, 'Content-Type': 'application/json' }
      }
    )

  } catch (error) {
    console.error('Error getting compliance dashboard:', error)
    
    return new Response(
      JSON.stringify({ 
        error: {
          code: 'DASHBOARD_FETCH_ERROR',
          message: error.message || 'Failed to fetch compliance dashboard'
        }
      }),
      { 
        status: 500,
        headers: { ...corsHeaders, 'Content-Type': 'application/json' }
      }
    )
  }
}

async function getComplianceAlerts(supabaseClient: any, region: string): Promise<Response> {
  try {
    const { data: alerts } = await supabaseClient
      .from('compliance_alerts')
      .select('*')
      .eq('region', region)
      .is('resolved_at', null)
      .order('created_at', { ascending: false })
      .limit(50)

    const formattedAlerts: ComplianceAlert[] = (alerts || []).map(alert => ({
      id: alert.id,
      severity: alert.severity,
      type: alert.alert_type,
      message: alert.message,
      framework: alert.framework,
      createdAt: alert.created_at,
      resolvedAt: alert.resolved_at,
      actions: alert.actions || []
    }))

    return new Response(
      JSON.stringify(formattedAlerts),
      { 
        status: 200,
        headers: { ...corsHeaders, 'Content-Type': 'application/json' }
      }
    )

  } catch (error) {
    console.error('Error getting compliance alerts:', error)
    
    return new Response(
      JSON.stringify({ 
        error: {
          code: 'ALERTS_FETCH_ERROR',
          message: error.message || 'Failed to fetch compliance alerts'
        }
      }),
      { 
        status: 500,
        headers: { ...corsHeaders, 'Content-Type': 'application/json' }
      }
    )
  }
}

async function generateDashboardReport(supabaseClient: any, region: string): Promise<Response> {
  try {
    // This would generate a comprehensive dashboard report
    const dashboardData = await getComplianceDashboard(supabaseClient, region)
    
    // In a real implementation, this would:
    // 1. Fetch comprehensive data from multiple tables
    // 2. Generate charts and visualizations
    // 3. Create PDF/HTML report
    // 4. Store report in Supabase Storage
    
    const reportData = await dashboardData.json()
    
    return new Response(
      JSON.stringify({ 
        reportUrl: `/reports/compliance-dashboard-${region}-${Date.now()}.pdf`,
        generatedAt: new Date().toISOString(),
        data: reportData
      }),
      { 
        status: 200,
        headers: { ...corsHeaders, 'Content-Type': 'application/json' }
      }
    )

  } catch (error) {
    console.error('Error generating dashboard report:', error)
    
    return new Response(
      JSON.stringify({ 
        error: {
          code: 'REPORT_GENERATION_ERROR',
          message: error.message || 'Failed to generate dashboard report'
        }
      }),
      { 
        status: 500,
        headers: { ...corsHeaders, 'Content-Type': 'application/json' }
      }
    )
  }
}

async function getComplianceMetrics(supabaseClient: any, region: string) {
  try {
    // Get consent rate (consents granted / total requests)
    const { count: totalConsents } = await supabaseClient
      .from('consent_records')
      .select('*', { count: 'exact', head: true })
      .eq('is_active', true)

    const { count: totalConsentRequests } = await supabaseClient
      .from('consent_records')
      .select('*', { count: 'exact', head: true })

    const consentRate = totalConsentRequests ? 
      Math.round((totalConsents || 0) / totalConsentRequests * 100) : 0

    // Get average response time for data subject requests
    const { data: completedRequests } = await supabaseClient
      .from('data_subject_rights')
      .select('request_date, processed_date')
      .eq('status', 'completed')
      .not('processed_date', 'is', null)

    let requestResponseTime = 0
    if (completedRequests && completedRequests.length > 0) {
      const responseTimes = completedRequests.map(req => {
        const requestDate = new Date(req.request_date)
        const processedDate = new Date(req.processed_date)
        return Math.ceil((processedDate.getTime() - requestDate.getTime()) / (1000 * 60 * 60 * 24))
      })
      
      requestResponseTime = Math.round(
        responseTimes.reduce((a, b) => a + b, 0) / responseTimes.length
      )
    }

    // Get compliance breaches count
    const { count: complianceBreaches } = await supabaseClient
      .from('audit_logs')
      .select('*', { count: 'exact', head: true })
      .eq('action', 'data_breach')
      .gte('timestamp', new Date(Date.now() - 365 * 24 * 60 * 60 * 1000).toISOString())

    // Training completion rate (simulated)
    const trainingCompletion = 85
    const dataSubjectSatisfaction = 92
    const riskMitigationRate = 88

    return {
      consentRate,
      requestResponseTime,
      dataSubjectSatisfaction,
      complianceBreaches: complianceBreaches || 0,
      trainingCompletion,
      riskMitigationRate
    }

  } catch (error) {
    console.error('Error getting compliance metrics:', error)
    return {
      consentRate: 0,
      requestResponseTime: 0,
      dataSubjectSatisfaction: 0,
      complianceBreaches: 0,
      trainingCompletion: 0,
      riskMitigationRate: 0
    }
  }
}