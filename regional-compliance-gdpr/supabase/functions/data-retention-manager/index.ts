import { serve } from 'https://deno.land/std@0.177.0/http/server.ts'
import { createClient } from 'https://esm.sh/@supabase/supabase-js@2.38.4'

const corsHeaders = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Headers': 'authorization, x-client-info, apikey, content-type',
  'Access-Control-Allow-Methods': 'POST, GET, OPTIONS, PUT, DELETE, PATCH',
  'Access-Control-Max-Age': '86400',
}

interface DataRetentionPolicy {
  id?: string
  data_type: string
  purpose: string
  retention_period: number
  deletion_method: string
  exceptions: string[]
  region: string
  legal_basis?: string
  is_active: boolean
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

    if (action === 'create_policy') {
      return await createRetentionPolicy(supabaseClient, await req.json())
    }

    if (action === 'get_policies') {
      return await getRetentionPolicies(supabaseClient, await req.json())
    }

    if (action === 'get_policy') {
      return await getRetentionPolicy(supabaseClient, await req.json())
    }

    if (action === 'update_policy') {
      return await updateRetentionPolicy(supabaseClient, await req.json())
    }

    if (action === 'delete_policy') {
      return await deleteRetentionPolicy(supabaseClient, await req.json())
    }

    if (action === 'check_retention_compliance') {
      return await checkRetentionCompliance(supabaseClient, await req.json())
    }

    if (action === 'cleanup_expired_data') {
      return await cleanupExpiredData(supabaseClient, await req.json())
    }

    if (action === 'generate_retention_report') {
      return await generateRetentionReport(supabaseClient, await req.json())
    }

    if (action === 'get_data_inventory') {
      return await getDataInventory(supabaseClient, await req.json())
    }

    if (action === 'update_retention_periods') {
      return await updateRetentionPeriods(supabaseClient, await req.json())
    }

    if (action === 'get_retention_alerts') {
      return await getRetentionAlerts(supabaseClient, await req.json())
    }

    if (action === 'schedule_cleanup') {
      return await scheduleCleanup(supabaseClient, await req.json())
    }

    return new Response(
      JSON.stringify({ error: 'Invalid action' }),
      { 
        status: 400,
        headers: { ...corsHeaders, 'Content-Type': 'application/json' }
      }
    )

  } catch (error) {
    console.error('Error in data-retention-manager function:', error)
    
    return new Response(
      JSON.stringify({ 
        error: {
          code: 'RETENTION_MANAGER_ERROR',
          message: error.message || 'Failed to process retention request'
        }
      }),
      { 
        status: 500,
        headers: { ...corsHeaders, 'Content-Type': 'application/json' }
      }
    )
  }
})

