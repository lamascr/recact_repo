import React from 'react'
import { QueryClient, QueryClientProvider } from '@tanstack/react-query'
import { Toaster } from 'react-hot-toast'
import { IoTPredictiveDashboard } from '@/components/IoTPredictiveDashboard'
import './App.css'

// Crear cliente de React Query
const queryClient = new QueryClient({
  defaultOptions: {
    queries: {
      staleTime: 10000, // 10 segundos
      gcTime: 300000, // 5 minutos
      retry: (failureCount, error) => {
        // No reintentar en errores de autenticación
        if (error?.message?.includes('401') || error?.message?.includes('403')) {
          return false
        }
        // Reintentar hasta 3 veces para otros errores
        return failureCount < 3
      },
    },
    mutations: {
      retry: false,
    },
  },
})

function App() {
  return (
    <QueryClientProvider client={queryClient}>
      <div className="App">
        <IoTPredictiveDashboard />
        
        {/* Configuración de notificaciones */}
        <Toaster
          position="top-right"
          toastOptions={{
            duration: 4000,
            style: {
              background: '#1e293b',
              color: '#f1f5f9',
              border: '1px solid #334155',
            },
            success: {
              iconTheme: {
                primary: '#10b981',
                secondary: '#f1f5f9',
              },
            },
            error: {
              iconTheme: {
                primary: '#ef4444',
                secondary: '#f1f5f9',
              },
            },
          }}
        />
      </div>
    </QueryClientProvider>
  )
}

export default App