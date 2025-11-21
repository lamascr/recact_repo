// Tipos de datos para el sistema de compliance regional
export interface DataSubject {
  id: string;
  email: string;
  name: string;
  phone?: string;
  address?: string;
  region: Region;
  createdAt: Date;
  updatedAt: Date;
}

export interface ConsentRecord {
  id: string;
  subjectId: string;
  purpose: DataPurpose;
  lawfulBasis: LegalBasis;
  consentDate: Date;
  expiryDate?: Date;
  isActive: boolean;
  ipAddress: string;
  userAgent: string;
  consentMethod: ConsentMethod;
  evidence?: string; // JSON string for consent evidence
}

export interface DataProcessing {
  id: string;
  subjectId: string;
  dataType: DataType;
  purpose: DataPurpose;
  lawfulBasis: LegalBasis;
  categories: DataCategory[];
  retentionPeriod: number; // in days
  startDate: Date;
  endDate?: Date;
  isActive: boolean;
  processor?: string;
  subProcessor?: string[];
  crossBorderTransfer?: boolean;
  transferMechanism?: TransferMechanism;
}

export interface DataSubjectRights {
  id: string;
  subjectId: string;
  requestType: RightType;
  requestDate: Date;
  status: RequestStatus;
  processedDate?: Date;
  responseDate?: Date;
  details: string;
  verificationMethod: VerificationMethod;
  evidence: string[]; // Array of file references
  resolutionNotes?: string;
}

export interface AuditLog {
  id: string;
  subjectId?: string;
  userId?: string;
  action: AuditAction;
  resource: string;
  resourceId?: string;
  details: Record<string, any>;
  ipAddress: string;
  userAgent: string;
  timestamp: Date;
  region: Region;
  complianceFramework: ComplianceFramework[];
  riskLevel: RiskLevel;
}

export interface ComplianceFramework {
  framework: ComplianceStandard;
  version: string;
  status: 'compliant' | 'non-compliant' | 'partial' | 'pending';
  lastAssessment: Date;
  nextAssessment: Date;
  controls: ComplianceControl[];
}

export interface ComplianceControl {
  id: string;
  framework: ComplianceStandard;
  controlId: string;
  title: string;
  description: string;
  category: ControlCategory;
  status: ControlStatus;
  evidence: string[];
  owner: string;
  lastTested: Date;
  nextTest: Date;
}

export interface PrivacyImpactAssessment {
  id: string;
  name: string;
  description: string;
  subjectId?: string; // For subject-specific PIAs
  scope: PIAScope;
  riskLevel: RiskLevel;
  processingTypes: DataProcessing[];
  mitigationMeasures: string[];
  status: PIAStatus;
  createdBy: string;
  createdAt: Date;
  approvedBy?: string;
  approvedAt?: Date;
  expiryDate: Date;
}

// Enumeraciones
export type Region = 
  | 'GDPR' | 'CCPA' | 'LGPD' | 'PIPEDA' | 'PDPA' | 'POPIA'
  | 'EU'  // European Union
  | 'CA'  // California
  | 'BR'  // Brazil
  | 'CA_PROV' // Canada (Provincial)
  | 'US'  // United States
  | 'UK'  // United Kingdom
  | 'AU'  // Australia
  | 'IN'  // India
  | 'CN'  // China
  | 'JP'  // Japan
  | 'OTHER'; // Other jurisdictions

export type DataPurpose = 
  | 'marketing'
  | 'analytics'
  | 'personalization'
  | 'service_provision'
  | 'legal_compliance'
  | 'security'
  | 'research'
  | 'profiling'
  | 'automated_decision_making'
  | 'legitimate_interest'
  | 'contract_performance'
  | 'consent_based';

export type LegalBasis = 
  | 'consent'
  | 'contract'
  | 'legal_obligation'
  | 'vital_interests'
  | 'public_task'
  | 'legitimate_interests'
  | 'opt_out'
  | 'notice_to_consumer'
  | 'business_purpose';

export type DataType =
  | 'personal_identifiers'
  | 'contact_information'
  | 'demographic_data'
  | 'behavioral_data'
  | 'technical_data'
  | 'location_data'
  | 'financial_data'
  | 'health_data'
  | 'biometric_data'
  | 'children_data';

export type DataCategory =
  | 'direct_identifiers'
  | 'indirect_identifiers'
  | 'sensitive_data'
  | 'special_categories'
  | 'children_data'
  | 'public_data'
  | 'derived_data'
  | 'anonymous_data';

export type ConsentMethod =
  | 'explicit_opt_in'
  | 'implied_consent'
  | 'notice_and_choice'
  | 'opt_out_mechanism'
  | 'cookie_consent'
  | 'pre_ticked_box'
  | 'silence_or_inactivity'
  | 'contractual_obligation';