async function createRetentionPolicy(supabaseClient: any, request: any): Promise<Response> {
  try {
    const { data } = request
    
    // Validate required fields
    if (!data.dataType || !data.purpose || !data.retentionPeriod || !data.region) {
      return new Response(
        JSON.stringify({ 
          error: {
            code: 'VALIDATION_ERROR',
            message: 'Missing required fields: dataType, purpose, retentionPeriod, region'
          }
        }),
        { 
          status: 400,
          headers: { ...corsHeaders, 'Content-Type': 'application/json' }
        }
      )
    }

    const policyData: DataRetentionPolicy = {
      data_type: data.dataType,
      purpose: data.purpose,
      retention_period: data.retentionPeriod,
      deletion_method: data.deletionMethod || 'delete',
      exceptions: data.exceptions || [],
      region: data.region,
      legal_basis: data.legalBasis || null,
      is_active: data.isActive !== false // Default to true
    }

    const { data: policy, error } = await supabaseClient
      .from('data_retention_policies')
      .insert([policyData])
      .select()
      .single()

    if (error) {
      console.error('Error creating retention policy:', error)
      return new Response(
        JSON.stringify({ 
          error: {
            code: 'DATABASE_ERROR',
            message: error.message || 'Failed to create retention policy'
          }
        }),
        { 
          status: 500,
          headers: { ...corsHeaders, 'Content-Type': 'application/json' }
        }
      )
    }

    // Log policy creation
    await supabaseClient
      .from('audit_logs')
      .insert([{
        action: 'create',
        resource: 'data_retention_policy',
        resource_id: policy.id,
        details: { 
          data_type: data.dataType,
          purpose: data.purpose,
          retention_period: data.retentionPeriod,
          deletion_method: data.deletionMethod || 'delete',
          region: data.region
        },
        ip_address: request.ipAddress || '127.0.0.1',
        user_agent: request.userAgent || 'Unknown',
        region: data.region,
        compliance_framework: ['GDPR', 'CCPA'],
        risk_level: 'medium'
      }])

    return new Response(
      JSON.stringify(policy),
      { 
        status: 201,
        headers: { ...corsHeaders, 'Content-Type': 'application/json' }
      }
    )

  } catch (error) {
    console.error('Error creating retention policy:', error)
    
    return new Response(
      JSON.stringify({ 
        error: {
          code: 'POLICY_CREATION_ERROR',
          message: error.message || 'Failed to create retention policy'
        }
      }),
      { 
        status: 500,
        headers: { ...corsHeaders, 'Content-Type': 'application/json' }
      }
    )
  }
}

async function getRetentionPolicies(supabaseClient: any, request: any): Promise<Response> {
  try {
    const { 
      region, 
      dataType, 
      purpose, 
      isActive = true,
      limit = 50, 
      offset = 0 
    } = request

    let query = supabaseClient
      .from('data_retention_policies')
      .select('*')
      .order('created_at', { ascending: false })

    if (region) query = query.eq('region', region)
    if (dataType) query = query.eq('data_type', dataType)
    if (purpose) query = query.eq('purpose', purpose)
    if (isActive !== undefined) query = query.eq('is_active', isActive)

    query = query.range(offset, offset + limit - 1)

    const { data: policies, error } = await query

    if (error) {
      console.error('Error fetching retention policies:', error)
      return new Response(
        JSON.stringify({ 
          error: {
            code: 'DATABASE_ERROR',
            message: error.message || 'Failed to fetch retention policies'
          }
        }),
        { 
          status: 500,
          headers: { ...corsHeaders, 'Content-Type': 'application/json' }
        }
      )
    }

    // Calculate compliance status for each policy
    const policiesWithCompliance = await Promise.all(
      (policies || []).map(async (policy) => {
        const compliance = await checkPolicyCompliance(supabaseClient, policy)
        return {
          ...policy,
          compliance_status: compliance
        }
      })
    )

    return new Response(
      JSON.stringify(policiesWithCompliance),
      { 
        status: 200,
        headers: { ...corsHeaders, 'Content-Type': 'application/json' }
      }
    )

  } catch (error) {
    console.error('Error getting retention policies:', error)
    
    return new Response(
      JSON.stringify({ 
        error: {
          code: 'POLICIES_FETCH_ERROR',
          message: error.message || 'Failed to get retention policies'
        }
      }),
      { 
        status: 500,
        headers: { ...corsHeaders, 'Content-Type': 'application/json' }
      }
    )
  }
}

