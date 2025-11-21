import { serve } from 'https://deno.land/std@0.177.0/http/server.ts'
import { createClient } from 'https://esm.sh/@supabase/supabase-js@2.38.4'
import { corsHeaders } from '../_shared/cors.ts'

interface ConsentRecord {
  subject_id: string
  purpose: string
  lawful_basis: string
  consent_date: string
  expiry_date?: string
  is_active: boolean
  ip_address: string
  user_agent: string
  consent_method: string
  evidence?: string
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

    if (action === 'record_consent') {
      return await recordConsent(supabaseClient, await req.json())
    }

    if (action === 'withdraw_consent') {
      return await withdrawConsent(supabaseClient, await req.json())
    }

    if (action === 'get_consent') {
      return await getConsent(supabaseClient, await req.json())
    }

    if (action === 'get_consents_by_subject') {
      return await getConsentsBySubject(supabaseClient, await req.json())
    }

    if (action === 'check_expiring_consents') {
      return await checkExpiringConsents(supabaseClient)
    }

    return new Response(
      JSON.stringify({ error: 'Invalid action' }),
      { 
        status: 400,
        headers: { ...corsHeaders, 'Content-Type': 'application/json' }
      }
    )

  } catch (error) {
    console.error('Error in consent-manager function:', error)
    
    return new Response(
      JSON.stringify({ 
        error: {
          code: 'CONSENT_MANAGER_ERROR',
          message: error.message || 'Failed to process consent request'
        }
      }),
      { 
        status: 500,
        headers: { ...corsHeaders, 'Content-Type': 'application/json' }
      }
    )
  }
})

async function recordConsent(supabaseClient: any, request: any): Promise<Response> {
  try {
    const { data } = request
    
    // Validate required fields
    if (!data.subjectId || !data.purpose || !data.lawfulBasis) {
      return new Response(
        JSON.stringify({ 
          error: {
            code: 'VALIDATION_ERROR',
            message: 'Missing required fields: subjectId, purpose, lawfulBasis'
          }
        }),
        { 
          status: 400,
          headers: { ...corsHeaders, 'Content-Type': 'application/json' }
        }
      )
    }

    // Create consent record
    const consentData: ConsentRecord = {
      subject_id: data.subjectId,
      purpose: data.purpose,
      lawful_basis: data.lawfulBasis,
      consent_date: data.consentDate || new Date().toISOString(),
      expiry_date: data.expiryDate || null,
      is_active: data.isActive !== false, // Default to true
      ip_address: data.ipAddress || '127.0.0.1',
      user_agent: data.userAgent || 'Unknown',
      consent_method: data.consentMethod || 'explicit_opt_in',
      evidence: data.evidence || null
    }

    const { data: consent, error } = await supabaseClient
      .from('consent_records')
      .insert([consentData])
      .select()
      .single()

    if (error) {
      console.error('Error inserting consent record:', error)
      return new Response(
        JSON.stringify({ 
          error: {
            code: 'DATABASE_ERROR',
            message: error.message || 'Failed to record consent'
          }
        }),
        { 
          status: 500,
          headers: { ...corsHeaders, 'Content-Type': 'application/json' }
        }
      )
    }

    // Log the consent action
    await supabaseClient
      .from('audit_logs')
      .insert([{
        subject_id: data.subjectId,
        action: 'consent_granted',
        resource: 'consent_record',
        details: { 
          purpose: data.purpose, 
          lawful_basis: data.lawfulBasis,
          consent_id: consent.id
        },
        ip_address: data.ipAddress || '127.0.0.1',
        user_agent: data.userAgent || 'Unknown',
        region: 'GDPR', // Would be determined based on subject
        compliance_framework: ['GDPR', 'CCPA'],
        risk_level: 'low'
      }])

    return new Response(
      JSON.stringify(consent),
      { 
        status: 200,
        headers: { ...corsHeaders, 'Content-Type': 'application/json' }
      }
    )

  } catch (error) {
    console.error('Error recording consent:', error)
    
    return new Response(
      JSON.stringify({ 
        error: {
          code: 'CONSENT_RECORD_ERROR',
          message: error.message || 'Failed to record consent'
        }
      }),
      { 
        status: 500,
        headers: { ...corsHeaders, 'Content-Type': 'application/json' }
      }
    )
  }
}