export type RightType =
  | 'access'
  | 'rectification'
  | 'erasure'
  | 'portability'
  | 'restriction'
  | 'objection'
  | 'automated_decision_profiling'
  | 'consent_withdrawal'
  | 'data_transfer'
  | 'right_to_know'
  | 'deletion'
  | 'limit_sensitive_data'
  | 'information_about_sharing'
  | 'withdraw_consent'
  | 'complain'
  | 'grievance_redressal'
  | 'opt_out'
  | 'opt_in';

export type RequestStatus =
  | 'pending'
  | 'in_progress'
  | 'verified'
  | 'completed'
  | 'rejected'
  | 'partial_completion'
  | 'extended';

export type VerificationMethod =
  | 'identity_document'
  | 'email_verification'
  | 'phone_verification'
  | 'security_questions'
  | 'biometric'
  | 'multi_factor_auth'
  | 'notarized_letter'
  | 'power_of_attorney';

export type AuditAction =
  | 'create'
  | 'read'
  | 'update'
  | 'delete'
  | 'export'
  | 'consent_granted'
  | 'consent_withdrawn'
  | 'data_request'
  | 'data_breach'
  | 'cross_border_transfer'
  | 'automated_decision'
  | 'profiling_activity';

export type ComplianceStandard =
  | 'GDPR'
  | 'CCPA'
  | 'LGPD'
  | 'PIPEDA'
  | 'PDPA_SINGAPORE'
  | 'PDPA_THAILAND'
  | 'APP_ACT_AUSTRALIA'
  | 'DPDP_INDIA'
  | 'PIPL_CHINA'
  | 'APPI_JAPAN'
  | 'UK_GDPR'
  | 'FTC_PRIVACY_RULE'
  | 'COPPA'
  | 'SOX'
  | 'ISO27001'
  | 'NIST_PRIVACY_FRAMEWORK'
  | 'PCI_DSS';

export type RiskLevel = 'low' | 'medium' | 'high' | 'critical';

export type ControlCategory =
  | 'data_governance'
  | 'consent_management'
  | 'data_subject_rights'
  | 'privacy_by_design'
  | 'security_controls'
  | 'breach_management'
  | 'cross_border_transfers'
  | 'record_keeping'
  | 'impact_assessment'
  | 'incident_response';

export type ControlStatus =
  | 'implemented'
  | 'partially_implemented'
  | 'not_implemented'
  | 'in_progress'
  | 'needs_attention'
  | 'non_compliant';

export type TransferMechanism =
  | 'adequacy_decision'
  | 'standard_contractual_clauses'
  | 'binding_corporate_rules'
  | 'certification'
  | 'codes_of_conduct'
  | 'bcr_for_suppliers';

export type PIAScope =
  | 'new_processing'
  | 'existing_processing_modification'
  | 'new_technology'
  | 'system_migration'
  | 'vendor_change'
  | 'policy_change';

export type PIAStatus =
  | 'draft'
  | 'under_review'
  | 'approved'
  | 'rejected'
  | 'expired'
  | 'undergoing_changes';

// Interfaces para configuración regional
export interface RegionalCompliance {
  region: Region;
  frameworks: ComplianceStandard[];
  applicableLaws: string[];
  consentRequirements: ConsentRequirement[];
  dataSubjectRights: DataSubjectRight[];
  dataRetentionRules: RetentionRule[];
  breachNotificationRequirements: BreachRequirement[];
  crossBorderTransferRules: TransferRule[];
  penalties: PenaltyInfo;
}

export interface ConsentRequirement {
  type: ConsentMethod;
  conditions: string[];
  documentation: string[];
  renewalRequired: boolean;
  renewalPeriod?: number; // in days
}

export interface DataSubjectRight {
  right: RightType;
  timeLimit: number; // in days
  exemptions?: string[];
  verificationRequired: boolean;
  feeCharged: boolean;
  format: 'any' | 'electronic' | 'written';
}

export interface RetentionRule {
  dataType: DataType;
  purpose: DataPurpose;
  retentionPeriod: number; // in days
  deletionMethod: 'delete' | 'anonymize' | 'pseudonymize';
  exceptions?: string[];
}

export interface BreachRequirement {
  notificationTo: 'supervisory_authority' | 'data_subjects' | 'both';
  timeLimit: number; // in hours
  method: string[];
  format: string[];
  publicDisclosure: boolean;
  minimumBreach: number; // minimum number of affected subjects
}

export interface TransferRule {
  destination: Region;
  mechanism: TransferMechanism;
  adequacyStatus: boolean;
  safeguards?: string[];
  contractualRequirements: string[];
}

export interface PenaltyInfo {
  administrativeFine: {
    tier1: { max: number; min?: number };
    tier2: { max: number; min?: number };
  };
  criminalPenalties: boolean;
  civilRemedies: boolean;
  privateRightOfAction: boolean;
}

