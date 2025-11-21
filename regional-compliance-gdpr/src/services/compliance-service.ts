import { 
  DataSubject, 
  ConsentRecord, 
  DataProcessing, 
  DataSubjectRights,
  AuditLog,
  ComplianceFramework,
  PrivacyImpactAssessment,
  ComplianceDashboard,
  ComplianceAlert,
  RegionalCompliance,
  Region,
  ComplianceStandard,
  RightType,
  RequestStatus
} from '../types/compliance';
import { 
  getRegionalConfig,
  getDataSubjectRights as getRightsForRegion,
  getBreachNotificationRequirements,
  REGULATIONS_CONFIG
} from '../config/regional-regulations';

export class ComplianceService {
  private supabaseUrl = import.meta.env.VITE_SUPABASE_URL;
  private supabaseKey = import.meta.env.VITE_SUPABASE_ANON_KEY;

  // Data Subject Management
  async createDataSubject(subject: Omit<DataSubject, 'id' | 'createdAt' | 'updatedAt'>): Promise<DataSubject> {
    const response = await fetch(`${this.supabaseUrl}/functions/v1/data-subject-manager`, {
      method: 'POST',
      headers: {
        'Authorization': `Bearer ${this.supabaseKey}`,
        'Content-Type': 'application/json'
      },
      body: JSON.stringify({
        action: 'create_subject',
        data: subject
      })
    });

    if (!response.ok) {
      throw new Error('Failed to create data subject');
    }

    return response.json();
  }

  async getDataSubject(id: string): Promise<DataSubject> {
    const response = await fetch(`${this.supabaseUrl}/functions/v1/data-subject-manager`, {
      method: 'POST',
      headers: {
        'Authorization': `Bearer ${this.supabaseKey}`,
        'Content-Type': 'application/json'
      },
      body: JSON.stringify({
        action: 'get_subject',
        subjectId: id
      })
    });

    if (!response.ok) {
      throw new Error('Failed to fetch data subject');
    }

    return response.json();
  }

  async updateDataSubject(id: string, updates: Partial<DataSubject>): Promise<DataSubject> {
    const response = await fetch(`${this.supabaseUrl}/functions/v1/data-subject-manager`, {
      method: 'POST',
      headers: {
        'Authorization': `Bearer ${this.supabaseKey}`,
        'Content-Type': 'application/json'
      },
      body: JSON.stringify({
        action: 'update_subject',
        subjectId: id,
        data: updates
      })
    });

    if (!response.ok) {
      throw new Error('Failed to update data subject');
    }

    return response.json();
  }

  // Consent Management
  async recordConsent(consent: Omit<ConsentRecord, 'id'>): Promise<ConsentRecord> {
    const response = await fetch(`${this.supabaseUrl}/functions/v1/consent-manager`, {
      method: 'POST',
      headers: {
        'Authorization': `Bearer ${this.supabaseKey}`,
        'Content-Type': 'application/json'
      },
      body: JSON.stringify({
        action: 'record_consent',
        data: consent
      })
    });

    if (!response.ok) {
      throw new Error('Failed to record consent');
    }

    const result = await response.json();
    
    // Log consent action
    await this.logAuditEvent({
      subjectId: consent.subjectId,
      action: 'consent_granted',
      resource: 'consent_record',
      details: { consentId: result.id, purpose: consent.purpose },
      ipAddress: this.getClientIP(),
      userAgent: navigator.userAgent,
      region: this.getUserRegion(),
      complianceFramework: ['GDPR', 'CCPA', 'LGPD']
    });

    return result;
  }

  async withdrawConsent(subjectId: string, purpose: string, method: string): Promise<void> {
    const response = await fetch(`${this.supabaseUrl}/functions/v1/consent-manager`, {
      method: 'POST',
      headers: {
        'Authorization': `Bearer ${this.supabaseKey}`,
        'Content-Type': 'application/json'
      },
      body: JSON.stringify({
        action: 'withdraw_consent',
        subjectId,
        purpose,
        method
      })
    });

    if (!response.ok) {
      throw new Error('Failed to withdraw consent');
    }

    // Log consent withdrawal
    await this.logAuditEvent({
      subjectId,
      action: 'consent_withdrawn',
      resource: 'consent_record',
      details: { purpose, method },
      ipAddress: this.getClientIP(),
      userAgent: navigator.userAgent,
      region: this.getUserRegion(),
      complianceFramework: ['GDPR', 'CCPA', 'LGPD']
    });
  }