async function withdrawConsent(supabaseClient: any, request: any): Promise<Response> {
  try {
    const { subjectId, purpose, method } = request
    
    if (!subjectId || !purpose) {
      return new Response(
        JSON.stringify({ 
          error: {
            code: 'VALIDATION_ERROR',
            message: 'Missing required fields: subjectId, purpose'
          }
        }),
        { 
          status: 400,
          headers: { ...corsHeaders, 'Content-Type': 'application/json' }
        }
      )
    }

    // Find and deactivate the consent record
    const { data: consent, error } = await supabaseClient
      .from('consent_records')
      .update({ is_active: false })
      .eq('subject_id', subjectId)
      .eq('purpose', purpose)
      .eq('is_active', true)
      .select()
      .single()

    if (error) {
      console.error('Error updating consent record:', error)
      return new Response(
        JSON.stringify({ 
          error: {
            code: 'DATABASE_ERROR',
            message: error.message || 'Failed to withdraw consent'
          }
        }),
        { 
          status: 500,
          headers: { ...corsHeaders, 'Content-Type': 'application/json' }
        }
      )
    }

    if (!consent) {
      return new Response(
        JSON.stringify({ 
          error: {
            code: 'NOT_FOUND',
            message: 'Active consent not found for this subject and purpose'
          }
        }),
        { 
          status: 404,
          headers: { ...corsHeaders, 'Content-Type': 'application/json' }
        }
      )
    }

    // Log the consent withdrawal
    await supabaseClient
      .from('audit_logs')
      .insert([{
        subject_id: subjectId,
        action: 'consent_withdrawn',
        resource: 'consent_record',
        resource_id: consent.id,
        details: { 
          purpose, 
          withdrawal_method: method || 'user_request',
          withdrawn_at: new Date().toISOString()
        },
        ip_address: request.ipAddress || '127.0.0.1',
        user_agent: request.userAgent || 'Unknown',
        region: 'GDPR',
        compliance_framework: ['GDPR', 'CCPA'],
        risk_level: 'low'
      }])

    return new Response(
      JSON.stringify({ 
        success: true, 
        message: 'Consent withdrawn successfully',
        consent_id: consent.id 
      }),
      { 
        status: 200,
        headers: { ...corsHeaders, 'Content-Type': 'application/json' }
      }
    )

  } catch (error) {
    console.error('Error withdrawing consent:', error)
    
    return new Response(
      JSON.stringify({ 
        error: {
          code: 'CONSENT_WITHDRAWAL_ERROR',
          message: error.message || 'Failed to withdraw consent'
        }
      }),
      { 
        status: 500,
        headers: { ...corsHeaders, 'Content-Type': 'application/json' }
      }
    )
  }
}

async function getConsent(supabaseClient: any, request: any): Promise<Response> {
  try {
    const { subjectId, purpose } = request
    
    if (!subjectId || !purpose) {
      return new Response(
        JSON.stringify({ 
          error: {
            code: 'VALIDATION_ERROR',
            message: 'Missing required fields: subjectId, purpose'
          }
        }),
        { 
          status: 400,
          headers: { ...corsHeaders, 'Content-Type': 'application/json' }
        }
      )
    }

    const { data: consent, error } = await supabaseClient
      .from('consent_records')
      .select('*')
      .eq('subject_id', subjectId)
      .eq('purpose', purpose)
      .order('consent_date', { ascending: false })
      .limit(1)
      .single()

    if (error && error.code !== 'PGRST116') { // PGRST116 is "not found"
      console.error('Error fetching consent record:', error)
      return new Response(
        JSON.stringify({ 
          error: {
            code: 'DATABASE_ERROR',
            message: error.message || 'Failed to fetch consent record'
          }
        }),
        { 
          status: 500,
          headers: { ...corsHeaders, 'Content-Type': 'application/json' }
        }
      )
    }

    if (!consent) {
      return new Response(
        JSON.stringify({ 
          error: {
            code: 'NOT_FOUND',
            message: 'No consent record found for this subject and purpose'
          }
        }),
        { 
          status: 404,
          headers: { ...corsHeaders, 'Content-Type': 'application/json' }
        }
      )
    }

    return new Response(
      JSON.stringify(consent),
      { 
        status: 200,
        headers: { ...corsHeaders, 'Content-Type': 'application/json' }
      }
    )

  } catch (error) {
    console.error('Error getting consent:', error)
    
    return new Response(
      JSON.stringify({ 
        error: {
          code: 'CONSENT_FETCH_ERROR',
          message: error.message || 'Failed to fetch consent record'
        }
      }),
      { 
        status: 500,
        headers: { ...corsHeaders, 'Content-Type': 'application/json' }
      }
    )
  }
}

