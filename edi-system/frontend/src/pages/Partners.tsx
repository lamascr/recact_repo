import React, { useState, useEffect } from 'react';
import {
  Users,
  Plus,
  Search,
  Filter,
  Edit,
  Trash2,
  TestTube,
  CheckCircle,
  XCircle,
  AlertCircle,
  Settings,
  Globe,
  Mail,
  Phone,
  MapPin,
  Activity,
  RefreshCw,
  MoreVertical
} from 'lucide-react';
import { useEDISystem } from '../contexts/EDISystemContext';

interface PartnerFormData {
  name: string;
  type: string;
  status: string;
  email: string;
  phone: string;
  address: string;
  website: string;
  description: string;
  ediConfig: {
    protocol: string;
    version: string;
    characterSet: string;
    encoding: string;
    testMode: boolean;
    endpoint: string;
    authentication: {
      type: string;
      credentials: any;
    };
  };
}

interface PartnerFilters {
  search: string;
  status: string;
  type: string;
}

export function Partners() {
  const {
    state,
    loadPartners,
    createPartner,
    updatePartner,
    deletePartner,
    testPartnerConnection
  } = useEDISystem();

  const [showFormModal, setShowFormModal] = useState(false);
  const [showTestModal, setShowTestModal] = useState(false);
  const [showConfigModal, setShowConfigModal] = useState(false);
  const [editingPartner, setEditingPartner] = useState<any>(null);
  const [testingPartner, setTestingPartner] = useState<any>(null);
  const [testingResult, setTestingResult] = useState<any>(null);
  const [testing, setTesting] = useState(false);
  
  const [filters, setFilters] = useState<PartnerFilters>({
    search: '',
    status: '',
    type: ''
  });

  const [formData, setFormData] = useState<PartnerFormData>({
    name: '',
    type: '',
    status: 'active',
    email: '',
    phone: '',
    address: '',
    website: '',
    description: '',
    ediConfig: {
      protocol: 'edifact',
      version: 'D96A',
      characterSet: 'ASCII',
      encoding: '7-bit',
      testMode: false,
      endpoint: '',
      authentication: {
        type: 'none',
        credentials: {}
      }
    }
  });

  // Cargar partners al montar el componente
  useEffect(() => {
    loadPartners(filters);
  }, [filters]);

  // Resetear formulario
  const resetForm = () => {
    setFormData({
      name: '',
      type: '',
      status: 'active',
      email: '',
      phone: '',
      address: '',
      website: '',
      description: '',
      ediConfig: {
        protocol: 'edifact',
        version: 'D96A',
        characterSet: 'ASCII',
        encoding: '7-bit',
        testMode: false,
        endpoint: '',
        authentication: {
          type: 'none',
          credentials: {}
        }
      }
    });
    setEditingPartner(null);
  };

  // Abrir formulario para nuevo partner
  const handleNewPartner = () => {
    resetForm();
    setShowFormModal(true);
  };

  // Abrir formulario para editar partner
  const handleEditPartner = (partner: any) => {
    setFormData({
      name: partner.name || '',
      type: partner.type || '',
      status: partner.status || 'active',
      email: partner.email || '',
      phone: partner.phone || '',
      address: partner.address || '',
      website: partner.website || '',
      description: partner.description || '',
      ediConfig: partner.ediConfig || {
        protocol: 'edifact',
        version: 'D96A',
        characterSet: 'ASCII',
        encoding: '7-bit',
        testMode: false,
        endpoint: '',
        authentication: {
          type: 'none',
          credentials: {}
        }
      }
    });
    setEditingPartner(partner);
    setShowFormModal(true);
  };

  // Guardar partner
  const handleSavePartner = async (e: React.FormEvent) => {
    e.preventDefault();
    
    try {
      if (editingPartner) {
        await updatePartner(editingPartner.id, formData);
      } else {
        await createPartner(formData);
      }
      
      setShowFormModal(false);
      resetForm();
      loadPartners(filters);
      
    } catch (error: any) {
      alert('Error al guardar partner: ' + error.message);
    }
  };

  // Eliminar partner
  const handleDeletePartner = async (id: string) => {
    if (window.confirm('¿Está seguro de que desea eliminar este partner?')) {
      try {
        await deletePartner(id);
        loadPartners(filters);
      } catch (error: any) {
        alert('Error al eliminar partner: ' + error.message);
      }
    }
  };

  // Probar conexión con partner
  const handleTestConnection = async (partner: any) => {
    setTestingPartner(partner);
    setShowTestModal(true);
    setTestingResult(null);
    setTesting(true);

    try {
      const result = await testPartnerConnection(partner.id);
      setTestingResult({
        success: true,
        message: 'Conexión exitosa',
        details: result
      });
    } catch (error: any) {
      setTestingResult({
        success: false,
        message: error.message,
        details: error.response?.data
      });
    } finally {
      setTesting(false);
    }
  };

  // Obtener color del estado
  const getStatusColor = (status: string) => {
    switch (status) {
      case 'active': return 'text-green-600 bg-green-100';
      case 'inactive': return 'text-gray-600 bg-gray-100';
      case 'testing': return 'text-blue-600 bg-blue-100';
      case 'error': return 'text-red-600 bg-red-100';
      default: return 'text-gray-600 bg-gray-100';
    }
  };

  // Obtener icono del tipo
  const getTypeIcon = (type: string) => {
    switch (type) {
      case 'supplier': return '🏭';
      case 'customer': return '🏪';
      case 'logistics': return '🚚';
      case 'bank': return '🏦';
      case 'government': return '🏛️';
      default: return '🏢';
    }
  };

  // Filtrar partners localmente
  const filteredPartners = state.partners.filter((partner: any) => {
    const matchesSearch = !filters.search || 
      partner.name?.toLowerCase().includes(filters.search.toLowerCase()) ||
      partner.email?.toLowerCase().includes(filters.search.toLowerCase());
    
    const matchesStatus = !filters.status || partner.status === filters.status;
    const matchesType = !filters.type || partner.type === filters.type;
    
    return matchesSearch && matchesStatus && matchesType;
  });

  const statusOptions = [
    { value: '', label: 'Todos los estados' },
    { value: 'active', label: 'Activo' },
    { value: 'inactive', label: 'Inactivo' },
    { value: 'testing', label: 'En Pruebas' },
    { value: 'error', label: 'Error' }
  ];

  const typeOptions = [
    { value: '', label: 'Todos los tipos' },
    { value: 'supplier', label: 'Proveedor' },
    { value: 'customer', label: 'Cliente' },
    { value: 'logistics', label: 'Logística' },
    { value: 'bank', label: 'Banco' },
    { value: 'government', label: 'Gobierno' },
    { value: 'other', label: 'Otro' }
  ];

  const protocolOptions = [
    { value: 'edifact', label: 'EDIFACT' },
    { value: 'x12', label: 'ANSI X12' },
    { value: 'xml', label: 'XML' },
    { value: 'json', label: 'JSON' }
  ];

  const versionOptions = [
    { value: 'D96A', label: 'D96A' },
    { value: 'D01B', label: 'D01B' },
    { value: 'D03A', label: 'D03A' },
    { value: 'D05A', label: 'D05A' },
    { value: '4010', label: '4010' },
    { value: '5010', label: '5010' },
    { value: '5020', label: '5020' }
  ];

  const authTypeOptions = [
    { value: 'none', label: 'Sin autenticación' },
    { value: 'basic', label: 'Autenticación básica' },
    { value: 'oauth', label: 'OAuth' },
    { value: 'api-key', label: 'API Key' },
    { value: 'certificate', label: 'Certificado' }
  ];

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-bold text-gray-900">Partners Comerciales</h1>
          <p className="text-gray-600">Gestiona tus socios comerciales y configuraciones EDI</p>
        </div>
        <button
          onClick={handleNewPartner}
          className="flex items-center px-4 py-2 text-sm font-medium text-white bg-blue-600 rounded-lg hover:bg-blue-700"
        >
          <Plus className="h-4 w-4 mr-2" />
          Nuevo Partner
        </button>
      </div>

      {/* Filtros */}
      <div className="bg-white rounded-lg shadow-sm border border-gray-200 p-6">
        <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
          {/* Búsqueda */}
          <div>
            <div className="relative">
              <Search className="absolute left-3 top-1/2 transform -translate-y-1/2 h-4 w-4 text-gray-400" />
              <input
                type="text"
                placeholder="Buscar partners..."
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

          {/* Tipo */}
          <div>
            <select
              value={filters.type}
              onChange={(e) => setFilters({ ...filters, type: e.target.value })}
              className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent"
            >
              {typeOptions.map(option => (
                <option key={option.value} value={option.value}>
                  {option.label}
                </option>
              ))}
            </select>
          </div>
        </div>
      </div>

      {/* Lista de partners */}
      <div className="bg-white rounded-lg shadow-sm border border-gray-200">
        <div className="px-6 py-4 border-b border-gray-200">
          <h3 className="text-lg font-medium text-gray-900">
            Partners ({filteredPartners.length})
          </h3>
        </div>

        {state.partnersLoading ? (
          <div className="flex items-center justify-center py-12">
            <RefreshCw className="h-8 w-8 animate-spin text-blue-600" />
            <span className="ml-2 text-gray-600">Cargando partners...</span>
          </div>
        ) : filteredPartners.length === 0 ? (
          <div className="text-center py-12">
            <Users className="mx-auto h-12 w-12 text-gray-400" />
            <h3 className="mt-2 text-sm font-medium text-gray-900">No hay partners</h3>
            <p className="mt-1 text-sm text-gray-500">
              {Object.values(filters).some(f => f) 
                ? 'No se encontraron partners con los filtros aplicados.'
                : 'Comience agregando un nuevo partner comercial.'
              }
            </p>
            {!Object.values(filters).some(f => f) && (
              <div className="mt-6">
                <button
                  onClick={handleNewPartner}
                  className="inline-flex items-center px-4 py-2 border border-transparent shadow-sm text-sm font-medium rounded-md text-white bg-blue-600 hover:bg-blue-700"
                >
                  <Plus className="h-4 w-4 mr-2" />
                  Nuevo Partner
                </button>
              </div>
            )}
          </div>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6 p-6">
            {filteredPartners.map((partner: any) => (
              <div key={partner.id} className="bg-white border border-gray-200 rounded-lg shadow-sm hover:shadow-md transition-shadow">
                <div className="p-6">
                  <div className="flex items-center justify-between mb-4">
                    <div className="flex items-center">
                      <span className="text-2xl mr-3">{getTypeIcon(partner.type)}</span>
                      <div>
                        <h3 className="text-lg font-medium text-gray-900">{partner.name}</h3>
                        <p className="text-sm text-gray-500">{partner.type}</p>
                      </div>
                    </div>
                    <div className="relative">
                      <button className="text-gray-400 hover:text-gray-600">
                        <MoreVertical className="h-5 w-5" />
                      </button>
                    </div>
                  </div>

                  <div className="space-y-2 mb-4">
                    {partner.email && (
                      <div className="flex items-center text-sm text-gray-600">
                        <Mail className="h-4 w-4 mr-2" />
                        {partner.email}
                      </div>
                    )}
                    {partner.phone && (
                      <div className="flex items-center text-sm text-gray-600">
                        <Phone className="h-4 w-4 mr-2" />
                        {partner.phone}
                      </div>
                    )}
                    {partner.website && (
                      <div className="flex items-center text-sm text-gray-600">
                        <Globe className="h-4 w-4 mr-2" />
                        <a href={partner.website} target="_blank" rel="noopener noreferrer" className="text-blue-600 hover:text-blue-800">
                          {partner.website}
                        </a>
                      </div>
                    )}
                  </div>

                  <div className="flex items-center justify-between mb-4">
                    <span className={`inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-medium ${getStatusColor(partner.status)}`}>
                      {partner.status === 'active' && 'Activo'}
                      {partner.status === 'inactive' && 'Inactivo'}
                      {partner.status === 'testing' && 'En Pruebas'}
                      {partner.status === 'error' && 'Error'}
                    </span>
                    
                    {partner.ediConfig?.protocol && (
                      <span className="text-xs text-gray-500 bg-gray-100 px-2 py-1 rounded">
                        {partner.ediConfig.protocol.toUpperCase()}
                      </span>
                    )}
                  </div>

                  <div className="flex justify-between">
                    <button
                      onClick={() => handleTestConnection(partner)}
                      className="flex items-center px-3 py-2 text-sm font-medium text-blue-700 bg-blue-50 rounded-md hover:bg-blue-100"
                    >
                      <TestTube className="h-4 w-4 mr-1" />
                      Probar
                    </button>
                    <button
                      onClick={() => handleEditPartner(partner)}
                      className="flex items-center px-3 py-2 text-sm font-medium text-gray-700 bg-gray-50 rounded-md hover:bg-gray-100"
                    >
                      <Edit className="h-4 w-4 mr-1" />
                      Editar
                    </button>
                    <button
                      onClick={() => handleDeletePartner(partner.id)}
                      className="flex items-center px-3 py-2 text-sm font-medium text-red-700 bg-red-50 rounded-md hover:bg-red-100"
                    >
                      <Trash2 className="h-4 w-4 mr-1" />
                      Eliminar
                    </button>
                  </div>
                </div>
              </div>
            ))}
          </div>
        )}
      </div>

      {/* Modal de formulario de partner */}
      {showFormModal && (
        <div className="fixed inset-0 bg-gray-600 bg-opacity-50 overflow-y-auto h-full w-full z-50">
          <div className="relative top-10 mx-auto p-5 border w-11/12 md:w-3/4 lg:w-2/3 shadow-lg rounded-md bg-white">
            <div className="mt-3">
              <h3 className="text-lg font-medium text-gray-900 mb-4">
                {editingPartner ? 'Editar Partner' : 'Nuevo Partner'}
              </h3>

              <form onSubmit={handleSavePartner} className="space-y-6">
                <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                  {/* Información básica */}
                  <div className="space-y-4">
                    <h4 className="text-md font-medium text-gray-900">Información Básica</h4>
                    
                    <div>
                      <label className="block text-sm font-medium text-gray-700">Nombre *</label>
                      <input
                        type="text"
                        required
                        value={formData.name}
                        onChange={(e) => setFormData({ ...formData, name: e.target.value })}
                        className="mt-1 block w-full border border-gray-300 rounded-md px-3 py-2 focus:outline-none focus:ring-blue-500 focus:border-blue-500"
                      />
                    </div>

                    <div>
                      <label className="block text-sm font-medium text-gray-700">Tipo *</label>
                      <select
                        required
                        value={formData.type}
                        onChange={(e) => setFormData({ ...formData, type: e.target.value })}
                        className="mt-1 block w-full border border-gray-300 rounded-md px-3 py-2 focus:outline-none focus:ring-blue-500 focus:border-blue-500"
                      >
                        <option value="">Seleccionar tipo</option>
                        {typeOptions.slice(1).map(option => (
                          <option key={option.value} value={option.value}>
                            {option.label}
                          </option>
                        ))}
                      </select>
                    </div>

                    <div>
                      <label className="block text-sm font-medium text-gray-700">Estado</label>
                      <select
                        value={formData.status}
                        onChange={(e) => setFormData({ ...formData, status: e.target.value })}
                        className="mt-1 block w-full border border-gray-300 rounded-md px-3 py-2 focus:outline-none focus:ring-blue-500 focus:border-blue-500"
                      >
                        {statusOptions.slice(1).map(option => (
                          <option key={option.value} value={option.value}>
                            {option.label}
                          </option>
                        ))}
                      </select>
                    </div>

                    <div>
                      <label className="block text-sm font-medium text-gray-700">Email</label>
                      <input
                        type="email"
                        value={formData.email}
                        onChange={(e) => setFormData({ ...formData, email: e.target.value })}
                        className="mt-1 block w-full border border-gray-300 rounded-md px-3 py-2 focus:outline-none focus:ring-blue-500 focus:border-blue-500"
                      />
                    </div>

                    <div>
                      <label className="block text-sm font-medium text-gray-700">Teléfono</label>
                      <input
                        type="tel"
                        value={formData.phone}
                        onChange={(e) => setFormData({ ...formData, phone: e.target.value })}
                        className="mt-1 block w-full border border-gray-300 rounded-md px-3 py-2 focus:outline-none focus:ring-blue-500 focus:border-blue-500"
                      />
                    </div>

                    <div>
                      <label className="block text-sm font-medium text-gray-700">Sitio Web</label>
                      <input
                        type="url"
                        value={formData.website}
                        onChange={(e) => setFormData({ ...formData, website: e.target.value })}
                        className="mt-1 block w-full border border-gray-300 rounded-md px-3 py-2 focus:outline-none focus:ring-blue-500 focus:border-blue-500"
                      />
                    </div>

                    <div>
                      <label className="block text-sm font-medium text-gray-700">Dirección</label>
                      <textarea
                        rows={3}
                        value={formData.address}
                        onChange={(e) => setFormData({ ...formData, address: e.target.value })}
                        className="mt-1 block w-full border border-gray-300 rounded-md px-3 py-2 focus:outline-none focus:ring-blue-500 focus:border-blue-500"
                      />
                    </div>

                    <div>
                      <label className="block text-sm font-medium text-gray-700">Descripción</label>
                      <textarea
                        rows={3}
                        value={formData.description}
                        onChange={(e) => setFormData({ ...formData, description: e.target.value })}
                        className="mt-1 block w-full border border-gray-300 rounded-md px-3 py-2 focus:outline-none focus:ring-blue-500 focus:border-blue-500"
                      />
                    </div>
                  </div>

                  {/* Configuración EDI */}
                  <div className="space-y-4">
                    <h4 className="text-md font-medium text-gray-900">Configuración EDI</h4>
                    
                    <div>
                      <label className="block text-sm font-medium text-gray-700">Protocolo *</label>
                      <select
                        required
                        value={formData.ediConfig.protocol}
                        onChange={(e) => setFormData({
                          ...formData,
                          ediConfig: { ...formData.ediConfig, protocol: e.target.value }
                        })}
                        className="mt-1 block w-full border border-gray-300 rounded-md px-3 py-2 focus:outline-none focus:ring-blue-500 focus:border-blue-500"
                      >
                        {protocolOptions.map(option => (
                          <option key={option.value} value={option.value}>
                            {option.label}
                          </option>
                        ))}
                      </select>
                    </div>

                    <div>
                      <label className="block text-sm font-medium text-gray-700">Versión</label>
                      <select
                        value={formData.ediConfig.version}
                        onChange={(e) => setFormData({
                          ...formData,
                          ediConfig: { ...formData.ediConfig, version: e.target.value }
                        })}
                        className="mt-1 block w-full border border-gray-300 rounded-md px-3 py-2 focus:outline-none focus:ring-blue-500 focus:border-blue-500"
                      >
                        {versionOptions.map(option => (
                          <option key={option.value} value={option.value}>
                            {option.label}
                          </option>
                        ))}
                      </select>
                    </div>

                    <div>
                      <label className="block text-sm font-medium text-gray-700">Conjunto de Caracteres</label>
                      <select
                        value={formData.ediConfig.characterSet}
                        onChange={(e) => setFormData({
                          ...formData,
                          ediConfig: { ...formData.ediConfig, characterSet: e.target.value }
                        })}
                        className="mt-1 block w-full border border-gray-300 rounded-md px-3 py-2 focus:outline-none focus:ring-blue-500 focus:border-blue-500"
                      >
                        <option value="ASCII">ASCII</option>
                        <option value="UTF-8">UTF-8</option>
                        <option value="ISO-8859-1">ISO-8859-1</option>
                      </select>
                    </div>

                    <div>
                      <label className="block text-sm font-medium text-gray-700">Codificación</label>
                      <select
                        value={formData.ediConfig.encoding}
                        onChange={(e) => setFormData({
                          ...formData,
                          ediConfig: { ...formData.ediConfig, encoding: e.target.value }
                        })}
                        className="mt-1 block w-full border border-gray-300 rounded-md px-3 py-2 focus:outline-none focus:ring-blue-500 focus:border-blue-500"
                      >
                        <option value="7-bit">7-bit</option>
                        <option value="8-bit">8-bit</option>
                      </select>
                    </div>

                    <div>
                      <label className="block text-sm font-medium text-gray-700">Endpoint</label>
                      <input
                        type="url"
                        value={formData.ediConfig.endpoint}
                        onChange={(e) => setFormData({
                          ...formData,
                          ediConfig: { ...formData.ediConfig, endpoint: e.target.value }
                        })}
                        placeholder="https://partner-api.com/edi"
                        className="mt-1 block w-full border border-gray-300 rounded-md px-3 py-2 focus:outline-none focus:ring-blue-500 focus:border-blue-500"
                      />
                    </div>

                    <div>
                      <label className="block text-sm font-medium text-gray-700">Tipo de Autenticación</label>
                      <select
                        value={formData.ediConfig.authentication.type}
                        onChange={(e) => setFormData({
                          ...formData,
                          ediConfig: {
                            ...formData.ediConfig,
                            authentication: { ...formData.ediConfig.authentication, type: e.target.value }
                          }
                        })}
                        className="mt-1 block w-full border border-gray-300 rounded-md px-3 py-2 focus:outline-none focus:ring-blue-500 focus:border-blue-500"
                      >
                        {authTypeOptions.map(option => (
                          <option key={option.value} value={option.value}>
                            {option.label}
                          </option>
                        ))}
                      </select>
                    </div>

                    <div className="flex items-center">
                      <input
                        type="checkbox"
                        id="testMode"
                        checked={formData.ediConfig.testMode}
                        onChange={(e) => setFormData({
                          ...formData,
                          ediConfig: { ...formData.ediConfig, testMode: e.target.checked }
                        })}
                        className="h-4 w-4 text-blue-600 focus:ring-blue-500 border-gray-300 rounded"
                      />
                      <label htmlFor="testMode" className="ml-2 block text-sm text-gray-700">
                        Modo de prueba
                      </label>
                    </div>
                  </div>
                </div>

                <div className="flex justify-end space-x-3 pt-6 border-t border-gray-200">
                  <button
                    type="button"
                    onClick={() => {
                      setShowFormModal(false);
                      resetForm();
                    }}
                    className="px-4 py-2 text-sm font-medium text-gray-700 bg-white border border-gray-300 rounded-md hover:bg-gray-50"
                  >
                    Cancelar
                  </button>
                  <button
                    type="submit"
                    className="px-4 py-2 text-sm font-medium text-white bg-blue-600 rounded-md hover:bg-blue-700"
                  >
                    {editingPartner ? 'Actualizar' : 'Crear'} Partner
                  </button>
                </div>
              </form>
            </div>
          </div>
        </div>
      )}

      {/* Modal de prueba de conexión */}
      {showTestModal && (
        <div className="fixed inset-0 bg-gray-600 bg-opacity-50 overflow-y-auto h-full w-full z-50">
          <div className="relative top-20 mx-auto p-5 border w-96 shadow-lg rounded-md bg-white">
            <div className="mt-3">
              <h3 className="text-lg font-medium text-gray-900 mb-4">
                Probar Conexión
              </h3>
              
              {testingPartner && (
                <div className="mb-4">
                  <p className="text-sm text-gray-600">
                    Probando conexión con: <strong>{testingPartner.name}</strong>
                  </p>
                </div>
              )}

              {testing && (
                <div className="flex items-center justify-center py-8">
                  <RefreshCw className="h-8 w-8 animate-spin text-blue-600" />
                  <span className="ml-2 text-gray-600">Probando conexión...</span>
                </div>
              )}

              {testingResult && !testing && (
                <div className={`p-4 rounded-md ${
                  testingResult.success ? 'bg-green-50 border border-green-200' : 'bg-red-50 border border-red-200'
                }`}>
                  <div className="flex items-center">
                    {testingResult.success ? (
                      <CheckCircle className="h-5 w-5 text-green-400" />
                    ) : (
                      <XCircle className="h-5 w-5 text-red-400" />
                    )}
                    <h4 className={`ml-2 text-sm font-medium ${
                      testingResult.success ? 'text-green-800' : 'text-red-800'
                    }`}>
                      {testingResult.message}
                    </h4>
                  </div>
                  
                  {testingResult.details && (
                    <div className="mt-2 text-sm text-gray-700">
                      <pre className="whitespace-pre-wrap">
                        {JSON.stringify(testingResult.details, null, 2)}
                      </pre>
                    </div>
                  )}
                </div>
              )}

              <div className="flex justify-end space-x-3 mt-6">
                <button
                  onClick={() => {
                    setShowTestModal(false);
                    setTestingResult(null);
                    setTestingPartner(null);
                  }}
                  className="px-4 py-2 text-sm font-medium text-gray-700 bg-white border border-gray-300 rounded-md hover:bg-gray-50"
                >
                  Cerrar
                </button>
                {!testing && (
                  <button
                    onClick={() => handleTestConnection(testingPartner)}
                    className="px-4 py-2 text-sm font-medium text-white bg-blue-600 rounded-md hover:bg-blue-700"
                  >
                    Probar Nuevamente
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