  async getConsentRecord(subjectId: string, purpose: string): Promise<ConsentRecord> {
    const response = await fetch(`${this.supabaseUrl}/functions/v1/consent-manager`, {
      method: 'POST',
      headers: {
        'Authorization': `Bearer ${this.supabaseKey}`,
        'Content-Type': 'application/json'
      },
      body: JSON.stringify({
        action: 'get_consent',
        subjectId,
        purpose
      })
    });

    if (!response.ok) {
      throw new Error('Failed to fetch consent record');
    }

    return response.json();
  }

  // Data Subject Rights
  async submitDataSubjectRequest(request: Omit<DataSubjectRights, 'id' | 'requestDate' | 'status'>): Promise<DataSubjectRights> {
    const regionalConfig = getRegionalConfig(this.getUserRegion());
    if (!regionalConfig) {
      throw new Error('Regional compliance configuration not found');
    }

    const rightsForRegion = getRightsForRegion(this.getUserRegion());
    const requiredRight = rightsForRegion.find(right => right.right === request.requestType);
    
    if (!requiredRight) {
      throw new Error(`Right type ${request.requestType} not applicable in this region`);
    }

    const response = await fetch(`${this.supabaseUrl}/functions/v1/data-subject-rights-manager`, {
      method: 'POST',
      headers: {
        'Authorization': `Bearer ${this.supabaseKey}`,
        'Content-Type': 'application/json'
      },
      body: JSON.stringify({
        action: 'submit_request',
        data: request,
        timeLimit: requiredRight.timeLimit
      })
    });

    if (!response.ok) {
      throw new Error('Failed to submit data subject request');
    }

    const result = await response.json();
    
    // Log data subject request
    await this.logAuditEvent({
      subjectId: request.subjectId,
      action: 'data_request',
      resource: 'data_subject_rights',
      resourceId: result.id,
      details: { requestType: request.requestType },
      ipAddress: this.getClientIP(),
      userAgent: navigator.userAgent,
      region: this.getUserRegion(),
      complianceFramework: regionalConfig.frameworks
    });

    return result;
  }

  async processDataSubjectRequest(requestId: string, status: RequestStatus, resolution?: string): Promise<DataSubjectRights> {
    const response = await fetch(`${this.supabaseUrl}/functions/v1/data-subject-rights-manager`, {
      method: 'POST',
      headers: {
        'Authorization': `Bearer ${this.supabaseKey}`,
        'Content-Type': 'application/json'
      },
      body: JSON.stringify({
        action: 'process_request',
        requestId,
        status,
        resolution
      })
    });

    if (!response.ok) {
      throw new Error('Failed to process data subject request');
    }

    return response.json();
  }

  async getDataSubjectRequests(subjectId?: string, status?: RequestStatus): Promise<DataSubjectRights[]> {
    const params = new URLSearchParams();
    if (subjectId) params.append('subjectId', subjectId);
    if (status) params.append('status', status);

    const response = await fetch(`${this.supabaseUrl}/functions/v1/data-subject-rights-manager?${params}`, {
      method: 'GET',
      headers: {
        'Authorization': `Bearer ${this.supabaseKey}`,
        'Content-Type': 'application/json'
      }
    });

    if (!response.ok) {
      throw new Error('Failed to fetch data subject requests');
    }

    return response.json();
  }

  // Data Processing Management
  async createDataProcessing(processing: Omit<DataProcessing, 'id'>): Promise<DataProcessing> {
    // Validate privacy impact assessment for high-risk processing
    if (this.isHighRiskProcessing(processing)) {
      await this.validatePrivacyImpactAssessment(processing);
    }

    const response = await fetch(`${this.supabaseUrl}/functions/v1/data-processing-manager`, {
      method: 'POST',
      headers: {
        'Authorization': `Bearer ${this.supabaseKey}`,
        'Content-Type': 'application/json'
      },
      body: JSON.stringify({
        action: 'create_processing',
        data: processing
      })
    });

    if (!response.ok) {
      throw new Error('Failed to create data processing record');
    }

    return response.json();
  }

  async updateDataProcessing(id: string, updates: Partial<DataProcessing>): Promise<DataProcessing> {
    const response = await fetch(`${this.supabaseUrl}/functions/v1/data-processing-manager`, {
      method: 'POST',
      headers: {
        'Authorization': `Bearer ${this.supabaseKey}`,
        'Content-Type': 'application/json'
      },
      body: JSON.stringify({
        action: 'update_processing',
        processingId: id,
        data: updates
      })
    });

    if (!response.ok) {
      throw new Error('Failed to update data processing record');
    }

    return response.json();
  }

  private isHighRiskProcessing(processing: DataProcessing): boolean {
    // Logic to determine if processing is high-risk
    return processing.dataType === 'health_data' || 
           processing.dataType === 'biometric_data' ||
           processing.dataType === 'children_data' ||
           processing.purpose === 'profiling' ||
           processing.purpose === 'automated_decision_making';
  }

