import { Product } from '@/types';
import { cn } from '@/lib/utils';
import { Package, AlertTriangle, TrendingUp, TrendingDown } from 'lucide-react';

interface ProductCardProps {
  product: Product;
  onClick?: () => void;
  onStockUpdate?: (productId: string, newStock: number) => void;
}

export function ProductCard({ product, onClick, onStockUpdate }: ProductCardProps) {
  const getStockStatus = () => {
    if (product.currentStock <= 0) return 'out_of_stock';
    if (product.currentStock <= product.minStock) return 'low_stock';
    return 'normal';
  };

  const getStockStatusColor = () => {
    const status = getStockStatus();
    switch (status) {
      case 'out_of_stock': return 'text-red-600 bg-red-50';
      case 'low_stock': return 'text-orange-600 bg-orange-50';
      default: return 'text-green-600 bg-green-50';
    }
  };

  const getStockStatusIcon = () => {
    const status = getStockStatus();
    switch (status) {
      case 'out_of_stock': return <AlertTriangle className="w-4 h-4" />;
      case 'low_stock': return <TrendingDown className="w-4 h-4" />;
      default: return <TrendingUp className="w-4 h-4" />;
    }
  };

  const formatStock = () => {
    return `${product.currentStock} ${product.unit}`;
  };

  return (
    <div
      className={cn(
        'bg-white rounded-xl shadow-sm border border-gray-200 p-4 transition-all duration-200',
        'active:scale-[0.98] active:shadow-md',
        onClick && 'cursor-pointer hover:shadow-md'
      )}
      onClick={onClick}
    >
      {/* Header */}
      <div className="flex items-start justify-between mb-3">
        <div className="flex-1 min-w-0">
          <h3 className="font-semibold text-gray-900 text-lg leading-tight line-clamp-2">
            {product.name}
          </h3>
          <p className="text-sm text-gray-500 mt-1">
            SKU: {product.sku}
          </p>
        </div>
        
        {product.image ? (
          <img
            src={product.image}
            alt={product.name}
            className="w-16 h-16 rounded-lg object-cover ml-3"
          />
        ) : (
          <div className="w-16 h-16 bg-gray-100 rounded-lg flex items-center justify-center ml-3">
            <Package className="w-8 h-8 text-gray-400" />
          </div>
        )}
      </div>

      {/* Stock Status */}
      <div className="flex items-center justify-between mb-3">
        <div className={cn(
          'flex items-center px-3 py-1 rounded-full text-sm font-medium',
          getStockStatusColor()
        )}>
          {getStockStatusIcon()}
          <span className="ml-2 capitalize">
            {getStockStatus() === 'out_of_stock' ? 'Sin Stock' :
             getStockStatus() === 'low_stock' ? 'Stock Bajo' : 'Stock Normal'}
          </span>
        </div>
      </div>

      {/* Stock Info */}
      <div className="space-y-2">
        <div className="flex justify-between items-center">
          <span className="text-sm text-gray-600">Stock Actual:</span>
          <span className="font-semibold text-gray-900">{formatStock()}</span>
        </div>
        
        <div className="flex justify-between items-center">
          <span className="text-sm text-gray-600">Ubicación:</span>
          <span className="text-sm font-medium text-gray-900">{product.location}</span>
        </div>

        <div className="flex justify-between items-center">
          <span className="text-sm text-gray-600">Categoría:</span>
          <span className="text-sm font-medium text-gray-900">{product.category}</span>
        </div>
      </div>

      {/* Stock Progress Bar */}
      <div className="mt-4">
        <div className="flex justify-between text-xs text-gray-500 mb-1">
          <span>Mínimo: {product.minStock}</span>
          <span>Máximo: {product.maxStock}</span>
        </div>
        <div className="w-full bg-gray-200 rounded-full h-2">
          <div
            className={cn(
              'h-2 rounded-full transition-all duration-300',
              getStockStatus() === 'out_of_stock' ? 'bg-red-500' :
              getStockStatus() === 'low_stock' ? 'bg-orange-500' : 'bg-green-500'
            )}
            style={{
              width: `${Math.min((product.currentStock / product.maxStock) * 100, 100)}%`
            }}
          />
        </div>
      </div>

      {/* Quick Actions (solo para dispositivos táctiles) */}
      {onStockUpdate && (
        <div className="flex gap-2 mt-4">
          <button
            onClick={(e) => {
              e.stopPropagation();
              onStockUpdate(product.id, Math.max(0, product.currentStock - 1));
            }}
            className="flex-1 bg-red-50 text-red-600 py-2 px-3 rounded-lg text-sm font-medium hover:bg-red-100 transition-colors"
          >
            -1
          </button>
          <button
            onClick={(e) => {
              e.stopPropagation();
              onStockUpdate(product.id, product.currentStock + 1);
            }}
            className="flex-1 bg-green-50 text-green-600 py-2 px-3 rounded-lg text-sm font-medium hover:bg-green-100 transition-colors"
          >
            +1
          </button>
        </div>
      )}
    </div>
  );
}