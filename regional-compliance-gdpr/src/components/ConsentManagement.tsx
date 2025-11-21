import React, { useState, useEffect } from 'react';
import { 
  Shield, 
  Plus, 
  Edit, 
  Trash2, 
  Search, 
  Filter,
  Download,
  CheckCircle,
  XCircle,
  Clock,
  User,
  Calendar,
  Globe,
  FileText,
  AlertTriangle
} from 'lucide-react';
import { 
  ConsentRecord, 
  DataSubject, 
  ConsentMethod, 
  DataPurpose,
  Region 
} from '../types/compliance';
import { complianceService } from '../services/compliance-service';
import { getRegionalConfig } from '../config/regional-regulations';
import { Card } from './ui/card';
import { Button } from './ui/button';
import { Input } from './ui/input';
import { Badge } from './ui/badge';
import { Tabs, TabsContent, TabsList, TabsTrigger } from './ui/tabs';
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogTrigger } from './ui/dialog';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from './ui/select';

interface ConsentManagementProps {
  region?: Region;
  subjectId?: string;
}

export default function ConsentManagement({ region = 'GDPR', subjectId }: ConsentManagementProps) {
  const [consents, setConsents] = useState<ConsentRecord[]>([]);
  const [subjects, setSubjects] = useState<DataSubject[]>([]);
  const [loading, setLoading] = useState(true);
  const [searchTerm, setSearchTerm] = useState('');
  const [selectedPurpose, setSelectedPurpose] = useState<DataPurpose | 'all'>('all');
  const [selectedStatus, setSelectedStatus] = useState<'active' | 'expired' | 'withdrawn' | 'all'>('all');
  const [showNewConsentDialog, setShowNewConsentDialog] = useState(false);
  const [selectedConsent, setSelectedConsent] = useState<ConsentRecord | null>(null);

  // Form state for new consent
  const [newConsent, setNewConsent] = useState({
    subjectId: subjectId || '',
    purpose: 'marketing' as DataPurpose,
    lawfulBasis: 'consent' as const,
    consentMethod: 'explicit_opt_in' as ConsentMethod,
    expiryDate: '',
    evidence: ''
  });

  useEffect(() => {
    loadConsents();
    if (!subjectId) {
      loadSubjects();
    }
  }, [region, subjectId]);

  const loadConsents = async () => {
    try {
      setLoading(true);
      // In a real implementation, this would fetch from the service
      // For demo purposes, we'll use mock data
      setTimeout(() => {
        setConsents(mockConsents);
        setLoading(false);
      }, 1000);
    } catch (error) {
      console.error('Error loading consents:', error);
      setLoading(false);
    }
  };

  const loadSubjects = async () => {
    try {
      // Mock data for subjects
      setSubjects(mockSubjects);
    } catch (error) {
      console.error('Error loading subjects:', error);
    }
  };

  const handleCreateConsent = async () => {
    try {
      const consentData = {
        ...newConsent,
        consentDate: new Date(),
        isActive: true,
        ipAddress: '192.168.1.1',
        userAgent: navigator.userAgent
      };

      // In real implementation, call complianceService.recordConsent(consentData)
      console.log('Creating consent:', consentData);
      
      setShowNewConsentDialog(false);
      setNewConsent({
        subjectId: subjectId || '',
        purpose: 'marketing',
        lawfulBasis: 'consent',
        consentMethod: 'explicit_opt_in',
        expiryDate: '',
        evidence: ''
      });
      
      await loadConsents();
    } catch (error) {
      console.error('Error creating consent:', error);
    }
  };

  const handleWithdrawConsent = async (consentId: string, reason: string) => {
    try {
      const consent = consents.find(c => c.id === consentId);
      if (consent) {
        await complianceService.withdrawConsent(consent.subjectId, consent.purpose, reason);
        await loadConsents();
      }
    } catch (error) {
      console.error('Error withdrawing consent:', error);
    }
  };

  const getConsentStatus = (consent: ConsentRecord) => {
    if (!consent.isActive) return { status: 'withdrawn', color: 'bg-red-100 text-red-800', icon: XCircle };
    if (consent.expiryDate && new Date(consent.expiryDate) < new Date()) {
      return { status: 'expired', color: 'bg-yellow-100 text-yellow-800', icon: Clock };
    }
    return { status: 'active', color: 'bg-green-100 text-green-800', icon: CheckCircle };
  };

  const getPurposeIcon = (purpose: DataPurpose) => {
    switch (purpose) {
      case 'marketing': return '📧';
      case 'analytics': return '📊';
      case 'personalization': return '👤';
      case 'service_provision': return '🛠️';
      default: return '📋';
    }
  };

  const filteredConsents = consents.filter(consent => {
    const subject = subjects.find(s => s.id === consent.subjectId);
    const subjectName = subject?.name || subject?.email || '';
    const matchesSearch = subjectName.toLowerCase().includes(searchTerm.toLowerCase()) ||
                         consent.purpose.toLowerCase().includes(searchTerm.toLowerCase());
    const matchesPurpose = selectedPurpose === 'all' || consent.purpose === selectedPurpose;
    
    let matchesStatus = true;
    if (selectedStatus !== 'all') {
      const status = getConsentStatus(consent);
      matchesStatus = status.status === selectedStatus;
    }

    return matchesSearch && matchesPurpose && matchesStatus;
  });

  const regionalConfig = getRegionalConfig(region);

  if (loading) {
    return (
      <div className="flex items-center justify-center h-64">
        <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-blue-600"></div>
        <span className="ml-2">Loading consent records...</span>
      </div>
    );
  }

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex justify-between items-center">
        <div>
          <h1 className="text-3xl font-bold text-gray-900">Consent Management</h1>
          <p className="text-gray-600 mt-2">
            Manage consent records and preferences across {region}
          </p>
        </div>
        <Button onClick={() => setShowNewConsentDialog(true)}>
          <Plus className="w-4 h-4 mr-2" />
          Record New Consent
        </Button>
      </div>

      {/* Regional Info */}
      <Card className="p-4 bg-blue-50 border-blue-200">
        <div className="flex items-center">
          <Globe className="w-5 h-5 text-blue-600 mr-3" />
          <div>
            <h3 className="font-semibold text-blue-900">Regional Compliance: {region}</h3>
            <p className="text-sm text-blue-700">
              {regionalConfig?.applicableLaws[0]} • {regionalConfig?.frameworks.join(', ')}
            </p>
          </div>
        </div>
      </Card>

      {/* Filters and Search */}
      <Card className="p-4">
        <div className="flex flex-wrap gap-4 items-center">
          <div className="flex-1 min-w-64">
            <div className="relative">
              <Search className="absolute left-3 top-1/2 transform -translate-y-1/2 text-gray-400 w-4 h-4" />
              <Input
                placeholder="Search by subject name or purpose..."
                value={searchTerm}
                onChange={(e) => setSearchTerm(e.target.value)}
                className="pl-10"
              />
            </div>
          </div>
          <Select value={selectedPurpose} onValueChange={(value: any) => setSelectedPurpose(value)}>
            <SelectTrigger className="w-48">
              <SelectValue placeholder="Filter by purpose" />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="all">All Purposes</SelectItem>
              <SelectItem value="marketing">Marketing</SelectItem>
              <SelectItem value="analytics">Analytics</SelectItem>
              <SelectItem value="personalization">Personalization</SelectItem>
              <SelectItem value="service_provision">Service Provision</SelectItem>
              <SelectItem value="legal_compliance">Legal Compliance</SelectItem>
              <SelectItem value="research">Research</SelectItem>
            </SelectContent>
          </Select>
          <Select value={selectedStatus} onValueChange={(value: any) => setSelectedStatus(value)}>
            <SelectTrigger className="w-48">
              <SelectValue placeholder="Filter by status" />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="all">All Status</SelectItem>
              <SelectItem value="active">Active</SelectItem>
              <SelectItem value="expired">Expired</SelectItem>
              <SelectItem value="withdrawn">Withdrawn</SelectItem>
            </SelectContent>
          </Select>
          <Button variant="outline">
            <Download className="w-4 h-4 mr-2" />
            Export
          </Button>
        </div>
      </Card>

      {/* Consent Records */}
      <div className="grid gap-4">
        {filteredConsents.length === 0 ? (
          <Card className="p-8 text-center">
            <Shield className="w-12 h-12 text-gray-400 mx-auto mb-4" />
            <h3 className="text-lg font-semibold text-gray-900">No consent records found</h3>
            <p className="text-gray-600 mt-2">
              {searchTerm || selectedPurpose !== 'all' || selectedStatus !== 'all' 
                ? 'Try adjusting your filters'
                : 'Start by recording your first consent'}
            </p>
          </Card>
        ) : (
          filteredConsents.map((consent) => {
            const subject = subjects.find(s => s.id === consent.subjectId);
            const status = getConsentStatus(consent);
            const StatusIcon = status.icon;

            return (
              <Card key={consent.id} className="p-6">
                <div className="flex items-start justify-between">
                  <div className="flex items-start space-x-4">
                    <div className="text-2xl">{getPurposeIcon(consent.purpose)}</div>
                    <div className="flex-1">
                      <div className="flex items-center space-x-3 mb-2">
                        <h3 className="text-lg font-semibold text-gray-900">
                          {subject?.name || subject?.email || 'Unknown Subject'}
                        </h3>
                        <Badge className={status.color}>
                          <StatusIcon className="w-3 h-3 mr-1" />
                          {status.status}
                        </Badge>
                      </div>
                      
                      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4 text-sm">
                        <div>
                          <p className="text-gray-600">Purpose</p>
                          <p className="font-medium capitalize">{consent.purpose.replace('_', ' ')}</p>
                        </div>
                        <div>
                          <p className="text-gray-600">Legal Basis</p>
                          <p className="font-medium capitalize">{consent.lawfulBasis.replace('_', ' ')}</p>
                        </div>
                        <div>
                          <p className="text-gray-600">Method</p>
                          <p className="font-medium capitalize">{consent.consentMethod.replace('_', ' ')}</p>
                        </div>
                        <div>
                          <p className="text-gray-600">Consent Date</p>
                          <p className="font-medium">
                            {new Date(consent.consentDate).toLocaleDateString()}
                          </p>
                        </div>
                      </div>

                      {consent.expiryDate && (
                        <div className="mt-2 text-sm">
                          <span className="text-gray-600">Expires: </span>
                          <span className="font-medium">
                            {new Date(consent.expiryDate).toLocaleDateString()}
                          </span>
                        </div>
                      )}

                      {consent.evidence && (
                        <div className="mt-2">
                          <Button variant="outline" size="sm">
                            <FileText className="w-3 h-3 mr-1" />
                            View Evidence
                          </Button>
                        </div>
                      )}
                    </div>
                  </div>
                  
                  <div className="flex space-x-2">
                    {status.status === 'active' && (
                      <>
                        <Button 
                          variant="outline" 
                          size="sm"
                          onClick={() => handleWithdrawConsent(consent.id, 'User requested withdrawal')}
                        >
                          <XCircle className="w-3 h-3 mr-1" />
                          Withdraw
                        </Button>
                        <Button variant="outline" size="sm">
                          <Edit className="w-3 h-3 mr-1" />
                          Edit
                        </Button>
                      </>
                    )}
                  </div>
                </div>
              </Card>
            );
          })
        )}
      </div>

      {/* New Consent Dialog */}
      <Dialog open={showNewConsentDialog} onOpenChange={setShowNewConsentDialog}>
        <DialogContent className="max-w-2xl">
          <DialogHeader>
            <DialogTitle>Record New Consent</DialogTitle>
          </DialogHeader>
          <div className="space-y-6">
            <div className="grid grid-cols-2 gap-4">
              <div>
                <label className="text-sm font-medium text-gray-700">Data Subject</label>
                <Select 
                  value={newConsent.subjectId} 
                  onValueChange={(value) => setNewConsent({...newConsent, subjectId: value})}
                >
                  <SelectTrigger>
                    <SelectValue placeholder="Select subject" />
                  </SelectTrigger>
                  <SelectContent>
                    {subjects.map((subject) => (
                      <SelectItem key={subject.id} value={subject.id}>
                        {subject.name} ({subject.email})
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>
              <div>
                <label className="text-sm font-medium text-gray-700">Purpose</label>
                <Select 
                  value={newConsent.purpose} 
                  onValueChange={(value: DataPurpose) => setNewConsent({...newConsent, purpose: value})}
                >
                  <SelectTrigger>
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="marketing">Marketing</SelectItem>
                    <SelectItem value="analytics">Analytics</SelectItem>
                    <SelectItem value="personalization">Personalization</SelectItem>
                    <SelectItem value="service_provision">Service Provision</SelectItem>
                    <SelectItem value="legal_compliance">Legal Compliance</SelectItem>
                    <SelectItem value="research">Research</SelectItem>
                  </SelectContent>
                </Select>
              </div>
            </div>

            <div className="grid grid-cols-2 gap-4">
              <div>
                <label className="text-sm font-medium text-gray-700">Legal Basis</label>
                <Select 
                  value={newConsent.lawfulBasis} 
                  onValueChange={(value: any) => setNewConsent({...newConsent, lawfulBasis: value})}
                >
                  <SelectTrigger>
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="consent">Consent</SelectItem>
                    <SelectItem value="contract">Contract</SelectItem>
                    <SelectItem value="legal_obligation">Legal Obligation</SelectItem>
                    <SelectItem value="legitimate_interests">Legitimate Interests</SelectItem>
                  </SelectContent>
                </Select>
              </div>
              <div>
                <label className="text-sm font-medium text-gray-700">Consent Method</label>
                <Select 
                  value={newConsent.consentMethod} 
                  onValueChange={(value: ConsentMethod) => setNewConsent({...newConsent, consentMethod: value})}
                >
                  <SelectTrigger>
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="explicit_opt_in">Explicit Opt-in</SelectItem>
                    <SelectItem value="implied_consent">Implied Consent</SelectItem>
                    <SelectItem value="notice_and_choice">Notice and Choice</SelectItem>
                    <SelectItem value="opt_out_mechanism">Opt-out Mechanism</SelectItem>
                  </SelectContent>
                </Select>
              </div>
            </div>

            <div>
              <label className="text-sm font-medium text-gray-700">Expiry Date (Optional)</label>
              <Input
                type="date"
                value={newConsent.expiryDate}
                onChange={(e) => setNewConsent({...newConsent, expiryDate: e.target.value})}
              />
            </div>

            <div>
              <label className="text-sm font-medium text-gray-700">Evidence/Documentation</label>
              <textarea
                className="w-full p-3 border border-gray-300 rounded-md"
                rows={3}
                value={newConsent.evidence}
                onChange={(e) => setNewConsent({...newConsent, evidence: e.target.value})}
                placeholder="Describe the evidence of consent (e.g., checkbox screenshot, signature, etc.)"
              />
            </div>

            <div className="flex justify-end space-x-3">
              <Button variant="outline" onClick={() => setShowNewConsentDialog(false)}>
                Cancel
              </Button>
              <Button onClick={handleCreateConsent}>
                Record Consent
              </Button>
            </div>
          </div>
        </DialogContent>
      </Dialog>

      {/* Summary Statistics */}
      <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
        <Card className="p-4">
          <div className="flex items-center">
            <Shield className="w-8 h-8 text-green-600" />
            <div className="ml-4">
              <p className="text-sm font-medium text-gray-600">Active Consents</p>
              <p className="text-2xl font-bold text-gray-900">
                {consents.filter(c => c.isActive).length}
              </p>
            </div>
          </div>
        </Card>
        <Card className="p-4">
          <div className="flex items-center">
            <Clock className="w-8 h-8 text-yellow-600" />
            <div className="ml-4">
              <p className="text-sm font-medium text-gray-600">Expiring Soon</p>
              <p className="text-2xl font-bold text-gray-900">
                {consents.filter(c => {
                  if (!c.expiryDate) return false;
                  const expiry = new Date(c.expiryDate);
                  const thirtyDaysFromNow = new Date();
                  thirtyDaysFromNow.setDate(thirtyDaysFromNow.getDate() + 30);
                  return expiry > new Date() && expiry <= thirtyDaysFromNow;
                }).length}
              </p>
            </div>
          </div>
        </Card>
        <Card className="p-4">
          <div className="flex items-center">
            <XCircle className="w-8 h-8 text-red-600" />
            <div className="ml-4">
              <p className="text-sm font-medium text-gray-600">Withdrawn</p>
              <p className="text-2xl font-bold text-gray-900">
                {consents.filter(c => !c.isActive).length}
              </p>
            </div>
          </div>
        </Card>
        <Card className="p-4">
          <div className="flex items-center">
            <User className="w-8 h-8 text-blue-600" />
            <div className="ml-4">
              <p className="text-sm font-medium text-gray-600">Total Subjects</p>
              <p className="text-2xl font-bold text-gray-900">
                {new Set(consents.map(c => c.subjectId)).size}
              </p>
            </div>
          </div>
        </Card>
      </div>
    </div>
  );
}

// Mock data for demonstration
const mockConsents: ConsentRecord[] = [
  {
    id: '1',
    subjectId: 'subject1',
    purpose: 'marketing',
    lawfulBasis: 'consent',
    consentDate: new Date('2024-01-15'),
    expiryDate: new Date('2025-01-15'),
    isActive: true,
    ipAddress: '192.168.1.100',
    userAgent: 'Mozilla/5.0...',
    consentMethod: 'explicit_opt_in',
    evidence: 'Checkbox checked on signup form'
  },
  {
    id: '2',
    subjectId: 'subject2',
    purpose: 'analytics',
    lawfulBasis: 'legitimate_interests',
    consentDate: new Date('2024-02-01'),
    expiryDate: new Date('2024-12-31'),
    isActive: true,
    ipAddress: '192.168.1.101',
    userAgent: 'Mozilla/5.0...',
    consentMethod: 'implied_consent'
  },
  {
    id: '3',
    subjectId: 'subject1',
    purpose: 'service_provision',
    lawfulBasis: 'contract',
    consentDate: new Date('2024-01-10'),
    isActive: false,
    ipAddress: '192.168.1.100',
    userAgent: 'Mozilla/5.0...',
    consentMethod: 'contractual_obligation',
    evidence: 'Service agreement signed'
  }
];

const mockSubjects: DataSubject[] = [
  {
    id: 'subject1',
    email: 'john.doe@example.com',
    name: 'John Doe',
    region: 'EU',
    createdAt: new Date('2024-01-01'),
    updatedAt: new Date('2024-01-01')
  },
  {
    id: 'subject2',
    email: 'jane.smith@example.com',
    name: 'Jane Smith',
    region: 'US',
    createdAt: new Date('2024-01-15'),
    updatedAt: new Date('2024-01-15')
  }
];