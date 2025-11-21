-- Create regional compliance system tables
-- Migration: 20241103_create_compliance_tables

-- Enable necessary extensions
CREATE EXTENSION IF NOT EXISTS "uuid-ossp";

-- Data Subjects table
CREATE TABLE IF NOT EXISTS data_subjects (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    email TEXT UNIQUE NOT NULL,
    name TEXT NOT NULL,
    phone TEXT,
    address TEXT,
    region TEXT NOT NULL CHECK (region IN ('EU', 'CA', 'BR', 'CA_PROV', 'US', 'UK', 'AU', 'IN', 'CN', 'JP', 'OTHER')),
    created_at TIMESTAMPTZ DEFAULT NOW(),
    updated_at TIMESTAMPTZ DEFAULT NOW()
);

-- Consent Records table
CREATE TABLE IF NOT EXISTS consent_records (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    subject_id UUID NOT NULL REFERENCES data_subjects(id) ON DELETE CASCADE,
    purpose TEXT NOT NULL CHECK (purpose IN ('marketing', 'analytics', 'personalization', 'service_provision', 'legal_compliance', 'security', 'research', 'profiling', 'automated_decision_making', 'legitimate_interest', 'contract_performance', 'consent_based')),
    lawful_basis TEXT NOT NULL CHECK (lawful_basis IN ('consent', 'contract', 'legal_obligation', 'vital_interests', 'public_task', 'legitimate_interests', 'opt_out', 'notice_to_consumer', 'business_purpose')),
    consent_date TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    expiry_date TIMESTAMPTZ,
    is_active BOOLEAN NOT NULL DEFAULT TRUE,
    ip_address TEXT,
    user_agent TEXT,
    consent_method TEXT NOT NULL CHECK (consent_method IN ('explicit_opt_in', 'implied_consent', 'notice_and_choice', 'opt_out_mechanism', 'cookie_consent', 'pre_ticked_box', 'silence_or_inactivity')),
    evidence TEXT,
    created_at TIMESTAMPTZ DEFAULT NOW(),
    updated_at TIMESTAMPTZ DEFAULT NOW()
);

-- Data Subject Rights Requests table
CREATE TABLE IF NOT EXISTS data_subject_rights (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    subject_id UUID NOT NULL REFERENCES data_subjects(id) ON DELETE CASCADE,
    request_type TEXT NOT NULL CHECK (request_type IN ('access', 'rectification', 'erasure', 'portability', 'restriction', 'objection', 'automated_decision_profiling', 'consent_withdrawal', 'data_transfer', 'right_to_know', 'opt_out', 'opt_in')),
    request_date TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    status TEXT NOT NULL DEFAULT 'pending' CHECK (status IN ('pending', 'in_progress', 'verified', 'completed', 'rejected', 'partial_completion', 'extended')),
    processed_date TIMESTAMPTZ,
    response_date TIMESTAMPTZ,
    details TEXT NOT NULL,
    verification_method TEXT NOT NULL CHECK (verification_method IN ('identity_document', 'email_verification', 'phone_verification', 'security_questions', 'biometric', 'multi_factor_auth', 'notarized_letter', 'power_of_attorney')),
    evidence TEXT[] DEFAULT '{}',
    resolution_notes TEXT,
    created_at TIMESTAMPTZ DEFAULT NOW(),
    updated_at TIMESTAMPTZ DEFAULT NOW()
);

-- Data Processing Activities table
CREATE TABLE IF NOT EXISTS data_processing (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    subject_id UUID REFERENCES data_subjects(id) ON DELETE SET NULL,
    data_type TEXT NOT NULL CHECK (data_type IN ('personal_identifiers', 'contact_information', 'demographic_data', 'behavioral_data', 'technical_data', 'location_data', 'financial_data', 'health_data', 'biometric_data', 'children_data')),
    purpose TEXT NOT NULL,
    lawful_basis TEXT NOT NULL,
    categories TEXT[] DEFAULT '{}',
    retention_period INTEGER NOT NULL, -- in days
    start_date TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    end_date TIMESTAMPTZ,
    is_active BOOLEAN NOT NULL DEFAULT TRUE,
    processor TEXT,
    sub_processor TEXT[],
    cross_border_transfer BOOLEAN DEFAULT FALSE,
    transfer_mechanism TEXT CHECK (transfer_mechanism IN ('adequacy_decision', 'standard_contractual_clauses', 'binding_corporate_rules', 'certification', 'codes_of_conduct', 'bcr_for_suppliers')),
    created_at TIMESTAMPTZ DEFAULT NOW(),
    updated_at TIMESTAMPTZ DEFAULT NOW()
);

