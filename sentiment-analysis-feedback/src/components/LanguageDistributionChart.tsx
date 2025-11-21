import React from 'react';
import { BarChart, Bar, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer, Cell } from 'recharts';

interface LanguageData {
  language: string;
  count: number;
  percentage: number;
  sentiment: number;
}

interface LanguageDistributionChartProps {
  data: LanguageData[];
}

const LanguageDistributionChart: React.FC<LanguageDistributionChartProps> = ({ data }) => {
  const LANGUAGE_NAMES = {
    'es': 'Español',
    'en': 'English', 
    'fr': 'Français',
    'de': 'Deutsch',
    'it': 'Italiano',
    'pt': 'Português'
  };

  const getLanguageFlag = (code: string): string => {
    const flags = {
      'es': '🇪🇸',
      'en': '🇺🇸',
      'fr': '🇫🇷', 
      'de': '🇩🇪',
      'it': '🇮🇹',
      'pt': '🇵🇹'
    };
    return flags[code] || '🌐';
  };

  const getLanguageName = (code: string): string => {
    return LANGUAGE_NAMES[code] || code.toUpperCase();
  };

  const getSentimentColor = (sentiment: number): string => {
    if (sentiment > 0.2) return '#10b981'; // green
    if (sentiment < -0.2) return '#ef4444'; // red
    return '#6b7280'; // gray
  };

  const CustomTooltip = ({ active, payload, label }: any) => {
    if (active && payload && payload.length) {
      const data = payload[0].payload;
      return (
        <div className="bg-white p-4 border border-gray-200 rounded-lg shadow-lg">
          <div className="flex items-center gap-2 mb-2">
            <span className="text-lg">{getLanguageFlag(label)}</span>
            <p className="font-medium">{getLanguageName(label)}</p>
          </div>
          <div className="space-y-1 text-sm">
            <p><span className="font-medium">Mensajes:</span> {data.count}</p>
            <p><span className="font-medium">Porcentaje:</span> {data.percentage}%</p>
            <div className="flex items-center gap-2">
              <span className="font-medium">Sentimiento:</span>
              <span className={`px-2 py-1 rounded text-white text-xs ${
                data.sentiment > 0.2 ? 'bg-green-500' : 
                data.sentiment < -0.2 ? 'bg-red-500' : 'bg-gray-500'
              }`}>
                {data.sentiment > 0 ? '+' : ''}{data.sentiment.toFixed(2)}
              </span>
            </div>
          </div>
        </div>
      );
    }
    return null;
  };

  // Ordenar datos por cantidad de mensajes
  const sortedData = [...data].sort((a, b) => b.count - a.count);

  return (
    <div className="space-y-4">
      {/* Bar Chart */}
      <ResponsiveContainer width="100%" height={300}>
        <BarChart data={sortedData} margin={{ top: 20, right: 30, left: 20, bottom: 5 }}>
          <CartesianGrid strokeDasharray="3 3" stroke="#f0f0f0" />
          <XAxis 
            dataKey="language" 
            tick={{ fontSize: 12 }}
            stroke="#666"
            tickFormatter={(value) => getLanguageFlag(value)}
          />
          <YAxis 
            tick={{ fontSize: 12 }}
            stroke="#666"
            label={{ value: 'Cantidad', angle: -90, position: 'insideLeft' }}
          />
          <Tooltip content={<CustomTooltip />} />
          <Bar dataKey="count" radius={[4, 4, 0, 0]}>
            {sortedData.map((entry, index) => (
              <Cell 
                key={`cell-${index}`} 
                fill={getSentimentColor(entry.sentiment)} 
                opacity={0.8}
              />
            ))}
          </Bar>
        </BarChart>
      </ResponsiveContainer>

      {/* Language Cards */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
        {sortedData.map((language) => (
          <div 
            key={language.language}
            className="border border-gray-200 rounded-lg p-4 hover:shadow-md transition-shadow"
          >
            <div className="flex items-center justify-between mb-3">
              <div className="flex items-center gap-3">
                <span className="text-2xl">{getLanguageFlag(language.language)}</span>
                <div>
                  <h4 className="font-medium text-gray-900">
                    {getLanguageName(language.language)}
                  </h4>
                  <p className="text-sm text-gray-500">{language.language.toUpperCase()}</p>
                </div>
              </div>
              <div className="text-right">
                <p className="text-2xl font-bold text-gray-900">{language.count}</p>
                <p className="text-sm text-gray-600">{language.percentage}%</p>
              </div>
            </div>

            {/* Sentiment Indicator */}
            <div className="flex items-center justify-between">
              <span className="text-sm text-gray-600">Sentimiento promedio:</span>
              <div className="flex items-center gap-2">
                <div 
                  className="w-3 h-3 rounded-full"
                  style={{ backgroundColor: getSentimentColor(language.sentiment) }}
                ></div>
                <span className="font-medium">{language.sentiment > 0 ? '+' : ''}{language.sentiment.toFixed(2)}</span>
              </div>
            </div>

            {/* Progress Bar */}
            <div className="mt-2">
              <div className="w-full bg-gray-200 rounded-full h-2">
                <div 
                  className="h-2 rounded-full transition-all duration-300"
                  style={{ 
                    width: `${language.percentage}%`,
                    backgroundColor: getSentimentColor(language.sentiment)
                  }}
                ></div>
              </div>
            </div>

            {/* Sentiment Label */}
            <div className="mt-2">
              {language.sentiment > 0.2 ? (
                <span className="inline-flex items-center px-2 py-1 rounded-full text-xs font-medium bg-green-100 text-green-800">
                  😊 Positivo
                </span>
              ) : language.sentiment < -0.2 ? (
                <span className="inline-flex items-center px-2 py-1 rounded-full text-xs font-medium bg-red-100 text-red-800">
                  😞 Negativo
                </span>
              ) : (
                <span className="inline-flex items-center px-2 py-1 rounded-full text-xs font-medium bg-gray-100 text-gray-800">
                  😐 Neutral
                </span>
              )}
            </div>
          </div>
        ))}
      </div>

      {/* Summary Statistics */}
      <div className="bg-gray-50 rounded-lg p-4">
        <h4 className="font-medium text-gray-900 mb-3">Resumen por Idiomas</h4>
        
        <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
          <div className="text-center">
            <p className="text-xs text-gray-500">Total Idiomas</p>
            <p className="text-2xl font-bold text-gray-900">{data.length}</p>
          </div>
          
          <div className="text-center">
            <p className="text-xs text-gray-500">Idioma Dominante</p>
            <p className="font-medium flex items-center justify-center gap-1">
              <span>{getLanguageFlag(sortedData[0]?.language)}</span>
              <span>{getLanguageName(sortedData[0]?.language)}</span>
            </p>
            <p className="text-sm text-gray-600">{sortedData[0]?.percentage}%</p>
          </div>
          
          <div className="text-center">
            <p className="text-xs text-gray-500">Sentimiento Promedio</p>
            <p className="font-medium">
              {(data.reduce((sum, item) => sum + item.sentiment, 0) / data.length).toFixed(2)}
            </p>
            <p className="text-sm text-gray-600">
              {data.reduce((sum, item) => sum + item.sentiment, 0) / data.length > 0 ? '😊 Positivo' : 
               data.reduce((sum, item) => sum + item.sentiment, 0) / data.length < 0 ? '😞 Negativo' : '😐 Neutral'}
            </p>
          </div>
          
          <div className="text-center">
            <p className="text-xs text-gray-500">Total Mensajes</p>
            <p className="text-2xl font-bold text-gray-900">
              {data.reduce((sum, item) => sum + item.count, 0)}
            </p>
          </div>
        </div>
      </div>
    </div>
  );
};

export default LanguageDistributionChart;