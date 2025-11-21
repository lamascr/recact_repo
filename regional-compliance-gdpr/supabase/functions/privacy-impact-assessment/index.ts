import { serve } from 'https://deno.land/std@0.177.0/http/server.ts'
import { createClient } from 'https://esm.sh/@supabase/supabase-js@2.38.4'

const corsHeaders = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Headers': 'authorization, x-client-info, apikey, content-type',
  'Access-Control-Allow-Methods': 'POST, GET, OPTIONS, PUT, DELETE, PATCH',
  'Access-Control-Max-Age': '86400',
}

interface PrivacyImpactAssessment {
  name: string
  description: string
  subject_id?: string
  scope: string
  risk_level: string
  processing_types: string[]
  mitigation_measures: string[]
  status: string
  created_by: string
  expiry_date: string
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

    if (action === 'create_pia') {
      return await createPIA(supabaseClient, await req.json())
    }

    if (action === 'get_pia') {
      return await getPIA(supabaseClient, await req.json())
    }

    if (action === 'get_pias') {
      return await getPIAs(supabaseClient, await req.json())
    }

    if (action === 'update_pia') {
      return await updatePIA(supabaseClient, await req.json())
    }

    if (action === 'submit_for_review') {
      return await submitForReview(supabaseClient, await req.json())
    }

    if (action === 'approve_pia') {
      return await approvePIA(supabaseClient, await req.json())
    }

    if (action === 'reject_pia') {
      return await rejectPIA(supabaseClient, await req.json())
    }

    if (action === 'assess_risk') {
      return await assessRisk(supabaseClient, await req.json())
    }

    if (action === 'generate_pia_report') {
      return await generatePIAReport(supabaseClient, await req.json())
    }

    if (action === 'check_expiring_pias') {
      return await checkExpiringPIAs(supabaseClient)
    }

    return new Response(
      JSON.stringify({ error: 'Invalid action' }),
      { 
        status: 400,
        headers: { ...corsHeaders, 'Content-Type': 'application/json' }
      }
    )

  } catch (error) {
    console.error('Error in privacy-impact-assessment function:', error)
    
    return new Response(
      JSON.stringify({ 
        error: {
          code: 'PIA_ERROR',
          message: error.message || 'Failed to process PIA request'
        }
      }),
      { 
        status: 500,
        headers: { ...corsHeaders, 'Content-Type': 'application/json' }
      }
    )
  }
})

