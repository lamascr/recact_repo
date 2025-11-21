import React, { useState, useEffect } from 'react';
import { supabase } from '../lib/supabase';

interface AuditEntry {
  id: string;
  block_number: number;
  previous_hash: string;
  current_hash: string;
  timestamp: string;
  user_id: string;
  action: string;
  entity_type: string;
  entity_id: string;
  changes: any;
  ip_address: string;
  user_agent: string;
  session_id: string;
}

interface ComplianceReport {
  id: string;
  report_type: string;
  report_period_start: string;
  report_period_end: string;
  compliance_score: number;
  status: string;
  findings: any;
  recommendations: any;
  auditor_name: string;
  generated_by: string;
}

interface SecurityIncident {
  id: string;
  incident_type: string;
  severity: 'low' | 'medium' | 'high' | 'critical';
  status: string;
  user_id: string;
  ip_address: string;
  description: string;
  detected_at: string;
  resolved_at?: string;
}

const AuditPage: React.FC = () => {
  const [auditEntries, setAuditEntries] = useState<AuditEntry[]>([]);
  const [complianceReports, setComplianceReports] = useState<ComplianceReport[]>([]);
  const [securityIncidents, setSecurityIncidents] = useState<SecurityIncident[]>([]);
  const [activeTab, setActiveTab] = useState<'audit' | 'compliance' | 'security'>('audit');
  const [loading, setLoading] = useState(true);
  const [selectedDateRange, setSelectedDateRange] = useState('7d');

  useEffect(() => {
    loadAuditData();
  }, [selectedDateRange]);

  const loadAuditData = async () => {
    try {
      const dateFilter = new Date();
      switch (selectedDateRange) {
        case '1d':
          dateFilter.setDate(dateFilter.getDate() - 1);
          break;
        case '7d':
          dateFilter.setDate(dateFilter.getDate() - 7);
          break;
        case '30d':
          dateFilter.setDate(dateFilter.getDate() - 30);
          break;
        case '90d':
          dateFilter.setDate(dateFilter.getDate() - 90);
          break;
      }

      // Load blockchain audit logs
      const { data: auditData, error: auditError } = await supabase
        .from('audit_blockchain')
        .select('*')
        .gte('timestamp', dateFilter.toISOString())
        .order('block_number', { ascending: false })
        .limit(100);

      if (auditError) throw auditError;

      // Load compliance reports
      const { data: complianceData, error: complianceError } = await supabase
        .from('compliance_reports')
        .select('*')
        .order('created_at', { ascending: false })
        .limit(20);

      if (complianceError) throw complianceError;

      // Load security incidents
      const { data: securityData, error: securityError } = await supabase
        .from('security_incidents')
        .select('*')
        .gte('detected_at', dateFilter.toISOString())
        .order('detected_at', { ascending: false })
        .limit(50);

      if (securityError) throw securityError;

      setAuditEntries(auditData || []);
      setComplianceReports(complianceData || []);
      setSecurityIncidents(securityData || []);

    } catch (error) {
      console.error('Error loading audit data:', error);
    } finally {
      setLoading(false);
    }
  };

  const getSeverityColor = (severity: string) => {
    switch (severity) {
      case 'critical': return 'text-red-600 bg-red-100';
      case 'high': return 'text-orange-600 bg-orange-100';
      case 'medium': return 'text-yellow-600 bg-yellow-100';
      case 'low': return 'text-green-600 bg-green-100';
      default: return 'text-gray-600 bg-gray-100';
    }
  };

  const getStatusColor = (status: string) => {
    switch (status) {
      case 'compliant': return 'text-green-600 bg-green-100';
      case 'non_compliant': return 'text-red-600 bg-red-100';
      case 'partial': return 'text-yellow-600 bg-yellow-100';
      case 'in_progress': return 'text-blue-600 bg-blue-100';
      default: return 'text-gray-600 bg-gray-100';
    }
  };

  const verifyBlockchainIntegrity = async () => {
    try {
      // Call the blockchain audit logger edge function
      const { data, error } = await supabase.functions.invoke('blockchain-audit-logger', {
        body: { action: 'verify_chain' }
      });

      if (error) throw error;

      alert('Verificación de blockchain completada. Integridad verificada: ' + (data?.isValid ? 'Válida' : 'Comprometida'));
    } catch (error) {
      console.error('Error verifying blockchain:', error);
      alert('Error al verificar la integridad del blockchain');
    }
  };

  if (loading) {
    return (
      <div className="p-6">
        <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-blue-600 mx-auto"></div>
        <p className="text-center text-gray-600 mt-4">Cargando datos de auditoría...</p>
      </div>
    );
  }

  return (
    <div className="p-6 space-y-6">
      {/* Header */}
      <div className="bg-white rounded-xl p-6 border border-gray-200 shadow-sm">
        <div className="flex justify-between items-start">
          <div>
            <h1 className="text-3xl font-bold text-gray-900 mb-2">Auditoría Enterprise & Compliance</h1>
            <p className="text-gray-600">Sistema inmutable de auditoría blockchain con compliance automático</p>
          </div>
          <div className="flex space-x-2">
            <button
              onClick={verifyBlockchainIntegrity}
              className="bg-blue-600 hover:bg-blue-700 text-white px-4 py-2 rounded-lg font-medium flex items-center space-x-2"
            >
              <span>🔍</span>
              <span>Verificar Blockchain</span>
            </button>
          </div>
        </div>
      </div>

      {/* Summary Cards */}
      <div className="grid grid-cols-1 md:grid-cols-4 gap-6">
        <div className="bg-white rounded-xl p-6 border border-gray-200 shadow-sm">
          <div className="flex items-center justify-between">
            <div>
              <p className="text-sm font-medium text-gray-600">Bloques Blockchain</p>
              <p className="text-2xl font-bold text-blue-600">{auditEntries.length}</p>
            </div>
            <div className="w-12 h-12 bg-blue-100 rounded-lg flex items-center justify-center">
              <span className="text-2xl">⛓️</span>
            </div>
          </div>
        </div>

        <div className="bg-white rounded-xl p-6 border border-gray-200 shadow-sm">
          <div className="flex items-center justify-between">
            <div>
              <p className="text-sm font-medium text-gray-600">Reportes Compliance</p>
              <p className="text-2xl font-bold text-green-600">{complianceReports.length}</p>
            </div>
            <div className="w-12 h-12 bg-green-100 rounded-lg flex items-center justify-center">
              <span className="text-2xl">📋</span>
            </div>
          </div>
        </div>

        <div className="bg-white rounded-xl p-6 border border-gray-200 shadow-sm">
          <div className="flex items-center justify-between">
            <div>
              <p className="text-sm font-medium text-gray-600">Incidentes Seguridad</p>
              <p className="text-2xl font-bold text-red-600">{securityIncidents.length}</p>
            </div>
            <div className="w-12 h-12 bg-red-100 rounded-lg flex items-center justify-center">
              <span className="text-2xl">🛡️</span>
            </div>
          </div>
        </div>

        <div className="bg-white rounded-xl p-6 border border-gray-200 shadow-sm">
          <div className="flex items-center justify-between">
            <div>
              <p className="text-sm font-medium text-gray-600">Score Compliance</p>
              <p className="text-2xl font-bold text-purple-600">
                {Math.round(complianceReports.reduce((acc, r) => acc + (r.compliance_score || 0), 0) / Math.max(complianceReports.length, 1))}%
              </p>
            </div>
            <div className="w-12 h-12 bg-purple-100 rounded-lg flex items-center justify-center">
              <span className="text-2xl">📊</span>
            </div>
          </div>
        </div>
      </div>

      {/* Date Range Filter */}
      <div className="bg-white rounded-xl p-6 border border-gray-200 shadow-sm">
        <div className="flex items-center justify-between">
          <h2 className="text-xl font-bold text-gray-900">Filtro de Fecha</h2>
          <select
            value={selectedDateRange}
            onChange={(e) => setSelectedDateRange(e.target.value)}
            className="border border-gray-300 rounded-lg px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-blue-500"
          >
            <option value="1d">Último día</option>
            <option value="7d">Últimos 7 días</option>
            <option value="30d">Últimos 30 días</option>
            <option value="90d">Últimos 90 días</option>
          </select>
        </div>
      </div>

      {/* Tab Navigation */}
      <div className="bg-white rounded-xl border border-gray-200 shadow-sm">
        <div className="border-b border-gray-200">
          <nav className="flex space-x-8 px-6">
            {[
              { key: 'audit', label: 'Blockchain Audit', icon: '⛓️' },
              { key: 'compliance', label: 'Compliance Reports', icon: '📋' },
              { key: 'security', label: 'Security Incidents', icon: '🛡️' }
            ].map((tab) => (
              <button
                key={tab.key}
                onClick={() => setActiveTab(tab.key as any)}
                className={`flex items-center space-x-2 py-4 border-b-2 font-medium text-sm ${
                  activeTab === tab.key
                    ? 'border-blue-500 text-blue-600'
                    : 'border-transparent text-gray-500 hover:text-gray-700 hover:border-gray-300'
                }`}
              >
                <span>{tab.icon}</span>
                <span>{tab.label}</span>
              </button>
            ))}
          </nav>
        </div>

        <div className="p-6">
          {/* Blockchain Audit Tab */}
          {activeTab === 'audit' && (
            <div className="space-y-4">
              <h3 className="text-lg font-semibold text-gray-900">Registro Inmutable de Auditoría</h3>
              <div className="max-h-96 overflow-y-auto space-y-3">
                {auditEntries.map((entry) => (
                  <div key={entry.id} className="p-4 border border-gray-200 rounded-lg">
                    <div className="flex items-center justify-between mb-2">
                      <div className="flex items-center space-x-2">
                        <span className="bg-blue-100 text-blue-800 px-2 py-1 rounded-full text-xs font-medium">
                          Bloque #{entry.block_number}
                        </span>
                        <span className="font-medium text-gray-900">{entry.action}</span>
                        <span className="text-gray-600">en {entry.entity_type}</span>
                      </div>
                      <span className="text-xs text-gray-500">
                        {new Date(entry.timestamp).toLocaleString()}
                      </span>
                    </div>
                    <div className="grid grid-cols-1 md:grid-cols-2 gap-4 text-sm">
                      <div>
                        <span className="text-gray-600">Hash Anterior:</span>
                        <p className="font-mono text-xs text-gray-800 break-all">{entry.previous_hash || 'Genesis'}</p>
                      </div>
                      <div>
                        <span className="text-gray-600">Hash Actual:</span>
                        <p className="font-mono text-xs text-gray-800 break-all">{entry.current_hash}</p>
                      </div>
                    </div>
                    {entry.changes && (
                      <div className="mt-2 text-sm">
                        <span className="text-gray-600">Cambios:</span>
                        <pre className="bg-gray-100 p-2 rounded text-xs mt-1 overflow-x-auto">
                          {JSON.stringify(entry.changes, null, 2)}
                        </pre>
                      </div>
                    )}
                    <div className="flex items-center space-x-4 mt-2 text-xs text-gray-500">
                      <span>IP: {entry.ip_address}</span>
                      <span>User: {entry.user_id?.slice(0, 8)}...</span>
                    </div>
                  </div>
                ))}
              </div>
            </div>
          )}

          {/* Compliance Reports Tab */}
          {activeTab === 'compliance' && (
            <div className="space-y-4">
              <div className="flex justify-between items-center">
                <h3 className="text-lg font-semibold text-gray-900">Reportes de Compliance</h3>
                <button className="bg-blue-600 hover:bg-blue-700 text-white px-4 py-2 rounded-lg text-sm font-medium">
                  Generar Reporte
                </button>
              </div>
              <div className="space-y-3 max-h-96 overflow-y-auto">
                {complianceReports.map((report) => (
                  <div key={report.id} className="p-4 border border-gray-200 rounded-lg">
                    <div className="flex items-center justify-between mb-2">
                      <div>
                        <h4 className="font-medium text-gray-900">{report.report_type.toUpperCase()}</h4>
                        <p className="text-sm text-gray-600">
                          {new Date(report.report_period_start).toLocaleDateString()} - {new Date(report.report_period_end).toLocaleDateString()}
                        </p>
                      </div>
                      <div className="text-right">
                        <span className={`inline-flex px-2 py-1 rounded-full text-xs font-medium ${getStatusColor(report.status)}`}>
                          {report.status}
                        </span>
                        <p className="text-sm font-bold text-gray-900 mt-1">
                          Score: {Math.round(report.compliance_score || 0)}%
                        </p>
                      </div>
                    </div>
                    <div className="text-sm text-gray-600">
                      <p>Auditor: {report.auditor_name}</p>
                      <p>Generado: {new Date(report.created_at).toLocaleString()}</p>
                    </div>
                    {report.findings && (
                      <div className="mt-2">
                        <span className="text-sm font-medium text-gray-900">Hallazgos:</span>
                        <p className="text-sm text-gray-600 mt-1">
                          {Array.isArray(report.findings) ? report.findings.length : 0} hallazgos detectados
                        </p>
                      </div>
                    )}
                  </div>
                ))}
              </div>
            </div>
          )}

          {/* Security Incidents Tab */}
          {activeTab === 'security' && (
            <div className="space-y-4">
              <h3 className="text-lg font-semibold text-gray-900">Incidentes de Seguridad</h3>
              <div className="space-y-3 max-h-96 overflow-y-auto">
                {securityIncidents.map((incident) => (
                  <div key={incident.id} className="p-4 border border-gray-200 rounded-lg">
                    <div className="flex items-center justify-between mb-2">
                      <div>
                        <h4 className="font-medium text-gray-900">{incident.incident_type.replace('_', ' ').toUpperCase()}</h4>
                        <p className="text-sm text-gray-600">{incident.description}</p>
                      </div>
                      <div className="text-right">
                        <span className={`inline-flex px-2 py-1 rounded-full text-xs font-medium ${getSeverityColor(incident.severity)}`}>
                          {incident.severity}
                        </span>
                        <p className="text-xs text-gray-500 mt-1">
                          {new Date(incident.detected_at).toLocaleString()}
                        </p>
                      </div>
                    </div>
                    <div className="flex items-center justify-between text-sm text-gray-600">
                      <span>IP: {incident.ip_address}</span>
                      <span>Status: {incident.status}</span>
                      {incident.resolved_at && (
                        <span>Resuelto: {new Date(incident.resolved_at).toLocaleDateString()}</span>
                      )}
                    </div>
                  </div>
                ))}
              </div>
            </div>
          )}
        </div>
      </div>

      {/* Blockchain Verification Info */}
      <div className="bg-white rounded-xl p-6 border border-gray-200 shadow-sm">
        <h3 className="text-lg font-semibold text-gray-900 mb-4">Información de Blockchain</h3>
        <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
          <div className="text-center">
            <div className="text-2xl font-bold text-green-600 mb-1">SHA-256</div>
            <p className="text-sm text-gray-600">Algoritmo de Hash</p>
          </div>
          <div className="text-center">
            <div className="text-2xl font-bold text-blue-600 mb-1">Immutable</div>
            <p className="text-sm text-gray-600">Registro Inmutable</p>
          </div>
          <div className="text-center">
            <div className="text-2xl font-bold text-purple-600 mb-1">
              {auditEntries.length > 0 ? 'Verificado' : 'Genesis'}
            </div>
            <p className="text-sm text-gray-600">Estado de Cadena</p>
          </div>
        </div>
      </div>
    </div>
  );
};

export default AuditPage;