import { RegionalCompliance, ComplianceStandard } from '../types/compliance';

// Configuración completa de regulaciones regionales
export const REGULATIONS_CONFIG: Record<string, RegionalCompliance> = {
  // GDPR - General Data Protection Regulation (EU)
  GDPR: {
    region: 'EU',
    frameworks: ['GDPR', 'UK_GDPR', 'ISO27001'],
    applicableLaws: [
      'EU General Data Protection Regulation 2016/679',
      'EU Data Protection Directive 95/46/EC',
      'ePrivacy Directive 2002/58/EC'
    ],
    consentRequirements: [
      {
        type: 'explicit_opt_in',
        conditions: [
          'Freely given',
          'Specific',
          'Informed',
          'Unambiguous',
          'Clear affirmative action'
        ],
        documentation: [
          'Consent form records',
          'Timestamp of consent',
          'IP address',
          'User agent',
          'Version of consent text'
        ],
        renewalRequired: true,
        renewalPeriod: 730 // 2 years
      }
    ],
    dataSubjectRights: [
      {
        right: 'access',
        timeLimit: 30,
        verificationRequired: true,
        feeCharged: false,
        format: 'any'
      },
      {
        right: 'rectification',
        timeLimit: 30,
        verificationRequired: true,
        feeCharged: false,
        format: 'any'
      },
      {
        right: 'erasure',
        timeLimit: 30,
        verificationRequired: true,
        feeCharged: false,
        format: 'any',
        exemptions: [
          'Freedom of expression',
          'Legal obligation',
          'Public interest',
          'Legal claims',
          'Public health',
          'Historical research'
        ]
      },
      {
        right: 'portability',
        timeLimit: 30,
        verificationRequired: true,
        feeCharged: false,
        format: 'electronic'
      },
      {
        right: 'restriction',
        timeLimit: 30,
        verificationRequired: true,
        feeCharged: false,
        format: 'any'
      },
      {
        right: 'objection',
        timeLimit: 30,
        verificationRequired: true,
        feeCharged: false,
        format: 'any'
      },
      {
        right: 'automated_decision_profiling',
        timeLimit: 30,
        verificationRequired: true,
        feeCharged: false,
        format: 'any'
      }
    ],
    dataRetentionRules: [
      {
        dataType: 'personal_identifiers',
        purpose: 'service_provision',
        retentionPeriod: 2555, // 7 years
        deletionMethod: 'delete'
      },
      {
        dataType: 'behavioral_data',
        purpose: 'analytics',
        retentionPeriod: 365, // 1 year
        deletionMethod: 'anonymize'
      },
      {
        dataType: 'technical_data',
        purpose: 'security',
        retentionPeriod: 365, // 1 year
        deletionMethod: 'delete'
      }
    ],
    breachNotificationRequirements: {
      notificationTo: 'both',
      timeLimit: 72, // 72 hours
      method: ['email', 'secure_portal'],
      format: ['electronic', 'written'],
      publicDisclosure: true,
      minimumBreach: 1
    },
    crossBorderTransferRules: [
      {
        destination: 'OTHER',
        mechanism: 'standard_contractual_clauses',
        adequacyStatus: false,
        safeguards: [
          'Adequacy decision from European Commission',
          'Standard Contractual Clauses (SCCs)',
          'Binding Corporate Rules (BCRs)',
          'Certification mechanisms',
          'Codes of conduct'
        ],
        contractualRequirements: [
          'Data Processing Agreement',
          'Standard Contractual Clauses',
          'Adequacy decision documentation'
        ]
      }
    ],
    penalties: {
      administrativeFine: {
        tier1: { max: 20000000, min: 0 },
        tier2: { max: 40000000, min: 0 }
      },
      criminalPenalties: false,
      civilRemedies: true,
      privateRightOfAction: true
    }
  },

  // CCPA - California Consumer Privacy Act
  CCPA: {
    region: 'CA',
    frameworks: ['CCPA', 'FTC_PRIVACY_RULE'],
    applicableLaws: [
      'California Consumer Privacy Act (CCPA)',
      'California Privacy Rights Act (CPRA)',
      'California Online Privacy Protection Act (CalOPPA)'
    ],
    consentRequirements: [
      {
        type: 'opt_out_mechanism',
        conditions: [
          'Clear and conspicuous opt-out method',
          'No dark patterns',
          'Easy to exercise',
          'Immediate effect'
        ],
        documentation: [
          'Opt-out records',
          'Method of opt-out',
          'Timestamp',
          'Source of sale/sharing'
        ],
        renewalRequired: false
      },
      {
        type: 'notice_and_choice',
        conditions: [
          'Clear notice at collection',
          'Choice before sale',
          'Separate notice for targeted advertising'
        ],
        documentation: [
          'Privacy notice versions',
          'Collection notices',
          'Choice exercise records'
        ],
        renewalRequired: false
      }
    ],
    dataSubjectRights: [
      {
        right: 'access',
        timeLimit: 45,
        verificationRequired: true,
        feeCharged: false,
        format: 'electronic'
      },
      {
        right: 'deletion',
        timeLimit: 45,
        verificationRequired: true,
        feeCharged: false,
        format: 'electronic'
      },
      {
        right: 'portability',
        timeLimit: 45,
        verificationRequired: true,
        feeCharged: false,
        format: 'electronic'
      },
      {
        right: 'opt_out',
        timeLimit: 15, // For businesses to implement
        verificationRequired: false,
        feeCharged: false,
        format: 'any'
      },
      {
        right: 'limit_sensitive_data',
        timeLimit: 45,
        verificationRequired: true,
        feeCharged: false,
        format: 'any'
      }
    ],
    dataRetentionRules: [
      {
        dataType: 'personal_identifiers',
        purpose: 'service_provision',
        retentionPeriod: 2190, // 6 years
        deletionMethod: 'delete'
      }
    ],
    breachNotificationRequirements: {
      notificationTo: 'data_subjects',
      timeLimit: 8760, // No specific time limit, but reasonable
      method: ['email', 'mail', 'posting'],
      format: ['electronic', 'written'],
      publicDisclosure: true,
      minimumBreach: 500
    },
    crossBorderTransferRules: [
      {
        destination: 'OTHER',
        mechanism: 'standard_contractual_clauses',
        adequacyStatus: false,
        safeguards: [
          'Contractual safeguards',
          'Consent',
          'Compliance with privacy laws'
        ],
        contractualRequirements: [
          'Privacy notice updates',
          'Data sale/sharing disclosures'
        ]
      }
    ],
    penalties: {
      administrativeFine: {
        tier1: { max: 2500, min: 0 },
        tier2: { max: 7500, min: 0 }
      },
      criminalPenalties: false,
      civilRemedies: true,
      privateRightOfAction: true
    }
  },

  // LGPD - Lei Geral de Proteção de Dados (Brazil)
  LGPD: {
    region: 'BR',
    frameworks: ['LGPD', 'ISO27001'],
    applicableLaws: [
      'Lei Geral de Proteção de Dados Pessoais (LGPD)',
      'Marco Civil da Internet',
      'Consumer Defense Code'
    ],
    consentRequirements: [
      {
        type: 'explicit_opt_in',
        conditions: [
          'Freely given',
          'Informed',
          'Unambiguous',
          'For specific purposes',
          'Documented'
        ],
        documentation: [
          'Consent records',
          'Purpose specification',
          'Timestamp',
          'Withdrawal methods'
        ],
        renewalRequired: true,
        renewalPeriod: 365
      }
    ],
    dataSubjectRights: [
      {
        right: 'access',
        timeLimit: 15,
        verificationRequired: true,
        feeCharged: false,
        format: 'electronic'
      },
      {
        right: 'rectification',
        timeLimit: 15,
        verificationRequired: true,
        feeCharged: false,
        format: 'any'
      },
      {
        right: 'erasure',
        timeLimit: 15,
        verificationRequired: true,
        feeCharged: false,
        format: 'any'
      },
      {
        right: 'portability',
        timeLimit: 15,
        verificationRequired: true,
        feeCharged: false,
        format: 'electronic'
      },
      {
        right: 'information_about_sharing',
        timeLimit: 15,
        verificationRequired: true,
        feeCharged: false,
        format: 'any'
      },
      {
        right: 'consent_withdrawal',
        timeLimit: 15,
        verificationRequired: false,
        feeCharged: false,
        format: 'any'
      }
    ],
    dataRetentionRules: [
      {
        dataType: 'personal_identifiers',
        purpose: 'service_provision',
        retentionPeriod: 2555, // 7 years
        deletionMethod: 'delete'
      }
    ],
    breachNotificationRequirements: {
      notificationTo: 'supervisory_authority',
      timeLimit: 168, // 7 days
      method: ['official_platform', 'written'],
      format: ['electronic', 'written'],
      publicDisclosure: false,
      minimumBreach: 1
    },
    crossBorderTransferRules: [
      {
        destination: 'EU',
        mechanism: 'adequacy_decision',
        adequacyStatus: true,
        safeguards: [
          'Adequacy decision',
          'Standard contractual clauses'
        ],
        contractualRequirements: [
          'Data processing contract',
          'International transfer clause'
        ]
      }
    ],
    penalties: {
      administrativeFine: {
        tier1: { max: 2000000, min: 0 }, // 2% of revenue
        tier2: { max: 50000000, min: 0 } // 50 million BRL
      },
      criminalPenalties: false,
      civilRemedies: true,
      privateRightOfAction: true
    }
  },

  // PIPEDA - Personal Information Protection and Electronic Documents Act (Canada)
  PIPEDA: {
    region: 'CA_PROV',
    frameworks: ['PIPEDA', 'ISO27001'],
    applicableLaws: [
      'Personal Information Protection and Electronic Documents Act (PIPEDA)',
      'Personal Information Protection Act (BC)',
      'Personal Health Information Protection Act (Ontario)',
      'Health Information Act (Alberta)'
    ],
    consentRequirements: [
      {
        type: 'implied_consent',
        conditions: [
          'Purpose identified',
          'Knowledgeable consent',
          'Freely given'
        ],
        documentation: [
          'Consent documentation',
          'Purpose records',
          'Withdrawal mechanisms'
        ],
        renewalRequired: false
      }
    ],
    dataSubjectRights: [
      {
        right: 'access',
        timeLimit: 30,
        verificationRequired: true,
        feeCharged: true,
        format: 'any'
      },
      {
        right: 'rectification',
        timeLimit: 30,
        verificationRequired: true,
        feeCharged: false,
        format: 'any'
      },
      {
        right: 'withdraw_consent',
        timeLimit: 30,
        verificationRequired: false,
        feeCharged: false,
        format: 'any'
      }
    ],
    dataRetentionRules: [
      {
        dataType: 'personal_identifiers',
        purpose: 'service_provision',
        retentionPeriod: 2555, // 7 years
        deletionMethod: 'delete'
      }
    ],
    breachNotificationRequirements: {
      notificationTo: 'supervisory_authority',
      timeLimit: 8760, // No specific limit but reasonable
      method: ['online_form', 'written'],
      format: ['electronic', 'written'],
      publicDisclosure: true,
      minimumBreach: 1
    },
    crossBorderTransferRules: [
      {
        destination: 'EU',
        mechanism: 'adequacy_decision',
        adequacyStatus: true,
        safeguards: [
          'Adequacy decision',
          'Contractual protections',
          'Organizational safeguards'
        ],
        contractualRequirements: [
          'Data processing agreement',
          'Privacy policy updates'
        ]
      }
    ],
    penalties: {
      administrativeFine: {
        tier1: { max: 100000, min: 0 },
        tier2: { max: 100000, min: 0 }
      },
      criminalPenalties: false,
      civilRemedies: false,
      privateRightOfAction: false
    }
  },

  // Australia Privacy Principles
  APP_ACT_AUSTRALIA: {
    region: 'AU',
    frameworks: ['APP_ACT_AUSTRALIA', 'ISO27001'],
    applicableLoys: [
      'Privacy Act 1988 (Cth)',
      'Australian Privacy Principles (APPs)',
      'Notifiable Data Breaches (NDB) scheme'
    ],
    consentRequirements: [
      {
        type: 'implied_consent',
        conditions: [
          'Clear and concise',
          'Not misleading',
          'For specific purposes',
          'Easily withdrawn'
        ],
        documentation: [
          'Privacy policy',
          'Collection notices',
          'Consent records'
        ],
        renewalRequired: false
      }
    ],
    dataSubjectRights: [
      {
        right: 'access',
        timeLimit: 30,
        verificationRequired: true,
        feeCharged: false,
        format: 'any'
      },
      {
        right: 'rectification',
        timeLimit: 30,
        verificationRequired: true,
        feeCharged: false,
        format: 'any'
      },
      {
        right: 'complain',
        timeLimit: 30,
        verificationRequired: false,
        feeCharged: false,
        format: 'any'
      }
    ],
    dataRetentionRules: [
      {
        dataType: 'personal_identifiers',
        purpose: 'service_provision',
        retentionPeriod: 2555, // 7 years
        deletionMethod: 'delete'
      }
    ],
    breachNotificationRequirements: {
      notificationTo: 'data_subjects',
      timeLimit: 72,
      method: ['electronic', 'written'],
      format: ['electronic', 'written'],
      publicDisclosure: true,
      minimumBreach: 1
    },
    crossBorderTransferRules: [
      {
        destination: 'OTHER',
        mechanism: 'binding_corporate_rules',
        adequacyStatus: false,
        safeguards: [
          'Binding corporate rules',
          'Data processing agreements',
          'Certification schemes'
        ],
        contractualRequirements: [
          'Overseas data transfer policy',
          'Vendor compliance requirements'
        ]
      }
    ],
    penalties: {
      administrativeFine: {
        tier1: { max: 1110000, min: 0 }, // 1.11 million AUD
        tier2: { max: 11100000, min: 0 } // 11.1 million AUD
      },
      criminalPenalties: false,
      civilRemedies: false,
      privateRightOfAction: true
    }
  },

  // DPDP Act (India)
  DPDP_INDIA: {
    region: 'IN',
    frameworks: ['DPDP_INDIA'],
    applicableLaws: [
      'Digital Personal Data Protection Act, 2023',
      'Information Technology Act, 2000',
      'Reasonable Security Practices Rules, 2011'
    ],
    consentRequirements: [
      {
        type: 'explicit_opt_in',
        conditions: [
          'Free',
          'Informed',
          'Specific',
          'Unambiguous',
          'Clear affirmative action'
        ],
        documentation: [
          'Consent form',
          'Timestamp',
          'Purpose specification'
        ],
        renewalRequired: false
      }
    ],
    dataSubjectRights: [
      {
        right: 'access',
        timeLimit: 30,
        verificationRequired: true,
        feeCharged: false,
        format: 'electronic'
      },
      {
        right: 'rectification',
        timeLimit: 30,
        verificationRequired: true,
        feeCharged: false,
        format: 'any'
      },
      {
        right: 'erasure',
        timeLimit: 30,
        verificationRequired: true,
        feeCharged: false,
        format: 'any'
      },
      {
        right: 'grievance_redressal',
        timeLimit: 7,
        verificationRequired: false,
        feeCharged: false,
        format: 'any'
      }
    ],
    dataRetentionRules: [
      {
        dataType: 'personal_identifiers',
        purpose: 'service_provision',
        retentionPeriod: 1825, // 5 years
        deletionMethod: 'delete'
      }
    ],
    breachNotificationRequirements: {
      notificationTo: 'supervisory_authority',
      timeLimit: 72,
      method: ['electronic', 'written'],
      format: ['electronic'],
      publicDisclosure: true,
      minimumBreach: 1
    },
    crossBorderTransferRules: [
      {
        destination: 'EU',
        mechanism: 'adequacy_decision',
        adequacyStatus: true,
        safeguards: [
          'Adequacy decision',
          'Contractual safeguards'
        ],
        contractualRequirements: [
          'Data transfer agreement'
        ]
      }
    ],
    penalties: {
      administrativeFine: {
        tier1: { max: 10000000, min: 1000 }, // 10 crore INR
        tier2: { max: 250000000, min: 10000000 } // 250 crore INR
      },
      criminalPenalties: true,
      civilRemedies: false,
      privateRightOfAction: true
    }
  }
};