// Dashboard y métricas
export interface ComplianceDashboard {
  overallScore: number;
  frameworkScores: Record<ComplianceStandard, number>;
  activeDataSubjects: number;
  pendingRequests: number;
  overdueRequests: number;
  riskExposure: RiskLevel;
  lastAssessment: Date;
  nextAssessment: Date;
  trend: 'improving' | 'stable' | 'declining';
  alerts: ComplianceAlert[];
  metrics: ComplianceMetrics;
}

export interface ComplianceAlert {
  id: string;
  severity: 'low' | 'medium' | 'high' | 'critical';
  type: AlertType;
  message: string;
  framework: ComplianceStandard;
  createdAt: Date;
  resolvedAt?: Date;
  actions: AlertAction[];
}

export type AlertType =
  | 'expiring_consent'
  | 'overdue_request'
  | 'data_breach'
  | 'cross_border_violation'
  | 'retention_period_exceeded'
  | 'missing_pi a'
  | 'control_failure'
  | 'policy_violation';

export type AlertAction =
  | 'notify_admin'
  | 'auto_extend_request'
  | 'flag_for_review'
  | 'suspend_processing'
  | 'require_approval';

export interface ComplianceMetrics {
  consentRate: number;
  requestResponseTime: number; // average in days
  dataSubjectSatisfaction: number;
  complianceBreaches: number;
  trainingCompletion: number;
  riskMitigationRate: number;
}

// Configuración del sistema
export interface ComplianceConfig {
  organization: OrganizationConfig;
  technical: TechnicalConfig;
  operational: OperationalConfig;
  legal: LegalConfig;
}

export interface OrganizationConfig {
  name: string;
  dpo: DataProtectionOfficer;
  dataProtectionContact: ContactInfo;
  supervisoryAuthority: ContactInfo;
  primaryRegion: Region;
  additionalRegions: Region[];
  dataInventory: DataInventory;
}

export interface DataProtectionOfficer {
  name: string;
  email: string;
  phone?: string;
  qualifications: string[];
  certifications: string[];
}

export interface ContactInfo {
  name?: string;
  email: string;
  phone?: string;
  address?: string;
  website?: string;
}

export interface DataInventory {
  processingActivities: DataProcessing[];
  dataCategories: DataCategory[];
  retentionSchedules: RetentionRule[];
  crossBorderTransfers: CrossBorderTransfer[];
}

export interface CrossBorderTransfer {
  id: string;
  destination: Region;
  purpose: DataPurpose;
  dataTypes: DataType[];
  transferMechanism: TransferMechanism;
  safeguards: string[];
  safeguardsInPlace: boolean;
  adequacyStatus: boolean;
}

export interface TechnicalConfig {
  encryption: {
    algorithm: string;
    keyLength: number;
    atRest: boolean;
    inTransit: boolean;
    keyManagement: string;
  };
  accessControls: {
    authenticationMethod: string[];
    authorizationModel: string;
    mfa: boolean;
    sessionTimeout: number;
  };
  auditLogging: {
    enabled: boolean;
    logLevel: string;
    retention: number; // in days
    realTimeMonitoring: boolean;
  };
  dataResidency: {
    primary: Region;
    backups: Region[];
    processing: Region[];
  };
}

export interface OperationalConfig {
  procedures: {
    dataSubjectRights: string;
    breachResponse: string;
    consentManagement: string;
    privacyImpactAssessment: string;
    vendorManagement: string;
  };
  training: {
    frequency: number; // in months
    modules: string[];
    certification: boolean;
  };
  monitoring: {
    automated: boolean;
    frequency: number; // in hours
    alerts: AlertType[];
  };
  documentation: {
    required: string[];
    retention: number; // in years
    format: string;
  };
}

export interface LegalConfig {
  applicableLaws: {
    framework: ComplianceStandard;
    jurisdiction: Region;
    effectiveDate: Date;
    lastUpdate: Date;
  }[];
  contracts: {
    processors: ProcessorContract[];
    subProcessors: SubProcessorContract[];
    dataTransferAgreements: DataTransferAgreement[];
  };
  policies: {
    privacy: string;
    cookie: string;
    retention: string;
    security: string;
  };
}

export interface ProcessorContract {
  id: string;
  name: string;
  contact: ContactInfo;
  processingActivities: string[];
  dataTypes: DataType[];
  safeguards: string[];
  crossBorderTransfers: boolean;
  terminationRights: string;
  auditRights: boolean;
}

export interface SubProcessorContract extends ProcessorContract {
  parentProcessor: string;
  notificationRequired: boolean;
  objectionRights: boolean;
}

export interface DataTransferAgreement {
  id: string;
  origin: Region;
  destination: Region;
  mechanism: TransferMechanism;
  effectiveDate: Date;
  expirationDate?: Date;
  safeguards: string[];
  adequacyStatus: boolean;
}