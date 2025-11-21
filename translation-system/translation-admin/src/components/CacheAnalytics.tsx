import { useState, useEffect } from 'react';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { Progress } from '@/components/ui/progress';
import { RefreshCw, Database, Clock, Globe } from 'lucide-react';
import { Alert, AlertDescription } from '@/components/ui/alert';

interface CacheAnalytics {
  totalCachedTranslations: number;
  averageQualityScore: number;
  mostUsedProviders: { [key: string]: number };
  languagePairStats: { [key: string]: number };
  totalUsageCount: number;
  cacheHitRate: number;
}

const SUPABASE_URL = 'https://acrbnuaggpldadqbrlzm.supabase.co';
const SUPABASE_ANON_KEY = 'eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6ImFjcmJudWFnZ3BsZGFkcWJybHptIiwicm9sZSI6ImFub24iLCJpYXQiOjE3NjIxMDg2MzYsImV4cCI6MjA3NzY4NDYzNn0.-M1LUOAiDw-w52-PPewO1Mwd95Jgx0w3QVMNLAv__L4';

function CacheAnalytics() {
  const [analytics, setAnalytics] = useState<CacheAnalytics | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  useEffect(() => {
    loadAnalytics();
  }, []);

  const loadAnalytics = async () => {
    setLoading(true);
    setError('');
    
    try {
      const response = await fetch(`${SUPABASE_URL}/functions/v1/admin-panel`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'Authorization': `Bearer ${SUPABASE_ANON_KEY}`
        },
        body: JSON.stringify({
          action: 'get_cache_analytics'
        })
      });

      if (!response.ok) {
        throw new Error('Error al cargar análisis de cache');
      }

      const data = await response.json();
      
      if (data.success) {
        setAnalytics(data.data);
      } else {
        setError('Error al cargar análisis de cache');
      }
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Error desconocido');
    } finally {
      setLoading(false);
    }
  };

  const getQualityColor = (score: number) => {
    if (score >= 0.8) return 'text-green-600';
    if (score >= 0.6) return 'text-yellow-600';
    return 'text-red-600';
  };

  const getQualityBadge = (score: number) => {
    if (score >= 0.8) return 'bg-green-100 text-green-800';
    if (score >= 0.6) return 'bg-yellow-100 text-yellow-800';
    return 'bg-red-100 text-red-800';
  };

  if (loading && !analytics) {
    return (
      <div className="flex items-center justify-center py-8">
        <RefreshCw className="h-6 w-6 animate-spin mr-2" />
        Cargando análisis de cache...
      </div>
    );
  }

  return (
    <div className="space-y-6">
      <div className="flex justify-between items-center">
        <div>
          <h3 className="text-lg font-medium">Análisis de Cache</h3>
          <p className="text-sm text-gray-500">
            Estadísticas del cache de traducciones automáticas
          </p>
        </div>
        <button 
          onClick={loadAnalytics} 
          disabled={loading}
          className="flex items-center px-3 py-2 border rounded-md hover:bg-gray-50 disabled:opacity-50"
        >
          <RefreshCw className={`h-4 w-4 mr-2 ${loading ? 'animate-spin' : ''}`} />
          Actualizar
        </button>
      </div>

      {error && (
        <Alert variant="destructive">
          <AlertDescription>{error}</AlertDescription>
        </Alert>
      )}

      {analytics && (
        <>
          <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
            <Card>
              <CardContent className="pt-6">
                <div className="text-center">
                  <div className="text-2xl font-bold text-blue-600">
                    {analytics.totalCachedTranslations}
                  </div>
                  <p className="text-sm text-gray-500">Traducciones en Cache</p>
                </div>
              </CardContent>
            </Card>

            <Card>
              <CardContent className="pt-6">
                <div className="text-center">
                  <div className={`text-2xl font-bold ${getQualityColor(analytics.averageQualityScore)}`}>
                    {Math.round(analytics.averageQualityScore * 100)}%
                  </div>
                  <p className="text-sm text-gray-500">Calidad Promedio</p>
                </div>
              </CardContent>
            </Card>

            <Card>
              <CardContent className="pt-6">
                <div className="text-center">
                  <div className="text-2xl font-bold text-purple-600">
                    {analytics.totalUsageCount}
                  </div>
                  <p className="text-sm text-gray-500">Total Usos</p>
                </div>
              </CardContent>
            </Card>

            <Card>
              <CardContent className="pt-6">
                <div className="text-center">
                  <div className="text-2xl font-bold text-green-600">
                    {analytics.cacheHitRate}%
                  </div>
                  <p className="text-sm text-gray-500">Tasa de Acierto</p>
                </div>
              </CardContent>
            </Card>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
            <Card>
              <CardHeader>
                <CardTitle className="flex items-center space-x-2">
                  <Database className="h-5 w-5" />
                  <span>Proveedores Más Usados</span>
                </CardTitle>
              </CardHeader>
              <CardContent>
                <div className="space-y-3">
                  {Object.entries(analytics.mostUsedProviders)
                    .sort(([,a], [,b]) => b - a)
                    .slice(0, 5)
                    .map(([provider, count]) => {
                      const percentage = (count / analytics.totalCachedTranslations) * 100;
                      return (
                        <div key={provider} className="space-y-2">
                          <div className="flex justify-between items-center">
                            <span className="text-sm font-medium capitalize">{provider}</span>
                            <Badge variant="outline">{count}</Badge>
                          </div>
                          <Progress value={percentage} className="h-2" />
                        </div>
                      );
                    })}
                </div>
              </CardContent>
            </Card>

            <Card>
              <CardHeader>
                <CardTitle className="flex items-center space-x-2">
                  <Globe className="h-5 w-5" />
                  <span>Pares de Idiomas</span>
                </CardTitle>
              </CardHeader>
              <CardContent>
                <div className="space-y-3">
                  {Object.entries(analytics.languagePairStats)
                    .sort(([,a], [,b]) => b - a)
                    .slice(0, 5)
                    .map(([pair, count]) => {
                      const percentage = (count / analytics.totalCachedTranslations) * 100;
                      return (
                        <div key={pair} className="space-y-2">
                          <div className="flex justify-between items-center">
                            <span className="text-sm font-medium">{pair}</span>
                            <Badge variant="outline">{count}</Badge>
                          </div>
                          <Progress value={percentage} className="h-2" />
                        </div>
                      );
                    })}
                </div>
              </CardContent>
            </Card>
          </div>

          <Card>
            <CardHeader>
              <CardTitle className="flex items-center space-x-2">
                <Clock className="h-5 w-5" />
                <span>Resumen de Rendimiento</span>
              </CardTitle>
            </CardHeader>
            <CardContent>
              <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
                <div className="text-center">
                  <div className="flex items-center justify-center space-x-2 mb-2">
                    <Database className="h-5 w-5 text-blue-500" />
                    <span className="font-medium">Cache Total</span>
                  </div>
                  <div className="text-3xl font-bold text-blue-600">
                    {analytics.totalCachedTranslations}
                  </div>
                  <div className="text-sm text-gray-500">
                    Entradas almacenadas
                  </div>
                </div>

                <div className="text-center">
                  <div className="flex items-center justify-center space-x-2 mb-2">
                    <Globe className="h-5 w-5 text-green-500" />
                    <span className="font-medium">Usos Promedio</span>
                  </div>
                  <div className="text-3xl font-bold text-green-600">
                    {analytics.totalUsageCount > 0 ? Math.round(analytics.totalUsageCount / analytics.totalCachedTranslations) : 0}
                  </div>
                  <div className="text-sm text-gray-500">
                    Por entrada
                  </div>
                </div>

                <div className="text-center">
                  <div className="flex items-center justify-center space-x-2 mb-2">
                    <Badge className={getQualityBadge(analytics.averageQualityScore)}>
                      Calidad Media
                    </Badge>
                  </div>
                  <div className={`text-3xl font-bold ${getQualityColor(analytics.averageQualityScore)}`}>
                    {Math.round(analytics.averageQualityScore * 100)}%
                  </div>
                  <div className="text-sm text-gray-500">
                    Puntuación general
                  </div>
                </div>
              </div>
            </CardContent>
          </Card>

          <Card className="bg-blue-50 border-blue-200">
            <CardContent className="pt-6">
              <h4 className="font-medium text-blue-900 mb-2">Información del Cache</h4>
              <div className="text-sm text-blue-800 space-y-1">
                <p>• El cache almacena traducciones para optimizar el rendimiento y reducir costos.</p>
                <p>• Las traducciones más utilizadas tienen mayor frecuencia de uso.</p>
                <p>• Los pares de idiomas más populares aparecen con mayor frecuencia.</p>
                <p>• La calidad promedio indica la efectividad general del sistema.</p>
              </div>
            </CardContent>
          </Card>
        </>
      )}

      {!analytics && !loading && (
        <Card>
          <CardContent className="py-8 text-center">
            <Database className="h-12 w-12 text-gray-400 mx-auto mb-4" />
            <h3 className="text-lg font-medium text-gray-900 mb-2">
              No hay datos de cache disponibles
            </h3>
            <p className="text-gray-500">
              No se encontraron traducciones en cache para analizar.
            </p>
          </CardContent>
        </Card>
      )}
    </div>
  );
}

export default CacheAnalytics;
