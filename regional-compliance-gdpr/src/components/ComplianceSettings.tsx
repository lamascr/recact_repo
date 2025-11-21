import React, { useState } from 'react'
import { 
  Settings, 
  Shield, 
  Globe,
  Bell,
  Key,
  Database,
  Lock,
  Users,
  FileText,
  Save,
  RotateCcw
} from 'lucide-react'
import { Region } from '../types/compliance'
import { Card } from './ui/card'
import { Button } from './ui/button'
import { Input } from './ui/input'
import { Textarea } from './ui/textarea'
import { Badge } from './ui/badge'
import { Tabs, TabsContent, TabsList, TabsTrigger } from './ui/tabs'
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from './ui/select'
import { Switch } from './ui/switch'

interface ComplianceSettingsProps {
  region?: Region
}

export default function ComplianceSettings({ region = 'GDPR' }: ComplianceSettingsProps) {
  const [settings, setSettings] = useState({
    // Organization Settings
    organization: {
      name: 'Your Organization Name',
      dpo: {
        name: 'Data Protection Officer',
        email: 'dpo@company.com',
        phone: '+1-555-0123'
      },
      contactEmail: 'privacy@company.com',
      primaryRegion: region as Region,
      additionalRegions: [] as Region[]
    },
    
    // Technical Settings
    technical: {
      encryption: {
        algorithm: 'AES-256',
        keyLength: 256,
        atRest: true,
        inTransit: true,
        keyManagement: 'HSM'
      },
      accessControls: {
        authenticationMethod: ['MFA', 'OAuth2'],
        authorizationModel: 'RBAC',
        mfa: true,
        sessionTimeout: 30
      },
      auditLogging: {
        enabled: true,
        logLevel: 'INFO',
        retention: 365,
        realTimeMonitoring: true
      },
      dataResidency: {
        primary: region as Region,
        backups: [region as Region],
        processing: [region as Region]
      }
    },
    
    // Operational Settings
    operational: {
      procedures: {
        dataSubjectRights: true,
        breachResponse: true,
        consentManagement: true,
        privacyImpactAssessment: true,
        vendorManagement: true
      },
      automation: {
        consentExpiryCheck: true,
        dataRetentionCheck: true,
        complianceReportGeneration: true,
        alertNotifications: true
      },
      notifications: {
        emailNotifications: true,
        realTimeAlerts: true,
        dailyDigest: true,
        weeklyReports: true
      }
    }
  })

  const [hasChanges, setHasChanges] = useState(false)

  const handleSave = () => {
    // In a real implementation, this would save to the backend
    console.log('Saving settings:', settings)
    setHasChanges(false)
    
    // Show success message
    alert('Settings saved successfully!')
  }

  const handleReset = () => {
    // Reset to default values
    setSettings({
      ...settings,
      // Reset to defaults
    })
    setHasChanges(false)
  }

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex justify-between items-center">
        <div>
          <h1 className="text-3xl font-bold text-gray-900">Compliance Settings</h1>
          <p className="text-gray-600 mt-2">
            Configure your organization's compliance framework and policies
          </p>
        </div>
        <div className="flex space-x-2">
          <Button 
            variant="outline" 
            onClick={handleReset}
            disabled={!hasChanges}
          >
            <RotateCcw className="w-4 h-4 mr-2" />
            Reset
          </Button>
          <Button onClick={handleSave} disabled={!hasChanges}>
            <Save className="w-4 h-4 mr-2" />
            Save Changes
          </Button>
        </div>
      </div>

      {/* Current Configuration Summary */}
      <Card className="p-6 bg-blue-50 border-blue-200">
        <div className="flex items-center">
          <Globe className="w-6 h-6 text-blue-600 mr-3" />
          <div>
            <h3 className="font-semibold text-blue-900">
              Active Configuration: {region}
            </h3>
            <p className="text-sm text-blue-700">
              {getRegionDescription(region)} • Last updated: Just now
            </p>
          </div>
          <Badge className="ml-auto bg-blue-100 text-blue-800">Active</Badge>
        </div>
      </Card>

      {/* Settings Tabs */}
      <Tabs defaultValue="organization" className="w-full">
        <TabsList className="grid w-full grid-cols-4">
          <TabsTrigger value="organization">Organization</TabsTrigger>
          <TabsTrigger value="technical">Technical</TabsTrigger>
          <TabsTrigger value="operational">Operational</TabsTrigger>
          <TabsTrigger value="notifications">Notifications</TabsTrigger>
        </TabsList>

        {/* Organization Settings */}
        <TabsContent value="organization" className="space-y-6">
          <Card className="p-6">
            <h3 className="text-lg font-semibold mb-4 flex items-center">
              <Users className="w-5 h-5 mr-2" />
              Organization Information
            </h3>
            
            <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
              <div>
                <label className="text-sm font-medium text-gray-700">Organization Name</label>
                <Input
                  value={settings.organization.name}
                  onChange={(e) => {
                    setSettings({
                      ...settings,
                      organization: { ...settings.organization, name: e.target.value }
                    })
                    setHasChanges(true)
                  }}
                />
              </div>
              <div>
                <label className="text-sm font-medium text-gray-700">Primary Region</label>
                <Select 
                  value={settings.organization.primaryRegion} 
                  onValueChange={(value: Region) => {
                    setSettings({
                      ...settings,
                      organization: { ...settings.organization, primaryRegion: value }
                    })
                    setHasChanges(true)
                  }}
                >
                  <SelectTrigger>
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="EU">European Union</SelectItem>
                    <SelectItem value="CA">California</SelectItem>
                    <SelectItem value="BR">Brazil</SelectItem>
                    <SelectItem value="CA_PROV">Canada</SelectItem>
                  </SelectContent>
                </Select>
              </div>
            </div>

            <div className="mt-6">
              <label className="text-sm font-medium text-gray-700">Privacy Contact Email</label>
              <Input
                type="email"
                value={settings.organization.contactEmail}
                onChange={(e) => {
                  setSettings({
                    ...settings,
                    organization: { ...settings.organization, contactEmail: e.target.value }
                  })
                  setHasChanges(true)
                }}
              />
            </div>
          </Card>

          <Card className="p-6">
            <h3 className="text-lg font-semibold mb-4 flex items-center">
              <Shield className="w-5 h-5 mr-2" />
              Data Protection Officer
            </h3>
            
            <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
              <div>
                <label className="text-sm font-medium text-gray-700">Name</label>
                <Input
                  value={settings.organization.dpo.name}
                  onChange={(e) => {
                    setSettings({
                      ...settings,
                      organization: {
                        ...settings.organization,
                        dpo: { ...settings.organization.dpo, name: e.target.value }
                      }
                    })
                    setHasChanges(true)
                  }}
                />
              </div>
              <div>
                <label className="text-sm font-medium text-gray-700">Email</label>
                <Input
                  type="email"
                  value={settings.organization.dpo.email}
                  onChange={(e) => {
                    setSettings({
                      ...settings,
                      organization: {
                        ...settings.organization,
                        dpo: { ...settings.organization.dpo, email: e.target.value }
                      }
                    })
                    setHasChanges(true)
                  }}
                />
              </div>
              <div>
                <label className="text-sm font-medium text-gray-700">Phone</label>
                <Input
                  value={settings.organization.dpo.phone}
                  onChange={(e) => {
                    setSettings({
                      ...settings,
                      organization: {
                        ...settings.organization,
                        dpo: { ...settings.organization.dpo, phone: e.target.value }
                      }
                    })
                    setHasChanges(true)
                  }}
                />
              </div>
            </div>
          </Card>
        </TabsContent>

        {/* Technical Settings */}
        <TabsContent value="technical" className="space-y-6">
          <Card className="p-6">
            <h3 className="text-lg font-semibold mb-4 flex items-center">
              <Lock className="w-5 h-5 mr-2" />
              Encryption Settings
            </h3>
            
            <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
              <div>
                <label className="text-sm font-medium text-gray-700">Algorithm</label>
                <Select 
                  value={settings.technical.encryption.algorithm} 
                  onValueChange={(value) => {
                    setSettings({
                      ...settings,
                      technical: {
                        ...settings.technical,
                        encryption: { ...settings.technical.encryption, algorithm: value }
                      }
                    })
                    setHasChanges(true)
                  }}
                >
                  <SelectTrigger>
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="AES-256">AES-256</SelectItem>
                    <SelectItem value="AES-128">AES-128</SelectItem>
                    <SelectItem value="RSA-2048">RSA-2048</SelectItem>
                  </SelectContent>
                </Select>
              </div>
              <div>
                <label className="text-sm font-medium text-gray-700">Key Management</label>
                <Select 
                  value={settings.technical.encryption.keyManagement} 
                  onValueChange={(value) => {
                    setSettings({
                      ...settings,
                      technical: {
                        ...settings.technical,
                        encryption: { ...settings.technical.encryption, keyManagement: value }
                      }
                    })
                    setHasChanges(true)
                  }}
                >
                  <SelectTrigger>
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="HSM">Hardware Security Module</SelectItem>
                    <SelectItem value="KMS">Key Management Service</SelectItem>
                    <SelectItem value="FILE">File-based</SelectItem>
                  </SelectContent>
                </Select>
              </div>
            </div>

            <div className="mt-6 space-y-4">
              <div className="flex items-center justify-between">
                <div>
                  <p className="font-medium">Encrypt Data at Rest</p>
                  <p className="text-sm text-gray-600">Encrypt stored data using industry standards</p>
                </div>
                <Switch
                  checked={settings.technical.encryption.atRest}
                  onCheckedChange={(checked) => {
                    setSettings({
                      ...settings,
                      technical: {
                        ...settings.technical,
                        encryption: { ...settings.technical.encryption, atRest: checked }
                      }
                    })
                    setHasChanges(true)
                  }}
                />
              </div>
              <div className="flex items-center justify-between">
                <div>
                  <p className="font-medium">Encrypt Data in Transit</p>
                  <p className="text-sm text-gray-600">Use TLS/SSL for all data transmissions</p>
                </div>
                <Switch
                  checked={settings.technical.encryption.inTransit}
                  onCheckedChange={(checked) => {
                    setSettings({
                      ...settings,
                      technical: {
                        ...settings.technical,
                        encryption: { ...settings.technical.encryption, inTransit: checked }
                      }
                    })
                    setHasChanges(true)
                  }}
                />
              </div>
            </div>
          </Card>

          <Card className="p-6">
            <h3 className="text-lg font-semibold mb-4 flex items-center">
              <Key className="w-5 h-5 mr-2" />
              Access Controls
            </h3>
            
            <div className="space-y-4">
              <div>
                <label className="text-sm font-medium text-gray-700">Authorization Model</label>
                <Select 
                  value={settings.technical.accessControls.authorizationModel} 
                  onValueChange={(value) => {
                    setSettings({
                      ...settings,
                      technical: {
                        ...settings.technical,
                        accessControls: { ...settings.technical.accessControls, authorizationModel: value }
                      }
                    })
                    setHasChanges(true)
                  }}
                >
                  <SelectTrigger>
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="RBAC">Role-Based Access Control</SelectItem>
                    <SelectItem value="ABAC">Attribute-Based Access Control</SelectItem>
                    <SelectItem value="DAC">Discretionary Access Control</SelectItem>
                  </SelectContent>
                </Select>
              </div>
              <div className="flex items-center justify-between">
                <div>
                  <p className="font-medium">Multi-Factor Authentication</p>
                  <p className="text-sm text-gray-600">Require MFA for all user accounts</p>
                </div>
                <Switch
                  checked={settings.technical.accessControls.mfa}
                  onCheckedChange={(checked) => {
                    setSettings({
                      ...settings,
                      technical: {
                        ...settings.technical,
                        accessControls: { ...settings.technical.accessControls, mfa: checked }
                      }
                    })
                    setHasChanges(true)
                  }}
                />
              </div>
              <div>
                <label className="text-sm font-medium text-gray-700">Session Timeout (minutes)</label>
                <Input
                  type="number"
                  value={settings.technical.accessControls.sessionTimeout}
                  onChange={(e) => {
                    setSettings({
                      ...settings,
                      technical: {
                        ...settings.technical,
                        accessControls: { ...settings.technical.accessControls, sessionTimeout: parseInt(e.target.value) }
                      }
                    })
                    setHasChanges(true)
                  }}
                />
              </div>
            </div>
          </Card>
        </TabsContent>

        {/* Operational Settings */}
        <TabsContent value="operational" className="space-y-6">
          <Card className="p-6">
            <h3 className="text-lg font-semibold mb-4 flex items-center">
              <FileText className="w-5 h-5 mr-2" />
              Compliance Procedures
            </h3>
            
            <div className="space-y-4">
              {Object.entries(settings.operational.procedures).map(([key, enabled]) => (
                <div key={key} className="flex items-center justify-between">
                  <div>
                    <p className="font-medium capitalize">
                      {key.replace(/([A-Z])/g, ' $1').trim()} Procedures
                    </p>
                    <p className="text-sm text-gray-600">
                      {getProcedureDescription(key)}
                    </p>
                  </div>
                  <Switch
                    checked={enabled}
                    onCheckedChange={(checked) => {
                      setSettings({
                        ...settings,
                        operational: {
                          ...settings.operational,
                          procedures: { ...settings.operational.procedures, [key]: checked }
                        }
                      })
                      setHasChanges(true)
                    }}
                  />
                </div>
              ))}
            </div>
          </Card>

          <Card className="p-6">
            <h3 className="text-lg font-semibold mb-4 flex items-center">
              <Settings className="w-5 h-5 mr-2" />
              Automation
            </h3>
            
            <div className="space-y-4">
              {Object.entries(settings.operational.automation).map(([key, enabled]) => (
                <div key={key} className="flex items-center justify-between">
                  <div>
                    <p className="font-medium capitalize">
                      {key.replace(/([A-Z])/g, ' $1').trim()}
                    </p>
                    <p className="text-sm text-gray-600">
                      {getAutomationDescription(key)}
                    </p>
                  </div>
                  <Switch
                    checked={enabled}
                    onCheckedChange={(checked) => {
                      setSettings({
                        ...settings,
                        operational: {
                          ...settings.operational,
                          automation: { ...settings.operational.automation, [key]: checked }
                        }
                      })
                      setHasChanges(true)
                    }}
                  />
                </div>
              ))}
            </div>
          </Card>
        </TabsContent>

        {/* Notifications Settings */}
        <TabsContent value="notifications" className="space-y-6">
          <Card className="p-6">
            <h3 className="text-lg font-semibold mb-4 flex items-center">
              <Bell className="w-5 h-5 mr-2" />
              Notification Preferences
            </h3>
            
            <div className="space-y-4">
              {Object.entries(settings.operational.notifications).map(([key, enabled]) => (
                <div key={key} className="flex items-center justify-between">
                  <div>
                    <p className="font-medium capitalize">
                      {key.replace(/([A-Z])/g, ' $1').trim()}
                    </p>
                    <p className="text-sm text-gray-600">
                      {getNotificationDescription(key)}
                    </p>
                  </div>
                  <Switch
                    checked={enabled}
                    onCheckedChange={(checked) => {
                      setSettings({
                        ...settings,
                        operational: {
                          ...settings.operational,
                          notifications: { ...settings.operational.notifications, [key]: checked }
                        }
                      })
                      setHasChanges(true)
                    }}
                  />
                </div>
              ))}
            </div>
          </Card>
        </TabsContent>
      </Tabs>
    </div>
  )
}