  private async validatePrivacyImpactAssessment(processing: DataProcessing): Promise<void> {
    // Check if PIA is required and exists
    const response = await fetch(`${this.supabaseUrl}/functions/v1/pia-manager`, {
      method: 'POST',
      headers: {
        'Authorization': `Bearer ${this.supabaseKey}`,
        'Content-Type': 'application/json'
      },
      body: JSON.stringify({
        action: 'validate_pia_required',
        processing
      })
    });

    if (!response.ok) {
      throw new Error('Privacy Impact Assessment required but not found');
    }
  }

  // Audit Logging
  async logAuditEvent(event: Omit<AuditLog, 'id' | 'timestamp'>): Promise<void> {
    const response = await fetch(`${this.supabaseUrl}/functions/v1/audit-logger`, {
      method: 'POST',
      headers: {
        'Authorization': `Bearer ${this.supabaseKey}`,
        'Content-Type': 'application/json'
      },
      body: JSON.stringify({
        action: 'log_event',
        data: {
          ...event,
          timestamp: new Date()
        }
      })
    });

    if (!response.ok) {
      console.error('Failed to log audit event');
    }
  }

  async getAuditLogs(filters?: {
    subjectId?: string;
    action?: string;
    startDate?: Date;
    endDate?: Date;
    region?: Region;
    framework?: ComplianceStandard;
  }): Promise<AuditLog[]> {
    const params = new URLSearchParams();
    if (filters?.subjectId) params.append('subjectId', filters.subjectId);
    if (filters?.action) params.append('action', filters.action);
    if (filters?.startDate) params.append('startDate', filters.startDate.toISOString());
    if (filters?.endDate) params.append('endDate', filters.endDate.toISOString());
    if (filters?.region) params.append('region', filters.region);
    if (filters?.framework) params.append('framework', filters.framework);

    const response = await fetch(`${this.supabaseUrl}/functions/v1/audit-logger?${params}`, {
      method: 'GET',
      headers: {
        'Authorization': `Bearer ${this.supabaseKey}`,
        'Content-Type': 'application/json'
      }
    });

    if (!response.ok) {
      throw new Error('Failed to fetch audit logs');
    }

    return response.json();
  }

  // Privacy Impact Assessments
  async createPIA(pia: Omit<PrivacyImpactAssessment, 'id' | 'createdAt' | 'status'>): Promise<PrivacyImpactAssessment> {
    const response = await fetch(`${this.supabaseUrl}/functions/v1/pia-manager`, {
      method: 'POST',
      headers: {
        'Authorization': `Bearer ${this.supabaseKey}`,
        'Content-Type': 'application/json'
      },
      body: JSON.stringify({
        action: 'create_pia',
        data: {
          ...pia,
          createdAt: new Date(),
          status: 'draft' as const
        }
      })
    });

    if (!response.ok) {
      throw new Error('Failed to create Privacy Impact Assessment');
    }

    return response.json();
  }

  async approvePIA(id: string, approvedBy: string): Promise<PrivacyImpactAssessment> {
    const response = await fetch(`${this.supabaseUrl}/functions/v1/pia-manager`, {
      method: 'POST',
      headers: {
        'Authorization': `Bearer ${this.supabaseKey}`,
        'Content-Type': 'application/json'
      },
      body: JSON.stringify({
        action: 'approve_pia',
        piaId: id,
        approvedBy,
        approvedAt: new Date()
      })
    });

    if (!response.ok) {
      throw new Error('Failed to approve Privacy Impact Assessment');
    }

    return response.json();
  }

  // Dashboard and Compliance Monitoring
  async getComplianceDashboard(): Promise<ComplianceDashboard> {
    const response = await fetch(`${this.supabaseUrl}/functions/v1/compliance-dashboard`, {
      method: 'POST',
      headers: {
        'Authorization': `Bearer ${this.supabaseKey}`,
        'Content-Type': 'application/json'
      },
      body: JSON.stringify({
        action: 'get_dashboard',
        region: this.getUserRegion()
      })
    });

    if (!response.ok) {
      throw new Error('Failed to fetch compliance dashboard');
    }

    return response.json();
  }

  async getComplianceAlerts(): Promise<ComplianceAlert[]> {
    const response = await fetch(`${this.supabaseUrl}/functions/v1/compliance-dashboard`, {
      method: 'POST',
      headers: {
        'Authorization': `Bearer ${this.supabaseKey}`,
        'Content-Type': 'application/json'
      },
      body: JSON.stringify({
        action: 'get_alerts',
        region: this.getUserRegion()
      })
    });

    if (!response.ok) {
      throw new Error('Failed to fetch compliance alerts');
    }

    return response.json();
  }

