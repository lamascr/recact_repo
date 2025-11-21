import React, { useState } from 'react'
import { 
  X, 
  Upload, 
  FileText, 
  Globe, 
  Settings, 
  Zap,
  AlertCircle,
  CheckCircle,
  RefreshCw,
  Languages
} from 'lucide-react'
import { useGenerateTranslations } from '../hooks/useDocumentationStats'
import toast from 'react-hot-toast'

interface GenerateTranslationsModalProps {
  onClose: () => void
  selectedLanguages: string[]
}

export function GenerateTranslationsModal({ onClose, selectedLanguages }: GenerateTranslationsModalProps) {
  const [step, setStep] = useState<'source' | 'target' | 'config' | 'processing' | 'complete'>('source')
  const [sourceDoc, setSourceDoc] = useState<File | null>(null)
  const [sourceText, setSourceText] = useState('')
  const [targetLangs, setTargetLangs] = useState<string[]>(selectedLanguages)
  const [docType, setDocType] = useState('documentation')
  const [format, setFormat] = useState('markdown')
  const [autoValidate, setAutoValidate] = useState(true)
  const [useAI, setUseAI] = useState(true)

  const generateTranslations = useGenerateTranslations()

  const handleSourceUpload = (event: React.ChangeEvent<HTMLInputElement>) => {
    const file = event.target.files?.[0]
    if (file) {
      setSourceDoc(file)
      // Leer contenido del archivo
      const reader = new FileReader()
      reader.onload = (e) => {
        setSourceText(e.target?.result as string)
      }
      reader.readAsText(file)
    }
  }

  const handleGenerate = async () => {
    try {
      setStep('processing')
      
      const sourceDocument = {
        title: sourceDoc?.name.replace(/\.[^/.]+$/, '') || 'Documento fuente',
        content: sourceText || 'Contenido de ejemplo',
        type: docType,
        format: format,
        language: 'es', // Asumir español como fuente
        metadata: {
          uploadedAt: new Date().toISOString(),
          originalFilename: sourceDoc?.name || 'manual_input'
        }
      }

      toast.loading('Generando traducciones automáticas...', { id: 'generation' })
      
      const result = await generateTranslations.mutateAsync({
        sourceDoc: sourceDocument,
        targetLanguages: targetLangs,
        docType,
        format
      })

      toast.dismiss('generation')
      toast.success(`Se generaron ${Object.keys(result.translations).length} traducciones exitosamente`)
      setStep('complete')
      
    } catch (error) {
      toast.dismiss('generation')
      toast.error('Error generando traducciones: ' + (error as Error).message)
      setStep('config')
    }
  }

  const isValidSource = sourceDoc || sourceText.trim()
  const canProceed = step === 'source' ? isValidSource : targetLangs.length > 0

  const renderStepIndicator = () => (
    <div className="flex items-center justify-center mb-8">
      {['source', 'target', 'config', 'processing', 'complete'].map((stepName, index) => {
        const stepNames = ['Fuente', 'Idiomas', 'Config', 'Procesando', 'Completo']
        const isActive = step === stepName
        const isCompleted = ['source', 'target', 'config'].indexOf(stepName) < ['source', 'target', 'config'].indexOf(step)
        
        return (
          <React.Fragment key={stepName}>
            <div className={`
              flex items-center justify-center w-8 h-8 rounded-full text-sm font-medium
              ${isActive ? 'bg-blue-600 text-white' : 
                isCompleted ? 'bg-green-600 text-white' : 'bg-gray-200 text-gray-600'}
            `}>
              {isCompleted ? <CheckCircle className="h-4 w-4" /> : index + 1}
            </div>
            <div className="text-xs text-gray-500 mt-1 text-center">
              {stepNames[index]}
            </div>
            {index < 4 && (
              <div className={`flex-1 h-0.5 mx-2 ${isCompleted ? 'bg-green-600' : 'bg-gray-200'}`} />
            )}
          </React.Fragment>
        )
      })}
    </div>
  )

  const renderSourceStep = () => (
    <div className="space-y-6">
      <div className="text-center">
        <Upload className="mx-auto h-12 w-12 text-gray-400 mb-4" />
        <h3 className="text-lg font-medium text-gray-900 mb-2">
          Seleccionar Documento Fuente
        </h3>
        <p className="text-sm text-gray-500">
          Sube un documento o ingresa texto manualmente para generar traducciones
        </p>
      </div>

      <div className="space-y-4">
        {/* Upload area */}
        <div className="border-2 border-dashed border-gray-300 rounded-lg p-6 text-center hover:border-gray-400 transition-colors">
          <input
            type="file"
            onChange={handleSourceUpload}
            accept=".txt,.md,.doc,.docx,.pdf"
            className="hidden"
            id="file-upload"
          />
          <label htmlFor="file-upload" className="cursor-pointer">
            <FileText className="mx-auto h-8 w-8 text-gray-400 mb-2" />
            <p className="text-sm text-gray-600">
              <span className="font-medium text-blue-600">Haz clic para subir</span> o arrastra un archivo
            </p>
            <p className="text-xs text-gray-500 mt-1">
              TXT, MD, DOC, DOCX, PDF hasta 10MB
            </p>
          </label>
        </div>

        {sourceDoc && (
          <div className="bg-green-50 border border-green-200 rounded-md p-3">
            <div className="flex items-center">
              <CheckCircle className="h-4 w-4 text-green-600 mr-2" />
              <span className="text-sm font-medium text-green-800">
                Archivo cargado: {sourceDoc.name}
              </span>
            </div>
          </div>
        )}

        {/* Manual input */}
        <div>
          <label className="block text-sm font-medium text-gray-700 mb-2">
            O ingresa texto manualmente
          </label>
          <textarea
            value={sourceText}
            onChange={(e) => setSourceText(e.target.value)}
            placeholder="Pega aquí el contenido del documento a traducir..."
            rows={8}
            className="w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-blue-500"
          />
        </div>
      </div>
    </div>
  )

  const renderTargetStep = () => (
    <div className="space-y-6">
      <div className="text-center">
        <Globe className="mx-auto h-12 w-12 text-gray-400 mb-4" />
        <h3 className="text-lg font-medium text-gray-900 mb-2">
          Seleccionar Idiomas Objetivo
        </h3>
        <p className="text-sm text-gray-500">
          Elige los idiomas a los que quieres traducir el documento
        </p>
      </div>

      <div className="grid grid-cols-2 gap-3">
        {[
          { code: 'en', name: 'Inglés', flag: '🇺🇸' },
          { code: 'fr', name: 'Francés', flag: '🇫🇷' },
          { code: 'de', name: 'Alemán', flag: '🇩🇪' },
          { code: 'it', name: 'Italiano', flag: '🇮🇹' },
          { code: 'pt', name: 'Portugués', flag: '🇵🇹' },
          { code: 'zh', name: 'Chino', flag: '🇨🇳' },
          { code: 'ja', name: 'Japonés', flag: '🇯🇵' },
          { code: 'ar', name: 'Árabe', flag: '🇸🇦' },
          { code: 'ru', name: 'Ruso', flag: '🇷🇺' },
          { code: 'ko', name: 'Coreano', flag: '🇰🇷' },
          { code: 'nl', name: 'Holandés', flag: '🇳🇱' },
          { code: 'pl', name: 'Polaco', flag: '🇵🇱' }
        ].map((lang) => {
          const isSelected = targetLangs.includes(lang.code)
          return (
            <button
              key={lang.code}
              onClick={() => {
                if (isSelected) {
                  if (targetLangs.length > 1) {
                    setTargetLangs(targetLangs.filter(l => l !== lang.code))
                  }
                } else {
                  setTargetLangs([...targetLangs, lang.code])
                }
              }}
              disabled={!isSelected && targetLangs.length >= 8}
              className={`
                p-3 rounded-lg border text-left transition-all
                ${isSelected 
                  ? 'bg-blue-50 border-blue-200 ring-2 ring-blue-500' 
                  : 'bg-white border-gray-200 hover:border-gray-300'
                }
                ${!isSelected && targetLangs.length >= 8 ? 'opacity-50 cursor-not-allowed' : 'cursor-pointer'}
              `}
            >
              <div className="flex items-center justify-between">
                <div className="flex items-center">
                  <span className="text-lg mr-2">{lang.flag}</span>
                  <span className="font-medium text-gray-900">{lang.name}</span>
                </div>
                {isSelected && <CheckCircle className="h-4 w-4 text-blue-600" />}
              </div>
            </button>
          )
        })}
      </div>

      <div className="text-sm text-gray-500 text-center">
        Seleccionados: {targetLangs.length} idioma(s) - Máximo 8 idiomas por vez
      </div>
    </div>
  )

  const renderConfigStep = () => (
    <div className="space-y-6">
      <div className="text-center">
        <Settings className="mx-auto h-12 w-12 text-gray-400 mb-4" />
        <h3 className="text-lg font-medium text-gray-900 mb-2">
          Configuración de Traducción
        </h3>
        <p className="text-sm text-gray-500">
          Personaliza cómo se generarán las traducciones
        </p>
      </div>

      <div className="space-y-6">
        <div className="grid grid-cols-2 gap-4">
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-2">
              Tipo de Documento
            </label>
            <select
              value={docType}
              onChange={(e) => setDocType(e.target.value)}
              className="w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-blue-500"
            >
              <option value="documentation">Documentación</option>
              <option value="manual">Manual de Usuario</option>
              <option value="api">Documentación API</option>
              <option value="guide">Guía Técnica</option>
              <option value="marketing">Material de Marketing</option>
            </select>
          </div>

          <div>
            <label className="block text-sm font-medium text-gray-700 mb-2">
              Formato de Salida
            </label>
            <select
              value={format}
              onChange={(e) => setFormat(e.target.value)}
              className="w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-blue-500"
            >
              <option value="markdown">Markdown</option>
              <option value="html">HTML</option>
              <option value="pdf">PDF</option>
              <option value="docx">Word (DOCX)</option>
              <option value="json">JSON</option>
            </select>
          </div>
        </div>

        <div className="space-y-4">
          <div className="flex items-center">
            <input
              type="checkbox"
              id="auto-validate"
              checked={autoValidate}
              onChange={(e) => setAutoValidate(e.target.checked)}
              className="h-4 w-4 text-blue-600 focus:ring-blue-500 border-gray-300 rounded"
            />
            <label htmlFor="auto-validate" className="ml-2 text-sm text-gray-700">
              Validar calidad automáticamente después de generar
            </label>
          </div>

          <div className="flex items-center">
            <input
              type="checkbox"
              id="use-ai"
              checked={useAI}
              onChange={(e) => setUseAI(e.target.checked)}
              className="h-4 w-4 text-blue-600 focus:ring-blue-500 border-gray-300 rounded"
            />
            <label htmlFor="use-ai" className="ml-2 text-sm text-gray-700">
              Usar IA avanzada para mejor calidad de traducción
            </label>
          </div>
        </div>

        <div className="bg-blue-50 border border-blue-200 rounded-md p-4">
          <div className="flex items-start">
            <AlertCircle className="h-5 w-5 text-blue-600 mt-0.5 mr-3 flex-shrink-0" />
            <div className="text-sm text-blue-800">
              <p className="font-medium mb-1">Resumen de la generación:</p>
              <ul className="space-y-1">
                <li>• Documento fuente: {sourceDoc?.name || 'Texto manual'}</li>
                <li>• Idiomas objetivo: {targetLangs.join(', ').toUpperCase()}</li>
                <li>• Tipo: {docType}</li>
                <li>• Formato: {format}</li>
                <li>• Validación automática: {autoValidate ? 'Sí' : 'No'}</li>
              </ul>
            </div>
          </div>
        </div>
      </div>
    </div>
  )

  const renderProcessingStep = () => (
    <div className="text-center space-y-6">
      <div className="mx-auto">
        <RefreshCw className="h-16 w-16 text-blue-600 animate-spin" />
      </div>
      <div>
        <h3 className="text-lg font-medium text-gray-900 mb-2">
          Generando Traducciones
        </h3>
        <p className="text-sm text-gray-500">
          Procesando documento y generando traducciones automáticas...
        </p>
      </div>
      
      <div className="bg-gray-200 rounded-full h-2 max-w-xs mx-auto">
        <div className="bg-blue-600 h-2 rounded-full animate-pulse" style={{ width: '60%' }} />
      </div>

      <div className="text-sm text-gray-500">
        Esto puede tomar unos minutos dependiendo del tamaño del documento
      </div>
    </div>
  )

  const renderCompleteStep = () => (
    <div className="text-center space-y-6">
      <div className="mx-auto">
        <CheckCircle className="h-16 w-16 text-green-600" />
      </div>
      <div>
        <h3 className="text-lg font-medium text-gray-900 mb-2">
          ¡Traducciones Generadas Exitosamente!
        </h3>
        <p className="text-sm text-gray-500">
          Se han generado {targetLangs.length} traducciones automáticas
        </p>
      </div>

      <div className="bg-green-50 border border-green-200 rounded-md p-4">
        <div className="text-sm text-green-800">
          <p className="font-medium mb-2">Traducciones generadas para:</p>
          <div className="flex flex-wrap gap-2">
            {targetLangs.map(lang => (
              <span key={lang} className="inline-flex items-center px-2 py-1 rounded-full text-xs font-medium bg-green-100 text-green-800">
                {lang.toUpperCase()}
              </span>
            ))}
          </div>
        </div>
      </div>

      <div className="flex justify-center space-x-3">
        <button
          onClick={() => {
            setStep('source')
            setSourceDoc(null)
            setSourceText('')
            setTargetLangs(selectedLanguages)
            setDocType('documentation')
            setFormat('markdown')
            setAutoValidate(true)
            setUseAI(true)
          }}
          className="px-4 py-2 text-sm font-medium text-gray-700 bg-white border border-gray-300 rounded-md hover:bg-gray-50"
        >
          Generar Otra
        </button>
        <button
          onClick={onClose}
          className="px-4 py-2 text-sm font-medium text-white bg-blue-600 border border-transparent rounded-md hover:bg-blue-700"
        >
          Ver Documentos
        </button>
      </div>
    </div>
  )

  return (
    <div className="fixed inset-0 z-50 overflow-y-auto">
      <div className="flex items-center justify-center min-h-screen pt-4 px-4 pb-20 text-center sm:block sm:p-0">
        <div className="fixed inset-0 transition-opacity" aria-hidden="true">
          <div className="absolute inset-0 bg-gray-500 opacity-75" onClick={onClose} />
        </div>

        <div className="inline-block align-bottom bg-white rounded-lg text-left overflow-hidden shadow-xl transform transition-all sm:my-8 sm:align-middle sm:max-w-2xl sm:w-full">
          <div className="bg-white px-4 pt-5 pb-4 sm:p-6 sm:pb-4">
            <div className="flex items-center justify-between mb-4">
              <div className="flex items-center">
                <Languages className="h-6 w-6 text-blue-600 mr-2" />
                <h3 className="text-lg font-medium text-gray-900">
                  Generar Traducciones Automáticas
                </h3>
              </div>
              <button
                onClick={onClose}
                className="text-gray-400 hover:text-gray-600"
              >
                <X className="h-6 w-6" />
              </button>
            </div>

            {renderStepIndicator()}

            <div className="min-h-[400px]">
              {step === 'source' && renderSourceStep()}
              {step === 'target' && renderTargetStep()}
              {step === 'config' && renderConfigStep()}
              {step === 'processing' && renderProcessingStep()}
              {step === 'complete' && renderCompleteStep()}
            </div>
          </div>

          {step !== 'processing' && step !== 'complete' && (
            <div className="bg-gray-50 px-4 py-3 sm:px-6 sm:flex sm:flex-row-reverse">
              <button
                type="button"
                onClick={() => {
                  if (step === 'source') setStep('target')
                  else if (step === 'target') setStep('config')
                  else if (step === 'config') handleGenerate()
                }}
                disabled={!canProceed}
                className={`
                  w-full inline-flex justify-center rounded-md border border-transparent shadow-sm px-4 py-2 text-base font-medium text-white focus:outline-none focus:ring-2 focus:ring-offset-2 sm:ml-3 sm:w-auto sm:text-sm
                  ${canProceed
                    ? 'bg-blue-600 hover:bg-blue-700 focus:ring-blue-500'
                    : 'bg-gray-300 cursor-not-allowed'
                  }
                `}
              >
                {step === 'config' ? (
                  <>
                    <Zap className="h-4 w-4 mr-2" />
                    Generar Traducciones
                  </>
                ) : (
                  'Siguiente'
                )}
              </button>
              <button
                type="button"
                onClick={onClose}
                className="mt-3 w-full inline-flex justify-center rounded-md border border-gray-300 shadow-sm px-4 py-2 bg-white text-base font-medium text-gray-700 hover:bg-gray-50 focus:outline-none focus:ring-2 focus:ring-offset-2 focus:ring-blue-500 sm:mt-0 sm:ml-3 sm:w-auto sm:text-sm"
              >
                Cancelar
              </button>
            </div>
          )}
        </div>
      </div>
    </div>
  )
}