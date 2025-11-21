import React, { useState, useEffect } from 'react'
import { 
  FileText, 
  Download, 
  Calendar, 
  Filter,
  BarChart3,
  TrendingUp,
  Shield,
  Clock,
  CheckCircle,
  AlertTriangle,
  Plus,
  Eye,
  Share
} from 'lucide-react'
import { ComplianceStandard, Region } from '../types/compliance'
import { complianceService } from '../services/compliance-service'
import { Card } from './ui/card'
import { Button } from './ui/button'
import { Input } from './ui/input'
import { Badge } from './ui/badge'
import { Tabs, TabsContent, TabsList, TabsTrigger } from './ui/tabs'
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from './ui/select'
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogTrigger } from './ui/dialog'

interface ComplianceReportsProps {
  framework?: ComplianceStandard
}

export default function ComplianceReports({ framework }: ComplianceReportsProps) {
  const [reports, setReports] = useState<any[]>([])
  const [loading, setLoading] = useState(true)
  const [selectedFramework, setSelectedFramework] = useState<ComplianceStandard | 'all'>(
    framework || 'all'
  )
  const [selectedRegion, setSelectedRegion] = useState<Region | 'all'>('all')
  const [dateRange, setDateRange] = useState('30d')
  const [showGenerateDialog, setShowGenerateDialog] = useState(false)

  // Form state for new report
  const [reportForm, setReportForm] = useState({
    frameworks: [] as ComplianceStandard[],
    startDate: '',
    endDate: '',
    format: 'pdf' as 'pdf' | 'csv' | 'json',
    includeCharts: true,
    includeRecommendations: true
  })

  useEffect(() => {
    loadReports()
  }, [selectedFramework, selectedRegion, dateRange])

  const loadReports = async () => {
    try {
      setLoading(true)
      // Mock data for demonstration
      setTimeout(() => {
        setReports(mockReports)
        setLoading(false)
      }, 1000)
    } catch (error) {
      console.error('Error loading reports:', error)
      setLoading(false)
    }
  }

  const handleGenerateReport = async () => {
    try {
      const startDate = new Date(reportForm.startDate)
      const endDate = new Date(reportForm.endDate)
      
      const reportUrl = await complianceService.generateComplianceReport({
        frameworks: reportForm.frameworks,
        startDate,
        endDate,
        format: reportForm.format
      })

      // Open report in new tab
      window.open(reportUrl, '_blank')
      
      setShowGenerateDialog(false)
      await loadReports()
    } catch (error) {
      console.error('Error generating report:', error)
    }
  }

  const getFrameworkIcon = (fw: ComplianceStandard) => {
    switch (fw) {
      case 'GDPR': return '🇪🇺'
      case 'CCPA': return '🏛️'
      case 'LGPD': return '🇧🇷'
      case 'PIPEDA': return '🇨🇦'
      case 'APP_ACT_AUSTRALIA': return '🇦🇺'
      case 'DPDP_INDIA': return '🇮🇳'
      default: return '📋'
    }
  }

  const getStatusColor = (status: string) => {
    switch (status) {
      case 'completed': return 'bg-green-100 text-green-800'
      case 'generating': return 'bg-blue-100 text-blue-800'
      case 'failed': return 'bg-red-100 text-red-800'
      case 'scheduled': return 'bg-yellow-100 text-yellow-800'
      default: return 'bg-gray-100 text-gray-800'
    }
  }

  const filteredReports = reports.filter(report => {
    const matchesFramework = selectedFramework === 'all' || 
      report.frameworks.includes(selectedFramework)
    const matchesRegion = selectedRegion === 'all' || report.region === selectedRegion
    return matchesFramework && matchesRegion
  })

  const reportStats = {
    total: reports.length,
    thisMonth: reports.filter(r => {
      const reportDate = new Date(r.generatedAt)
      const now = new Date()
      return reportDate.getMonth() === now.getMonth() && 
             reportDate.getFullYear() === now.getFullYear()
    }).length,
    automated: reports.filter(r => r.isAutomated).length,
    frameworks: new Set(reports.flatMap(r => r.frameworks)).size
  }

  const availableFrameworks: ComplianceStandard[] = [
    'GDPR', 'CCPA', 'LGPD', 'PIPEDA', 
    'APP_ACT_AUSTRALIA', 'DPDP_INDIA', 'UK_GDPR'
  ]

  if (loading) {
    return (
      <div className="flex items-center justify-center h-64">
        <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-blue-600"></div>
        <span className="ml-2">Loading compliance reports...</span>
      </div>
    )
  }

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex justify-between items-center">
        <div>
          <h1 className="text-3xl font-bold text-gray-900">Compliance Reports</h1>
          <p className="text-gray-600 mt-2">
            Generate and manage compliance reports across all regulatory frameworks
          </p>
        </div>
        <Button onClick={() => setShowGenerateDialog(true)}>
          <Plus className="w-4 h-4 mr-2" />
          Generate New Report
        </Button>
      </div>

      {/* Statistics Cards */}
      <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
        <Card className="p-4">
          <div className="flex items-center">
            <FileText className="w-8 h-8 text-blue-600" />
            <div className="ml-4">
              <p className="text-sm font-medium text-gray-600">Total Reports</p>
              <p className="text-2xl font-bold text-gray-900">{reportStats.total}</p>
            </div>
          </div>
        </Card>
        <Card className="p-4">
          <div className="flex items-center">
            <Calendar className="w-8 h-8 text-green-600" />
            <div className="ml-4">
              <p className="text-sm font-medium text-gray-600">This Month</p>
              <p className="text-2xl font-bold text-gray-900">{reportStats.thisMonth}</p>
            </div>
          </div>
        </Card>
        <Card className="p-4">
          <div className="flex items-center">
            <TrendingUp className="w-8 h-8 text-purple-600" />
            <div className="ml-4">
              <p className="text-sm font-medium text-gray-600">Automated</p>
              <p className="text-2xl font-bold text-gray-900">{reportStats.automated}</p>
            </div>
          </div>
        </Card>
        <Card className="p-4">
          <div className="flex items-center">
            <Shield className="w-8 h-8 text-orange-600" />
            <div className="ml-4">
              <p className="text-sm font-medium text-gray-600">Frameworks</p>
              <p className="text-2xl font-bold text-gray-900">{reportStats.frameworks}</p>
            </div>
          </div>
        </Card>
      </div>

      {/* Filters */}
      <Card className="p-4">
        <div className="flex flex-wrap gap-4 items-center">
          <Select value={selectedFramework} onValueChange={(value: any) => setSelectedFramework(value)}>
            <SelectTrigger className="w-48">
              <SelectValue placeholder="Filter by framework" />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="all">All Frameworks</SelectItem>
              {availableFrameworks.map((fw) => (
                <SelectItem key={fw} value={fw}>
                  {getFrameworkIcon(fw)} {fw}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
          <Select value={selectedRegion} onValueChange={(value: any) => setSelectedRegion(value)}>
            <SelectTrigger className="w-48">
              <SelectValue placeholder="Filter by region" />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="all">All Regions</SelectItem>
              <SelectItem value="EU">European Union</SelectItem>
              <SelectItem value="CA">California</SelectItem>
              <SelectItem value="BR">Brazil</SelectItem>
              <SelectItem value="CA_PROV">Canada</SelectItem>
            </SelectContent>
          </Select>
          <Select value={dateRange} onValueChange={setDateRange}>
            <SelectTrigger className="w-32">
              <SelectValue />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="7d">Last 7 days</SelectItem>
              <SelectItem value="30d">Last 30 days</SelectItem>
              <SelectItem value="90d">Last 90 days</SelectItem>
              <SelectItem value="1y">Last year</SelectItem>
            </SelectContent>
          </Select>
          <Button variant="outline">
            <Download className="w-4 h-4 mr-2" />
            Export Summary
          </Button>
        </div>
      </Card>

      {/* Reports List */}
      <div className="space-y-4">
        {filteredReports.length === 0 ? (
          <Card className="p-8 text-center">
            <FileText className="w-12 h-12 text-gray-400 mx-auto mb-4" />
            <h3 className="text-lg font-semibold text-gray-900">No reports found</h3>
            <p className="text-gray-600 mt-2">
              {selectedFramework !== 'all' || selectedRegion !== 'all'
                ? 'Try adjusting your filters'
                : 'Generate your first compliance report'}
            </p>
          </Card>
        ) : (
          filteredReports.map((report) => (
            <Card key={report.id} className="p-6">
              <div className="flex items-start justify-between">
                <div className="flex items-start space-x-4">
                  <div className="text-2xl">
                    {getFrameworkIcon(report.frameworks[0])}
                  </div>
                  <div className="flex-1">
                    <div className="flex items-center space-x-3 mb-2">
                      <h3 className="text-lg font-semibold text-gray-900">
                        {report.title}
                      </h3>
                      <Badge className={getStatusColor(report.status)}>
                        {report.status}
                      </Badge>
                      {report.isAutomated && (
                        <Badge variant="outline">Automated</Badge>
                      )}
                    </div>
                    
                    <div className="grid grid-cols-1 md:grid-cols-3 gap-4 text-sm mb-3">
                      <div>
                        <p className="text-gray-600">Frameworks</p>
                        <div className="flex space-x-1 mt-1">
                          {report.frameworks.map((fw: ComplianceStandard) => (
                            <span key={fw} className="text-xs">
                              {getFrameworkIcon(fw)} {fw}
                            </span>
                          ))}
                        </div>
                      </div>
                      <div>
                        <p className="text-gray-600">Period</p>
                        <p className="font-medium">
                          {new Date(report.period.start).toLocaleDateString()} - {new Date(report.period.end).toLocaleDateString()}
                        </p>
                      </div>
                      <div>
                        <p className="text-gray-600">Generated</p>
                        <p className="font-medium">
                          {new Date(report.generatedAt).toLocaleDateString()}
                        </p>
                      </div>
                    </div>

                    <div className="flex items-center space-x-4 text-sm text-gray-600">
                      <span>Format: {report.format.toUpperCase()}</span>
                      <span>Size: {report.fileSize}</span>
                      {report.score && (
                        <span>Score: {report.score}%</span>
                      )}
                    </div>
                  </div>
                </div>
                
                <div className="flex space-x-2">
                  <Button variant="outline" size="sm">
                    <Eye className="w-3 h-3 mr-1" />
                    View
                  </Button>
                  <Button variant="outline" size="sm">
                    <Download className="w-3 h-3 mr-1" />
                    Download
                  </Button>
                  <Button variant="outline" size="sm">
                    <Share className="w-3 h-3 mr-1" />
                    Share
                  </Button>
                </div>
              </div>
            </Card>
          ))
        )}
      </div>

      {/* Generate Report Dialog */}
      <Dialog open={showGenerateDialog} onOpenChange={setShowGenerateDialog}>
        <DialogContent className="max-w-2xl">
          <DialogHeader>
            <DialogTitle>Generate New Compliance Report</DialogTitle>
          </DialogHeader>
          <div className="space-y-6">
            <div>
              <label className="text-sm font-medium text-gray-700">Frameworks</label>
              <div className="mt-2 space-y-2">
                {availableFrameworks.map((fw) => (
                  <label key={fw} className="flex items-center">
                    <input
                      type="checkbox"
                      checked={reportForm.frameworks.includes(fw)}
                      onChange={(e) => {
                        if (e.target.checked) {
                          setReportForm({
                            ...reportForm,
                            frameworks: [...reportForm.frameworks, fw]
                          })
                        } else {
                          setReportForm({
                            ...reportForm,
                            frameworks: reportForm.frameworks.filter(f => f !== fw)
                          })
                        }
                      }}
                      className="mr-3"
                    />
                    <span className="mr-2">{getFrameworkIcon(fw)}</span>
                    {fw}
                  </label>
                ))}
              </div>
            </div>

            <div className="grid grid-cols-2 gap-4">
              <div>
                <label className="text-sm font-medium text-gray-700">Start Date</label>
                <Input
                  type="date"
                  value={reportForm.startDate}
                  onChange={(e) => setReportForm({...reportForm, startDate: e.target.value})}
                />
              </div>
              <div>
                <label className="text-sm font-medium text-gray-700">End Date</label>
                <Input
                  type="date"
                  value={reportForm.endDate}
                  onChange={(e) => setReportForm({...reportForm, endDate: e.target.value})}
                />
              </div>
            </div>

            <div>
              <label className="text-sm font-medium text-gray-700">Format</label>
              <Select value={reportForm.format} onValueChange={(value: any) => setReportForm({...reportForm, format: value})}>
                <SelectTrigger>
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="pdf">PDF Report</SelectItem>
                  <SelectItem value="csv">CSV Data</SelectItem>
                  <SelectItem value="json">JSON Export</SelectItem>
                </SelectContent>
              </Select>
            </div>

            <div className="space-y-2">
              <label className="flex items-center">
                <input
                  type="checkbox"
                  checked={reportForm.includeCharts}
                  onChange={(e) => setReportForm({...reportForm, includeCharts: e.target.checked})}
                  className="mr-3"
                />
                Include charts and visualizations
              </label>
              <label className="flex items-center">
                <input
                  type="checkbox"
                  checked={reportForm.includeRecommendations}
                  onChange={(e) => setReportForm({...reportForm, includeRecommendations: e.target.checked})}
                  className="mr-3"
                />
                Include improvement recommendations
              </label>
            </div>

            <div className="flex justify-end space-x-3">
              <Button variant="outline" onClick={() => setShowGenerateDialog(false)}>
                Cancel
              </Button>
              <Button onClick={handleGenerateReport}>
                Generate Report
              </Button>
            </div>
          </div>
        </DialogContent>
      </Dialog>
    </div>
  )
}

// Mock data for demonstration
const mockReports = [
  {
    id: '1',
    title: 'GDPR Compliance Report - Q4 2024',
    frameworks: ['GDPR'],
    region: 'EU',
    period: {
      start: '2024-10-01',
      end: '2024-12-31'
    },
    generatedAt: '2024-01-15T10:30:00',
    format: 'pdf',
    fileSize: '2.4 MB',
    status: 'completed',
    score: 87,
    isAutomated: false
  },
  {
    id: '2',
    title: 'Multi-Framework Compliance Report',
    frameworks: ['GDPR', 'CCPA'],
    region: 'EU',
    period: {
      start: '2024-01-01',
      end: '2024-12-31'
    },
    generatedAt: '2024-01-10T14:20:00',
    format: 'pdf',
    fileSize: '4.1 MB',
    status: 'completed',
    score: 92,
    isAutomated: true
  },
  {
    id: '3',
    title: 'CCPA Compliance Assessment',
    frameworks: ['CCPA'],
    region: 'CA',
    period: {
      start: '2024-11-01',
      end: '2024-11-30'
    },
    generatedAt: '2024-01-20T16:45:00',
    format: 'pdf',
    fileSize: '1.8 MB',
    status: 'generating',
    score: null,
    isAutomated: false
  }
]