  async generateComplianceReport(params: {
    frameworks: ComplianceStandard[];
    startDate: Date;
    endDate: Date;
    format: 'pdf' | 'csv' | 'json';
  }): Promise<string> {
    const response = await fetch(`${this.supabaseUrl}/functions/v1/compliance-report-generator`, {
      method: 'POST',
      headers: {
        'Authorization': `Bearer ${this.supabaseKey}`,
        'Content-Type': 'application/json'
      },
      body: JSON.stringify({
        action: 'generate_report',
        params
      })
    });

    if (!response.ok) {
      throw new Error('Failed to generate compliance report');
    }

    const result = await response.json();
    return result.reportUrl;
  }

  // Data Portability
  async exportDataSubjectData(subjectId: string, format: 'json' | 'csv' | 'xml'): Promise<string> {
    const response = await fetch(`${this.supabaseUrl}/functions/v1/data-export-manager`, {
      method: 'POST',
      headers: {
        'Authorization': `Bearer ${this.supabaseKey}`,
        'Content-Type': 'application/json'
      },
      body: JSON.stringify({
        action: 'export_data',
        subjectId,
        format
      })
    });

    if (!response.ok) {
      throw new Error('Failed to export subject data');
    }

    const result = await response.json();
    return result.exportUrl;
  }

  // Right to be Forgotten
  async deleteDataSubjectData(subjectId: string, reason: string): Promise<void> {
    const response = await fetch(`${this.supabaseUrl}/functions/v1/data-subject-rights-manager`, {
      method: 'POST',
      headers: {
        'Authorization': `Bearer ${this.supabaseKey}`,
        'Content-Type': 'application/json'
      },
      body: JSON.stringify({
        action: 'delete_subject_data',
        subjectId,
        reason
      })
    });

    if (!response.ok) {
      throw new Error('Failed to delete subject data');
    }

    // Log data deletion
    await this.logAuditEvent({
      subjectId,
      action: 'delete',
      resource: 'personal_data',
      details: { reason },
      ipAddress: this.getClientIP(),
      userAgent: navigator.userAgent,
      region: this.getUserRegion(),
      complianceFramework: ['GDPR', 'CCPA', 'LGPD']
    });
  }

  // Cross-border transfer validation
  async validateCrossBorderTransfer(
    origin: Region, 
    destination: Region, 
    dataTypes: string[]
  ): Promise<{ valid: boolean; mechanism?: string; safeguards?: string[] }> {
    const response = await fetch(`${this.supabaseUrl}/functions/v1/transfer-validator`, {
      method: 'POST',
      headers: {
        'Authorization': `Bearer ${this.supabaseKey}`,
        'Content-Type': 'application/json'
      },
      body: JSON.stringify({
        action: 'validate_transfer',
        origin,
        destination,
        dataTypes
      })
    });

    if (!response.ok) {
      throw new Error('Failed to validate cross-border transfer');
    }

    return response.json();
  }

  // Utility methods
  private getClientIP(): string {
    // In a real implementation, this would be obtained from the server
    return '127.0.0.1';
  }

  private getUserRegion(): Region {
    // In a real implementation, this would be determined based on user location or preference
    return 'GDPR';
  }

  // Compliance automation
  async automateConsentExpiryCheck(): Promise<void> {
    const response = await fetch(`${this.supabaseUrl}/functions/v1/compliance-automation`, {
      method: 'POST',
      headers: {
        'Authorization': `Bearer ${this.supabaseKey}`,
        'Content-Type': 'application/json'
      },
      body: JSON.stringify({
        action: 'check_consent_expiry'
      })
    });

    if (!response.ok) {
      throw new Error('Failed to check consent expiry');
    }
  }

  async automateDataRetentionCheck(): Promise<void> {
    const response = await fetch(`${this.supabaseUrl}/functions/v1/compliance-automation`, {
      method: 'POST',
      headers: {
        'Authorization': `Bearer ${this.supabaseKey}`,
        'Content-Type': 'application/json'
      },
      body: JSON.stringify({
        action: 'check_data_retention'
      })
    });

    if (!response.ok) {
      throw new Error('Failed to check data retention');
    }
  }

  async automateComplianceReport(): Promise<void> {
    const response = await fetch(`${this.supabaseUrl}/functions/v1/compliance-automation`, {
      method: 'POST',
      headers: {
        'Authorization': `Bearer ${this.supabaseKey}`,
        'Content-Type': 'application/json'
      },
      body: JSON.stringify({
        action: 'generate_automated_report'
      })
    });

    if (!response.ok) {
      throw new Error('Failed to generate automated compliance report');
    }
  }
}

export const complianceService = new ComplianceService();