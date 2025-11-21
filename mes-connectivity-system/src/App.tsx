import { Routes, Route } from 'react-router-dom'
import { Layout } from '@/components/layout/Layout'
import { Dashboard } from '@/pages/Dashboard'
import { ProductionLines } from '@/pages/ProductionLines'
import { WorkOrders } from '@/pages/WorkOrders'
import { Inventory } from '@/pages/Inventory'
import { Integrations } from '@/pages/Integrations'
import { Reports } from '@/pages/Reports'
import { Quality } from '@/pages/Quality'
import { Settings } from '@/pages/Settings'
import { ProtectedRoute } from '@/components/layout/ProtectedRoute'

function App() {
  return (
    <ProtectedRoute>
      <Layout>
        <Routes>
          <Route path="/" element={<Dashboard />} />
          <Route path="/dashboard" element={<Dashboard />} />
          <Route path="/production-lines" element={<ProductionLines />} />
          <Route path="/work-orders" element={<WorkOrders />} />
          <Route path="/inventory" element={<Inventory />} />
          <Route path="/integrations" element={<Integrations />} />
          <Route path="/quality" element={<Quality />} />
          <Route path="/reports" element={<Reports />} />
          <Route path="/settings" element={<Settings />} />
        </Routes>
      </Layout>
    </ProtectedRoute>
  )
}

export default App