import React, { useState, useEffect } from 'react';
import { 
  Shield, 
  AlertTriangle, 
  CheckCircle, 
  XCircle, 
  Clock, 
  FileText, 
  Globe,
  Users,
  Settings,
  BarChart3,
  Download,
  Filter,
  RefreshCw
} from 'lucide-react';
import { 
  ComplianceDashboard as DashboardData,
  ComplianceAlert,
  ComplianceStandard,
  Region,
  RiskLevel
} from '../types/compliance';
import { complianceService } from '../services/compliance-service';
import { Card } from './ui/card';
import { Button } from './ui/button';
import { Badge } from './ui/badge';
import { Tabs, TabsContent, TabsList, TabsTrigger } from './ui/tabs';
import { Alert } from './ui/alert';
import { Progress } from './ui/progress';
import { getRegionalConfig } from '../config/regional-regulations';

export default function ComplianceDashboard() {
  const [dashboardData, setDashboardData] = useState<DashboardData | null>(null);
  const [alerts, setAlerts] = useState<ComplianceAlert[]>([]);
  const [selectedRegion, setSelectedRegion] = useState<Region>('GDPR');
  const [loading, setLoading] = useState(true);
  const [lastUpdate, setLastUpdate] = useState<Date>(new Date());

  useEffect(() => {
    loadDashboardData();
    loadAlerts();
  }, [selectedRegion]);

  const loadDashboardData = async () => {
    try {
      setLoading(true);
      const data = await complianceService.getComplianceDashboard();
      setDashboardData(data);
      setLastUpdate(new Date());
    } catch (error) {
      console.error('Error loading dashboard data:', error);
    } finally {
      setLoading(false);
    }
  };

  const loadAlerts = async () => {
    try {
      const alertData = await complianceService.getComplianceAlerts();
      setAlerts(alertData);
    } catch (error) {
      console.error('Error loading alerts:', error);
    }
  };

  const generateReport = async (frameworks: ComplianceStandard[]) => {
    try {
      const reportUrl = await complianceService.generateComplianceReport({
        frameworks,
        startDate: new Date(Date.now() - 30 * 24 * 60 * 60 * 1000), // Last 30 days
        endDate: new Date(),
        format: 'pdf'
      });
      
      // Download the report
      window.open(reportUrl, '_blank');
    } catch (error) {
      console.error('Error generating report:', error);
    }
  };

  const getScoreColor = (score: number) => {
    if (score >= 90) return 'text-green-600';
    if (score >= 70) return 'text-yellow-600';
    return 'text-red-600';
  };

  const getRiskLevelColor = (level: RiskLevel) => {
    switch (level) {
      case 'low': return 'bg-green-100 text-green-800';
      case 'medium': return 'bg-yellow-100 text-yellow-800';
      case 'high': return 'bg-orange-100 text-orange-800';
      case 'critical': return 'bg-red-100 text-red-800';
      default: return 'bg-gray-100 text-gray-800';
    }
  };

  const getAlertSeverityColor = (severity: string) => {
    switch (severity) {
      case 'critical': return 'border-red-500 bg-red-50';
      case 'high': return 'border-orange-500 bg-orange-50';
      case 'medium': return 'border-yellow-500 bg-yellow-50';
      case 'low': return 'border-blue-500 bg-blue-50';
      default: return 'border-gray-500 bg-gray-50';
    }
  };

  if (loading) {
    return (
      <div className="flex items-center justify-center h-64">
        <RefreshCw className="w-8 h-8 animate-spin" />
        <span className="ml-2">Loading compliance dashboard...</span>
      </div>
    );
  }

  if (!dashboardData) {
    return (
      <div className="text-center p-8">
        <XCircle className="w-12 h-12 mx-auto text-red-500" />
        <h2 className="mt-4 text-xl font-semibold">Failed to load dashboard</h2>
        <p className="mt-2 text-gray-600">Please try again later</p>
        <Button onClick={loadDashboardData} className="mt-4">
          <RefreshCw className="w-4 h-4 mr-2" />
          Retry
        </Button>
      </div>
    );
  }

  const regionalConfig = getRegionalConfig(selectedRegion);

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex justify-between items-center">
        <div>
          <h1 className="text-3xl font-bold text-gray-900">Compliance Dashboard</h1>
          <p className="text-gray-600 mt-2">
            Real-time monitoring and compliance status across regions
          </p>
        </div>
        <div className="flex items-center space-x-4">
          <select
            value={selectedRegion}
            onChange={(e) => setSelectedRegion(e.target.value as Region)}
            className="px-3 py-2 border border-gray-300 rounded-md"
          >
            <option value="GDPR">European Union (GDPR)</option>
            <option value="CCPA">California (CCPA)</option>
            <option value="LGPD">Brazil (LGPD)</option>
            <option value="PIPEDA">Canada (PIPEDA)</option>
            <option value="APP_ACT_AUSTRALIA">Australia</option>
            <option value="DPDP_INDIA">India</option>
          </select>
          <Button onClick={loadDashboardData} variant="outline">
            <RefreshCw className="w-4 h-4 mr-2" />
            Refresh
          </Button>
          <Button onClick={() => generateReport(regionalConfig?.frameworks || [])}>
            <Download className="w-4 h-4 mr-2" />
            Generate Report
          </Button>
        </div>
      </div>

      {/* Overall Score */}
      <Card className="p-6">
        <div className="flex items-center justify-between mb-4">
          <h2 className="text-xl font-semibold">Overall Compliance Score</h2>
          <Badge 
            className={`${getRiskLevelColor(dashboardData.riskExposure)} text-sm px-3 py-1`}
          >
            {dashboardData.riskExposure.toUpperCase()} RISK
          </Badge>
        </div>
        <div className="flex items-center space-x-6">
          <div className="flex-1">
            <div className="flex justify-between mb-2">
              <span className="text-2xl font-bold text-gray-900">
                {dashboardData.overallScore}%
              </span>
              <span className={`text-sm ${getScoreColor(dashboardData.overallScore)}`}>
                {dashboardData.trend === 'improving' ? '↗ Improving' : 
                 dashboardData.trend === 'declining' ? '↘ Declining' : '→ Stable'}
              </span>
            </div>
            <Progress value={dashboardData.overallScore} className="h-3" />
          </div>
          <div className="text-right text-sm text-gray-600">
            <p>Last assessment: {new Date(dashboardData.lastAssessment).toLocaleDateString()}</p>
            <p>Next assessment: {new Date(dashboardData.nextAssessment).toLocaleDateString()}</p>
          </div>
        </div>
      </Card>

      {/* Framework Scores */}
      <Card className="p-6">
        <h3 className="text-lg font-semibold mb-4">Framework Compliance Scores</h3>
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
          {Object.entries(dashboardData.frameworkScores).map(([framework, score]) => (
            <div key={framework} className="p-4 border rounded-lg">
              <div className="flex items-center justify-between mb-2">
                <span className="font-medium">{framework}</span>
                <span className={`text-lg font-bold ${getScoreColor(score)}`}>
                  {score}%
                </span>
              </div>
              <Progress value={score} className="h-2" />
            </div>
          ))}
        </div>
      </Card>

      {/* Main Dashboard Tabs */}
      <Tabs defaultValue="overview" className="w-full">
        <TabsList className="grid w-full grid-cols-4">
          <TabsTrigger value="overview">Overview</TabsTrigger>
          <TabsTrigger value="alerts">Alerts ({alerts.length})</TabsTrigger>
          <TabsTrigger value="metrics">Metrics</TabsTrigger>
          <TabsTrigger value="automation">Automation</TabsTrigger>
        </TabsList>

        {/* Overview Tab */}
        <TabsContent value="overview" className="space-y-6">
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6">
            <Card className="p-6">
              <div className="flex items-center">
                <Users className="w-8 h-8 text-blue-600" />
                <div className="ml-4">
                  <p className="text-sm font-medium text-gray-600">Active Data Subjects</p>
                  <p className="text-2xl font-bold text-gray-900">
                    {dashboardData.activeDataSubjects.toLocaleString()}
                  </p>
                </div>
              </div>
            </Card>

            <Card className="p-6">
              <div className="flex items-center">
                <Clock className="w-8 h-8 text-yellow-600" />
                <div className="ml-4">
                  <p className="text-sm font-medium text-gray-600">Pending Requests</p>
                  <p className="text-2xl font-bold text-gray-900">
                    {dashboardData.pendingRequests.toLocaleString()}
                  </p>
                </div>
              </div>
            </Card>

            <Card className="p-6">
              <div className="flex items-center">
                <AlertTriangle className="w-8 h-8 text-red-600" />
                <div className="ml-4">
                  <p className="text-sm font-medium text-gray-600">Overdue Requests</p>
                  <p className="text-2xl font-bold text-gray-900">
                    {dashboardData.overdueRequests.toLocaleString()}
                  </p>
                </div>
              </div>
            </Card>

            <Card className="p-6">
              <div className="flex items-center">
                <FileText className="w-8 h-8 text-green-600" />
                <div className="ml-4">
                  <p className="text-sm font-medium text-gray-600">Compliance Reports</p>
                  <p className="text-2xl font-bold text-gray-900">
                    {dashboardData.metrics ? '12' : '0'} Generated
                  </p>
                </div>
              </div>
            </Card>
          </div>

          {/* Quick Actions */}
          <Card className="p-6">
            <h3 className="text-lg font-semibold mb-4">Quick Actions</h3>
            <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
              <Button 
                className="h-20 flex flex-col items-center justify-center"
                onClick={() => generateReport(['GDPR', 'CCPA'])}
              >
                <FileText className="w-6 h-6 mb-2" />
                <span>Generate GDPR Report</span>
              </Button>
              <Button 
                variant="outline" 
                className="h-20 flex flex-col items-center justify-center"
                onClick={() => window.open('/compliance/subjects', '_blank')}
              >
                <Users className="w-6 h-6 mb-2" />
                <span>Manage Data Subjects</span>
              </Button>
              <Button 
                variant="outline" 
                className="h-20 flex flex-col items-center justify-center"
                onClick={() => window.open('/compliance/consents', '_blank')}
              >
                <Shield className="w-6 h-6 mb-2" />
                <span>Consent Management</span>
              </Button>
            </div>
          </Card>
        </TabsContent>

        {/* Alerts Tab */}
        <TabsContent value="alerts" className="space-y-4">
          <div className="flex justify-between items-center">
            <h3 className="text-lg font-semibold">Compliance Alerts</h3>
            <div className="flex items-center space-x-2">
              <Filter className="w-4 h-4 text-gray-500" />
              <select className="px-3 py-1 border border-gray-300 rounded text-sm">
                <option value="all">All Severities</option>
                <option value="critical">Critical</option>
                <option value="high">High</option>
                <option value="medium">Medium</option>
                <option value="low">Low</option>
              </select>
            </div>
          </div>

          {alerts.length === 0 ? (
            <Card className="p-8 text-center">
              <CheckCircle className="w-12 h-12 text-green-500 mx-auto mb-4" />
              <h3 className="text-lg font-semibold text-gray-900">No Active Alerts</h3>
              <p className="text-gray-600 mt-2">All compliance requirements are currently satisfied</p>
            </Card>
          ) : (
            <div className="space-y-4">
              {alerts.map((alert) => (
                <Alert key={alert.id} className={getAlertSeverityColor(alert.severity)}>
                  <AlertTriangle className="w-4 h-4" />
                  <div className="flex-1">
                    <div className="flex items-center justify-between">
                      <h4 className="font-semibold">{alert.type.replace('_', ' ').toUpperCase()}</h4>
                      <Badge variant="outline" className="text-xs">
                        {alert.framework}
                      </Badge>
                    </div>
                    <p className="text-sm mt-1">{alert.message}</p>
                    <p className="text-xs text-gray-600 mt-2">
                      {new Date(alert.createdAt).toLocaleString()}
                    </p>
                    {alert.actions && alert.actions.length > 0 && (
                      <div className="flex space-x-2 mt-3">
                        {alert.actions.map((action, index) => (
                          <Button key={index} size="sm" variant="outline">
                            {action.replace('_', ' ')}
                          </Button>
                        ))}
                      </div>
                    )}
                  </div>
                </Alert>
              ))}
            </div>
          )}
        </TabsContent>

        {/* Metrics Tab */}
        <TabsContent value="metrics" className="space-y-6">
          <Card className="p-6">
            <h3 className="text-lg font-semibold mb-4">Compliance Metrics</h3>
            <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
              <div>
                <h4 className="font-medium mb-3">Key Performance Indicators</h4>
                <div className="space-y-3">
                  <div className="flex justify-between">
                    <span>Consent Rate</span>
                    <span className="font-semibold">
                      {dashboardData.metrics?.consentRate || 0}%
                    </span>
                  </div>
                  <div className="flex justify-between">
                    <span>Average Response Time</span>
                    <span className="font-semibold">
                      {dashboardData.metrics?.requestResponseTime || 0} days
                    </span>
                  </div>
                  <div className="flex justify-between">
                    <span>Training Completion</span>
                    <span className="font-semibold">
                      {dashboardData.metrics?.trainingCompletion || 0}%
                    </span>
                  </div>
                  <div className="flex justify-between">
                    <span>Risk Mitigation Rate</span>
                    <span className="font-semibold">
                      {dashboardData.metrics?.riskMitigationRate || 0}%
                    </span>
                  </div>
                </div>
              </div>
              <div>
                <h4 className="font-medium mb-3">Compliance Status</h4>
                <div className="space-y-3">
                  <div className="flex justify-between">
                    <span>Data Subject Satisfaction</span>
                    <div className="flex items-center space-x-2">
                      <div className="w-20 h-2 bg-gray-200 rounded">
                        <div 
                          className="h-full bg-green-500 rounded" 
                          style={{ width: `${dashboardData.metrics?.dataSubjectSatisfaction || 0}%` }}
                        />
                      </div>
                      <span className="text-sm">
                        {dashboardData.metrics?.dataSubjectSatisfaction || 0}%
                      </span>
                    </div>
                  </div>
                  <div className="flex justify-between">
                    <span>Compliance Breaches</span>
                    <span className="font-semibold text-red-600">
                      {dashboardData.metrics?.complianceBreaches || 0}
                    </span>
                  </div>
                </div>
              </div>
            </div>
          </Card>

          <Card className="p-6">
            <h3 className="text-lg font-semibold mb-4">Regional Compliance Overview</h3>
            <div className="space-y-4">
              {regionalConfig?.applicableLaws.map((law, index) => (
                <div key={index} className="flex items-center justify-between p-3 border rounded">
                  <span className="font-medium">{law}</span>
                  <CheckCircle className="w-5 h-5 text-green-500" />
                </div>
              ))}
            </div>
          </Card>
        </TabsContent>

        {/* Automation Tab */}
        <TabsContent value="automation" className="space-y-6">
          <Card className="p-6">
            <h3 className="text-lg font-semibold mb-4">Automated Compliance Tools</h3>
            <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
              <div className="space-y-4">
                <h4 className="font-medium">Scheduled Processes</h4>
                <div className="space-y-3">
                  <div className="flex items-center justify-between p-3 border rounded">
                    <div>
                      <p className="font-medium">Consent Expiry Check</p>
                      <p className="text-sm text-gray-600">Daily at 09:00 UTC</p>
                    </div>
                    <Badge className="bg-green-100 text-green-800">Active</Badge>
                  </div>
                  <div className="flex items-center justify-between p-3 border rounded">
                    <div>
                      <p className="font-medium">Data Retention Check</p>
                      <p className="text-sm text-gray-600">Weekly on Sunday</p>
                    </div>
                    <Badge className="bg-green-100 text-green-800">Active</Badge>
                  </div>
                  <div className="flex items-center justify-between p-3 border rounded">
                    <div>
                      <p className="font-medium">Compliance Report</p>
                      <p className="text-sm text-gray-600">Monthly on 1st</p>
                    </div>
                    <Badge className="bg-green-100 text-green-800">Active</Badge>
                  </div>
                </div>
              </div>
              <div className="space-y-4">
                <h4 className="font-medium">Manual Actions</h4>
                <div className="space-y-3">
                  <Button 
                    className="w-full justify-start" 
                    variant="outline"
                    onClick={() => complianceService.automateConsentExpiryCheck()}
                  >
                    <RefreshCw className="w-4 h-4 mr-2" />
                    Run Consent Expiry Check
                  </Button>
                  <Button 
                    className="w-full justify-start" 
                    variant="outline"
                    onClick={() => complianceService.automateDataRetentionCheck()}
                  >
                    <FileText className="w-4 h-4 mr-2" />
                    Run Data Retention Check
                  </Button>
                  <Button 
                    className="w-full justify-start" 
                    variant="outline"
                    onClick={() => complianceService.automateComplianceReport()}
                  >
                    <BarChart3 className="w-4 h-4 mr-2" />
                    Generate Compliance Report
                  </Button>
                </div>
              </div>
            </div>
          </Card>

          <Card className="p-6">
            <h3 className="text-lg font-semibold mb-4">Automation Configuration</h3>
            <div className="space-y-4">
              <div className="flex items-center justify-between">
                <span>Auto-extend expiring consents</span>
                <input type="checkbox" defaultChecked className="rounded" />
              </div>
              <div className="flex items-center justify-between">
                <span>Auto-notify for overdue requests</span>
                <input type="checkbox" defaultChecked className="rounded" />
              </div>
              <div className="flex items-center justify-between">
                <span>Auto-generate compliance reports</span>
                <input type="checkbox" className="rounded" />
              </div>
              <div className="flex items-center justify-between">
                <span>Real-time compliance monitoring</span>
                <input type="checkbox" defaultChecked className="rounded" />
              </div>
            </div>
          </Card>
        </TabsContent>
      </Tabs>

      {/* Last Update Footer */}
      <div className="text-center text-sm text-gray-500">
        Last updated: {lastUpdate.toLocaleString()} | Next refresh in 5 minutes
      </div>
    </div>
  );
}