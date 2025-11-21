import React from 'react';
import { PieChart, Pie, Cell, ResponsiveContainer, Tooltip, Legend } from 'recharts';

interface EmotionData {
  emotion: string;
  count: number;
  percentage: number;
  change: number;
}

interface EmotionDistributionChartProps {
  data: EmotionData[];
}

const EmotionDistributionChart: React.FC<EmotionDistributionChartProps> = ({ data }) => {
  const COLORS = {
    joy: '#fbbf24',
    sadness: '#3b82f6', 
    anger: '#ef4444',
    fear: '#8b5cf6',
    disgust: '#f97316',
    surprise: '#06b6d4',
    neutral: '#6b7280'
  };

  const getEmotionEmoji = (emotion: string): string => {
    const emojis = {
      joy: '😊',
      sadness: '😢',
      anger: '😠',
      fear: '😨',
      disgust: '🤢',
      surprise: '😲',
      neutral: '😐'
    };
    return emojis[emotion] || '❓';
  };

  const getEmotionColor = (emotion: string): string => {
    return COLORS[emotion] || '#6b7280';
  };

  const CustomTooltip = ({ active, payload }: any) => {
    if (active && payload && payload.length) {
      const data = payload[0].payload;
      return (
        <div className="bg-white p-3 border border-gray-200 rounded-lg shadow-lg">
          <p className="font-medium flex items-center gap-2">
            <span className="text-lg">{getEmotionEmoji(data.emotion)}</span>
            <span className="capitalize">{data.emotion}</span>
          </p>
          <p className="text-sm text-gray-600">
            <span className="font-medium">{data.count}</span> casos
          </p>
          <p className="text-sm text-gray-600">
            <span className="font-medium">{data.percentage}%</span> del total
          </p>
          <p className={`text-sm ${data.change > 0 ? 'text-green-600' : data.change < 0 ? 'text-red-600' : 'text-gray-600'}`}>
            Cambio: {data.change > 0 ? '+' : ''}{data.change}%
          </p>
        </div>
      );
    }
    return null;
  };

  const CustomLabel = ({ cx, cy, midAngle, innerRadius, outerRadius, percent }: any) => {
    if (percent < 0.05) return null; // No mostrar etiquetas para segmentos muy pequeños
    
    const RADIAN = Math.PI / 180;
    const radius = innerRadius + (outerRadius - innerRadius) * 0.5;
    const x = cx + radius * Math.cos(-midAngle * RADIAN);
    const y = cy + radius * Math.sin(-midAngle * RADIAN);

    return (
      <text 
        x={x} 
        y={y} 
        fill="white" 
        textAnchor={x > cx ? 'start' : 'end'} 
        dominantBaseline="central"
        fontSize="12"
        fontWeight="bold"
      >
        {`${(percent * 100).toFixed(0)}%`}
      </text>
    );
  };

  return (
    <div className="space-y-4">
      {/* Pie Chart */}
      <ResponsiveContainer width="100%" height={300}>
        <PieChart>
          <Pie
            data={data}
            cx="50%"
            cy="50%"
            labelLine={false}
            label={CustomLabel}
            outerRadius={100}
            fill="#8884d8"
            dataKey="count"
          >
            {data.map((entry, index) => (
              <Cell 
                key={`cell-${index}`} 
                fill={getEmotionColor(entry.emotion)} 
              />
            ))}
          </Pie>
          <Tooltip content={<CustomTooltip />} />
        </PieChart>
      </ResponsiveContainer>

      {/* Legend */}
      <div className="grid grid-cols-2 gap-2">
        {data.map((emotion) => (
          <div 
            key={emotion.emotion} 
            className="flex items-center justify-between p-2 rounded-lg border"
            style={{ 
              borderColor: getEmotionColor(emotion.emotion),
              backgroundColor: `${getEmotionColor(emotion.emotion)}10`
            }}
          >
            <div className="flex items-center gap-2">
              <span className="text-lg">{getEmotionEmoji(emotion.emotion)}</span>
              <span className="text-sm font-medium capitalize">{emotion.emotion}</span>
            </div>
            <div className="flex items-center gap-2">
              <span className="text-sm font-bold">{emotion.percentage}%</span>
              <div 
                className="w-3 h-3 rounded-full"
                style={{ backgroundColor: getEmotionColor(emotion.emotion) }}
              ></div>
            </div>
          </div>
        ))}
      </div>

      {/* Statistics */}
      <div className="bg-gray-50 rounded-lg p-4 space-y-3">
        <h4 className="font-medium text-gray-900">Estadísticas de Emociones</h4>
        
        <div className="grid grid-cols-2 gap-4">
          <div>
            <p className="text-xs text-gray-500">Emoción Dominante</p>
            <p className="font-medium flex items-center gap-2">
              <span>{getEmotionEmoji(data[0]?.emotion)}</span>
              <span className="capitalize">{data[0]?.emotion}</span>
            </p>
            <p className="text-sm text-gray-600">{data[0]?.percentage}%</p>
          </div>
          
          <div>
            <p className="text-xs text-gray-500">Total de Emociones</p>
            <p className="font-medium">{data.reduce((sum, item) => sum + item.count, 0)}</p>
            <p className="text-sm text-gray-600">{data.length} tipos diferentes</p>
          </div>
        </div>

        {/* Positivas vs Negativas */}
        <div className="pt-3 border-t">
          <div className="grid grid-cols-3 gap-4">
            <div className="text-center">
              <p className="text-xs text-green-600">Positivas</p>
              <p className="font-bold text-green-700">
                {data
                  .filter(e => ['joy', 'surprise'].includes(e.emotion))
                  .reduce((sum, e) => sum + e.percentage, 0)
                  .toFixed(1)}%
              </p>
            </div>
            
            <div className="text-center">
              <p className="text-xs text-gray-600">Neutrales</p>
              <p className="font-bold text-gray-700">
                {data
                  .filter(e => e.emotion === 'neutral')
                  .reduce((sum, e) => sum + e.percentage, 0)
                  .toFixed(1)}%
              </p>
            </div>
            
            <div className="text-center">
              <p className="text-xs text-red-600">Negativas</p>
              <p className="font-bold text-red-700">
                {data
                  .filter(e => ['sadness', 'anger', 'fear', 'disgust'].includes(e.emotion))
                  .reduce((sum, e) => sum + e.percentage, 0)
                  .toFixed(1)}%
              </p>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};

export default EmotionDistributionChart;