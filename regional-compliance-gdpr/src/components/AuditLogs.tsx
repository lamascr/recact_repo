import React, { useState, useEffect } from 'react'
import { 
  Search, 
  Filter, 
  Download, 
  Eye,
  Calendar,
  User,
  Shield,
  AlertTriangle,
  Clock,
  CheckCircle,
  XCircle
} from 'lucide-react'
import { 
  AuditLog,
  AuditAction,
  Region,
  ComplianceStandard,
  RiskLevel
} from '../types/compliance'
import { complianceService } from '../services/compliance-service'
import { Card } from './ui/card'
import { Button } from './ui/button'
import { Input } from './ui/input'
import { Badge } from './ui/badge'
import { Tabs, TabsContent, TabsList, TabsTrigger } from './ui/tabs'
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from './ui/select'

interface AuditLogsProps {
  region?: Region
  subjectId?: string
}

export default function AuditLogs({ region = 'GDPR', subjectId }: AuditLogsProps) {
  const [logs, setLogs] = useState<AuditLog[]>([])
  const [loading, setLoading] = useState(true)
  const [searchTerm, setSearchTerm] = useState('')
  const [selectedAction, setSelectedAction] = useState<AuditAction | 'all'>('all')
  const [selectedRiskLevel, setSelectedRiskLevel] = useState<RiskLevel | 'all'>('all')
  const [dateRange, setDateRange] = useState('7d') // 7d, 30d, 90d, custom

  useEffect(() => {
    loadAuditLogs()
  }, [region, subjectId])

  const loadAuditLogs = async () => {
    try {
      setLoading(true)
      
      // Calculate date filter
      let startDate: Date | undefined
      let endDate: Date | undefined
      
      if (dateRange !== 'custom') {
        const days = parseInt(dateRange.replace('d', ''))
        startDate = new Date()
        startDate.setDate(startDate.getDate() - days)
        endDate = new Date()
      }

      const filters = {
        subjectId,
        action: selectedAction !== 'all' ? selectedAction : undefined,
        startDate,
        endDate,
        region,
        framework: 'GDPR' // Could be made configurable
      }

      const auditLogs = await complianceService.getAuditLogs(filters)
      setLogs(auditLogs)
      setLoading(false)
    } catch (error) {
      console.error('Error loading audit logs:', error)
      // Mock data for demonstration
      setLogs(mockAuditLogs)
      setLoading(false)
    }
  }

  const getActionIcon = (action: AuditAction) => {
    switch (action) {
      case 'create': return '➕'
      case 'read': return '👁️'
      case 'update': return '✏️'
      case 'delete': return '🗑️'
      case 'export': return '📤'
      case 'consent_granted': return '✅'
      case 'consent_withdrawn': return '🚫'
      case 'data_request': return '📋'
      case 'data_breach': return '⚠️'
      case 'cross_border_transfer': return '🌍'
      case 'automated_decision': return '🤖'
      case 'profiling_activity': return '📊'
      default: return '📝'
    }
  }

  const getRiskLevelColor = (riskLevel: RiskLevel) => {
    switch (riskLevel) {
      case 'low': return 'bg-green-100 text-green-800'
      case 'medium': return 'bg-yellow-100 text-yellow-800'
      case 'high': return 'bg-orange-100 text-orange-800'
      case 'critical': return 'bg-red-100 text-red-800'
      default: return 'bg-gray-100 text-gray-800'
    }
  }

  const filteredLogs = logs.filter(log => {
    const matchesSearch = searchTerm === '' || 
      log.action.toLowerCase().includes(searchTerm.toLowerCase()) ||
      log.resource.toLowerCase().includes(searchTerm.toLowerCase()) ||
      (log.details && JSON.stringify(log.details).toLowerCase().includes(searchTerm.toLowerCase()))
    
    const matchesAction = selectedAction === 'all' || log.action === selectedAction
    const matchesRiskLevel = selectedRiskLevel === 'all' || log.riskLevel === selectedRiskLevel
    
    return matchesSearch && matchesAction && matchesRiskLevel
  })

  const auditStats = {
    total: logs.length,
    today: logs.filter(log => {
      const today = new Date()
      const logDate = new Date(log.timestamp)
      return logDate.toDateString() === today.toDateString()
    }).length,
    breaches: logs.filter(log => log.action === 'data_breach').length,
    critical: logs.filter(log => log.riskLevel === 'critical').length
  }

  if (loading) {
    return (
      <div className="flex items-center justify-center h-64">
        <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-blue-600"></div>
        <span className="ml-2">Loading audit logs...</span>
      </div>
    )
  }

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex justify-between items-center">
        <div>
          <h1 className="text-3xl font-bold text-gray-900">Audit Logs</h1>
          <p className="text-gray-600 mt-2">
            Complete audit trail for compliance monitoring in {region}
          </p>
        </div>
        <div className="flex space-x-2">
          <Button variant="outline">
            <Download className="w-4 h-4 mr-2" />
            Export Logs
          </Button>
          <Button variant="outline">
            <Filter className="w-4 h-4 mr-2" />
            Advanced Filter
          </Button>
        </div>
      </div>

      {/* Statistics Cards */}
      <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
        <Card className="p-4">
          <div className="flex items-center">
            <Shield className="w-8 h-8 text-blue-600" />
            <div className="ml-4">
              <p className="text-sm font-medium text-gray-600">Total Logs</p>
              <p className="text-2xl font-bold text-gray-900">{auditStats.total}</p>
            </div>
          </div>
        </Card>
        <Card className="p-4">
          <div className="flex items-center">
            <Calendar className="w-8 h-8 text-green-600" />
            <div className="ml-4">
              <p className="text-sm font-medium text-gray-600">Today's Logs</p>
              <p className="text-2xl font-bold text-gray-900">{auditStats.today}</p>
            </div>
          </div>
        </Card>
        <Card className="p-4">
          <div className="flex items-center">
            <AlertTriangle className="w-8 h-8 text-red-600" />
            <div className="ml-4">
              <p className="text-sm font-medium text-gray-600">Data Breaches</p>
              <p className="text-2xl font-bold text-gray-900">{auditStats.breaches}</p>
            </div>
          </div>
        </Card>
        <Card className="p-4">
          <div className="flex items-center">
            <XCircle className="w-8 h-8 text-orange-600" />
            <div className="ml-4">
              <p className="text-sm font-medium text-gray-600">Critical Events</p>
              <p className="text-2xl font-bold text-gray-900">{auditStats.critical}</p>
            </div>
          </div>
        </Card>
      </div>

      {/* Filters */}
      <Card className="p-4">
        <div className="flex flex-wrap gap-4 items-center">
          <div className="flex-1 min-w-64">
            <div className="relative">
              <Search className="absolute left-3 top-1/2 transform -translate-y-1/2 text-gray-400 w-4 h-4" />
              <Input
                placeholder="Search logs by action, resource, or details..."
                value={searchTerm}
                onChange={(e) => setSearchTerm(e.target.value)}
                className="pl-10"
              />
            </div>
          </div>
          <Select value={selectedAction} onValueChange={(value: any) => setSelectedAction(value)}>
            <SelectTrigger className="w-48">
              <SelectValue placeholder="Filter by action" />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="all">All Actions</SelectItem>
              <SelectItem value="create">Create</SelectItem>
              <SelectItem value="read">Read</SelectItem>
              <SelectItem value="update">Update</SelectItem>
              <SelectItem value="delete">Delete</SelectItem>
              <SelectItem value="export">Export</SelectItem>
              <SelectItem value="consent_granted">Consent Granted</SelectItem>
              <SelectItem value="consent_withdrawn">Consent Withdrawn</SelectItem>
              <SelectItem value="data_request">Data Request</SelectItem>
              <SelectItem value="data_breach">Data Breach</SelectItem>
            </SelectContent>
          </Select>
          <Select value={selectedRiskLevel} onValueChange={(value: any) => setSelectedRiskLevel(value)}>
            <SelectTrigger className="w-48">
              <SelectValue placeholder="Filter by risk level" />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="all">All Risk Levels</SelectItem>
              <SelectItem value="low">Low</SelectItem>
              <SelectItem value="medium">Medium</SelectItem>
              <SelectItem value="high">High</SelectItem>
              <SelectItem value="critical">Critical</SelectItem>
            </SelectContent>
          </Select>
          <Select value={dateRange} onValueChange={setDateRange}>
            <SelectTrigger className="w-32">
              <SelectValue />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="1d">Last 24h</SelectItem>
              <SelectItem value="7d">Last 7 days</SelectItem>
              <SelectItem value="30d">Last 30 days</SelectItem>
              <SelectItem value="90d">Last 90 days</SelectItem>
              <SelectItem value="custom">Custom</SelectItem>
            </SelectContent>
          </Select>
        </div>
      </Card>

      {/* Logs Table */}
      <Card className="overflow-hidden">
        <div className="overflow-x-auto">
          <table className="min-w-full divide-y divide-gray-200">
            <thead className="bg-gray-50">
              <tr>
                <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                  Event
                </th>
                <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                  Resource
                </th>
                <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                  Risk Level
                </th>
                <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                  Region
                </th>
                <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                  Timestamp
                </th>
                <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                  Actions
                </th>
              </tr>
            </thead>
            <tbody className="bg-white divide-y divide-gray-200">
              {filteredLogs.map((log) => (
                <tr key={log.id} className="hover:bg-gray-50">
                  <td className="px-6 py-4 whitespace-nowrap">
                    <div className="flex items-center">
                      <span className="text-lg mr-3">{getActionIcon(log.action)}</span>
                      <div>
                        <div className="text-sm font-medium text-gray-900">
                          {log.action.replace('_', ' ').toUpperCase()}
                        </div>
                        {log.subjectId && (
                          <div className="text-sm text-gray-500">
                            Subject: {log.subjectId.slice(0, 8)}...
                          </div>
                        )}
                      </div>
                    </div>
                  </td>
                  <td className="px-6 py-4 whitespace-nowrap">
                    <div className="text-sm text-gray-900">{log.resource}</div>
                    {log.resourceId && (
                      <div className="text-sm text-gray-500">
                        ID: {log.resourceId.slice(0, 8)}...
                      </div>
                    )}
                  </td>
                  <td className="px-6 py-4 whitespace-nowrap">
                    <Badge className={getRiskLevelColor(log.riskLevel)}>
                      {log.riskLevel.toUpperCase()}
                    </Badge>
                  </td>
                  <td className="px-6 py-4 whitespace-nowrap">
                    <Badge variant="outline">
                      {log.region}
                    </Badge>
                  </td>
                  <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-500">
                    <div>{new Date(log.timestamp).toLocaleDateString()}</div>
                    <div>{new Date(log.timestamp).toLocaleTimeString()}</div>
                  </td>
                  <td className="px-6 py-4 whitespace-nowrap text-right text-sm font-medium">
                    <Button variant="ghost" size="sm">
                      <Eye className="w-3 h-3 mr-1" />
                      View
                    </Button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </Card>

      {filteredLogs.length === 0 && (
        <Card className="p-8 text-center">
          <Shield className="w-12 h-12 text-gray-400 mx-auto mb-4" />
          <h3 className="text-lg font-semibold text-gray-900">No audit logs found</h3>
          <p className="text-gray-600 mt-2">
            {searchTerm || selectedAction !== 'all' || selectedRiskLevel !== 'all'
              ? 'Try adjusting your filters'
              : 'No audit logs have been recorded yet'}
          </p>
        </Card>
      )}
    </div>
  )
}

// Mock data for demonstration
const mockAuditLogs: AuditLog[] = [
  {
    id: '1',
    subjectId: 'subject1',
    action: 'consent_granted',
    resource: 'consent_record',
    details: { purpose: 'marketing', method: 'explicit_opt_in' },
    ipAddress: '192.168.1.100',
    userAgent: 'Mozilla/5.0...',
    timestamp: new Date('2024-01-15T10:30:00'),
    region: 'EU',
    complianceFramework: ['GDPR'],
    riskLevel: 'low'
  },
  {
    id: '2',
    action: 'data_request',
    resource: 'data_subject_rights',
    details: { requestType: 'access', status: 'pending' },
    ipAddress: '192.168.1.101',
    userAgent: 'Mozilla/5.0...',
    timestamp: new Date('2024-01-15T14:20:00'),
    region: 'EU',
    complianceFramework: ['GDPR'],
    riskLevel: 'medium'
  },
  {
    id: '3',
    action: 'data_breach',
    resource: 'personal_data',
    details: { 
      breachType: 'unauthorized_access',
      affectedRecords: 150,
      dataTypes: ['personal_identifiers', 'contact_information']
    },
    ipAddress: '192.168.1.102',
    userAgent: 'Unknown',
    timestamp: new Date('2024-01-15T16:45:00'),
    region: 'EU',
    complianceFramework: ['GDPR'],
    riskLevel: 'critical'
  },
  {
    id: '4',
    subjectId: 'subject2',
    action: 'consent_withdrawn',
    resource: 'consent_record',
    details: { purpose: 'analytics', method: 'user_request' },
    ipAddress: '192.168.1.103',
    userAgent: 'Mozilla/5.0...',
    timestamp: new Date('2024-01-15T18:10:00'),
    region: 'EU',
    complianceFramework: ['GDPR'],
    riskLevel: 'low'
  }
]