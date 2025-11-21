import React, { useState, useRef, useCallback } from 'react'
import { ValveCVAPI } from '../lib/supabase'
import { Card, CardContent, CardHeader, CardTitle } from '../components/ui/card'
import { Button } from '../components/ui/button'
import { Alert, AlertDescription } from '../components/ui/alert'
import { Progress } from '../components/ui/progress'
import { Tabs, TabsContent, TabsList, TabsTrigger } from '../components/ui/tabs'
import { Badge } from '../components/ui/badge'
import { Camera, Upload, Brain, Search, AlertTriangle, CheckCircle } from 'lucide-react'

interface AnalysisResult {
  valveType: {
    name: string
    confidence: number
  }
  defects: {
    hasDefects: boolean
    defects: Array<{
      type: string
      severity: string
      description: string
      confidence: number
    }>
    overallCondition: string
  }
  characteristics: {
    material: string
    color: string
    measurements: {
      diameter: number
      length: number
      weight: number
    }
    accuracy: number
  }
  confidence: number
  processingTime: number
  timestamp: string
}

export default function ValveCVSystem() {
  const [isAnalyzing, setIsAnalyzing] = useState(false)
  const [analysisResult, setAnalysisResult] = useState<AnalysisResult | null>(null)
  const [error, setError] = useState<string | null>(null)
  const [cameraActive, setCameraActive] = useState(false)
  const [isModelLoading, setIsModelLoading] = useState(false)
  const [progress, setProgress] = useState(0)
  const [capturedImage, setCapturedImage] = useState<string | null>(null)
  const webcamRef = useRef<HTMLInputElement>(null)
  const fileInputRef = useRef<HTMLInputElement>(null)

  // Cargar modelo TensorFlow.js
  const loadModel = useCallback(async () => {
    setIsModelLoading(true)
    setProgress(0)
    
    try {
      // Simular carga de modelo
      for (let i = 0; i <= 100; i += 10) {
        setProgress(i)
        await new Promise(resolve => setTimeout(resolve, 100))
      }
      
      // En una implementación real, cargaríamos el modelo desde Supabase Storage
      // const model = await tf.loadLayersModel('/models/valve-classification/model.json')
      
      console.log('Modelo cargado exitosamente')
    } catch (err) {
      setError('Error al cargar el modelo: ' + err.message)
    } finally {
      setIsModelLoading(false)
    }
  }, [])

  // Simular captura de imagen (en producción se usaría la API getUserMedia)
  const captureImage = useCallback(async () => {
    setCameraActive(true)
    // Simular captura usando una imagen de ejemplo o pidiendo al usuario tomar foto
    const simulatedImageData = "data:image/jpeg;base64,/9j/4AAQSkZJRgABAQAAAQABAAD/2wBDAAYEBQYFBAYGBQYHBwYIChAKCgkJChQODwwQFxQYGBcUFhYaHSUfGhsjHBYWICwgIyYnKSopGR8tMC0oMCUoKSj/2wBDAQcHBwoIChMKChMoGhYaKCgoKCgoKCgoKCgoKCgoKCgoKCgoKCgoKCgoKCgoKCgoKCgoKCgoKCgoKCgoKCgoKCj/wAARCAABAAEDASIAAhEBAxEB/8QAFQABAQAAAAAAAAAAAAAAAAAAAAv/xAAUEAEAAAAAAAAAAAAAAAAAAAAA/8QAFQEBAQAAAAAAAAAAAAAAAAAAAAX/xAAUEQEAAAAAAAAAAAAAAAAAAAAA/9oADAMBAAIRAxEAPwCdABmX/9k="
    setCapturedImage(simulatedImageData)
    analyzeImage(simulatedImageData)
  }, [])

  // Subir imagen desde archivo
  const handleFileUpload = (event: React.ChangeEvent<HTMLInputElement>) => {
    const file = event.target.files?.[0]
    if (file) {
      const reader = new FileReader()
      reader.onload = (e) => {
        const imageData = e.target?.result as string
        setCapturedImage(imageData)
        analyzeImage(imageData)
      }
      reader.readAsDataURL(file)
    }
  }

  // Analizar imagen con Computer Vision
  const analyzeImage = async (imageData: string) => {
    setIsAnalyzing(true)
    setError(null)
    
    try {
      const result = await ValveCVAPI.analyzeImage(imageData)
      
      if (result.success) {
        setAnalysisResult(result.data)
      } else {
        setError(result.error?.message || 'Error en el análisis')
      }
    } catch (err) {
      setError('Error al procesar la imagen: ' + err.message)
    } finally {
      setIsAnalyzing(false)
    }
  }

  // Análisis en tiempo real simulado
  const startRealtimeAnalysis = async () => {
    setCameraActive(true)
    
    const captureAndAnalyze = async () => {
      if (!cameraActive) return
      
      // Simular captura de frame
      const simulatedImageData = "data:image/jpeg;base64,/9j/4AAQSkZJRgABAQAAAQABAAD/2wBDAAYEBQYFBAYGBQYHBwYIChAKCgkJChQODwwQFxQYGBcUFhYaHSUfGhsjHBYWICwgIyYnKSopGR8tMC0oMCUoKSj/2wBDAQcHBwoIChMKChMoGhYaKCgoKCgoKCgoKCgoKCgoKCgoKCgoKCgoKCgoKCgoKCgoKCgoKCgoKCgoKCgoKCgoKCj/wAARCAABAAEDASIAAhEBAxEB/8QAFQABAQAAAAAAAAAAAAAAAAAAAAv/xAAUEAEAAAAAAAAAAAAAAAAAAAAA/8QAFQEBAQAAAAAAAAAAAAAAAAAAAAX/xAAUEQEAAAAAAAAAAAAAAAAAAAAA/9oADAMBAAIRAxEAPwCdABmX/9k="
      
      try {
        const streamData = {
          frames: [
            { index: 0, timestamp: Date.now(), imageData: simulatedImageData }
          ]
        }
        
        const result = await ValveCVAPI.realtimeAnalysis(streamData, 'webcam-001')
        if (result.success) {
          console.log('Análisis en tiempo real:', result.data)
        }
      } catch (err) {
        console.error('Error en análisis en tiempo real:', err)
      }
      
      // Continuar capturando cada 2 segundos
      setTimeout(captureAndAnalyze, 2000)
    }
    
    captureAndAnalyze()
  }

  const stopRealtimeAnalysis = () => {
    setCameraActive(false)
  }

  return (
    <div className="container mx-auto p-6 max-w-7xl">
      <div className="mb-8">
        <h1 className="text-4xl font-bold mb-4 bg-gradient-to-r from-blue-600 to-purple-600 bg-clip-text text-transparent">
          Sistema Computer Vision - Válvulas Industriales
        </h1>
        <p className="text-gray-600 text-lg">
          Reconocimiento automático y análisis de defectos en válvulas usando Machine Learning
        </p>
      </div>

      {/* Estado de carga del modelo */}
      {isModelLoading && (
        <Card className="mb-6">
          <CardContent className="pt-6">
            <div className="space-y-4">
              <div className="flex items-center gap-3">
                <Brain className="h-6 w-6 animate-spin" />
                <span className="font-semibold">Cargando modelo de Machine Learning...</span>
              </div>
              <Progress value={progress} className="w-full" />
              <p className="text-sm text-gray-600">{progress}% completado</p>
            </div>
          </CardContent>
        </Card>
      )}

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        {/* Panel de captura y análisis */}
        <div className="lg:col-span-2 space-y-6">
          <Card>
            <CardHeader>
              <CardTitle className="flex items-center gap-2">
                <Camera className="h-5 w-5" />
                Captura de Imagen
              </CardTitle>
            </CardHeader>
            <CardContent>
              <Tabs defaultValue="camera" className="w-full">
                <TabsList className="grid w-full grid-cols-2">
                  <TabsTrigger value="camera">Cámara</TabsTrigger>
                  <TabsTrigger value="upload">Subir Archivo</TabsTrigger>
                </TabsList>
                
                <TabsContent value="camera" className="space-y-4">
                  <div className="relative">
                    {capturedImage ? (
                      <img 
                        src={capturedImage} 
                        alt="Captured" 
                        className="w-full h-64 object-cover rounded-lg border"
                      />
                    ) : (
                      <div className="w-full h-64 bg-gray-200 rounded-lg border flex items-center justify-center">
                        <div className="text-center">
                          <Camera className="h-12 w-12 mx-auto mb-2 text-gray-400" />
                          <p className="text-gray-500">Haz clic en "Capturar y Analizar" para tomar una foto</p>
                        </div>
                      </div>
                    )}
                    {!cameraActive && !capturedImage && (
                      <div className="absolute inset-0 bg-gray-900 bg-opacity-50 flex items-center justify-center rounded-lg">
                        <Camera className="h-12 w-12 text-white" />
                      </div>
                    )}
                  </div>
                  
                  <div className="flex gap-2">
                    <Button 
                      onClick={captureImage} 
                      disabled={isAnalyzing}
                      className="flex-1"
                    >
                      {isAnalyzing ? 'Analizando...' : 'Capturar y Analizar'}
                    </Button>
                    
                    {!cameraActive ? (
                      <Button 
                        onClick={startRealtimeAnalysis}
                        variant="outline"
                      >
                        Iniciar Análisis en Tiempo Real
                      </Button>
                    ) : (
                      <Button 
                        onClick={stopRealtimeAnalysis}
                        variant="outline"
                      >
                        Detener
                      </Button>
                    )}
                  </div>
                </TabsContent>
                
                <TabsContent value="upload" className="space-y-4">
                  <div 
                    className="border-2 border-dashed border-gray-300 rounded-lg p-8 text-center hover:border-gray-400 transition-colors cursor-pointer"
                    onClick={() => fileInputRef.current?.click()}
                  >
                    <Upload className="h-12 w-12 mx-auto mb-4 text-gray-400" />
                    <p className="text-gray-600 mb-2">Haz clic para subir una imagen</p>
                    <p className="text-sm text-gray-500">PNG, JPG, JPEG hasta 10MB</p>
                  </div>
                  
                  <input
                    ref={fileInputRef}
                    type="file"
                    accept="image/*"
                    onChange={handleFileUpload}
                    className="hidden"
                  />
                </TabsContent>
              </Tabs>
            </CardContent>
          </Card>

          {/* Resultados del análisis */}
          {analysisResult && (
            <Card>
              <CardHeader>
                <CardTitle className="flex items-center gap-2">
                  <CheckCircle className="h-5 w-5 text-green-600" />
                  Resultados del Análisis
                </CardTitle>
              </CardHeader>
              <CardContent className="space-y-6">
                {/* Tipo de válvula detectado */}
                <div>
                  <h3 className="font-semibold text-lg mb-2">Tipo de Válvula Detectado</h3>
                  <div className="flex items-center justify-between">
                    <span className="text-xl">{analysisResult.valveType.name}</span>
                    <Badge variant={analysisResult.valveType.confidence > 0.8 ? "default" : "secondary"}>
                      {(analysisResult.valveType.confidence * 100).toFixed(1)}% confianza
                    </Badge>
                  </div>
                  <Progress value={analysisResult.valveType.confidence * 100} className="mt-2" />
                </div>

                {/* Características detectadas */}
                <div>
                  <h3 className="font-semibold text-lg mb-2">Características Físicas</h3>
                  <div className="grid grid-cols-2 gap-4">
                    <div>
                      <p className="text-sm text-gray-600">Material</p>
                      <p className="font-semibold capitalize">{analysisResult.characteristics.material}</p>
                    </div>
                    <div>
                      <p className="text-sm text-gray-600">Color</p>
                      <p className="font-semibold capitalize">{analysisResult.characteristics.color}</p>
                    </div>
                    <div>
                      <p className="text-sm text-gray-600">Diámetro</p>
                      <p className="font-semibold">{analysisResult.characteristics.measurements.diameter.toFixed(1)} mm</p>
                    </div>
                    <div>
                      <p className="text-sm text-gray-600">Longitud</p>
                      <p className="font-semibold">{analysisResult.characteristics.measurements.length.toFixed(1)} mm</p>
                    </div>
                  </div>
                </div>

                {/* Análisis de defectos */}
                <div>
                  <h3 className="font-semibold text-lg mb-2 flex items-center gap-2">
                    <AlertTriangle className="h-4 w-4" />
                    Análisis de Defectos
                  </h3>
                  
                  {analysisResult.defects.hasDefects ? (
                    <div className="space-y-3">
                      {analysisResult.defects.defects.map((defect, index) => (
                        <Alert key={index} variant="destructive">
                          <AlertTriangle className="h-4 w-4" />
                          <AlertDescription>
                            <strong>{defect.type}</strong> ({defect.severity}) - {defect.description}
                            <br />
                            <small>Confianza: {(defect.confidence * 100).toFixed(1)}%</small>
                          </AlertDescription>
                        </Alert>
                      ))}
                    </div>
                  ) : (
                    <div className="flex items-center gap-2 text-green-600">
                      <CheckCircle className="h-4 w-4" />
                      <span>No se detectaron defectos significativos</span>
                    </div>
                  )}
                </div>

                {/* Métricas de rendimiento */}
                <div className="bg-gray-50 p-4 rounded-lg">
                  <h3 className="font-semibold mb-2">Métricas de Análisis</h3>
                  <div className="grid grid-cols-2 gap-4 text-sm">
                    <div>
                      <p className="text-gray-600">Tiempo de procesamiento</p>
                      <p className="font-semibold">{analysisResult.processingTime} ms</p>
                    </div>
                    <div>
                      <p className="text-gray-600">Precisión general</p>
                      <p className="font-semibold">{(analysisResult.confidence * 100).toFixed(1)}%</p>
                    </div>
                  </div>
                </div>
              </CardContent>
            </Card>
          )}
        </div>

        {/* Panel lateral */}
        <div className="space-y-6">
          {/* Control de modelo */}
          <Card>
            <CardHeader>
              <CardTitle className="flex items-center gap-2">
                <Brain className="h-5 w-5" />
                Control de Modelo
              </CardTitle>
            </CardHeader>
            <CardContent className="space-y-4">
              <Button 
                onClick={loadModel} 
                disabled={isModelLoading}
                className="w-full"
              >
                {isModelLoading ? 'Cargando...' : 'Cargar Modelo ML'}
              </Button>
              
              <div className="space-y-2">
                <h4 className="font-semibold">Tipos de Válvulas Soportadas:</h4>
                <ul className="text-sm space-y-1 text-gray-600">
                  <li>• Válvula de Bola</li>
                  <li>• Válvula de Compuerta</li>
                  <li>• Válvula de Globo</li>
                  <li>• Válvula de Mariposa</li>
                  <li>• Válvula de Diafragma</li>
                  <li>• Válvula de Check</li>
                  <li>• Válvula de Seguridad</li>
                  <li>• Válvula Solenoide</li>
                </ul>
              </div>
            </CardContent>
          </Card>

          {/* Historial de análisis */}
          <Card>
            <CardHeader>
              <CardTitle className="flex items-center gap-2">
                <Search className="h-5 w-5" />
                Historial
              </CardTitle>
            </CardHeader>
            <CardContent>
              <p className="text-sm text-gray-600 mb-4">
                Los análisis recientes aparecerán aquí
              </p>
              {analysisResult && (
                <div className="border rounded-lg p-3 text-sm">
                  <div className="flex justify-between items-center">
                    <span className="font-semibold">{analysisResult.valveType.name}</span>
                    <Badge variant="outline">
                      {new Date(analysisResult.timestamp).toLocaleTimeString()}
                    </Badge>
                  </div>
                  <div className="text-xs text-gray-500 mt-1">
                    Confianza: {(analysisResult.confidence * 100).toFixed(1)}%
                  </div>
                </div>
              )}
            </CardContent>
          </Card>
        </div>
      </div>

      {/* Errores */}
      {error && (
        <Alert variant="destructive" className="mt-6">
          <AlertTriangle className="h-4 w-4" />
          <AlertDescription>{error}</AlertDescription>
        </Alert>
      )}
    </div>
  )
}