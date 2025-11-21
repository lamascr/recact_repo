import React, { useState, useEffect } from 'react';
import { createClient } from '@supabase/supabase-js';

const supabaseUrl = 'https://acrbnuaggpldadqbrlzm.supabase.co';
const supabaseAnonKey = 'eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6ImFjcmJudWFnZ3BsZGFkcWJybHptIiwicm9sZSI6ImFub24iLCJpYXQiOjE3NjIxMDg2MzYsImV4cCI6MjA3NzY4NDYzNn0.-M1LUOAiDw-w52-PPewO1Mwd95Jgx0w3QVMNLAv__L4';

const supabase = createClient(supabaseUrl, supabaseAnonKey);

interface DashboardMetrics {
  overallScore: number;
  frameworkScores: {
    gdpr: number;
    ccpa: number;
    lgpd: number;
    pipeda: number;
  };
  activeDataSubjects: number;
  pendingRequests: number;
  overdueRequests: number;
  riskExposure: string;
  lastAssessment: string;
  nextAssessment: string;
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
  created_at: string;
}

interface ComplianceReport {
  id: string;
  report_type: string;
  region: string;
  date_from: string;
  date_to: string;
  status: string;
  generated_at: string;
}

interface DataSubjectRequest {
  id: string;
  request_type: string;
  status: string;
  created_at: string;
  due_date: string;
}

interface AuditLog {
  id: string;
  action: string;
  resource: string;
  user_id: string;
  created_at: string;
}

