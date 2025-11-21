import React, { useState, useEffect } from 'react'
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card'
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs'
import { Alert, AlertDescription, AlertTitle } from '@/components/ui/alert'
import { Button } from '@/components/ui/button'
import { Badge } from '@/components/ui/badge'
import { Progress } from '@/components/ui/progress'
import { 
  AlertTriangle, 
  Brain, 
  TrendingUp, 
  Activity, 
  Shield, 
  Settings, 
  RefreshCw,
  CheckCircle,
  XCircle,
  Clock,
  Zap,
  BarChart3,
  Target,
  Cpu,
  Database,
  PlayCircle,
  Download,
  Upload
} from 'lucide-react'
import { LineChart, Line, AreaChart, Area, BarChart, Bar, PieChart, Pie, Cell, XAxis, YAxis, CartesianGrid, Tooltip, Legend, ResponsiveContainer, ComposedChart } from 'recharts'
import { MLAnomalyService } from '@/services/mlAnomalyService'
import type { AnomalyResult, MLAlert } from '@/lib/supabase'

const COLORS = ['#0088FE', '#00C49F', '#FFBB28', '#FF8042', '#8884d8']

export default function MLAnomalyDashboard() {
  const [loading, setLoading] = useState(true)
  const [metrics, setMetrics] = useState<any>(null)
  const [anomalies, setAnomalies] = useState<AnomalyResult[]>([])
  const [alerts, setAlerts] = useState<MLAlert[]>([])
  const [predictions, setPredictions] = useState<any[]>([])
  const [trainingData, setTrainingData] = useState<any[]>([])
  const [selectedTab, setSelectedTab] = useState('overview')
  const [lastUpdate, setLastUpdate] = useState<Date>(new Date())
  const [isTraining, setIsTraining] = useState(false)
  const mlService = MLAnomalyService.getInstance()

  useEffect(() => {
    loadDashboardData()
    const interval = setInterval(loadDashboardData, 30000) // Actualizar cada 30 segundos
    return () => clearInterval(interval)
  }, [])

  const loadDashboardData = async () => {
    try {
      setLoading(true)
      const [dashboardData, trainingMetrics] = await Promise.all([
        mlService.getDashboardMetrics(),
        mlService.getTrainingMetrics({ limit: 10 }).catch(() => [])
      ])
      
      setMetrics(dashboardData)
      setAnomalies(dashboardData.anomalies || [])
      setAlerts(dashboardData.alerts || [])
      setPredictions(dashboardData.predictions || [])
      setTrainingData(trainingMetrics || [])
      setLastUpdate(new Date())
    } catch (error) {
      console.error('Error cargando datos del dashboard:', error)
    } finally {
      setLoading(false)
    }
  }

  const handleProcessAlerts = async () => {
    try {
      await mlService.processRealtimeAlerts({ auto_process: true })
      await loadDashboardData()
    } catch (error) {
      console.error('Error procesando alertas:', error)
    }
  }

  const handleTrainInventoryModel = async () => {
    try {
      setIsTraining(true)
      await mlService.trainInventoryModel({ retrain_days: 7 })
      await loadDashboardData()
    } catch (error) {
      console.error('Error entrenando modelo de inventario:', error)
    } finally {
      setIsTraining(false)
    }
  }

  const handleRunAdvancedAnalysis = async () => {
    try {
      setLoading(true)
      const result = await mlService.runAdvancedAnalysis({
        analysis_type: 'comprehensive',
        time_range: '30d',
        algorithms: ['isolation_forest', 'local_outlier_factor', 'one_class_svm']
      })
      console.log('Análisis avanzado completado:', result)
      await loadDashboardData()
    } catch (error) {
      console.error('Error ejecutando análisis avanzado:', error)
    } finally {
      setLoading(false)
    }
  }

  const handleGenerateReport = async () => {
    try {
      const report = await mlService.generateMLPerformanceReport({
        report_type: 'weekly',
        include_predictions: true
      })
      console.log('Reporte generado:', report)
    } catch (error) {
      console.error('Error generando reporte:', error)
    }
  }

  const getSeverityColor = (severity: string) => {
    switch (severity) {
      case 'critical': return 'bg-red-500'
      case 'high': return 'bg-orange-500'
      case 'medium': return 'bg-yellow-500'
      case 'low': return 'bg-blue-500'
      default: return 'bg-gray-500'
    }
  }

  const getStatusColor = (status: string) => {
    switch (status) {
      case 'resolved': return 'bg-green-500'
      case 'in_progress': return 'bg-blue-500'
      case 'escalated': return 'bg-orange-500'
      case 'open': return 'bg-red-500'
      default: return 'bg-gray-500'
    }
  }

  // Preparar datos para gráficos
  const chartData = anomalies.slice(0, 20).map((anomaly, index) => ({
    name: `A-${index + 1}`,
    score: anomaly.score,
    severity: anomaly.severity,
    time: new Date(anomaly.created_at).toLocaleTimeString()
  }))

  const severityDistribution = [
    { name: 'Críticas', value: alerts.filter(a => a.severity === 'critical').length, color: '#dc2626' },
    { name: 'Altas', value: alerts.filter(a => a.severity === 'high').length, color: '#ea580c' },
    { name: 'Medias', value: alerts.filter(a => a.severity === 'medium').length, color: '#ca8a04' },
    { name: 'Bajas', value: alerts.filter(a => a.severity === 'low').length, color: '#2563eb' }
  ]

  const statusDistribution = [
    { name: 'Abiertas', value: alerts.filter(a => a.status === 'open').length, color: '#dc2626' },
    { name: 'En Progreso', value: alerts.filter(a => a.status === 'in_progress').length, color: '#2563eb' },
    { name: 'Resueltas', value: alerts.filter(a => a.status === 'resolved').length, color: '#16a34a' },
    { name: 'Escaladas', value: alerts.filter(a => a.status === 'escalated').length, color: '#ea580c' }
  ]

  // Función para obtener distribución de tipos de predicción
  const getPredictionTypeDistribution = () => {
    const typeCount: { [key: string]: number } = {}
    
    predictions.forEach(prediction => {
      const type = prediction.prediction_type || 'unknown'
      typeCount[type] = (typeCount[type] || 0) + 1
    })

    return Object.entries(typeCount).map(([type, count]) => ({
      type: type.replace('_', ' ').toUpperCase(),
      count
    }))
  }

  if (loading && !metrics) {
    return (
      <div className="flex items-center justify-center min-h-screen">
        <div className="text-center">
          <RefreshCw className="h-8 w-8 animate-spin mx-auto mb-4" />
          <p className="text-lg font-medium">Cargando Dashboard ML...</p>
        </div>
      </div>
    )
  }

  return (
    <div className="min-h-screen bg-gray-50 p-6">
      <div className="max-w-7xl mx-auto space-y-6">
        {/* Header */}
        <div className="flex justify-between items-center">
          <div>
            <h1 className="text-3xl font-bold text-gray-900 flex items-center gap-2">
              <Brain className="h-8 w-8 text-blue-600" />
              Dashboard ML - Detección de Anomalías
            </h1>
            <p className="text-gray-600 mt-1">
              Sistema de monitoreo inteligente con Isolation Forest y análisis predictivo
            </p>
          </div>
          <div className="flex items-center gap-4">
            <Badge variant="outline" className="text-sm">
              <Clock className="h-3 w-3 mr-1" />
              Última actualización: {lastUpdate.toLocaleTimeString()}
            </Badge>
            <Button onClick={loadDashboardData} disabled={loading}>
              <RefreshCw className={`h-4 w-4 mr-2 ${loading ? 'animate-spin' : ''}`} />
              Actualizar
            </Button>
          </div>
        </div>

        {/* Métricas principales */}
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-5 gap-6">
          <Card>
            <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
              <CardTitle className="text-sm font-medium">Total de Anomalías</CardTitle>
              <AlertTriangle className="h-4 w-4 text-orange-600" />
            </CardHeader>
            <CardContent>
              <div className="text-2xl font-bold">{metrics?.summary?.total_anomalies || 0}</div>
              <p className="text-xs text-gray-600">
                {((metrics?.summary?.total_anomalies || 0) / (metrics?.summary?.total_records || 1) * 100).toFixed(1)}% del total
              </p>
            </CardContent>
          </Card>

          <Card>
            <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
              <CardTitle className="text-sm font-medium">Alertas Críticas</CardTitle>
              <XCircle className="h-4 w-4 text-red-600" />
            </CardHeader>
            <CardContent>
              <div className="text-2xl font-bold text-red-600">{metrics?.summary?.critical_alerts || 0}</div>
              <p className="text-xs text-gray-600">
                Requieren atención inmediata
              </p>
            </CardContent>
          </Card>

          <Card>
            <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
              <CardTitle className="text-sm font-medium">Accuracy ML</CardTitle>
              <Shield className="h-4 w-4 text-green-600" />
            </CardHeader>
            <CardContent>
              <div className="text-2xl font-bold text-green-600">
                {((metrics?.summary?.detection_accuracy || 0) * 100).toFixed(1)}%
              </div>
              <Progress value={(metrics?.summary?.detection_accuracy || 0) * 100} className="mt-2" />
            </CardContent>
          </Card>

          <Card>
            <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
              <CardTitle className="text-sm font-medium">Predicciones Activas</CardTitle>
              <Brain className="h-4 w-4 text-purple-600" />
            </CardHeader>
            <CardContent>
              <div className="text-2xl font-bold">{metrics?.summary?.active_predictions || 0}</div>
              <p className="text-xs text-gray-600">
                ML predictions en curso
              </p>
            </CardContent>
          </Card>

          <Card>
            <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
              <CardTitle className="text-sm font-medium">Modelos Entrenados</CardTitle>
              <Cpu className="h-4 w-4 text-blue-600" />
            </CardHeader>
            <CardContent>
              <div className="text-2xl font-bold">{trainingData?.length || 0}</div>
              <p className="text-xs text-gray-600">
                Últimos entrenamientos
              </p>
            </CardContent>
          </Card>
        </div>

        {/* Tabs principales */}
        <Tabs value={selectedTab} onValueChange={setSelectedTab} className="space-y-4">
          <TabsList className="grid w-full grid-cols-6">
            <TabsTrigger value="overview">Resumen</TabsTrigger>
            <TabsTrigger value="anomalies">Anomalías</TabsTrigger>
            <TabsTrigger value="alerts">Alertas ML</TabsTrigger>
            <TabsTrigger value="predictions">Predicciones</TabsTrigger>
            <TabsTrigger value="training">Entrenamiento</TabsTrigger>
            <TabsTrigger value="analytics">Analytics</TabsTrigger>
          </TabsList>

          {/* Tab Resumen */}
          <TabsContent value="overview" className="space-y-6">
            <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
              {/* Distribución de severidad */}
              <Card>
                <CardHeader>
                  <CardTitle>Distribución por Severidad</CardTitle>
                  <CardDescription>Distribución de alertas por nivel de severidad</CardDescription>
                </CardHeader>
                <CardContent>
                  <ResponsiveContainer width="100%" height={300}>
                    <PieChart>
                      <Pie
                        data={severityDistribution.filter(d => d.value > 0)}
                        cx="50%"
                        cy="50%"
                        labelLine={false}
                        label={({ name, value }) => `${name}: ${value}`}
                        outerRadius={80}
                        fill="#8884d8"
                        dataKey="value"
                      >
                        {severityDistribution.map((entry, index) => (
                          <Cell key={`cell-${index}`} fill={entry.color} />
                        ))}
                      </Pie>
                      <Tooltip />
                    </PieChart>
                  </ResponsiveContainer>
                </CardContent>
              </Card>

              {/* Estado de alertas */}
              <Card>
                <CardHeader>
                  <CardTitle>Estado de Alertas</CardTitle>
                  <CardDescription>Estado actual de todas las alertas ML</CardDescription>
                </CardHeader>
                <CardContent>
                  <ResponsiveContainer width="100%" height={300}>
                    <BarChart data={statusDistribution.filter(d => d.value > 0)}>
                      <CartesianGrid strokeDasharray="3 3" />
                      <XAxis dataKey="name" />
                      <YAxis />
                      <Tooltip />
                      <Bar dataKey="value" fill="#8884d8">
                        {statusDistribution.map((entry, index) => (
                          <Cell key={`cell-${index}`} fill={entry.color} />
                        ))}
                      </Bar>
                    </BarChart>
                  </ResponsiveContainer>
                </CardContent>
              </Card>
            </div>

            {/* Alertas recientes */}
            <Card>
              <CardHeader className="flex flex-row items-center justify-between">
                <div>
                  <CardTitle>Alertas Recientes</CardTitle>
                  <CardDescription>Últimas alertas generadas por el sistema ML</CardDescription>
                </div>
                <Button onClick={handleProcessAlerts} disabled={loading}>
                  <Zap className="h-4 w-4 mr-2" />
                  Procesar Alertas
                </Button>
              </CardHeader>
              <CardContent>
                <div className="space-y-4">
                  {alerts.slice(0, 5).map((alert) => (
                    <div key={alert.id} className="flex items-center justify-between p-4 border rounded-lg">
                      <div className="flex-1">
                        <div className="flex items-center gap-2 mb-1">
                          <h4 className="font-medium">{alert.alert_title}</h4>
                          <Badge className={getSeverityColor(alert.severity)} variant="secondary">
                            {alert.severity}
                          </Badge>
                          <Badge className={getStatusColor(alert.status)} variant="secondary">
                            {alert.status}
                          </Badge>
                        </div>
                        <p className="text-sm text-gray-600">{alert.alert_description}</p>
                        <p className="text-xs text-gray-500 mt-1">
                          {new Date(alert.created_at).toLocaleString()}
                        </p>
                      </div>
                      <div className="flex items-center gap-2">
                        {alert.auto_resolved && (
                          <CheckCircle className="h-4 w-4 text-green-600" />
                        )}
                        {alert.escalated_at && (
                          <AlertTriangle className="h-4 w-4 text-orange-600" />
                        )}
                      </div>
                    </div>
                  ))}
                  {alerts.length === 0 && (
                    <div className="text-center py-8 text-gray-500">
                      No hay alertas recientes
                    </div>
                  )}
                </div>
              </CardContent>
            </Card>
          </TabsContent>

          {/* Tab Anomalías */}
          <TabsContent value="anomalies" className="space-y-6">
            {/* Score de anomalías */}
            <Card>
              <CardHeader>
                <CardTitle>Análisis de Scores de Anomalías</CardTitle>
                <CardDescription>Distribución de scores de detección de anomalías</CardDescription>
              </CardHeader>
              <CardContent>
                <ResponsiveContainer width="100%" height={400}>
                  <LineChart data={chartData}>
                    <CartesianGrid strokeDasharray="3 3" />
                    <XAxis dataKey="name" />
                    <YAxis />
                    <Tooltip 
                      formatter={(value, name) => [value, 'Score']}
                      labelFormatter={(label) => `Anomalía ${label}`}
                    />
                    <Legend />
                    <Line 
                      type="monotone" 
                      dataKey="score" 
                      stroke="#8884d8" 
                      strokeWidth={2}
                      dot={{ fill: '#8884d8', strokeWidth: 2, r: 4 }}
                    />
                  </LineChart>
                </ResponsiveContainer>
              </CardContent>
            </Card>

            {/* Lista de anomalías */}
            <Card>
              <CardHeader>
                <CardTitle>Anomalías Detectadas</CardTitle>
                <CardDescription>Lista completa de anomalías encontradas por el sistema ML</CardDescription>
              </CardHeader>
              <CardContent>
                <div className="space-y-4">
                  {anomalies.slice(0, 10).map((anomaly) => (
                    <div key={anomaly.id} className="flex items-center justify-between p-4 border rounded-lg">
                      <div className="flex-1">
                        <div className="flex items-center gap-2 mb-1">
                          <h4 className="font-medium capitalize">{anomaly.anomaly_type.replace('_', ' ')}</h4>
                          <Badge className={getSeverityColor(anomaly.severity)} variant="secondary">
                            Score: {anomaly.score.toFixed(3)}
                          </Badge>
                          {anomaly.resolved && (
                            <Badge variant="secondary" className="bg-green-100 text-green-800">
                              <CheckCircle className="h-3 w-3 mr-1" />
                              Resuelta
                            </Badge>
                          )}
                        </div>
                        <p className="text-sm text-gray-600">
                          Tipo: {anomaly.anomaly_type} • Severidad: {anomaly.severity}
                        </p>
                        <p className="text-xs text-gray-500 mt-1">
                          {new Date(anomaly.created_at).toLocaleString()}
                        </p>
                      </div>
                    </div>
                  ))}
                  {anomalies.length === 0 && (
                    <div className="text-center py-8 text-gray-500">
                      No se han detectado anomalías
                    </div>
                  )}
                </div>
              </CardContent>
            </Card>
          </TabsContent>

          {/* Tab Alertas ML */}
          <TabsContent value="alerts" className="space-y-6">
            <Card>
              <CardHeader>
                <CardTitle>Centro de Alertas ML</CardTitle>
                <CardDescription>Gestión centralizada de alertas inteligentes</CardDescription>
              </CardHeader>
              <CardContent>
                <div className="space-y-4">
                  {alerts.map((alert) => (
                    <div key={alert.id} className="border rounded-lg p-6 space-y-4">
                      <div className="flex items-start justify-between">
                        <div className="flex-1">
                          <div className="flex items-center gap-2 mb-2">
                            <h3 className="font-semibold text-lg">{alert.alert_title}</h3>
                            <Badge className={getSeverityColor(alert.severity)} variant="secondary">
                              {alert.severity}
                            </Badge>
                            <Badge className={getStatusColor(alert.status)} variant="secondary">
                              {alert.status}
                            </Badge>
                          </div>
                          <p className="text-gray-700 mb-3">{alert.alert_description}</p>
                          
                          {alert.suggested_actions && alert.suggested_actions.length > 0 && (
                            <div className="mb-3">
                              <h4 className="font-medium text-sm text-gray-900 mb-2">Acciones Sugeridas:</h4>
                              <ul className="list-disc list-inside text-sm text-gray-600 space-y-1">
                                {alert.suggested_actions.map((action, index) => (
                                  <li key={index}>{action}</li>
                                ))}
                              </ul>
                            </div>
                          )}

                          <div className="grid grid-cols-2 gap-4 text-sm">
                            <div>
                              <span className="text-gray-500">Asignado a:</span>
                              <span className="ml-2 font-medium">{alert.assigned_to || 'No asignado'}</span>
                            </div>
                            <div>
                              <span className="text-gray-500">Tiempo estimado:</span>
                              <span className="ml-2 font-medium">
                                {alert.estimated_response_time ? `${alert.estimated_response_time} min` : 'N/A'}
                              </span>
                            </div>
                            <div>
                              <span className="text-gray-500">Creado:</span>
                              <span className="ml-2 font-medium">
                                {new Date(alert.created_at).toLocaleString()}
                              </span>
                            </div>
                            <div>
                              <span className="text-gray-500">Auto-resuelto:</span>
                              <span className="ml-2 font-medium">
                                {alert.auto_resolved ? 'Sí' : 'No'}
                              </span>
                            </div>
                          </div>
                        </div>
                        
                        <div className="flex flex-col gap-2">
                          {alert.status === 'open' && (
                            <Button size="sm" variant="default">
                              Resolver
                            </Button>
                          )}
                          {alert.escalation_level < 3 && (
                            <Button size="sm" variant="outline">
                              Escalar
                            </Button>
                          )}
                        </div>
                      </div>
                    </div>
                  ))}
                  
                  {alerts.length === 0 && (
                    <div className="text-center py-12 text-gray-500">
                      No hay alertas ML activas
                    </div>
                  )}
                </div>
              </CardContent>
            </Card>
          </TabsContent>

          {/* Tab Predicciones */}
          <TabsContent value="predictions" className="space-y-6">
            <div className="flex justify-between items-center">
              <h3 className="text-lg font-medium">Predicciones Machine Learning</h3>
              <div className="flex gap-2">
                <Button 
                  onClick={handleRunAdvancedAnalysis} 
                  disabled={loading}
                  size="sm"
                >
                  <PlayCircle className="h-4 w-4 mr-2" />
                  Análisis Avanzado
                </Button>
                <Button 
                  onClick={handleGenerateReport} 
                  disabled={loading}
                  size="sm"
                  variant="outline"
                >
                  <Download className="h-4 w-4 mr-2" />
                  Generar Reporte
                </Button>
              </div>
            </div>

            <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
              {/* Predicciones recientes */}
              <Card>
                <CardHeader>
                  <CardTitle>Predicciones Recientes</CardTitle>
                  <CardDescription>Predicciones ML generadas recientemente</CardDescription>
                </CardHeader>
                <CardContent>
                  <div className="space-y-4">
                    {predictions.slice(0, 5).map((prediction, index) => (
                      <div key={index} className="flex items-center justify-between p-3 border rounded-lg">
                        <div className="flex-1">
                          <div className="flex items-center gap-2 mb-1">
                            <h4 className="font-medium text-sm">{prediction.prediction_type}</h4>
                            <Badge variant="outline" className="text-xs">
                              {((prediction.confidence_score || 0) * 100).toFixed(0)}% confianza
                            </Badge>
                          </div>
                          <p className="text-xs text-gray-600">
                            Predicción: {prediction.predicted_value} • 
                            Fecha: {new Date(prediction.prediction_date).toLocaleDateString()}
                          </p>
                        </div>
                        <div className="flex items-center gap-2">
                          {(prediction.confidence_score || 0) > 0.8 ? (
                            <CheckCircle className="h-4 w-4 text-green-600" />
                          ) : (
                            <AlertTriangle className="h-4 w-4 text-yellow-600" />
                          )}
                        </div>
                      </div>
                    ))}
                    {predictions.length === 0 && (
                      <div className="text-center py-8 text-gray-500">
                        No hay predicciones recientes
                      </div>
                    )}
                  </div>
                </CardContent>
              </Card>

              {/* Predicciones por tipo */}
              <Card>
                <CardHeader>
                  <CardTitle>Distribución por Tipo</CardTitle>
                  <CardDescription>Predicciones agrupadas por tipo</CardDescription>
                </CardHeader>
                <CardContent>
                  <ResponsiveContainer width="100%" height={300}>
                    <BarChart data={getPredictionTypeDistribution()}>
                      <CartesianGrid strokeDasharray="3 3" />
                      <XAxis dataKey="type" />
                      <YAxis />
                      <Tooltip />
                      <Bar dataKey="count" fill="#8884d8" />
                    </BarChart>
                  </ResponsiveContainer>
                </CardContent>
              </Card>
            </div>

            {/* Lista completa de predicciones */}
            <Card>
              <CardHeader>
                <CardTitle>Todas las Predicciones</CardTitle>
                <CardDescription>Lista completa de predicciones ML del sistema</CardDescription>
              </CardHeader>
              <CardContent>
                <div className="space-y-4">
                  {predictions.map((prediction, index) => (
                    <div key={index} className="flex items-center justify-between p-4 border rounded-lg">
                      <div className="flex-1">
                        <div className="flex items-center gap-2 mb-1">
                          <h4 className="font-medium capitalize">{prediction.prediction_type.replace('_', ' ')}</h4>
                          <Badge className={(prediction.confidence_score || 0) > 0.8 ? 'bg-green-100 text-green-800' : 'bg-yellow-100 text-yellow-800'} variant="secondary">
                            {((prediction.confidence_score || 0) * 100).toFixed(0)}% confianza
                          </Badge>
                        </div>
                        <p className="text-sm text-gray-600">
                          Predicción: {prediction.predicted_value} • 
                          Horizonte: {prediction.prediction_horizon_days || prediction.prediction_horizon_hours || 'N/A'} días
                        </p>
                        <p className="text-xs text-gray-500 mt-1">
                          {new Date(prediction.created_at || prediction.prediction_date).toLocaleString()}
                        </p>
                      </div>
                    </div>
                  ))}
                  {predictions.length === 0 && (
                    <div className="text-center py-8 text-gray-500">
                      No hay predicciones disponibles
                    </div>
                  )}
                </div>
              </CardContent>
            </Card>
          </TabsContent>

          {/* Tab Entrenamiento */}
          <TabsContent value="training" className="space-y-6">
            <div className="flex justify-between items-center">
              <h3 className="text-lg font-medium">Entrenamiento de Modelos ML</h3>
              <div className="flex gap-2">
                <Button 
                  onClick={handleTrainInventoryModel} 
                  disabled={isTraining || loading}
                  size="sm"
                >
                  {isTraining ? (
                    <RefreshCw className="h-4 w-4 mr-2 animate-spin" />
                  ) : (
                    <Upload className="h-4 w-4 mr-2" />
                  )}
                  Entrenar Modelo Inventario
                </Button>
              </div>
            </div>

            <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
              {/* Estado de entrenamiento */}
              <Card>
                <CardHeader>
                  <CardTitle>Estado del Entrenamiento</CardTitle>
                  <CardDescription>Información sobre entrenamientos recientes</CardDescription>
                </CardHeader>
                <CardContent className="space-y-4">
                  {trainingData.slice(0, 3).map((training, index) => (
                    <div key={index} className="flex items-center justify-between p-3 border rounded-lg">
                      <div className="flex-1">
                        <h4 className="font-medium text-sm">{training.model_name}</h4>
                        <p className="text-xs text-gray-600">
                          Dataset: {training.dataset_size} muestras • 
                          Fecha: {training.training_date}
                        </p>
                        <div className="flex items-center gap-2 mt-1">
                          <Badge variant={training.is_production ? "default" : "secondary"} className="text-xs">
                            {training.is_production ? 'Producción' : 'Desarrollo'}
                          </Badge>
                          {training.training_metrics?.accuracy && (
                            <span className="text-xs text-gray-500">
                              Acc: {((training.training_metrics.accuracy || 0) * 100).toFixed(1)}%
                            </span>
                          )}
                        </div>
                      </div>
                      <div className="flex items-center gap-2">
                        {training.is_production ? (
                          <CheckCircle className="h-4 w-4 text-green-600" />
                        ) : (
                          <Clock className="h-4 w-4 text-yellow-600" />
                        )}
                      </div>
                    </div>
                  ))}
                  {trainingData.length === 0 && (
                    <div className="text-center py-8 text-gray-500">
                      No hay datos de entrenamiento disponibles
                    </div>
                  )}
                </CardContent>
              </Card>

              {/* Métricas de entrenamiento */}
              <Card>
                <CardHeader>
                  <CardTitle>Métricas de Entrenamiento</CardTitle>
                  <CardDescription>Performance de los modelos entrenados</CardDescription>
                </CardHeader>
                <CardContent className="space-y-4">
                  {trainingData.slice(0, 3).map((training, index) => (
                    <div key={index} className="space-y-2">
                      <h4 className="font-medium text-sm">{training.model_name}</h4>
                      <div className="grid grid-cols-2 gap-2 text-xs">
                        <div>
                          <span className="text-gray-500">Precisión:</span>
                          <span className="ml-2 font-medium">
                            {((training.training_metrics?.accuracy || 0) * 100).toFixed(1)}%
                          </span>
                        </div>
                        <div>
                          <span className="text-gray-500">F1-Score:</span>
                          <span className="ml-2 font-medium">
                            {((training.training_metrics?.f1_score || 0) * 100).toFixed(1)}%
                          </span>
                        </div>
                        <div>
                          <span className="text-gray-500">Recall:</span>
                          <span className="ml-2 font-medium">
                            {((training.training_metrics?.recall || 0) * 100).toFixed(1)}%
                          </span>
                        </div>
                        <div>
                          <span className="text-gray-500">Precisión:</span>
                          <span className="ml-2 font-medium">
                            {((training.training_metrics?.precision || 0) * 100).toFixed(1)}%
                          </span>
                        </div>
                      </div>
                    </div>
                  ))}
                </CardContent>
              </Card>
            </div>

            {/* Historial completo de entrenamiento */}
            <Card>
              <CardHeader>
                <CardTitle>Historial de Entrenamientos</CardTitle>
                <CardDescription>Registro completo de entrenamientos de modelos</CardDescription>
              </CardHeader>
              <CardContent>
                <div className="space-y-4">
                  {trainingData.map((training, index) => (
                    <div key={index} className="flex items-center justify-between p-4 border rounded-lg">
                      <div className="flex-1">
                        <div className="flex items-center gap-2 mb-1">
                          <h4 className="font-medium">{training.model_name}</h4>
                          <Badge variant={training.is_production ? "default" : "secondary"}>
                            v{training.model_version || '1.0.0'}
                          </Badge>
                          <Badge variant={training.is_production ? "default" : "secondary"} className="text-xs">
                            {training.is_production ? 'Producción' : 'Desarrollo'}
                          </Badge>
                        </div>
                        <p className="text-sm text-gray-600">
                          Dataset: {training.dataset_size} muestras • 
                          Algoritmo: {training.hyperparameters?.algorithm || 'N/A'}
                        </p>
                        <p className="text-xs text-gray-500 mt-1">
                          Entrenado el {new Date(training.created_at || training.training_date).toLocaleString()}
                        </p>
                      </div>
                      <div className="flex items-center gap-2">
                        <div className="text-right text-xs">
                          <div className="font-medium">
                            {((training.training_metrics?.accuracy || 0) * 100).toFixed(1)}% ACC
                          </div>
                          <div className="text-gray-500">
                            {((training.training_metrics?.f1_score || 0) * 100).toFixed(1)}% F1
                          </div>
                        </div>
                        {training.is_production ? (
                          <CheckCircle className="h-4 w-4 text-green-600" />
                        ) : (
                          <Clock className="h-4 w-4 text-yellow-600" />
                        )}
                      </div>
                    </div>
                  ))}
                  {trainingData.length === 0 && (
                    <div className="text-center py-8 text-gray-500">
                      No hay entrenamientos registrados
                    </div>
                  )}
                </div>
              </CardContent>
            </Card>
          </TabsContent>

          {/* Tab Analytics */}
          <TabsContent value="analytics" className="space-y-6">
            <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
              <Card>
                <CardHeader>
                  <CardTitle>Métricas de Performance ML</CardTitle>
                  <CardDescription>Accuracy y métricas del modelo de detección</CardDescription>
                </CardHeader>
                <CardContent className="space-y-4">
                  <div className="flex items-center justify-between">
                    <span>Precisión del Modelo:</span>
                    <span className="font-semibold text-green-600">
                      {((metrics?.summary?.detection_accuracy || 0) * 100).toFixed(1)}%
                    </span>
                  </div>
                  <div className="flex items-center justify-between">
                    <span>Tasa de Falsos Positivos:</span>
                    <span className="font-semibold text-orange-600">
                      {((1 - (metrics?.summary?.detection_accuracy || 0)) * 100).toFixed(1)}%
                    </span>
                  </div>
                  <div className="flex items-center justify-between">
                    <span>Alertas Auto-resueltas:</span>
                    <span className="font-semibold text-blue-600">
                      {alerts.filter(a => a.auto_resolved).length}
                    </span>
                  </div>
                  <div className="flex items-center justify-between">
                    <span>Alertas Escaladas:</span>
                    <span className="font-semibold text-red-600">
                      {alerts.filter(a => a.escalated_at).length}
                    </span>
                  </div>
                </CardContent>
              </Card>

              <Card>
                <CardHeader>
                  <CardTitle>Configuración ML</CardTitle>
                  <CardDescription>Parámetros del sistema de detección</CardDescription>
                </CardHeader>
                <CardContent className="space-y-4">
                  <Alert>
                    <Brain className="h-4 w-4" />
                    <AlertTitle>Modelo Activo</AlertTitle>
                    <AlertDescription>
                      Isolation Forest v1.0.0 - Algoritmo principal para detección de anomalías
                    </AlertDescription>
                  </Alert>
                  
                  <div className="space-y-2">
                    <Button className="w-full" variant="outline">
                      <Settings className="h-4 w-4 mr-2" />
                      Configurar Umbrales
                    </Button>
                    <Button className="w-full" variant="outline">
                      <TrendingUp className="h-4 w-4 mr-2" />
                      Reentrenar Modelo
                    </Button>
                    <Button className="w-full" variant="outline">
                      <Activity className="h-4 w-4 mr-2" />
                      Ver Logs de ML
                    </Button>
                  </div>
                </CardContent>
              </Card>
            </div>

            {/* Timeline de actividad */}
            <Card>
              <CardHeader>
                <CardTitle>Timeline de Actividad ML</CardTitle>
                <CardDescription>Actividad reciente del sistema de detección</CardDescription>
              </CardHeader>
              <CardContent>
                <div className="space-y-4">
                  {[...alerts.slice(0, 5), ...anomalies.slice(0, 3)].map((item, index) => (
                    <div key={`activity-${index}`} className="flex items-center gap-4 p-3 border-l-4 border-blue-500 bg-blue-50">
                      <div className="flex-1">
                        <p className="font-medium text-sm">
                          {item.alert_title || `${item.anomaly_type} detectada`}
                        </p>
                        <p className="text-xs text-gray-600">
                          {item.alert_description || `Score: ${item.score?.toFixed(3)}`}
                        </p>
                        <p className="text-xs text-gray-500 mt-1">
                          {new Date((item.created_at)).toLocaleString()}
                        </p>
                      </div>
                      <Badge variant="secondary">
                        {(item as any).severity || 'info'}
                      </Badge>
                    </div>
                  ))}
                </div>
              </CardContent>
            </Card>
          </TabsContent>
        </Tabs>
      </div>
    </div>
  )
}