// Helper functions
function getRegionDescription(region: Region): string {
  const descriptions = {
    'EU': 'European Union - GDPR Compliance',
    'CA': 'California - CCPA Compliance',
    'BR': 'Brazil - LGPD Compliance',
    'CA_PROV': 'Canada - PIPEDA Compliance',
    'AU': 'Australia - Privacy Act Compliance',
    'IN': 'India - DPDP Act Compliance'
  }
  return descriptions[region] || 'General Compliance'
}

function getProcedureDescription(key: string): string {
  const descriptions = {
    dataSubjectRights: 'Automated handling of data subject rights requests',
    breachResponse: 'Procedures for responding to data breaches',
    consentManagement: 'Management of user consents and preferences',
    privacyImpactAssessment: 'Assessment procedures for high-risk processing',
    vendorManagement: 'Assessment and management of data processors'
  }
  return descriptions[key] || 'Compliance procedure'
}

function getAutomationDescription(key: string): string {
  const descriptions = {
    consentExpiryCheck: 'Automatically check for expiring consents',
    dataRetentionCheck: 'Check data retention compliance',
    complianceReportGeneration: 'Generate periodic compliance reports',
    alertNotifications: 'Send alerts for compliance issues'
  }
  return descriptions[key] || 'Automation feature'
}

function getNotificationDescription(key: string): string {
  const descriptions = {
    emailNotifications: 'Receive notifications via email',
    realTimeAlerts: 'Get instant alerts for critical events',
    dailyDigest: 'Daily summary of compliance activities',
    weeklyReports: 'Weekly compliance status reports'
  }
  return descriptions[key] || 'Notification preference'
}