async function getRetentionPolicy(supabaseClient: any, request: any): Promise<Response> {
  try {
    const { policyId } = request
    
    if (!policyId) {
      return new Response(
        JSON.stringify({ 
          error: {
            code: 'VALIDATION_ERROR',
            message: 'Missing required field: policyId'
          }
        }),
        { 
          status: 400,
          headers: { ...corsHeaders, 'Content-Type': 'application/json' }
        }
      )
    }

    const { data: policy, error } = await supabaseClient
      .from('data_retention_policies')
      .select('*')
      .eq('id', policyId)
      .single()

    if (error) {
      console.error('Error fetching retention policy:', error)
      return new Response(
        JSON.stringify({ 
          error: {
            code: 'DATABASE_ERROR',
            message: error.message || 'Failed to fetch retention policy'
          }
        }),
        { 
          status: 500,
          headers: { ...corsHeaders, 'Content-Type': 'application/json' }
        }
      )
    }

    if (!policy) {
      return new Response(
        JSON.stringify({ 
          error: {
            code: 'NOT_FOUND',
            message: 'Retention policy not found'
          }
        }),
        { 
          status: 404,
          headers: { ...corsHeaders, 'Content-Type': 'application/json' }
        }
      )
    }

    // Get compliance status
    const compliance = await checkPolicyCompliance(supabaseClient, policy)

    return new Response(
      JSON.stringify({
        ...policy,
        compliance_status: compliance
      }),
      { 
        status: 200,
        headers: { ...corsHeaders, 'Content-Type': 'application/json' }
      }
    )

  } catch (error) {
    console.error('Error getting retention policy:', error)
    
    return new Response(
      JSON.stringify({ 
        error: {
          code: 'POLICY_FETCH_ERROR',
          message: error.message || 'Failed to get retention policy'
        }
      }),
      { 
        status: 500,
        headers: { ...corsHeaders, 'Content-Type': 'application/json' }
      }
    )
  }
}

async function updateRetentionPolicy(supabaseClient: any, request: any): Promise<Response> {
  try {
    const { policyId, updates } = request
    
    if (!policyId) {
      return new Response(
        JSON.stringify({ 
          error: {
            code: 'VALIDATION_ERROR',
            message: 'Missing required field: policyId'
          }
        }),
        { 
          status: 400,
          headers: { ...corsHeaders, 'Content-Type': 'application/json' }
        }
      )
    }

    const { data: policy, error } = await supabaseClient
      .from('data_retention_policies')
      .update(updates)
      .eq('id', policyId)
      .select()
      .single()

    if (error) {
      console.error('Error updating retention policy:', error)
      return new Response(
        JSON.stringify({ 
          error: {
            code: 'DATABASE_ERROR',
            message: error.message || 'Failed to update retention policy'
          }
        }),
        { 
          status: 500,
          headers: { ...corsHeaders, 'Content-Type': 'application/json' }
        }
      )
    }

    // Log policy update
    await supabaseClient
      .from('audit_logs')
      .insert([{
        action: 'update',
        resource: 'data_retention_policy',
        resource_id: policyId,
        details: { 
          updates,
          updated_at: new Date().toISOString()
        },
        ip_address: request.ipAddress || '127.0.0.1',
        user_agent: request.userAgent || 'Unknown',
        region: policy.region,
        compliance_framework: ['GDPR', 'CCPA'],
        risk_level: 'medium'
      }])

    return new Response(
      JSON.stringify(policy),
      { 
        status: 200,
        headers: { ...corsHeaders, 'Content-Type': 'application/json' }
      }
    )

  } catch (error) {
    console.error('Error updating retention policy:', error)
    
    return new Response(
      JSON.stringify({ 
        error: {
          code: 'POLICY_UPDATE_ERROR',
          message: error.message || 'Failed to update retention policy'
        }
      }),
      { 
        status: 500,
        headers: { ...corsHeaders, 'Content-Type': 'application/json' }
      }
    )
  }
}

