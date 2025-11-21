import { useState, useEffect } from 'react';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { Progress } from '@/components/ui/progress';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { BarChart3, TrendingUp, AlertTriangle, CheckCircle, RefreshCw } from 'lucide-react';
import { Alert, AlertDescription } from '@/components/ui/alert';

interface QualityMetric {
  id: string;
  source_language: string;
  target_language: string;
  provider: string;
  accuracy_score: number;
  fluency_score: number;
  adequacy_score: number;
  overall_score: number;
  manual_review_score?: number;
  reviewer_comments?: string;
  created_at: string;
}

interface QualityMetricsData {
  totalTranslations: number;
  averageAccuracy: number;
  averageFluency: number;
  averageAdequacy: number;
  averageOverall: number;
  translations: QualityMetric[];
}

const SUPABASE_URL = 'https://acrbnuaggpldadqbrlzm.supabase.co';
const SUPABASE_ANON_KEY = 'eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6ImFjcmJudWFnZ3BsZGFkcWJybHptIiwicm9sZSI6ImFub24iLCJpYXQiOjE3NjIxMDg2MzYsImV4cCI6MjA3NzY4NDYzNn0.-M1LUOAiDw-w52-PPewO1Mwd95Jgx0w3QVMNLAv__L4';

function QualityMetrics() {
  const [metrics, setMetrics] = useState<QualityMetricsData | null>(null);
  const [loading, setLoading] = useState(true);
  const [selectedProvider, setSelectedProvider] = useState<string>('all');
  const [selectedLanguages, setSelectedLanguages] = useState<string>('all');
  const [error, setError] = useState('');
  const [dateRange, setDateRange] = useState({ startDate: '', endDate: '' });

  useEffect(() => {
    loadMetrics();
  }, [selectedProvider, selectedLanguages, dateRange]);

  const loadMetrics = async () => {
    setLoading(true);
    setError('');
    
    try {
      const params: any = {
        action: 'get_quality_metrics'
      };

      if (selectedProvider !== 'all') {
        params.provider = selectedProvider;
      }

      if (selectedLanguages !== 'all') {
        const [sourceLang, targetLang] = selectedLanguages.split('-');
        params.sourceLang = sourceLang;
        params.targetLang = targetLang;
      }

      if (dateRange.startDate) {
        params.startDate = dateRange.startDate;
      }

      if (dateRange.endDate) {
        params.endDate = dateRange.endDate;
      }

      const response = await fetch(`${SUPABASE_URL}/functions/v1/admin-panel`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'Authorization': `Bearer ${SUPABASE_ANON_KEY}`
        },
        body: JSON.stringify(params)
      });

      if (!response.ok) {
        throw new Error('Error al cargar métricas');
      }

      const data = await response.json();
      
      if (data.success) {
        setMetrics(data.data);
      } else {
        setError('Error al cargar métricas');
      }
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Error desconocido');
    } finally {
      setLoading(false);
    }
  };

  const getQualityBadge = (score: number) => {
    if (score >= 0.8) {
      return { color: 'bg-green-100 text-green-800', text: 'Excelente', icon: CheckCircle };
    } else if (score >= 0.6) {
      return { color: 'bg-yellow-100 text-yellow-800', text: 'Bueno', icon: TrendingUp };
    } else {
      return { color: 'bg-red-100 text-red-800', text: 'Necesita Mejora', icon: AlertTriangle };
    }
  };

  const getScoreColor = (score: number) => {
    if (score >= 0.8) return 'text-green-600';
    if (score >= 0.6) return 'text-yellow-600';
    return 'text-red-600';
  };

  if (loading && !metrics) {
    return (
      <div className="flex items-center justify-center py-8">
        <RefreshCw className="h-6 w-6 animate-spin mr-2" />
        Cargando métricas...
      </div>
    );
  }

  return (
    <div className="space-y-6">
      <div className="flex justify-between items-center">
        <div>
          <h3 className="text-lg font-medium">Métricas de Calidad</h3>
          <p className="text-sm text-gray-500">
            Análisis detallado de la calidad de traducciones automáticas
          </p>
        </div>
        <Button onClick={loadMetrics} variant="outline" disabled={loading}>
          <RefreshCw className={`h-4 w-4 mr-2 ${loading ? 'animate-spin' : ''}`} />
          Actualizar
        </Button>
      </div>

      {error && (
        <Alert variant="destructive">
          <AlertTriangle className="h-4 w-4" />
          <AlertDescription>{error}</AlertDescription>
        </Alert>
      )}

      {/* Filtros */}
      <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
        <Select value={selectedProvider} onValueChange={setSelectedProvider}>
          <SelectTrigger>
            <SelectValue placeholder="Proveedor" />
          </SelectTrigger>
          <SelectContent>
            <SelectItem value="all">Todos los Proveedores</SelectItem>
            <SelectItem value="google">Google Translate</SelectItem>
            <SelectItem value="deepl">DeepL</SelectItem>
            <SelectItem value="manual_correction">Corrección Manual</SelectItem>
          </SelectContent>
        </Select>

        <Select value={selectedLanguages} onValueChange={setSelectedLanguages}>
          <SelectTrigger>
            <SelectValue placeholder="Par de Idiomas" />
          </SelectTrigger>
          <SelectContent>
            <SelectItem value="all">Todos los Idiomas</SelectItem>
            <SelectItem value="es-en">Español → Inglés</SelectItem>
            <SelectItem value="en-es">Inglés → Español</SelectItem>
            <SelectItem value="es-fr">Español → Francés</SelectItem>
            <SelectItem value="fr-es">Francés → Español</SelectItem>
            <SelectItem value="es-de">Español → Alemán</SelectItem>
            <SelectItem value="de-es">Alemán → Español</SelectItem>
          </SelectContent>
        </Select>

        <div className="space-y-2">
          <label className="text-sm font-medium">Fecha Inicio</label>
          <input
            type="date"
            value={dateRange.startDate}
            onChange={(e) => setDateRange(prev => ({ ...prev, startDate: e.target.value }))}
            className="w-full p-2 border border-gray-300 rounded-md text-sm"
          />
        </div>

        <div className="space-y-2">
          <label className="text-sm font-medium">Fecha Fin</label>
          <input
            type="date"
            value={dateRange.endDate}
            onChange={(e) => setDateRange(prev => ({ ...prev, endDate: e.target.value }))}
            className="w-full p-2 border border-gray-300 rounded-md text-sm"
          />
        </div>
      </div>

      {/* Resumen de Métricas */}
      {metrics && (
        <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
          <Card>
            <CardContent className="pt-6">
              <div className="text-center">
                <div className="text-2xl font-bold text-blue-600">
                  {metrics.totalTranslations}
                </div>
                <p className="text-sm text-gray-500">Traducciones Analizadas</p>
              </div>
            </CardContent>
          </Card>

          <Card>
            <CardContent className="pt-6">
              <div className="text-center">
                <div className={`text-2xl font-bold ${getScoreColor(metrics.averageAccuracy)}`}>
                  {Math.round(metrics.averageAccuracy * 100)}%
                </div>
                <p className="text-sm text-gray-500">Precisión Promedio</p>
              </div>
            </CardContent>
          </Card>

          <Card>
            <CardContent className="pt-6">
              <div className="text-center">
                <div className={`text-2xl font-bold ${getScoreColor(metrics.averageFluency)}`}>
                  {Math.round(metrics.averageFluency * 100)}%
                </div>
                <p className="text-sm text-gray-500">Fluidez Promedio</p>
              </div>
            </CardContent>
          </Card>

          <Card>
            <CardContent className="pt-6">
              <div className="text-center">
                <div className={`text-2xl font-bold ${getScoreColor(metrics.averageOverall)}`}>
                  {Math.round(metrics.averageOverall * 100)}%
                </div>
                <p className="text-sm text-gray-500">Calidad General</p>
              </div>
            </CardContent>
          </Card>
        </div>
      )}

      {/* Gráficos de Progreso */}
      {metrics && metrics.totalTranslations > 0 && (
        <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
          <Card>
            <CardHeader>
              <CardTitle className="text-lg">Precisión</CardTitle>
            </CardHeader>
            <CardContent className="space-y-4">
              <div className="flex items-center justify-between">
                <span className="text-sm font-medium">Puntuación</span>
                <Badge className={getQualityBadge(metrics.averageAccuracy).color}>
                  {getQualityBadge(metrics.averageAccuracy).text}
                </Badge>
              </div>
              <Progress value={metrics.averageAccuracy * 100} className="h-2" />
              <p className="text-sm text-gray-600">
                {Math.round(metrics.averageAccuracy * 100)}% de precisión promedio
              </p>
            </CardContent>
          </Card>

          <Card>
            <CardHeader>
              <CardTitle className="text-lg">Fluidez</CardTitle>
            </CardHeader>
            <CardContent className="space-y-4">
              <div className="flex items-center justify-between">
                <span className="text-sm font-medium">Puntuación</span>
                <Badge className={getQualityBadge(metrics.averageFluency).color}>
                  {getQualityBadge(metrics.averageFluency).text}
                </Badge>
              </div>
              <Progress value={metrics.averageFluency * 100} className="h-2" />
              <p className="text-sm text-gray-600">
                {Math.round(metrics.averageFluency * 100)}% de fluidez promedio
              </p>
            </CardContent>
          </Card>

          <Card>
            <CardHeader>
              <CardTitle className="text-lg">Adelanquia</CardTitle>
            </CardHeader>
            <CardContent className="space-y-4">
              <div className="flex items-center justify-between">
                <span className="text-sm font-medium">Puntuación</span>
                <Badge className={getQualityBadge(metrics.averageAdequacy).color}>
                  {getQualityBadge(metrics.averageAdequacy).text}
                </Badge>
              </div>
              <Progress value={metrics.averageAdequacy * 100} className="h-2" />
              <p className="text-sm text-gray-600">
                {Math.round(metrics.averageAdequacy * 100)}% de adecuación promedio
              </p>
            </CardContent>
          </Card>
        </div>
      )}

      {/* Lista Detallada de Traducciones */}
      {metrics && metrics.translations.length > 0 && (
        <Card>
          <CardHeader>
            <CardTitle className="text-lg">Detalle de Traducciones</CardTitle>
          </CardHeader>
          <CardContent>
            <div className="space-y-4 max-h-96 overflow-y-auto">
              {metrics.translations.slice(0, 10).map((metric) => (
                <div key={metric.id} className="border rounded-lg p-4">
                  <div className="flex items-center justify-between mb-2">
                    <div className="flex items-center space-x-2">
                      <Badge variant="outline">
                        {metric.source_language} → {metric.target_language}
                      </Badge>
                      <Badge variant="outline">
                        {metric.provider}
                      </Badge>
                    </div>
                    <div className="text-sm text-gray-500">
                      {new Date(metric.created_at).toLocaleDateString('es-ES')}
                    </div>
                  </div>
                  
                  <div className="grid grid-cols-3 gap-4 text-sm">
                    <div>
                      <span className="text-gray-500">Precisión: </span>
                      <span className={`font-medium ${getScoreColor(metric.accuracy_score)}`}>
                        {Math.round(metric.accuracy_score * 100)}%
                      </span>
                    </div>
                    <div>
                      <span className="text-gray-500">Fluidez: </span>
                      <span className={`font-medium ${getScoreColor(metric.fluency_score)}`}>
                        {Math.round(metric.fluency_score * 100)}%
                      </span>
                    </div>
                    <div>
                      <span className="text-gray-500">General: </span>
                      <span className={`font-medium ${getScoreColor(metric.overall_score)}`}>
                        {Math.round(metric.overall_score * 100)}%
                      </span>
                    </div>
                  </div>
                </div>
              ))}
            </div>
          </CardContent>
        </Card>
      )}

      {metrics && metrics.totalTranslations === 0 && (
        <Card>
          <CardContent className="py-8 text-center">
            <BarChart3 className="h-12 w-12 text-gray-400 mx-auto mb-4" />
            <h3 className="text-lg font-medium text-gray-900 mb-2">
              No hay métricas disponibles
            </h3>
            <p className="text-gray-500">
              No se encontraron datos para los filtros seleccionados.
            </p>
          </CardContent>
        </Card>
      )}
    </div>
  );
}

export default QualityMetrics;
