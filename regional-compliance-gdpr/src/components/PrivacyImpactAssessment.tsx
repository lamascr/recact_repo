import React, { useState } from 'react'
import { 
  FileText, 
  Plus, 
  Edit, 
  Trash2,
  Shield,
  AlertTriangle,
  CheckCircle,
  Clock,
  TrendingUp,
  Eye,
  Download
} from 'lucide-react'
import { PrivacyImpactAssessment, PIAScope, RiskLevel } from '../types/compliance'
import { Card } from './ui/card'
import { Button } from './ui/button'
import { Input } from './ui/input'
import { Textarea } from './ui/textarea'
import { Badge } from './ui/badge'
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from './ui/select'
import { Dialog, DialogContent, DialogHeader, DialogTitle } from './ui/dialog'

export default function PrivacyImpactAssessment() {
  const [pias, setPias] = useState<PrivacyImpactAssessment[]>(mockPias)
  const [showCreateDialog, setShowCreateDialog] = useState(false)
  const [selectedPia, setSelectedPia] = useState<PrivacyImpactAssessment | null>(null)

  // Form state for new PIA
  const [piaForm, setPiaForm] = useState({
    name: '',
    description: '',
    scope: 'new_processing' as PIAScope,
    riskLevel: 'medium' as RiskLevel,
    processingTypes: [] as string[],
    mitigationMeasures: [] as string[]
  })

  const getStatusColor = (status: string) => {
    switch (status) {
      case 'draft': return 'bg-gray-100 text-gray-800'
      case 'under_review': return 'bg-blue-100 text-blue-800'
      case 'approved': return 'bg-green-100 text-green-800'
      case 'rejected': return 'bg-red-100 text-red-800'
      case 'expired': return 'bg-orange-100 text-orange-800'
      default: return 'bg-gray-100 text-gray-800'
    }
  }

  const getRiskLevelColor = (riskLevel: RiskLevel) => {
    switch (riskLevel) {
      case 'low': return 'text-green-600'
      case 'medium': return 'text-yellow-600'
      case 'high': return 'text-orange-600'
      case 'critical': return 'text-red-600'
      default: return 'text-gray-600'
    }
  }

  const handleCreatePIA = () => {
    const newPia: PrivacyImpactAssessment = {
      id: `pia_${Date.now()}`,
      ...piaForm,
      status: 'draft',
      createdBy: 'Current User',
      createdAt: new Date(),
      expiryDate: new Date(Date.now() + 365 * 24 * 60 * 60 * 1000) // 1 year from now
    }
    
    setPias([newPia, ...pias])
    setShowCreateDialog(false)
    setPiaForm({
      name: '',
      description: '',
      scope: 'new_processing',
      riskLevel: 'medium',
      processingTypes: [],
      mitigationMeasures: []
    })
  }

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex justify-between items-center">
        <div>
          <h1 className="text-3xl font-bold text-gray-900">Privacy Impact Assessments</h1>
          <p className="text-gray-600 mt-2">
            Assess and manage privacy risks for data processing activities
          </p>
        </div>
        <Button onClick={() => setShowCreateDialog(true)}>
          <Plus className="w-4 h-4 mr-2" />
          New PIA
        </Button>
      </div>

      {/* Statistics */}
      <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
        <Card className="p-4">
          <div className="flex items-center">
            <FileText className="w-8 h-8 text-blue-600" />
            <div className="ml-4">
              <p className="text-sm font-medium text-gray-600">Total PIAs</p>
              <p className="text-2xl font-bold text-gray-900">{pias.length}</p>
            </div>
          </div>
        </Card>
        <Card className="p-4">
          <div className="flex items-center">
            <Clock className="w-8 h-8 text-yellow-600" />
            <div className="ml-4">
              <p className="text-sm font-medium text-gray-600">Under Review</p>
              <p className="text-2xl font-bold text-gray-900">
                {pias.filter(pia => pia.status === 'under_review').length}
              </p>
            </div>
          </div>
        </Card>
        <Card className="p-4">
          <div className="flex items-center">
            <CheckCircle className="w-8 h-8 text-green-600" />
            <div className="ml-4">
              <p className="text-sm font-medium text-gray-600">Approved</p>
              <p className="text-2xl font-bold text-gray-900">
                {pias.filter(pia => pia.status === 'approved').length}
              </p>
            </div>
          </div>
        </Card>
        <Card className="p-4">
          <div className="flex items-center">
            <AlertTriangle className="w-8 h-8 text-red-600" />
            <div className="ml-4">
              <p className="text-sm font-medium text-gray-600">High Risk</p>
              <p className="text-2xl font-bold text-gray-900">
                {pias.filter(pia => pia.riskLevel === 'high' || pia.riskLevel === 'critical').length}
              </p>
            </div>
          </div>
        </Card>
      </div>

      {/* PIA List */}
      <div className="space-y-4">
        {pias.map((pia) => (
          <Card key={pia.id} className="p-6">
            <div className="flex items-start justify-between">
              <div className="flex-1">
                <div className="flex items-center space-x-3 mb-2">
                  <h3 className="text-lg font-semibold text-gray-900">{pia.name}</h3>
                  <Badge className={getStatusColor(pia.status)}>
                    {pia.status.replace('_', ' ')}
                  </Badge>
                  <Badge variant="outline" className={getRiskLevelColor(pia.riskLevel)}>
                    {pia.riskLevel} risk
                  </Badge>
                </div>
                
                <p className="text-gray-600 mb-3">{pia.description}</p>
                
                <div className="grid grid-cols-1 md:grid-cols-3 gap-4 text-sm">
                  <div>
                    <p className="text-gray-600">Scope</p>
                    <p className="font-medium">{pia.scope.replace('_', ' ')}</p>
                  </div>
                  <div>
                    <p className="text-gray-600">Created</p>
                    <p className="font-medium">
                      {new Date(pia.createdAt).toLocaleDateString()}
                    </p>
                  </div>
                  <div>
                    <p className="text-gray-600">Expires</p>
                    <p className="font-medium">
                      {new Date(pia.expiryDate).toLocaleDateString()}
                    </p>
                  </div>
                </div>
              </div>
              
              <div className="flex space-x-2">
                <Button 
                  variant="outline" 
                  size="sm"
                  onClick={() => setSelectedPia(pia)}
                >
                  <Eye className="w-3 h-3 mr-1" />
                  View
                </Button>
                <Button variant="outline" size="sm">
                  <Edit className="w-3 h-3 mr-1" />
                  Edit
                </Button>
                {pia.status === 'draft' && (
                  <Button variant="outline" size="sm">
                    <TrendingUp className="w-3 h-3 mr-1" />
                    Submit
                  </Button>
                )}
              </div>
            </div>
          </Card>
        ))}
      </div>

      {/* Create PIA Dialog */}
      <Dialog open={showCreateDialog} onOpenChange={setShowCreateDialog}>
        <DialogContent className="max-w-2xl">
          <DialogHeader>
            <DialogTitle>Create New Privacy Impact Assessment</DialogTitle>
          </DialogHeader>
          <div className="space-y-6">
            <div>
              <label className="text-sm font-medium text-gray-700">PIA Name</label>
              <Input
                value={piaForm.name}
                onChange={(e) => setPiaForm({...piaForm, name: e.target.value})}
                placeholder="Enter PIA name"
              />
            </div>

            <div>
              <label className="text-sm font-medium text-gray-700">Description</label>
              <Textarea
                value={piaForm.description}
                onChange={(e) => setPiaForm({...piaForm, description: e.target.value})}
                placeholder="Describe the processing activity"
                rows={3}
              />
            </div>

            <div className="grid grid-cols-2 gap-4">
              <div>
                <label className="text-sm font-medium text-gray-700">Scope</label>
                <Select 
                  value={piaForm.scope} 
                  onValueChange={(value: PIAScope) => setPiaForm({...piaForm, scope: value})}
                >
                  <SelectTrigger>
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="new_processing">New Processing</SelectItem>
                    <SelectItem value="existing_processing_modification">Existing Processing Modification</SelectItem>
                    <SelectItem value="new_technology">New Technology</SelectItem>
                    <SelectItem value="system_migration">System Migration</SelectItem>
                    <SelectItem value="vendor_change">Vendor Change</SelectItem>
                  </SelectContent>
                </Select>
              </div>
              <div>
                <label className="text-sm font-medium text-gray-700">Risk Level</label>
                <Select 
                  value={piaForm.riskLevel} 
                  onValueChange={(value: RiskLevel) => setPiaForm({...piaForm, riskLevel: value})}
                >
                  <SelectTrigger>
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="low">Low Risk</SelectItem>
                    <SelectItem value="medium">Medium Risk</SelectItem>
                    <SelectItem value="high">High Risk</SelectItem>
                    <SelectItem value="critical">Critical Risk</SelectItem>
                  </SelectContent>
                </Select>
              </div>
            </div>

            <div className="flex justify-end space-x-3">
              <Button variant="outline" onClick={() => setShowCreateDialog(false)}>
                Cancel
              </Button>
              <Button onClick={handleCreatePIA}>
                Create PIA
              </Button>
            </div>
          </div>
        </DialogContent>
      </Dialog>
    </div>
  )
}

// Mock data
const mockPias: PrivacyImpactAssessment[] = [
  {
    id: 'pia_1',
    name: 'AI Customer Analytics System',
    description: 'Implementation of AI-powered customer analytics for personalization',
    scope: 'new_technology',
    riskLevel: 'high',
    processingTypes: [],
    mitigationMeasures: [
      'Data minimization implementation',
      'Regular bias testing',
      'Human oversight requirement'
    ],
    status: 'under_review',
    createdBy: 'John Doe',
    createdAt: new Date('2024-01-10'),
    approvedBy: undefined,
    approvedAt: undefined,
    expiryDate: new Date('2025-01-10')
  },
  {
    id: 'pia_2',
    name: 'Marketing Automation Platform',
    description: 'New marketing automation platform with behavioral tracking',
    scope: 'new_processing',
    riskLevel: 'medium',
    processingTypes: [],
    mitigationMeasures: [
      'Granular consent management',
      'Easy opt-out mechanisms',
      'Regular compliance audits'
    ],
    status: 'approved',
    createdBy: 'Jane Smith',
    createdAt: new Date('2024-01-05'),
    approvedBy: 'Privacy Officer',
    approvedAt: new Date('2024-01-08'),
    expiryDate: new Date('2025-01-05')
  }
]