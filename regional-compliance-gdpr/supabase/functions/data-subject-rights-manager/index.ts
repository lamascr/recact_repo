import { serve } from 'https://deno.land/std@0.177.0/http/server.ts'
import { createClient } from 'https://esm.sh/@supabase/supabase-js@2.38.4'
import { corsHeaders } from '../_shared/cors.ts'

interface DataSubjectRightsRequest {
  subject_id: string
  request_type: string
  request_date: string
  status: string
  details: string
  verification_method: string
  evidence: string[]
  processed_date?: string
  response_date?: string
  resolution_notes?: string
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

    // Handle GET requests for fetching requests
    if (req.method === 'GET') {
      const url = new URL(req.url)
      const subjectId = url.searchParams.get('subjectId')
      const status = url.searchParams.get('status')
      const requestType = url.searchParams.get('requestType')

      return await getDataSubjectRequests(supabaseClient, {
        subjectId,
        status,
        requestType
      })
    }

    // Handle POST requests for other operations
    const { action } = await req.json()

    if (action === 'submit_request') {
      return await submitRequest(supabaseClient, await req.json())
    }

    if (action === 'process_request') {
      return await processRequest(supabaseClient, await req.json())
    }

    if (action === 'verify_request') {
      return await verifyRequest(supabaseClient, await req.json())
    }

    if (action === 'export_data') {
      return await exportSubjectData(supabaseClient, await req.json())
    }

    if (action === 'delete_subject_data') {
      return await deleteSubjectData(supabaseClient, await req.json())
    }

    return new Response(
      JSON.stringify({ error: 'Invalid action' }),
      { 
        status: 400,
        headers: { ...corsHeaders, 'Content-Type': 'application/json' }
      }
    )

  } catch (error) {
    console.error('Error in data-subject-rights-manager function:', error)
    
    return new Response(
      JSON.stringify({ 
        error: {
          code: 'RIGHTS_MANAGER_ERROR',
          message: error.message || 'Failed to process data subject rights request'
        }
      }),
      { 
        status: 500,
        headers: { ...corsHeaders, 'Content-Type': 'application/json' }
      }
    )
  }
})

async function getDataSubjectRequests(supabaseClient: any, filters: any): Promise<Response> {
  try {
    let query = supabaseClient
      .from('data_subject_rights')
      .select(`
        *,
        data_subjects(email, name, region)
      `)
      .order('request_date', { ascending: false })

    if (filters.subjectId) {
      query = query.eq('subject_id', filters.subjectId)
    }

    if (filters.status) {
      query = query.eq('status', filters.status)
    }

    if (filters.requestType) {
      query = query.eq('request_type', filters.requestType)
    }

    const { data: requests, error } = await query.limit(100)

    if (error) {
      console.error('Error fetching data subject requests:', error)
      return new Response(
        JSON.stringify({ 
          error: {
            code: 'DATABASE_ERROR',
            message: error.message || 'Failed to fetch data subject requests'
          }
        }),
        { 
          status: 500,
          headers: { ...corsHeaders, 'Content-Type': 'application/json' }
        }
      )
    }

    return new Response(
      JSON.stringify(requests || []),
      { 
        status: 200,
        headers: { ...corsHeaders, 'Content-Type': 'application/json' }
      }
    )

  } catch (error) {
    console.error('Error getting data subject requests:', error)
    
    return new Response(
      JSON.stringify({ 
        error: {
          code: 'REQUESTS_FETCH_ERROR',
          message: error.message || 'Failed to fetch data subject requests'
        }
      }),
      { 
        status: 500,
        headers: { ...corsHeaders, 'Content-Type': 'application/json' }
      }
    )
  }
}