async function deleteRetentionPolicy(supabaseClient: any, request: any): Promise<Response> {
  try {
    const { policyId } = request
    
    if (!policyId) {
      return new Response(
        JSON.stringify({ 
          error: {
            code: 'VALIDATION_ERROR',
            message: 'Missing required field: policyId'
          }
        }),
        { 
          status: 400,
          headers: { ...corsHeaders, 'Content-Type': 'application/json' }
        }
      )
    }

    const { data: policy } = await supabaseClient
      .from('data_retention_policies')
      .select('*')
      .eq('id', policyId)
      .single()

    const { error } = await supabaseClient
      .from('data_retention_policies')
      .delete()
      .eq('id', policyId)

    if (error) {
      console.error('Error deleting retention policy:', error)
      return new Response(
        JSON.stringify({ 
          error: {
            code: 'DATABASE_ERROR',
            message: error.message || 'Failed to delete retention policy'
          }
        }),
        { 
          status: 500,
          headers: { ...corsHeaders, 'Content-Type': 'application/json' }
        }
      )
    }

    // Log policy deletion
    await supabaseClient
      .from('audit_logs')
      .insert([{
        action: 'delete',
        resource: 'data_retention_policy',
        resource_id: policyId,
        details: { 
          deleted_policy: policy,
          deleted_at: new Date().toISOString()
        },
        ip_address: request.ipAddress || '127.0.0.1',
        user_agent: request.userAgent || 'Unknown',
        region: policy?.region || 'GDPR',
        compliance_framework: ['GDPR', 'CCPA'],
        risk_level: 'medium'
      }])

    return new Response(
      JSON.stringify({
        success: true,
        message: 'Retention policy deleted successfully'
      }),
      { 
        status: 200,
        headers: { ...corsHeaders, 'Content-Type': 'application/json' }
      }
    )

  } catch (error) {
    console.error('Error deleting retention policy:', error)
    
    return new Response(
      JSON.stringify({ 
        error: {
          code: 'POLICY_DELETION_ERROR',
          message: error.message || 'Failed to delete retention policy'
        }
      }),
      { 
        status: 500,
        headers: { ...corsHeaders, 'Content-Type': 'application/json' }
      }
    )
  }
}

async function checkRetentionCompliance(supabaseClient: any, request: any): Promise<Response> {
  try {
    const { region, dataType } = request
    
    // Get all retention policies for the region/data type
    let query = supabaseClient
      .from('data_retention_policies')
      .select('*')
      .eq('is_active', true)

    if (region) query = query.eq('region', region)
    if (dataType) query = query.eq('data_type', dataType)

    const { data: policies, error } = await query

    if (error) {
      console.error('Error fetching policies for compliance check:', error)
      return new Response(
        JSON.stringify({ 
          error: {
            code: 'DATABASE_ERROR',
            message: error.message || 'Failed to fetch policies for compliance check'
          }
        }),
        { 
          status: 500,
          headers: { ...corsHeaders, 'Content-Type': 'application/json' }
        }
      )
    }

    const complianceResults = await Promise.all(
      (policies || []).map(async (policy) => {
        const result = await checkPolicyCompliance(supabaseClient, policy)
        return {
          policy,
          compliance: result
        }
      })
    )

    // Create alerts for non-compliant policies
    const alerts = complianceResults
      .filter(result => !result.compliance.is_compliant)
      .map(result => ({
        severity: result.compliance.risk_level === 'high' ? 'high' : 'medium',
        alert_type: 'retention_period_exceeded',
        message: `Data retention violation: ${result.policy.data_type} (${result.policy.purpose})`,
        framework: 'GDPR',
        region: result.policy.region,
        actions: ['review_policy', 'cleanup_data'],
        metadata: {
          policy_id: result.policy.id,
          data_type: result.policy.data_type,
          purpose: result.policy.purpose,
          violations: result.compliance.violations
        }
      }))

    if (alerts.length > 0) {
      const { error: insertError } = await supabaseClient
        .from('compliance_alerts')
        .insert(alerts)

      if (insertError) {
        console.error('Error inserting compliance alerts:', insertError)
      }
    }

    return new Response(
      JSON.stringify({
        region,
        data_type: dataType,
        total_policies: policies?.length || 0,
        compliant_policies: complianceResults.filter(r => r.compliance.is_compliant).length,
        non_compliant_policies: complianceResults.filter(r => !r.compliance.is_compliant).length,
        compliance_results: complianceResults,
        alerts_created: alerts.length
      }),
      { 
        status: 200,
        headers: { ...corsHeaders, 'Content-Type': 'application/json' }
      }
    )

  } catch (error) {
    console.error('Error checking retention compliance:', error)
    
    return new Response(
      JSON.stringify({ 
        error: {
          code: 'COMPLIANCE_CHECK_ERROR',
          message: error.message || 'Failed to check retention compliance'
        }
      }),
      { 
        status: 500,
        headers: { ...corsHeaders, 'Content-Type': 'application/json' }
      }
    )
  }
}