-- Audit Logs table
CREATE TABLE IF NOT EXISTS audit_logs (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    subject_id UUID REFERENCES data_subjects(id) ON DELETE SET NULL,
    user_id UUID,
    action TEXT NOT NULL CHECK (action IN ('create', 'read', 'update', 'delete', 'export', 'consent_granted', 'consent_withdrawn', 'data_request', 'data_breach', 'cross_border_transfer', 'automated_decision', 'profiling_activity', 'data_request_processed')),
    resource TEXT NOT NULL,
    resource_id UUID,
    details JSONB DEFAULT '{}',
    ip_address TEXT,
    user_agent TEXT,
    timestamp TIMESTAMPTZ DEFAULT NOW(),
    region TEXT NOT NULL,
    compliance_framework TEXT[] DEFAULT '{}',
    risk_level TEXT CHECK (risk_level IN ('low', 'medium', 'high', 'critical'))
);

-- Privacy Impact Assessments table
CREATE TABLE IF NOT EXISTS privacy_impact_assessments (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    name TEXT NOT NULL,
    description TEXT NOT NULL,
    subject_id UUID REFERENCES data_subjects(id) ON DELETE SET NULL,
    scope TEXT NOT NULL CHECK (scope IN ('new_processing', 'existing_processing_modification', 'new_technology', 'system_migration', 'vendor_change', 'policy_change')),
    risk_level TEXT CHECK (risk_level IN ('low', 'medium', 'high', 'critical')) DEFAULT 'medium',
    processing_types UUID[] DEFAULT '{}',
    mitigation_measures TEXT[] DEFAULT '{}',
    status TEXT NOT NULL DEFAULT 'draft' CHECK (status IN ('draft', 'under_review', 'approved', 'rejected', 'expired', 'undergoing_changes')),
    created_by TEXT NOT NULL,
    created_at TIMESTAMPTZ DEFAULT NOW(),
    approved_by TEXT,
    approved_at TIMESTAMPTZ,
    expiry_date TIMESTAMPTZ
);

-- Compliance Alerts table
CREATE TABLE IF NOT EXISTS compliance_alerts (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    subject_id UUID REFERENCES data_subjects(id) ON DELETE SET NULL,
    severity TEXT NOT NULL CHECK (severity IN ('low', 'medium', 'high', 'critical')),
    alert_type TEXT NOT NULL CHECK (alert_type IN ('expiring_consent', 'overdue_request', 'data_breach', 'cross_border_violation', 'retention_period_exceeded', 'missing_pia', 'control_failure', 'policy_violation')),
    message TEXT NOT NULL,
    framework TEXT NOT NULL,
    region TEXT NOT NULL,
    actions TEXT[] DEFAULT '{}',
    metadata JSONB DEFAULT '{}',
    resolved_at TIMESTAMPTZ,
    created_at TIMESTAMPTZ DEFAULT NOW(),
    updated_at TIMESTAMPTZ DEFAULT NOW()
);

-- Compliance Assessments table
CREATE TABLE IF NOT EXISTS compliance_assessments (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    region TEXT NOT NULL,
    frameworks TEXT[] DEFAULT '{}',
    assessment_date TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    overall_score INTEGER CHECK (overall_score >= 0 AND overall_score <= 100),
    framework_scores JSONB DEFAULT '{}',
    findings JSONB DEFAULT '{}',
    recommendations TEXT[] DEFAULT '{}',
    assessor TEXT,
    next_assessment_date TIMESTAMPTZ,
    created_at TIMESTAMPTZ DEFAULT NOW()
);