async function submitRequest(supabaseClient: any, request: any): Promise<Response> {
  try {
    const { data, timeLimit } = request
    
    // Validate required fields
    if (!data.subjectId || !data.requestType || !data.details) {
      return new Response(
        JSON.stringify({ 
          error: {
            code: 'VALIDATION_ERROR',
            message: 'Missing required fields: subjectId, requestType, details'
          }
        }),
        { 
          status: 400,
          headers: { ...corsHeaders, 'Content-Type': 'application/json' }
        }
      )
    }

    // Check if subject exists
    const { data: subject, error: subjectError } = await supabaseClient
      .from('data_subjects')
      .select('id, email, name, region')
      .eq('id', data.subjectId)
      .single()

    if (subjectError || !subject) {
      return new Response(
        JSON.stringify({ 
          error: {
            code: 'SUBJECT_NOT_FOUND',
            message: 'Data subject not found'
          }
        }),
        { 
          status: 404,
          headers: { ...corsHeaders, 'Content-Type': 'application/json' }
        }
      )
    }

    // Calculate due date based on regional requirements
    const dueDate = new Date()
    dueDate.setDate(dueDate.getDate() + (timeLimit || 30))

    // Create the request record
    const requestData: DataSubjectRightsRequest = {
      subject_id: data.subjectId,
      request_type: data.requestType,
      request_date: new Date().toISOString(),
      status: 'pending',
      details: data.details,
      verification_method: data.verificationMethod || 'email_verification',
      evidence: data.evidence || []
    }

    const { data: newRequest, error } = await supabaseClient
      .from('data_subject_rights')
      .insert([requestData])
      .select()
      .single()

    if (error) {
      console.error('Error inserting data subject request:', error)
      return new Response(
        JSON.stringify({ 
          error: {
            code: 'DATABASE_ERROR',
            message: error.message || 'Failed to submit data subject request'
          }
        }),
        { 
          status: 500,
          headers: { ...corsHeaders, 'Content-Type': 'application/json' }
        }
      )
    }

    // Log the request submission
    await supabaseClient
      .from('audit_logs')
      .insert([{
        subject_id: data.subjectId,
        action: 'data_request',
        resource: 'data_subject_rights',
        resource_id: newRequest.id,
        details: { 
          request_type: data.requestType,
          due_date: dueDate.toISOString(),
          verification_method: data.verificationMethod
        },
        ip_address: request.ipAddress || '127.0.0.1',
        user_agent: request.userAgent || 'Unknown',
        region: subject.region,
        compliance_framework: getComplianceFrameworks(subject.region),
        risk_level: getRiskLevel(data.requestType)
      }])

    // Create reminder task for due date
    await supabaseClient
      .from('compliance_reminders')
      .insert([{
        subject_id: data.subjectId,
        rights_request_id: newRequest.id,
        reminder_type: 'request_due',
        due_date: dueDate.toISOString(),
        is_sent: false
      }])

    return new Response(
      JSON.stringify({
        ...newRequest,
        due_date: dueDate.toISOString(),
        subject: subject
      }),
      { 
        status: 201,
        headers: { ...corsHeaders, 'Content-Type': 'application/json' }
      }
    )

  } catch (error) {
    console.error('Error submitting request:', error)
    
    return new Response(
      JSON.stringify({ 
        error: {
          code: 'REQUEST_SUBMISSION_ERROR',
          message: error.message || 'Failed to submit data subject request'
        }
      }),
      { 
        status: 500,
        headers: { ...corsHeaders, 'Content-Type': 'application/json' }
      }
    )
  }
}