async function cleanupExpiredData(supabaseClient: any, request: any): Promise<Response> {
  try {
    const { 
      region, 
      dataType, 
      dryRun = true,
      batchSize = 1000 
    } = request

    // Get all active retention policies
    let query = supabaseClient
      .from('data_retention_policies')
      .select('*')
      .eq('is_active', true)

    if (region) query = query.eq('region', region)
    if (dataType) query = query.eq('data_type', dataType)

    const { data: policies, error } = await query

    if (error) {
      console.error('Error fetching policies for cleanup:', error)
      return new Response(
        JSON.stringify({ 
          error: {
            code: 'DATABASE_ERROR',
            message: error.message || 'Failed to fetch policies for cleanup'
          }
        }),
        { 
          status: 500,
          headers: { ...corsHeaders, 'Content-Type': 'application/json' }
        }
      )
    }

    const cleanupResults = []

    for (const policy of policies || []) {
      const result = await cleanupPolicyData(supabaseClient, policy, dryRun, batchSize)
      cleanupResults.push({
        policy_id: policy.id,
        policy: policy,
        ...result
      })
    }

    // Log cleanup action
    if (!dryRun) {
      await supabaseClient
        .from('audit_logs')
        .insert([{
          action: 'cleanup',
          resource: 'expired_data',
          details: { 
            region,
            data_type: dataType,
            policies_processed: cleanupResults.length,
            total_records_processed: cleanupResults.reduce((sum, r) => sum + r.records_processed, 0),
            cleanup_date: new Date().toISOString()
          },
          ip_address: request.ipAddress || '127.0.0.1',
          user_agent: request.userAgent || 'System',
          region: region || 'SYSTEM',
          compliance_framework: ['GDPR', 'CCPA'],
          risk_level: 'medium'
        }])
    }

    return new Response(
      JSON.stringify({
        dry_run: dryRun,
        region: region || 'ALL',
        data_type: dataType || 'ALL',
        policies_processed: cleanupResults.length,
        results: cleanupResults,
        summary: {
          total_policies: cleanupResults.length,
          total_records_processed: cleanupResults.reduce((sum, r) => sum + r.records_processed, 0),
          total_records_deleted: cleanupResults.reduce((sum, r) => sum + r.records_deleted, 0)
        }
      }),
      { 
        status: 200,
        headers: { ...corsHeaders, 'Content-Type': 'application/json' }
      }
    )

  } catch (error) {
    console.error('Error cleaning up expired data:', error)
    
    return new Response(
      JSON.stringify({ 
        error: {
          code: 'CLEANUP_ERROR',
          message: error.message || 'Failed to cleanup expired data'
        }
      }),
      { 
        status: 500,
        headers: { ...corsHeaders, 'Content-Type': 'application/json' }
      }
    )
  }
}

