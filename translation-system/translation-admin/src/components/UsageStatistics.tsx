import { useState, useEffect } from 'react';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { RefreshCw, TrendingUp, AlertCircle } from 'lucide-react';
import { Alert, AlertDescription } from '@/components/ui/alert';

interface UsageStats {
  totalRequests: number;
  totalCharacters: number;
  totalSuccess: number;
  totalErrors: number;
  averageResponseTime: number;
  totalCost: number;
  records: any[];
}

const SUPABASE_URL = 'https://acrbnuaggpldadqbrlzm.supabase.co';
const SUPABASE_ANON_KEY = 'eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6ImFjcmJudWFnZ3BsZGFkcWJybHptIiwicm9sZSI6ImFub24iLCJpYXQiOjE3NjIxMDg2MzYsImV4cCI6MjA3NzY4NDYzNn0.-M1LUOAiDw-w52-PPewO1Mwd95Jgx0w3QVMNLAv__L4';

function UsageStatistics() {
  const [stats, setStats] = useState<UsageStats | null>(null);
  const [loading, setLoading] = useState(true);
  const [selectedProvider, setSelectedProvider] = useState<string>('all');
  const [error, setError] = useState('');

  useEffect(() => {
    loadStatistics();
  }, [selectedProvider]);

  const loadStatistics = async () => {
    setLoading(true);
    setError('');
    
    try {
      const params: any = {
        action: 'get_usage_statistics'
      };

      if (selectedProvider !== 'all') {
        params.provider = selectedProvider;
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
        throw new Error('Error al cargar estadísticas');
      }

      const data = await response.json();
      
      if (data.success) {
        setStats(data.data);
      } else {
        setError('Error al cargar estadísticas');
      }
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Error desconocido');
    } finally {
      setLoading(false);
    }
  };

  const successRate = stats ? Math.round((stats.totalSuccess / Math.max(stats.totalRequests, 1)) * 100) : 0;
  const errorRate = stats ? Math.round((stats.totalErrors / Math.max(stats.totalRequests, 1)) * 100) : 0;

  if (loading && !stats) {
    return (
      <div className="flex items-center justify-center py-8">
        <RefreshCw className="h-6 w-6 animate-spin mr-2" />
        Cargando estadísticas...
      </div>
    );
  }

  return (
    <div className="space-y-6">
      <div className="flex justify-between items-center">
        <div>
          <h3 className="text-lg font-medium">Estadísticas de Uso</h3>
          <p className="text-sm text-gray-500">
            Monitoreo del uso de APIs de traducción
          </p>
        </div>
        <div className="flex items-center space-x-4">
          <Select value={selectedProvider} onValueChange={setSelectedProvider}>
            <SelectTrigger className="w-48">
              <SelectValue placeholder="Proveedor" />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="all">Todos los Proveedores</SelectItem>
              <SelectItem value="google">Google Translate</SelectItem>
              <SelectItem value="deepl">DeepL</SelectItem>
            </SelectContent>
          </Select>
          <button 
            onClick={loadStatistics} 
            disabled={loading}
            className="flex items-center px-3 py-2 border rounded-md hover:bg-gray-50 disabled:opacity-50"
          >
            <RefreshCw className={`h-4 w-4 mr-2 ${loading ? 'animate-spin' : ''}`} />
            Actualizar
          </button>
        </div>
      </div>

      {error && (
        <Alert variant="destructive">
          <AlertCircle className="h-4 w-4" />
          <AlertDescription>{error}</AlertDescription>
        </Alert>
      )}

      {stats && (
        <>
          <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
            <Card>
              <CardContent className="pt-6">
                <div className="text-center">
                  <div className="text-2xl font-bold text-blue-600">
                    {stats.totalRequests.toLocaleString()}
                  </div>
                  <p className="text-sm text-gray-500">Total Solicitudes</p>
                </div>
              </CardContent>
            </Card>

            <Card>
              <CardContent className="pt-6">
                <div className="text-center">
                  <div className="text-2xl font-bold text-green-600">
                    {stats.totalCharacters.toLocaleString()}
                  </div>
                  <p className="text-sm text-gray-500">Caracteres Traducidos</p>
                </div>
              </CardContent>
            </Card>

            <Card>
              <CardContent className="pt-6">
                <div className="text-center">
                  <div className="text-2xl font-bold text-emerald-600">
                    {successRate}%
                  </div>
                  <p className="text-sm text-gray-500">Tasa de Éxito</p>
                </div>
              </CardContent>
            </Card>

            <Card>
              <CardContent className="pt-6">
                <div className="text-center">
                  <div className="text-2xl font-bold text-purple-600">
                    ${stats.totalCost.toFixed(4)}
                  </div>
                  <p className="text-sm text-gray-500">Costo Estimado</p>
                </div>
              </CardContent>
            </Card>
          </div>

          <Card>
            <CardHeader>
              <CardTitle className="text-lg">Resumen de Rendimiento</CardTitle>
            </CardHeader>
            <CardContent>
              <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
                <div className="text-center">
                  <div className="flex items-center justify-center space-x-2 mb-2">
                    <TrendingUp className="h-5 w-5 text-green-500" />
                    <span className="font-medium">Solicitudes Exitosas</span>
                  </div>
                  <div className="text-3xl font-bold text-green-600">
                    {stats.totalSuccess}
                  </div>
                  <div className="text-sm text-gray-500">
                    {Math.round((stats.totalSuccess / Math.max(stats.totalRequests, 1)) * 100)}% del total
                  </div>
                </div>

                <div className="text-center">
                  <div className="flex items-center justify-center space-x-2 mb-2">
                    <AlertCircle className="h-5 w-5 text-red-500" />
                    <span className="font-medium">Solicitudes Fallidas</span>
                  </div>
                  <div className="text-3xl font-bold text-red-600">
                    {stats.totalErrors}
                  </div>
                  <div className="text-sm text-gray-500">
                    {errorRate}% del total
                  </div>
                </div>

                <div className="text-center">
                  <div className="flex items-center justify-center space-x-2 mb-2">
                    <RefreshCw className="h-5 w-5 text-blue-500" />
                    <span className="font-medium">Tiempo Promedio</span>
                  </div>
                  <div className="text-3xl font-bold text-blue-600">
                    {Math.round(stats.averageResponseTime)}ms
                  </div>
                  <div className="text-sm text-gray-500">
                    Por solicitud
                  </div>
                </div>
              </div>
            </CardContent>
          </Card>

          <Card>
            <CardHeader>
              <CardTitle className="text-lg">Registro de Actividad Reciente</CardTitle>
            </CardHeader>
            <CardContent>
              <div className="space-y-3 max-h-64 overflow-y-auto">
                {stats.records.slice(0, 10).map((record, index) => (
                  <div key={index} className="flex items-center justify-between p-3 border rounded-lg">
                    <div className="flex items-center space-x-3">
                      <Badge variant="outline">
                        {record.provider}
                      </Badge>
                      <span className="text-sm text-gray-600">
                        {record.source_language} → {record.target_language}
                      </span>
                    </div>
                    <div className="text-right">
                      <div className="text-sm font-medium">
                        {record.request_count} solicitudes
                      </div>
                      <div className="text-xs text-gray-500">
                        {new Date(record.date).toLocaleDateString('es-ES')}
                      </div>
                    </div>
                  </div>
                ))}
              </div>
            </CardContent>
          </Card>
        </>
      )}

      {!stats && !loading && (
        <Card>
          <CardContent className="py-8 text-center">
            <TrendingUp className="h-12 w-12 text-gray-400 mx-auto mb-4" />
            <h3 className="text-lg font-medium text-gray-900 mb-2">
              No hay estadísticas disponibles
            </h3>
            <p className="text-gray-500">
              No se encontraron datos de uso para el período seleccionado.
            </p>
          </CardContent>
        </Card>
      )}
    </div>
  );
}

export default UsageStatistics;