-- Data Retention Policies table
CREATE TABLE IF NOT EXISTS data_retention_policies (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    data_type TEXT NOT NULL,
    purpose TEXT NOT NULL,
    retention_period INTEGER NOT NULL, -- in days
    deletion_method TEXT CHECK (deletion_method IN ('delete', 'anonymize', 'pseudonymize')),
    exceptions TEXT[] DEFAULT '{}',
    region TEXT NOT NULL,
    legal_basis TEXT,
    is_active BOOLEAN DEFAULT TRUE,
    created_at TIMESTAMPTZ DEFAULT NOW(),
    updated_at TIMESTAMPTZ DEFAULT NOW()
);

-- Cross-Border Transfer Records table
CREATE TABLE IF NOT EXISTS cross_border_transfers (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    origin_region TEXT NOT NULL,
    destination_region TEXT NOT NULL,
    data_types TEXT[] DEFAULT '{}',
    transfer_mechanism TEXT NOT NULL,
    safeguards TEXT[] DEFAULT '{}',
    safeguards_in_place BOOLEAN DEFAULT FALSE,
    adequacy_status BOOLEAN DEFAULT FALSE,
    legal_basis TEXT,
    started_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    ended_at TIMESTAMPTZ,
    is_active BOOLEAN DEFAULT TRUE,
    documentation TEXT,
    created_at TIMESTAMPTZ DEFAULT NOW()
);

-- Compliance Reminders table
CREATE TABLE IF NOT EXISTS compliance_reminders (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    subject_id UUID REFERENCES data_subjects(id) ON DELETE CASCADE,
    rights_request_id UUID REFERENCES data_subject_rights(id) ON DELETE CASCADE,
    reminder_type TEXT NOT NULL CHECK (reminder_type IN ('request_due', 'consent_expiry', 'pia_review', 'assessment_due')),
    due_date TIMESTAMPTZ NOT NULL,
    is_sent BOOLEAN DEFAULT FALSE,
    sent_at TIMESTAMPTZ,
    message TEXT,
    created_at TIMESTAMPTZ DEFAULT NOW()
);

-- Compliance Reports table
CREATE TABLE IF NOT EXISTS compliance_reports (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    report_type TEXT NOT NULL,
    frameworks TEXT[] DEFAULT '{}',
    region TEXT NOT NULL,
    date_from TIMESTAMPTZ NOT NULL,
    date_to TIMESTAMPTZ NOT NULL,
    report_url TEXT,
    file_size BIGINT,
    format TEXT CHECK (format IN ('pdf', 'csv', 'json', 'xlsx')),
    generated_by TEXT,
    generated_at TIMESTAMPTZ DEFAULT NOW(),
    metadata JSONB DEFAULT '{}'
);

-- Data Export Records table
CREATE TABLE IF NOT EXISTS data_export_records (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    subject_id UUID NOT NULL REFERENCES data_subjects(id) ON DELETE CASCADE,
    export_type TEXT NOT NULL CHECK (export_type IN ('portability', 'access', 'backup')),
    format TEXT NOT NULL CHECK (format IN ('json', 'csv', 'xml')),
    file_url TEXT,
    file_size BIGINT,
    export_reason TEXT NOT NULL,
    requested_by TEXT NOT NULL,
    exported_at TIMESTAMPTZ DEFAULT NOW(),
    expires_at TIMESTAMPTZ,
    is_downloaded BOOLEAN DEFAULT FALSE
);

-- Privacy Policies table
CREATE TABLE IF NOT EXISTS privacy_policies (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    version TEXT NOT NULL,
    region TEXT NOT NULL,
    content TEXT NOT NULL,
    effective_date TIMESTAMPTZ NOT NULL,
    expiry_date TIMESTAMPTZ,
    is_active BOOLEAN DEFAULT TRUE,
    approved_by TEXT,
    created_at TIMESTAMPTZ DEFAULT NOW()
);

-- Compliance Training table
CREATE TABLE IF NOT EXISTS compliance_training (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    user_id UUID NOT NULL,
    module_name TEXT NOT NULL,
    completion_date TIMESTAMPTZ,
    score INTEGER,
    certificate_url TEXT,
    expiry_date TIMESTAMPTZ,
    region TEXT NOT NULL,
    framework TEXT NOT NULL,
    created_at TIMESTAMPTZ DEFAULT NOW()
);

