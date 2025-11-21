import React from 'react';
import { Product } from '@/types/database';
import { Edit, Barcode, QrCode, Package } from 'lucide-react';

interface ProductCardViewProps {
  products: Product[];
  onEdit: (product: Product) => void;
  onGenerateBarcode: (product: Product) => void;
  onGenerateQR: (product: Product) => void;
}

export const ProductCardView: React.FC<ProductCardViewProps> = ({
  products,
  onEdit,
  onGenerateBarcode,
  onGenerateQR,
}) => {
  if (products.length === 0) {
    return (
      <div className="text-center py-16">
        <Package className="w-16 h-16 text-neutral-300 mx-auto mb-4" />
        <p className="text-neutral-500 text-lg">No se encontraron productos</p>
      </div>
    );
  }

  return (
    <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-6">
      {products.map((product) => (
        <div
          key={product.id}
          className="bg-bg-surface rounded-lg border border-neutral-200 shadow-sm hover:shadow-md transition-shadow overflow-hidden"
        >
          <div className="p-6">
            <div className="flex items-start justify-between mb-4">
              <div className="flex-1">
                <h3 className="text-lg font-bold text-neutral-900 mb-1 line-clamp-2">
                  {product.name}
                </h3>
                <p className="text-sm text-neutral-500">SKU: {product.sku}</p>
              </div>
              <div
                className={`px-3 py-1 rounded-full text-xs font-semibold ${
                  product.stock_current <= product.stock_minimum
                    ? 'bg-error-100 text-error-700'
                    : 'bg-success-100 text-success-700'
                }`}
              >
                {product.stock_current <= product.stock_minimum ? 'Bajo' : 'OK'}
              </div>
            </div>

            {product.description && (
              <p className="text-sm text-neutral-700 mb-4 line-clamp-2">
                {product.description}
              </p>
            )}

            <div className="space-y-3 mb-6">
              <div className="flex justify-between items-center">
                <span className="text-sm text-neutral-600">Precio:</span>
                <span className="text-lg font-bold text-primary-600">
                  ${product.unit_price.toFixed(2)}
                </span>
              </div>

              <div className="flex justify-between items-center">
                <span className="text-sm text-neutral-600">Stock:</span>
                <span className={`text-lg font-bold ${
                  product.stock_current <= product.stock_minimum
                    ? 'text-error-700'
                    : 'text-success-700'
                }`}>
                  {product.stock_current} {product.unit_measure}
                </span>
              </div>

              <div className="pt-3 border-t border-neutral-200">
                <div className="flex justify-between text-xs text-neutral-600">
                  <span>Mínimo: {product.stock_minimum}</span>
                  <span>Máximo: {product.stock_maximum}</span>
                </div>
              </div>
            </div>

            <div className="flex gap-2">
              <button
                onClick={() => onEdit(product)}
                className="flex-1 flex items-center justify-center gap-2 px-3 py-2 bg-primary-600 text-white rounded-lg hover:bg-primary-700 transition-colors text-sm font-medium"
                title="Editar"
              >
                <Edit className="w-4 h-4" />
                Editar
              </button>
              <button
                onClick={() => onGenerateBarcode(product)}
                className="p-2 border border-neutral-300 rounded-lg hover:bg-neutral-50 transition-colors"
                title="Código de barras"
              >
                <Barcode className="w-4 h-4 text-neutral-700" />
              </button>
              <button
                onClick={() => onGenerateQR(product)}
                className="p-2 border border-neutral-300 rounded-lg hover:bg-neutral-50 transition-colors"
                title="Código QR"
              >
                <QrCode className="w-4 h-4 text-neutral-700" />
              </button>
            </div>
          </div>
        </div>
      ))}
    </div>
  );
};
