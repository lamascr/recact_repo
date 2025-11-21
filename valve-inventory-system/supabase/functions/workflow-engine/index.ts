// =====================================================
// WORKFLOW ENGINE - Motor de Workflows Automatizados
// =====================================================
// Descripción: Gestiona workflows con aprobación multi-nivel y automatización de tareas

Deno.serve(async (req) => {
  const corsHeaders = {
    'Access-Control-Allow-Origin': '*',
    'Access-Control-Allow-Headers': 'authorization, x-client-info, apikey, content-type',
    'Access-Control-Allow-Methods': 'POST, GET, OPTIONS, PUT',
    'Access-Control-Allow-Methods': 'POST, GET, OPTIONS, PUT, DELETE',
    'Access-Control-Max-Age': '86400',
  };

  if (req.method === 'OPTIONS') {
    return new Response(null, { status: 200, headers: corsHeaders });
  }

  try {
    const { action, data } = await req.json();

    // Crear nuevo workflow
    if (action === 'create') {
      const {
        workflowName,
        workflowType,
        triggerEvent,
        triggerConditions,
        actions,
        approvalLevels = 1,
        approvers
      } = data;

      if (!workflowName || !workflowType || !triggerEvent || !actions) {
        throw new Error('Workflow name, type, trigger event, and actions are required');
      }

      const workflow = {
        id: crypto.randomUUID(),
        workflow_name: workflowName,
        workflow_type: workflowType, // 'approval', 'notification', 'sync', 'calculation'
        trigger_event: triggerEvent, // 'stock_low', 'new_order', 'price_change'
        trigger_conditions: triggerConditions || {},
        actions,
        approval_levels: approvalLevels,
        current_level: 0,
        approvers: approvers || [],
        status: 'active',
        is_active: true,
        execution_count: 0,
        created_at: new Date().toISOString(),
      };

      return new Response(
        JSON.stringify({
          success: true,
          data: workflow,
          message: 'Workflow created successfully'
        }),
        { headers: { ...corsHeaders, 'Content-Type': 'application/json' }, status: 201 }
      );
    }

    // Ejecutar workflow
    if (action === 'execute') {
      const { workflowId, triggerData } = data;

      if (!workflowId) {
        throw new Error('Workflow ID is required');
      }

      // Simular workflow (en producción consultaría la BD)
      const workflow = {
        id: workflowId,
        workflow_name: 'Aprobación de Compra',
        workflow_type: 'approval',
        approval_levels: 2,
        actions: [
          { type: 'notification', target: 'approver_level_1', message: 'Solicitud pendiente de aprobación' },
          { type: 'email', to: 'manager@company.com', subject: 'Nueva solicitud de compra' }
        ]
      };

      const execution = {
        id: crypto.randomUUID(),
        workflow_id: workflowId,
        trigger_data: triggerData || {},
        execution_status: 'running',
        current_step: 1,
        total_steps: workflow.actions.length,
        started_at: new Date().toISOString(),
        actions_executed: [],
        approvals: []
      };

      // Ejecutar acciones
      for (let i = 0; i < workflow.actions.length; i++) {
        const action = workflow.actions[i];
        
        execution.actions_executed.push({
          step: i + 1,
          action_type: action.type,
          status: 'completed',
          executed_at: new Date().toISOString(),
          result: {
            success: true,
            message: `${action.type} action completed successfully`
          }
        });
      }

      execution.execution_status = workflow.workflow_type === 'approval' ? 'pending_approval' : 'success';
      execution.current_step = workflow.actions.length;
      execution.completed_at = new Date().toISOString();

      return new Response(
        JSON.stringify({
          success: true,
          data: execution,
          message: execution.execution_status === 'pending_approval' ? 
            'Workflow executed - waiting for approval' : 
            'Workflow executed successfully'
        }),
        { headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
      );
    }

    // Aprobar workflow
    if (action === 'approve') {
      const { executionId, approverId, approvalLevel, comments } = data;

      if (!executionId || !approverId) {
        throw new Error('Execution ID and approver ID are required');
      }

      const approval = {
        execution_id: executionId,
        approver_id: approverId,
        approval_level: approvalLevel || 1,
        status: 'approved',
        comments: comments || '',
        approved_at: new Date().toISOString()
      };

      return new Response(
        JSON.stringify({
          success: true,
          data: approval,
          message: 'Workflow approved successfully',
          next_action: approvalLevel >= 2 ? 'Workflow completed' : 'Pending level 2 approval'
        }),
        { headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
      );
    }

    // Rechazar workflow
    if (action === 'reject') {
      const { executionId, approverId, reason } = data;

      if (!executionId || !approverId || !reason) {
        throw new Error('Execution ID, approver ID, and reason are required');
      }

      return new Response(
        JSON.stringify({
          success: true,
          message: 'Workflow rejected',
          data: {
            execution_id: executionId,
            rejector_id: approverId,
            status: 'rejected',
            reason,
            rejected_at: new Date().toISOString()
          }
        }),
        { headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
      );
    }

    // Listar workflows
    if (action === 'list') {
      const { workflowType, status, isActive } = data || {};

      const mockWorkflows = [
        {
          id: crypto.randomUUID(),
          workflow_name: 'Aprobación de Órdenes de Compra',
          workflow_type: 'approval',
          trigger_event: 'purchase_order_created',
          approval_levels: 2,
          status: 'active',
          is_active: true,
          execution_count: 45,
          last_execution_at: new Date(Date.now() - 3600000).toISOString(),
          last_execution_status: 'success'
        },
        {
          id: crypto.randomUUID(),
          workflow_name: 'Alerta de Stock Bajo',
          workflow_type: 'notification',
          trigger_event: 'stock_below_minimum',
          approval_levels: 1,
          status: 'active',
          is_active: true,
          execution_count: 123,
          last_execution_at: new Date(Date.now() - 1800000).toISOString(),
          last_execution_status: 'success'
        },
        {
          id: crypto.randomUUID(),
          workflow_name: 'Sincronización Automática ERP',
          workflow_type: 'sync',
          trigger_event: 'product_updated',
          approval_levels: 0,
          status: 'active',
          is_active: true,
          execution_count: 567,
          last_execution_at: new Date(Date.now() - 600000).toISOString(),
          last_execution_status: 'success'
        },
        {
          id: crypto.randomUUID(),
          workflow_name: 'Cálculo de Valorización',
          workflow_type: 'calculation',
          trigger_event: 'end_of_day',
          approval_levels: 0,
          status: 'active',
          is_active: true,
          execution_count: 30,
          last_execution_at: new Date(Date.now() - 86400000).toISOString(),
          last_execution_status: 'success'
        }
      ];

      // Filtrar workflows
      let filteredWorkflows = mockWorkflows;
      
      if (workflowType) {
        filteredWorkflows = filteredWorkflows.filter(w => w.workflow_type === workflowType);
      }
      
      if (status) {
        filteredWorkflows = filteredWorkflows.filter(w => w.status === status);
      }
      
      if (isActive !== undefined) {
        filteredWorkflows = filteredWorkflows.filter(w => w.is_active === isActive);
      }

      return new Response(
        JSON.stringify({
          success: true,
          data: {
            total: filteredWorkflows.length,
            workflows: filteredWorkflows
          }
        }),
        { headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
      );
    }

    // Historial de ejecuciones
    if (action === 'execution_history') {
      const { workflowId, status, limit = 20 } = data || {};

      const mockExecutions = Array.from({ length: Math.min(limit, 10) }, (_, i) => ({
        id: crypto.randomUUID(),
        workflow_id: workflowId || crypto.randomUUID(),
        execution_status: ['success', 'failed', 'pending_approval'][Math.floor(Math.random() * 3)],
        current_step: 2,
        total_steps: 3,
        started_at: new Date(Date.now() - (10 - i) * 3600000).toISOString(),
        completed_at: new Date(Date.now() - (10 - i) * 3600000 + 300000).toISOString(),
        duration_ms: 300000,
        trigger_data: {
          product_id: crypto.randomUUID(),
          stock_level: 15,
          threshold: 20
        }
      }));

      return new Response(
        JSON.stringify({
          success: true,
          data: {
            total: mockExecutions.length,
            executions: mockExecutions
          }
        }),
        { headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
      );
    }

    // Estadísticas de workflows
    if (action === 'stats') {
      const stats = {
        overview: {
          total_workflows: 12,
          active_workflows: 10,
          paused_workflows: 2,
          total_executions_today: 234,
          total_executions_month: 6543,
          pending_approvals: 8
        },
        by_type: {
          approval: { count: 4, executions: 2345 },
          notification: { count: 3, executions: 1892 },
          sync: { count: 3, executions: 1567 },
          calculation: { count: 2, executions: 739 }
        },
        success_rate: {
          today: 98.5,
          this_week: 97.8,
          this_month: 98.2
        },
        average_execution_time_ms: {
          approval: 45000,
          notification: 1500,
          sync: 8000,
          calculation: 12000
        },
        top_workflows: [
          {
            workflow_name: 'Sincronización Automática ERP',
            executions: 567,
            success_rate: 99.1
          },
          {
            workflow_name: 'Alerta de Stock Bajo',
            executions: 123,
            success_rate: 98.4
          },
          {
            workflow_name: 'Aprobación de Órdenes',
            executions: 45,
            success_rate: 100.0
          }
        ]
      };

      return new Response(
        JSON.stringify({ success: true, data: stats }),
        { headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
      );
    }

    // Pausar/Reanudar workflow
    if (action === 'toggle_status') {
      const { workflowId, isActive } = data;

      if (!workflowId) {
        throw new Error('Workflow ID is required');
      }

      return new Response(
        JSON.stringify({
          success: true,
          data: {
            workflow_id: workflowId,
            is_active: isActive,
            status: isActive ? 'active' : 'paused',
            updated_at: new Date().toISOString()
          },
          message: `Workflow ${isActive ? 'activated' : 'paused'} successfully`
        }),
        { headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
      );
    }

    return new Response(
      JSON.stringify({ 
        error: 'Invalid action. Use: create, execute, approve, reject, list, execution_history, stats, toggle_status' 
      }),
      { headers: { ...corsHeaders, 'Content-Type': 'application/json' }, status: 400 }
    );

  } catch (error) {
    console.error('Workflow Engine Error:', error);
    return new Response(
      JSON.stringify({
        error: {
          code: 'WORKFLOW_ENGINE_ERROR',
          message: error.message
        }
      }),
      {
        status: 500,
        headers: { ...corsHeaders, 'Content-Type': 'application/json' }
      }
    );
  }
});
