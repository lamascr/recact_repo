import { serve } from "https://deno.land/std@0.168.0/http/server.ts"

const corsHeaders = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Headers': 'authorization, x-client-info, apikey, content-type',
  'Access-Control-Allow-Methods': 'POST, GET, OPTIONS, PUT, DELETE, PATCH',
  'Access-Control-Max-Age': '86400',
  'Access-Control-Allow-Credentials': 'false'
}

interface ComplianceCheckRequest {
  framework?: string;
  action: 'assess' | 'report' | 'verify' | 'update';
  control_id?: string;
  manual_override?: any;
}

serve(async (req) => {
  if (req.method === 'OPTIONS') {
    return new Response(null, { status: 200, headers: corsHeaders })
  }

  try {
    const requestData: ComplianceCheckRequest = await req.json()
    const { framework, action, control_id, manual_override } = requestData

    const supabaseUrl = Deno.env.get('SUPABASE_URL')
    const supabaseKey = Deno.env.get('SUPABASE_SERVICE_ROLE_KEY')

    // Frameworks de compliance soportados
    const complianceFrameworks = {
      'SOX': {
        name: 'Sarbanes-Oxley Act',
        controls: [
          { id: 'SOX-404', name: 'Internal Controls Assessment', critical: true },
          { id: 'SOX-302', name: 'CEO/CFO Certification', critical: true },
          { id: 'SOX-409', name: 'Real-time Disclosure', critical: false },
          { id: 'SOX-906', name: 'Code of Ethics', critical: true }
        ]
      },
      'GDPR': {
        name: 'General Data Protection Regulation',
        controls: [
          { id: 'GDPR-5', name: 'Lawfulness of Processing', critical: true },
          { id: 'GDPR-13', name: 'Information to be provided', critical: true },
          { id: 'GDPR-25', name: 'Data Protection by Design', critical: true },
          { id: 'GDPR-32', name: 'Security of Processing', critical: true },
          { id: 'GDPR-33', name: 'Breach Notification', critical: true },
          { id: 'GDPR-35', name: 'Data Protection Impact Assessment', critical: true }
        ]
      },
      'ISO27001': {
        name: 'ISO/IEC 27001:2013',
        controls: [
          { id: 'A.9.1', name: 'Access Control Policy', critical: true },
          { id: 'A.9.2', name: 'User Access Management', critical: true },
          { id: 'A.12.6', name: 'Management of Technical Vulnerabilities', critical: true },
          { id: 'A.13.1', name: 'Network Security Management', critical: true },
          { id: 'A.16.1', name: 'Management of Information Security Incidents', critical: true },
          { id: 'A.18.1', name: 'Compliance with Legal Requirements', critical: true }
        ]
      },
      'NIST': {
        name: 'NIST Cybersecurity Framework',
        controls: [
          { id: 'ID.AM-1', name: 'Asset Management', critical: true },
          { id: 'ID.AM-2', name: 'Software Platforms', critical: true },
          { id: 'PR.AC-1', name: 'Access Control', critical: true },
          { id: 'PR.AC-7', name: 'Wireless Access Protection', critical: true },
          { id: 'DE.CM-1', name: 'Network Security Monitoring', critical: true },
          { id: 'RS.RP-1', name: 'Response Plan Execution', critical: true }
        ]
      }
    }

    if (action === 'assess') {
      // Evaluación completa de compliance
      const assessmentResults: any = {}

      for (const [frameworkKey, frameworkData] of Object.entries(complianceFrameworks)) {
        const complianceData = await fetch(
          `${supabaseUrl}/rest/v1/compliance_checklist?framework_name=eq.${frameworkKey}&select=*`,
          {
            headers: {
              'apikey': supabaseKey!,
              'Authorization': `Bearer ${supabaseKey}`
            }
          }
        )
        const existingControls = await complianceData.json()

        let totalControls = frameworkData.controls.length
        let compliantControls = 0
        let criticalNonCompliant = 0
        const findings: any[] = []

        for (const control of frameworkData.controls) {
          const existingControl = existingControls.find((c: any) => c.control_id === control.id)
          
          if (existingControl) {
            if (existingControl.status === 'compliant' || existingControl.status === 'verified') {
              compliantControls++
            } else if (control.critical) {
              criticalNonCompliant++
              findings.push({
                control_id: control.id,
                issue: 'Control crítico no conforme',
                severity: 'high',
                remediation: 'Implementar control de inmediato'
              })
            }
          } else {
            // Crear nuevo control si no existe
            await fetch(`${supabaseUrl}/rest/v1/compliance_checklist`, {
              method: 'POST',
              headers: {
                'Content-Type': 'application/json',
                'apikey': supabaseKey!,
                'Authorization': `Bearer ${supabaseKey}`,
                'Prefer': 'return=minimal'
              },
              body: JSON.stringify({
                framework_name: frameworkKey,
                control_id: control.id,
                control_description: control.name,
                category: frameworkKey,
                status: 'pending',
                compliance_percentage: 0
              })
            })

            if (control.critical) {
              criticalNonCompliant++
              findings.push({
                control_id: control.id,
                issue: 'Control crítico no implementado',
                severity: 'high',
                remediation: 'Implementar control de inmediato'
              })
            }
          }
        }

        const compliancePercentage = totalControls > 0 ? (compliantControls / totalControls) * 100 : 0
        const riskScore = (criticalNonCompliant * 25) + ((totalControls - compliantControls - criticalNonCompliant) * 5)

        assessmentResults[frameworkKey] = {
          framework_name: frameworkData.name,
          total_controls: totalControls,
          compliant_controls: compliantControls,
          critical_non_compliant: criticalNonCompliant,
          compliance_percentage: Math.round(compliancePercentage * 100) / 100,
          risk_score: Math.min(riskScore, 100),
          findings: findings,
          status: riskScore > 70 ? 'non-compliant' : riskScore > 30 ? 'partial' : 'compliant'
        }

        // Actualizar o crear registro en compliance_frameworks
        await fetch(`${supabaseUrl}/rest/v1/compliance_frameworks`, {
          method: 'POST',
          headers: {
            'Content-Type': 'application/json',
            'apikey': supabaseKey!,
            'Authorization': `Bearer ${supabaseKey}`,
            'Prefer': 'resolution=merge-duplicates'
          },
          body: JSON.stringify({
            framework_name: frameworkKey,
            version: '2024',
            description: frameworkData.name,
            total_controls: totalControls,
            compliance_percentage: compliancePercentage,
            last_assessment: new Date().toISOString().split('T')[0],
            assessment_status: riskScore > 30 ? 'needs_attention' : 'compliant',
            overall_risk_score: riskScore / 100,
            key_findings: findings,
            improvement_recommendations: findings.map((f: any) => f.remediation)
          })
        })
      }

      return new Response(
        JSON.stringify({
          success: true,
          data: assessmentResults,
          assessment_date: new Date().toISOString()
        }),
        {
          headers: { ...corsHeaders, 'Content-Type': 'application/json' },
          status: 200
        }
      )

    } else if (action === 'verify' && control_id) {
      // Verificar control específico
      const controlResponse = await fetch(
        `${supabaseUrl}/rest/v1/compliance_checklist?control_id=eq.${control_id}&select=*`,
        {
          headers: {
            'apikey': supabaseKey!,
            'Authorization': `Bearer ${supabaseKey}`
          }
        }
      )
      const controls = await controlResponse.json()
      const control = controls[0]

      if (!control) {
        return new Response(
          JSON.stringify({
            error: {
              code: 'CONTROL_NOT_FOUND',
              message: `Control ${control_id} no encontrado`
            }
          }),
          {
            headers: { ...corsHeaders, 'Content-Type': 'application/json' },
            status: 404
          }
        )
      }

      // Realizar verificaciones automáticas
      const verificationResults: any = {
        control_id: control_id,
        framework: control.framework_name,
        verification_date: new Date().toISOString(),
        tests_performed: [],
        automated_checks: []
      }

      // Verificaciones automáticas según el tipo de control
      if (control_id.includes('ACCESS') || control_id.includes('AC-')) {
        // Verificar políticas de acceso
        const accessControlsResponse = await fetch(
          `${supabaseUrl}/rest/v1/access_controls?select=*&limit=10`,
          {
            headers: {
              'apikey': supabaseKey!,
              'Authorization': `Bearer ${supabaseKey}`
            }
          }
        )
        const accessControls = await accessControlsResponse.json()
        
        verificationResults.automated_checks.push({
          check: 'Access Controls Defined',
          status: accessControls.length > 0 ? 'pass' : 'fail',
          details: `${accessControls.length} controles de acceso definidos`
        })

        // Verificar que no hay accesos sin expirar para usuarios inactivos
        const inactiveUsersWithAccess = accessControls.filter((ac: any) => ac.expires_at === null).length
        verificationResults.automated_checks.push({
          check: 'Temporary Access Controls',
          status: inactiveUsersWithAccess > 0 ? 'warning' : 'pass',
          details: `${inactiveUsersWithAccess} controles de acceso sin fecha de expiración`
        })
      }

      if (control_id.includes('AUDIT') || control_id.includes('LOG')) {
        // Verificar logs de auditoría
        const auditLogsResponse = await fetch(
          `${supabaseUrl}/rest/v1/audit_logs?select=*&limit=100&order=created_at.desc`,
          {
            headers: {
              'apikey': supabaseKey!,
              'Authorization': `Bearer ${supabaseKey}`
            }
          }
        )
        const auditLogs = await auditLogsResponse.json()
        
        const last24Hours = auditLogs.filter((log: any) => {
          const logTime = new Date(log.created_at).getTime()
          const dayAgo = Date.now() - (24 * 60 * 60 * 1000)
          return logTime > dayAgo
        })

        verificationResults.automated_checks.push({
          check: 'Audit Logging Active',
          status: last24Hours.length > 0 ? 'pass' : 'fail',
          details: `${last24Hours.length} eventos registrados en 24h`
        })

        // Verificar integridad de logs críticos
        const criticalLogs = auditLogs.filter((log: any) => 
          log.details?.severity === 'high' || log.action.includes('DELETE') || log.action.includes('SECURITY')
        )
        verificationResults.automated_checks.push({
          check: 'Critical Event Logging',
          status: criticalLogs.length > 0 ? 'pass' : 'warning',
          details: `${criticalLogs.length} eventos críticos registrados`
        })
      }

      if (control_id.includes('ENCRYPT') || control_id.includes('SECUR')) {
        // Verificar configuración de seguridad
        const securityEventsResponse = await fetch(
          `${supabaseUrl}/rest/v1/security_events?select=*&order=created_at.desc&limit=50`,
          {
            headers: {
              'apikey': supabaseKey!,
              'Authorization': `Bearer ${supabaseKey}`
            }
          }
        )
        const securityEvents = await securityEventsResponse.json()
        
        const unresolvedEvents = securityEvents.filter((event: any) => event.status === 'active').length
        verificationResults.automated_checks.push({
          check: 'Security Incident Management',
          status: unresolvedEvents === 0 ? 'pass' : 'warning',
          details: `${unresolvedEvents} eventos de seguridad sin resolver`
        })
      }

      // Calcular puntuación de verificación
      const passedChecks = verificationResults.automated_checks.filter((check: any) => check.status === 'pass').length
      const totalChecks = verificationResults.automated_checks.length
      const verificationScore = totalChecks > 0 ? (passedChecks / totalChecks) * 100 : 0

      verificationResults.verification_score = Math.round(verificationScore)
      verificationResults.overall_status = verificationScore >= 80 ? 'compliant' : verificationScore >= 60 ? 'partial' : 'non-compliant'

      // Actualizar el control con los resultados
      await fetch(`${supabaseUrl}/rest/v1/compliance_checklist?control_id=eq.${control_id}`, {
        method: 'PATCH',
        headers: {
          'Content-Type': 'application/json',
          'apikey': supabaseKey!,
          'Authorization': `Bearer ${supabaseKey}`
        },
        body: JSON.stringify({
          status: verificationResults.overall_status,
          compliance_percentage: verificationScore,
          last_assessment: new Date().toISOString().split('T')[0],
          findings: verificationResults,
          updated_at: new Date().toISOString()
        })
      })

      return new Response(
        JSON.stringify({
          success: true,
          data: verificationResults
        }),
        {
          headers: { ...corsHeaders, 'Content-Type': 'application/json' },
          status: 200
        }
      )

    } else if (action === 'report') {
      // Generar reporte de compliance
      const frameworksResponse = await fetch(
        `${supabaseUrl}/rest/v1/compliance_frameworks?select=*&order=created_at.desc`,
        {
          headers: {
            'apikey': supabaseKey!,
            'Authorization': `Bearer ${supabaseKey}`
          }
        }
      )
      const frameworks = await frameworksResponse.json()

      const report = {
        generated_at: new Date().toISOString(),
        executive_summary: {
          total_frameworks: frameworks.length,
          compliant_frameworks: frameworks.filter((f: any) => f.assessment_status === 'compliant').length,
          frameworks_needing_attention: frameworks.filter((f: any) => f.assessment_status === 'needs_attention').length,
          overall_compliance_percentage: frameworks.length > 0 ? 
            frameworks.reduce((sum: number, f: any) => sum + (f.compliance_percentage || 0), 0) / frameworks.length : 0
        },
        frameworks: frameworks.map((framework: any) => ({
          name: framework.framework_name,
          version: framework.version,
          compliance_percentage: framework.compliance_percentage,
          risk_score: framework.overall_risk_score,
          status: framework.assessment_status,
          last_assessment: framework.last_assessment,
          key_findings: framework.key_findings || [],
          recommendations: framework.improvement_recommendations || []
        })),
        critical_issues: [],
        action_items: []
      }

      // Identificar issues críticos
      const checklistResponse = await fetch(
        `${supabaseUrl}/rest/v1/compliance_checklist?status=neq.compliant&select=*`,
        {
          headers: {
            'apikey': supabaseKey!,
            'Authorization': `Bearer ${supabaseKey}`
          }
        }
      )
      const nonCompliantControls = await checklistResponse.json()

      report.critical_issues = nonCompliantControls
        .filter((control: any) => control.compliance_percentage < 50)
        .map((control: any) => ({
          control_id: control.control_id,
          framework: control.framework_name,
          issue: control.control_description,
          severity: 'high',
          due_date: control.target_date || new Date(Date.now() + 30 * 24 * 60 * 60 * 1000).toISOString().split('T')[0]
        }))

      report.action_items = nonCompliantControls.map((control: any) => ({
        action: `Implementar control ${control.control_id}`,
        priority: control.compliance_percentage < 25 ? 'high' : 'medium',
        responsible: control.responsible_user_id || 'TBD',
        target_date: control.target_date || new Date(Date.now() + 30 * 24 * 60 * 60 * 1000).toISOString().split('T')[0]
      }))

      return new Response(
        JSON.stringify({
          success: true,
          data: report
        }),
        {
          headers: { ...corsHeaders, 'Content-Type': 'application/json' },
          status: 200
        }
      )
    }

    return new Response(
      JSON.stringify({
        error: {
          code: 'INVALID_ACTION',
          message: 'Acción no válida. Use: assess, verify, report'
        }
      }),
      {
        headers: { ...corsHeaders, 'Content-Type': 'application/json' },
        status: 400
      }
    )

  } catch (error) {
    console.error('Error in compliance-checker:', error)
    
    return new Response(
      JSON.stringify({
        error: {
          code: 'COMPLIANCE_CHECK_ERROR',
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