async function getConsentsBySubject(supabaseClient: any, request: any): Promise<Response> {
  try {
    const { subjectId } = request
    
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

    const { data: consents, error } = await supabaseClient
      .from('consent_records')
      .select('*')
      .eq('subject_id', subjectId)
      .order('consent_date', { ascending: false })

    if (error) {
      console.error('Error fetching consent records:', error)
      return new Response(
        JSON.stringify({ 
          error: {
            code: 'DATABASE_ERROR',
            message: error.message || 'Failed to fetch consent records'
          }
        }),
        { 
          status: 500,
          headers: { ...corsHeaders, 'Content-Type': 'application/json' }
        }
      )
    }

    return new Response(
      JSON.stringify(consents || []),
      { 
        status: 200,
        headers: { ...corsHeaders, 'Content-Type': 'application/json' }
      }
    )

  } catch (error) {
    console.error('Error getting consents by subject:', error)
    
    return new Response(
      JSON.stringify({ 
        error: {
          code: 'CONSENTS_FETCH_ERROR',
          message: error.message || 'Failed to fetch consent records'
        }
      }),
      { 
        status: 500,
        headers: { ...corsHeaders, 'Content-Type': 'application/json' }
      }
    )
  }
}

async function checkExpiringConsents(supabaseClient: any): Promise<Response> {
  try {
    const thirtyDaysFromNow = new Date()
    thirtyDaysFromNow.setDate(thirtyDaysFromNow.getDate() + 30)
    const thirtyDaysFromNowISO = thirtyDaysFromNow.toISOString()

    // Find consents expiring within 30 days
    const { data: expiringConsents, error } = await supabaseClient
      .from('consent_records')
      .select(`
        *,
        data_subjects(email, name)
      `)
      .eq('is_active', true)
      .not('expiry_date', 'is', null)
      .lte('expiry_date', thirtyDaysFromNowISO)
      .gte('expiry_date', new Date().toISOString())

    if (error) {
      console.error('Error fetching expiring consents:', error)
      return new Response(
        JSON.stringify({ 
          error: {
            code: 'DATABASE_ERROR',
            message: error.message || 'Failed to fetch expiring consents'
          }
        }),
        { 
          status: 500,
          headers: { ...corsHeaders, 'Content-Type': 'application/json' }
        }
      )
    }

    // Create alerts for expiring consents
    const alerts = (expiringConsents || []).map(consent => ({
      subject_id: consent.subject_id,
      severity: 'medium',
      alert_type: 'expiring_consent',
      message: `Consent for ${consent.purpose} expires on ${consent.expiry_date}`,
      framework: 'GDPR',
      region: consent.data_subjects?.region || 'GDPR',
      actions: ['notify_subject', 'extend_consent', 'remove_data'],
      metadata: {
        consent_id: consent.id,
        expiry_date: consent.expiry_date,
        subject_email: consent.data_subjects?.email
      }
    }))

    if (alerts.length > 0) {
      const { error: insertError } = await supabaseClient
        .from('compliance_alerts')
        .insert(alerts)

      if (insertError) {
        console.error('Error inserting alerts:', insertError)
      }
    }

    return new Response(
      JSON.stringify({ 
        expiring_consents: expiringConsents || [],
        alerts_created: alerts.length,
        check_date: new Date().toISOString()
      }),
      { 
        status: 200,
        headers: { ...corsHeaders, 'Content-Type': 'application/json' }
      }
    )

  } catch (error) {
    console.error('Error checking expiring consents:', error)
    
    return new Response(
      JSON.stringify({ 
        error: {
          code: 'EXPIRING_CONSENTS_ERROR',
          message: error.message || 'Failed to check expiring consents'
        }
      }),
      { 
        status: 500,
        headers: { ...corsHeaders, 'Content-Type': 'application/json' }
      }
    )
  }
}