import { useEffect, useState } from 'react';
import { supabase } from '../lib/supabase';
import { 
  QrCode, 
  Download, 
  Search, 
  RefreshCw, 
  Printer, 
  Settings, 
  Palette, 
  FileImage, 
  Archive, 
  Clock,
  BarChart3,
  AlertTriangle,
  Zap,
  Eye,
  Plus,
  Trash2,
  Copy,
  ExternalLink,
  Shield,
  Timer,
  TrendingUp,
  CheckCircle
} from 'lucide-react';

interface Product {
  id: string;
  sku: string;
  name: string;
  locations?: {
    name: string;
  };
  specifications?: {
    pressure_rating?: string;
    material?: string;
    connection_type?: string;
  };
  inventory?: {
    stock_current?: number;
    stock_minimum?: number;
    warehouse_zone?: string;
  };
  contact?: {
    manufacturer?: string;
    supplier?: string;
    warranty_info?: string;
  };
}

interface QRCodeData {
  id: string;
  product_id: string;
  qr_code_data: string;
  qr_code_image: string;
  barcode_data: string;
  barcode_image: string;
  generated_at: string;
  print_count: number;
  last_printed_at?: string;
  template_used?: string;
  customizations?: QRCustomizations;
}

interface QRCustomizations {
  size: '128' | '256' | '512' | '1024';
  errorCorrectionLevel: 'L' | 'M' | 'Q' | 'H';
  colors: {
    foreground: string;
    background: string;
    margin: number;
  };
  format: 'SVG' | 'PNG' | 'JPG' | 'PDF';
  logo?: boolean;
  template: 'empresarial' | 'industrial' | 'compacto' | 'completo';
}

interface DynamicQR {
  type: 'url' | 'contact' | 'inventory' | 'report';
  url?: string;
  contactInfo?: any;
  inventoryCommand?: string;
  reportType?: string;
}

interface PrintHistory {
  id: string;
  qr_code_id: string;
  printed_at: string;
  user_id?: string;
  template_used: string;
  customizations?: QRCustomizations;
}

interface UsageStats {
  product_id: string;
  total_prints: number;
  last_print: string;
  effectiveness_score: number;
}

const QR_TEMPLATES = {
  empresarial: {
    name: 'Template Empresarial',
    description: 'Logo + colores corporativos',
    colors: { foreground: '#1e40af', background: '#ffffff', margin: 4 },
    logo: true,
    size: '256' as const,
    errorCorrectionLevel: 'Q' as const,
    format: 'SVG' as const
  },
  industrial: {
    name: 'Template Industrial',
    description: 'Solo QR, alta durabilidad',
    colors: { foreground: '#000000', background: '#ffffff', margin: 8 },
    logo: false,
    size: '512' as const,
    errorCorrectionLevel: 'H' as const,
    format: 'SVG' as const
  },
  compacto: {
    name: 'Template Compacto',
    description: 'QR pequeño con datos mínimos',
    colors: { foreground: '#374151', background: '#f9fafb', margin: 2 },
    logo: false,
    size: '128' as const,
    errorCorrectionLevel: 'L' as const,
    format: 'SVG' as const
  },
  completo: {
    name: 'Template Completo',
    description: 'QR grande con toda la información',
    colors: { foreground: '#059669', background: '#ffffff', margin: 6 },
    logo: true,
    size: '1024' as const,
    errorCorrectionLevel: 'M' as const,
    format: 'SVG' as const
  }
};

