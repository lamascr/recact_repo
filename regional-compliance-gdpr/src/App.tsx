import { BrowserRouter as Router, Routes, Route } from 'react-router-dom'
import { Toaster } from 'sonner'
import MainLayout from '@/components/MainLayout'
import ComplianceDashboard from '@/pages/ComplianceDashboard'
import ConsentManagement from '@/components/ConsentManagement'
import DataSubjectRights from '@/components/DataSubjectRights'
import AuditLogs from '@/components/AuditLogs'
import ComplianceReports from '@/components/ComplianceReports'
import PrivacyImpactAssessment from '@/components/PrivacyImpactAssessment'
import ComplianceSettings from '@/components/ComplianceSettings'
import './App.css'

function App() {
  return (
    <Router>
      <div className="min-h-screen bg-gray-50">
        <MainLayout>
          <Routes>
            {/* Ruta principal - Dashboard de compliance */}
            <Route 
              path="/" 
              element={<ComplianceDashboard />} 
            />
            
            {/* Gestión de consentimientos */}
            <Route 
              path="/consent" 
              element={<ConsentManagement />} 
            />
            
            {/* Derechos de los titulares de datos */}
            <Route 
              path="/data-rights" 
              element={<DataSubjectRights />} 
            />
            
            {/* Logs de auditoría */}
            <Route 
              path="/audit" 
              element={<AuditLogs />} 
            />
            
            {/* Reportes de compliance */}
            <Route 
              path="/reports" 
              element={<ComplianceReports />} 
            />
            
            {/* Evaluación de Impacto de Privacidad */}
            <Route 
              path="/pia" 
              element={<PrivacyImpactAssessment />} 
            />
            
            {/* Configuraciones de compliance */}
            <Route 
              path="/settings" 
              element={<ComplianceSettings />} 
            />
          </Routes>
        </MainLayout>
        
        {/* Notificaciones toast */}
        <Toaster position="top-right" richColors />
      </div>
    </Router>
  )
}

export default App