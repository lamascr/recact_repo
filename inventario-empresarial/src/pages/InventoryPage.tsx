import { useEffect, useState, useMemo, useCallback } from 'react';
import { NavigationBar } from '@/components/NavigationBar';
import { DataTable } from '@/components/DataTable';
import { ProductCardView } from '@/components/ProductCardView';
import { Button } from '@/components/Button';
import { Input } from '@/components/Input';
import { Modal } from '@/components/Modal';
import { TableSkeleton } from '@/components/SkeletonLoader';
import { supabase } from '@/lib/supabase';
import { Product } from '@/types/database';
import { useAuth } from '@/contexts/AuthContext';
import { useToast } from '@/hooks/useToast';
import { useDebounce } from '@/hooks/useDebounce';
import { useKeyboardShortcuts } from '@/hooks/useKeyboardShortcuts';
import { useLocalStorage } from '@/hooks/useLocalStorage';
import { Search, Plus, Download, Upload, QrCode, Barcode, Edit, Grid3x3, List, Filter, X, ChevronLeft, ChevronRight, Save, XCircle } from 'lucide-react';

interface ProductFormData {
  sku: string;
  name: string;
  description: string;
  category_id: string;
  location_id: string;
  barcode: string;
  unit_price: string;
  stock_current: string;
  stock_minimum: string;
  stock_maximum: string;
  unit_measure: string;
}

const INITIAL_FORM_DATA: ProductFormData = {
  sku: '',
  name: '',
  description: '',
  category_id: '',
  location_id: '',
  barcode: '',
  unit_price: '',
  stock_current: '',
  stock_minimum: '',
  stock_maximum: '',
  unit_measure: 'unidad',
};

