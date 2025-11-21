import React, { useState } from 'react';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Textarea } from '@/components/ui/textarea';
import { Badge } from '@/components/ui/badge';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { 
  Send, 
  Brain, 
  Zap, 
  Globe, 
  Clock,
  TrendingUp,
  TrendingDown,
  Minus,
  AlertTriangle,
  CheckCircle,
  Info,
  Loader
} from 'lucide-react';
import { SentimentResult, AnalysisOptions } from '@/types';

interface FeedbackProcessorProps {
  onAnalyze: (text: string, options?: AnalysisOptions) => Promise<SentimentResult>;
}

const FeedbackProcessor: React.FC<FeedbackProcessorProps> = ({ onAnalyze }) => {
  const [text, setText] = useState('');
  const [result, setResult] = useState<SentimentResult | null>(null);
  const [loading, setLoading] = useState(false);
  const [language, setLanguage] = useState('auto');
  const [options, setOptions] = useState<AnalysisOptions>({
    includeKeyPhrases: true,
    includeUrgency: true,
    confidenceThreshold: 0.7
  });

  const [examples] = useState([
    {
      text: 'Me encanta este producto, es exactamente lo que necesitaba. ¡Excelente calidad!',
      language: 'es',
      expected: 'Positivo'
    },
    {
      text: 'El servicio al cliente fue terrible, tardaron demasiado en responder y no resolvieron mi problema.',
      language: 'es',
      expected: 'Negativo'
    },
    {
      text: 'The product is good quality but delivery took too long. Overall satisfied.',
      language: 'en',
      expected: 'Neutral'
    },
    {
      text: 'Ce produit est absolument fantastique! La qualité est exceptionnelle.',
      language: 'fr',
      expected: 'Positivo'
    },
    {
      text: 'Der Service war langsam und unprofessionell. Sehr enttäuscht.',
      language: 'de',
      expected: 'Negativo'
    }
  ]);

  const handleAnalyze = async () => {
    if (!text.trim()) return;

    try {
      setLoading(true);
      setResult(null);
      
      const requestOptions = { ...options };
      if (language !== 'auto') {
        // Agregar language al request
        Object.assign(requestOptions, { language });
      }

      const analysisResult = await onAnalyze(text, requestOptions);
      setResult(analysisResult);
    } catch (error) {
      console.error('Error analyzing text:', error);
      alert('Error al analizar el texto. Por favor intente de nuevo.');
    } finally {
      setLoading(false);
    }
  };

  const handleExampleClick = (exampleText: string, exampleLanguage: string) => {
    setText(exampleText);
    setLanguage(exampleLanguage);
  };

  const getSentimentColor = (sentiment: number) => {
    if (sentiment > 0.2) return 'text-green-600';
    if (sentiment < -0.2) return 'text-red-600';
    return 'text-gray-600';
  };

  const getSentimentIcon = (sentiment: number) => {
    if (sentiment > 0.2) return <TrendingUp className="w-4 h-4 text-green-600" />;
    if (sentiment < -0.2) return <TrendingDown className="w-4 h-4 text-red-600" />;
    return <Minus className="w-4 h-4 text-gray-600" />;
  };

  const getEmotionEmoji = (emotion: string) => {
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

  const getUrgencyColor = (urgency: string) => {
    switch (urgency) {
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

  const getConfidenceColor = (confidence: number) => {
    if (confidence >= 0.8) return 'text-green-600';
    if (confidence >= 0.6) return 'text-yellow-600';
    return 'text-red-600';
  };

  return (
    <div className="space-y-6">
      {/* Header */}
      <Card>
        <CardHeader>
          <CardTitle className="flex items-center gap-2">
            <Brain className="w-5 h-5" />
            Procesador de Feedback en Tiempo Real
          </CardTitle>
          <CardDescription>
            Analiza el sentimiento de cualquier texto usando inteligencia artificial multiidioma
          </CardDescription>
        </CardHeader>
        <CardContent>
          <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
            <div className="flex items-center gap-2">
              <Globe className="w-4 h-4 text-blue-500" />
              <span className="text-sm text-gray-600">Soporte para 6 idiomas</span>
            </div>
            <div className="flex items-center gap-2">
              <Zap className="w-4 h-4 text-yellow-500" />
              <span className="text-sm text-gray-600">Análisis en tiempo real</span>
            </div>
            <div className="flex items-center gap-2">
              <Clock className="w-4 h-4 text-green-500" />
              <span className="text-sm text-gray-600">&lt; 200ms promedio</span>
            </div>
          </div>
        </CardContent>
      </Card>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        {/* Input Panel */}
        <div className="lg:col-span-2 space-y-6">
          <Card>
            <CardHeader>
              <CardTitle>Entrada de Texto</CardTitle>
              <CardDescription>
                Escribe o pega el feedback que deseas analizar
              </CardDescription>
            </CardHeader>
            <CardContent className="space-y-4">
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-2">
                  Texto a analizar
                </label>
                <Textarea
                  value={text}
                  onChange={(e) => setText(e.target.value)}
                  placeholder="Escribe aquí el feedback del usuario..."
                  rows={4}
                  className="resize-none"
                />
                <div className="flex justify-between items-center mt-2">
                  <span className="text-sm text-gray-500">
                    {text.length} caracteres
                  </span>
                  <span className="text-sm text-gray-500">
                    {text.split(/\s+/).filter(word => word.length > 0).length} palabras
                  </span>
                </div>
              </div>

              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-2">
                    Idioma
                  </label>
                  <select
                    value={language}
                    onChange={(e) => setLanguage(e.target.value)}
                    className="w-full px-3 py-2 border border-gray-300 rounded-md"
                  >
                    <option value="auto">Auto-detectar</option>
                    <option value="es">Español</option>
                    <option value="en">English</option>
                    <option value="fr">Français</option>
                    <option value="de">Deutsch</option>
                    <option value="it">Italiano</option>
                    <option value="pt">Português</option>
                  </select>
                </div>

                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-2">
                    Umbral de Confianza
                  </label>
                  <select
                    value={options.confidenceThreshold}
                    onChange={(e) => setOptions(prev => ({ 
                      ...prev, 
                      confidenceThreshold: parseFloat(e.target.value) 
                    }))}
                    className="w-full px-3 py-2 border border-gray-300 rounded-md"
                  >
                    <option value={0.5}>Baja (50%)</option>
                    <option value={0.7}>Media (70%)</option>
                    <option value={0.8}>Alta (80%)</option>
                    <option value={0.9}>Muy Alta (90%)</option>
                  </select>
                </div>
              </div>

              <div className="space-y-2">
                <label className="block text-sm font-medium text-gray-700">
                  Opciones adicionales
                </label>
                <div className="flex flex-wrap gap-4">
                  <label className="flex items-center">
                    <input
                      type="checkbox"
                      checked={options.includeKeyPhrases}
                      onChange={(e) => setOptions(prev => ({ 
                        ...prev, 
                        includeKeyPhrases: e.target.checked 
                      }))}
                      className="mr-2"
                    />
                    <span className="text-sm text-gray-700">Extraer frases clave</span>
                  </label>
                  <label className="flex items-center">
                    <input
                      type="checkbox"
                      checked={options.includeUrgency}
                      onChange={(e) => setOptions(prev => ({ 
                        ...prev, 
                        includeUrgency: e.target.checked 
                      }))}
                      className="mr-2"
                    />
                    <span className="text-sm text-gray-700">Evaluar urgencia</span>
                  </label>
                </div>
              </div>

              <Button 
                onClick={handleAnalyze}
                disabled={!text.trim() || loading}
                className="w-full"
                size="lg"
              >
                {loading ? (
                  <>
                    <Loader className="w-4 h-4 mr-2 animate-spin" />
                    Analizando...
                  </>
                ) : (
                  <>
                    <Send className="w-4 h-4 mr-2" />
                    Analizar Sentimiento
                  </>
                )}
              </Button>
            </CardContent>
          </Card>

          {/* Ejemplos */}
          <Card>
            <CardHeader>
              <CardTitle>Ejemplos de Prueba</CardTitle>
              <CardDescription>
                Prueba el sistema con estos ejemplos predefinidos
              </CardDescription>
            </CardHeader>
            <CardContent>
              <div className="space-y-3">
                {examples.map((example, index) => (
                  <div 
                    key={index}
                    className="p-3 border rounded-lg hover:bg-gray-50 cursor-pointer transition-colors"
                    onClick={() => handleExampleClick(example.text, example.language)}
                  >
                    <div className="flex justify-between items-start mb-2">
                      <div className="flex items-center gap-2">
                        <Badge variant="outline" className="text-xs">
                          {example.language.toUpperCase()}
                        </Badge>
                        <Badge className={
                          example.expected === 'Positivo' ? 'bg-green-100 text-green-800' :
                          example.expected === 'Negativo' ? 'bg-red-100 text-red-800' :
                          'bg-gray-100 text-gray-800'
                        }>
                          {example.expected}
                        </Badge>
                      </div>
                    </div>
                    <p className="text-sm text-gray-700 italic">
                      "{example.text.substring(0, 100)}{example.text.length > 100 ? '...' : ''}"
                    </p>
                  </div>
                ))}
              </div>
            </CardContent>
          </Card>
        </div>

        {/* Results Panel */}
        <div className="space-y-6">
          {result ? (
            <>
              {/* Result Summary */}
              <Card>
                <CardHeader>
                  <CardTitle className="flex items-center gap-2">
                    <CheckCircle className="w-5 h-5 text-green-500" />
                    Resultado del Análisis
                  </CardTitle>
                  <CardDescription>
                    Análisis completado en {result.processedAt}
                  </CardDescription>
                </CardHeader>
                <CardContent className="space-y-4">
                  {/* Sentiment Score */}
                  <div className="text-center p-4 bg-gray-50 rounded-lg">
                    <div className="flex items-center justify-center gap-2 mb-2">
                      {getSentimentIcon(result.sentiment)}
                      <span className="text-sm font-medium text-gray-600">Sentimiento</span>
                    </div>
                    <div className={`text-3xl font-bold ${getSentimentColor(result.sentiment)}`}>
                      {result.sentiment > 0 ? '+' : ''}{result.sentiment}
                    </div>
                    <div className="text-sm text-gray-600 mt-1">
                      {result.sentiment > 0.2 ? 'Positivo' : result.sentiment < -0.2 ? 'Negativo' : 'Neutral'}
                    </div>
                  </div>

                  {/* Key Metrics */}
                  <div className="space-y-3">
                    <div className="flex justify-between items-center">
                      <span className="text-sm text-gray-600">Emoción principal:</span>
                      <div className="flex items-center gap-2">
                        <span className="text-lg">{getEmotionEmoji(result.emotion)}</span>
                        <Badge variant="outline" className="capitalize">
                          {result.emotion}
                        </Badge>
                      </div>
                    </div>

                    <div className="flex justify-between items-center">
                      <span className="text-sm text-gray-600">Satisfacción:</span>
                      <span className="font-medium">{result.satisfaction}/10</span>
                    </div>

                    <div className="flex justify-between items-center">
                      <span className="text-sm text-gray-600">Confianza:</span>
                      <span className={`font-medium ${getConfidenceColor(result.confidence)}`}>
                        {Math.round(result.confidence * 100)}%
                      </span>
                    </div>

                    <div className="flex justify-between items-center">
                      <span className="text-sm text-gray-600">Urgencia:</span>
                      <Badge className={getUrgencyColor(result.urgency)}>
                        {result.urgency}
                      </Badge>
                    </div>

                    <div className="flex justify-between items-center">
                      <span className="text-sm text-gray-600">Idioma:</span>
                      <Badge variant="outline">
                        {result.language.toUpperCase()}
                      </Badge>
                    </div>
                  </div>

                  {/* Confidence Indicator */}
                  <div className="pt-3 border-t">
                    <div className="text-xs text-gray-500 mb-1">Nivel de Confianza</div>
                    <div className="w-full bg-gray-200 rounded-full h-2">
                      <div 
                        className={`h-2 rounded-full transition-all duration-300 ${
                          result.confidence >= 0.8 ? 'bg-green-500' :
                          result.confidence >= 0.6 ? 'bg-yellow-500' :
                          'bg-red-500'
                        }`}
                        style={{ width: `${result.confidence * 100}%` }}
                      ></div>
                    </div>
                  </div>
                </CardContent>
              </Card>

              {/* Key Phrases */}
              {result.keyPhrases.length > 0 && (
                <Card>
                  <CardHeader>
                    <CardTitle className="text-lg">Frases Clave</CardTitle>
                    <CardDescription>
                      Términos y frases más relevantes identificadas
                    </CardDescription>
                  </CardHeader>
                  <CardContent>
                    <div className="flex flex-wrap gap-2">
                      {result.keyPhrases.map((phrase, index) => (
                        <Badge key={index} variant="secondary" className="text-sm">
                          {phrase}
                        </Badge>
                      ))}
                    </div>
                  </CardContent>
                </Card>
              )}

              {/* Technical Details */}
              <Card>
                <CardHeader>
                  <CardTitle className="text-lg">Detalles Técnicos</CardTitle>
                </CardHeader>
                <CardContent>
                  <div className="space-y-2 text-sm">
                    <div className="flex justify-between">
                      <span className="text-gray-600">Modelo utilizado:</span>
                      <span className="font-medium">XLM-RoBERTa</span>
                    </div>
                    <div className="flex justify-between">
                      <span className="text-gray-600">Tiempo de procesamiento:</span>
                      <span className="font-medium">~150ms</span>
                    </div>
                    <div className="flex justify-between">
                      <span className="text-gray-600">Procesado en:</span>
                      <span className="font-medium">
                        {new Date(result.processedAt).toLocaleTimeString()}
                      </span>
                    </div>
                  </div>
                </CardContent>
              </Card>
            </>
          ) : (
            <Card>
              <CardContent className="p-6 text-center">
                <Brain className="w-12 h-12 text-gray-300 mx-auto mb-4" />
                <h3 className="text-lg font-medium text-gray-900 mb-2">
                  Esperando análisis
                </h3>
                <p className="text-gray-600">
                  Escribe un texto y haz clic en "Analizar Sentimiento" para ver los resultados aquí.
                </p>
              </CardContent>
            </Card>
          )}
        </div>
      </div>
    </div>
  );
};

export default FeedbackProcessor;