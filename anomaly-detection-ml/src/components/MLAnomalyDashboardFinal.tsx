import React, { useState, useEffect } from 'react'
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card'
import { Button } from '@/components/ui/button'
import { Badge } from '@/components/ui/badge'
import { AlertTriangle, Brain, Shield, RefreshCw, CheckCircle, XCircle, Clock, Zap } from 'lucide-react'
import { MLAnomalyService } from '@/services/mlAnomalyService'
import type { AnomalyResult, MLAlert } from '@/lib/supabase'

export default function MLAnomalyDashboard() {
  const [loading, setLoading] = useState(true)
  const [metrics, setMetrics] = useState<any>(null)
  const [anomalies, setAnomalies] = useState<AnomalyResult[]>([])
  const [alerts, setAlerts] = useState<MLAlert[]>([])
  const [activeTab, setActiveTab] = useState('overview')
  const [lastUpdate, setLastUpdate] = useState<Date>(new Date())
  const mlService = MLAnomalyService.getInstance()

  useEffect(() => {
    loadDashboardData()
    const interval = setInterval(loadDashboardData, 30000)
    return () => clearInterval(interval)
  }, [])

  const loadDashboardData = async () => {
    try {
      setLoading(true)
      const data = await mlService.getDashboardMetrics()
      setMetrics(data)
      setAnomalies(data.anomalies || [])
      setAlerts(data.alerts || [])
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

  const getSeverityColor = (severity: string) => {
    switch (severity) {
      case 'critical': return 'bg-red-500 text-white'
      case 'high': return 'bg-orange-500 text-white'
      case 'medium': return 'bg-yellow-500 text-black'
      case 'low': return 'bg-blue-500 text-white'
      default: return 'bg-gray-500 text-white'
    }
  }

  const getStatusColor = (status: string) => {
    switch (status) {
      case 'resolved': return 'bg-green-500 text-white'
      case 'in_progress': return 'bg-blue-500 text-white'
      case 'escalated': return 'bg-orange-500 text-white'
      case 'open': return 'bg-red-500 text-white'
      default: return 'bg-gray-500 text-white'
    }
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
              Sistema ML - Detección de Anomalías
            </h1>
            <p className="text-gray-600 mt-1">
              Isolation Forest • Outliers IoT • Alertas Automáticas • Dashboard en Tiempo Real
            </p>
          </div>
          <div className="flex items-center gap-4">
            <Badge variant="outline" className="text-sm">
              <Clock className="h-3 w-3 mr-1" />
              {lastUpdate.toLocaleTimeString()}
            </Badge>
            <Button onClick={loadDashboardData} disabled={loading}>
              <RefreshCw className={`h-4 w-4 mr-2 ${loading ? 'animate-spin' : ''}`} />
              Actualizar
            </Button>
          </div>
        </div>

        {/* Métricas principales */}
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6">
          <Card>
            <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
              <CardTitle className="text-sm font-medium">Total Anomalías</CardTitle>
              <AlertTriangle className="h-4 w-4 text-orange-600" />
            </CardHeader>
            <CardContent>
              <div className="text-2xl font-bold">{metrics?.summary?.total_anomalies || 0}</div>
              <p className="text-xs text-gray-600">Detectadas por ML</p>
            </CardContent>
          </Card>

          <Card>
            <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
              <CardTitle className="text-sm font-medium">Alertas Críticas</CardTitle>
              <XCircle className="h-4 w-4 text-red-600" />
            </CardHeader>
            <CardContent>
              <div className="text-2xl font-bold text-red-600">{metrics?.summary?.critical_alerts || 0}</div>
              <p className="text-xs text-gray-600">Atención inmediata</p>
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
              <p className="text-xs text-gray-600">Precisión del modelo</p>
            </CardContent>
          </Card>

          <Card>
            <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
              <CardTitle className="text-sm font-medium">Alertas Activas</CardTitle>
              <Zap className="h-4 w-4 text-yellow-600" />
            </CardHeader>
            <CardContent>
              <div className="text-2xl font-bold">{metrics?.summary?.open_alerts || 0}</div>
              <p className="text-xs text-gray-600">De {metrics?.summary?.total_alerts || 0} total</p>
            </CardContent>
          </Card>
        </div>

        {/* Navegación por tabs */}
        <div className="border-b border-gray-200">
          <nav className="-mb-px flex space-x-8">
            {[
              { id: 'overview', label: 'Resumen', icon: Brain },
              { id: 'anomalies', label: 'Anomalías ML', icon: AlertTriangle },
              { id: 'alerts', label: 'Alertas', icon: XCircle },
              { id: 'analytics', label: 'Analytics', icon: Shield }
            ].map(({ id, label, icon: Icon }) => (
              <button
                key={id}
                onClick={() => setActiveTab(id)}
                className={`flex items-center gap-2 py-2 px-1 border-b-2 font-medium text-sm ${
                  activeTab === id
                    ? 'border-blue-500 text-blue-600'
                    : 'border-transparent text-gray-500 hover:text-gray-700 hover:border-gray-300'
                }`}
              >
                <Icon className="h-4 w-4" />
                {label}
              </button>
            ))}
          </nav>
        </div>

        {/* Contenido de tabs */}
        {activeTab === 'overview' && (
          <div className="space-y-6">
            <Card>
              <CardHeader className="flex flex-row items-center justify-between">
                <div>
                  <CardTitle>Procesamiento de Alertas en Tiempo Real</CardTitle>
                  <CardDescription>Sistema automático de detección y escalado de alertas</CardDescription>
                </div>
                <Button onClick={handleProcessAlerts} disabled={loading}>
                  <Zap className="h-4 w-4 mr-2" />
                  Ejecutar ML
                </Button>
              </CardHeader>
              <CardContent>
                <div className="grid grid-cols-1 md:grid-cols-3 gap-6 mb-6">
                  <div className="text-center">
                    <div className="text-2xl font-bold text-blue-600">{alerts.length}</div>
                    <p className="text-sm text-gray-600">Alertas generadas</p>
                  </div>
                  <div className="text-center">
                    <div className="text-2xl font-bold text-green-600">{anomalies.filter(a => a.resolved).length}</div>
                    <p className="text-sm text-gray-600">Anomalías resueltas</p>
                  </div>
                  <div className="text-center">
                    <div className="text-2xl font-bold text-orange-600">
                      {((metrics?.summary?.detection_accuracy || 0) * 100).toFixed(1)}%
                    </div>
                    <p className="text-sm text-gray-600">Precisión ML</p>
                  </div>
                </div>

                <div className="space-y-4">
                  <h3 className="font-semibold text-lg">Alertas Recientes</h3>
                  {alerts.slice(0, 5).map((alert) => (
                    <div key={alert.id} className="flex items-center justify-between p-4 border rounded-lg bg-white">
                      <div className="flex-1">
                        <div className="flex items-center gap-2 mb-2">
                          <h4 className="font-medium">{alert.alert_title}</h4>
                          <Badge className={getSeverityColor(alert.severity)}>
                            {alert.severity}
                          </Badge>
                          <Badge className={getStatusColor(alert.status)}>
                            {alert.status}
                          </Badge>
                        </div>
                        <p className="text-sm text-gray-600 mb-2">{alert.alert_description}</p>
                        <div className="flex items-center gap-4 text-xs text-gray-500">
                          <span>Asignado: {alert.assigned_to || 'No asignado'}</span>
                          <span>Tiempo: {alert.estimated_response_time || 'N/A'} min</span>
                          <span>{new Date(alert.created_at).toLocaleString()}</span>
                        </div>
                      </div>
                      <div className="flex items-center gap-2">
                        {alert.auto_resolved && <CheckCircle className="h-4 w-4 text-green-600" />}
                        {alert.escalated_at && <AlertTriangle className="h-4 w-4 text-orange-600" />}
                      </div>
                    </div>
                  ))}
                  {alerts.length === 0 && (
                    <div className="text-center py-8 text-gray-500">No hay alertas activas</div>
                  )}
                </div>
              </CardContent>
            </Card>
          </div>
        )}

        {activeTab === 'anomalies' && (
          <Card>
            <CardHeader>
              <CardTitle>Detección de Anomalías ML</CardTitle>
              <CardDescription>Algoritmos Isolation Forest y análisis predictivo</CardDescription>
            </CardHeader>
            <CardContent>
              <div className="space-y-4">
                {anomalies.map((anomaly) => (
                  <div key={anomaly.id} className="flex items-center justify-between p-4 border rounded-lg">
                    <div className="flex-1">
                      <div className="flex items-center gap-2 mb-2">
                        <h4 className="font-medium capitalize">{anomaly.anomaly_type.replace('_', ' ')}</h4>
                        <Badge className={getSeverityColor(anomaly.severity)}>
                          Score: {anomaly.score.toFixed(3)}
                        </Badge>
                        <Badge className={getStatusColor(anomaly.resolved ? 'resolved' : 'open')}>
                          {anomaly.resolved ? 'Resuelto' : 'Activo'}
                        </Badge>
                      </div>
                      <p className="text-sm text-gray-600">
                        Tipo: {anomaly.anomaly_type} • Severidad: {anomaly.severity}
                      </p>
                      <p className="text-xs text-gray-500 mt-1">
                        Detectado: {new Date(anomaly.created_at).toLocaleString()}
                      </p>
                      <div className="mt-2 p-2 bg-gray-50 rounded text-xs font-mono">
                        {JSON.stringify(anomaly.anomaly_data, null, 2)}
                      </div>
                    </div>
                  </div>
                ))}
                {anomalies.length === 0 && (
                  <div className="text-center py-8 text-gray-500">No se han detectado anomalías</div>
                )}
              </div>
            </CardContent>
          </Card>
        )}

        {activeTab === 'alerts' && (
          <div className="space-y-4">
            {alerts.map((alert) => (
              <Card key={alert.id}>
                <CardHeader>
                  <div className="flex items-start justify-between">
                    <div>
                      <CardTitle className="flex items-center gap-2">
                        {alert.alert_title}
                        <Badge className={getSeverityColor(alert.severity)}>
                          {alert.severity}
                        </Badge>
                        <Badge className={getStatusColor(alert.status)}>
                          {alert.status}
                        </Badge>
                      </CardTitle>
                      <CardDescription className="mt-1">{alert.alert_description}</CardDescription>
                    </div>
                    <div className="flex gap-2">
                      {alert.status === 'open' && (
                        <Button size="sm" variant="default">Resolver</Button>
                      )}
                      {alert.escalation_level < 3 && (
                        <Button size="sm" variant="outline">Escalar</Button>
                      )}
                    </div>
                  </div>
                </CardHeader>
                <CardContent>
                  {alert.suggested_actions && alert.suggested_actions.length > 0 && (
                    <div className="mb-4">
                      <h4 className="font-medium text-sm text-gray-900 mb-2">Acciones Sugeridas por ML:</h4>
                      <ul className="list-disc list-inside text-sm text-gray-600 space-y-1">
                        {alert.suggested_actions.map((action, index) => (
                          <li key={index}>{action}</li>
                        ))}
                      </ul>
                    </div>
                  )}

                  <div className="grid grid-cols-2 md:grid-cols-4 gap-4 text-sm">
                    <div>
                      <span className="text-gray-500">Asignado a:</span>
                      <div className="font-medium">{alert.assigned_to || 'No asignado'}</div>
                    </div>
                    <div>
                      <span className="text-gray-500">Tiempo estimado:</span>
                      <div className="font-medium">
                        {alert.estimated_response_time ? `${alert.estimated_response_time} min` : 'N/A'}
                      </div>
                    </div>
                    <div>
                      <span className="text-gray-500">Nivel escalado:</span>
                      <div className="font-medium">{alert.escalation_level}</div>
                    </div>
                    <div>
                      <span className="text-gray-500">Auto-resuelto:</span>
                      <div className="font-medium">{alert.auto_resolved ? 'Sí' : 'No'}</div>
                    </div>
                  </div>
                </CardContent>
              </Card>
            ))}
            {alerts.length === 0 && (
              <Card>
                <CardContent className="text-center py-12">
                  <XCircle className="h-12 w-12 mx-auto text-gray-400 mb-4" />
                  <h3 className="text-lg font-medium text-gray-900 mb-2">No hay alertas ML activas</h3>
                  <p className="text-gray-600">El sistema está funcionando correctamente</p>
                </CardContent>
              </Card>
            )}
          </div>
        )}

        {activeTab === 'analytics' && (
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
            <Card>
              <CardHeader>
                <CardTitle>Métricas de Performance ML</CardTitle>
                <CardDescription>Accuracy y métricas del modelo de detección</CardDescription>
              </CardHeader>
              <CardContent className="space-y-4">
                <div className="space-y-3">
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
                </div>
              </CardContent>
            </Card>

            <Card>
              <CardHeader>
                <CardTitle>Configuración del Sistema ML</CardTitle>
                <CardDescription>Parámetros y estado del modelo</CardDescription>
              </CardHeader>
              <CardContent className="space-y-4">
                <div className="bg-blue-50 border border-blue-200 rounded-lg p-4">
                  <div className="flex items-center gap-2 mb-2">
                    <Brain className="h-4 w-4 text-blue-600" />
                    <span className="font-semibold text-blue-900">Modelo Activo</span>
                  </div>
                  <p className="text-sm text-blue-700">
                    Isolation Forest v1.0.0 - Algoritmo principal para detección de anomalías
                  </p>
                </div>

                <div className="space-y-2">
                  <Button className="w-full" variant="outline">
                    <Shield className="h-4 w-4 mr-2" />
                    Configurar Umbrales ML
                  </Button>
                  <Button className="w-full" variant="outline">
                    <RefreshCw className="h-4 w-4 mr-2" />
                    Reentrenar Modelo
                  </Button>
                  <Button className="w-full" variant="outline">
                    <AlertTriangle className="h-4 w-4 mr-2" />
                    Ver Logs de ML
                  </Button>
                </div>

                <div className="text-xs text-gray-500 space-y-1">
                  <div>• Algoritmos: Isolation Forest, Statistical Outliers, Temporal Analysis</div>
                  <div>• Fuentes: Inventario, IoT Sensors, Behavior Patterns, Stock Trends</div>
                  <div>• Actualización: Tiempo real cada 30 segundos</div>
                </div>
              </CardContent>
            </Card>
          </div>
        )}
      </div>
    </div>
  )
}