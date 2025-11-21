import React, { useState, useEffect, useCallback } from 'react';
import {
  FileText,
  Upload,
  Search,
  Filter,
  Download,
  Play,
  CheckCircle,
  XCircle,
  Clock,
  AlertCircle,
  MoreVertical,
  Eye,
  Edit,
  Trash2,
  RefreshCw,
  FileDown
} from 'lucide-react';
import { useEDISystem } from '../contexts/EDISystemContext';
import { apiUtils } from '../services/api';

interface DocumentFilters {
  search: string;
  status: string;
  protocol: string;
  documentType: string;
  dateFrom: string;
  dateTo: string;
}

export function Documents() {
  const {
    state,
    loadDocuments,
    deleteDocument,
    processDocument,
    createDocument,
    updateDocument
  } = useEDISystem();

  const [showUploadModal, setShowUploadModal] = useState(false);
  const [showDetailModal, setShowDetailModal] = useState(false);
  const [selectedDocument, setSelectedDocument] = useState<any>(null);
  const [uploadProgress, setUploadProgress] = useState(0);
  const [uploading, setUploading] = useState(false);
  
  const [filters, setFilters] = useState<DocumentFilters>({
    search: '',
    status: '',
    protocol: '',
    documentType: '',
    dateFrom: '',
    dateTo: ''
  });

  const [currentPage, setCurrentPage] = useState(1);
  const [itemsPerPage] = useState(20);

  // Cargar documentos al montar el componente
  useEffect(() => {
    loadDocuments({
      ...filters,
      page: currentPage,
      limit: itemsPerPage
    });
  }, [filters, currentPage]);

  // Manejar subida de archivos
  const handleFileUpload = useCallback(async (files: FileList | null) => {
    if (!files || files.length === 0) return;

    setUploading(true);
    setUploadProgress(0);

    try {
      const file = files[0];
      
      // Validar tipo de archivo
      const validTypes = ['.edi', '.edifact', '.x12', '.txt', '.xml', '.json'];
      const fileExtension = '.' + file.name.split('.').pop()?.toLowerCase();
      
      if (!validTypes.includes(fileExtension)) {
        alert('Tipo de archivo no soportado. Use archivos .edi, .edifact, .x12, .txt, .xml o .json');
        return;
      }

      // Leer contenido del archivo
      const content = await file.text();
      
      // Crear documento
      const documentData = {
        filename: file.name,
        content: content,
        protocol: detectProtocol(file.name, content),
        documentType: detectDocumentType(content),
        status: 'pending'
      };

      const newDocument = await createDocument(documentData);
      
      setShowUploadModal(false);
      alert('Documento subido exitosamente');
      
      // Recargar lista
      loadDocuments({
        ...filters,
        page: currentPage,
        limit: itemsPerPage
      });

    } catch (error: any) {
      console.error('Error uploading document:', error);
      alert('Error al subir el documento: ' + error.message);
    } finally {
      setUploading(false);
      setUploadProgress(0);
    }
  }, [createDocument, filters, currentPage]);

  // Detectar protocolo basado en nombre de archivo y contenido
  const detectProtocol = (filename: string, content: string): string => {
    const name = filename.toLowerCase();
    if (name.includes('x12')) return 'x12';
    if (name.includes('edifact')) return 'edifact';
    if (name.includes('.xml')) return 'xml';
    if (name.includes('.json')) return 'json';
    
    // Detectar por contenido
    if (content.includes('ISA')) return 'x12';
    if (content.includes('UNB')) return 'edifact';
    if (content.startsWith('{')) return 'json';
    if (content.includes('<?xml')) return 'xml';
    
    return 'edifact';
  };

  // Detectar tipo de documento
  const detectDocumentType = (content: string): string => {
    if (content.includes('ORDERS') || content.includes('850')) return 'order';
    if (content.includes('INVOIC') || content.includes('810')) return 'invoice';
    if (content.includes('DESADV') || content.includes('856')) return 'despatch';
    if (content.includes('ORDRSP') || content.includes('855')) return 'order_response';
    return 'unknown';
  };

  // Manejar eliminación de documento
  const handleDeleteDocument = async (id: string) => {
    if (window.confirm('¿Está seguro de que desea eliminar este documento?')) {
      try {
        await deleteDocument(id);
        loadDocuments({
          ...filters,
          page: currentPage,
          limit: itemsPerPage
        });
      } catch (error: any) {
        alert('Error al eliminar documento: ' + error.message);
      }
    }
  };

  // Manejar procesamiento de documento
  const handleProcessDocument = async (id: string) => {
    try {
      await processDocument(id);
      loadDocuments({
        ...filters,
        page: currentPage,
        limit: itemsPerPage
      });
    } catch (error: any) {
      alert('Error al procesar documento: ' + error.message);
    }
  };

  // Ver detalle del documento
  const handleViewDocument = (document: any) => {
    setSelectedDocument(document);
    setShowDetailModal(true);
  };

  // Obtener color del estado
  const getStatusColor = (status: string) => {
    switch (status) {
      case 'processed': return 'text-green-600 bg-green-100';
      case 'pending': return 'text-yellow-600 bg-yellow-100';
      case 'error': return 'text-red-600 bg-red-100';
      case 'processing': return 'text-blue-600 bg-blue-100';
      default: return 'text-gray-600 bg-gray-100';
    }
  };

  // Obtener icono del estado
  const getStatusIcon = (status: string) => {
    switch (status) {
      case 'processed': return CheckCircle;
      case 'pending': return Clock;
      case 'error': return XCircle;
      case 'processing': return RefreshCw;
      default: return FileText;
    }
  };

  // Exportar documentos
  const handleExport = () => {
    apiUtils.exportData(state.documents, 'csv', `documentos-edi-${new Date().toISOString().split('T')[0]}`);
  };

  // Filtrar documentos localmente
  const filteredDocuments = state.documents.filter((doc: any) => {
    const matchesSearch = !filters.search || 
      doc.filename?.toLowerCase().includes(filters.search.toLowerCase()) ||
      doc.id?.toLowerCase().includes(filters.search.toLowerCase());
    
    const matchesStatus = !filters.status || doc.status === filters.status;
    const matchesProtocol = !filters.protocol || doc.protocol === filters.protocol;
    const matchesDocumentType = !filters.documentType || doc.documentType === filters.documentType;
    
    return matchesSearch && matchesStatus && matchesProtocol && matchesDocumentType;
  });

  const statusOptions = [
    { value: '', label: 'Todos los estados' },
    { value: 'pending', label: 'Pendiente' },
    { value: 'processing', label: 'Procesando' },
    { value: 'processed', label: 'Procesado' },
    { value: 'error', label: 'Error' }
  ];

  const protocolOptions = [
    { value: '', label: 'Todos los protocolos' },
    { value: 'edifact', label: 'EDIFACT' },
    { value: 'x12', label: 'X12' },
    { value: 'xml', label: 'XML' },
    { value: 'json', label: 'JSON' }
  ];

  const documentTypeOptions = [
    { value: '', label: 'Todos los tipos' },
    { value: 'order', label: 'Pedido' },
    { value: 'invoice', label: 'Factura' },
    { value: 'despatch', label: 'Despacho' },
    { value: 'order_response', label: 'Respuesta de Pedido' },
    { value: 'unknown', label: 'Desconocido' }
  ];

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-bold text-gray-900">Gestión de Documentos</h1>
          <p className="text-gray-600">Administra y procesa documentos EDI</p>
        </div>
        <div className="flex items-center space-x-3">
          <button
            onClick={handleExport}
            className="flex items-center px-4 py-2 text-sm font-medium text-gray-700 bg-white border border-gray-300 rounded-lg hover:bg-gray-50"
          >
            <FileDown className="h-4 w-4 mr-2" />
            Exportar
          </button>
          <button
            onClick={() => setShowUploadModal(true)}
            className="flex items-center px-4 py-2 text-sm font-medium text-white bg-blue-600 rounded-lg hover:bg-blue-700"
          >
            <Upload className="h-4 w-4 mr-2" />
            Subir Documento
          </button>
        </div>
      </div>

      {/* Filtros */}
      <div className="bg-white rounded-lg shadow-sm border border-gray-200 p-6">
        <div className="grid grid-cols-1 md:grid-cols-3 lg:grid-cols-6 gap-4">
          {/* Búsqueda */}
          <div className="lg:col-span-2">
            <div className="relative">
              <Search className="absolute left-3 top-1/2 transform -translate-y-1/2 h-4 w-4 text-gray-400" />
              <input
                type="text"
                placeholder="Buscar documentos..."
                value={filters.search}
                onChange={(e) => setFilters({ ...filters, search: e.target.value })}
                className="w-full pl-10 pr-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent"
              />
            </div>
          </div>

          {/* Estado */}
          <div>
            <select
              value={filters.status}
              onChange={(e) => setFilters({ ...filters, status: e.target.value })}
              className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent"
            >
              {statusOptions.map(option => (
                <option key={option.value} value={option.value}>
                  {option.label}
                </option>
              ))}
            </select>
          </div>

          {/* Protocolo */}
          <div>
            <select
              value={filters.protocol}
              onChange={(e) => setFilters({ ...filters, protocol: e.target.value })}
              className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent"
            >
              {protocolOptions.map(option => (
                <option key={option.value} value={option.value}>
                  {option.label}
                </option>
              ))}
            </select>
          </div>

          {/* Tipo de documento */}
          <div>
            <select
              value={filters.documentType}
              onChange={(e) => setFilters({ ...filters, documentType: e.target.value })}
              className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent"
            >
              {documentTypeOptions.map(option => (
                <option key={option.value} value={option.value}>
                  {option.label}
                </option>
              ))}
            </select>
          </div>

          {/* Botón limpiar filtros */}
          <div>
            <button
              onClick={() => setFilters({
                search: '',
                status: '',
                protocol: '',
                documentType: '',
                dateFrom: '',
                dateTo: ''
              })}
              className="w-full flex items-center justify-center px-3 py-2 text-sm font-medium text-gray-700 bg-gray-100 rounded-lg hover:bg-gray-200"
            >
              <Filter className="h-4 w-4 mr-2" />
              Limpiar
            </button>
          </div>
        </div>
      </div>

      {/* Lista de documentos */}
      <div className="bg-white rounded-lg shadow-sm border border-gray-200">
        <div className="px-6 py-4 border-b border-gray-200">
          <h3 className="text-lg font-medium text-gray-900">
            Documentos ({filteredDocuments.length})
          </h3>
        </div>

        {state.documentsLoading ? (
          <div className="flex items-center justify-center py-12">
            <RefreshCw className="h-8 w-8 animate-spin text-blue-600" />
            <span className="ml-2 text-gray-600">Cargando documentos...</span>
          </div>
        ) : filteredDocuments.length === 0 ? (
          <div className="text-center py-12">
            <FileText className="mx-auto h-12 w-12 text-gray-400" />
            <h3 className="mt-2 text-sm font-medium text-gray-900">No hay documentos</h3>
            <p className="mt-1 text-sm text-gray-500">
              {Object.values(filters).some(f => f) 
                ? 'No se encontraron documentos con los filtros aplicados.'
                : 'Comience subiendo un documento EDI.'
              }
            </p>
            {!Object.values(filters).some(f => f) && (
              <div className="mt-6">
                <button
                  onClick={() => setShowUploadModal(true)}
                  className="inline-flex items-center px-4 py-2 border border-transparent shadow-sm text-sm font-medium rounded-md text-white bg-blue-600 hover:bg-blue-700"
                >
                  <Upload className="h-4 w-4 mr-2" />
                  Subir Documento
                </button>
              </div>
            )}
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="min-w-full divide-y divide-gray-200">
              <thead className="bg-gray-50">
                <tr>
                  <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                    Documento
                  </th>
                  <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                    Estado
                  </th>
                  <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                    Protocolo
                  </th>
                  <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                    Tipo
                  </th>
                  <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                    Fecha
                  </th>
                  <th className="px-6 py-3 text-right text-xs font-medium text-gray-500 uppercase tracking-wider">
                    Acciones
                  </th>
                </tr>
              </thead>
              <tbody className="bg-white divide-y divide-gray-200">
                {filteredDocuments.map((document: any) => {
                  const StatusIcon = getStatusIcon(document.status);
                  return (
                    <tr key={document.id} className="hover:bg-gray-50">
                      <td className="px-6 py-4 whitespace-nowrap">
                        <div className="flex items-center">
                          <FileText className="h-5 w-5 text-gray-400 mr-3" />
                          <div>
                            <div className="text-sm font-medium text-gray-900">
                              {document.filename || `Documento ${document.id}`}
                            </div>
                            <div className="text-sm text-gray-500">
                              ID: {document.id}
                            </div>
                          </div>
                        </div>
                      </td>
                      <td className="px-6 py-4 whitespace-nowrap">
                        <span className={`inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-medium ${getStatusColor(document.status)}`}>
                          <StatusIcon className="h-3 w-3 mr-1" />
                          {document.status === 'pending' && 'Pendiente'}
                          {document.status === 'processing' && 'Procesando'}
                          {document.status === 'processed' && 'Procesado'}
                          {document.status === 'error' && 'Error'}
                        </span>
                      </td>
                      <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-900">
                        {document.protocol?.toUpperCase() || 'N/A'}
                      </td>
                      <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-900">
                        {document.documentType || 'Desconocido'}
                      </td>
                      <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-500">
                        {document.createdAt ? new Date(document.createdAt).toLocaleDateString() : 'N/A'}
                      </td>
                      <td className="px-6 py-4 whitespace-nowrap text-right text-sm font-medium">
                        <div className="flex items-center justify-end space-x-2">
                          <button
                            onClick={() => handleViewDocument(document)}
                            className="text-blue-600 hover:text-blue-900"
                            title="Ver detalle"
                          >
                            <Eye className="h-4 w-4" />
                          </button>
                          {document.status === 'pending' && (
                            <button
                              onClick={() => handleProcessDocument(document.id)}
                              className="text-green-600 hover:text-green-900"
                              title="Procesar"
                            >
                              <Play className="h-4 w-4" />
                            </button>
                          )}
                          <button
                            onClick={() => handleDeleteDocument(document.id)}
                            className="text-red-600 hover:text-red-900"
                            title="Eliminar"
                          >
                            <Trash2 className="h-4 w-4" />
                          </button>
                        </div>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        )}
      </div>

      {/* Modal de subida de archivos */}
      {showUploadModal && (
        <div className="fixed inset-0 bg-gray-600 bg-opacity-50 overflow-y-auto h-full w-full z-50">
          <div className="relative top-20 mx-auto p-5 border w-96 shadow-lg rounded-md bg-white">
            <div className="mt-3">
              <h3 className="text-lg font-medium text-gray-900 mb-4">
                Subir Documento EDI
              </h3>
              
              <div className="border-2 border-dashed border-gray-300 rounded-lg p-8 text-center hover:border-gray-400 transition-colors">
                <Upload className="mx-auto h-12 w-12 text-gray-400" />
                <p className="mt-2 text-sm text-gray-600">
                  Arrastra un archivo aquí o haz clic para seleccionar
                </p>
                <input
                  type="file"
                  accept=".edi,.edifact,.x12,.txt,.xml,.json"
                  onChange={(e) => handleFileUpload(e.target.files)}
                  className="absolute inset-0 w-full h-full opacity-0 cursor-pointer"
                  disabled={uploading}
                />
              </div>

              {uploading && (
                <div className="mt-4">
                  <div className="bg-gray-200 rounded-full h-2">
                    <div
                      className="bg-blue-600 h-2 rounded-full transition-all duration-300"
                      style={{ width: `${uploadProgress}%` }}
                    ></div>
                  </div>
                  <p className="text-sm text-gray-600 mt-2 text-center">
                    Subiendo... {uploadProgress}%
                  </p>
                </div>
              )}

              <div className="flex justify-end space-x-3 mt-6">
                <button
                  onClick={() => setShowUploadModal(false)}
                  disabled={uploading}
                  className="px-4 py-2 text-sm font-medium text-gray-700 bg-white border border-gray-300 rounded-md hover:bg-gray-50 disabled:opacity-50"
                >
                  Cancelar
                </button>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* Modal de detalle */}
      {showDetailModal && selectedDocument && (
        <div className="fixed inset-0 bg-gray-600 bg-opacity-50 overflow-y-auto h-full w-full z-50">
          <div className="relative top-20 mx-auto p-5 border w-11/12 md:w-3/4 lg:w-1/2 shadow-lg rounded-md bg-white">
            <div className="mt-3">
              <div className="flex items-center justify-between mb-4">
                <h3 className="text-lg font-medium text-gray-900">
                  Detalle del Documento
                </h3>
                <button
                  onClick={() => setShowDetailModal(false)}
                  className="text-gray-400 hover:text-gray-600"
                >
                  ×
                </button>
              </div>

              <div className="space-y-4">
                <div className="grid grid-cols-2 gap-4">
                  <div>
                    <label className="block text-sm font-medium text-gray-700">ID</label>
                    <p className="mt-1 text-sm text-gray-900">{selectedDocument.id}</p>
                  </div>
                  <div>
                    <label className="block text-sm font-medium text-gray-700">Archivo</label>
                    <p className="mt-1 text-sm text-gray-900">{selectedDocument.filename}</p>
                  </div>
                  <div>
                    <label className="block text-sm font-medium text-gray-700">Estado</label>
                    <span className={`inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-medium ${getStatusColor(selectedDocument.status)}`}>
                      {selectedDocument.status}
                    </span>
                  </div>
                  <div>
                    <label className="block text-sm font-medium text-gray-700">Protocolo</label>
                    <p className="mt-1 text-sm text-gray-900">{selectedDocument.protocol?.toUpperCase()}</p>
                  </div>
                  <div>
                    <label className="block text-sm font-medium text-gray-700">Tipo</label>
                    <p className="mt-1 text-sm text-gray-900">{selectedDocument.documentType}</p>
                  </div>
                  <div>
                    <label className="block text-sm font-medium text-gray-700">Fecha de Creación</label>
                    <p className="mt-1 text-sm text-gray-900">
                      {selectedDocument.createdAt ? new Date(selectedDocument.createdAt).toLocaleString() : 'N/A'}
                    </p>
                  </div>
                </div>

                {selectedDocument.content && (
                  <div>
                    <label className="block text-sm font-medium text-gray-700 mb-2">Contenido</label>
                    <div className="bg-gray-50 rounded-md p-4 max-h-64 overflow-y-auto">
                      <pre className="text-sm text-gray-800 whitespace-pre-wrap">
                        {selectedDocument.content}
                      </pre>
                    </div>
                  </div>
                )}

                {selectedDocument.errorMessage && (
                  <div>
                    <label className="block text-sm font-medium text-red-700 mb-2">Mensaje de Error</label>
                    <div className="bg-red-50 rounded-md p-4 border border-red-200">
                      <p className="text-sm text-red-800">{selectedDocument.errorMessage}</p>
                    </div>
                  </div>
                )}
              </div>

              <div className="flex justify-end space-x-3 mt-6">
                <button
                  onClick={() => setShowDetailModal(false)}
                  className="px-4 py-2 text-sm font-medium text-gray-700 bg-white border border-gray-300 rounded-md hover:bg-gray-50"
                >
                  Cerrar
                </button>
                {selectedDocument.status === 'pending' && (
                  <button
                    onClick={() => {
                      handleProcessDocument(selectedDocument.id);
                      setShowDetailModal(false);
                    }}
                    className="px-4 py-2 text-sm font-medium text-white bg-blue-600 rounded-md hover:bg-blue-700"
                  >
                    Procesar Documento
                  </button>
                )}
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}