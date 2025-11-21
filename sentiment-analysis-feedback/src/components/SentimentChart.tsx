import React, { useState, useEffect } from 'react';
import {
  LineChart,
  Line,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  Legend,
  ResponsiveContainer,
  ReferenceLine
} from 'recharts';

interface SentimentChartProps {
  timeframe: '24h' | '7d' | '30d' | '90d';
}

const SentimentChart: React.FC<SentimentChartProps> = ({ timeframe }) => {
  const [data, setData] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    loadChartData();
  }, [timeframe]);

  const loadChartData = async () => {
    try {
      setLoading(true);
      
      // Simulación de datos del gráfico
      const mockData = generateMockData(timeframe);
      setData(mockData);
    } catch (error) {
      console.error('Error loading chart data:', error);
    } finally {
      setLoading(false);
    }
  };

  const generateMockData = (timeframe: string) => {
    const now = new Date();
    const dataPoints = [];
    const intervals = {
      '24h': { count: 24, unit: 'hour' },
      '7d': { count: 7, unit: 'day' },
      '30d': { count: 30, unit: 'day' },
      '90d': { count: 12, unit: 'week' }
    };

    const config = intervals[timeframe];
    const intervalMs = config.unit === 'hour' ? 60 * 60 * 1000 : 24 * 60 * 60 * 1000;
    const step = config.unit === 'week' ? 7 : 1;

    for (let i = config.count; i >= 0; i--) {
      const timestamp = new Date(now.getTime() - (i * step * intervalMs));
      const baseSentiment = Math.sin(i * 0.3) * 0.3 + Math.random() * 0.4 - 0.2;
      const sentiment = Math.max(-1, Math.min(1, baseSentiment));
      const satisfaction = Math.max(1, Math.min(10, 5 + sentiment * 3 + Math.random() * 2));
      const volume = Math.floor(Math.random() * 50) + 10;

      dataPoints.push({
        timestamp: timestamp.toISOString(),
        timeLabel: formatTimeLabel(timestamp, timeframe),
        sentiment: Math.round(sentiment * 100) / 100,
        satisfaction: Math.round(satisfaction * 10) / 10,
        volume,
        date: timestamp.toLocaleDateString()
      });
    }

    return dataPoints;
  };

  const formatTimeLabel = (date: Date, timeframe: string): string => {
    switch (timeframe) {
      case '24h':
        return date.toLocaleTimeString('es-ES', { hour: '2-digit', minute: '2-digit' });
      case '7d':
      case '30d':
        return date.toLocaleDateString('es-ES', { day: 'numeric', month: 'short' });
      case '90d':
        return date.toLocaleDateString('es-ES', { month: 'short', day: 'numeric' });
      default:
        return date.toLocaleDateString();
    }
  };

  const CustomTooltip = ({ active, payload, label }: any) => {
    if (active && payload && payload.length) {
      return (
        <div className="bg-white p-4 border border-gray-200 rounded-lg shadow-lg">
          <p className="font-medium text-gray-900">{`Fecha: ${label}`}</p>
          {payload.map((entry: any, index: number) => (
            <p key={index} className="text-sm" style={{ color: entry.color }}>
              {`${entry.name}: ${entry.value}${entry.dataKey === 'volume' ? '' : entry.dataKey === 'sentiment' ? '' : ''}`}
            </p>
          ))}
        </div>
      );
    }
    return null;
  };

  if (loading) {
    return (
      <div className="h-96 flex items-center justify-center">
        <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-primary-600"></div>
      </div>
    );
  }

  return (
    <div className="space-y-4">
      {/* Chart */}
      <ResponsiveContainer width="100%" height={350}>
        <LineChart data={data} margin={{ top: 5, right: 30, left: 20, bottom: 5 }}>
          <CartesianGrid strokeDasharray="3 3" stroke="#f0f0f0" />
          <XAxis 
            dataKey="timeLabel" 
            tick={{ fontSize: 12 }}
            stroke="#666"
          />
          <YAxis 
            yAxisId="sentiment"
            domain={[-1, 1]}
            tick={{ fontSize: 12 }}
            stroke="#666"
            label={{ value: 'Sentimiento', angle: -90, position: 'insideLeft' }}
          />
          <YAxis 
            yAxisId="satisfaction"
            orientation="right"
            domain={[1, 10]}
            tick={{ fontSize: 12 }}
            stroke="#666"
            label={{ value: 'Satisfacción', angle: 90, position: 'insideRight' }}
          />
          <Tooltip content={<CustomTooltip />} />
          <Legend />
          
          {/* Líneas de referencia */}
          <ReferenceLine y={0} stroke="#666" strokeDasharray="2 2" />
          <ReferenceLine y={5} yAxisId="satisfaction" stroke="#ccc" strokeDasharray="1 1" />
          
          {/* Líneas del gráfico */}
          <Line
            yAxisId="sentiment"
            type="monotone"
            dataKey="sentiment"
            stroke="#3b82f6"
            strokeWidth={2}
            dot={{ r: 4, fill: '#3b82f6' }}
            activeDot={{ r: 6 }}
            name="Sentimiento"
          />
          <Line
            yAxisId="satisfaction"
            type="monotone"
            dataKey="satisfaction"
            stroke="#10b981"
            strokeWidth={2}
            dot={{ r: 4, fill: '#10b981' }}
            activeDot={{ r: 6 }}
            name="Satisfacción"
          />
        </LineChart>
      </ResponsiveContainer>

      {/* Stats Cards */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-4 mt-6">
        <div className="bg-blue-50 border border-blue-200 rounded-lg p-4">
          <div className="flex items-center justify-between">
            <div>
              <p className="text-sm text-blue-600 font-medium">Sentimiento Promedio</p>
              <p className="text-2xl font-bold text-blue-700">
                {data.length > 0 ? 
                  (data.reduce((sum, item) => sum + item.sentiment, 0) / data.length).toFixed(2) 
                  : '0.00'
                }
              </p>
            </div>
            <div className="w-10 h-10 bg-blue-100 rounded-full flex items-center justify-center">
              <span className="text-xl">
                {data.length > 0 && (data.reduce((sum, item) => sum + item.sentiment, 0) / data.length) > 0.2 ? '😊' : 
                 data.length > 0 && (data.reduce((sum, item) => sum + item.sentiment, 0) / data.length) < -0.2 ? '😞' : '😐'}
              </span>
            </div>
          </div>
        </div>

        <div className="bg-green-50 border border-green-200 rounded-lg p-4">
          <div className="flex items-center justify-between">
            <div>
              <p className="text-sm text-green-600 font-medium">Satisfacción Promedio</p>
              <p className="text-2xl font-bold text-green-700">
                {data.length > 0 ? 
                  (data.reduce((sum, item) => sum + item.satisfaction, 0) / data.length).toFixed(1) 
                  : '0.0'
                }/10
              </p>
            </div>
            <div className="w-10 h-10 bg-green-100 rounded-full flex items-center justify-center">
              <span className="text-xl">⭐</span>
            </div>
          </div>
        </div>

        <div className="bg-purple-50 border border-purple-200 rounded-lg p-4">
          <div className="flex items-center justify-between">
            <div>
              <p className="text-sm text-purple-600 font-medium">Total de Feedback</p>
              <p className="text-2xl font-bold text-purple-700">
                {data.reduce((sum, item) => sum + item.volume, 0)}
              </p>
            </div>
            <div className="w-10 h-10 bg-purple-100 rounded-full flex items-center justify-center">
              <span className="text-xl">💬</span>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};

export default SentimentChart;