import React from 'react';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { 
  AlertCircle, 
  TrendingUp, 
  TrendingDown, 
  MessageSquare,
  Filter,
  Download,
  RefreshCw
} from 'lucide-react';

interface TopIssue {
  issue: string;
  frequency: number;
  severity: string;
  sentiment: number;
}

interface TopIssuesProps {
  issues: TopIssue[];
}

const TopIssues: React.FC<TopIssuesProps> = ({ issues }) => {
  const getSeverityColor = (severity: string) => {
    switch (severity) {
      case 'critical':
        return 'bg-red-500 text-white';
      case 'high':
        return 'bg-orange-500 text-white';
      case 'medium':
        return 'bg-yellow-500 text-white';
      default:
        return 'bg-gray-400 text-white';
    }
  };

  const getSeverityIcon = (severity: string) => {
    switch (severity) {
      case 'critical':
        return '🚨';
      case 'high':
        return '⚠️';
      case 'medium':
        return '⚡';
      default:
        return 'ℹ️';
    }
  };

  const getSentimentColor = (sentiment: number) => {
    if (sentiment < -0.5) return 'text-red-600 bg-red-50';
    if (sentiment < -0.2) return 'text-orange-600 bg-orange-50';
    if (sentiment > 0.2) return 'text-green-600 bg-green-50';
    return 'text-gray-600 bg-gray-50';
  };

  const getSentimentLabel = (sentiment: number) => {
    if (sentiment < -0.5) return 'Muy Negativo';
    if (sentiment < -0.2) return 'Negativo';
    if (sentiment > 0.5) return 'Muy Positivo';
    if (sentiment > 0.2) return 'Positivo';
    return 'Neutral';
  };

  const totalFrequency = issues.reduce((sum, issue) => sum + issue.frequency, 0);

  return (
    <div className="space-y-6">
      {/* Header */}
      <Card>
        <CardHeader>
          <div className="flex justify-between items-start">
            <div>
              <CardTitle className="flex items-center gap-2">
                <AlertCircle className="w-5 h-5" />
                Principales Problemas Identificados
              </CardTitle>
              <CardDescription>
                Análisis de los temas más frecuentes y problemáticos en el feedback
              </CardDescription>
            </div>
            <div className="flex gap-2">
              <Button variant="outline" size="sm">
                <RefreshCw className="w-4 h-4 mr-2" />
                Actualizar
              </Button>
              <Button variant="outline" size="sm">
                <Download className="w-4 h-4 mr-2" />
                Exportar
              </Button>
            </div>
          </div>
        </CardHeader>
        <CardContent>
          {/* Filter Controls */}
          <div className="flex items-center gap-4 mb-6">
            <div className="flex items-center gap-2">
              <Filter className="w-4 h-4 text-gray-500" />
              <span className="text-sm font-medium text-gray-700">Filtrar por severidad:</span>
              <select className="px-3 py-1 border border-gray-300 rounded-md text-sm">
                <option value="all">Todas</option>
                <option value="critical">Críticas</option>
                <option value="high">Altas</option>
                <option value="medium">Medias</option>
              </select>
            </div>
            
            <div className="ml-auto">
              <Badge variant="secondary" className="text-sm">
                {issues.length} problemas identificados
              </Badge>
            </div>
          </div>

          {/* Summary Statistics */}
          <div className="grid grid-cols-2 md:grid-cols-4 gap-4 mb-6">
            <div className="text-center p-3 bg-blue-50 rounded-lg">
              <p className="text-sm text-blue-600 font-medium">Total Mencionados</p>
              <p className="text-2xl font-bold text-blue-700">{totalFrequency}</p>
            </div>
            
            <div className="text-center p-3 bg-red-50 rounded-lg">
              <p className="text-sm text-red-600 font-medium">Críticos</p>
              <p className="text-2xl font-bold text-red-700">
                {issues.filter(i => i.severity === 'critical').length}
              </p>
            </div>
            
            <div className="text-center p-3 bg-orange-50 rounded-lg">
              <p className="text-sm text-orange-600 font-medium">Problemas Altos</p>
              <p className="text-2xl font-bold text-orange-700">
                {issues.filter(i => i.severity === 'high').length}
              </p>
            </div>
            
            <div className="text-center p-3 bg-yellow-50 rounded-lg">
              <p className="text-sm text-yellow-600 font-medium">Satisfacción Promedio</p>
              <p className="text-2xl font-bold text-yellow-700">
                {(issues.reduce((sum, i) => sum + i.sentiment, 0) / issues.length).toFixed(1)}
              </p>
            </div>
          </div>
        </CardContent>
      </Card>

      {/* Issues List */}
      <div className="space-y-4">
        {issues.map((issue, index) => (
          <Card key={index} className="hover:shadow-md transition-shadow">
            <CardContent className="p-6">
              <div className="flex items-start justify-between">
                <div className="flex items-start gap-4 flex-1">
                  {/* Rank and Icon */}
                  <div className="flex flex-col items-center gap-2">
                    <div className="w-8 h-8 bg-primary-100 rounded-full flex items-center justify-center">
                      <span className="text-sm font-bold text-primary-700">#{index + 1}</span>
                    </div>
                    <span className="text-lg">{getSeverityIcon(issue.severity)}</span>
                  </div>

                  {/* Issue Details */}
                  <div className="flex-1">
                    <div className="flex items-center gap-3 mb-3">
                      <h3 className="text-lg font-semibold text-gray-900">{issue.issue}</h3>
                      <Badge className={getSeverityColor(issue.severity)}>
                        {issue.severity}
                      </Badge>
                      <Badge variant="outline" className="text-gray-600">
                        {issue.frequency} menciones
                      </Badge>
                    </div>

                    {/* Frequency Bar */}
                    <div className="mb-4">
                      <div className="flex justify-between text-sm text-gray-600 mb-1">
                        <span>Frecuencia</span>
                        <span>{issue.frequency} menciones</span>
                      </div>
                      <div className="w-full bg-gray-200 rounded-full h-2">
                        <div 
                          className="bg-primary-600 h-2 rounded-full transition-all duration-300" 
                          style={{ width: `${(issue.frequency / Math.max(...issues.map(i => i.frequency))) * 100}%` }}
                        ></div>
                      </div>
                      <div className="text-xs text-gray-500 mt-1">
                        {((issue.frequency / totalFrequency) * 100).toFixed(1)}% del total de menciones
                      </div>
                    </div>

                    {/* Metrics */}
                    <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
                      <div className="text-center p-3 border rounded-lg">
                        <p className="text-xs text-gray-500 mb-1">Frecuencia</p>
                        <p className="text-lg font-bold text-gray-900">{issue.frequency}</p>
                      </div>
                      
                      <div className="text-center p-3 border rounded-lg">
                        <p className="text-xs text-gray-500 mb-1">Severidad</p>
                        <p className={`text-sm font-medium px-2 py-1 rounded ${getSeverityColor(issue.severity)}`}>
                          {issue.severity.toUpperCase()}
                        </p>
                      </div>
                      
                      <div className="text-center p-3 border rounded-lg">
                        <p className="text-xs text-gray-500 mb-1">Sentimiento</p>
                        <p className={`text-sm font-medium px-2 py-1 rounded ${getSentimentColor(issue.sentiment)}`}>
                          {getSentimentLabel(issue.sentiment)}
                        </p>
                      </div>
                      
                      <div className="text-center p-3 border rounded-lg">
                        <p className="text-xs text-gray-500 mb-1">Score</p>
                        <p className="text-lg font-bold text-gray-900">
                          {issue.sentiment > 0 ? '+' : ''}{issue.sentiment.toFixed(2)}
                        </p>
                      </div>
                    </div>

                    {/* Recommendations */}
                    <div className="mt-4 p-3 bg-blue-50 border border-blue-200 rounded-lg">
                      <h4 className="text-sm font-medium text-blue-900 mb-2">Recomendaciones:</h4>
                      <ul className="text-sm text-blue-800 space-y-1">
                        {issue.severity === 'critical' && (
                          <>
                            <li>• Abordar este problema como prioridad inmediata</li>
                            <li>• Implementar solución rápida y comunicar a los usuarios</li>
                          </>
                        )}
                        {issue.severity === 'high' && (
                          <>
                            <li>• Priorizar en el backlog de desarrollo</li>
                            <li>• Investigar causas raíz del problema</li>
                          </>
                        )}
                        {issue.sentiment < -0.5 && (
                          <li>• Revisar políticas y procesos relacionados</li>
                        )}
                        <li>• Monitorear cambios después de implementar mejoras</li>
                      </ul>
                    </div>
                  </div>
                </div>

                {/* Actions */}
                <div className="flex flex-col gap-2 ml-4">
                  <Button size="sm" variant="outline">
                    Ver detalles
                  </Button>
                  <Button size="sm" variant="outline">
                    Crear ticket
                  </Button>
                  <Button size="sm" variant="outline">
                    <MessageSquare className="w-3 h-3 mr-1" />
                    Comentarios
                  </Button>
                </div>
              </div>
            </CardContent>
          </Card>
        ))}
      </div>

      {/* Analysis Summary */}
      <Card>
        <CardHeader>
          <CardTitle>Análisis y Próximos Pasos</CardTitle>
          <CardDescription>
            Resumen ejecutivo de los problemas identificados y acciones recomendadas
          </CardDescription>
        </CardHeader>
        <CardContent>
          <div className="space-y-4">
            <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
              <div>
                <h4 className="font-medium text-gray-900 mb-3">Hallazgos Principales</h4>
                <ul className="space-y-2 text-sm text-gray-700">
                  <li className="flex items-center gap-2">
                    <div className="w-2 h-2 bg-red-500 rounded-full"></div>
                    <span>{issues.filter(i => i.severity === 'critical').length} problemas requieren atención inmediata</span>
                  </li>
                  <li className="flex items-center gap-2">
                    <div className="w-2 h-2 bg-orange-500 rounded-full"></div>
                    <span>{issues.filter(i => i.severity === 'high').length} problemas de alta prioridad</span>
                  </li>
                  <li className="flex items-center gap-2">
                    <div className="w-2 h-2 bg-yellow-500 rounded-full"></div>
                    <span>Sentimiento promedio: {(issues.reduce((sum, i) => sum + i.sentiment, 0) / issues.length).toFixed(2)}</span>
                  </li>
                  <li className="flex items-center gap-2">
                    <div className="w-2 h-2 bg-blue-500 rounded-full"></div>
                    <span>{totalFrequency} menciones totales analizadas</span>
                  </li>
                </ul>
              </div>
              
              <div>
                <h4 className="font-medium text-gray-900 mb-3">Acciones Recomendadas</h4>
                <ul className="space-y-2 text-sm text-gray-700">
                  <li className="flex items-center gap-2">
                    <TrendingUp className="w-4 h-4 text-green-500" />
                    <span>Implementar soluciones para problemas críticos</span>
                  </li>
                  <li className="flex items-center gap-2">
                    <MessageSquare className="w-4 h-4 text-blue-500" />
                    <span>Comunicar mejoras a los usuarios afectados</span>
                  </li>
                  <li className="flex items-center gap-2">
                    <AlertCircle className="w-4 h-4 text-orange-500" />
                    <span>Establecer monitoreo continuo de estos temas</span>
                  </li>
                  <li className="flex items-center gap-2">
                    <RefreshCw className="w-4 h-4 text-purple-500" />
                    <span>Revisar y actualizar análisis semanalmente</span>
                  </li>
                </ul>
              </div>
            </div>

            <div className="pt-4 border-t">
              <div className="flex justify-between items-center">
                <div>
                  <p className="text-sm text-gray-600">
                    Última actualización: {new Date().toLocaleString()}
                  </p>
                  <p className="text-sm text-gray-600">
                    Próxima revisión recomendada: {new Date(Date.now() + 7 * 24 * 60 * 60 * 1000).toLocaleDateString()}
                  </p>
                </div>
                <Button>
                  Generar Reporte Completo
                </Button>
              </div>
            </div>
          </div>
        </CardContent>
      </Card>
    </div>
  );
};

export default TopIssues;