export function InventoryPage() {
  const { user } = useAuth();
  const toast = useToast();
  const [products, setProducts] = useState<Product[]>([]);
  const [filteredProducts, setFilteredProducts] = useState<Product[]>([]);
  const [categories, setCategories] = useState<any[]>([]);
  const [locations, setLocations] = useState<any[]>([]);
  const [searchTerm, setSearchTerm] = useState('');
  const debouncedSearchTerm = useDebounce(searchTerm, 300);
  const [loading, setLoading] = useState(true);
  const [showProductModal, setShowProductModal] = useState(false);
  const [showBarcodeModal, setShowBarcodeModal] = useState(false);
  const [showFilterModal, setShowFilterModal] = useState(false);
  const [selectedProduct, setSelectedProduct] = useState<Product | null>(null);
  const [barcodeImage, setBarcodeImage] = useState('');
  const [editingProductId, setEditingProductId] = useState<string | null>(null);
  const [formData, setFormData] = useState<ProductFormData>(INITIAL_FORM_DATA);
  const [submitting, setSubmitting] = useState(false);
  
  // Vista y filtros persistentes
  const [viewMode, setViewMode] = useLocalStorage<'table' | 'grid'>('inventory-view-mode', 'table');
  const [filters, setFilters] = useState({
    categoryId: '',
    locationId: '',
    minPrice: '',
    maxPrice: '',
    stockStatus: 'all', // 'all', 'low', 'normal'
  });

  // Paginación
  const [currentPage, setCurrentPage] = useState(1);
  const [pageSize] = useState(50); // Productos por página
  const [totalCount, setTotalCount] = useState(0);

  // Edición en línea
  const [editingInline, setEditingInline] = useState<{ [key: string]: boolean }>({});
  const [inlineEditData, setInlineEditData] = useState<{ [key: string]: Partial<Product> }>({});

  // Atajos de teclado
  useKeyboardShortcuts([
    {
      key: 'n',
      ctrlKey: true,
      description: 'Nuevo Producto',
      callback: () => openCreateModal(),
    },
    {
      key: 'f',
      ctrlKey: true,
      description: 'Buscar',
      callback: () => {
        const searchInput = document.querySelector('input[placeholder*="Buscar"]') as HTMLInputElement;
        searchInput?.focus();
      },
    },
    {
      key: 'v',
      ctrlKey: true,
      description: 'Cambiar Vista',
      callback: () => setViewMode(viewMode === 'table' ? 'grid' : 'table'),
    },
  ]);

  // Cargar datos al montar y cuando cambie la página
  useEffect(() => {
    loadData();
  }, [currentPage]);

  // Filtrar productos según búsqueda y filtros avanzados
  useEffect(() => {
    let filtered = [...products];
    
    // Búsqueda por texto (con debounce aplicado)
    if (debouncedSearchTerm.trim()) {
      const term = debouncedSearchTerm.toLowerCase();
      filtered = filtered.filter(p =>
        p.name.toLowerCase().includes(term) ||
        p.sku.toLowerCase().includes(term) ||
        p.barcode?.toLowerCase().includes(term)
      );
    }

    // Filtro por categoría
    if (filters.categoryId) {
      filtered = filtered.filter(p => p.category_id === filters.categoryId);
    }

    // Filtro por ubicación
    if (filters.locationId) {
      filtered = filtered.filter(p => p.location_id === filters.locationId);
    }

    // Filtro por rango de precios
    if (filters.minPrice) {
      const minPrice = parseFloat(filters.minPrice);
      filtered = filtered.filter(p => p.unit_price >= minPrice);
    }
    if (filters.maxPrice) {
      const maxPrice = parseFloat(filters.maxPrice);
      filtered = filtered.filter(p => p.unit_price <= maxPrice);
    }

    // Filtro por estado de stock
    if (filters.stockStatus === 'low') {
      filtered = filtered.filter(p => p.stock_current <= p.stock_minimum);
    } else if (filters.stockStatus === 'normal') {
      filtered = filtered.filter(p => p.stock_current > p.stock_minimum);
    }

    setFilteredProducts(filtered);
  }, [debouncedSearchTerm, products, filters]);

  // Estadísticas calculadas con useMemo para optimizar renders
  const stats = useMemo(() => {
    const criticalStock = products.filter(p => p.stock_current <= p.stock_minimum).length;
    const totalValue = products.reduce((sum, p) => sum + (p.unit_price * p.stock_current), 0);
    
    return {
      totalProducts: products.length,
      criticalStock,
      totalValue,
      filteredCount: filteredProducts.length,
    };
  }, [products, filteredProducts]);

  // Cargar productos con paginación
  async function loadData() {
    try {
      setLoading(true);
      
      // Cargar total count para paginación
      const { count } = await supabase
        .from('products')
        .select('*', { count: 'exact', head: true })
        .eq('is_active', true);
      
      setTotalCount(count || 0);

      // Cargar productos con paginación
      const from = (currentPage - 1) * pageSize;
      const to = from + pageSize - 1;

      const [productsRes, categoriesRes, locationsRes] = await Promise.all([
        supabase
          .from('products')
          .select('*')
          .eq('is_active', true)
          .order('created_at', { ascending: false })
          .range(from, to),
        supabase.from('categories').select('*').order('name'),
        supabase.from('locations').select('*').order('name'),
      ]);

      if (productsRes.error) throw productsRes.error;
      if (categoriesRes.error) throw categoriesRes.error;
      if (locationsRes.error) throw locationsRes.error;

      setProducts(productsRes.data || []);
      setFilteredProducts(productsRes.data || []);
      setCategories(categoriesRes.data || []);
      setLocations(locationsRes.data || []);
    } catch (error: any) {
      toast.error('Error al cargar datos: ' + error.message);
    } finally {
      setLoading(false);
    }
  }

  // Validar formulario
  function validateForm(): boolean {
    const { sku, name, category_id, location_id, unit_price, stock_current, stock_minimum, stock_maximum } = formData;

    if (!sku.trim() || !name.trim()) {
      toast.error('SKU y Nombre son obligatorios');
      return false;
    }

    if (!category_id || !location_id) {
      toast.error('Categoría y Ubicación son obligatorias');
      return false;
    }

    const price = parseFloat(unit_price);
    const current = parseInt(stock_current);
    const minimum = parseInt(stock_minimum);
    const maximum = parseInt(stock_maximum);

    if (isNaN(price) || price < 0) {
      toast.error('El precio debe ser un número válido y positivo');
      return false;
    }

    if (isNaN(current) || current < 0) {
      toast.error('El stock actual debe ser un número válido y no negativo');
      return false;
    }

    if (isNaN(minimum) || minimum < 0) {
      toast.error('El stock mínimo debe ser un número válido y no negativo');
      return false;
    }

    if (isNaN(maximum) || maximum < 0) {
      toast.error('El stock máximo debe ser un número válido y no negativo');
      return false;
    }

    if (minimum > maximum) {
      toast.error('El stock mínimo no puede ser mayor que el stock máximo');
      return false;
    }

    return true;
  }

  // Abrir modal para crear producto
  const openCreateModal = useCallback(() => {
    setFormData(INITIAL_FORM_DATA);
    setEditingProductId(null);
    setShowProductModal(true);
  }, []);

  // Abrir modal para editar producto
  const openEditModal = useCallback((product: Product) => {
    setEditingProductId(product.id);
    setFormData({
      sku: product.sku,
      name: product.name,
      description: product.description || '',
      category_id: product.category_id || '',
      location_id: product.location_id || '',
      barcode: product.barcode || '',
      unit_price: product.unit_price.toString(),
      stock_current: product.stock_current.toString(),
      stock_minimum: product.stock_minimum.toString(),
      stock_maximum: product.stock_maximum.toString(),
      unit_measure: product.unit_measure || 'unidad',
    });
    setShowProductModal(true);
  }, []);

  // Cerrar modal de producto
  const closeProductModal = useCallback(() => {
    setShowProductModal(false);
    setFormData(INITIAL_FORM_DATA);
    setEditingProductId(null);
  }, []);

  // Crear o actualizar producto
  async function handleSubmitProduct(e: React.FormEvent) {
    e.preventDefault();
    
    if (!validateForm()) return;
    if (submitting) return;

    setSubmitting(true);
    try {
      const productData = {
        sku: formData.sku.trim(),
        name: formData.name.trim(),
        description: formData.description.trim(),
        category_id: formData.category_id,
        location_id: formData.location_id,
        barcode: formData.barcode.trim() || null,
        unit_price: parseFloat(formData.unit_price),
        stock_current: parseInt(formData.stock_current),
        stock_minimum: parseInt(formData.stock_minimum),
        stock_maximum: parseInt(formData.stock_maximum),
        unit_measure: formData.unit_measure.trim(),
      };

      if (editingProductId) {
        // Actualizar producto existente
        const { error } = await supabase
          .from('products')
          .update(productData)
          .eq('id', editingProductId);

        if (error) throw error;
        toast.success('Producto actualizado exitosamente');
      } else {
        // Crear nuevo producto
        const { error } = await supabase.from('products').insert({
          ...productData,
          is_active: true,
          created_by: user?.id,
        });

        if (error) throw error;
        toast.success('Producto creado exitosamente');
      }

      closeProductModal();
      loadData();
    } catch (error: any) {
      toast.error('Error al guardar producto: ' + error.message);
    } finally {
      setSubmitting(false);
    }
  }

  // Exportar inventario filtrado a CSV
  async function handleExport() {
    try {
      // Exportar solo los productos filtrados (respetando búsqueda y filtros)
      const productsToExport = filteredProducts;
      
      if (productsToExport.length === 0) {
        toast.warning('No hay productos para exportar con los filtros actuales');
        return;
      }

      const csv = [
        ['SKU', 'Nombre', 'Descripcion', 'Precio', 'Stock', 'Minimo', 'Maximo', 'Unidad', 'Codigo Barras'].join(','),
        ...productsToExport.map(p => [
          p.sku,
          `"${p.name}"`,
          `"${p.description || ''}"`,
          p.unit_price,
          p.stock_current,
          p.stock_minimum,
          p.stock_maximum,
          p.unit_measure,
          p.barcode || ''
        ].join(','))
      ].join('\n');

      const blob = new Blob([csv], { type: 'text/csv;charset=utf-8;' });
      const link = document.createElement('a');
      link.href = URL.createObjectURL(blob);
      link.download = `inventario_filtrado_${new Date().toISOString().split('T')[0]}.csv`;
      link.click();
      toast.success(`${productsToExport.length} productos exportados exitosamente`);
    } catch (error: any) {
      toast.error('Error al exportar: ' + error.message);
    }
  }

  // Importar productos desde CSV
  async function handleImport(e: React.ChangeEvent<HTMLInputElement>) {
    const file = e.target.files?.[0];
    if (!file) return;

    try {
      const text = await file.text();
      const lines = text.split('\n').slice(1); // Saltar encabezado
      
      const productsToImport = lines
        .filter(line => line.trim())
        .map(line => {
          const [sku, name, description, price, stock, min, max, unit, barcode] = line.split(',');
          return {
            sku: sku.trim(),
            name: name.replace(/"/g, '').trim(),
            description: description.replace(/"/g, '').trim(),
            unit_price: parseFloat(price),
            stock_current: parseInt(stock),
            stock_minimum: parseInt(min),
            stock_maximum: parseInt(max),
            unit_measure: unit.trim(),
            barcode: barcode?.trim() || null,
            category_id: categories[0]?.id,
            location_id: locations[0]?.id,
            is_active: true,
            created_by: user?.id,
          };
        });

      if (productsToImport.length === 0) {
        toast.warning('No se encontraron productos válidos en el archivo');
        return;
      }

      const { error } = await supabase.from('products').insert(productsToImport);
      if (error) throw error;

      toast.success(`${productsToImport.length} productos importados exitosamente`);
      loadData();
      e.target.value = ''; // Limpiar input
    } catch (error: any) {
      toast.error('Error al importar: ' + error.message);
    }
  }

  // Generar código de barras o QR
  async function generateCode(product: Product, type: 'barcode' | 'qr') {
    setSelectedProduct(product);
    setShowBarcodeModal(true);
    setBarcodeImage('');
    
    try {
      const { data, error } = await supabase.functions.invoke('barcode-generator', {
        body: {
          text: type === 'qr' ? product.sku : (product.barcode || product.sku),
          type: type,
          size: 300,
        }
      });

      if (error) throw error;
      
      if (data?.data?.imageData) {
        setBarcodeImage(data.data.imageData);
      } else {
        throw new Error('No se recibió la imagen del código');
      }
    } catch (error: any) {
      toast.error(`Error al generar código ${type === 'qr' ? 'QR' : 'de barras'}: ` + error.message);
      setShowBarcodeModal(false);
    }
  }

  // Edición en línea - Activar modo edición
  const startInlineEdit = useCallback((productId: string, product: Product) => {
    setEditingInline({ ...editingInline, [productId]: true });
    setInlineEditData({
      ...inlineEditData,
      [productId]: {
        name: product.name,
        stock_current: product.stock_current,
        unit_price: product.unit_price,
      }
    });
  }, [editingInline, inlineEditData]);

  // Edición en línea - Cancelar
  const cancelInlineEdit = useCallback((productId: string) => {
    const newEditingState = { ...editingInline };
    delete newEditingState[productId];
    setEditingInline(newEditingState);

    const newEditData = { ...inlineEditData };
    delete newEditData[productId];
    setInlineEditData(newEditData);
  }, [editingInline, inlineEditData]);

  // Edición en línea - Guardar cambios
  const saveInlineEdit = useCallback(async (productId: string) => {
    try {
      const editData = inlineEditData[productId];
      if (!editData) return;

      const { error } = await supabase
        .from('products')
        .update(editData)
        .eq('id', productId);

      if (error) throw error;

      toast.success('Producto actualizado');
      cancelInlineEdit(productId);
      loadData();
    } catch (error: any) {
      toast.error('Error al guardar: ' + error.message);
    }
  }, [inlineEditData, loadData]);

  // Actualizar valor en edición en línea
  const updateInlineValue = useCallback((productId: string, field: string, value: any) => {
    setInlineEditData({
      ...inlineEditData,
      [productId]: {
        ...inlineEditData[productId],
        [field]: value
      }
    });
  }, [inlineEditData]);

  // Paginación - Cambiar página
  const goToPage = useCallback((page: number) => {
    setCurrentPage(page);
    window.scrollTo({ top: 0, behavior: 'smooth' });
  }, []);

  const totalPages = Math.ceil(totalCount / pageSize);

  // Definición de columnas para la tabla con edición en línea
  const columns = [
    {
      key: 'sku',
      header: 'SKU',
      width: '120px',
    },
    {
      key: 'name',
      header: 'Nombre',
      render: (product: Product) => {
        const isEditing = editingInline[product.id];
        if (isEditing) {
          return (
            <input
              type="text"
              value={inlineEditData[product.id]?.name || product.name}
              onChange={(e) => updateInlineValue(product.id, 'name', e.target.value)}
              className="w-full px-2 py-1 border border-primary-500 rounded focus:outline-none focus:ring-2 focus:ring-primary-500/20"
              autoFocus
            />
          );
        }
        return product.name;
      },
    },
    {
      key: 'stock_current',
      header: 'Stock',
      width: '120px',
      render: (product: Product) => {
        const isEditing = editingInline[product.id];
        if (isEditing) {
          return (
            <input
              type="number"
              min="0"
              value={inlineEditData[product.id]?.stock_current ?? product.stock_current}
              onChange={(e) => updateInlineValue(product.id, 'stock_current', parseInt(e.target.value))}
              className="w-full px-2 py-1 border border-primary-500 rounded focus:outline-none focus:ring-2 focus:ring-primary-500/20"
            />
          );
        }
        return (
          <span className={`font-semibold ${
            product.stock_current <= product.stock_minimum 
              ? 'text-error-700' 
              : 'text-success-700'
          }`}>
            {product.stock_current}
          </span>
        );
      },
    },
    {
      key: 'stock_minimum',
      header: 'Mínimo',
      width: '100px',
    },
    {
      key: 'unit_price',
      header: 'Precio',
      width: '120px',
      render: (product: Product) => {
        const isEditing = editingInline[product.id];
        if (isEditing) {
          return (
            <input
              type="number"
              step="0.01"
              min="0"
              value={inlineEditData[product.id]?.unit_price ?? product.unit_price}
              onChange={(e) => updateInlineValue(product.id, 'unit_price', parseFloat(e.target.value))}
              className="w-full px-2 py-1 border border-primary-500 rounded focus:outline-none focus:ring-2 focus:ring-primary-500/20"
            />
          );
        }
        return `$${product.unit_price.toFixed(2)}`;
      },
    },
    {
      key: 'actions',
      header: 'Acciones',
      width: '240px',
      render: (product: Product) => {
        const isEditing = editingInline[product.id];
        
        if (isEditing) {
          return (
            <div className="flex gap-2">
              <button
                onClick={() => saveInlineEdit(product.id)}
                className="p-2 bg-success-500 hover:bg-success-600 text-white rounded transition-colors"
                title="Guardar cambios"
              >
                <Save className="w-5 h-5" />
              </button>
              <button
                onClick={() => cancelInlineEdit(product.id)}
                className="p-2 bg-neutral-300 hover:bg-neutral-400 text-neutral-700 rounded transition-colors"
                title="Cancelar"
              >
                <XCircle className="w-5 h-5" />
              </button>
            </div>
          );
        }

        return (
          <div className="flex gap-2">
            <button
              onClick={() => startInlineEdit(product.id, product)}
              className="p-2 hover:bg-neutral-100 rounded transition-colors"
              title="Edición rápida"
            >
              <Edit className="w-5 h-5 text-primary-600" />
            </button>
            <button
              onClick={() => generateCode(product, 'barcode')}
              className="p-2 hover:bg-neutral-100 rounded transition-colors"
              title="Generar código de barras"
            >
              <Barcode className="w-5 h-5 text-neutral-700" />
            </button>
            <button
              onClick={() => generateCode(product, 'qr')}
              className="p-2 hover:bg-neutral-100 rounded transition-colors"
              title="Generar código QR"
            >
              <QrCode className="w-5 h-5 text-neutral-700" />
            </button>
          </div>
        );
      },
    },
  ];

  return (
    <div className="min-h-screen bg-bg-page">
      <NavigationBar />
      <toast.ToastContainer />

      <div className="container mx-auto px-8 py-16">
        {/* Encabezado */}
        <div className="flex items-center justify-between mb-8">
          <div>
            <h1 className="text-4xl font-bold text-neutral-900 mb-2">Inventario</h1>
            <p className="text-base text-neutral-700">
              Gestión completa de productos y stock
            </p>
          </div>
        </div>

        {/* Barra de búsqueda y acciones */}
        <div className="flex flex-col gap-4 mb-8">
          <div className="flex flex-col md:flex-row gap-4">
            <div className="flex-1">
              <Input
                icon={Search}
                placeholder="Buscar por nombre, SKU o código de barras... (Ctrl+F)"
                value={searchTerm}
                onChange={(e) => setSearchTerm(e.target.value)}
              />
            </div>
            <div className="flex gap-3 flex-wrap">
              <Button 
                variant="secondary"
                icon={<Filter className="w-5 h-5" />}
                onClick={() => setShowFilterModal(true)}
              >
                Filtros
              </Button>
              <div className="flex border border-neutral-300 rounded-lg overflow-hidden">
                <button
                  onClick={() => setViewMode('table')}
                  className={`p-2 transition-colors ${
                    viewMode === 'table' 
                      ? 'bg-primary-600 text-white' 
                      : 'bg-white text-neutral-700 hover:bg-neutral-50'
                  }`}
                  title="Vista tabla (Ctrl+V)"
                >
                  <List className="w-5 h-5" />
                </button>
                <button
                  onClick={() => setViewMode('grid')}
                  className={`p-2 transition-colors ${
                    viewMode === 'grid' 
                      ? 'bg-primary-600 text-white' 
                      : 'bg-white text-neutral-700 hover:bg-neutral-50'
                  }`}
                  title="Vista tarjetas (Ctrl+V)"
                >
                  <Grid3x3 className="w-5 h-5" />
                </button>
              </div>
              <Button 
                variant="primary" 
                icon={<Plus className="w-5 h-5" />}
                onClick={openCreateModal}
              >
                Nuevo
              </Button>
              <label htmlFor="import-input">
                <input
                  id="import-input"
                  type="file"
                  accept=".csv"
                  onChange={handleImport}
                  className="hidden"
                />
                <Button variant="secondary" icon={<Upload className="w-5 h-5" />} as="span">
                  Importar
                </Button>
              </label>
              <Button 
                variant="secondary" 
                icon={<Download className="w-5 h-5" />}
                onClick={handleExport}
              >
                Exportar
              </Button>
            </div>
          </div>

          {/* Filtros activos */}
          {(filters.categoryId || filters.locationId || filters.minPrice || filters.maxPrice || filters.stockStatus !== 'all') && (
            <div className="flex flex-wrap gap-2 items-center">
              <span className="text-sm text-neutral-600">Filtros activos:</span>
              {filters.categoryId && (
                <span className="inline-flex items-center gap-2 px-3 py-1 bg-primary-100 text-primary-700 rounded-full text-sm">
                  Categoría: {categories.find(c => c.id === filters.categoryId)?.name}
                  <button onClick={() => setFilters({...filters, categoryId: ''})} className="hover:text-primary-900">
                    <X className="w-3 h-3" />
                  </button>
                </span>
              )}
              {filters.locationId && (
                <span className="inline-flex items-center gap-2 px-3 py-1 bg-primary-100 text-primary-700 rounded-full text-sm">
                  Ubicación: {locations.find(l => l.id === filters.locationId)?.name}
                  <button onClick={() => setFilters({...filters, locationId: ''})} className="hover:text-primary-900">
                    <X className="w-3 h-3" />
                  </button>
                </span>
              )}
              {(filters.minPrice || filters.maxPrice) && (
                <span className="inline-flex items-center gap-2 px-3 py-1 bg-primary-100 text-primary-700 rounded-full text-sm">
                  Precio: ${filters.minPrice || '0'} - ${filters.maxPrice || '∞'}
                  <button onClick={() => setFilters({...filters, minPrice: '', maxPrice: ''})} className="hover:text-primary-900">
                    <X className="w-3 h-3" />
                  </button>
                </span>
              )}
              {filters.stockStatus !== 'all' && (
                <span className="inline-flex items-center gap-2 px-3 py-1 bg-primary-100 text-primary-700 rounded-full text-sm">
                  Stock: {filters.stockStatus === 'low' ? 'Bajo' : 'Normal'}
                  <button onClick={() => setFilters({...filters, stockStatus: 'all'})} className="hover:text-primary-900">
                    <X className="w-3 h-3" />
                  </button>
                </span>
              )}
              <button
                onClick={() => setFilters({ categoryId: '', locationId: '', minPrice: '', maxPrice: '', stockStatus: 'all' })}
                className="text-sm text-primary-600 hover:text-primary-700 font-medium"
              >
                Limpiar todos
              </button>
            </div>
          )}
        </div>

        {/* Tarjetas de estadísticas */}
        <div className="grid grid-cols-1 md:grid-cols-4 gap-4 mb-8">
          <div className="bg-bg-surface rounded-lg p-6 border border-neutral-200">
            <p className="text-sm font-medium text-neutral-700">Total Productos</p>
            <p className="text-3xl font-bold text-neutral-900 mt-2">{stats.totalProducts}</p>
          </div>
          <div className="bg-bg-surface rounded-lg p-6 border border-neutral-200">
            <p className="text-sm font-medium text-neutral-700">Stock Crítico</p>
            <p className="text-3xl font-bold text-error-700 mt-2">{stats.criticalStock}</p>
          </div>
          <div className="bg-bg-surface rounded-lg p-6 border border-neutral-200">
            <p className="text-sm font-medium text-neutral-700">Valor Total</p>
            <p className="text-3xl font-bold text-neutral-900 mt-2">
              ${stats.totalValue.toLocaleString(undefined, { minimumFractionDigits: 2, maximumFractionDigits: 2 })}
            </p>
          </div>
          <div className="bg-bg-surface rounded-lg p-6 border border-neutral-200">
            <p className="text-sm font-medium text-neutral-700">Resultados</p>
            <p className="text-3xl font-bold text-primary-500 mt-2">{stats.filteredCount}</p>
          </div>
        </div>

        {/* Tabla o Vista de Tarjetas */}
        {loading ? (
          <div className="bg-bg-surface rounded-lg border border-neutral-200 shadow-sm p-8">
            <TableSkeleton rows={8} columns={6} />
          </div>
        ) : viewMode === 'table' ? (
          <div className="bg-bg-surface rounded-lg border border-neutral-200 shadow-sm">
            <DataTable
              columns={columns}
              data={filteredProducts}
              loading={loading}
            />
          </div>
        ) : (
          <ProductCardView
            products={filteredProducts}
            onEdit={openEditModal}
            onGenerateBarcode={(product) => generateCode(product, 'barcode')}
            onGenerateQR={(product) => generateCode(product, 'qr')}
          />
        )}

        {/* Controles de Paginación */}
        {totalPages > 1 && (
          <div className="mt-8 flex items-center justify-between bg-bg-surface rounded-lg border border-neutral-200 px-6 py-4">
            <div className="text-sm text-neutral-700">
              Mostrando {((currentPage - 1) * pageSize) + 1} - {Math.min(currentPage * pageSize, totalCount)} de {totalCount} productos
            </div>
            
            <div className="flex items-center gap-2">
              <Button
                variant="secondary"
                onClick={() => goToPage(currentPage - 1)}
                disabled={currentPage === 1}
                icon={<ChevronLeft className="w-5 h-5" />}
              >
                Anterior
              </Button>
              
              <div className="flex gap-2">
                {Array.from({ length: Math.min(5, totalPages) }, (_, i) => {
                  let pageNum;
                  if (totalPages <= 5) {
                    pageNum = i + 1;
                  } else if (currentPage <= 3) {
                    pageNum = i + 1;
                  } else if (currentPage >= totalPages - 2) {
                    pageNum = totalPages - 4 + i;
                  } else {
                    pageNum = currentPage - 2 + i;
                  }

                  return (
                    <button
                      key={pageNum}
                      onClick={() => goToPage(pageNum)}
                      className={`px-4 py-2 rounded-lg font-medium transition-colors ${
                        currentPage === pageNum
                          ? 'bg-primary-600 text-white'
                          : 'bg-neutral-100 text-neutral-700 hover:bg-neutral-200'
                      }`}
                    >
                      {pageNum}
                    </button>
                  );
                })}
              </div>

              <Button
                variant="secondary"
                onClick={() => goToPage(currentPage + 1)}
                disabled={currentPage === totalPages}
                icon={<ChevronRight className="w-5 h-5" />}
              >
                Siguiente
              </Button>
            </div>
          </div>
        )}
      </div>

      {/* Modal de Filtros Avanzados */}
      <Modal
        isOpen={showFilterModal}
        onClose={() => setShowFilterModal(false)}
        title="Filtros Avanzados"
        size="md"
      >
        <div className="space-y-6">
          <div>
            <label className="block text-sm font-medium text-neutral-700 mb-2">
              Categoría
            </label>
            <select
              value={filters.categoryId}
              onChange={(e) => setFilters({...filters, categoryId: e.target.value})}
              className="w-full px-4 py-3 rounded-lg border border-neutral-300 focus:border-primary-500 focus:ring-2 focus:ring-primary-500/20 transition-all"
            >
              <option value="">Todas las categorías</option>
              {categories.map(cat => (
                <option key={cat.id} value={cat.id}>{cat.name}</option>
              ))}
            </select>
          </div>

          <div>
            <label className="block text-sm font-medium text-neutral-700 mb-2">
              Ubicación
            </label>
            <select
              value={filters.locationId}
              onChange={(e) => setFilters({...filters, locationId: e.target.value})}
              className="w-full px-4 py-3 rounded-lg border border-neutral-300 focus:border-primary-500 focus:ring-2 focus:ring-primary-500/20 transition-all"
            >
              <option value="">Todas las ubicaciones</option>
              {locations.map(loc => (
                <option key={loc.id} value={loc.id}>{loc.name}</option>
              ))}
            </select>
          </div>

          <div className="grid grid-cols-2 gap-4">
            <Input
              label="Precio Mínimo"
              type="number"
              step="0.01"
              min="0"
              value={filters.minPrice}
              onChange={(e) => setFilters({...filters, minPrice: e.target.value})}
              placeholder="0.00"
            />
            <Input
              label="Precio Máximo"
              type="number"
              step="0.01"
              min="0"
              value={filters.maxPrice}
              onChange={(e) => setFilters({...filters, maxPrice: e.target.value})}
              placeholder="999999.99"
            />
          </div>

          <div>
            <label className="block text-sm font-medium text-neutral-700 mb-2">
              Estado de Stock
            </label>
            <select
              value={filters.stockStatus}
              onChange={(e) => setFilters({...filters, stockStatus: e.target.value})}
              className="w-full px-4 py-3 rounded-lg border border-neutral-300 focus:border-primary-500 focus:ring-2 focus:ring-primary-500/20 transition-all"
            >
              <option value="all">Todos</option>
              <option value="low">Stock Bajo</option>
              <option value="normal">Stock Normal</option>
            </select>
          </div>

          <div className="flex justify-end gap-4 pt-4 border-t border-neutral-200">
            <Button
              type="button"
              variant="secondary"
              onClick={() => {
                setFilters({ categoryId: '', locationId: '', minPrice: '', maxPrice: '', stockStatus: 'all' });
                setShowFilterModal(false);
              }}
            >
              Limpiar Filtros
            </Button>
            <Button
              type="button"
              variant="primary"
              onClick={() => setShowFilterModal(false)}
            >
              Aplicar Filtros
            </Button>
          </div>
        </div>
      </Modal>

      {/* Modal de Producto (Crear/Editar) */}
      <Modal
        isOpen={showProductModal}
        onClose={closeProductModal}
        title={editingProductId ? 'Editar Producto' : 'Nuevo Producto'}
        size="lg"
      >
        <form onSubmit={handleSubmitProduct} className="space-y-6">
          <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
            <Input
              label="SKU *"
              value={formData.sku}
              onChange={(e) => setFormData({...formData, sku: e.target.value})}
              required
              disabled={submitting}
            />
            <Input
              label="Código de Barras"
              value={formData.barcode}
              onChange={(e) => setFormData({...formData, barcode: e.target.value})}
              disabled={submitting}
            />
            <div className="md:col-span-2">
              <Input
                label="Nombre *"
                value={formData.name}
                onChange={(e) => setFormData({...formData, name: e.target.value})}
                required
                disabled={submitting}
              />
            </div>
            <div className="md:col-span-2">
              <label className="block text-sm font-medium text-neutral-700 mb-2">
                Descripción
              </label>
              <textarea
                value={formData.description}
                onChange={(e) => setFormData({...formData, description: e.target.value})}
                className="w-full px-4 py-3 rounded-lg border border-neutral-300 focus:border-primary-500 focus:ring-2 focus:ring-primary-500/20 transition-all disabled:opacity-50 disabled:cursor-not-allowed"
                rows={3}
                disabled={submitting}
              />
            </div>
            <div>
              <label className="block text-sm font-medium text-neutral-700 mb-2">
                Categoría *
              </label>
              <select
                value={formData.category_id}
                onChange={(e) => setFormData({...formData, category_id: e.target.value})}
                className="w-full px-4 py-3 rounded-lg border border-neutral-300 focus:border-primary-500 focus:ring-2 focus:ring-primary-500/20 transition-all disabled:opacity-50 disabled:cursor-not-allowed"
                required
                disabled={submitting}
              >
                <option value="">Seleccionar categoría</option>
                {categories.map(cat => (
                  <option key={cat.id} value={cat.id}>{cat.name}</option>
                ))}
              </select>
            </div>
            <div>
              <label className="block text-sm font-medium text-neutral-700 mb-2">
                Ubicación *
              </label>
              <select
                value={formData.location_id}
                onChange={(e) => setFormData({...formData, location_id: e.target.value})}
                className="w-full px-4 py-3 rounded-lg border border-neutral-300 focus:border-primary-500 focus:ring-2 focus:ring-primary-500/20 transition-all disabled:opacity-50 disabled:cursor-not-allowed"
                required
                disabled={submitting}
              >
                <option value="">Seleccionar ubicación</option>
                {locations.map(loc => (
                  <option key={loc.id} value={loc.id}>{loc.name}</option>
                ))}
              </select>
            </div>
            <Input
              label="Precio Unitario *"
              type="number"
              step="0.01"
              min="0"
              value={formData.unit_price}
              onChange={(e) => setFormData({...formData, unit_price: e.target.value})}
              required
              disabled={submitting}
            />
            <Input
              label="Unidad de Medida"
              value={formData.unit_measure}
              onChange={(e) => setFormData({...formData, unit_measure: e.target.value})}
              disabled={submitting}
            />
            <Input
              label="Stock Actual *"
              type="number"
              min="0"
              value={formData.stock_current}
              onChange={(e) => setFormData({...formData, stock_current: e.target.value})}
              required
              disabled={submitting}
            />
            <Input
              label="Stock Mínimo *"
              type="number"
              min="0"
              value={formData.stock_minimum}
              onChange={(e) => setFormData({...formData, stock_minimum: e.target.value})}
              required
              disabled={submitting}
            />
            <Input
              label="Stock Máximo *"
              type="number"
              min="0"
              value={formData.stock_maximum}
              onChange={(e) => setFormData({...formData, stock_maximum: e.target.value})}
              required
              disabled={submitting}
            />
          </div>

          <div className="flex justify-end gap-4 pt-4 border-t border-neutral-200">
            <Button
              type="button"
              variant="secondary"
              onClick={closeProductModal}
              disabled={submitting}
            >
              Cancelar
            </Button>
            <Button type="submit" variant="primary" disabled={submitting}>
              {submitting ? 'Guardando...' : (editingProductId ? 'Actualizar Producto' : 'Crear Producto')}
            </Button>
          </div>
        </form>
      </Modal>

      {/* Modal Código de Barras/QR */}
      <Modal
        isOpen={showBarcodeModal}
        onClose={() => {
          setShowBarcodeModal(false);
          setBarcodeImage('');
        }}
        title={`Código - ${selectedProduct?.name}`}
        size="md"
      >
        <div className="text-center">
          {barcodeImage ? (
            <>
              <img src={barcodeImage} alt="Código generado" className="mx-auto mb-6 max-w-full" />
              <div className="flex gap-4 justify-center">
                <Button
                  variant="primary"
                  icon={<Download className="w-5 h-5" />}
                  onClick={() => {
                    const link = document.createElement('a');
                    link.href = barcodeImage;
                    link.download = `${selectedProduct?.sku}_codigo.svg`;
                    link.click();
                  }}
                >
                  Descargar
                </Button>
                <Button
                  variant="secondary"
                  onClick={() => window.print()}
                >
                  Imprimir
                </Button>
              </div>
            </>
          ) : (
            <div className="flex flex-col items-center justify-center py-8">
              <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-primary-600 mb-4"></div>
              <p className="text-neutral-700">Generando código...</p>
            </div>
          )}
        </div>
      </Modal>
    </div>
  );
}
