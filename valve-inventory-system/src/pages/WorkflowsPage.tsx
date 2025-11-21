import React, { useState, useEffect } from 'react';
import { supabase } from '../lib/supabase';

interface Workflow {
  id: string;
  workflow_name: string;
  workflow_type: string;
  trigger_event: string;
  status: 'active' | 'paused' | 'completed' | 'cancelled';
  is_active: boolean;
  execution_count: number;
  last_execution_at: string;
  last_execution_status: string;
  approval_levels: number;
  current_level: number;
}

interface WorkflowExecution {
  id: string;
  workflow_id: string;
  execution_status: 'running' | 'success' | 'failed' | 'pending_approval';
  current_step: number;
  total_steps: number;
  started_at: string;
  completed_at: string;
  duration_ms: number;
}

const WorkflowsPage: React.FC = () => {
  const [workflows, setWorkflows] = useState<Workflow[]>([]);
  const [executions, setExecutions] = useState<WorkflowExecution[]>([]);
  const [selectedWorkflow, setSelectedWorkflow] = useState<string>('');
  const [loading, setLoading] = useState(true);
  const [showCreateModal, setShowCreateModal] = useState(false);

  useEffect(() => {
    loadWorkflowData();
  }, []);

  const loadWorkflowData = async () => {
    try {
      // Load workflows
      const { data: workflowsData, error: workflowsError } = await supabase
        .from('workflow_automations')
        .select('*')
        .order('workflow_name');

      if (workflowsError) throw workflowsError;

      // Load recent executions
      const { data: executionsData, error: executionsError } = await supabase
        .from('workflow_executions')
        .select('*')
        .gte('started_at', new Date(Date.now() - 7 * 24 * 60 * 60 * 1000).toISOString())
        .order('started_at', { ascending: false })
        .limit(50);

      if (executionsError) throw executionsError;

      setWorkflows(workflowsData || []);
      setExecutions(executionsData || []);

    } catch (error) {
      console.error('Error loading workflow data:', error);
    } finally {
      setLoading(false);
    }
  };

  const getWorkflowTypeIcon = (type: string) => {
    switch (type) {
      case 'approval': return '✅';
      case 'notification': return '📧';
      case 'sync': return '🔄';
      case 'calculation': return '🧮';
      default: return '⚙️';
    }
  };

  const getExecutionStatusColor = (status: string) => {
    switch (status) {
      case 'running': return 'text-blue-600 bg-blue-100';
      case 'success': return 'text-green-600 bg-green-100';
      case 'failed': return 'text-red-600 bg-red-100';
      case 'pending_approval': return 'text-yellow-600 bg-yellow-100';
      default: return 'text-gray-600 bg-gray-100';
    }
  };

  const filteredExecutions = selectedWorkflow 
    ? executions.filter(e => e.workflow_id === selectedWorkflow)
    : executions.slice(0, 20);

  const activeWorkflows = workflows.filter(w => w.is_active);
  const runningExecutions = executions.filter(e => e.execution_status === 'running');
  const pendingApprovals = executions.filter(e => e.execution_status === 'pending_approval');

  if (loading) {
    return (
      <div className="p-6">
        <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-blue-600 mx-auto"></div>
        <p className="text-center text-gray-600 mt-4">Cargando workflows...</p>
      </div>
    );
  }

  return (
    <div className="p-6 space-y-6">
      {/* Header */}
      <div className="bg-white rounded-xl p-6 border border-gray-200 shadow-sm">
        <div className="flex justify-between items-center">
          <div>
            <h1 className="text-3xl font-bold text-gray-900 mb-2">Workflows Automatizados</h1>
            <p className="text-gray-600">Sistema de automatización con aprobaciones multi-nivel y triggers inteligentes</p>
          </div>
          <button
            onClick={() => setShowCreateModal(true)}
            className="bg-blue-600 hover:bg-blue-700 text-white px-4 py-2 rounded-lg font-medium flex items-center space-x-2"
          >
            <span>➕</span>
            <span>Nuevo Workflow</span>
          </button>
        </div>
      </div>

      {/* Summary Cards */}
      <div className="grid grid-cols-1 md:grid-cols-4 gap-6">
        <div className="bg-white rounded-xl p-6 border border-gray-200 shadow-sm">
          <div className="flex items-center justify-between">
            <div>
              <p className="text-sm font-medium text-gray-600">Workflows Activos</p>
              <p className="text-2xl font-bold text-green-600">{activeWorkflows.length}</p>
            </div>
            <div className="w-12 h-12 bg-green-100 rounded-lg flex items-center justify-center">
              <span className="text-2xl">⚙️</span>
            </div>
          </div>
        </div>

        <div className="bg-white rounded-xl p-6 border border-gray-200 shadow-sm">
          <div className="flex items-center justify-between">
            <div>
              <p className="text-sm font-medium text-gray-600">Ejecutándose</p>
              <p className="text-2xl font-bold text-blue-600">{runningExecutions.length}</p>
            </div>
            <div className="w-12 h-12 bg-blue-100 rounded-lg flex items-center justify-center">
              <span className="text-2xl">🔄</span>
            </div>
          </div>
        </div>

        <div className="bg-white rounded-xl p-6 border border-gray-200 shadow-sm">
          <div className="flex items-center justify-between">
            <div>
              <p className="text-sm font-medium text-gray-600">Pendientes</p>
              <p className="text-2xl font-bold text-yellow-600">{pendingApprovals.length}</p>
            </div>
            <div className="w-12 h-12 bg-yellow-100 rounded-lg flex items-center justify-center">
              <span className="text-2xl">⏳</span>
            </div>
          </div>
        </div>

        <div className="bg-white rounded-xl p-6 border border-gray-200 shadow-sm">
          <div className="flex items-center justify-between">
            <div>
              <p className="text-sm font-medium text-gray-600">Ejecuciones Hoy</p>
              <p className="text-2xl font-bold text-purple-600">
                {executions.filter(e => 
                  new Date(e.started_at).toDateString() === new Date().toDateString()
                ).length}
              </p>
            </div>
            <div className="w-12 h-12 bg-purple-100 rounded-lg flex items-center justify-center">
              <span className="text-2xl">📊</span>
            </div>
          </div>
        </div>
      </div>

      {/* Workflows and Executions */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        {/* Workflow List */}
        <div className="bg-white rounded-xl p-6 border border-gray-200 shadow-sm">
          <div className="flex items-center justify-between mb-4">
            <h2 className="text-xl font-bold text-gray-900">Workflows Configurados</h2>
            <span className="text-sm text-gray-500">{workflows.length} total</span>
          </div>
          <div className="space-y-3 max-h-96 overflow-y-auto">
            {workflows.map((workflow) => (
              <div
                key={workflow.id}
                className={`p-4 border rounded-lg cursor-pointer transition-colors ${
                  selectedWorkflow === workflow.id ? 'border-blue-500 bg-blue-50' : 'border-gray-200 hover:border-gray-300'
                }`}
                onClick={() => setSelectedWorkflow(workflow.id)}
              >
                <div className="flex items-center justify-between">
                  <div className="flex items-center space-x-3">
                    <span className="text-2xl">{getWorkflowTypeIcon(workflow.workflow_type)}</span>
                    <div>
                      <h3 className="font-semibold text-gray-900">{workflow.workflow_name}</h3>
                      <p className="text-sm text-gray-600">{workflow.workflow_type} • {workflow.trigger_event}</p>
                    </div>
                  </div>
                  <div className="text-right">
                    <span className={`inline-flex px-2 py-1 rounded-full text-xs font-medium ${
                      workflow.is_active ? 'text-green-600 bg-green-100' : 'text-gray-600 bg-gray-100'
                    }`}>
                      {workflow.status}
                    </span>
                    <p className="text-sm text-gray-600 mt-1">
                      {workflow.execution_count} ejecuciones
                    </p>
                  </div>
                </div>
                <div className="mt-2 flex justify-between text-sm text-gray-600">
                  <span>
                    {workflow.approval_levels} niveles de aprobación
                  </span>
                  <span>
                    Último: {workflow.last_execution_at ? new Date(workflow.last_execution_at).toLocaleDateString() : 'Nunca'}
                  </span>
                </div>
              </div>
            ))}
          </div>
        </div>

        {/* Execution History */}
        <div className="bg-white rounded-xl p-6 border border-gray-200 shadow-sm">
          <div className="flex items-center justify-between mb-4">
            <h2 className="text-xl font-bold text-gray-900">
              {selectedWorkflow ? 'Ejecuciones del Workflow' : 'Ejecuciones Recientes'}
            </h2>
            {selectedWorkflow && (
              <button
                onClick={() => setSelectedWorkflow('')}
                className="text-blue-600 hover:text-blue-800 text-sm font-medium"
              >
                Ver todas
              </button>
            )}
          </div>
          <div className="space-y-3 max-h-96 overflow-y-auto">
            {filteredExecutions.map((execution) => {
              const workflow = workflows.find(w => w.id === execution.workflow_id);
              return (
                <div key={execution.id} className="p-4 border border-gray-200 rounded-lg">
                  <div className="flex items-center justify-between mb-2">
                    <div>
                      <h4 className="font-medium text-gray-900">
                        {workflow?.workflow_name || 'Workflow Desconocido'}
                      </h4>
                      <p className="text-sm text-gray-600">
                        Paso {execution.current_step} de {execution.total_steps}
                      </p>
                    </div>
                    <span className={`inline-flex px-2 py-1 rounded-full text-xs font-medium ${getExecutionStatusColor(execution.execution_status)}`}>
                      {execution.execution_status}
                    </span>
                  </div>
                  <div className="flex justify-between text-sm text-gray-600">
                    <span>
                      Iniciado: {new Date(execution.started_at).toLocaleString()}
                    </span>
                    <span>
                      Duración: {execution.duration_ms ? `${execution.duration_ms}ms` : 'En proceso'}
                    </span>
                  </div>
                  {execution.execution_status === 'pending_approval' && (
                    <div className="mt-3 flex space-x-2">
                      <button className="bg-green-600 hover:bg-green-700 text-white px-3 py-1 rounded text-sm">
                        ✅ Aprobar
                      </button>
                      <button className="bg-red-600 hover:bg-red-700 text-white px-3 py-1 rounded text-sm">
                        ❌ Rechazar
                      </button>
                    </div>
                  )}
                </div>
              );
            })}
          </div>
        </div>
      </div>

      {/* Workflow Templates */}
      <div className="bg-white rounded-xl p-6 border border-gray-200 shadow-sm">
        <h2 className="text-xl font-bold text-gray-900 mb-4">Templates de Workflow</h2>
        <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
          <div className="p-4 border border-gray-200 rounded-lg">
            <div className="flex items-center space-x-2 mb-2">
              <span className="text-2xl">📦</span>
              <h3 className="font-semibold">Reorden Automático</h3>
            </div>
            <p className="text-sm text-gray-600 mb-3">
              Activa automáticamente compras cuando el stock está por debajo del mínimo.
            </p>
            <button className="text-blue-600 hover:text-blue-800 text-sm font-medium">
              Usar Template →
            </button>
          </div>

          <div className="p-4 border border-gray-200 rounded-lg">
            <div className="flex items-center space-x-2 mb-2">
              <span className="text-2xl">👤</span>
              <h3 className="font-semibold">Aprobación de Usuario</h3>
            </div>
            <p className="text-sm text-gray-600 mb-3">
              Requiere aprobación de supervisor para cambios críticos en inventario.
            </p>
            <button className="text-blue-600 hover:text-blue-800 text-sm font-medium">
              Usar Template →
            </button>
          </div>

          <div className="p-4 border border-gray-200 rounded-lg">
            <div className="flex items-center space-x-2 mb-2">
              <span className="text-2xl">📊</span>
              <h3 className="font-semibold">Reporte Periódico</h3>
            </div>
            <p className="text-sm text-gray-600 mb-3">
              Genera y envía reportes automáticos de inventario según programación.
            </p>
            <button className="text-blue-600 hover:text-blue-800 text-sm font-medium">
              Usar Template →
            </button>
          </div>
        </div>
      </div>

      {/* Performance Metrics */}
      <div className="bg-white rounded-xl p-6 border border-gray-200 shadow-sm">
        <h2 className="text-xl font-bold text-gray-900 mb-4">Métricas de Performance</h2>
        <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
          <div className="text-center">
            <div className="text-3xl font-bold text-green-600 mb-1">
              {Math.round((executions.filter(e => e.execution_status === 'success').length / Math.max(executions.length, 1)) * 100)}%
            </div>
            <p className="text-sm text-gray-600">Tasa de Éxito</p>
          </div>
          <div className="text-center">
            <div className="text-3xl font-bold text-blue-600 mb-1">
              {Math.round(executions.reduce((acc, e) => acc + (e.duration_ms || 0), 0) / Math.max(executions.length, 1))}ms
            </div>
            <p className="text-sm text-gray-600">Tiempo Promedio</p>
          </div>
          <div className="text-center">
            <div className="text-3xl font-bold text-purple-600 mb-1">
              {executions.length}
            </div>
            <p className="text-sm text-gray-600">Total Ejecuciones</p>
          </div>
        </div>
      </div>

      {/* Create Workflow Modal */}
      {showCreateModal && (
        <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50">
          <div className="bg-white rounded-xl p-6 max-w-md w-full mx-4">
            <h3 className="text-lg font-bold text-gray-900 mb-4">Crear Nuevo Workflow</h3>
            <p className="text-gray-600 mb-4">
              Esta funcionalidad estará disponible en la próxima versión. Por ahora usa los templates disponibles.
            </p>
            <div className="flex space-x-3">
              <button
                onClick={() => setShowCreateModal(false)}
                className="flex-1 bg-gray-200 hover:bg-gray-300 text-gray-800 px-4 py-2 rounded-lg font-medium"
              >
                Cancelar
              </button>
              <button
                onClick={() => setShowCreateModal(false)}
                className="flex-1 bg-blue-600 hover:bg-blue-700 text-white px-4 py-2 rounded-lg font-medium"
              >
                Cerrar
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};

export default WorkflowsPage;