-- Data Breach Incidents table
CREATE TABLE IF NOT EXISTS data_breach_incidents (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    incident_type TEXT NOT NULL,
    severity TEXT NOT NULL CHECK (severity IN ('low', 'medium', 'high', 'critical')),
    description TEXT NOT NULL,
    data_types_affected TEXT[] DEFAULT '{}',
    subjects_affected INTEGER DEFAULT 0,
    discovery_date TIMESTAMPTZ NOT NULL,
    notification_date TIMESTAMPTZ,
    resolution_date TIMESTAMPTZ,
    authorities_notified BOOLEAN DEFAULT FALSE,
    subjects_notified BOOLEAN DEFAULT FALSE,
    mitigation_measures TEXT[] DEFAULT '{}',
    lessons_learned TEXT,
    region TEXT NOT NULL,
    framework TEXT NOT NULL,
    created_at TIMESTAMPTZ DEFAULT NOW()
);

-- Create indexes for better performance
CREATE INDEX IF NOT EXISTS idx_data_subjects_region ON data_subjects(region);
CREATE INDEX IF NOT EXISTS idx_consent_records_subject_id ON consent_records(subject_id);
CREATE INDEX IF NOT EXISTS idx_consent_records_active ON consent_records(is_active) WHERE is_active = true;
CREATE INDEX IF NOT EXISTS idx_consent_records_expiry ON consent_records(expiry_date) WHERE expiry_date IS NOT NULL;
CREATE INDEX IF NOT EXISTS idx_rights_requests_subject_id ON data_subject_rights(subject_id);
CREATE INDEX IF NOT EXISTS idx_rights_requests_status ON data_subject_rights(status);
CREATE INDEX IF NOT EXISTS idx_rights_requests_date ON data_subject_rights(request_date);
CREATE INDEX IF NOT EXISTS idx_audit_logs_subject_id ON audit_logs(subject_id);
CREATE INDEX IF NOT EXISTS idx_audit_logs_timestamp ON audit_logs(timestamp);
CREATE INDEX IF NOT EXISTS idx_audit_logs_action ON audit_logs(action);
CREATE INDEX IF NOT EXISTS idx_audit_logs_region ON audit_logs(region);
CREATE INDEX IF NOT EXISTS idx_compliance_alerts_severity ON compliance_alerts(severity);
CREATE INDEX IF NOT EXISTS idx_compliance_alerts_unresolved ON compliance_alerts(resolved_at) WHERE resolved_at IS NULL;
CREATE INDEX IF NOT EXISTS idx_data_retention_policies_data_type ON data_retention_policies(data_type);
CREATE INDEX IF NOT EXISTS idx_cross_border_transfers_active ON cross_border_transfers(is_active) WHERE is_active = true;
CREATE INDEX IF NOT EXISTS idx_compliance_reminders_due_date ON compliance_reminders(due_date);
CREATE INDEX IF NOT EXISTS idx_compliance_reminders_unsent ON compliance_reminders(is_sent) WHERE is_sent = false;

-- Create updated_at triggers
CREATE OR REPLACE FUNCTION update_updated_at_column()
RETURNS TRIGGER AS $$
BEGIN
    NEW.updated_at = NOW();
    RETURN NEW;
END;
$$ language 'plpgsql';

CREATE TRIGGER update_data_subjects_updated_at BEFORE UPDATE ON data_subjects FOR EACH ROW EXECUTE FUNCTION update_updated_at_column();
CREATE TRIGGER update_consent_records_updated_at BEFORE UPDATE ON consent_records FOR EACH ROW EXECUTE FUNCTION update_updated_at_column();
CREATE TRIGGER update_data_subject_rights_updated_at BEFORE UPDATE ON data_subject_rights FOR EACH ROW EXECUTE FUNCTION update_updated_at_column();
CREATE TRIGGER update_data_processing_updated_at BEFORE UPDATE ON data_processing FOR EACH ROW EXECUTE FUNCTION update_updated_at_column();
CREATE TRIGGER update_compliance_alerts_updated_at BEFORE UPDATE ON compliance_alerts FOR EACH ROW EXECUTE FUNCTION update_updated_at_column();
CREATE TRIGGER update_data_retention_policies_updated_at BEFORE UPDATE ON data_retention_policies FOR EACH ROW EXECUTE FUNCTION update_updated_at_column();

