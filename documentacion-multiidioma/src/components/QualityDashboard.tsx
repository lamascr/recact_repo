import React, { useState } from 'react'
import { 
  ShieldCheck, 
  AlertTriangle, 
  CheckCircle, 
  XCircle, 
  TrendingUp, 
  TrendingDown, 
  BarChart3,
  RefreshCw,
  Filter,
  Download,
  Eye,
  Clock,
  Star,
  Target
} from 'lucide-react'
import { useTranslationStats, useQualityMetrics } from '../hooks/useDocumentationStats'
import { LineChart, Line, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer, BarChart, Bar, PieChart, Pie, Cell } from 'recharts'

interface QualityDashboardProps {
  selectedLanguages: string[]
}

export function QualityDashboard({ selectedLanguages }: QualityDashboardProps) {
  const [timeRange, setTimeRange] = useState<'7d' | '30d' | '90d'>('30d')
  const [selectedLanguage, setSelectedLanguage] = useState<string>('all')
  const [showFilters, setShowFilters] = useState(false)

  const { data: stats, isLoading } = useTranslationStats(
    selectedLanguage === 'all' ? undefined : selectedLanguage
  )

  if (isLoading) {
    return (
      <div className="flex items-center justify-center h-64">
        <RefreshCw className="h-8 w-8 animate-spin text-gray-400" />
        <span className="ml-2 text-gray-500">Cargando métricas de calidad...</span>
      </div>
    )
  }

  // Datos de ejemplo para el gráfico (en producción vendrían de la API)
  const qualityTrendData = [
    { date: '2024-01', avgScore: 0.75, validated: 45, pending: 12 },
    { date: '2024-02', avgScore: 0.78, validated: 52, pending: 8 },
    { date: '2024-03', avgScore: 0.82, validated: 68, pending: 5 },
    { date: '2024-04', avgScore: 0.85, validated: 73, pending: 3 },
    { date: '2024-05', avgScore: 0.88, validated: 89, pending: 2 },
    { date: '2024-06', avgScore: 0.91, validated: 95, pending: 1 }
  ]

  const qualityDistributionData = [
    { name: 'Excelente (90-100%)', value: 45, color: '#10b981' },
    { name: 'Buena (70-89%)', value: 32, color: '#3b82f6' },
    { name: 'Regular (50-69%)', value: 18, color: '#f59e0b' },
    { name: 'Deficiente (<50%)', value: 5, color: '#ef4444' }
  ]

  const languageComparisonData = [
    { language: 'Inglés', avgScore: 0.92, validated: 98 },
    { language: 'Francés', avgScore: 0.87, validated: 89 },
    { language: 'Alemán', avgScore: 0.84, validated: 85 },
    { language: 'Italiano', avgScore: 0.89, validated: 92 },
    { language: 'Portugués', avgScore: 0.81, validated: 78 }
  ]

  return (
    <div className="space-y-6">
      {/* Header con controles */}
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
        <div>
          <h2 className="text-lg font-medium text-gray-900">
            Dashboard de Calidad
          </h2>
          <p className="text-sm text-gray-500">
            Análisis detallado de la calidad de traducciones
          </p>
        </div>

        <div className="flex items-center space-x-3">
          <select
            value={selectedLanguage}
            onChange={(e) => setSelectedLanguage(e.target.value)}
            className="px-3 py-2 border border-gray-300 rounded-md text-sm focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-blue-500"
          >
            <option value="all">Todos los idiomas</option>
            {selectedLanguages.map(lang => (
              <option key={lang} value={lang}>{lang.toUpperCase()}</option>
            ))}
          </select>

          <select
            value={timeRange}
            onChange={(e) => setTimeRange(e.target.value as any)}
            className="px-3 py-2 border border-gray-300 rounded-md text-sm focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-blue-500"
          >
            <option value="7d">Últimos 7 días</option>
            <option value="30d">Últimos 30 días</option>
            <option value="90d">Últimos 90 días</option>
          </select>

          <button
            onClick={() => setShowFilters(!showFilters)}
            className="inline-flex items-center px-3 py-2 border border-gray-300 shadow-sm text-sm font-medium rounded-md text-gray-700 bg-white hover:bg-gray-50"
          >
            <Filter className="h-4 w-4 mr-2" />
            Filtros
          </button>
        </div>
      </div>

      {/* Métricas principales */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6">
        <MetricCard
          title="Calidad Promedio"
          value="87.3%"
          change="+2.1%"
          trend="up"
          icon={ShieldCheck}
          color="text-green-600"
          bgColor="bg-green-100"
        />
        <MetricCard
          title="Documentos Validados"
          value="247"
          change="+15"
          trend="up"
          icon={CheckCircle}
          color="text-blue-600"
          bgColor="bg-blue-100"
        />
        <MetricCard
          title="Necesitan Revisión"
          value="12"
          change="-5"
          trend="down"
          icon={AlertTriangle}
          color="text-yellow-600"
          bgColor="bg-yellow-100"
        />
        <MetricCard
          title="Tiempo Promedio"
          value="3.2 min"
          change="-0.8 min"
          trend="down"
          icon={Clock}
          color="text-purple-600"
          bgColor="bg-purple-100"
        />
      </div>

      {/* Gráficos principales */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        {/* Tendencia de calidad */}
        <div className="bg-white rounded-lg shadow p-6">
          <div className="flex items-center justify-between mb-4">
            <h3 className="text-lg font-medium text-gray-900">
              Tendencia de Calidad
            </h3>
            <TrendingUp className="h-5 w-5 text-green-500" />
          </div>
          <ResponsiveContainer width="100%" height={300}>
            <LineChart data={qualityTrendData}>
              <CartesianGrid strokeDasharray="3 3" />
              <XAxis dataKey="date" />
              <YAxis />
              <Tooltip />
              <Line 
                type="monotone" 
                dataKey="avgScore" 
                stroke="#3b82f6" 
                strokeWidth={3}
                dot={{ fill: '#3b82f6', strokeWidth: 2, r: 4 }}
              />
            </LineChart>
          </ResponsiveContainer>
        </div>

        {/* Distribución de calidad */}
        <div className="bg-white rounded-lg shadow p-6">
          <div className="flex items-center justify-between mb-4">
            <h3 className="text-lg font-medium text-gray-900">
              Distribución de Calidad
            </h3>
            <BarChart3 className="h-5 w-5 text-blue-500" />
          </div>
          <ResponsiveContainer width="100%" height={300}>
            <PieChart>
              <Pie
                data={qualityDistributionData}
                cx="50%"
                cy="50%"
                innerRadius={60}
                outerRadius={100}
                paddingAngle={5}
                dataKey="value"
              >
                {qualityDistributionData.map((entry, index) => (
                  <Cell key={`cell-${index}`} fill={entry.color} />
                ))}
              </Pie>
              <Tooltip />
            </PieChart>
          </ResponsiveContainer>
          <div className="mt-4 grid grid-cols-2 gap-2">
            {qualityDistributionData.map((item, index) => (
              <div key={index} className="flex items-center">
                <div 
                  className="w-3 h-3 rounded-full mr-2" 
                  style={{ backgroundColor: item.color }}
                />
                <span className="text-xs text-gray-600">{item.name}</span>
              </div>
            ))}
          </div>
        </div>
      </div>

      {/* Comparación por idiomas */}
      <div className="bg-white rounded-lg shadow">
        <div className="px-6 py-4 border-b border-gray-200">
          <h3 className="text-lg font-medium text-gray-900">
            Comparación por Idiomas
          </h3>
        </div>
        <div className="p-6">
          <ResponsiveContainer width="100%" height={300}>
            <BarChart data={languageComparisonData}>
              <CartesianGrid strokeDasharray="3 3" />
              <XAxis dataKey="language" />
              <YAxis />
              <Tooltip />
              <Bar dataKey="avgScore" fill="#3b82f6" />
            </BarChart>
          </ResponsiveContainer>
        </div>
      </div>

      {/* Tabla de detalles */}
      <div className="bg-white rounded-lg shadow">
        <div className="px-6 py-4 border-b border-gray-200">
          <h3 className="text-lg font-medium text-gray-900">
            Detalles por Idioma
          </h3>
        </div>
        <div className="overflow-x-auto">
          <table className="min-w-full divide-y divide-gray-200">
            <thead className="bg-gray-50">
              <tr>
                <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                  Idioma
                </th>
                <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                  Calidad Promedio
                </th>
                <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                  Validados
                </th>
                <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                  Pendientes
                </th>
                <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                  Estado
                </th>
                <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                  Acciones
                </th>
              </tr>
            </thead>
            <tbody className="bg-white divide-y divide-gray-200">
              {languageComparisonData.map((lang, index) => (
                <tr key={index} className="hover:bg-gray-50">
                  <td className="px-6 py-4 whitespace-nowrap">
                    <div className="flex items-center">
                      <span className="text-sm font-medium text-gray-900">
                        {lang.language}
                      </span>
                    </div>
                  </td>
                  <td className="px-6 py-4 whitespace-nowrap">
                    <div className="flex items-center">
                      <div className="text-sm text-gray-900 mr-2">
                        {(lang.avgScore * 100).toFixed(1)}%
                      </div>
                      <div className="w-16 bg-gray-200 rounded-full h-2">
                        <div 
                          className="bg-blue-600 h-2 rounded-full" 
                          style={{ width: `${lang.avgScore * 100}%` }}
                        />
                      </div>
                    </div>
                  </td>
                  <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-900">
                    {lang.validated}
                  </td>
                  <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-900">
                    {Math.floor(Math.random() * 10) + 1}
                  </td>
                  <td className="px-6 py-4 whitespace-nowrap">
                    <span className="inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-medium bg-green-100 text-green-800">
                      <CheckCircle className="h-3 w-3 mr-1" />
                      Excelente
                    </span>
                  </td>
                  <td className="px-6 py-4 whitespace-nowrap text-sm font-medium space-x-2">
                    <button className="text-blue-600 hover:text-blue-900">
                      <Eye className="h-4 w-4" />
                    </button>
                    <button className="text-green-600 hover:text-green-900">
                      <Download className="h-4 w-4" />
                    </button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>

      {/* Recomendaciones */}
      <div className="bg-white rounded-lg shadow p-6">
        <div className="flex items-center mb-4">
          <Target className="h-5 w-5 text-blue-600 mr-2" />
          <h3 className="text-lg font-medium text-gray-900">
            Recomendaciones de Mejora
          </h3>
        </div>
        <div className="space-y-3">
          <RecommendationItem
            title="Optimizar traducción al alemán"
            description="La calidad promedio está 3% por debajo del objetivo. Considerar ajustes en el modelo de traducción."
            priority="medium"
            impact="medium"
          />
          <RecommendationItem
            title="Aumentar validaciones automáticas"
            description="El 95% de los documentos son validados exitosamente. Expandir la cobertura de validación automática."
            priority="high"
            impact="high"
          />
          <RecommendationItem
            title="Mejorar terminología técnica"
            description="Se detectaron inconsistencias en términos técnicos en 3 documentos. Actualizar glosario."
            priority="medium"
            impact="medium"
          />
        </div>
      </div>
    </div>
  )
}

// Componente para métricas individuales
function MetricCard({ 
  title, 
  value, 
  change, 
  trend, 
  icon: Icon, 
  color, 
  bgColor 
}: {
  title: string
  value: string
  change: string
  trend: 'up' | 'down'
  icon: any
  color: string
  bgColor: string
}) {
  return (
    <div className="bg-white rounded-lg shadow p-6">
      <div className="flex items-center">
        <div className={`flex-shrink-0 p-3 rounded-lg ${bgColor}`}>
          <Icon className={`h-6 w-6 ${color}`} />
        </div>
        <div className="ml-4">
          <h3 className="text-sm font-medium text-gray-500">{title}</h3>
          <div className="flex items-baseline">
            <p className="text-2xl font-semibold text-gray-900">{value}</p>
            <div className={`ml-2 flex items-baseline text-sm font-semibold ${
              trend === 'up' ? 'text-green-600' : 'text-red-600'
            }`}>
              {trend === 'up' ? <TrendingUp className="h-4 w-4 mr-1" /> : <TrendingDown className="h-4 w-4 mr-1" />}
              {change}
            </div>
          </div>
        </div>
      </div>
    </div>
  )
}

// Componente para recomendaciones
function RecommendationItem({ 
  title, 
  description, 
  priority, 
  impact 
}: {
  title: string
  description: string
  priority: 'high' | 'medium' | 'low'
  impact: 'high' | 'medium' | 'low'
}) {
  const getPriorityColor = (priority: string) => {
    switch (priority) {
      case 'high': return 'bg-red-100 text-red-800'
      case 'medium': return 'bg-yellow-100 text-yellow-800'
      case 'low': return 'bg-green-100 text-green-800'
      default: return 'bg-gray-100 text-gray-800'
    }
  }

  return (
    <div className="border border-gray-200 rounded-lg p-4">
      <div className="flex items-start justify-between">
        <div className="flex-1">
          <div className="flex items-center mb-2">
            <h4 className="text-sm font-medium text-gray-900 mr-2">{title}</h4>
            <span className={`inline-flex items-center px-2 py-0.5 rounded-full text-xs font-medium ${getPriorityColor(priority)}`}>
              {priority}
            </span>
          </div>
          <p className="text-sm text-gray-600">{description}</p>
        </div>
        <div className="ml-4 flex-shrink-0">
          <button className="text-sm text-blue-600 hover:text-blue-800">
            Ver detalles
          </button>
        </div>
      </div>
    </div>
  )
}