export default function QRCodesPage() {
  const [products, setProducts] = useState<Product[]>([]);
  const [qrCodes, setQRCodes] = useState<QRCodeData[]>([]);
  const [printHistory, setPrintHistory] = useState<PrintHistory[]>([]);
  const [usageStats, setUsageStats] = useState<UsageStats[]>([]);
  const [loading, setLoading] = useState(true);
  const [generating, setGenerating] = useState(false);
  const [searchTerm, setSearchTerm] = useState('');
  const [selectedProduct, setSelectedProduct] = useState<string | null>(null);
  const [selectedQR, setSelectedQR] = useState<QRCodeData | null>(null);
  
  // Estados para personalización avanzada
  const [customizations, setCustomizations] = useState<QRCustomizations>({
    size: '256',
    errorCorrectionLevel: 'M',
    colors: {
      foreground: '#000000',
      background: '#ffffff',
      margin: 4
    },
    format: 'SVG',
    template: 'industrial'
  });
  
  const [activeTab, setActiveTab] = useState<'generate' | 'templates' | 'batch' | 'dynamic' | 'stats'>('generate');
  const [selectedTemplate, setSelectedTemplate] = useState<keyof typeof QR_TEMPLATES>('industrial');
  const [batchMode, setBatchMode] = useState(false);
  const [batchProducts, setBatchProducts] = useState<string[]>([]);
  const [showCustomizer, setShowCustomizer] = useState(false);
  const [dynamicQR, setDynamicQR] = useState<DynamicQR>({
    type: 'url'
  });
  const [previewQR, setPreviewQR] = useState<string>('');
  const [scheduledGeneration, setScheduledGeneration] = useState(false);

  useEffect(() => {
    fetchData();
    fetchPrintHistory();
    fetchUsageStats();
  }, []);

  useEffect(() => {
    if (selectedProduct) {
      generatePreviewQR();
    }
  }, [selectedProduct, customizations]);

  const fetchData = async () => {
    try {
      const { data: productsData, error: productsError } = await supabase
        .from('products')
        .select('*')
        .order('name');

      if (productsError) throw productsError;
      setProducts(productsData as any || []);

      const { data: qrData, error: qrError } = await supabase
        .from('product_qr_codes')
        .select('*')
        .order('generated_at', { ascending: false });

      if (qrError) throw qrError;
      setQRCodes(qrData || []);
    } catch (error) {
      console.error('Error fetching data:', error);
    } finally {
      setLoading(false);
    }
  };

  const fetchPrintHistory = async () => {
    try {
      const { data, error } = await supabase
        .from('qr_print_history')
        .select('*')
        .order('printed_at', { ascending: false })
        .limit(50);

      if (error && error.code !== 'PGRST116') throw error;
      setPrintHistory(data || []);
    } catch (error) {
      console.error('Error fetching print history:', error);
    }
  };

  const fetchUsageStats = async () => {
    try {
      const { data, error } = await supabase
        .from('product_qr_codes')
        .select('product_id, print_count, last_printed_at')
        .order('print_count', { ascending: false });

      if (error) throw error;
      
      const stats = data?.map(qr => ({
        product_id: qr.product_id,
        total_prints: qr.print_count,
        last_print: qr.last_printed_at || '',
        effectiveness_score: qr.print_count > 10 ? 100 : qr.print_count * 10
      })) || [];
      
      setUsageStats(stats);
    } catch (error) {
      console.error('Error fetching usage stats:', error);
    }
  };

  const generatePreviewQR = async () => {
    const product = products.find(p => p.id === selectedProduct);
    if (!product) return;

    try {
      const enhancedData = buildEnhancedQRData(product);
      
      const { data, error } = await supabase.functions.invoke('generate-qr-preview', {
        body: {
          data: enhancedData,
          customizations
        }
      });

      if (error) throw error;
      setPreviewQR(data.preview_image);
    } catch (error) {
      console.error('Error generating preview:', error);
    }
  };

  const buildEnhancedQRData = (product: Product) => {
    return {
      sku: product.sku,
      name: product.name,
      location: product.locations?.name || '',
      specifications: {
        pressure_rating: product.specifications?.pressure_rating || 'N/A',
        material: product.specifications?.material || 'N/A',
        connection_type: product.specifications?.connection_type || 'N/A'
      },
      inventory: {
        stock_current: product.inventory?.stock_current || 0,
        stock_minimum: product.inventory?.stock_minimum || 0,
        warehouse_zone: product.inventory?.warehouse_zone || 'N/A'
      },
      contact: {
        manufacturer: product.contact?.manufacturer || 'N/A',
        supplier: product.contact?.supplier || 'N/A',
        warranty_info: product.contact?.warranty_info || 'N/A'
      },
      timestamp: new Date().toISOString()
    };
  };

  const generateQRCode = async (productId: string) => {
    setGenerating(true);
    try {
      const product = products.find(p => p.id === productId);
      if (!product) return;

      const enhancedData = buildEnhancedQRData(product);

      const { data, error } = await supabase.functions.invoke('generate-qr-code', {
        body: {
          product_id: productId,
          sku: product.sku,
          name: product.name,
          location: product.locations?.name || '',
          specifications: enhancedData.specifications,
          inventory: enhancedData.inventory,
          contact: enhancedData.contact,
          customizations,
          template: customizations.template
        }
      });

      if (error) throw error;

      await fetchData();
      setSelectedQR(data.data);
      alert('Código QR generado exitosamente');
    } catch (error) {
      console.error('Error generating QR:', error);
      alert('Error al generar el código QR');
    } finally {
      setGenerating(false);
    }
  };

  const generateBatchQRCodes = async () => {
    if (batchProducts.length === 0) {
      alert('Selecciona al menos un producto para la generación masiva');
      return;
    }

    if (!confirm(`¿Deseas generar códigos QR para ${batchProducts.length} productos?`)) {
      return;
    }

    setGenerating(true);
    try {
      let successCount = 0;
      let errorCount = 0;

      for (const productId of batchProducts) {
        try {
          await generateQRCode(productId);
          successCount++;
          // Pausa para no sobrecargar la API
          await new Promise(resolve => setTimeout(resolve, 1000));
        } catch (error) {
          errorCount++;
          console.error(`Error generating QR for product ${productId}:`, error);
        }
      }

      alert(`Generación masiva completada: ${successCount} exitosos, ${errorCount} errores`);
      setBatchProducts([]);
      setBatchMode(false);
    } catch (error) {
      console.error('Error in batch generation:', error);
      alert('Error en la generación masiva');
    } finally {
      setGenerating(false);
    }
  };

  const exportBatchAsZip = async () => {
    if (batchProducts.length === 0) {
      alert('Selecciona productos para exportar');
      return;
    }

    try {
      const { data, error } = await supabase.functions.invoke('export-qr-batch', {
        body: {
          product_ids: batchProducts,
          customizations,
          format: customizations.format
        }
      });

      if (error) throw error;

      // Descargar archivo ZIP
      const link = document.createElement('a');
      link.href = data.zip_url;
      link.download = `qr_codes_batch_${new Date().toISOString().split('T')[0]}.zip`;
      link.click();
    } catch (error) {
      console.error('Error exporting batch:', error);
      alert('Error al exportar códigos QR');
    }
  };

  const generateDynamicQR = async () => {
    setGenerating(true);
    try {
      let qrData = '';

      switch (dynamicQR.type) {
        case 'url':
          qrData = dynamicQR.url || '';
          break;
        case 'contact':
          qrData = JSON.stringify(dynamicQR.contactInfo);
          break;
        case 'inventory':
          qrData = JSON.stringify({ command: dynamicQR.inventoryCommand });
          break;
        case 'report':
          qrData = JSON.stringify({ 
            type: 'report', 
            report: dynamicQR.reportType,
            timestamp: new Date().toISOString()
          });
          break;
      }

      const { data, error } = await supabase.functions.invoke('generate-dynamic-qr', {
        body: {
          data: qrData,
          type: dynamicQR.type,
          customizations
        }
      });

      if (error) throw error;

      // Descargar QR dinámico
      const link = document.createElement('a');
      link.href = data.qr_url;
      link.download = `dynamic_qr_${dynamicQR.type}_${Date.now()}.${customizations.format.toLowerCase()}`;
      link.click();
    } catch (error) {
      console.error('Error generating dynamic QR:', error);
      alert('Error al generar QR dinámico');
    } finally {
      setGenerating(false);
    }
  };

  const scheduleBatchGeneration = () => {
    const scheduledTime = new Date(Date.now() + 30 * 60 * 1000); // 30 minutos
    setScheduledGeneration(true);
    
    // Aquí se implementaría la programación real en backend
    alert(`Generación programada para: ${scheduledTime.toLocaleString('es-ES')}`);
  };

  const applyTemplate = (templateKey: keyof typeof QR_TEMPLATES) => {
    const template = QR_TEMPLATES[templateKey];
    setCustomizations(prev => ({
      ...prev,
      size: template.size,
      errorCorrectionLevel: template.errorCorrectionLevel,
      colors: template.colors,
      format: template.format,
      logo: template.logo,
      template: templateKey
    }));
    setSelectedTemplate(templateKey);
  };

  const downloadQRCode = (qrCode: QRCodeData) => {
    const product = products.find(p => p.id === qrCode.product_id);
    if (!product) return;

    const element = document.createElement('a');
    const svgData = `data:image/svg+xml;base64,${btoa(qrCode.qr_code_image)}`;
    element.href = svgData;
    element.download = `QR_${product.sku}_${customizations.format.toLowerCase()}.${customizations.format.toLowerCase()}`;
    document.body.appendChild(element);
    element.click();
    document.body.removeChild(element);

    updatePrintCount(qrCode.id);
    logPrintActivity(qrCode.id);
  };

  const updatePrintCount = async (qrId: string) => {
    try {
      const qr = qrCodes.find(q => q.id === qrId);
      if (!qr) return;

      await supabase
        .from('product_qr_codes')
        .update({
          print_count: qr.print_count + 1,
          last_printed_at: new Date().toISOString()
        })
        .eq('id', qrId);

      fetchData();
      fetchUsageStats();
    } catch (error) {
      console.error('Error updating print count:', error);
    }
  };

  const logPrintActivity = async (qrId: string) => {
    try {
      await supabase
        .from('qr_print_history')
        .insert({
          qr_code_id: qrId,
          printed_at: new Date().toISOString(),
          template_used: customizations.template,
          customizations
        });
    } catch (error) {
      console.error('Error logging print activity:', error);
    }
  };

  const copyQRData = (qrCode: QRCodeData) => {
    navigator.clipboard.writeText(qrCode.qr_code_data);
    alert('Datos del QR copiados al portapapeles');
  };

  const filteredProducts = products.filter(p =>
    p.name.toLowerCase().includes(searchTerm.toLowerCase()) ||
    p.sku.toLowerCase().includes(searchTerm.toLowerCase())
  );

  const productsWithoutQR = products.filter(
    p => !qrCodes.some(qr => qr.product_id === p.id)
  );

  const topUsedProducts = usageStats
    .sort((a, b) => b.total_prints - a.total_prints)
    .slice(0, 5);

  if (loading) {
    return (
      <div className="flex items-center justify-center h-96">
        <div className="animate-spin rounded-full h-12 w-12 border-t-2 border-b-2 border-blue-600"></div>
      </div>
    );
  }

  return (
    <div className="space-y-6">
      {/* Header mejorado */}
      <div className="flex justify-between items-center">
        <div>
          <h1 className="text-3xl font-bold text-gray-900">Sistema Avanzado de Códigos QR</h1>
          <p className="text-gray-600 mt-1">
            Generación personalizada, plantillas, batch avanzado y QR dinámicos
          </p>
        </div>
        <div className="flex gap-3">
          <button
            onClick={() => setShowCustomizer(true)}
            className="flex items-center gap-2 px-4 py-2 bg-purple-600 text-white rounded-lg hover:bg-purple-700 transition-colors"
          >
            <Settings className="h-5 w-5" />
            Personalizar
          </button>
          <button
            onClick={generateBatchQRCodes}
            disabled={generating}
            className="flex items-center gap-2 px-4 py-2 bg-blue-600 text-white rounded-lg hover:bg-blue-700 transition-colors disabled:opacity-50"
          >
            <RefreshCw className={`h-5 w-5 ${generating ? 'animate-spin' : ''}`} />
            Generar Masivamente
          </button>
        </div>
      </div>

      {/* Tabs de navegación */}
      <div className="bg-white rounded-xl border border-gray-200 shadow-sm">
        <div className="flex border-b border-gray-200">
          {[
            { key: 'generate', label: 'Generación', icon: Plus },
            { key: 'templates', label: 'Plantillas', icon: Palette },
            { key: 'batch', label: 'Batch', icon: Archive },
            { key: 'dynamic', label: 'QR Dinámicos', icon: Zap },
            { key: 'stats', label: 'Estadísticas', icon: BarChart3 }
          ].map(({ key, label, icon: Icon }) => (
            <button
              key={key}
              onClick={() => setActiveTab(key as any)}
              className={`flex items-center gap-2 px-6 py-4 font-medium transition-colors ${
                activeTab === key
                  ? 'text-blue-600 border-b-2 border-blue-600'
                  : 'text-gray-500 hover:text-gray-700'
              }`}
            >
              <Icon className="h-5 w-5" />
              {label}
            </button>
          ))}
        </div>

        <div className="p-6">
          {/* Tab: Generación */}
          {activeTab === 'generate' && (
            <div className="space-y-6">
              {/* Search mejorado */}
              <div className="relative">
                <Search className="absolute left-3 top-1/2 transform -translate-y-1/2 text-gray-400 h-5 w-5" />
                <input
                  type="text"
                  value={searchTerm}
                  onChange={(e) => setSearchTerm(e.target.value)}
                  placeholder="Buscar producto por nombre o SKU..."
                  className="w-full pl-10 pr-4 py-3 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-blue-500"
                />
              </div>

              {/* Vista previa en tiempo real */}
              {selectedProduct && previewQR && (
                <div className="bg-gray-50 rounded-lg p-6">
                  <h3 className="text-lg font-semibold mb-4">Vista Previa en Tiempo Real</h3>
                  <div className="flex items-center gap-6">
                    <div className="bg-white p-4 rounded-lg border-2 border-gray-200">
                      <img src={previewQR} alt="QR Preview" className="w-32 h-32" />
                    </div>
                    <div className="text-sm text-gray-600">
                      <p><strong>Tamaño:</strong> {customizations.size}px</p>
                      <p><strong>Corrección:</strong> {customizations.errorCorrectionLevel}</p>
                      <p><strong>Formato:</strong> {customizations.format}</p>
                      <p><strong>Plantilla:</strong> {QR_TEMPLATES[customizations.template].name}</p>
                    </div>
                  </div>
                </div>
              )}

              {/* Lista de productos mejorada */}
              <div className="space-y-3">
                {filteredProducts.slice(0, 10).map((product) => {
                  const qrCode = qrCodes.find(qr => qr.product_id === product.id);
                  
                  return (
                    <div
                      key={product.id}
                      className={`flex items-center justify-between p-4 rounded-lg border transition-all cursor-pointer ${
                        selectedProduct === product.id
                          ? 'border-blue-500 bg-blue-50'
                          : 'border-gray-200 hover:border-gray-300'
                      }`}
                      onClick={() => setSelectedProduct(product.id)}
                    >
                      <div className="flex-1">
                        <div className="flex items-center gap-4">
                          <div>
                            <h4 className="font-semibold text-gray-900">{product.name}</h4>
                            <p className="text-sm text-gray-500">SKU: {product.sku}</p>
                          </div>
                          <div className="flex items-center gap-2">
                            {qrCode ? (
                              <span className="px-2 py-1 text-xs font-semibold rounded-full bg-green-100 text-green-800">
                                <CheckCircle className="h-3 w-3 inline mr-1" />
                                Generado
                              </span>
                            ) : (
                              <span className="px-2 py-1 text-xs font-semibold rounded-full bg-orange-100 text-orange-800">
                                <Clock className="h-3 w-3 inline mr-1" />
                                Pendiente
                              </span>
                            )}
                            {qrCode && (
                              <span className="text-xs text-gray-500">
                                {qrCode.print_count} impresiones
                              </span>
                            )}
                          </div>
                        </div>
                      </div>
                      <div className="flex items-center gap-2">
                        {qrCode ? (
                          <>
                            <button
                              onClick={(e) => {
                                e.stopPropagation();
                                setSelectedQR(qrCode);
                              }}
                              className="p-2 text-blue-600 hover:bg-blue-100 rounded transition-colors"
                              title="Ver QR"
                            >
                              <Eye className="h-4 w-4" />
                            </button>
                            <button
                              onClick={(e) => {
                                e.stopPropagation();
                                downloadQRCode(qrCode);
                              }}
                              className="p-2 text-green-600 hover:bg-green-100 rounded transition-colors"
                              title="Descargar"
                            >
                              <Download className="h-4 w-4" />
                            </button>
                            <button
                              onClick={(e) => {
                                e.stopPropagation();
                                copyQRData(qrCode);
                              }}
                              className="p-2 text-gray-600 hover:bg-gray-100 rounded transition-colors"
                              title="Copiar datos"
                            >
                              <Copy className="h-4 w-4" />
                            </button>
                          </>
                        ) : (
                          <button
                            onClick={(e) => {
                              e.stopPropagation();
                              generateQRCode(product.id);
                            }}
                            disabled={generating}
                            className="px-4 py-2 bg-blue-600 text-white rounded hover:bg-blue-700 disabled:opacity-50 transition-colors"
                          >
                            Generar
                          </button>
                        )}
                      </div>
                    </div>
                  );
                })}
              </div>
            </div>
          )}

          {/* Tab: Plantillas */}
          {activeTab === 'templates' && (
            <div className="space-y-6">
              <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6">
                {Object.entries(QR_TEMPLATES).map(([key, template]) => (
                  <div
                    key={key}
                    className={`p-6 rounded-lg border-2 cursor-pointer transition-all ${
                      selectedTemplate === key
                        ? 'border-blue-500 bg-blue-50'
                        : 'border-gray-200 hover:border-gray-300'
                    }`}
                    onClick={() => applyTemplate(key as keyof typeof QR_TEMPLATES)}
                  >
                    <div className="text-center">
                      <div
                        className="w-16 h-16 mx-auto mb-4 rounded border-2 border-gray-300"
                        style={{
                          backgroundColor: template.colors.background,
                          borderColor: template.colors.background
                        }}
                      >
                        <QrCode
                          className="w-full h-full p-2"
                          style={{ color: template.colors.foreground }}
                        />
                      </div>
                      <h3 className="font-semibold text-gray-900 mb-2">{template.name}</h3>
                      <p className="text-sm text-gray-600 mb-3">{template.description}</p>
                      <div className="text-xs text-gray-500 space-y-1">
                        <p>Tamaño: {template.size}px</p>
                        <p>Corrección: {template.errorCorrectionLevel}</p>
                        <p>Logo: {template.logo ? 'Sí' : 'No'}</p>
                      </div>
                    </div>
                  </div>
                ))}
              </div>
            </div>
          )}

          {/* Tab: Batch */}
          {activeTab === 'batch' && (
            <div className="space-y-6">
              <div className="flex items-center justify-between">
                <h3 className="text-lg font-semibold">Generación Masiva Avanzada</h3>
                <button
                  onClick={() => setBatchMode(!batchMode)}
                  className={`px-4 py-2 rounded-lg transition-colors ${
                    batchMode
                      ? 'bg-red-600 text-white hover:bg-red-700'
                      : 'bg-green-600 text-white hover:bg-green-700'
                  }`}
                >
                  {batchMode ? 'Cancelar Selección' : 'Modo Selección'}
                </button>
              </div>

              {batchMode && (
                <div className="bg-blue-50 p-4 rounded-lg">
                  <p className="text-sm text-blue-800">
                    Selecciona los productos para la generación masiva
                  </p>
                </div>
              )}

              <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                {filteredProducts.map((product) => {
                  const isSelected = batchProducts.includes(product.id);
                  const hasQR = qrCodes.some(qr => qr.product_id === product.id);

                  return (
                    <div
                      key={product.id}
                      className={`flex items-center justify-between p-4 rounded-lg border ${
                        batchMode
                          ? isSelected
                            ? 'border-blue-500 bg-blue-50'
                            : 'border-gray-200 hover:border-gray-300 cursor-pointer'
                          : 'border-gray-200'
                      }`}
                      onClick={() => {
                        if (batchMode) {
                          setBatchProducts(prev =>
                            isSelected
                              ? prev.filter(id => id !== product.id)
                              : [...prev, product.id]
                          );
                        }
                      }}
                    >
                      <div className="flex-1">
                        <h4 className="font-semibold text-gray-900">{product.name}</h4>
                        <p className="text-sm text-gray-500">SKU: {product.sku}</p>
                        <div className="flex items-center gap-2 mt-2">
                          {hasQR ? (
                            <span className="px-2 py-1 text-xs font-semibold rounded-full bg-green-100 text-green-800">
                              Ya tiene QR
                            </span>
                          ) : (
                            <span className="px-2 py-1 text-xs font-semibold rounded-full bg-orange-100 text-orange-800">
                              Sin QR
                            </span>
                          )}
                        </div>
                      </div>
                      {batchMode && (
                        <div className={`w-6 h-6 rounded border-2 flex items-center justify-center ${
                          isSelected ? 'border-blue-500 bg-blue-500' : 'border-gray-300'
                        }`}>
                          {isSelected && <CheckCircle className="h-4 w-4 text-white" />}
                        </div>
                      )}
                    </div>
                  );
                })}
              </div>

              {batchProducts.length > 0 && (
                <div className="fixed bottom-6 left-1/2 transform -translate-x-1/2 bg-white rounded-lg shadow-lg border border-gray-200 p-4 flex items-center gap-4">
                  <span className="text-sm font-medium">
                    {batchProducts.length} productos seleccionados
                  </span>
                  <button
                    onClick={generateBatchQRCodes}
                    disabled={generating}
                    className="px-4 py-2 bg-blue-600 text-white rounded hover:bg-blue-700 disabled:opacity-50 transition-colors"
                  >
                    Generar
                  </button>
                  <button
                    onClick={exportBatchAsZip}
                    className="px-4 py-2 bg-green-600 text-white rounded hover:bg-green-700 transition-colors"
                  >
                    Exportar ZIP
                  </button>
                  <button
                    onClick={scheduleBatchGeneration}
                    className="px-4 py-2 bg-purple-600 text-white rounded hover:bg-purple-700 transition-colors"
                  >
                    Programar
                  </button>
                </div>
              )}
            </div>
          )}

          {/* Tab: QR Dinámicos */}
          {activeTab === 'dynamic' && (
            <div className="space-y-6">
              <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                <div className="space-y-4">
                  <h3 className="text-lg font-semibold">Tipos de QR Dinámicos</h3>
                  
                  <div className="space-y-3">
                    {[
                      { key: 'url', label: 'URL Redirigente', icon: ExternalLink },
                      { key: 'contact', label: 'Información de Contacto', icon: Copy },
                      { key: 'inventory', label: 'Comando de Inventario', icon: Settings },
                      { key: 'report', label: 'Generar Reporte', icon: FileImage }
                    ].map(({ key, label, icon: Icon }) => (
                      <button
                        key={key}
                        onClick={() => setDynamicQR(prev => ({ ...prev, type: key as any }))}
                        className={`w-full flex items-center gap-3 p-4 rounded-lg border transition-colors ${
                          dynamicQR.type === key
                            ? 'border-blue-500 bg-blue-50'
                            : 'border-gray-200 hover:border-gray-300'
                        }`}
                      >
                        <Icon className="h-5 w-5" />
                        <span className="font-medium">{label}</span>
                      </button>
                    ))}
                  </div>
                </div>

                <div className="space-y-4">
                  <h3 className="text-lg font-semibold">Configuración</h3>
                  
                  {dynamicQR.type === 'url' && (
                    <input
                      type="url"
                      placeholder="https://ejemplo.com/pagina"
                      value={dynamicQR.url || ''}
                      onChange={(e) => setDynamicQR(prev => ({ ...prev, url: e.target.value }))}
                      className="w-full p-3 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-blue-500"
                    />
                  )}

                  {dynamicQR.type === 'contact' && (
                    <div className="space-y-3">
                      <input
                        type="text"
                        placeholder="Nombre"
                        className="w-full p-3 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-blue-500"
                      />
                      <input
                        type="email"
                        placeholder="Email"
                        className="w-full p-3 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-blue-500"
                      />
                      <input
                        type="tel"
                        placeholder="Teléfono"
                        className="w-full p-3 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-blue-500"
                      />
                    </div>
                  )}

                  {dynamicQR.type === 'inventory' && (
                    <select
                      value={dynamicQR.inventoryCommand || ''}
                      onChange={(e) => setDynamicQR(prev => ({ ...prev, inventoryCommand: e.target.value }))}
                      className="w-full p-3 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-blue-500"
                    >
                      <option value="">Seleccionar comando</option>
                      <option value="stock_check">Verificar Stock</option>
                      <option value="low_stock_alert">Alerta Stock Bajo</option>
                      <option value="reorder">Reordenar</option>
                      <option value="location_update">Actualizar Ubicación</option>
                    </select>
                  )}

                  {dynamicQR.type === 'report' && (
                    <select
                      value={dynamicQR.reportType || ''}
                      onChange={(e) => setDynamicQR(prev => ({ ...prev, reportType: e.target.value }))}
                      className="w-full p-3 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-blue-500"
                    >
                      <option value="">Seleccionar reporte</option>
                      <option value="inventory_summary">Resumen de Inventario</option>
                      <option value="usage_report">Reporte de Uso</option>
                      <option value="maintenance_schedule">Cronograma de Mantenimiento</option>
                      <option value="quality_control">Control de Calidad</option>
                    </select>
                  )}

                  <button
                    onClick={generateDynamicQR}
                    disabled={generating}
                    className="w-full px-4 py-3 bg-blue-600 text-white rounded-lg hover:bg-blue-700 disabled:opacity-50 transition-colors flex items-center justify-center gap-2"
                  >
                    <Zap className="h-5 w-5" />
                    Generar QR Dinámico
                  </button>
                </div>
              </div>
            </div>
          )}

          {/* Tab: Estadísticas */}
          {activeTab === 'stats' && (
            <div className="space-y-6">
              {/* Métricas principales */}
              <div className="grid grid-cols-1 md:grid-cols-4 gap-6">
                <div className="bg-white p-6 rounded-lg border border-gray-200">
                  <div className="flex items-center justify-between">
                    <div>
                      <p className="text-sm text-gray-600">Total Productos</p>
                      <p className="text-3xl font-bold text-gray-900 mt-2">{products.length}</p>
                    </div>
                    <QrCode className="h-12 w-12 text-blue-600" />
                  </div>
                </div>

                <div className="bg-white p-6 rounded-lg border border-gray-200">
                  <div className="flex items-center justify-between">
                    <div>
                      <p className="text-sm text-gray-600">QR Generados</p>
                      <p className="text-3xl font-bold text-gray-900 mt-2">{qrCodes.length}</p>
                    </div>
                    <CheckCircle className="h-12 w-12 text-green-600" />
                  </div>
                </div>

                <div className="bg-white p-6 rounded-lg border border-gray-200">
                  <div className="flex items-center justify-between">
                    <div>
                      <p className="text-sm text-gray-600">Pendientes</p>
                      <p className="text-3xl font-bold text-orange-600 mt-2">
                        {productsWithoutQR.length}
                      </p>
                    </div>
                    <Clock className="h-12 w-12 text-orange-600" />
                  </div>
                </div>

                <div className="bg-white p-6 rounded-lg border border-gray-200">
                  <div className="flex items-center justify-between">
                    <div>
                      <p className="text-sm text-gray-600">Efectividad</p>
                      <p className="text-3xl font-bold text-purple-600 mt-2">
                        {qrCodes.length > 0 ? Math.round((qrCodes.reduce((sum, qr) => sum + qr.print_count, 0) / qrCodes.length) * 10) / 10 : 0}
                      </p>
                    </div>
                    <TrendingUp className="h-12 w-12 text-purple-600" />
                  </div>
                </div>
              </div>

              {/* Productos más utilizados */}
              <div className="bg-white rounded-lg border border-gray-200 p-6">
                <h3 className="text-lg font-semibold mb-4">Productos Más Utilizados</h3>
                <div className="space-y-3">
                  {topUsedProducts.map((stat, index) => {
                    const product = products.find(p => p.id === stat.product_id);
                    if (!product) return null;

                    return (
                      <div key={stat.product_id} className="flex items-center justify-between p-3 bg-gray-50 rounded-lg">
                        <div className="flex items-center gap-3">
                          <div className="w-8 h-8 bg-blue-600 text-white rounded-full flex items-center justify-center text-sm font-semibold">
                            {index + 1}
                          </div>
                          <div>
                            <p className="font-medium text-gray-900">{product.name}</p>
                            <p className="text-sm text-gray-500">SKU: {product.sku}</p>
                          </div>
                        </div>
                        <div className="text-right">
                          <p className="font-semibold text-gray-900">{stat.total_prints} impresiones</p>
                          <p className="text-sm text-gray-500">
                            Efectividad: {stat.effectiveness_score}%
                          </p>
                        </div>
                      </div>
                    );
                  })}
                </div>
              </div>

              {/* Alertas */}
              {productsWithoutQR.length > 0 && (
                <div className="bg-orange-50 border border-orange-200 rounded-lg p-4">
                  <div className="flex items-center gap-3">
                    <AlertTriangle className="h-5 w-5 text-orange-600" />
                    <div>
                      <p className="font-medium text-orange-800">
                        {productsWithoutQR.length} productos sin código QR
                      </p>
                      <p className="text-sm text-orange-600 mt-1">
                        Considera generar códigos QR para estos productos
                      </p>
                    </div>
                  </div>
                </div>
              )}

              {/* Historial de impresión reciente */}
              <div className="bg-white rounded-lg border border-gray-200 p-6">
                <h3 className="text-lg font-semibold mb-4">Historial Reciente</h3>
                <div className="space-y-2">
                  {printHistory.slice(0, 10).map((history) => {
                    const qr = qrCodes.find(q => q.id === history.qr_code_id);
                    const product = qr ? products.find(p => p.id === qr.product_id) : null;

                    if (!product) return null;

                    return (
                      <div key={history.id} className="flex items-center justify-between p-2 bg-gray-50 rounded">
                        <div>
                          <p className="text-sm font-medium">{product.name}</p>
                          <p className="text-xs text-gray-500">
                            {QR_TEMPLATES[history.template_used as keyof typeof QR_TEMPLATES]?.name || history.template_used}
                          </p>
                        </div>
                        <div className="text-right">
                          <p className="text-sm text-gray-900">
                            {new Date(history.printed_at).toLocaleString('es-ES')}
                          </p>
                        </div>
                      </div>
                    );
                  })}
                </div>
              </div>
            </div>
          )}
        </div>
      </div>

      {/* Modal de personalización avanzada */}
      {showCustomizer && (
        <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50 p-4">
          <div className="bg-white rounded-xl max-w-2xl w-full p-6">
            <div className="flex justify-between items-center mb-6">
              <h2 className="text-2xl font-bold text-gray-900">Personalización Avanzada</h2>
              <button
                onClick={() => setShowCustomizer(false)}
                className="text-gray-400 hover:text-gray-600"
              >
                ✕
              </button>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
              {/* Tamaño */}
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-2">Tamaño</label>
                <select
                  value={customizations.size}
                  onChange={(e) => setCustomizations(prev => ({ ...prev, size: e.target.value as any }))}
                  className="w-full p-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-blue-500"
                >
                  <option value="128">Pequeño (128px)</option>
                  <option value="256">Mediano (256px)</option>
                  <option value="512">Grande (512px)</option>
                  <option value="1024">Extra Grande (1024px)</option>
                </select>
              </div>

              {/* Nivel de corrección */}
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-2">
                  Corrección de Errores
                </label>
                <select
                  value={customizations.errorCorrectionLevel}
                  onChange={(e) => setCustomizations(prev => ({ ...prev, errorCorrectionLevel: e.target.value as any }))}
                  className="w-full p-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-blue-500"
                >
                  <option value="L">L (Bajo)</option>
                  <option value="M">M (Medio)</option>
                  <option value="Q">Q (Alto)</option>
                  <option value="H">H (Máximo)</option>
                </select>
              </div>

              {/* Color QR */}
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-2">Color QR</label>
                <input
                  type="color"
                  value={customizations.colors.foreground}
                  onChange={(e) => setCustomizations(prev => ({
                    ...prev,
                    colors: { ...prev.colors, foreground: e.target.value }
                  }))}
                  className="w-full h-10 border border-gray-300 rounded-lg"
                />
              </div>

              {/* Color fondo */}
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-2">Color Fondo</label>
                <input
                  type="color"
                  value={customizations.colors.background}
                  onChange={(e) => setCustomizations(prev => ({
                    ...prev,
                    colors: { ...prev.colors, background: e.target.value }
                  }))}
                  className="w-full h-10 border border-gray-300 rounded-lg"
                />
              </div>

              {/* Margen */}
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-2">
                  Margen ({customizations.colors.margin}px)
                </label>
                <input
                  type="range"
                  min="0"
                  max="20"
                  value={customizations.colors.margin}
                  onChange={(e) => setCustomizations(prev => ({
                    ...prev,
                    colors: { ...prev.colors, margin: parseInt(e.target.value) }
                  }))}
                  className="w-full"
                />
              </div>

              {/* Formato */}
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-2">Formato</label>
                <select
                  value={customizations.format}
                  onChange={(e) => setCustomizations(prev => ({ ...prev, format: e.target.value as any }))}
                  className="w-full p-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-blue-500"
                >
                  <option value="SVG">SVG</option>
                  <option value="PNG">PNG</option>
                  <option value="JPG">JPG</option>
                  <option value="PDF">PDF</option>
                </select>
              </div>
            </div>

            <div className="flex justify-end gap-3 mt-6">
              <button
                onClick={() => setShowCustomizer(false)}
                className="px-4 py-2 text-gray-700 border border-gray-300 rounded-lg hover:bg-gray-50 transition-colors"
              >
                Cancelar
              </button>
              <button
                onClick={() => setShowCustomizer(false)}
                className="px-4 py-2 bg-blue-600 text-white rounded-lg hover:bg-blue-700 transition-colors"
              >
                Aplicar
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Modal para visualizar QR mejorado */}
      {selectedQR && (
        <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50 p-4">
          <div className="bg-white rounded-xl max-w-4xl w-full p-6">
            <div className="flex justify-between items-center mb-6">
              <h2 className="text-2xl font-bold text-gray-900">Vista Detallada del Código</h2>
              <button
                onClick={() => setSelectedQR(null)}
                className="text-gray-400 hover:text-gray-600"
              >
                ✕
              </button>
            </div>

            <div className="grid grid-cols-1 lg:grid-cols-2 gap-8">
              {/* QR y Barcode */}
              <div className="space-y-6">
                <div className="text-center">
                  <h3 className="font-semibold text-gray-900 mb-4">Código QR</h3>
                  <div className="bg-white border-2 border-gray-200 rounded-lg p-6 inline-block">
                    <div
                      dangerouslySetInnerHTML={{ __html: selectedQR.qr_code_image }}
                      className="flex justify-center"
                    />
                  </div>
                  <div className="mt-4 flex gap-2 justify-center">
                    <button
                      onClick={() => downloadQRCode(selectedQR)}
                      className="px-4 py-2 bg-green-600 text-white rounded-lg hover:bg-green-700 transition-colors flex items-center gap-2"
                    >
                      <Download className="h-4 w-4" />
                      Descargar QR
                    </button>
                    <button
                      onClick={() => copyQRData(selectedQR)}
                      className="px-4 py-2 bg-gray-600 text-white rounded-lg hover:bg-gray-700 transition-colors flex items-center gap-2"
                    >
                      <Copy className="h-4 w-4" />
                      Copiar Datos
                    </button>
                  </div>
                </div>

                <div className="text-center">
                  <h3 className="font-semibold text-gray-900 mb-4">Código de Barras</h3>
                  <div className="bg-white border-2 border-gray-200 rounded-lg p-6 inline-block">
                    <div
                      dangerouslySetInnerHTML={{ __html: selectedQR.barcode_image }}
                      className="flex justify-center"
                    />
                  </div>
                </div>
              </div>

              {/* Información detallada */}
              <div className="space-y-6">
                <div className="bg-gray-50 rounded-lg p-4">
                  <h4 className="font-semibold text-gray-900 mb-3">Información del Producto</h4>
                  <div className="space-y-2 text-sm">
                    <p><strong>Generado:</strong> {new Date(selectedQR.generated_at).toLocaleString('es-ES')}</p>
                    <p><strong>Impresiones:</strong> {selectedQR.print_count}</p>
                    {selectedQR.last_printed_at && (
                      <p><strong>Última impresión:</strong> {new Date(selectedQR.last_printed_at).toLocaleString('es-ES')}</p>
                    )}
                    {selectedQR.template_used && (
                      <p><strong>Plantilla:</strong> {QR_TEMPLATES[selectedQR.template_used as keyof typeof QR_TEMPLATES]?.name || selectedQR.template_used}</p>
                    )}
                  </div>
                </div>

                <div className="bg-gray-50 rounded-lg p-4">
                  <h4 className="font-semibold text-gray-900 mb-3">Datos del Código QR</h4>
                  <div className="bg-white p-3 rounded border text-xs font-mono break-all max-h-32 overflow-y-auto">
                    {selectedQR.qr_code_data}
                  </div>
                </div>

                <div className="bg-gray-50 rounded-lg p-4">
                  <h4 className="font-semibold text-gray-900 mb-3">Estadísticas de Uso</h4>
                  <div className="space-y-2">
                    <div className="flex justify-between">
                      <span className="text-sm text-gray-600">Frecuencia de uso:</span>
                      <span className="text-sm font-medium">
                        {selectedQR.print_count > 10 ? 'Alta' : selectedQR.print_count > 5 ? 'Media' : 'Baja'}
                      </span>
                    </div>
                    <div className="flex justify-between">
                      <span className="text-sm text-gray-600">Efectividad:</span>
                      <span className="text-sm font-medium">
                        {Math.min(selectedQR.print_count * 10, 100)}%
                      </span>
                    </div>
                  </div>
                </div>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}