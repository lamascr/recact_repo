import React, { useState, useEffect } from 'react';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { 
  TrendingUp, 
  TrendingDown, 
  Minus, 
  AlertTriangle, 
  Users, 
  MessageSquare,
  BarChart3,
  PieChart,
  Activity
} from 'lucide-react';
import { DashboardMetrics } from '@/types';
import { trendsService } from '@/services/trendsService';
import SentimentChart from './SentimentChart';
import EmotionDistributionChart from './EmotionDistributionChart';
import LanguageDistributionChart from './LanguageDistributionChart';
import AlertsPanel from './AlertsPanel';
import TopIssues from './TopIssues';

const SentimentDashboard: React.FC = () => {
  const [metrics, setMetrics] = useState<DashboardMetrics | null>(null);
  const [loading, setLoading] = useState(true);
  const [selectedTimeframe, setSelectedTimeframe] = useState<'24h' | '7d' | '30d' | '90d'>('7d');

  useEffect(() => {
    loadDashboardMetrics();
  }, [selectedTimeframe]);

  const loadDashboardMetrics = async () => {
    try {
      setLoading(true);
      const data = await trendsService.getDashboardMetrics(selectedTimeframe);
      setMetrics(data);
    } catch (error) {
      console.error('Error loading dashboard metrics:', error);
    } finally {
      setLoading(false);
    }
  };

  const getTrendIcon = (direction: 'up' | 'down' | 'stable') => {
    switch (direction) {
      case 'up':
        return <TrendingUp className="w-4 h-4 text-success-500" />;
      case 'down':
        return <TrendingDown className="w-4 h-4 text-danger-500" />;
      default:
        return <Minus className="w-4 h-4 text-gray-500" />;
    }
  };

  const getTrendColor = (direction: 'up' | 'down' | 'stable') => {
    switch (direction) {
      case 'up':
        return 'text-success-600';
      case 'down':
        return 'text-danger-600';
      default:
        return 'text-gray-600';
    }
  };

  const getSeverityColor = (severity: string) => {
    switch (severity) {
      case 'critical':
        return 'bg-danger-500';
      case 'high':
        return 'bg-danger-400';
      case 'medium':
        return 'bg-warning-500';
      default:
        return 'bg-gray-400';
    }
  };

  if (loading) {
    return (
      <div className="flex items-center justify-center h-96">
        <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-primary-600"></div>
      </div>
    );
  }

  if (!metrics) {
    return (
      <div className="text-center py-12">
        <p className="text-gray-500">No se pudieron cargar las métricas del dashboard</p>
      </div>
    );
  }

  return (
    <div className="p-6 space-y-6">
      {/* Header */}
      <div className="flex justify-between items-center">
        <div>
          <h1 className="text-3xl font-bold text-gray-900">Dashboard de Análisis de Sentimientos</h1>
          <p className="text-gray-600 mt-2">Monitoreo en tiempo real del feedback de usuarios</p>
        </div>
        
        <div className="flex items-center space-x-2">
          <select 
            value={selectedTimeframe}
            onChange={(e) => setSelectedTimeframe(e.target.value as any)}
            className="px-3 py-2 border border-gray-300 rounded-md bg-white"
          >
            <option value="24h">Últimas 24 horas</option>
            <option value="7d">Últimos 7 días</option>
            <option value="30d">Últimos 30 días</option>
            <option value="90d">Últimos 90 días</option>
          </select>
        </div>
      </div>

      {/* Overview Cards */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6">
        <Card>
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium">Total Feedback</CardTitle>
            <MessageSquare className="h-4 w-4 text-muted-foreground" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold">{metrics.overview.totalFeedback.toLocaleString()}</div>
            <div className="flex items-center text-xs text-muted-foreground mt-1">
              {getTrendIcon(metrics.overview.trendDirection)}
              <span className={`ml-1 ${getTrendColor(metrics.overview.trendDirection)}`}>
                {metrics.overview.changePercent > 0 ? '+' : ''}{metrics.overview.changePercent}%
              </span>
            </div>
          </CardContent>
        </Card>

        <Card>
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium">Sentimiento Promedio</CardTitle>
            <Activity className="h-4 w-4 text-muted-foreground" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold">
              {metrics.overview.averageSentiment > 0 ? '+' : ''}{metrics.overview.averageSentiment}
            </div>
            <div className="flex items-center text-xs text-muted-foreground mt-1">
              {metrics.overview.averageSentiment > 0.2 ? (
                <span className="text-success-600">😊 Positivo</span>
              ) : metrics.overview.averageSentiment < -0.2 ? (
                <span className="text-danger-600">😞 Negativo</span>
              ) : (
                <span className="text-gray-600">😐 Neutral</span>
              )}
            </div>
          </CardContent>
        </Card>

        <Card>
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium">Satisfacción Promedio</CardTitle>
            <Users className="h-4 w-4 text-muted-foreground" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold">{metrics.overview.averageSatisfaction}/10</div>
            <div className="w-full bg-gray-200 rounded-full h-2 mt-2">
              <div 
                className="bg-primary-600 h-2 rounded-full transition-all duration-300" 
                style={{ width: `${metrics.overview.averageSatisfaction * 10}%` }}
              ></div>
            </div>
          </CardContent>
        </Card>

        <Card>
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium">Alertas Activas</CardTitle>
            <AlertTriangle className="h-4 w-4 text-muted-foreground" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold">{metrics.recentAlerts.filter(a => a.status === 'active').length}</div>
            <div className="flex flex-wrap gap-1 mt-2">
              {metrics.recentAlerts.filter(a => a.status === 'active').slice(0, 3).map((alert) => (
                <Badge 
                  key={alert.id} 
                  className={`${getSeverityColor(alert.severity)} text-white text-xs`}
                >
                  {alert.severity}
                </Badge>
              ))}
            </div>
          </CardContent>
        </Card>
      </div>

      {/* Main Content Tabs */}
      <Tabs defaultValue="trends" className="space-y-4">
        <TabsList>
          <TabsTrigger value="trends">Tendencias</TabsTrigger>
          <TabsTrigger value="emotions">Emociones</TabsTrigger>
          <TabsTrigger value="languages">Idiomas</TabsTrigger>
          <TabsTrigger value="alerts">Alertas</TabsTrigger>
          <TabsTrigger value="issues">Problemas</TabsTrigger>
        </TabsList>

        <TabsContent value="trends" className="space-y-4">
          <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
            <div className="lg:col-span-2">
              <Card>
                <CardHeader>
                  <CardTitle className="flex items-center gap-2">
                    <BarChart3 className="w-5 h-5" />
                    Evolución del Sentimiento
                  </CardTitle>
                  <CardDescription>
                    Tendencia temporal del sentimiento y satisfacción
                  </CardDescription>
                </CardHeader>
                <CardContent>
                  <SentimentChart timeframe={selectedTimeframe} />
                </CardContent>
              </Card>
            </div>
            
            <div className="space-y-4">
              <Card>
                <CardHeader>
                  <CardTitle>Top Emociones</CardTitle>
                  <CardDescription>Distribución de emociones detectadas</CardDescription>
                </CardHeader>
                <CardContent>
                  <div className="space-y-2">
                    {metrics.emotions.slice(0, 5).map((emotion) => (
                      <div key={emotion.emotion} className="flex items-center justify-between">
                        <span className="text-sm capitalize">{emotion.emotion}</span>
                        <div className="flex items-center gap-2">
                          <span className="text-sm font-medium">{emotion.percentage}%</span>
                          {getTrendIcon(emotion.change > 0 ? 'up' : emotion.change < 0 ? 'down' : 'stable')}
                        </div>
                      </div>
                    ))}
                  </div>
                </CardContent>
              </Card>
            </div>
          </div>
        </TabsContent>

        <TabsContent value="emotions" className="space-y-4">
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
            <Card>
              <CardHeader>
                <CardTitle className="flex items-center gap-2">
                  <PieChart className="w-5 h-5" />
                  Distribución de Emociones
                </CardTitle>
                <CardDescription>
                  Análisis detallado de emociones en el feedback
                </CardDescription>
              </CardHeader>
              <CardContent>
                <EmotionDistributionChart data={metrics.emotions} />
              </CardContent>
            </Card>
            
            <Card>
              <CardHeader>
                <CardTitle>Estadísticas de Emociones</CardTitle>
                <CardDescription>Métricas detalladas por emoción</CardDescription>
              </CardHeader>
              <CardContent>
                <div className="space-y-4">
                  {metrics.emotions.map((emotion) => (
                    <div key={emotion.emotion} className="border rounded-lg p-4">
                      <div className="flex justify-between items-center mb-2">
                        <h4 className="font-medium capitalize">{emotion.emotion}</h4>
                        <Badge variant="secondary">{emotion.count} casos</Badge>
                      </div>
                      <div className="text-sm text-gray-600">
                        <div className="flex justify-between">
                          <span>Porcentaje:</span>
                          <span>{emotion.percentage}%</span>
                        </div>
                        <div className="flex justify-between">
                          <span>Cambio:</span>
                          <span className={emotion.change > 0 ? 'text-success-600' : emotion.change < 0 ? 'text-danger-600' : 'text-gray-600'}>
                            {emotion.change > 0 ? '+' : ''}{emotion.change}%
                          </span>
                        </div>
                      </div>
                    </div>
                  ))}
                </div>
              </CardContent>
            </Card>
          </div>
        </TabsContent>

        <TabsContent value="languages" className="space-y-4">
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
            <Card>
              <CardHeader>
                <CardTitle>Distribución por Idiomas</CardTitle>
                <CardDescription>
                  Feedback agrupado por idioma detectado
                </CardDescription>
              </CardHeader>
              <CardContent>
                <LanguageDistributionChart data={metrics.languages} />
              </CardContent>
            </Card>
            
            <Card>
              <CardHeader>
                <CardTitle>Resumen por Idioma</CardTitle>
                <CardDescription>Métricas de sentimiento por idioma</CardDescription>
              </CardHeader>
              <CardContent>
                <div className="space-y-3">
                  {metrics.languages.map((lang) => (
                    <div key={lang.language} className="flex items-center justify-between p-3 border rounded-lg">
                      <div className="flex items-center gap-3">
                        <div className="w-8 h-8 bg-primary-100 rounded-full flex items-center justify-center">
                          <span className="text-xs font-medium text-primary-700">
                            {lang.language.toUpperCase()}
                          </span>
                        </div>
                        <div>
                          <div className="font-medium">{lang.language}</div>
                          <div className="text-sm text-gray-600">{lang.count} mensajes</div>
                        </div>
                      </div>
                      <div className="text-right">
                        <div className="font-medium">{lang.percentage}%</div>
                        <div className={`text-sm ${lang.sentiment > 0 ? 'text-success-600' : lang.sentiment < 0 ? 'text-danger-600' : 'text-gray-600'}`}>
                          {lang.sentiment > 0 ? '+' : ''}{lang.sentiment}
                        </div>
                      </div>
                    </div>
                  ))}
                </div>
              </CardContent>
            </Card>
          </div>
        </TabsContent>

        <TabsContent value="alerts" className="space-y-4">
          <AlertsPanel alerts={metrics.recentAlerts} />
        </TabsContent>

        <TabsContent value="issues" className="space-y-4">
          <TopIssues issues={metrics.topIssues} />
        </TabsContent>
      </Tabs>
    </div>
  );
};

export default SentimentDashboard;