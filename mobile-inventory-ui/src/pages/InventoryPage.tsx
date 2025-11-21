import { useState, useEffect, useMemo } from 'react';
import { Product, FilterOptions } from '@/types';
import { ProductCard } from '@/components/ui/ProductCard';
import { AdvancedFilters } from '@/components/ui/AdvancedFilters';
import { VoiceSearch } from '@/components/ui/VoiceSearch';
import { Button } from '@/components/ui/Button';
import { Input } from '@/components/ui/Input';
import { 
  Search, 
  Filter, 
  Grid, 
  List, 
  SortAsc, 
  SortDesc,
  Mic,
  QrCode
} from 'lucide-react';
import { cn } from '@/lib/utils';
import { useDevice } from '@/hooks/useDevice';

interface InventoryPageProps {
  onProductSelect: (product: Product) => void;
  onQRScanner: () => void;
  onVoiceSearch: (query: string) => void;
}

type SortOption = 'name' | 'stock' | 'category' | 'lastUpdated';
type ViewMode = 'grid' | 'list';

export function InventoryPage({ 
  onProductSelect, 
  onQRScanner, 
  onVoiceSearch 
}: InventoryPageProps) {
  const { isIndustrialTablet } = useDevice();
  const [products, setProducts] = useState<Product[]>([]);
  const [filteredProducts, setFilteredProducts] = useState<Product[]>([]);
  const [filters, setFilters] = useState<FilterOptions>({});
  const [searchQuery, setSearchQuery] = useState('');
  const [viewMode, setViewMode] = useState<ViewMode>('grid');
  const [sortBy, setSortBy] = useState<SortOption>('name');
  const [sortOrder, setSortOrder] = useState<'asc' | 'desc'>('asc');
  const [showFilters, setShowFilters] = useState(false);
  const [showVoiceSearch, setShowVoiceSearch] = useState(false);

  // Datos simulados de productos
  useEffect(() => {
    const mockProducts: Product[] = [
      {
        id: '1',
        name: 'Laptop Dell Inspiron 15 3000',
        sku: 'LAP-DEL-001',
        category: 'Electrónicos',
        description: 'Laptop para oficina con procesador Intel Core i5, 8GB RAM, 256GB SSD',
        currentStock: 5,
        minStock: 10,
        maxStock: 50,
        unit: 'unidades',
        location: 'Almacén A - Estante 12',
        lastUpdated: new Date().toISOString(),
        status: 'active'
      },
      {
        id: '2',
        name: 'Mouse Inalámbrico Logitech MX Master 3',
        sku: 'MOU-LOG-002',
        category: 'Accesorios',
        description: 'Mouse ergonómico inalámbrico con scrollwheel',
        currentStock: 2,
        minStock: 20,
        maxStock: 100,
        unit: 'unidades',
        location: 'Almacén B - Estante 8',
        lastUpdated: new Date().toISOString(),
        status: 'active'
      },
      {
        id: '3',
        name: 'Cable HDMI 2.0 2 metros',
        sku: 'CAB-HDM-003',
        category: 'Cables',
        description: 'Cable HDMI de alta velocidad 4K@60Hz',
        currentStock: 0,
        minStock: 30,
        maxStock: 150,
        unit: 'unidades',
        location: 'Almacén A - Estante 15',
        lastUpdated: new Date().toISOString(),
        status: 'out_of_stock'
      },
      {
        id: '4',
        name: 'Teclado Mecánico Corsair K95',
        sku: 'TEC-COR-004',
        category: 'Accesorios',
        description: 'Teclado mecánico con switches Cherry MX',
        currentStock: 15,
        minStock: 10,
        maxStock: 50,
        unit: 'unidades',
        location: 'Almacén B - Estante 5',
        lastUpdated: new Date().toISOString(),
        status: 'active'
      },
      {
        id: '5',
        name: 'Monitor 24" Samsung FHD',
        sku: 'MON-SAM-005',
        category: 'Monitores',
        description: 'Monitor LED Full HD 1920x1080',
        currentStock: 8,
        minStock: 5,
        maxStock: 25,
        unit: 'unidades',
        location: 'Almacén C - Estante 3',
        lastUpdated: new Date().toISOString(),
        status: 'active'
      }
    ];
    setProducts(mockProducts);
    setFilteredProducts(mockProducts);
  }, []);

  // Filtrar y ordenar productos
  const filteredAndSortedProducts = useMemo(() => {
    let result = [...products];

    // Aplicar filtros
    if (filters.category) {
      result = result.filter(p => p.category === filters.category);
    }
    if (filters.location) {
      result = result.filter(p => p.location === filters.location);
    }
    if (filters.status) {
      result = result.filter(p => p.status === filters.status);
    }
    if (filters.stockLevel) {
      switch (filters.stockLevel) {
        case 'low':
          result = result.filter(p => p.currentStock <= p.minStock);
          break;
        case 'normal':
          result = result.filter(p => p.currentStock > p.minStock && p.currentStock < p.maxStock * 0.8);
          break;
        case 'high':
          result = result.filter(p => p.currentStock >= p.maxStock * 0.8);
          break;
      }
    }

    // Aplicar búsqueda
    if (searchQuery) {
      const query = searchQuery.toLowerCase();
      result = result.filter(p => 
        p.name.toLowerCase().includes(query) ||
        p.sku.toLowerCase().includes(query) ||
        p.description.toLowerCase().includes(query) ||
        p.category.toLowerCase().includes(query)
      );
    }

    // Ordenar
    result.sort((a, b) => {
      let aValue: any, bValue: any;
      
      switch (sortBy) {
        case 'name':
          aValue = a.name.toLowerCase();
          bValue = b.name.toLowerCase();
          break;
        case 'stock':
          aValue = a.currentStock;
          bValue = b.currentStock;
          break;
        case 'category':
          aValue = a.category.toLowerCase();
          bValue = b.category.toLowerCase();
          break;
        case 'lastUpdated':
          aValue = new Date(a.lastUpdated).getTime();
          bValue = new Date(b.lastUpdated).getTime();
          break;
        default:
          aValue = a.name.toLowerCase();
          bValue = b.name.toLowerCase();
      }

      if (aValue < bValue) return sortOrder === 'asc' ? -1 : 1;
      if (aValue > bValue) return sortOrder === 'asc' ? 1 : -1;
      return 0;
    });

    return result;
  }, [products, filters, searchQuery, sortBy, sortOrder]);

  useEffect(() => {
    setFilteredProducts(filteredAndSortedProducts);
  }, [filteredAndSortedProducts]);

  const categories = [...new Set(products.map(p => p.category))];
  const locations = [...new Set(products.map(p => p.location))];

  const handleStockUpdate = (productId: string, newStock: number) => {
    setProducts(prev => prev.map(p => 
      p.id === productId ? { ...p, currentStock: newStock } : p
    ));
  };

  const handleVoiceSearchResult = (transcript: string) => {
    setSearchQuery(transcript);
    setShowVoiceSearch(false);
    onVoiceSearch(transcript);
  };

  return (
    <div className="min-h-screen bg-gray-50 pb-20 md:pb-8">
      {/* Header */}
      <div className="bg-white shadow-sm border-b border-gray-200 sticky top-0 z-10">
        <div className="p-4 space-y-4">
          {/* Search Bar */}
          <div className="flex gap-2">
            <div className="flex-1 relative">
              <Input
                type="text"
                placeholder="Buscar productos..."
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                icon={<Search className="w-5 h-5" />}
                className="pr-20"
              />
              <div className="absolute right-2 top-1/2 transform -translate-y-1/2 flex gap-1">
                <button
                  onClick={() => setShowVoiceSearch(true)}
                  className="p-1 text-gray-400 hover:text-blue-600 transition-colors"
                >
                  <Mic className="w-5 h-5" />
                </button>
                <button
                  onClick={onQRScanner}
                  className="p-1 text-gray-400 hover:text-blue-600 transition-colors"
                >
                  <QrCode className="w-5 h-5" />
                </button>
              </div>
            </div>
          </div>

          {/* Controls Row */}
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-2">
              <Button
                variant="outline"
                size="sm"
                onClick={() => setShowFilters(!showFilters)}
                className={showFilters ? 'bg-blue-50 border-blue-200' : ''}
              >
                <Filter className="w-4 h-4 mr-2" />
                Filtros
              </Button>
              
              <select
                value={`${sortBy}-${sortOrder}`}
                onChange={(e) => {
                  const [field, order] = e.target.value.split('-');
                  setSortBy(field as SortOption);
                  setSortOrder(order as 'asc' | 'desc');
                }}
                className="px-3 py-2 text-sm border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500"
              >
                <option value="name-asc">Nombre A-Z</option>
                <option value="name-desc">Nombre Z-A</option>
                <option value="stock-asc">Stock ↑</option>
                <option value="stock-desc">Stock ↓</option>
                <option value="category-asc">Categoría A-Z</option>
                <option value="lastUpdated-desc">Más recientes</option>
              </select>
            </div>

            <div className="flex items-center gap-2">
              <button
                onClick={() => setViewMode('grid')}
                className={cn(
                  'p-2 rounded-lg transition-colors',
                  viewMode === 'grid' ? 'bg-blue-100 text-blue-600' : 'text-gray-400 hover:text-gray-600'
                )}
              >
                <Grid className="w-5 h-5" />
              </button>
              <button
                onClick={() => setViewMode('list')}
                className={cn(
                  'p-2 rounded-lg transition-colors',
                  viewMode === 'list' ? 'bg-blue-100 text-blue-600' : 'text-gray-400 hover:text-gray-600'
                )}
              >
                <List className="w-5 h-5" />
              </button>
            </div>
          </div>

          {/* Results Count */}
          <div className="flex items-center justify-between text-sm text-gray-600">
            <span>
              {filteredProducts.length} productos encontrados
            </span>
            {searchQuery && (
              <button
                onClick={() => setSearchQuery('')}
                className="text-blue-600 hover:text-blue-700"
              >
                Limpiar búsqueda
              </button>
            )}
          </div>
        </div>
      </div>

      {/* Advanced Filters */}
      {showFilters && (
        <div className="p-4">
          <AdvancedFilters
            filters={filters}
            onFiltersChange={setFilters}
            categories={categories}
            locations={locations}
            onApply={() => setShowFilters(false)}
            onClear={() => setFilters({})}
          />
        </div>
      )}

      {/* Products Grid/List */}
      <div className="p-4">
        {filteredProducts.length === 0 ? (
          <div className="text-center py-12">
            <div className="w-16 h-16 bg-gray-100 rounded-full flex items-center justify-center mx-auto mb-4">
              <Search className="w-8 h-8 text-gray-400" />
            </div>
            <h3 className="text-lg font-medium text-gray-900 mb-2">No se encontraron productos</h3>
            <p className="text-gray-600">
              {searchQuery ? 'Intenta con otros términos de búsqueda' : 'Ajusta los filtros para ver productos'}
            </p>
          </div>
        ) : (
          <div className={cn(
            viewMode === 'grid' 
              ? 'grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4' 
              : 'space-y-4'
          )}>
            {filteredProducts.map((product) => (
              <ProductCard
                key={product.id}
                product={product}
                onClick={() => onProductSelect(product)}
                onStockUpdate={isIndustrialTablet ? handleStockUpdate : undefined}
              />
            ))}
          </div>
        )}
      </div>

      {/* Voice Search Modal */}
      {showVoiceSearch && (
        <div className="fixed inset-0 bg-black bg-opacity-50 z-50 flex items-end md:items-center justify-center p-4">
          <div className="bg-white rounded-t-3xl md:rounded-3xl w-full max-w-md p-6">
            <div className="flex items-center justify-between mb-6">
              <h3 className="text-lg font-semibold text-gray-900">Búsqueda por Voz</h3>
              <button
                onClick={() => setShowVoiceSearch(false)}
                className="text-gray-400 hover:text-gray-600"
              >
                ✕
              </button>
            </div>
            
            <VoiceSearch
              onResult={handleVoiceSearchResult}
              onStart={() => console.log('Voice search started')}
              onEnd={() => console.log('Voice search ended')}
            />
          </div>
        </div>
      )}
    </div>
  );
}