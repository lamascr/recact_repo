import React, { useState, useEffect } from 'react'
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card'
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs'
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
  const [selectedTab, setSelectedTab] = useState('overview')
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
              Actualizado: {lastUpdate.toLocaleTimeString()}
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
              <p className="text-xs text-gray-600">Requieren atención</p>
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

        {/* Tabs principales */}
        <Tabs value={selectedTab} onValueChange={setSelectedTab} className="space-y-4">
          <TabsList className="grid w-full grid-cols-4">
            <TabsTrigger value="overview">Resumen</TabsTrigger>
            <TabsTrigger value="anomalies">Anomalías</TabsTrigger>
            <TabsTrigger value="alerts">Alertas ML</TabsTrigger>
            <TabsTrigger value="analytics">Analytics</TabsTrigger>
          </TabsList>

          {/* Tab Resumen */}
          <TabsContent value="overview" className="space-y-6">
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
                        {alert.auto_resolved && <CheckCircle className="h-4 w-4 text-green-600" />}
                        {alert.escalated_at && <AlertTriangle className="h-4 w-4 text-orange-600" />}
                      </div>
                    </div>
                  ))}
                  {alerts.length === 0 && (
                    <div className="text-center py-8 text-gray-500">No hay alertas recientes</div>
                  )}
                </div>
              </CardContent>
            </Card>
          </TabsContent>

          {/* Tab Anomalías */}
          <TabsContent value="anomalies" className="space-y-6">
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
                    <div className="text-center py-8 text-gray-500">No se han detectado anomalías</div>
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
                              <span className="ml-2 font-medium">{alert.auto_resolved ? 'Sí' : 'No'}</span>
                            </div>
                          </div>
                        </div>
                        
                        <div className="flex flex-col gap-2">
                          {alert.status === 'open' && (
                            <Button size="sm" variant="default">Resolver</Button>
                          )}
                          {alert.escalation_level < 3 && (
                            <Button size="sm" variant="outline">Escalar</Button>
                          )}
                        </div>
                      </div>
                    </div>
                  ))}
                  
                  {alerts.length === 0 && (
                    <div className="text-center py-12 text-gray-500">No hay alertas ML activas</div>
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
                      Configurar Umbrales
                    </Button>
                    <Button className="w-full" variant="outline">
                      <RefreshCw className="h-4 w-4 mr-2" />
                      Reentrenar Modelo
                    </Button>
                  </div>
                </CardContent>
              </Card>
            </div>
          </TabsContent>
        </Tabs>
      </div>
    </div>
  )
}