// Funciones de ayuda para obtener configuración regional
export function getRegionalConfig(region: string): RegionalCompliance | undefined {
  return REGULATIONS_CONFIG[region];
}

export function getApplicableRegions(): string[] {
  return Object.keys(REGULATIONS_CONFIG);
}

export function getDefaultRegion(): string {
  return 'GDPR'; // Default to GDPR as most comprehensive
}

export function getDataSubjectRights(region: string) {
  const config = getRegionalConfig(region);
  return config?.dataSubjectRights || [];
}

export function getBreachNotificationRequirements(region: string) {
  const config = getRegionalConfig(region);
  return config?.breachNotificationRequirements;
}

export function getPenaltyInfo(region: string) {
  const config = getRegionalConfig(region);
  return config?.penalties;
}

export function getCrossBorderTransferRules(region: string) {
  const config = getRegionalConfig(region);
  return config?.crossBorderTransferRules || [];
}

// Mapeo de jurisdicciones a códigos de región
export const REGION_MAPPING: Record<string, string> = {
  'europe': 'GDPR',
  'european_union': 'GDPR',
  'eu': 'GDPR',
  'california': 'CCPA',
  'ca': 'CCPA',
  'usa': 'CCPA',
  'united_states': 'CCPA',
  'brazil': 'LGPD',
  'brasil': 'LGPD',
  'br': 'LGPD',
  'canada': 'PIPEDA',
  'ca_prov': 'PIPEDA',
  'ca_provincial': 'PIPEDA',
  'australia': 'APP_ACT_AUSTRALIA',
  'au': 'APP_ACT_AUSTRALIA',
  'india': 'DPDP_INDIA',
  'in': 'DPDP_INDIA'
};

export function getRegionFromJurisdiction(jurisdiction: string): string {
  const normalized = jurisdiction.toLowerCase().replace(/\s+/g, '_');
  return REGION_MAPPING[normalized] || 'GDPR';
}