-- Insert default data retention policies
INSERT INTO data_retention_policies (data_type, purpose, retention_period, deletion_method, region, legal_basis) VALUES
('personal_identifiers', 'service_provision', 2555, 'delete', 'EU', 'GDPR Article 5(1)(e)'),
('behavioral_data', 'analytics', 365, 'anonymize', 'EU', 'GDPR Article 5(1)(e)'),
('technical_data', 'security', 365, 'delete', 'EU', 'Legitimate interest'),
('personal_identifiers', 'service_provision', 2190, 'delete', 'CA', 'CCPA Civil Code Section 1798.105'),
('personal_identifiers', 'service_provision', 2555, 'delete', 'BR', 'LGPD Article 18'),
('personal_identifiers', 'service_provision', 2555, 'delete', 'CA_PROV', 'PIPEDA Schedule 1 - Principle 4.3'),
('personal_identifiers', 'service_provision', 1825, 'delete', 'IN', 'DPDP Act 2023 Section 17');

-- Insert default privacy policies
INSERT INTO privacy_policies (version, region, content, effective_date, approved_by) VALUES
('1.0', 'EU', 'Privacy Policy for GDPR Compliance', NOW(), 'Data Protection Officer'),
('1.0', 'CA', 'Privacy Policy for CCPA Compliance', NOW(), 'Privacy Officer'),
('1.0', 'BR', 'Privacy Policy for LGPD Compliance', NOW(), 'Encarregado de Dados'),
('1.0', 'CA_PROV', 'Privacy Policy for PIPEDA Compliance', NOW(), 'Privacy Commissioner');

-- Create helpful views for common queries
CREATE OR REPLACE VIEW active_consents AS
SELECT 
    cr.*,
    ds.email,
    ds.name,
    ds.region
FROM consent_records cr
JOIN data_subjects ds ON cr.subject_id = ds.id
WHERE cr.is_active = true;

CREATE OR REPLACE VIEW pending_rights_requests AS
SELECT 
    dsr.*,
    ds.email,
    ds.name,
    ds.region
FROM data_subject_rights dsr
JOIN data_subjects ds ON dsr.subject_id = ds.id
WHERE dsr.status IN ('pending', 'in_progress');

CREATE OR REPLACE VIEW overdue_requests AS
SELECT 
    dsr.*,
    ds.email,
    ds.name,
    ds.region,
    CASE 
        WHEN dsr.request_type = 'access' AND ds.region = 'EU' THEN dsr.request_date + INTERVAL '30 days'
        WHEN dsr.request_type = 'access' AND ds.region = 'CA' THEN dsr.request_date + INTERVAL '45 days'
        WHEN dsr.request_type = 'access' AND ds.region = 'BR' THEN dsr.request_date + INTERVAL '15 days'
        ELSE dsr.request_date + INTERVAL '30 days'
    END as due_date
FROM data_subject_rights dsr
JOIN data_subjects ds ON dsr.subject_id = ds.id
WHERE dsr.status IN ('pending', 'in_progress')
  AND CASE 
      WHEN dsr.request_type = 'access' AND ds.region = 'EU' THEN dsr.request_date + INTERVAL '30 days'
      WHEN dsr.request_type = 'access' AND ds.region = 'CA' THEN dsr.request_date + INTERVAL '45 days'
      WHEN dsr.request_type = 'access' AND ds.region = 'BR' THEN dsr.request_date + INTERVAL '15 days'
      ELSE dsr.request_date + INTERVAL '30 days'
  END < NOW();

-- Create function to get overdue requests count
CREATE OR REPLACE FUNCTION get_overdue_requests_count(region_param TEXT DEFAULT NULL)
RETURNS INTEGER AS $$
DECLARE
    result INTEGER;
