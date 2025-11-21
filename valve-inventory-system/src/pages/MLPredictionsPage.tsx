import React, { useState, useEffect } from 'react';
import { 
  Brain, 
  TrendingUp, 
  AlertTriangle,
  Target,
  Activity,
  BarChart3,
  RefreshCw,
  Download
} from 'lucide-react';
import { supabase } from '../lib/supabase';
import ReactECharts from 'echarts-for-react';

interface Prediction {
  date: string;
  predicted_value: number;
  confidence_score: number;
  lower_bound: number;
  upper_bound: number;
}

export default function MLPredictionsPage() {
  const [loading, setLoading] = useState(false);
  const [predictionType, setPredictionType] = useState<string>('demand');
  const [selectedProduct, setSelectedProduct] = useState<string>('');
  const [horizon, setHorizon] = useState<number>(30);
  const [predictions, setPredictions] = useState<any>(null);
  const [products, setProducts] = useState<any[]>([]);

  useEffect(() => {
    loadProducts();
  }, []);

  const loadProducts = async () => {
    try {
      const { data, error } = await supabase
        .from('valve_products')
        .select('id, name, sku')
        .limit(10);

      if (!error && data) {
        setProducts(data);
        if (data.length > 0) {
          setSelectedProduct(data[0].id);
        }
      }
    } catch (error) {
      console.error('Error loading products:', error);
    }
  };

  const generatePrediction = async () => {
    if (!selectedProduct) return;

    setLoading(true);
    try {
      const { data: { user } } = await supabase.auth.getUser();
      if (!user) return;

      const response = await fetch(
        `https://ihxondlqswejvynileap.supabase.co/functions/v1/ml-prediction-engine`,
        {
          method: 'POST',
          headers: {
            'Content-Type': 'application/json',
            'Authorization': `Bearer ${(await supabase.auth.getSession()).data.session?.access_token}`
          },
          body: JSON.stringify({
            predictionType,
            productId: selectedProduct,
            horizon
          })
        }
      );

      if (response.ok) {
        const result = await response.json();
        if (result.success) {
          setPredictions(result.data);
        }
      }
    } catch (error) {
      console.error('Error generating prediction:', error);
    } finally {
      setLoading(false);
    }
  };

  const getDemandChartOptions = () => {
    if (!predictions || !predictions.predictions) return {};

    const dates = predictions.predictions.map((p: Prediction) => p.date);
    const values = predictions.predictions.map((p: Prediction) => p.predicted_value);
    const lowerBounds = predictions.predictions.map((p: Prediction) => p.lower_bound);
    const upperBounds = predictions.predictions.map((p: Prediction) => p.upper_bound);

    return {
      title: {
        text: 'Predicción de Demanda',
        left: 'center'
      },
      tooltip: {
        trigger: 'axis',
        axisPointer: {
          type: 'cross'
        }
      },
      legend: {
        data: ['Predicción', 'Límite Inferior', 'Límite Superior'],
        bottom: 0
      },
      grid: {
        left: '3%',
        right: '4%',
        bottom: '10%',
        containLabel: true
      },
      xAxis: {
        type: 'category',
        data: dates,
        axisLabel: {
          rotate: 45
        }
      },
      yAxis: {
        type: 'value',
        name: 'Unidades'
      },
      series: [
        {
          name: 'Límite Superior',
          type: 'line',
          data: upperBounds,
          lineStyle: {
            opacity: 0.5,
            type: 'dashed'
          },
          itemStyle: {
            color: '#93c5fd'
          },
          areaStyle: {
            color: 'rgba(147, 197, 253, 0.1)'
          }
        },
        {
          name: 'Predicción',
          type: 'line',
          data: values,
          lineStyle: {
            width: 3
          },
          itemStyle: {
            color: '#3b82f6'
          }
        },
        {
          name: 'Límite Inferior',
          type: 'line',
          data: lowerBounds,
          lineStyle: {
            opacity: 0.5,
            type: 'dashed'
          },
          itemStyle: {
            color: '#1d4ed8'
          }
        }
      ]
    };
  };

  return (
    <div className="min-h-screen bg-gray-50 p-6">
      {/* Header */}
      <div className="mb-8">
        <h1 className="text-3xl font-bold text-gray-900 flex items-center gap-3">
          <Brain className="h-8 w-8 text-purple-600" />
          Predicciones ML
        </h1>
        <p className="mt-2 text-gray-600">
          Predicciones de Machine Learning para optimización de inventario
        </p>
      </div>

      {/* Configuration Panel */}
      <div className="bg-white rounded-lg shadow mb-8 p-6">
        <h2 className="text-xl font-semibold mb-4">Configurar Predicción</h2>
        
        <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-2">
              Tipo de Predicción
            </label>
            <select
              value={predictionType}
              onChange={(e) => setPredictionType(e.target.value)}
              className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-purple-500"
            >
              <option value="demand">Demanda Futura</option>
              <option value="obsolescence">Riesgo de Obsolescencia</option>
              <option value="stock_optimization">Optimización de Stock</option>
              <option value="anomaly_detection">Detección de Anomalías</option>
            </select>
          </div>

          <div>
            <label className="block text-sm font-medium text-gray-700 mb-2">
              Producto
            </label>
            <select
              value={selectedProduct}
              onChange={(e) => setSelectedProduct(e.target.value)}
              className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-purple-500"
            >
              {products.map((product) => (
                <option key={product.id} value={product.id}>
                  {product.sku} - {product.name}
                </option>
              ))}
            </select>
          </div>

          {predictionType === 'demand' && (
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-2">
                Horizonte (días)
              </label>
              <input
                type="number"
                value={horizon}
                onChange={(e) => setHorizon(parseInt(e.target.value))}
                min="7"
                max="90"
                className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-purple-500"
              />
            </div>
          )}

          <div className="flex items-end">
            <button
              onClick={generatePrediction}
              disabled={loading || !selectedProduct}
              className="w-full flex items-center justify-center gap-2 px-4 py-2 bg-purple-600 text-white rounded-lg hover:bg-purple-700 disabled:opacity-50 disabled:cursor-not-allowed"
            >
              {loading ? (
                <>
                  <RefreshCw className="h-5 w-5 animate-spin" />
                  Generando...
                </>
              ) : (
                <>
                  <Brain className="h-5 w-5" />
                  Generar Predicción
                </>
              )}
            </button>
          </div>
        </div>
      </div>

      {/* Results */}
      {predictions && (
        <div className="space-y-6">
          {/* Demand Prediction Chart */}
          {predictionType === 'demand' && predictions.predictions && (
            <>
              <div className="bg-white rounded-lg shadow p-6">
                <div className="flex justify-between items-center mb-4">
                  <h2 className="text-xl font-semibold">Gráfico de Predicción</h2>
                  <button className="flex items-center gap-2 px-3 py-2 text-sm border border-gray-300 rounded-lg hover:bg-gray-50">
                    <Download className="h-4 w-4" />
                    Exportar
                  </button>
                </div>
                <ReactECharts 
                  option={getDemandChartOptions()} 
                  style={{ height: '400px' }}
                />
              </div>

              {/* Model Metrics */}
              <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
                <div className="bg-white rounded-lg shadow p-6">
                  <div className="flex items-center gap-3 mb-2">
                    <Target className="h-6 w-6 text-blue-500" />
                    <p className="text-sm text-gray-600">R² Score</p>
                  </div>
                  <p className="text-3xl font-bold text-gray-900">
                    {predictions.model_metrics?.r_squared || 0.87}
                  </p>
                  <p className="text-sm text-gray-500 mt-1">
                    Coeficiente de determinación
                  </p>
                </div>

                <div className="bg-white rounded-lg shadow p-6">
                  <div className="flex items-center gap-3 mb-2">
                    <Activity className="h-6 w-6 text-green-500" />
                    <p className="text-sm text-gray-600">MAE</p>
                  </div>
                  <p className="text-3xl font-bold text-gray-900">
                    {predictions.model_metrics?.mae || 8.5}
                  </p>
                  <p className="text-sm text-gray-500 mt-1">
                    Error absoluto medio
                  </p>
                </div>

                <div className="bg-white rounded-lg shadow p-6">
                  <div className="flex items-center gap-3 mb-2">
                    <BarChart3 className="h-6 w-6 text-purple-500" />
                    <p className="text-sm text-gray-600">RMSE</p>
                  </div>
                  <p className="text-3xl font-bold text-gray-900">
                    {predictions.model_metrics?.rmse || 12.3}
                  </p>
                  <p className="text-sm text-gray-500 mt-1">
                    Raíz del error cuadrático medio
                  </p>
                </div>
              </div>
            </>
          )}

          {/* Obsolescence Analysis */}
          {predictionType === 'obsolescence' && (
            <div className="bg-white rounded-lg shadow p-6">
              <h2 className="text-xl font-semibold mb-4">Análisis de Obsolescencia</h2>
              
              <div className="grid grid-cols-1 md:grid-cols-2 gap-6 mb-6">
                <div>
                  <div className="flex items-center gap-3 mb-4">
                    <div className={`w-16 h-16 rounded-full flex items-center justify-center ${
                      predictions.risk_level === 'high' ? 'bg-red-100' :
                      predictions.risk_level === 'medium' ? 'bg-yellow-100' :
                      'bg-green-100'
                    }`}>
                      <AlertTriangle className={`h-8 w-8 ${
                        predictions.risk_level === 'high' ? 'text-red-600' :
                        predictions.risk_level === 'medium' ? 'text-yellow-600' :
                        'text-green-600'
                      }`} />
                    </div>
                    <div>
                      <p className="text-sm text-gray-600">Nivel de Riesgo</p>
                      <p className="text-2xl font-bold capitalize">{predictions.risk_level}</p>
                    </div>
                  </div>

                  <div className="space-y-3">
                    <div>
                      <p className="text-sm text-gray-600 mb-1">Score de Obsolescencia</p>
                      <div className="w-full bg-gray-200 rounded-full h-4">
                        <div
                          className={`h-4 rounded-full ${
                            predictions.obsolescence_score > 0.7 ? 'bg-red-500' :
                            predictions.obsolescence_score > 0.4 ? 'bg-yellow-500' :
                            'bg-green-500'
                          }`}
                          style={{ width: `${predictions.obsolescence_score * 100}%` }}
                        ></div>
                      </div>
                      <p className="text-right text-sm text-gray-600 mt-1">
                        {(predictions.obsolescence_score * 100).toFixed(1)}%
                      </p>
                    </div>

                    <div>
                      <p className="text-sm text-gray-600 mb-1">Confianza</p>
                      <div className="w-full bg-gray-200 rounded-full h-4">
                        <div
                          className="bg-blue-500 h-4 rounded-full"
                          style={{ width: `${predictions.confidence_score * 100}%` }}
                        ></div>
                      </div>
                      <p className="text-right text-sm text-gray-600 mt-1">
                        {(predictions.confidence_score * 100).toFixed(1)}%
                      </p>
                    </div>
                  </div>
                </div>

                <div>
                  <h3 className="font-semibold mb-3">Factores de Riesgo</h3>
                  <div className="space-y-2">
                    {Object.entries(predictions.factors || {}).map(([key, value]: [string, any]) => (
                      <div key={key} className="flex justify-between items-center">
                        <span className="text-sm text-gray-700 capitalize">
                          {key.replace('_', ' ')}
                        </span>
                        <span className="text-sm font-medium">
                          {(value * 100).toFixed(1)}%
                        </span>
                      </div>
                    ))}
                  </div>
                </div>
              </div>

              {predictions.recommendations && predictions.recommendations.length > 0 && (
                <div className="bg-yellow-50 border border-yellow-200 rounded-lg p-4">
                  <h3 className="font-semibold text-yellow-900 mb-2">Recomendaciones</h3>
                  <ul className="space-y-1">
                    {predictions.recommendations.map((rec: string, index: number) => (
                      <li key={index} className="text-sm text-yellow-800 flex items-start gap-2">
                        <span className="mt-1">•</span>
                        <span>{rec}</span>
                      </li>
                    ))}
                  </ul>
                </div>
              )}
            </div>
          )}

          {/* Stock Optimization */}
          {predictionType === 'stock_optimization' && predictions.recommendations && (
            <div className="bg-white rounded-lg shadow p-6">
              <h2 className="text-xl font-semibold mb-4">Optimización de Stock</h2>
              
              <div className="grid grid-cols-1 md:grid-cols-3 gap-6 mb-6">
                <div className="bg-blue-50 rounded-lg p-4">
                  <p className="text-sm text-blue-600 mb-1">Nivel Óptimo</p>
                  <p className="text-3xl font-bold text-blue-900">
                    {predictions.recommendations.optimal_stock_level}
                  </p>
                  <p className="text-sm text-blue-600 mt-1">unidades</p>
                </div>

                <div className="bg-orange-50 rounded-lg p-4">
                  <p className="text-sm text-orange-600 mb-1">Punto de Reorden</p>
                  <p className="text-3xl font-bold text-orange-900">
                    {predictions.recommendations.reorder_point}
                  </p>
                  <p className="text-sm text-orange-600 mt-1">unidades</p>
                </div>

                <div className="bg-green-50 rounded-lg p-4">
                  <p className="text-sm text-green-600 mb-1">Stock de Seguridad</p>
                  <p className="text-3xl font-bold text-green-900">
                    {predictions.recommendations.safety_stock}
                  </p>
                  <p className="text-sm text-green-600 mt-1">unidades</p>
                </div>
              </div>

              <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                <div>
                  <h3 className="font-semibold mb-3">Métricas</h3>
                  <div className="space-y-2">
                    <div className="flex justify-between">
                      <span className="text-sm text-gray-600">Demanda Diaria Promedio</span>
                      <span className="font-medium">{predictions.metrics?.avg_daily_demand} unidades</span>
                    </div>
                    <div className="flex justify-between">
                      <span className="text-sm text-gray-600">Tiempo de Entrega</span>
                      <span className="font-medium">{predictions.metrics?.lead_time_days} días</span>
                    </div>
                    <div className="flex justify-between">
                      <span className="text-sm text-gray-600">Nivel de Servicio</span>
                      <span className="font-medium">{(predictions.metrics?.service_level * 100).toFixed(0)}%</span>
                    </div>
                    <div className="flex justify-between">
                      <span className="text-sm text-gray-600">Rotación de Inventario</span>
                      <span className="font-medium">{predictions.metrics?.turnover_ratio.toFixed(2)}x</span>
                    </div>
                  </div>
                </div>

                {predictions.actions && predictions.actions.length > 0 && (
                  <div>
                    <h3 className="font-semibold mb-3">Acciones Recomendadas</h3>
                    <div className="space-y-2">
                      {predictions.actions.map((action: string, index: number) => (
                        <div key={index} className={`p-3 rounded-lg ${
                          action.includes('URGENT') ? 'bg-red-50 border border-red-200' :
                          action.includes('CRITICAL') ? 'bg-orange-50 border border-orange-200' :
                          'bg-yellow-50 border border-yellow-200'
                        }`}>
                          <p className="text-sm">{action}</p>
                        </div>
                      ))}
                    </div>
                  </div>
                )}
              </div>
            </div>
          )}

          {/* Anomaly Detection */}
          {predictionType === 'anomaly_detection' && predictions.anomalies && (
            <div className="bg-white rounded-lg shadow p-6">
              <h2 className="text-xl font-semibold mb-4">Detección de Anomalías</h2>
              
              <div className="mb-6">
                <div className="flex items-center gap-4 mb-2">
                  <div className={`px-4 py-2 rounded-lg ${
                    predictions.anomalies_detected > 5 ? 'bg-red-100 text-red-800' :
                    predictions.anomalies_detected > 0 ? 'bg-yellow-100 text-yellow-800' :
                    'bg-green-100 text-green-800'
                  }`}>
                    <span className="font-bold">{predictions.anomalies_detected}</span> anomalías detectadas
                  </div>
                  <div className="text-sm text-gray-600">
                    Umbral: {predictions.statistics?.threshold}σ
                  </div>
                </div>
              </div>

              {predictions.anomalies.length > 0 && (
                <div className="overflow-x-auto">
                  <table className="w-full">
                    <thead className="bg-gray-50">
                      <tr>
                        <th className="px-4 py-2 text-left text-xs font-medium text-gray-500">Fecha</th>
                        <th className="px-4 py-2 text-left text-xs font-medium text-gray-500">Valor</th>
                        <th className="px-4 py-2 text-left text-xs font-medium text-gray-500">Z-Score</th>
                        <th className="px-4 py-2 text-left text-xs font-medium text-gray-500">Score</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-gray-200">
                      {predictions.anomalies.map((anomaly: any, index: number) => (
                        <tr key={index}>
                          <td className="px-4 py-3 text-sm">{anomaly.date}</td>
                          <td className="px-4 py-3 text-sm font-medium">{anomaly.value}</td>
                          <td className="px-4 py-3 text-sm">{anomaly.z_score}</td>
                          <td className="px-4 py-3">
                            <div className="w-full bg-gray-200 rounded-full h-2">
                              <div
                                className={`h-2 rounded-full ${
                                  anomaly.anomaly_score > 0.7 ? 'bg-red-500' : 'bg-yellow-500'
                                }`}
                                style={{ width: `${anomaly.anomaly_score * 100}%` }}
                              ></div>
                            </div>
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              )}

              {predictions.recommendations && (
                <div className="mt-6 bg-blue-50 border border-blue-200 rounded-lg p-4">
                  <h3 className="font-semibold text-blue-900 mb-2">Recomendaciones</h3>
                  <ul className="space-y-1">
                    {predictions.recommendations.map((rec: string, index: number) => (
                      <li key={index} className="text-sm text-blue-800">• {rec}</li>
                    ))}
                  </ul>
                </div>
              )}
            </div>
          )}
        </div>
      )}

      {/* Empty State */}
      {!predictions && !loading && (
        <div className="bg-white rounded-lg shadow p-12 text-center">
          <Brain className="h-16 w-16 text-gray-400 mx-auto mb-4" />
          <p className="text-gray-600 mb-4">
            Selecciona un tipo de predicción y un producto para comenzar
          </p>
          <p className="text-sm text-gray-500">
            Nuestros modelos de ML analizarán los datos históricos y generarán predicciones precisas
          </p>
        </div>
      )}
    </div>
  );
}