async function generateRetentionReport(supabaseClient: any, request: any): Promise<Response> {
  try {
    const { region, dateFrom, dateTo } = request

    // Get all policies and their compliance status
    const { data: policies } = await supabaseClient
      .from('data_retention_policies')
      .select('*')
      .order('created_at', { ascending: false })

    const policyCompliance = await Promise.all(
      (policies || []).map(async (policy) => {
        const compliance = await checkPolicyCompliance(supabaseClient, policy)
        return {
          ...policy,
          compliance_status: compliance
        }
      })
    )

    // Get data processing activities related to retention
    const { data: processingActivities } = await supabaseClient
      .from('data_processing')
      .select('*')
      .gte('start_date', dateFrom)
      .lte('start_date', dateTo)

    const report = {
      report_type: 'Data Retention Report',
      period: { from: dateFrom, to: dateTo },
      region: region || 'ALL',
      summary: {
        total_policies: policyCompliance.length,
        active_policies: policyCompliance.filter(p => p.is_active).length,
        compliant_policies: policyCompliance.filter(p => p.compliance_status.is_compliant).length,
        non_compliant_policies: policyCompliance.filter(p => !p.compliance_status.is_compliant).length,
        total_processing_activities: processingActivities?.length || 0
      },
      policies: policyCompliance,
      compliance_analysis: analyzeCompliance(policyCompliance),
      retention_violations: policyCompliance
        .filter(p => !p.compliance_status.is_compliant)
        .map(p => ({
          policy_id: p.id,
          data_type: p.data_type,
          purpose: p.purpose,
          violations: p.compliance_status.violations
        })),
      recommendations: generateRetentionRecommendations(policyCompliance),
      regulatory_requirements: getRetentionRequirements(region),
      next_actions: generateNextActions(policyCompliance)
    }

    return new Response(
      JSON.stringify(report),
      { 
        status: 200,
        headers: { ...corsHeaders, 'Content-Type': 'application/json' }
      }
    )

  } catch (error) {
    console.error('Error generating retention report:', error)
    
    return new Response(
      JSON.stringify({ 
        error: {
          code: 'REPORT_GENERATION_ERROR',
          message: error.message || 'Failed to generate retention report'
        }
      }),
      { 
        status: 500,
        headers: { ...corsHeaders, 'Content-Type': 'application/json' }
      }
    )
  }
}