BEGIN
    SELECT COUNT(*) INTO result
    FROM overdue_requests
    WHERE (region_param IS NULL OR region = region_param);
    
    RETURN result;
END;
$$ LANGUAGE plpgsql;

-- Enable Row Level Security
ALTER TABLE data_subjects ENABLE ROW LEVEL SECURITY;
ALTER TABLE consent_records ENABLE ROW LEVEL SECURITY;
ALTER TABLE data_subject_rights ENABLE ROW LEVEL SECURITY;
ALTER TABLE data_processing ENABLE ROW LEVEL SECURITY;
ALTER TABLE audit_logs ENABLE ROW LEVEL SECURITY;
ALTER TABLE privacy_impact_assessments ENABLE ROW LEVEL SECURITY;
ALTER TABLE compliance_alerts ENABLE ROW LEVEL SECURITY;
ALTER TABLE compliance_assessments ENABLE ROW LEVEL SECURITY;
ALTER TABLE data_retention_policies ENABLE ROW LEVEL SECURITY;
ALTER TABLE cross_border_transfers ENABLE ROW LEVEL SECURITY;
ALTER TABLE compliance_reminders ENABLE ROW LEVEL SECURITY;
ALTER TABLE compliance_reports ENABLE ROW LEVEL SECURITY;
ALTER TABLE data_export_records ENABLE ROW LEVEL SECURITY;
ALTER TABLE privacy_policies ENABLE ROW LEVEL SECURITY;
ALTER TABLE compliance_training ENABLE ROW LEVEL SECURITY;
ALTER TABLE data_breach_incidents ENABLE ROW LEVEL SECURITY;

-- Create RLS policies (basic policies - customize based on your needs)
CREATE POLICY "Users can view their own data" ON data_subjects
    FOR SELECT USING (auth.uid()::text = id::text OR auth.jwt() ->> 'email' = email);

CREATE POLICY "Users can insert their own data" ON data_subjects
    FOR INSERT WITH CHECK (auth.uid()::text = id::text OR auth.jwt() ->> 'email' = email);

CREATE POLICY "Users can update their own data" ON data_subjects
    FOR UPDATE USING (auth.uid()::text = id::text OR auth.jwt() ->> 'email' = email);

-- Similar policies for other tables (simplified for demo)
CREATE POLICY "Allow authenticated users full access" ON consent_records FOR ALL USING (auth.role() = 'authenticated');
CREATE POLICY "Allow authenticated users full access" ON data_subject_rights FOR ALL USING (auth.role() = 'authenticated');
CREATE POLICY "Allow authenticated users full access" ON data_processing FOR ALL USING (auth.role() = 'authenticated');
CREATE POLICY "Allow authenticated users full access" ON audit_logs FOR ALL USING (auth.role() = 'authenticated');
CREATE POLICY "Allow authenticated users full access" ON privacy_impact_assessments FOR ALL USING (auth.role() = 'authenticated');
CREATE POLICY "Allow authenticated users full access" ON compliance_alerts FOR ALL USING (auth.role() = 'authenticated');
CREATE POLICY "Allow authenticated users full access" ON compliance_assessments FOR ALL USING (auth.role() = 'authenticated');
CREATE POLICY "Allow authenticated users full access" ON data_retention_policies FOR ALL USING (auth.role() = 'authenticated');
CREATE POLICY "Allow authenticated users full access" ON cross_border_transfers FOR ALL USING (auth.role() = 'authenticated');
CREATE POLICY "Allow authenticated users full access" ON compliance_reminders FOR ALL USING (auth.role() = 'authenticated');
CREATE POLICY "Allow authenticated users full access" ON compliance_reports FOR ALL USING (auth.role() = 'authenticated');
CREATE POLICY "Allow authenticated users full access" ON data_export_records FOR ALL USING (auth.role() = 'authenticated');
CREATE POLICY "Allow authenticated users full access" ON privacy_policies FOR ALL USING (auth.role() = 'authenticated');
CREATE POLICY "Allow authenticated users full access" ON compliance_training FOR ALL USING (auth.role() = 'authenticated');
CREATE POLICY "Allow authenticated users full access" ON data_breach_incidents FOR ALL USING (auth.role() = 'authenticated');