async function createPIA(supabaseClient: any, request: any): Promise<Response> {
  try {
    const { data } = request
    
    // Validate required fields
    if (!data.name || !data.description || !data.scope || !data.createdBy) {
      return new Response(
        JSON.stringify({ 
          error: {
            code: 'VALIDATION_ERROR',
            message: 'Missing required fields: name, description, scope, createdBy'
          }
        }),
        { 
          status: 400,
          headers: { ...corsHeaders, 'Content-Type': 'application/json' }
        }
      )
    }

    // Calculate expiry date (typically 3 years from creation)
    const expiryDate = new Date()
    expiryDate.setFullYear(expiryDate.getFullYear() + 3)

    // Assess initial risk level based on processing type
    const riskLevel = assessInitialRiskLevel(data.scope, data.processingTypes)

    const piaData: PrivacyImpactAssessment = {
      name: data.name,
      description: data.description,
      subject_id: data.subjectId || null,
      scope: data.scope,
      risk_level: riskLevel,
      processing_types: data.processingTypes || [],
      mitigation_measures: data.mitigationMeasures || [],
      status: 'draft',
      created_by: data.createdBy,
      expiry_date: expiryDate.toISOString()
    }

    const { data: pia, error } = await supabaseClient
      .from('privacy_impact_assessments')
      .insert([piaData])
      .select()
      .single()

    if (error) {
      console.error('Error creating PIA:', error)
      return new Response(
        JSON.stringify({ 
          error: {
            code: 'DATABASE_ERROR',
            message: error.message || 'Failed to create PIA'
          }
        }),
        { 
          status: 500,
          headers: { ...corsHeaders, 'Content-Type': 'application/json' }
        }
      )
    }

    // Log PIA creation
    await supabaseClient
      .from('audit_logs')
      .insert([{
        subject_id: data.subjectId || null,
        action: 'create',
        resource: 'privacy_impact_assessment',
        resource_id: pia.id,
        details: { 
          pia_name: data.name,
          scope: data.scope,
          risk_level: riskLevel,
          created_by: data.createdBy
        },
        ip_address: request.ipAddress || '127.0.0.1',
        user_agent: request.userAgent || 'Unknown',
        region: data.region || 'GDPR',
        compliance_framework: ['GDPR', 'CCPA'],
        risk_level: riskLevel
      }])

    // Create alert if high-risk
    if (riskLevel === 'high' || riskLevel === 'critical') {
      await supabaseClient
        .from('compliance_alerts')
        .insert([{
          subject_id: data.subjectId || null,
          severity: riskLevel === 'critical' ? 'critical' : 'high',
          alert_type: 'missing_pia',
          message: `High-risk PIA created: ${data.name}`,
          framework: 'GDPR',
          region: data.region || 'GDPR',
          actions: ['require_approval', 'flag_for_review'],
          metadata: {
            pia_id: pia.id,
            scope: data.scope,
            risk_level: riskLevel
          }
        }])
    }

    return new Response(
      JSON.stringify(pia),
      { 
        status: 201,
        headers: { ...corsHeaders, 'Content-Type': 'application/json' }
      }
    )

  } catch (error) {
    console.error('Error creating PIA:', error)
    
    return new Response(
      JSON.stringify({ 
        error: {
          code: 'PIA_CREATION_ERROR',
          message: error.message || 'Failed to create PIA'
        }
      }),
      { 
        status: 500,
        headers: { ...corsHeaders, 'Content-Type': 'application/json' }
      }
    )
  }
}

async function getPIA(supabaseClient: any, request: any): Promise<Response> {
  try {
    const { piaId } = request
    
    if (!piaId) {
      return new Response(
        JSON.stringify({ 
          error: {
            code: 'VALIDATION_ERROR',
            message: 'Missing required field: piaId'
          }
        }),
        { 
          status: 400,
          headers: { ...corsHeaders, 'Content-Type': 'application/json' }
        }
      )
    }

    const { data: pia, error } = await supabaseClient
      .from('privacy_impact_assessments')
      .select('*')
      .eq('id', piaId)
      .single()

    if (error) {
      console.error('Error fetching PIA:', error)
      return new Response(
        JSON.stringify({ 
          error: {
            code: 'DATABASE_ERROR',
            message: error.message || 'Failed to fetch PIA'
          }
        }),
        { 
          status: 500,
          headers: { ...corsHeaders, 'Content-Type': 'application/json' }
        }
      )
    }

    if (!pia) {
      return new Response(
        JSON.stringify({ 
          error: {
            code: 'NOT_FOUND',
            message: 'PIA not found'
          }
        }),
        { 
          status: 404,
          headers: { ...corsHeaders, 'Content-Type': 'application/json' }
        }
      )
    }

    return new Response(
      JSON.stringify(pia),
      { 
        status: 200,
        headers: { ...corsHeaders, 'Content-Type': 'application/json' }
      }
    )

  } catch (error) {
    console.error('Error getting PIA:', error)
    
    return new Response(
      JSON.stringify({ 
        error: {
          code: 'PIA_FETCH_ERROR',
          message: error.message || 'Failed to get PIA'
        }
      }),
      { 
        status: 500,
        headers: { ...corsHeaders, 'Content-Type': 'application/json' }
      }
    )
  }
}

