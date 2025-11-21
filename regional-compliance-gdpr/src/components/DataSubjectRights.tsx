import React, { useState, useEffect } from 'react';
import { 
  FileText, 
  Clock, 
  CheckCircle, 
  XCircle, 
  User,
  Download,
  Edit,
  Trash2,
  Plus,
  AlertTriangle,
  Search,
  Filter,
  Calendar,
  Send,
  Eye,
  Shield
} from 'lucide-react';
import { 
  DataSubjectRights as DataSubjectRightsType, 
  RightType, 
  RequestStatus,
  Region,
  VerificationMethod,
  DataSubject
} from '../types/compliance';
import { complianceService } from '../services/compliance-service';
import { getDataSubjectRights, getRegionalConfig } from '../config/regional-regulations';
import { Card } from './ui/card';
import { Button } from './ui/button';
import { Input } from './ui/input';
import { Badge } from './ui/badge';
import { Tabs, TabsContent, TabsList, TabsTrigger } from './ui/tabs';
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogTrigger } from './ui/dialog';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from './ui/select';
import { Textarea } from './ui/textarea';

interface DataSubjectRightsProps {
  region?: Region;
  subjectId?: string;
}

export default function DataSubjectRights({ region = 'GDPR', subjectId }: DataSubjectRightsProps) {
  const [requests, setRequests] = useState<DataSubjectRightsType[]>([]);
  const [subjects, setSubjects] = useState<DataSubject[]>([]);
  const [loading, setLoading] = useState(true);
  const [searchTerm, setSearchTerm] = useState('');
  const [selectedRequestType, setSelectedRequestType] = useState<RightType | 'all'>('all');
  const [selectedStatus, setSelectedStatus] = useState<RequestStatus | 'all'>('all');
  const [showNewRequestDialog, setShowNewRequestDialog] = useState(false);
  const [selectedRequest, setSelectedRequest] = useState<DataSubjectRightsType | null>(null);

  // Form state for new request
  const [newRequest, setNewRequest] = useState({
    subjectId: subjectId || '',
    requestType: 'access' as RightType,
    details: '',
    verificationMethod: 'email_verification' as VerificationMethod
  });

  useEffect(() => {
    loadRequests();
    if (!subjectId) {
      loadSubjects();
    }
  }, [region, subjectId]);

  const loadRequests = async () => {
    try {
      setLoading(true);
      const data = await complianceService.getDataSubjectRequests(subjectId);
      setRequests(data.sort((a, b) => 
        new Date(b.requestDate).getTime() - new Date(a.requestDate).getTime()
      ));
      setLoading(false);
    } catch (error) {
      console.error('Error loading requests:', error);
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

  const handleSubmitRequest = async () => {
    try {
      const requestData = {
        ...newRequest,
        evidence: []
      };

      await complianceService.submitDataSubjectRequest(requestData);
      setShowNewRequestDialog(false);
      setNewRequest({
        subjectId: subjectId || '',
        requestType: 'access',
        details: '',
        verificationMethod: 'email_verification'
      });
      
      await loadRequests();
    } catch (error) {
      console.error('Error submitting request:', error);
    }
  };

  const handleProcessRequest = async (requestId: string, status: RequestStatus, resolution?: string) => {
    try {
      await complianceService.processDataSubjectRequest(requestId, status, resolution);
      await loadRequests();
    } catch (error) {
      console.error('Error processing request:', error);
    }
  };

  const getRequestStatus = (status: RequestStatus) => {
    switch (status) {
      case 'pending': return { color: 'bg-yellow-100 text-yellow-800', icon: Clock };
      case 'in_progress': return { color: 'bg-blue-100 text-blue-800', icon: Clock };
      case 'verified': return { color: 'bg-purple-100 text-purple-800', icon: Shield };
      case 'completed': return { color: 'bg-green-100 text-green-800', icon: CheckCircle };
      case 'rejected': return { color: 'bg-red-100 text-red-800', icon: XCircle };
      case 'partial_completion': return { color: 'bg-orange-100 text-orange-800', icon: AlertTriangle };
      case 'extended': return { color: 'bg-gray-100 text-gray-800', icon: Clock };
      default: return { color: 'bg-gray-100 text-gray-800', icon: Clock };
    }
  };

  const getRightsForRegion = () => getDataSubjectRights(region);

  const getRequestTypeIcon = (requestType: RightType) => {
    switch (requestType) {
      case 'access': return '🔍';
      case 'rectification': return '✏️';
      case 'erasure': return '🗑️';
      case 'portability': return '📤';
      case 'restriction': return '⏸️';
      case 'objection': return '❌';
      case 'automated_decision_profiling': return '🤖';
      case 'consent_withdrawal': return '🚫';
      default: return '📋';
    }
  };

  const isOverdue = (request: DataSubjectRightsType) => {
    const rights = getRightsForRegion();
    const rightRule = rights.find(r => r.right === request.requestType);
    if (!rightRule || request.status === 'completed' || request.status === 'rejected') return false;
    
    const deadline = new Date(request.requestDate);
    deadline.setDate(deadline.getDate() + rightRule.timeLimit);
    return new Date() > deadline;
  };

  const getDaysRemaining = (request: DataSubjectRightsType) => {
    const rights = getRightsForRegion();
    const rightRule = rights.find(r => r.right === request.requestType);
    if (!rightRule) return null;
    
    const deadline = new Date(request.requestDate);
    deadline.setDate(deadline.getDate() + rightRule.timeLimit);
    const daysRemaining = Math.ceil((deadline.getTime() - new Date().getTime()) / (1000 * 60 * 60 * 24));
    return daysRemaining;
  };

  const filteredRequests = requests.filter(request => {
    const subject = subjects.find(s => s.id === request.subjectId);
    const subjectName = subject?.name || subject?.email || '';
    const matchesSearch = subjectName.toLowerCase().includes(searchTerm.toLowerCase()) ||
                         request.requestType.toLowerCase().includes(searchTerm.toLowerCase()) ||
                         request.details.toLowerCase().includes(searchTerm.toLowerCase());
    const matchesRequestType = selectedRequestType === 'all' || request.requestType === selectedRequestType;
    const matchesStatus = selectedStatus === 'all' || request.status === selectedStatus;

    return matchesSearch && matchesRequestType && matchesStatus;
  });

  const rights = getRightsForRegion();
  const regionalConfig = getRegionalConfig(region);

  if (loading) {
    return (
      <div className="flex items-center justify-center h-64">
        <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-blue-600"></div>
        <span className="ml-2">Loading data subject requests...</span>
      </div>
    );
  }

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex justify-between items-center">
        <div>
          <h1 className="text-3xl font-bold text-gray-900">Data Subject Rights</h1>
          <p className="text-gray-600 mt-2">
            Manage rights requests across {region} - {regionalConfig?.applicableLaws[0]}
          </p>
        </div>
        <Button onClick={() => setShowNewRequestDialog(true)}>
          <Plus className="w-4 h-4 mr-2" />
          Submit New Request
        </Button>
      </div>

      {/* Regional Info */}
      <Card className="p-4 bg-green-50 border-green-200">
        <div className="flex items-center">
          <Shield className="w-5 h-5 text-green-600 mr-3" />
          <div>
            <h3 className="font-semibold text-green-900">Applicable Rights in {region}</h3>
            <p className="text-sm text-green-700">
              {rights.length} types of rights available • Response time: {rights[0]?.timeLimit || 30} days
            </p>
          </div>
        </div>
      </Card>

      {/* Summary Cards */}
      <div className="grid grid-cols-1 md:grid-cols-5 gap-4">
        <Card className="p-4">
          <div className="flex items-center">
            <Clock className="w-8 h-8 text-yellow-600" />
            <div className="ml-4">
              <p className="text-sm font-medium text-gray-600">Pending</p>
              <p className="text-2xl font-bold text-gray-900">
                {requests.filter(r => r.status === 'pending').length}
              </p>
            </div>
          </div>
        </Card>
        <Card className="p-4">
          <div className="flex items-center">
            <AlertTriangle className="w-8 h-8 text-red-600" />
            <div className="ml-4">
              <p className="text-sm font-medium text-gray-600">Overdue</p>
              <p className="text-2xl font-bold text-gray-900">
                {requests.filter(r => isOverdue(r)).length}
              </p>
            </div>
          </div>
        </Card>
        <Card className="p-4">
          <div className="flex items-center">
            <CheckCircle className="w-8 h-8 text-green-600" />
            <div className="ml-4">
              <p className="text-sm font-medium text-gray-600">Completed</p>
              <p className="text-2xl font-bold text-gray-900">
                {requests.filter(r => r.status === 'completed').length}
              </p>
            </div>
          </div>
        </Card>
        <Card className="p-4">
          <div className="flex items-center">
            <XCircle className="w-8 h-8 text-red-600" />
            <div className="ml-4">
              <p className="text-sm font-medium text-gray-600">Rejected</p>
              <p className="text-2xl font-bold text-gray-900">
                {requests.filter(r => r.status === 'rejected').length}
              </p>
            </div>
          </div>
        </Card>
        <Card className="p-4">
          <div className="flex items-center">
            <User className="w-8 h-8 text-blue-600" />
            <div className="ml-4">
              <p className="text-sm font-medium text-gray-600">Total Requests</p>
              <p className="text-2xl font-bold text-gray-900">
                {requests.length}
              </p>
            </div>
          </div>
        </Card>
      </div>

      {/* Filters and Search */}
      <Card className="p-4">
        <div className="flex flex-wrap gap-4 items-center">
          <div className="flex-1 min-w-64">
            <div className="relative">
              <Search className="absolute left-3 top-1/2 transform -translate-y-1/2 text-gray-400 w-4 h-4" />
              <Input
                placeholder="Search by subject, request type, or details..."
                value={searchTerm}
                onChange={(e) => setSearchTerm(e.target.value)}
                className="pl-10"
              />
            </div>
          </div>
          <Select value={selectedRequestType} onValueChange={(value: any) => setSelectedRequestType(value)}>
            <SelectTrigger className="w-48">
              <SelectValue placeholder="Filter by request type" />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="all">All Request Types</SelectItem>
              {rights.map((right) => (
                <SelectItem key={right.right} value={right.right}>
                  {right.right.replace('_', ' ').toUpperCase()}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
          <Select value={selectedStatus} onValueChange={(value: any) => setSelectedStatus(value)}>
            <SelectTrigger className="w-48">
              <SelectValue placeholder="Filter by status" />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="all">All Status</SelectItem>
              <SelectItem value="pending">Pending</SelectItem>
              <SelectItem value="in_progress">In Progress</SelectItem>
              <SelectItem value="verified">Verified</SelectItem>
              <SelectItem value="completed">Completed</SelectItem>
              <SelectItem value="rejected">Rejected</SelectItem>
              <SelectItem value="partial_completion">Partial</SelectItem>
              <SelectItem value="extended">Extended</SelectItem>
            </SelectContent>
          </Select>
          <Button variant="outline">
            <Download className="w-4 h-4 mr-2" />
            Export
          </Button>
        </div>
      </Card>

      {/* Requests List */}
      <div className="space-y-4">
        {filteredRequests.length === 0 ? (
          <Card className="p-8 text-center">
            <FileText className="w-12 h-12 text-gray-400 mx-auto mb-4" />
            <h3 className="text-lg font-semibold text-gray-900">No requests found</h3>
            <p className="text-gray-600 mt-2">
              {searchTerm || selectedRequestType !== 'all' || selectedStatus !== 'all' 
                ? 'Try adjusting your filters'
                : 'No data subject rights requests have been submitted yet'}
            </p>
          </Card>
        ) : (
          filteredRequests.map((request) => {
            const subject = subjects.find(s => s.id === request.subjectId);
            const status = getRequestStatus(request.status);
            const StatusIcon = status.icon;
            const overdue = isOverdue(request);
            const daysRemaining = getDaysRemaining(request);

            return (
              <Card key={request.id} className={`p-6 ${overdue ? 'border-red-300 bg-red-50' : ''}`}>
                <div className="flex items-start justify-between">
                  <div className="flex items-start space-x-4">
                    <div className="text-2xl">{getRequestTypeIcon(request.requestType)}</div>
                    <div className="flex-1">
                      <div className="flex items-center space-x-3 mb-2">
                        <h3 className="text-lg font-semibold text-gray-900">
                          {subject?.name || subject?.email || 'Unknown Subject'}
                        </h3>
                        <Badge className={status.color}>
                          <StatusIcon className="w-3 h-3 mr-1" />
                          {request.status.replace('_', ' ')}
                        </Badge>
                        {overdue && (
                          <Badge className="bg-red-100 text-red-800">
                            <AlertTriangle className="w-3 h-3 mr-1" />
                            OVERDUE
                          </Badge>
                        )}
                      </div>
                      
                      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4 text-sm mb-3">
                        <div>
                          <p className="text-gray-600">Request Type</p>
                          <p className="font-medium capitalize">{request.requestType.replace('_', ' ')}</p>
                        </div>
                        <div>
                          <p className="text-gray-600">Request Date</p>
                          <p className="font-medium">
                            {new Date(request.requestDate).toLocaleDateString()}
                          </p>
                        </div>
                        <div>
                          <p className="text-gray-600">Verification Method</p>
                          <p className="font-medium capitalize">{request.verificationMethod.replace('_', ' ')}</p>
                        </div>
                        <div>
                          <p className="text-gray-600">Time Remaining</p>
                          <p className={`font-medium ${daysRemaining !== null && daysRemaining <= 7 ? 'text-red-600' : ''}`}>
                            {daysRemaining !== null ? `${daysRemaining} days` : 'N/A'}
                          </p>
                        </div>
                      </div>

                      <div className="mb-3">
                        <p className="text-gray-600 text-sm">Details</p>
                        <p className="text-sm">{request.details}</p>
                      </div>

                      {request.resolutionNotes && (
                        <div className="mb-3">
                          <p className="text-gray-600 text-sm">Resolution Notes</p>
                          <p className="text-sm bg-gray-50 p-2 rounded">{request.resolutionNotes}</p>
                        </div>
                      )}

                      {request.evidence.length > 0 && (
                        <div className="mb-3">
                          <p className="text-gray-600 text-sm">Evidence Files</p>
                          <div className="flex space-x-2">
                            {request.evidence.map((evidence, index) => (
                              <Button key={index} variant="outline" size="sm">
                                <FileText className="w-3 h-3 mr-1" />
                                File {index + 1}
                              </Button>
                            ))}
                          </div>
                        </div>
                      )}
                    </div>
                  </div>
                  
                  <div className="flex flex-col space-y-2">
                    <Button 
                      variant="outline" 
                      size="sm"
                      onClick={() => setSelectedRequest(request)}
                    >
                      <Eye className="w-3 h-3 mr-1" />
                      View Details
                    </Button>
                    
                    {request.status === 'pending' && (
                      <>
                        <Button 
                          size="sm"
                          onClick={() => handleProcessRequest(request.id, 'in_progress')}
                        >
                          <Send className="w-3 h-3 mr-1" />
                          Start Processing
                        </Button>
                        <Button 
                          variant="destructive" 
                          size="sm"
                          onClick={() => handleProcessRequest(request.id, 'rejected', 'Request rejected - insufficient verification')}
                        >
                          <XCircle className="w-3 h-3 mr-1" />
                          Reject
                        </Button>
                      </>
                    )}
                    
                    {request.status === 'in_progress' && (
                      <>
                        <Button 
                          size="sm"
                          onClick={() => handleProcessRequest(request.id, 'completed', 'Request completed successfully')}
                        >
                          <CheckCircle className="w-3 h-3 mr-1" />
                          Complete
                        </Button>
                        <Button 
                          variant="outline" 
                          size="sm"
                          onClick={() => handleProcessRequest(request.id, 'extended', 'Extended for additional review')}
                        >
                          <Clock className="w-3 h-3 mr-1" />
                          Extend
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

      {/* New Request Dialog */}
      <Dialog open={showNewRequestDialog} onOpenChange={setShowNewRequestDialog}>
        <DialogContent className="max-w-2xl">
          <DialogHeader>
            <DialogTitle>Submit New Data Subject Rights Request</DialogTitle>
          </DialogHeader>
          <div className="space-y-6">
            <div className="grid grid-cols-2 gap-4">
              <div>
                <label className="text-sm font-medium text-gray-700">Data Subject</label>
                <Select 
                  value={newRequest.subjectId} 
                  onValueChange={(value) => setNewRequest({...newRequest, subjectId: value})}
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
                <label className="text-sm font-medium text-gray-700">Request Type</label>
                <Select 
                  value={newRequest.requestType} 
                  onValueChange={(value: RightType) => setNewRequest({...newRequest, requestType: value})}
                >
                  <SelectTrigger>
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    {rights.map((right) => (
                      <SelectItem key={right.right} value={right.right}>
                        {right.right.replace('_', ' ').toUpperCase()}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>
            </div>

            <div>
              <label className="text-sm font-medium text-gray-700">Verification Method</label>
              <Select 
                value={newRequest.verificationMethod} 
                onValueChange={(value: VerificationMethod) => setNewRequest({...newRequest, verificationMethod: value})}
              >
                <SelectTrigger>
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="email_verification">Email Verification</SelectItem>
                  <SelectItem value="phone_verification">Phone Verification</SelectItem>
                  <SelectItem value="identity_document">Identity Document</SelectItem>
                  <SelectItem value="security_questions">Security Questions</SelectItem>
                  <SelectItem value="multi_factor_auth">Multi-factor Authentication</SelectItem>
                </SelectContent>
              </Select>
            </div>

            <div>
              <label className="text-sm font-medium text-gray-700">Request Details</label>
              <Textarea
                className="w-full p-3 border border-gray-300 rounded-md"
                rows={4}
                value={newRequest.details}
                onChange={(e) => setNewRequest({...newRequest, details: e.target.value})}
                placeholder="Provide specific details about the request..."
              />
            </div>

            <div className="flex justify-end space-x-3">
              <Button variant="outline" onClick={() => setShowNewRequestDialog(false)}>
                Cancel
              </Button>
              <Button onClick={handleSubmitRequest}>
                Submit Request
              </Button>
            </div>
          </div>
        </DialogContent>
      </Dialog>
    </div>
  );
}

// Mock data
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