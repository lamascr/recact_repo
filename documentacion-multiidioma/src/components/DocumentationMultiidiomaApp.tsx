import React, { useState } from 'react'
import { 
  BookOpen, 
  Languages, 
  Download, 
  Settings, 
  FileText, 
  BarChart3,
  Globe,
  Zap,
  ShieldCheck,
  Workflow,
  Database,
  Activity,
  RefreshCw,
  Plus
} from 'lucide-react'
import { useDocumentationStats } from '../hooks/useDocumentationStats'
import { DocumentationGrid } from './DocumentationGrid'
import { QualityDashboard } from './QualityDashboard'
import { ExportPanel } from './ExportPanel'
import { IntegrationPanel } from './IntegrationPanel'
import { ProcessingJobsPanel } from './ProcessingJobsPanel'
import { GenerateTranslationsModal } from './GenerateTranslationsModal'
import { LanguageSelector } from './LanguageSelector'

type TabType = 'documents' | 'quality' | 'export' | 'integrations' | 'jobs' | 'stats'

export function DocumentationMultiidiomaApp() {
  const [activeTab, setActiveTab] = useState<TabType>('documents')
  const [selectedLanguages, setSelectedLanguages] = useState<string[]>(['es', 'en'])
  const [showGenerateModal, setShowGenerateModal] = useState(false)

  const { data: stats, isLoading: statsLoading } = useDocumentationStats()

  const tabs = [
    {
      id: 'documents' as TabType,
      label: 'Documentos',
      icon: BookOpen,
      description: 'Gestionar documentación traducida'
    },
    {
      id: 'quality' as TabType,
      label: 'Calidad',
      icon: ShieldCheck,
      description: 'Validación y métricas de calidad'
    },
    {
      id: 'export' as TabType,
      label: 'Exportación',
      icon: Download,
      description: 'Exportar documentación multiidioma'
    },
    {
      id: 'integrations' as TabType,
      label: 'Integraciones',
      icon: Workflow,
      description: 'Configurar sistemas externos'
    },
    {
      id: 'jobs' as TabType,
      label: 'Procesamiento',
      icon: Activity,
      description: 'Jobs y tareas automáticas'
    },
    {
      id: 'stats' as TabType,
      label: 'Estadísticas',
      icon: BarChart3,
      description: 'Análisis y métricas'
    }
  ]

  const renderContent = () => {
    switch (activeTab) {
      case 'documents':
        return (
          <DocumentationGrid 
            selectedLanguages={selectedLanguages}
            onRefresh={() => window.location.reload()}
          />
        )
      case 'quality':
        return <QualityDashboard selectedLanguages={selectedLanguages} />
      case 'export':
        return <ExportPanel selectedLanguages={selectedLanguages} />
      case 'integrations':
        return <IntegrationPanel />
      case 'jobs':
        return <ProcessingJobsPanel />
      case 'stats':
        return (
          <div className="space-y-6">
            {statsLoading ? (
              <div className="flex items-center justify-center h-64">
                <RefreshCw className="h-8 w-8 animate-spin text-gray-400" />
              </div>
            ) : (
              <StatsOverview stats={stats} />
            )}
          </div>
        )
      default:
        return null
    }
  }

  return (
    <div className="min-h-screen bg-gray-50">
      {/* Header */}
      <header className="bg-white shadow-sm border-b">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="flex items-center justify-between h-16">
            {/* Logo y título */}
            <div className="flex items-center space-x-3">
              <div className="flex items-center justify-center w-10 h-10 bg-gradient-to-r from-blue-600 to-purple-600 rounded-lg">
                <Languages className="h-6 w-6 text-white" />
              </div>
              <div>
                <h1 className="text-xl font-semibold text-gray-900">
                  Documentación Multiidioma
                </h1>
                <p className="text-sm text-gray-500">
                  Sistema automático de traducción y validación
                </p>
              </div>
            </div>

            {/* Controles superiores */}
            <div className="flex items-center space-x-4">
              <LanguageSelector
                selected={selectedLanguages}
                onChange={setSelectedLanguages}
              />
              
              <button
                onClick={() => setShowGenerateModal(true)}
                className="inline-flex items-center px-4 py-2 border border-transparent text-sm font-medium rounded-md text-white bg-blue-600 hover:bg-blue-700 focus:outline-none focus:ring-2 focus:ring-offset-2 focus:ring-blue-500"
              >
                <Plus className="h-4 w-4 mr-2" />
                Generar Traducciones
              </button>
            </div>
          </div>
        </div>
      </header>

      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-6">
        <div className="flex flex-col lg:flex-row gap-6">
          {/* Sidebar con tabs */}
          <div className="lg:w-64 flex-shrink-0">
            <nav className="space-y-1">
              {tabs.map((tab) => {
                const Icon = tab.icon
                return (
                  <button
                    key={tab.id}
                    onClick={() => setActiveTab(tab.id)}
                    className={`
                      w-full group flex items-center px-3 py-2 text-sm font-medium rounded-md text-left transition-colors
                      ${activeTab === tab.id
                        ? 'bg-blue-100 text-blue-700 border-r-2 border-blue-600'
                        : 'text-gray-600 hover:text-gray-900 hover:bg-gray-100'
                      }
                    `}
                  >
                    <Icon className={`
                      mr-3 h-5 w-5 flex-shrink-0
                      ${activeTab === tab.id ? 'text-blue-600' : 'text-gray-400 group-hover:text-gray-500'}
                    `} />
                    <div className="flex-1">
                      <div className="font-medium">{tab.label}</div>
                      <div className="text-xs text-gray-500 group-hover:text-gray-600">
                        {tab.description}
                      </div>
                    </div>
                  </button>
                )
              })}
            </nav>

            {/* Estadísticas rápidas */}
            {stats && (
              <div className="mt-8 bg-white rounded-lg shadow p-4">
                <h3 className="text-sm font-medium text-gray-900 mb-3">
                  Resumen Rápido
                </h3>
                <div className="space-y-2">
                  <div className="flex justify-between text-sm">
                    <span className="text-gray-500">Total Documentos</span>
                    <span className="font-medium">{stats.totalDocuments}</span>
                  </div>
                  <div className="flex justify-between text-sm">
                    <span className="text-gray-500">Idiomas</span>
                    <span className="font-medium">{stats.languages}</span>
                  </div>
                  <div className="flex justify-between text-sm">
                    <span className="text-gray-500">Calidad Promedio</span>
                    <span className="font-medium">
                      {stats.avgQuality ? `${(stats.avgQuality * 100).toFixed(1)}%` : 'N/A'}
                    </span>
                  </div>
                  <div className="flex justify-between text-sm">
                    <span className="text-gray-500">Validados</span>
                    <span className="font-medium">{stats.validated}</span>
                  </div>
                </div>
              </div>
            )}
          </div>

          {/* Contenido principal */}
          <div className="flex-1">
            {renderContent()}
          </div>
        </div>
      </div>

      {/* Modal de generación de traducciones */}
      {showGenerateModal && (
        <GenerateTranslationsModal
          onClose={() => setShowGenerateModal(false)}
          selectedLanguages={selectedLanguages}
        />
      )}
    </div>
  )
}