async function getPIAs(supabaseClient: any, request: any): Promise<Response> {
  try {
    const { 
      status, 
      riskLevel, 
      createdBy, 
      region,
      limit = 50, 
      offset = 0 
    } = request

    let query = supabaseClient
      .from('privacy_impact_assessments')
      .select('*')
      .order('created_at', { ascending: false })

    if (status) query = query.eq('status', status)
    if (riskLevel) query = query.eq('risk_level', riskLevel)
    if (createdBy) query = query.eq('created_by', createdBy)

    query = query.range(offset, offset + limit - 1)

    const { data: pias, error } = await query

    if (error) {
      console.error('Error fetching PIAs:', error)
      return new Response(
        JSON.stringify({ 
          error: {
            code: 'DATABASE_ERROR',
            message: error.message || 'Failed to fetch PIAs'
          }
        }),
        { 
          status: 500,
          headers: { ...corsHeaders, 'Content-Type': 'application/json' }
        }
      )
    }

    return new Response(
      JSON.stringify(pias || []),
      { 
        status: 200,
        headers: { ...corsHeaders, 'Content-Type': 'application/json' }
      }
    )

  } catch (error) {
    console.error('Error getting PIAs:', error)
    
    return new Response(
      JSON.stringify({ 
        error: {
          code: 'PIAS_FETCH_ERROR',
          message: error.message || 'Failed to get PIAs'
        }
      }),
      { 
        status: 500,
        headers: { ...corsHeaders, 'Content-Type': 'application/json' }
      }
    )
  }
}