async function processRequest(supabaseClient: any, request: any): Promise<Response> {
  try {
    const { requestId, status, resolution } = request
    
    if (!requestId || !status) {
      return new Response(
        JSON.stringify({ 
          error: {
            code: 'VALIDATION_ERROR',
            message: 'Missing required fields: requestId, status'
          }
        }),
        { 
          status: 400,
          headers: { ...corsHeaders, 'Content-Type': 'application/json' }
        }
      )
    }

    const updateData: any = {
      status,
      processed_date: new Date().toISOString()
    }

    if (resolution) {
      updateData.resolution_notes = resolution
    }

    if (status === 'completed' || status === 'rejected' || status === 'partial_completion') {
      updateData.response_date = new Date().toISOString()
    }

    const { data: updatedRequest, error } = await supabaseClient
      .from('data_subject_rights')
      .update(updateData)
      .eq('id', requestId)
      .select(`
        *,
        data_subjects(email, name, region)
      `)
      .single()

    if (error) {
      console.error('Error updating data subject request:', error)
      return new Response(
        JSON.stringify({ 
          error: {
            code: 'DATABASE_ERROR',
            message: error.message || 'Failed to process data subject request'
          }
        }),
        { 
          status: 500,
          headers: { ...corsHeaders, 'Content-Type': 'application/json' }
        }
      )
    }

    // Log the processing action
    await supabaseClient
      .from('audit_logs')
      .insert([{
        subject_id: updatedRequest.subject_id,
        action: 'data_request_processed',
        resource: 'data_subject_rights',
        resource_id: requestId,
        details: { 
          status,
          resolution,
          processed_at: updateData.processed_date
        },
        ip_address: request.ipAddress || '127.0.0.1',
        user_agent: request.userAgent || 'Unknown',
        region: updatedRequest.data_subjects.region,
        compliance_framework: getComplianceFrameworks(updatedRequest.data_subjects.region),
        risk_level: 'medium'
      }])

    // Mark reminder as processed
    await supabaseClient
      .from('compliance_reminders')
      .update({ is_sent: true })
      .eq('rights_request_id', requestId)

    return new Response(
      JSON.stringify(updatedRequest),
      { 
        status: 200,
        headers: { ...corsHeaders, 'Content-Type': 'application/json' }
      }
    )

  } catch (error) {
    console.error('Error processing request:', error)
    
    return new Response(
      JSON.stringify({ 
        error: {
          code: 'REQUEST_PROCESSING_ERROR',
          message: error.message || 'Failed to process data subject request'
        }
      }),
      { 
        status: 500,
        headers: { ...corsHeaders, 'Content-Type': 'application/json' }
      }
    )
  }
}

async function verifyRequest(supabaseClient: any, request: any): Promise<Response> {
  try {
    const { requestId, verificationMethod, verificationData } = request
    
    // In a real implementation, this would perform actual verification
    // For now, we'll simulate the verification process
    
    const isVerified = true // Simulate successful verification
    
    if (isVerified) {
      const { data: updatedRequest, error } = await supabaseClient
        .from('data_subject_rights')
        .update({ 
          status: 'verified',
          processed_date: new Date().toISOString()
        })
        .eq('id', requestId)
        .select()
        .single()

      if (error) {
        throw error
      }

      return new Response(
        JSON.stringify({
          success: true,
          verified: true,
          request: updatedRequest
        }),
        { 
          status: 200,
          headers: { ...corsHeaders, 'Content-Type': 'application/json' }
        }
      )
    } else {
      return new Response(
        JSON.stringify({ 
          success: false,
          verified: false,
          message: 'Verification failed'
        }),
        { 
          status: 400,
          headers: { ...corsHeaders, 'Content-Type': 'application/json' }
        }
      )
    }

  } catch (error) {
    console.error('Error verifying request:', error)
    
    return new Response(
      JSON.stringify({ 
        error: {
          code: 'VERIFICATION_ERROR',
          message: error.message || 'Failed to verify data subject request'
        }
      }),
      { 
        status: 500,
        headers: { ...corsHeaders, 'Content-Type': 'application/json' }
      }
    )
  }
}

