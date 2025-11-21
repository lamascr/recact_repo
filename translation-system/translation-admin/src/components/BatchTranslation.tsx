import { useState } from 'react';
import { Button } from '@/components/ui/button';
import { Textarea } from '@/components/ui/textarea';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { AlertCircle, CheckCircle, Upload, Download, Languages } from 'lucide-react';
import { Alert, AlertDescription } from '@/components/ui/alert';

interface BatchResult {
  index: number;
  originalText: string;
  translatedText?: string;
  error?: string;
  success: boolean;
}

const SUPABASE_URL = 'https://acrbnuaggpldadqbrlzm.supabase.co';
const SUPABASE_ANON_KEY = 'eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6ImFjcmJudWFnZ3BsZGFkcWJybHptIiwicm9sZSI6ImFub24iLCJpYXQiOjE3NjIxMDg2MzYsImV4cCI6MjA3NzY4NDYzNn0.-M1LUOAiDw-w52-PPewO1Mwd95Jgx0w3QVMNLAv__L4';

function BatchTranslation() {
  const [texts, setTexts] = useState<string>('');
  const [sourceLang, setSourceLang] = useState<string>('es');
  const [targetLang, setTargetLang] = useState<string>('en');
  const [provider, setProvider] = useState<string>('google');
  const [results, setResults] = useState<BatchResult[]>([]);
  const [translating, setTranslating] = useState(false);
  const [error, setError] = useState('');
  const [success, setSuccess] = useState('');

  const languages = [
    { code: 'es', name: 'Español' },
    { code: 'en', name: 'Inglés' },
    { code: 'fr', name: 'Francés' },
    { code: 'de', name: 'Alemán' },
    { code: 'it', name: 'Italiano' },
    { code: 'pt', name: 'Portugués' },
    { code: 'ja', name: 'Japonés' },
    { code: 'zh', name: 'Chino' },
    { code: 'ko', name: 'Coreano' },
    { code: 'ar', name: 'Árabe' },
    { code: 'ru', name: 'Ruso' },
  ];

  const parseTexts = (input: string): string[] => {
    return input
      .split('\n')
      .map(line => line.trim())
      .filter(line => line.length > 0)
      .slice(0, 100); // Límite de 100 textos
  };

  const handleFileUpload = (event: React.ChangeEvent<HTMLInputElement>) => {
    const file = event.target.files?.[0];
    if (file && file.type === 'text/plain') {
      const reader = new FileReader();
      reader.onload = (e) => {
        const content = e.target?.result as string;
        setTexts(content);
      };
      reader.readAsText(file);
    } else {
      setError('Por favor selecciona un archivo de texto válido (.txt)');
    }
  };

  const translateBatch = async () => {
    const textArray = parseTexts(texts);
    
    if (textArray.length === 0) {
      setError('Por favor ingresa al menos un texto para traducir');
      return;
    }

    if (textArray.length > 100) {
      setError('El límite es de 100 textos por lote');
      return;
    }

    setTranslating(true);
    setError('');
    setSuccess('');
    setResults([]);

    try {
      const response = await fetch(`${SUPABASE_URL}/functions/v1/translation-analysis`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'Authorization': `Bearer ${SUPABASE_ANON_KEY}`
        },
        body: JSON.stringify({
          action: 'batch_translate',
          texts: textArray,
          sourceLang,
          targetLang,
          provider,
          useCache: true
        })
      });

      if (!response.ok) {
        throw new Error('Error en la traducción en lote');
      }

      const data = await response.json();
      
      if (data.success) {
        const batchResults: BatchResult[] = data.data.results;
        setResults(batchResults);
        
        const successful = batchResults.filter(r => r.success).length;
        const failed = batchResults.filter(r => !r.success).length;
        
        setSuccess(`Traducción completada: ${successful} exitosas, ${failed} fallidas`);
      } else {
        setError('Error en la traducción en lote');
      }
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Error desconocido');
    } finally {
      setTranslating(false);
    }
  };

  const downloadResults = () => {
    if (results.length === 0) return;

    const csvContent = [
      ['Índice', 'Texto Original', 'Traducción', 'Estado'].join(','),
      ...results.map(result => [
        result.index,
        `"${result.originalText.replace(/"/g, '""')}"`,
        `"${(result.translatedText || result.error || '').replace(/"/g, '""')}"`,
        result.success ? 'Éxito' : 'Error'
      ].join(','))
    ].join('\n');

    const blob = new Blob([csvContent], { type: 'text/csv' });
    const url = window.URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `traducciones_${new Date().toISOString().split('T')[0]}.csv`;
    a.click();
    window.URL.revokeObjectURL(url);
  };

  const clearResults = () => {
    setResults([]);
    setError('');
    setSuccess('');
  };

  const successfulCount = results.filter(r => r.success).length;
  const failedCount = results.filter(r => !r.success).length;

  return (
    <div className="space-y-6">
      <div className="flex justify-between items-center">
        <div>
          <h3 className="text-lg font-medium">Traducción en Lote</h3>
          <p className="text-sm text-gray-500">
            Traduce múltiples textos de forma simultánea
          </p>
        </div>
        {results.length > 0 && (
          <div className="flex space-x-2">
            <Button onClick={downloadResults} variant="outline" size="sm">
              <Download className="h-4 w-4 mr-2" />
              Descargar CSV
            </Button>
            <Button onClick={clearResults} variant="outline" size="sm">
              Limpiar Resultados
            </Button>
          </div>
        )}
      </div>

      {error && (
        <Alert variant="destructive">
          <AlertCircle className="h-4 w-4" />
          <AlertDescription>{error}</AlertDescription>
        </Alert>
      )}

      {success && (
        <Alert className="border-green-200 bg-green-50">
          <CheckCircle className="h-4 w-4 text-green-600" />
          <AlertDescription className="text-green-800">{success}</AlertDescription>
        </Alert>
      )}

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        <div className="lg:col-span-2">
          <Card>
            <CardHeader>
              <CardTitle>Textos a Traducir</CardTitle>
            </CardHeader>
            <CardContent className="space-y-4">
              <div>
                <label className="text-sm font-medium">Textos (uno por línea)</label>
                <Textarea
                  value={texts}
                  onChange={(e) => setTexts(e.target.value)}
                  placeholder="Ingresa los textos a traducir, uno por línea..."
                  rows={10}
                  className="mt-2"
                />
                <p className="text-xs text-gray-500 mt-1">
                  {parseTexts(texts).length} textos detectados (máximo 100)
                </p>
              </div>

              <div>
                <label className="text-sm font-medium">Subir archivo de texto</label>
                <input
                  type="file"
                  accept=".txt"
                  onChange={handleFileUpload}
                  className="mt-2 block w-full text-sm text-gray-500 file:mr-4 file:py-2 file:px-4 file:rounded-full file:border-0 file:text-sm file:font-semibold file:bg-blue-50 file:text-blue-700 hover:file:bg-blue-100"
                />
              </div>

              <div className="grid grid-cols-2 gap-4">
                <div>
                  <label className="text-sm font-medium">Idioma Origen</label>
                  <Select value={sourceLang} onValueChange={setSourceLang}>
                    <SelectTrigger className="mt-2">
                      <SelectValue />
                    </SelectTrigger>
                    <SelectContent>
                      {languages.map((lang) => (
                        <SelectItem key={lang.code} value={lang.code}>
                          {lang.name}
                        </SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                </div>

                <div>
                  <label className="text-sm font-medium">Idioma Destino</label>
                  <Select value={targetLang} onValueChange={setTargetLang}>
                    <SelectTrigger className="mt-2">
                      <SelectValue />
                    </SelectTrigger>
                    <SelectContent>
                      {languages.filter(lang => lang.code !== sourceLang).map((lang) => (
                        <SelectItem key={lang.code} value={lang.code}>
                          {lang.name}
                        </SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                </div>
              </div>

              <div>
                <label className="text-sm font-medium">Proveedor</label>
                <Select value={provider} onValueChange={setProvider}>
                  <SelectTrigger className="mt-2">
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="google">Google Translate</SelectItem>
                    <SelectItem value="deepl">DeepL</SelectItem>
                  </SelectContent>
                </Select>
              </div>

              <Button 
                onClick={translateBatch} 
                disabled={translating || parseTexts(texts).length === 0}
                className="w-full"
              >
                {translating ? (
                  <>
                    <Languages className="h-4 w-4 mr-2 animate-pulse" />
                    Traduciendo...
                  </>
                ) : (
                  <>
                    <Languages className="h-4 w-4 mr-2" />
                    Iniciar Traducción en Lote
                  </>
                )}
              </Button>
            </CardContent>
          </Card>
        </div>

        <div>
          <Card>
            <CardHeader>
              <CardTitle>Resumen</CardTitle>
            </CardHeader>
            <CardContent className="space-y-4">
              <div className="text-center">
                <div className="text-2xl font-bold text-blue-600">
                  {parseTexts(texts).length}
                </div>
                <p className="text-sm text-gray-500">Textos a Traducir</p>
              </div>

              {results.length > 0 && (
                <>
                  <hr />
                  <div className="space-y-3">
                    <div className="flex justify-between items-center">
                      <span className="text-sm">Exitosas</span>
                      <Badge className="bg-green-100 text-green-800">
                        {successfulCount}
                      </Badge>
                    </div>
                    <div className="flex justify-between items-center">
                      <span className="text-sm">Fallidas</span>
                      <Badge className="bg-red-100 text-red-800">
                        {failedCount}
                      </Badge>
                    </div>
                    <div className="flex justify-between items-center">
                      <span className="text-sm font-medium">Total</span>
                      <Badge variant="outline">
                        {results.length}
                      </Badge>
                    </div>
                  </div>
                </>
              )}

              <div className="text-xs text-gray-500 space-y-1">
                <p>• Máximo 100 textos por lote</p>
                <p>• Un texto por línea</p>
                <p>• Cache activado para optimización</p>
                <p>• Descarga resultados en CSV</p>
              </div>
            </CardContent>
          </Card>
        </div>
      </div>

      {results.length > 0 && (
        <Card>
          <CardHeader>
            <CardTitle>Resultados de Traducción</CardTitle>
          </CardHeader>
          <CardContent>
            <div className="space-y-4 max-h-96 overflow-y-auto">
              {results.map((result, index) => (
                <div 
                  key={index} 
                  className={`p-4 border rounded-lg ${
                    result.success ? 'border-green-200 bg-green-50' : 'border-red-200 bg-red-50'
                  }`}
                >
                  <div className="flex justify-between items-start mb-2">
                    <span className="text-sm font-medium">Texto #{result.index + 1}</span>
                    <Badge variant={result.success ? "default" : "destructive"}>
                      {result.success ? 'Éxito' : 'Error'}
                    </Badge>
                  </div>
                  
                  <div className="space-y-2 text-sm">
                    <div>
                      <span className="text-gray-600">Original: </span>
                      <span className="font-medium">{result.originalText}</span>
                    </div>
                    
                    {result.success && result.translatedText && (
                      <div>
                        <span className="text-gray-600">Traducción: </span>
                        <span className="font-medium text-green-700">{result.translatedText}</span>
                      </div>
                    )}
                    
                    {!result.success && result.error && (
                      <div>
                        <span className="text-gray-600">Error: </span>
                        <span className="font-medium text-red-700">{result.error}</span>
                      </div>
                    )}
                  </div>
                </div>
              ))}
            </div>
          </CardContent>
        </Card>
      )}
    </div>
  );
}

export default BatchTranslation;