const ComplianceDashboard: React.FC = () => {
  const [metrics, setMetrics] = useState<DashboardMetrics | null>(null);
  const [reports, setReports] = useState<ComplianceReport[]>([]);
  const [requests, setRequests] = useState<DataSubjectRequest[]>([]);
  const [auditLogs, setAuditLogs] = useState<AuditLog[]>([]);
  const [loading, setLoading] = useState(true);
  const [selectedRegion, setSelectedRegion] = useState<string>('all');

  useEffect(() => {
    loadDashboardData();
  }, [selectedRegion]);

  const loadDashboardData = async () => {
    try {
      setLoading(true);
      
      // Load dashboard metrics
      const metricsResponse = await supabase.functions.invoke('compliance-dashboard', {
        body: { region: selectedRegion }
      });
      
      if (metricsResponse.data) {
        setMetrics(metricsResponse.data);
      }

      // Load compliance reports
      const reportsResponse = await supabase.functions.invoke('compliance-reporting', {
        body: { action: 'list_reports', region: selectedRegion }
      });
      
      if (reportsResponse.data?.reports) {
        setReports(reportsResponse.data.reports);
      }

      // Load data subject requests
      const requestsResponse = await supabase.functions.invoke('data-subject-rights-manager', {
        body: { action: 'list_requests', status: 'pending' }
      });
      
      if (requestsResponse.data?.requests) {
        setRequests(requestsResponse.data.requests);
      }

      // Load recent audit logs
      const auditResponse = await supabase.functions.invoke('audit-trail-manager', {
        body: { action: 'get_recent_logs', limit: 20 }
      });
      
      if (auditResponse.data?.logs) {
        setAuditLogs(auditResponse.data.logs);
      }
      
    } catch (error) {
      console.error('Error loading dashboard data:', error);
    } finally {
      setLoading(false);
    }
  };

  const generateComplianceReport = async () => {
    try {
      const reportData = {
        report_type: 'comprehensive',
        frameworks: ['gdpr', 'ccpa', 'lgpd', 'pipeda'],
        region: selectedRegion,
        date_from: new Date(Date.now() - 30 * 24 * 60 * 60 * 1000).toISOString(),
        date_to: new Date().toISOString()
      };

      const response = await supabase.functions.invoke('compliance-reporting', {
        body: reportData
      });

      if (response.data) {
        alert('Reporte de compliance generado exitosamente');
        loadDashboardData(); // Refresh data
      }
    } catch (error) {
      console.error('Error generating report:', error);
      alert('Error al generar el reporte');
    }
  };

  const conductPIA = async () => {
    try {
      const piaData = {
        scope: 'new_processing',
        risk_level: 'medium',
        data_types: ['personal_data', 'sensitive_data'],
        processing_purposes: ['service_delivery', 'marketing'],
        data_subjects: ['customers', 'employees']
      };

      const response = await supabase.functions.invoke('privacy-impact-assessment', {
        body: piaData
      });

      if (response.data) {
        alert('Evaluación de Impacto de Privacidad completada');
      }
    } catch (error) {
      console.error('Error conducting PIA:', error);
      alert('Error al realizar la evaluación');
    }
  };

  const archiveExpiredData = async () => {
    try {
      const response = await supabase.functions.invoke('data-retention-manager', {
        body: { action: 'archive_expired_data' }
      });

      if (response.data) {
        alert('Archivado de datos expirados completado');
        loadDashboardData();
      }
    } catch (error) {
      console.error('Error archiving data:', error);
      alert('Error al archivar datos');
    }
  };

  if (loading) {
    return (
      <div className="flex items-center justify-center min-h-screen">
        <div className="animate-spin rounded-full h-32 w-32 border-b-2 border-blue-600"></div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-gray-50 p-6">
      <div className="max-w-7xl mx-auto">
        {/* Header */}
        <div className="mb-8">
          <h1 className="text-3xl font-bold text-gray-900 mb-2">Dashboard de Compliance Regional</h1>
          <div className="flex items-center space-x-4">
            <select
              value={selectedRegion}
              onChange={(e) => setSelectedRegion(e.target.value)}
              className="px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent"
            >
              <option value="all">Todas las Regiones</option>
              <option value="europe">Europa (GDPR)</option>
              <option value="california">California (CCPA)</option>
              <option value="brazil">Brasil (LGPD)</option>
              <option value="canada">Canadá (PIPEDA)</option>
            </select>
          </div>
        </div>

        {/* Overall Score */}
        {metrics && (
          <div className="bg-white rounded-lg shadow-md p-6 mb-8">
            <h2 className="text-xl font-semibold mb-4">Puntuación General de Compliance</h2>
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6">
              <div className="text-center">
                <div className={`text-4xl font-bold ${metrics.overallScore >= 80 ? 'text-green-600' : metrics.overallScore >= 60 ? 'text-yellow-600' : 'text-red-600'}`}>
                  {metrics.overallScore}%
                </div>
                <div className="text-sm text-gray-600">Score General</div>
              </div>
              
              <div className="text-center">
                <div className="text-2xl font-bold text-blue-600">{metrics.frameworkScores.gdpr}%</div>
                <div className="text-sm text-gray-600">GDPR (Europa)</div>
              </div>
              
              <div className="text-center">
                <div className="text-2xl font-bold text-blue-600">{metrics.frameworkScores.ccpa}%</div>
                <div className="text-sm text-gray-600">CCPA (California)</div>
              </div>
              
              <div className="text-center">
                <div className="text-2xl font-bold text-blue-600">{metrics.frameworkScores.lgpd}%</div>
                <div className="text-sm text-gray-600">LGPD (Brasil)</div>
              </div>
            </div>
            
            <div className="mt-4 flex items-center">
              <span className="text-sm text-gray-600 mr-2">Tendencia:</span>
              <span className={`px-3 py-1 rounded-full text-sm font-medium ${
                metrics.trend === 'improving' ? 'bg-green-100 text-green-800' :
                metrics.trend === 'stable' ? 'bg-yellow-100 text-yellow-800' :
                'bg-red-100 text-red-800'
              }`}>
                {metrics.trend === 'improving' ? 'Mejorando' : 
                 metrics.trend === 'stable' ? 'Estable' : 'Deteriorando'}
              </span>
            </div>
          </div>
        )}

        {/* Quick Stats */}
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6 mb-8">
          <div className="bg-white rounded-lg shadow-md p-6">
            <h3 className="text-lg font-semibold text-gray-900 mb-2">Sujetos de Datos Activos</h3>
            <div className="text-3xl font-bold text-blue-600">{metrics?.activeDataSubjects || 0}</div>
          </div>
          
          <div className="bg-white rounded-lg shadow-md p-6">
            <h3 className="text-lg font-semibold text-gray-900 mb-2">Solicitudes Pendientes</h3>
            <div className="text-3xl font-bold text-yellow-600">{metrics?.pendingRequests || 0}</div>
          </div>
          
          <div className="bg-white rounded-lg shadow-md p-6">
            <h3 className="text-lg font-semibold text-gray-900 mb-2">Solicitudes Vencidas</h3>
            <div className="text-3xl font-bold text-red-600">{metrics?.overdueRequests || 0}</div>
          </div>
          
          <div className="bg-white rounded-lg shadow-md p-6">
            <h3 className="text-lg font-semibold text-gray-900 mb-2">Exposición al Riesgo</h3>
            <div className={`text-3xl font-bold ${
              metrics?.riskExposure === 'low' ? 'text-green-600' :
              metrics?.riskExposure === 'medium' ? 'text-yellow-600' :
              'text-red-600'
            }`}>
              {metrics?.riskExposure || 'low'}
            </div>
          </div>
        </div>

        {/* Action Buttons */}
        <div className="bg-white rounded-lg shadow-md p-6 mb-8">
          <h2 className="text-xl font-semibold mb-4">Acciones Rápidas</h2>
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
            <button
              onClick={generateComplianceReport}
              className="px-6 py-3 bg-blue-600 text-white rounded-lg hover:bg-blue-700 transition-colors"
            >
              Generar Reporte de Compliance
            </button>
            
            <button
              onClick={conductPIA}
              className="px-6 py-3 bg-green-600 text-white rounded-lg hover:bg-green-700 transition-colors"
            >
              Realizar Evaluación de Impacto (PIA)
            </button>
            
            <button
              onClick={archiveExpiredData}
              className="px-6 py-3 bg-purple-600 text-white rounded-lg hover:bg-purple-700 transition-colors"
            >
              Archivar Datos Expirados
            </button>
          </div>
        </div>

        {/* Alerts */}
        {metrics?.alerts && metrics.alerts.length > 0 && (
          <div className="bg-white rounded-lg shadow-md p-6 mb-8">
            <h2 className="text-xl font-semibold mb-4">Alertas de Compliance</h2>
            <div className="space-y-4">
              {metrics.alerts.map((alert) => (
                <div
                  key={alert.id}
                  className={`p-4 rounded-lg border-l-4 ${
                    alert.severity === 'critical' ? 'border-red-500 bg-red-50' :
                    alert.severity === 'high' ? 'border-orange-500 bg-orange-50' :
                    alert.severity === 'medium' ? 'border-yellow-500 bg-yellow-50' :
                    'border-blue-500 bg-blue-50'
                  }`}
                >
                  <div className="flex items-center justify-between">
                    <div>
                      <h3 className="font-semibold text-gray-900">{alert.type}</h3>
                      <p className="text-gray-700">{alert.message}</p>
                    </div>
                    <span className={`px-2 py-1 rounded-full text-xs font-medium ${
                      alert.severity === 'critical' ? 'bg-red-200 text-red-800' :
                      alert.severity === 'high' ? 'bg-orange-200 text-orange-800' :
                      alert.severity === 'medium' ? 'bg-yellow-200 text-yellow-800' :
                      'bg-blue-200 text-blue-800'
                    }`}>
                      {alert.severity}
                    </span>
                  </div>
                </div>
              ))}
            </div>
          </div>
        )}

        {/* Reports Table */}
        <div className="bg-white rounded-lg shadow-md p-6 mb-8">
          <h2 className="text-xl font-semibold mb-4">Reportes de Compliance</h2>
          <div className="overflow-x-auto">
            <table className="min-w-full table-auto">
              <thead className="bg-gray-50">
                <tr>
                  <th className="px-4 py-2 text-left">Tipo</th>
                  <th className="px-4 py-2 text-left">Región</th>
                  <th className="px-4 py-2 text-left">Estado</th>
                  <th className="px-4 py-2 text-left">Fecha Generación</th>
                </tr>
              </thead>
              <tbody>
                {reports.map((report) => (
                  <tr key={report.id} className="border-b">
                    <td className="px-4 py-2">{report.report_type}</td>
                    <td className="px-4 py-2">{report.region}</td>
                    <td className="px-4 py-2">
                      <span className={`px-2 py-1 rounded-full text-xs ${
                        report.status === 'completed' ? 'bg-green-100 text-green-800' :
                        report.status === 'pending' ? 'bg-yellow-100 text-yellow-800' :
                        'bg-gray-100 text-gray-800'
                      }`}>
                        {report.status}
                      </span>
                    </td>
                    <td className="px-4 py-2">{new Date(report.generated_at).toLocaleDateString()}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>

        {/* Data Subject Requests */}
        <div className="bg-white rounded-lg shadow-md p-6 mb-8">
          <h2 className="text-xl font-semibold mb-4">Solicitudes de Sujetos de Datos</h2>
          <div className="overflow-x-auto">
            <table className="min-w-full table-auto">
              <thead className="bg-gray-50">
                <tr>
                  <th className="px-4 py-2 text-left">ID</th>
                  <th className="px-4 py-2 text-left">Tipo</th>
                  <th className="px-4 py-2 text-left">Estado</th>
                  <th className="px-4 py-2 text-left">Fecha Límite</th>
                </tr>
              </thead>
              <tbody>
                {requests.map((request) => (
                  <tr key={request.id} className="border-b">
                    <td className="px-4 py-2">{request.id}</td>
                    <td className="px-4 py-2">{request.request_type}</td>
                    <td className="px-4 py-2">
                      <span className={`px-2 py-1 rounded-full text-xs ${
                        request.status === 'pending' ? 'bg-yellow-100 text-yellow-800' :
                        request.status === 'completed' ? 'bg-green-100 text-green-800' :
                        'bg-red-100 text-red-800'
                      }`}>
                        {request.status}
                      </span>
                    </td>
                    <td className="px-4 py-2">{new Date(request.due_date).toLocaleDateString()}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>

        {/* Recent Audit Logs */}
        <div className="bg-white rounded-lg shadow-md p-6">
          <h2 className="text-xl font-semibold mb-4">Logs de Auditoría Recientes</h2>
          <div className="space-y-4">
            {auditLogs.map((log) => (
              <div key={log.id} className="flex items-center justify-between p-4 bg-gray-50 rounded-lg">
                <div>
                  <div className="font-medium text-gray-900">{log.action}</div>
                  <div className="text-sm text-gray-600">
                    Recurso: {log.resource} | Usuario: {log.user_id}
                  </div>
                </div>
                <div className="text-sm text-gray-500">
                  {new Date(log.created_at).toLocaleString()}
                </div>
              </div>
            ))}
          </div>
        </div>
      </div>
    </div>
  );
};

export default ComplianceDashboard;