// Componente de estadísticas rápidas
function StatsOverview({ stats }: { stats: any }) {
  const statCards = [
    {
      title: 'Total Documentos',
      value: stats.totalDocuments,
      icon: FileText,
      color: 'text-blue-600',
      bgColor: 'bg-blue-100'
    },
    {
      title: 'Idiomas Soportados',
      value: stats.languages,
      icon: Globe,
      color: 'text-green-600',
      bgColor: 'bg-green-100'
    },
    {
      title: 'Traducciones Generadas',
      value: stats.generated,
      icon: Languages,
      color: 'text-purple-600',
      bgColor: 'bg-purple-100'
    },
    {
      title: 'Calidad Promedio',
      value: stats.avgQuality ? `${(stats.avgQuality * 100).toFixed(1)}%` : 'N/A',
      icon: ShieldCheck,
      color: 'text-orange-600',
      bgColor: 'bg-orange-100'
    },
    {
      title: 'Validados',
      value: stats.validated,
      icon: Zap,
      color: 'text-emerald-600',
      bgColor: 'bg-emerald-100'
    },
    {
      title: 'En Proceso',
      value: stats.processing,
      icon: RefreshCw,
      color: 'text-yellow-600',
      bgColor: 'bg-yellow-100'
    }
  ]

  return (
    <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
      {statCards.map((card, index) => {
        const Icon = card.icon
        return (
          <div key={index} className="bg-white rounded-lg shadow p-6">
            <div className="flex items-center">
              <div className={`flex-shrink-0 p-3 rounded-lg ${card.bgColor}`}>
                <Icon className={`h-6 w-6 ${card.color}`} />
              </div>
              <div className="ml-4">
                <h3 className="text-sm font-medium text-gray-500">{card.title}</h3>
                <p className="text-2xl font-semibold text-gray-900">{card.value}</p>
              </div>
            </div>
          </div>
        )
      })}
    </div>
  )
}