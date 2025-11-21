import React, { useState, useRef } from 'react';
import { Upload, Download, FileText, CheckCircle, AlertCircle, X, Loader } from 'lucide-react';

interface ImportExportProps {
  onImport: (file: File, type: string) => Promise<void>;
  onExport: (format: string) => Promise<void>;
  loading?: boolean;
}

export const CategoryImportExport: React.FC<ImportExportProps> = ({
  onImport,
  onExport,
  loading = false
}) => {
  const [showImportModal, setShowImportModal] = useState(false);
  const [showExportModal, setShowExportModal] = useState(false);
  const [dragOver, setDragOver] = useState(false);
  const [importProgress, setImportProgress] = useState<{
    status: 'idle' | 'uploading' | 'processing' | 'complete' | 'error';
    message: string;
    progress: number;
  }>({
    status: 'idle',
    message: '',
    progress: 0
  });

  const fileInputRef = useRef<HTMLInputElement>(null);

  const handleFileDrop = (e: React.DragEvent) => {
    e.preventDefault();
    setDragOver(false);
    
    const files = Array.from(e.dataTransfer.files);
    const file = files[0];
    
    if (file && isValidFile(file)) {
      handleFileImport(file);
    }
  };

  const handleFileSelect = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (file && isValidFile(file)) {
      handleFileImport(file);
    }
  };

  const isValidFile = (file: File): boolean => {
    const validTypes = [
      'text/csv',
      'application/vnd.ms-excel',
      'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet',
      'application/json'
    ];
    return validTypes.includes(file.type) || file.name.endsWith('.csv') || file.name.endsWith('.xlsx') || file.name.endsWith('.json');
  };

  const handleFileImport = async (file: File) => {
    setImportProgress({
      status: 'uploading',
      message: 'Subiendo archivo...',
      progress: 10
    });

    try {
      setImportProgress({
        status: 'processing',
        message: 'Procesando datos...',
        progress: 50
      });

      await onImport(file, detectFileType(file));
      
      setImportProgress({
        status: 'complete',
        message: 'Importación completada exitosamente',
        progress: 100
      });

      setTimeout(() => {
        setShowImportModal(false);
        setImportProgress({
          status: 'idle',
          message: '',
          progress: 0
        });
      }, 2000);
    } catch (error) {
      setImportProgress({
        status: 'error',
        message: `Error en la importación: ${error instanceof Error ? error.message : 'Error desconocido'}`,
        progress: 0
      });
    }
  };

  const detectFileType = (file: File): string => {
    if (file.name.endsWith('.csv')) return 'csv';
    if (file.name.endsWith('.xlsx') || file.name.endsWith('.xls')) return 'excel';
    if (file.name.endsWith('.json')) return 'json';
    return 'csv';
  };

  const handleExport = async (format: string) => {
    try {
      await onExport(format);
      setShowExportModal(false);
    } catch (error) {
      alert(`Error en la exportación: ${error instanceof Error ? error.message : 'Error desconocido'}`);
    }
  };

  const downloadTemplate = (format: 'csv' | 'excel') => {
    const templates = {
      csv: `id,name,description,color,icon,parent_id,display_order,is_active,tags
1,Válvulas Industriales,Válvulas para uso industrial,#3B82F6,Settings,,0,true,"Industrial,Válvula"
2,Válvulas de Compuerta,Válvulas de control de flujo,#10B981,RectangleHorizontal,1,0,true,"Control,Flujo"
3,Válvulas de Bola,Válvulas con mecanismo de bola,#8B5CF6,Circle,1,1,true,"Bola,Mecanismo"`,
      excel: 'excel' // Placeholder - en implementación real se generaría un archivo Excel
    };

    const content = templates[format];
    const blob = new Blob([content], { type: 'text/csv' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `categorias_template.${format}`;
    a.click();
    URL.revokeObjectURL(url);
  };

  return (
    <>
      <div className="flex gap-3">
        {/* Botón Importar */}
        <button
          onClick={() => setShowImportModal(true)}
          className="flex items-center gap-2 px-4 py-2 bg-green-600 text-white rounded-lg hover:bg-green-700 transition-colors"
          disabled={loading}
        >
          <Upload className="h-5 w-5" />
          Importar
        </button>

        {/* Botón Exportar */}
        <button
          onClick={() => setShowExportModal(true)}
          className="flex items-center gap-2 px-4 py-2 bg-blue-600 text-white rounded-lg hover:bg-blue-700 transition-colors"
          disabled={loading}
        >
          <Download className="h-5 w-5" />
          Exportar
        </button>
      </div>

      {/* Modal de Importación */}
      {showImportModal && (
        <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50 p-4">
          <div className="bg-white rounded-xl max-w-2xl w-full max-h-[80vh] overflow-y-auto">
            <div className="p-6 border-b border-gray-200 flex items-center justify-between">
              <h2 className="text-2xl font-bold text-gray-900 flex items-center gap-3">
                <Upload className="h-6 w-6 text-green-600" />
                Importar Categorías
              </h2>
              <button
                onClick={() => setShowImportModal(false)}
                className="text-gray-400 hover:text-gray-600"
              >
                <X className="h-6 w-6" />
              </button>
            </div>

            <div className="p-6 space-y-6">
              {/* Zona de arrastrar y soltar */}
              <div
                className={`
                  border-2 border-dashed rounded-xl p-8 text-center transition-colors
                  ${dragOver ? 'border-green-500 bg-green-50' : 'border-gray-300 hover:border-gray-400'}
                `}
                onDragOver={(e) => {
                  e.preventDefault();
                  setDragOver(true);
                }}
                onDragLeave={() => setDragOver(false)}
                onDrop={handleFileDrop}
              >
                <FileText className="h-12 w-12 text-gray-400 mx-auto mb-4" />
                <h3 className="text-lg font-semibold text-gray-900 mb-2">
                  Arrastra tu archivo aquí
                </h3>
                <p className="text-gray-600 mb-4">
                  o haz clic para seleccionar un archivo
                </p>
                <button
                  onClick={() => fileInputRef.current?.click()}
                  className="px-6 py-2 bg-green-600 text-white rounded-lg hover:bg-green-700 transition-colors"
                >
                  Seleccionar Archivo
                </button>
                <input
                  ref={fileInputRef}
                  type="file"
                  accept=".csv,.xlsx,.xls,.json"
                  onChange={handleFileSelect}
                  className="hidden"
                />
              </div>

              {/* Formatos soportados */}
              <div>
                <h4 className="font-semibold text-gray-900 mb-3">Formatos Soportados</h4>
                <div className="grid grid-cols-2 gap-4">
                  <div className="p-3 border border-gray-200 rounded-lg">
                    <div className="flex items-center gap-2 mb-1">
                      <FileText className="h-4 w-4 text-green-600" />
                      <span className="font-medium text-gray-900">CSV</span>
                    </div>
                    <p className="text-sm text-gray-600">Archivos de valores separados por comas</p>
                  </div>
                  <div className="p-3 border border-gray-200 rounded-lg">
                    <div className="flex items-center gap-2 mb-1">
                      <FileText className="h-4 w-4 text-blue-600" />
                      <span className="font-medium text-gray-900">Excel</span>
                    </div>
                    <p className="text-sm text-gray-600">Archivos .xlsx y .xls</p>
                  </div>
                </div>
              </div>

              {/* Templates */}
              <div>
                <h4 className="font-semibold text-gray-900 mb-3">Plantillas de Ejemplo</h4>
                <div className="flex gap-3">
                  <button
                    onClick={() => downloadTemplate('csv')}
                    className="flex items-center gap-2 px-3 py-2 border border-gray-300 rounded-lg hover:bg-gray-50 transition-colors"
                  >
                    <Download className="h-4 w-4" />
                    CSV Template
                  </button>
                  <button
                    onClick={() => downloadTemplate('excel')}
                    className="flex items-center gap-2 px-3 py-2 border border-gray-300 rounded-lg hover:bg-gray-50 transition-colors"
                  >
                    <Download className="h-4 w-4" />
                    Excel Template
                  </button>
                </div>
              </div>

              {/* Progreso de importación */}
              {importProgress.status !== 'idle' && (
                <div className="p-4 bg-gray-50 rounded-lg">
                  <div className="flex items-center gap-3 mb-2">
                    {importProgress.status === 'uploading' && <Loader className="h-5 w-5 animate-spin text-blue-600" />}
                    {importProgress.status === 'processing' && <Loader className="h-5 w-5 animate-spin text-yellow-600" />}
                    {importProgress.status === 'complete' && <CheckCircle className="h-5 w-5 text-green-600" />}
                    {importProgress.status === 'error' && <AlertCircle className="h-5 w-5 text-red-600" />}
                    <span className="font-medium text-gray-900">{importProgress.message}</span>
                  </div>
                  
                  {importProgress.status !== 'error' && (
                    <div className="w-full bg-gray-200 rounded-full h-2">
                      <div
                        className={`
                          h-2 rounded-full transition-all duration-300
                          ${importProgress.status === 'complete' ? 'bg-green-500' : 
                            importProgress.status === 'processing' ? 'bg-yellow-500' : 'bg-blue-500'}
                        `}
                        style={{ width: `${importProgress.progress}%` }}
                      />
                    </div>
                  )}
                </div>
              )}

              {/* Instrucciones */}
              <div className="p-4 bg-blue-50 rounded-lg">
                <h4 className="font-semibold text-blue-900 mb-2">Instrucciones de Importación</h4>
                <ul className="text-sm text-blue-800 space-y-1">
                  <li>• El archivo debe contener una columna "name" (obligatoria)</li>
                  <li>• Las columnas opcionales incluyen: description, color, icon, parent_id</li>
                  <li>• Para relaciones padre-hijo, usa el ID de la categoría padre en parent_id</li>
                  <li>• Los colores deben estar en formato hexadecimal (#RRGGBB)</li>
                  <li>• Los tags pueden separarse por comas en una columna "tags"</li>
                </ul>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* Modal de Exportación */}
      {showExportModal && (
        <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50 p-4">
          <div className="bg-white rounded-xl max-w-2xl w-full">
            <div className="p-6 border-b border-gray-200 flex items-center justify-between">
              <h2 className="text-2xl font-bold text-gray-900 flex items-center gap-3">
                <Download className="h-6 w-6 text-blue-600" />
                Exportar Categorías
              </h2>
              <button
                onClick={() => setShowExportModal(false)}
                className="text-gray-400 hover:text-gray-600"
              >
                <X className="h-6 w-6" />
              </button>
            </div>

            <div className="p-6 space-y-6">
              {/* Opciones de formato */}
              <div>
                <h4 className="font-semibold text-gray-900 mb-4">Seleccionar Formato de Exportación</h4>
                <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                  <button
                    onClick={() => handleExport('csv')}
                    className="p-4 border-2 border-gray-200 rounded-lg hover:border-green-500 hover:bg-green-50 transition-all text-left"
                  >
                    <div className="flex items-center gap-3 mb-2">
                      <FileText className="h-6 w-6 text-green-600" />
                      <span className="font-semibold text-gray-900">CSV</span>
                    </div>
                    <p className="text-sm text-gray-600">Compatible con Excel y otros programas</p>
                  </button>

                  <button
                    onClick={() => handleExport('excel')}
                    className="p-4 border-2 border-gray-200 rounded-lg hover:border-blue-500 hover:bg-blue-50 transition-all text-left"
                  >
                    <div className="flex items-center gap-3 mb-2">
                      <FileText className="h-6 w-6 text-blue-600" />
                      <span className="font-semibold text-gray-900">Excel</span>
                    </div>
                    <p className="text-sm text-gray-600">Formato nativo de Microsoft Excel</p>
                  </button>

                  <button
                    onClick={() => handleExport('json')}
                    className="p-4 border-2 border-gray-200 rounded-lg hover:border-purple-500 hover:bg-purple-50 transition-all text-left"
                  >
                    <div className="flex items-center gap-3 mb-2">
                      <FileText className="h-6 w-6 text-purple-600" />
                      <span className="font-semibold text-gray-900">JSON</span>
                    </div>
                    <p className="text-sm text-gray-600">Para integraciones y APIs</p>
                  </button>
                </div>
              </div>

              {/* Opciones de exportación */}
              <div>
                <h4 className="font-semibold text-gray-900 mb-4">Opciones de Exportación</h4>
                <div className="space-y-3">
                  <label className="flex items-center gap-3">
                    <input type="checkbox" defaultChecked className="w-4 h-4 text-blue-600 border-gray-300 rounded focus:ring-blue-500" />
                    <span className="text-sm text-gray-700">Incluir subcategorías</span>
                  </label>
                  <label className="flex items-center gap-3">
                    <input type="checkbox" defaultChecked className="w-4 h-4 text-blue-600 border-gray-300 rounded focus:ring-blue-500" />
                    <span className="text-sm text-gray-700">Incluir conteos de productos</span>
                  </label>
                  <label className="flex items-center gap-3">
                    <input type="checkbox" className="w-4 h-4 text-blue-600 border-gray-300 rounded focus:ring-blue-500" />
                    <span className="text-sm text-gray-700">Incluir metadata personalizada</span>
                  </label>
                  <label className="flex items-center gap-3">
                    <input type="checkbox" className="w-4 h-4 text-blue-600 border-gray-300 rounded focus:ring-blue-500" />
                    <span className="text-sm text-gray-700">Incluir relaciones entre categorías</span>
                  </label>
                </div>
              </div>

              {/* Información del archivo */}
              <div className="p-4 bg-gray-50 rounded-lg">
                <h5 className="font-semibold text-gray-900 mb-2">Información del Archivo</h5>
                <div className="text-sm text-gray-600 space-y-1">
                  <p>• El archivo incluirá todas las categorías visibles</p>
                  <p>• Los datos se exportarán con la estructura jerárquica actual</p>
                  <p>• Las categorías inactivas se incluirán por defecto</p>
                  <p>• El archivo se generará automáticamente tras la selección</p>
                </div>
              </div>
            </div>
          </div>
        </div>
      )}
    </>
  );
};

export default CategoryImportExport;