async function updatePIA(supabaseClient: any, request: any): Promise<Response> {
  try {
    const { piaId, updates } = request
    
    if (!piaId) {
      return new Response(
        JSON.stringify({ 
          error: {
            code: 'VALIDATION_ERROR',
            message: 'Missing required field: piaId'
          }
        }),
        { 
          status: 400,
          headers: { ...corsHeaders, 'Content-Type': 'application/json' }
        }
      )
    }

    const { data: pia, error } = await supabaseClient
      .from('privacy_impact_assessments')
      .update(updates)
      .eq('id', piaId)
      .select()
      .single()

    if (error) {
      console.error('Error updating PIA:', error)
      return new Response(
        JSON.stringify({ 
          error: {
            code: 'DATABASE_ERROR',
            message: error.message || 'Failed to update PIA'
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
        resource: 'privacy_impact_assessment',
        resource_id: piaId,
        details: { 
          updates,
          updated_at: new Date().toISOString()
        },
        ip_address: request.ipAddress || '127.0.0.1',
        user_agent: request.userAgent || 'Unknown',
        region: 'GDPR',
        compliance_framework: ['GDPR'],
        risk_level: 'low'
      }])

    return new Response(
      JSON.stringify(pia),
      { 
        status: 200,
        headers: { ...corsHeaders, 'Content-Type': 'application/json' }
      }
    )

  } catch (error) {
    console.error('Error updating PIA:', error)
    
    return new Response(
      JSON.stringify({ 
        error: {
          code: 'PIA_UPDATE_ERROR',
          message: error.message || 'Failed to update PIA'
        }
      }),
      { 
        status: 500,
        headers: { ...corsHeaders, 'Content-Type': 'application/json' }
      }
    )
  }
}

async function submitForReview(supabaseClient: any, request: any): Promise<Response> {
  try {
    const { piaId } = request
    
    if (!piaId) {
      return new Response(
        JSON.stringify({ 
          error: {
            code: 'VALIDATION_ERROR',
            message: 'Missing required field: piaId'
          }
        }),
        { 
          status: 400,
          headers: { ...corsHeaders, 'Content-Type': 'application/json' }
        }
      )
    }

    const { data: pia, error } = await supabaseClient
      .from('privacy_impact_assessments')
      .update({ status: 'under_review' })
      .eq('id', piaId)
      .select()
      .single()

    if (error) {
      console.error('Error submitting PIA for review:', error)
      return new Response(
        JSON.stringify({ 
          error: {
            code: 'DATABASE_ERROR',
            message: error.message || 'Failed to submit PIA for review'
          }
        }),
        { 
          status: 500,
          headers: { ...corsHeaders, 'Content-Type': 'application/json' }
        }
      )
    }

    // Log the submission
    await supabaseClient
      .from('audit_logs')
      .insert([{
        action: 'update',
        resource: 'privacy_impact_assessment',
        resource_id: piaId,
        details: { 
          status_change: 'draft → under_review',
          submitted_at: new Date().toISOString()
        },
        ip_address: request.ipAddress || '127.0.0.1',
        user_agent: request.userAgent || 'Unknown',
        region: 'GDPR',
        compliance_framework: ['GDPR'],
        risk_level: 'medium'
      }])

    return new Response(
      JSON.stringify({
        success: true,
        message: 'PIA submitted for review successfully',
        pia
      }),
      { 
        status: 200,
        headers: { ...corsHeaders, 'Content-Type': 'application/json' }
      }
    )

  } catch (error) {
    console.error('Error submitting PIA for review:', error)
    
    return new Response(
      JSON.stringify({ 
        error: {
          code: 'PIA_SUBMISSION_ERROR',
          message: error.message || 'Failed to submit PIA for review'
        }
      }),
      { 
        status: 500,
        headers: { ...corsHeaders, 'Content-Type': 'application/json' }
      }
    )
  }
}

async function approvePIA(supabaseClient: any, request: any): Promise<Response> {
  try {
    const { piaId, approvedBy } = request
    
    if (!piaId || !approvedBy) {
      return new Response(
        JSON.stringify({ 
          error: {
            code: 'VALIDATION_ERROR',
            message: 'Missing required fields: piaId, approvedBy'
          }
        }),
        { 
          status: 400,
          headers: { ...corsHeaders, 'Content-Type': 'application/json' }
        }
      )
    }

    const { data: pia, error } = await supabaseClient
      .from('privacy_impact_assessments')
      .update({ 
        status: 'approved',
        approved_by: approvedBy,
        approved_at: new Date().toISOString()
      })
      .eq('id', piaId)
      .select()
      .single()

    if (error) {
      console.error('Error approving PIA:', error)
      return new Response(
        JSON.stringify({ 
          error: {
            code: 'DATABASE_ERROR',
            message: error.message || 'Failed to approve PIA'
          }
        }),
        { 
          status: 500,
          headers: { ...corsHeaders, 'Content-Type': 'application/json' }
        }
      )
    }

    // Log the approval
    await supabaseClient
      .from('audit_logs')
      .insert([{
        action: 'update',
        resource: 'privacy_impact_assessment',
        resource_id: piaId,
        details: { 
          status_change: 'under_review → approved',
          approved_by: approvedBy,
          approved_at: new Date().toISOString()
        },
        ip_address: request.ipAddress || '127.0.0.1',
        user_agent: request.userAgent || 'Unknown',
        region: 'GDPR',
        compliance_framework: ['GDPR'],
        risk_level: 'low'
      }])

    // Resolve any related alerts
    await supabaseClient
      .from('compliance_alerts')
      .update({ 
        resolved_at: new Date().toISOString()
      })
      .eq('alert_type', 'missing_pia')
      .eq('metadata->pia_id', piaId)

    return new Response(
      JSON.stringify({
        success: true,
        message: 'PIA approved successfully',
        pia
      }),
      { 
        status: 200,
        headers: { ...corsHeaders, 'Content-Type': 'application/json' }
      }
    )

  } catch (error) {
    console.error('Error approving PIA:', error)
    
    return new Response(
      JSON.stringify({ 
        error: {
          code: 'PIA_APPROVAL_ERROR',
          message: error.message || 'Failed to approve PIA'
        }
      }),
      { 
        status: 500,
        headers: { ...corsHeaders, 'Content-Type': 'application/json' }
      }
    )
  }
}

async function rejectPIA(supabaseClient: any, request: any): Promise<Response> {
  try {
    const { piaId, reason } = request
    
    if (!piaId || !reason) {
      return new Response(
        JSON.stringify({ 
          error: {
            code: 'VALIDATION_ERROR',
            message: 'Missing required fields: piaId, reason'
          }
        }),
        { 
          status: 400,
          headers: { ...corsHeaders, 'Content-Type': 'application/json' }
        }
      )
    }

    const { data: pia, error } = await supabaseClient
      .from('privacy_impact_assessments')
      .update({ 
        status: 'rejected'
      })
      .eq('id', piaId)
      .select()
      .single()

    if (error) {
      console.error('Error rejecting PIA:', error)
      return new Response(
        JSON.stringify({ 
          error: {
            code: 'DATABASE_ERROR',
            message: error.message || 'Failed to reject PIA'
          }
        }),
        { 
          status: 500,
          headers: { ...corsHeaders, 'Content-Type': 'application/json' }
        }
      )
    }

    // Log the rejection
    await supabaseClient
      .from('audit_logs')
      .insert([{
        action: 'update',
        resource: 'privacy_impact_assessment',
        resource_id: piaId,
        details: { 
          status_change: 'under_review → rejected',
          rejection_reason: reason,
          rejected_at: new Date().toISOString()
        },
        ip_address: request.ipAddress || '127.0.0.1',
        user_agent: request.userAgent || 'Unknown',
        region: 'GDPR',
        compliance_framework: ['GDPR'],
        risk_level: 'medium'
      }])

    return new Response(
      JSON.stringify({
        success: true,
        message: 'PIA rejected',
        pia,
        rejection_reason: reason
      }),
      { 
        status: 200,
        headers: { ...corsHeaders, 'Content-Type': 'application/json' }
      }
    )

  } catch (error) {
    console.error('Error rejecting PIA:', error)
    
    return new Response(
      JSON.stringify({ 
        error: {
          code: 'PIA_REJECTION_ERROR',
          message: error.message || 'Failed to reject PIA'
        }
      }),
      { 
        status: 500,
        headers: { ...corsHeaders, 'Content-Type': 'application/json' }
      }
    )
  }
}

async function assessRisk(supabaseClient: any, request: any): Promise<Response> {
  try {
    const { scope, processingTypes, dataCategories } = request
    
    if (!scope || !processingTypes) {
      return new Response(
        JSON.stringify({ 
          error: {
            code: 'VALIDATION_ERROR',
            message: 'Missing required fields: scope, processingTypes'
          }
        }),
        { 
          status: 400,
          headers: { ...corsHeaders, 'Content-Type': 'application/json' }
        }
      )
    }

    // Risk assessment logic
    let riskScore = 0
    const riskFactors = []

    // Scope-based risk factors
    const scopeRiskFactors = {
      'new_processing': 30,
      'new_technology': 25,
      'existing_processing_modification': 15,
      'system_migration': 20,
      'vendor_change': 10,
      'policy_change': 5
    }

    riskScore += scopeRiskFactors[scope] || 0
    if (scopeRiskFactors[scope]) {
      riskFactors.push(`Scope: ${scope} (+${scopeRiskFactors[scope]} points)`)
    }

    // Processing type risk factors
    const processingRiskFactors = {
      'profiling': 25,
      'automated_decision_making': 30,
      'large_scale_processing': 20,
      'sensitive_data': 35,
      'children_data': 40,
      'biometric_data': 30,
      'health_data': 35,
      'financial_data': 25
    }

    processingTypes.forEach(type => {
      if (processingRiskFactors[type]) {
        riskScore += processingRiskFactors[type]
        riskFactors.push(`Processing: ${type} (+${processingRiskFactors[type]} points)`)
      }
    })

    // Data category risk factors
    if (dataCategories) {
      const categoryRiskFactors = {
        'special_categories': 40,
        'children_data': 35,
        'biometric_data': 30,
        'health_data': 30,
        'financial_data': 25
      }

      dataCategories.forEach(category => {
        if (categoryRiskFactors[category]) {
          riskScore += categoryRiskFactors[category]
          riskFactors.push(`Data: ${category} (+${categoryRiskFactors[category]} points)`)
        }
      })
    }

    // Determine risk level based on score
    let riskLevel: string
    let recommendation: string

    if (riskScore >= 60) {
      riskLevel = 'critical'
      recommendation = 'PIA required. High-risk processing requires careful assessment and mitigation measures.'
    } else if (riskScore >= 35) {
      riskLevel = 'high'
      recommendation = 'PIA required. Moderate to high risk requires assessment and appropriate safeguards.'
    } else if (riskScore >= 20) {
      riskLevel = 'medium'
      recommendation = 'PIA may be required. Consider assessment based on local requirements.'
    } else {
      riskLevel = 'low'
      recommendation = 'PIA not required. Low risk processing with minimal data protection concerns.'
    }

    const riskAssessment = {
      risk_score: riskScore,
      risk_level: riskLevel,
      recommendation,
      risk_factors: riskFactors,
      assessed_at: new Date().toISOString()
    }

    return new Response(
      JSON.stringify(riskAssessment),
      { 
        status: 200,
        headers: { ...corsHeaders, 'Content-Type': 'application/json' }
      }
    )

  } catch (error) {
    console.error('Error assessing risk:', error)
    
    return new Response(
      JSON.stringify({ 
        error: {
          code: 'RISK_ASSESSMENT_ERROR',
          message: error.message || 'Failed to assess risk'
        }
      }),
      { 
        status: 500,
        headers: { ...corsHeaders, 'Content-Type': 'application/json' }
      }
    )
  }
}

async function generatePIAReport(supabaseClient: any, request: any): Promise<Response> {
  try {
    const { piaId } = request
    
    if (!piaId) {
      return new Response(
        JSON.stringify({ 
          error: {
            code: 'VALIDATION_ERROR',
            message: 'Missing required field: piaId'
          }
        }),
        { 
          status: 400,
          headers: { ...corsHeaders, 'Content-Type': 'application/json' }
        }
      )
    }

    // Get PIA data
    const { data: pia, error } = await supabaseClient
      .from('privacy_impact_assessments')
      .select('*')
      .eq('id', piaId)
      .single()

    if (error || !pia) {
      return new Response(
        JSON.stringify({ 
          error: {
            code: 'NOT_FOUND',
            message: 'PIA not found'
          }
        }),
        { 
          status: 404,
          headers: { ...corsHeaders, 'Content-Type': 'application/json' }
        }
      )
    }

    // Generate comprehensive report data
    const reportData = {
      pia_details: pia,
      compliance_checklist: generateComplianceChecklist(pia.scope),
      risk_analysis: await getRiskAnalysis(supabaseClient, piaId),
      mitigation_recommendations: generateMitigationRecommendations(pia.risk_level, pia.scope),
      regulatory_requirements: getRegulatoryRequirements(pia.scope),
      report_metadata: {
        generated_at: new Date().toISOString(),
        version: '1.0',
        format: 'comprehensive'
      }
    }

    // In a real implementation, this would generate a PDF/HTML report
    const reportUrl = `/reports/pia-${piaId}-${Date.now()}.pdf`

    return new Response(
      JSON.stringify({
        report_url: reportUrl,
        report_data: reportData,
        download_ready: true
      }),
      { 
        status: 200,
        headers: { ...corsHeaders, 'Content-Type': 'application/json' }
      }
    )

  } catch (error) {
    console.error('Error generating PIA report:', error)
    
    return new Response(
      JSON.stringify({ 
        error: {
          code: 'REPORT_GENERATION_ERROR',
          message: error.message || 'Failed to generate PIA report'
        }
      }),
      { 
        status: 500,
        headers: { ...corsHeaders, 'Content-Type': 'application/json' }
      }
    )
  }
}

async function checkExpiringPIAs(supabaseClient: any): Promise<Response> {
  try {
    const sixtyDaysFromNow = new Date()
    sixtyDaysFromNow.setDate(sixtyDaysFromNow.getDate() + 60)
    const sixtyDaysFromNowISO = sixtyDaysFromNow.toISOString()

    // Find PIAs expiring within 60 days
    const { data: expiringPIAs, error } = await supabaseClient
      .from('privacy_impact_assessments')
      .select('*')
      .eq('status', 'approved')
      .lte('expiry_date', sixtyDaysFromNowISO)
      .gte('expiry_date', new Date().toISOString())

    if (error) {
      console.error('Error fetching expiring PIAs:', error)
      return new Response(
        JSON.stringify({ 
          error: {
            code: 'DATABASE_ERROR',
            message: error.message || 'Failed to fetch expiring PIAs'
          }
        }),
        { 
          status: 500,
          headers: { ...corsHeaders, 'Content-Type': 'application/json' }
        }
      )
    }

    // Create alerts for expiring PIAs
    const alerts = (expiringPIAs || []).map(pia => ({
      severity: 'medium',
      alert_type: 'pia_review',
      message: `PIA "${pia.name}" expires on ${pia.expiry_date}`,
      framework: 'GDPR',
      region: 'GDPR',
      actions: ['review_pia', 'renew_assessment'],
      metadata: {
        pia_id: pia.id,
        pia_name: pia.name,
        expiry_date: pia.expiry_date,
        created_by: pia.created_by
      }
    }))

    if (alerts.length > 0) {
      const { error: insertError } = await supabaseClient
        .from('compliance_alerts')
        .insert(alerts)

      if (insertError) {
        console.error('Error inserting PIA expiry alerts:', insertError)
      }
    }

    return new Response(
      JSON.stringify({ 
        expiring_pias: expiringPIAs || [],
        alerts_created: alerts.length,
        check_date: new Date().toISOString()
      }),
      { 
        status: 200,
        headers: { ...corsHeaders, 'Content-Type': 'application/json' }
      }
    )

  } catch (error) {
    console.error('Error checking expiring PIAs:', error)
    
    return new Response(
      JSON.stringify({ 
        error: {
          code: 'PIA_EXPIRY_CHECK_ERROR',
          message: error.message || 'Failed to check expiring PIAs'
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
function assessInitialRiskLevel(scope: string, processingTypes: string[]): string {
  let riskScore = 0

  // Scope-based scoring
  const scopeScores = {
    'new_processing': 2,
    'new_technology': 3,
    'existing_processing_modification': 1,
    'system_migration': 2,
    'vendor_change': 1,
    'policy_change': 0
  }

  riskScore += scopeScores[scope] || 0

  // Processing type scoring
  const processingScores = {
    'profiling': 2,
    'automated_decision_making': 3,
    'large_scale_processing': 2,
    'sensitive_data': 3,
    'children_data': 3,
    'biometric_data': 3,
    'health_data': 3,
    'financial_data': 2
  }

  processingTypes?.forEach(type => {
    riskScore += processingScores[type] || 0
  })

  // Return risk level
  if (riskScore >= 5) return 'critical'
  if (riskScore >= 3) return 'high'
  if (riskScore >= 1) return 'medium'
  return 'low'
}

function generateComplianceChecklist(scope: string): any[] {
  const baseChecklist = [
    { item: 'Data minimization principle applied', required: true },
    { item: 'Purpose limitation documented', required: true },
    { item: 'Storage limitation implemented', required: true },
    { item: 'Accuracy measures in place', required: true },
    { item: 'Security measures implemented', required: true }
  ]

  if (scope === 'new_processing') {
    baseChecklist.push(
      { item: 'Legal basis identified', required: true },
      { item: 'Data Protection Impact Assessment conducted', required: true }
    )
  }

  if (scope === 'new_technology') {
    baseChecklist.push(
      { item: 'Technical privacy controls evaluated', required: true },
      { item: 'Privacy by design principles applied', required: true }
    )
  }

  return baseChecklist
}

async function getRiskAnalysis(supabaseClient: any, piaId: string): Promise<any> {
  // This would analyze the PIA and provide detailed risk insights
  return {
    inherent_risk: 'medium',
    residual_risk: 'low',
    risk_trend: 'decreasing',
    key_risks: [
      'Data processing scope could expand',
      'Third-party processor dependencies',
      'Cross-border transfer mechanisms'
    ],
    risk_appetite: 'low'
  }
}

function generateMitigationRecommendations(riskLevel: string, scope: string): string[] {
  const recommendations = []

  if (riskLevel === 'critical' || riskLevel === 'high') {
    recommendations.push(
      'Implement data minimization controls',
      'Establish clear data retention policies',
      'Deploy privacy-enhancing technologies',
      'Regular privacy audits and assessments'
    )
  }

  if (scope === 'new_processing') {
    recommendations.push(
      'Document legal basis thoroughly',
      'Conduct stakeholder consultation',
      'Establish data subject rights procedures'
    )
  }

  return recommendations
}

function getRegulatoryRequirements(scope: string): any {
  return {
    gdpr_requirements: [
      'Article 35 - Data protection impact assessment',
      'Article 36 - Prior consultation',
      'Article 32 - Security of processing'
    ],
    local_requirements: [
      'Compliance with national data protection laws',
      'Industry-specific requirements apply'
    ]
  }
}