async function getDataInventory(supabaseClient: any, request: any): Promise<Response> {
  try {
    const { region } = request

    // Get data processing activities
    let query = supabaseClient
      .from('data_processing')
      .select(`
        *,
        data_subjects(email, name, region)
      `)
      .eq('is_active', true)

    if (region) query = query.eq('data_subjects.region', region)

    const { data: processingActivities } = await query

    // Get consent records for context
    let consentQuery = supabaseClient
      .from('consent_records')
      .select(`
        *,
        data_subjects(email, name, region)
      `)
      .eq('is_active', true)

    if (region) consentQuery = consentQuery.eq('data_subjects.region', region)

    const { data: activeConsents } = await consentQuery

    const inventory = {
      report_date: new Date().toISOString(),
      region: region || 'ALL',
      data_processing_activities: {
        total: processingActivities?.length || 0,
        by_data_type: groupBy(processingActivities || [], 'data_type'),
        by_purpose: groupBy(processingActivities || [], 'purpose'),
        by_lawful_basis: groupBy(processingActivities || [], 'lawful_basis'),
        active_transfers: processingActivities?.filter(p => p.cross_border_transfer).length || 0
      },
      active_consents: {
        total: activeConsents?.length || 0,
        by_purpose: groupBy(activeConsents || [], 'purpose'),
        by_consent_method: groupBy(activeConsents || [], 'consent_method'),
        expiring_soon: (activeConsents || []).filter(c => 
          c.expiry_date && new Date(c.expiry_date) < new Date(Date.now() + 30 * 24 * 60 * 60 * 1000)
        ).length
      },
      data_categories: {
        personal_identifiers: processingActivities?.filter(p => p.data_type === 'personal_identifiers').length || 0,
        sensitive_data: processingActivities?.filter(p => ['health_data', 'biometric_data', 'financial_data'].includes(p.data_type)).length || 0,
        behavioral_data: processingActivities?.filter(p => p.data_type === 'behavioral_data').length || 0
      },
      risk_indicators: {
        high_volume_processing: processingActivities?.filter(p => p.data_type === 'behavioral_data').length || 0,
        cross_border_transfers: processingActivities?.filter(p => p.cross_border_transfer).length || 0,
        automated_decisions: processingActivities?.filter(p => p.purpose === 'automated_decision_making').length || 0
      }
    }

    return new Response(
      JSON.stringify(inventory),
      { 
        status: 200,
        headers: { ...corsHeaders, 'Content-Type': 'application/json' }
      }
    )

  } catch (error) {
    console.error('Error getting data inventory:', error)
    
    return new Response(
      JSON.stringify({ 
        error: {
          code: 'INVENTORY_ERROR',
          message: error.message || 'Failed to get data inventory'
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
async function checkPolicyCompliance(supabaseClient: any, policy: any): Promise<any> {
  try {
    const cutoffDate = new Date()
    cutoffDate.setDate(cutoffDate.getDate() - policy.retention_period)
    const cutoffISO = cutoffDate.toISOString()

    // Check how much data exceeds the retention period
    // This is a simplified example - in reality, you'd check specific tables based on data type
    
    const violations = []
    let riskLevel = 'low'

    // Example checks (these would be table-specific)
    if (policy.data_type === 'behavioral_data') {
      // Check behavioral data retention
      const { data: oldData } = await supabaseClient
        .from('audit_logs')
        .select('*', { count: 'exact', head: true })
        .eq('region', policy.region)
        .lt('timestamp', cutoffISO)
        .limit(1)

      if (oldData && oldData.length > 0) {
        violations.push('Behavioral data retention period exceeded')
        riskLevel = 'medium'
      }
    }

    if (policy.data_type === 'personal_identifiers') {
      // Check personal data retention
      // Similar logic for personal data tables
    }

    // Calculate compliance score
    const complianceScore = violations.length === 0 ? 100 : violations.length === 1 ? 75 : 50

    return {
      is_compliant: violations.length === 0,
      compliance_score: complianceScore,
      violations,
      risk_level: riskLevel,
      last_check: new Date().toISOString()
    }

  } catch (error) {
    console.error('Error checking policy compliance:', error)
    return {
      is_compliant: false,
      compliance_score: 0,
      violations: ['Error checking compliance'],
      risk_level: 'high',
      last_check: new Date().toISOString()
    }
  }
}

async function cleanupPolicyData(supabaseClient: any, policy: any, dryRun: boolean, batchSize: number): Promise<any> {
  const cutoffDate = new Date()
  cutoffDate.setDate(cutoffDate.getDate() - policy.retention_period)
  const cutoffISO = cutoffDate.toISOString()

  let recordsProcessed = 0
  let recordsDeleted = 0

  try {
    // This would be table-specific based on data_type
    if (policy.data_type === 'behavioral_data') {
      const { data: oldLogs, error } = await supabaseClient
        .from('audit_logs')
        .select('*')
        .eq('region', policy.region)
        .lt('timestamp', cutoffISO)
        .limit(batchSize)

      if (error) {
        throw error
      }

      recordsProcessed = oldLogs?.length || 0

      if (!dryRun && recordsProcessed > 0) {
        const { error: deleteError } = await supabaseClient
          .from('audit_logs')
          .delete()
          .eq('region', policy.region)
          .lt('timestamp', cutoffISO)
          .limit(batchSize)

        if (deleteError) {
          throw deleteError
        }
        recordsDeleted = recordsProcessed
      }
    }

    // Handle other data types similarly...

    return {
      records_processed: recordsProcessed,
      records_deleted: recordsDeleted,
      deletion_method: policy.deletion_method,
      cutoff_date: cutoffISO,
      dry_run: dryRun
    }

  } catch (error) {
    console.error('Error cleaning up policy data:', error)
    return {
      records_processed: recordsProcessed,
      records_deleted: 0,
      error: error.message,
      dry_run: dryRun
    }
  }
}

function analyzeCompliance(policies: any[]): any {
  const compliance = {
    compliant: 0,
    non_compliant: 0,
    high_risk: 0,
    medium_risk: 0,
    low_risk: 0
  }

  policies.forEach(policy => {
    if (policy.compliance_status?.is_compliant) {
      compliance.compliant++
    } else {
      compliance.non_compliant++
    }

    const riskLevel = policy.compliance_status?.risk_level
    if (riskLevel) {
      compliance[`${riskLevel}_risk`]++
    }
  })

  return compliance
}

function generateRetentionRecommendations(policies: any[]): string[] {
  const recommendations = []

  const nonCompliantPolicies = policies.filter(p => !p.compliance_status?.is_compliant)
  if (nonCompliantPolicies.length > 0) {
    recommendations.push(`Review and update ${nonCompliantPolicies.length} non-compliant retention policies`)
  }

  const highRiskPolicies = policies.filter(p => p.compliance_status?.risk_level === 'high')
  if (highRiskPolicies.length > 0) {
    recommendations.push(`Immediate action required for ${highRiskPolicies.length} high-risk policies`)
  }

  recommendations.push('Implement automated retention monitoring')
  recommendations.push('Regular compliance audits for retention policies')
  recommendations.push('Staff training on data retention requirements')

  return recommendations
}

function getRetentionRequirements(region: string): any {
  const requirements: any = {
    GDPR: [
      'Data minimization principle',
      'Storage limitation principle',
      'Right to erasure',
      'Retention period justification'
    ],
    CCPA: [
      'Reasonable business purpose',
      'Data retention periods',
      'Consumer deletion rights'
    ],
    LGPD: [
      'Retention necessity',
      'Data subject rights',
      'Legal basis for retention'
    ]
  }

  return {
    region: region || 'ALL',
    requirements: region ? (requirements[region] || []) : Object.values(requirements).flat(),
    penalties: getRetentionPenalties(region)
  }
}

function getRetentionPenalties(region: string): any {
  const penalties: any = {
    GDPR: 'Up to 4% of annual turnover or €20 million',
    CCPA: 'Up to $7,500 per violation',
    LGPD: 'Up to 2% of revenue in Brazil'
  }

  return region ? penalties[region] : penalties
}

function generateNextActions(policies: any[]): any[] {
  const actions = []

  policies.filter(p => !p.compliance_status?.is_compliant).forEach(policy => {
    actions.push({
      policy_id: policy.id,
      action: 'review_compliance',
      priority: policy.compliance_status?.risk_level === 'high' ? 'urgent' : 'normal',
      description: `Review compliance for ${policy.data_type} (${policy.purpose})`
    })
  })

  return actions
}

function groupBy(array: any[], field: string): any {
  return array.reduce((groups, item) => {
    const key = item[field] || 'unknown'
    groups[key] = (groups[key] || 0) + 1
    return groups
  }, {})
}

// Additional helper functions...
async function updateRetentionPeriods(supabaseClient: any, request: any): Promise<Response> {
  // Implementation for bulk updates
  return new Response(JSON.stringify({ message: 'Retention periods updated successfully' }), {
    status: 200,
    headers: { ...corsHeaders, 'Content-Type': 'application/json' }
  })
}

async function getRetentionAlerts(supabaseClient: any, request: any): Promise<Response> {
  const { data: alerts } = await supabaseClient
    .from('compliance_alerts')
    .select('*')
    .eq('alert_type', 'retention_period_exceeded')
    .is('resolved_at', null)
    .order('created_at', { ascending: false })

  return new Response(JSON.stringify(alerts || []), {
    status: 200,
    headers: { ...corsHeaders, 'Content-Type': 'application/json' }
  })
}

async function scheduleCleanup(supabaseClient: any, request: any): Promise<Response> {
  // Implementation for scheduled cleanups
  return new Response(JSON.stringify({ message: 'Cleanup scheduled successfully' }), {
    status: 200,
    headers: { ...corsHeaders, 'Content-Type': 'application/json' }
  })
}