async function exportSubjectData(supabaseClient: any, request: any): Promise<Response> {
  try {
    const { subjectId, format } = request
    
    if (!subjectId) {
      return new Response(
        JSON.stringify({ 
          error: {
            code: 'VALIDATION_ERROR',
            message: 'Missing required field: subjectId'
          }
        }),
        { 
          status: 400,
          headers: { ...corsHeaders, 'Content-Type': 'application/json' }
        }
      )
    }

    // Get subject data from multiple tables
    const [subjectResult, consentsResult, rightsRequestsResult, auditLogsResult] = await Promise.all([
      supabaseClient.from('data_subjects').select('*').eq('id', subjectId).single(),
      supabaseClient.from('consent_records').select('*').eq('subject_id', subjectId),
      supabaseClient.from('data_subject_rights').select('*').eq('subject_id', subjectId),
      supabaseClient.from('audit_logs').select('*').eq('subject_id', subjectId).limit(100)
    ])

    const exportData = {
      subject: subjectResult.data,
      consents: consentsResult.data || [],
      rights_requests: rightsRequestsResult.data || [],
      audit_logs: auditLogsResult.data || [],
      export_date: new Date().toISOString(),
      format: format || 'json'
    }

    // In a real implementation, this would:
    // 1. Format the data according to the requested format
    // 2. Generate a file in Supabase Storage
    // 3. Return a download URL

    const exportUrl = `/exports/data-export-${subjectId}-${Date.now()}.${format || 'json'}`

    // Log the export action
    await supabaseClient
      .from('audit_logs')
      .insert([{
        subject_id: subjectId,
        action: 'export',
        resource: 'personal_data',
        details: { 
          export_format: format || 'json',
          export_url: exportUrl
        },
        ip_address: request.ipAddress || '127.0.0.1',
        user_agent: request.userAgent || 'Unknown',
        region: subjectResult.data?.region || 'GDPR',
        compliance_framework: ['GDPR', 'CCPA'],
        risk_level: 'medium'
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
    console.error('Error exporting subject data:', error)
    
    return new Response(
      JSON.stringify({ 
        error: {
          code: 'EXPORT_ERROR',
          message: error.message || 'Failed to export subject data'
        }
      }),
      { 
        status: 500,
        headers: { ...corsHeaders, 'Content-Type': 'application/json' }
      }
    )
  }
}

async function deleteSubjectData(supabaseClient: any, request: any): Promise<Response> {
  try {
    const { subjectId, reason } = request
    
    if (!subjectId) {
      return new Response(
        JSON.stringify({ 
          error: {
            code: 'VALIDATION_ERROR',
            message: 'Missing required field: subjectId'
          }
        }),
        { 
          status: 400,
          headers: { ...corsHeaders, 'Content-Type': 'application/json' }
        }
      )
    }

    // Get the subject data first for logging
    const { data: subject, error: subjectError } = await supabaseClient
      .from('data_subjects')
      .select('*')
      .eq('id', subjectId)
      .single()

    if (subjectError || !subject) {
      return new Response(
        JSON.stringify({ 
          error: {
            code: 'SUBJECT_NOT_FOUND',
            message: 'Data subject not found'
          }
        }),
        { 
          status: 404,
          headers: { ...corsHeaders, 'Content-Type': 'application/json' }
        }
      )
    }

    // Delete personal data (this is a simplified example)
    // In reality, you would need to be more careful about what data to delete
    // based on retention policies and legal requirements
    
    await Promise.all([
      supabaseClient.from('consent_records').delete().eq('subject_id', subjectId),
      supabaseClient.from('data_subject_rights').delete().eq('subject_id', subjectId),
      supabaseClient.from('audit_logs').delete().eq('subject_id', subjectId),
      supabaseClient.from('data_subjects').delete().eq('id', subjectId)
    ])

    // Log the deletion action
    await supabaseClient
      .from('audit_logs')
      .insert([{
        subject_id: subjectId,
        action: 'delete',
        resource: 'personal_data',
        details: { 
          reason,
          deleted_at: new Date().toISOString(),
          subject_email: subject.email,
          subject_name: subject.name
        },
        ip_address: request.ipAddress || '127.0.0.1',
        user_agent: request.userAgent || 'Unknown',
        region: subject.region,
        compliance_framework: getComplianceFrameworks(subject.region),
        risk_level: 'high'
      }])

    return new Response(
      JSON.stringify({
        success: true,
        message: 'Subject data deleted successfully',
        subject_id: subjectId,
        deleted_at: new Date().toISOString()
      }),
      { 
        status: 200,
        headers: { ...corsHeaders, 'Content-Type': 'application/json' }
      }
    )

  } catch (error) {
    console.error('Error deleting subject data:', error)
    
    return new Response(
      JSON.stringify({ 
        error: {
          code: 'DELETION_ERROR',
          message: error.message || 'Failed to delete subject data'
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
function getComplianceFrameworks(region: string): string[] {
  const frameworkMap: Record<string, string[]> = {
    'EU': ['GDPR', 'UK_GDPR'],
    'CA': ['CCPA'],
    'BR': ['LGPD'],
    'CA_PROV': ['PIPEDA'],
    'AU': ['APP_ACT_AUSTRALIA'],
    'IN': ['DPDP_INDIA']
  }
  
  return frameworkMap[region] || ['GDPR']
}

function getRiskLevel(requestType: string): string {
  const riskMap: Record<string, string> = {
    'access': 'low',
    'rectification': 'low',
    'erasure': 'high',
    'portability': 'medium',
    'restriction': 'medium',
    'objection': 'medium',
    'automated_decision_profiling': 'high'
  }
  
  return riskMap[requestType] || 'medium'
}