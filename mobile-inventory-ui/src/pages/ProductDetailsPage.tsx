import { useState } from 'react';
import { Product } from '@/types';
import { Button } from '@/components/ui/Button';
import { Input } from '@/components/ui/Input';
import { 
  ArrowLeft, 
  Edit, 
  Package, 
  MapPin, 
  Calendar, 
  AlertTriangle,
  Plus,
  Minus,
  Save,
  QrCode,
  BarChart3
} from 'lucide-react';
import { cn } from '@/lib/utils';

interface ProductDetailsPageProps {
  product: Product;
  onBack: () => void;
  onUpdate: (product: Product) => void;
}

export function ProductDetailsPage({ product, onBack, onUpdate }: ProductDetailsPageProps) {
  const [isEditing, setIsEditing] = useState(false);
  const [editForm, setEditForm] = useState(product);
  const [stockAdjustment, setStockAdjustment] = useState(0);
  const [adjustmentReason, setAdjustmentReason] = useState('');
  const [showAdjustment, setShowAdjustment] = useState(false);

  const handleSave = () => {
    onUpdate(editForm);
    setIsEditing(false);
  };

  const handleStockAdjustment = () => {
    if (stockAdjustment === 0) return;
    
    const newStock = Math.max(0, product.currentStock + stockAdjustment);
    const updatedProduct = { ...product, currentStock: newStock };
    onUpdate(updatedProduct);
    
    setStockAdjustment(0);
    setAdjustmentReason('');
    setShowAdjustment(false);
  };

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

  const getStockStatusText = () => {
    const status = getStockStatus();
    switch (status) {
      case 'out_of_stock': return 'Sin Stock';
      case 'low_stock': return 'Stock Bajo';
      default: return 'Stock Normal';
    }
  };

  return (
    <div className="min-h-screen bg-gray-50">
      {/* Header */}
      <div className="bg-white shadow-sm border-b border-gray-200 sticky top-0 z-10">
        <div className="flex items-center justify-between p-4">
          <div className="flex items-center">
            <button
              onClick={onBack}
              className="p-2 -ml-2 text-gray-600 hover:text-gray-900 hover:bg-gray-100 rounded-lg transition-colors"
            >
              <ArrowLeft className="w-6 h-6" />
            </button>
            <h1 className="ml-2 text-lg font-semibold text-gray-900">
              Detalles del Producto
            </h1>
          </div>
          
          {!isEditing && (
            <Button
              variant="outline"
              size="sm"
              onClick={() => setIsEditing(true)}
            >
              <Edit className="w-4 h-4 mr-2" />
              Editar
            </Button>
          )}
        </div>
      </div>

      <div className="p-4 space-y-6">
        {/* Product Header */}
        <div className="bg-white rounded-xl shadow-sm border border-gray-200 p-6">
          <div className="flex items-start justify-between mb-4">
            <div className="flex-1">
              {isEditing ? (
                <Input
                  value={editForm.name}
                  onChange={(e) => setEditForm({ ...editForm, name: e.target.value })}
                  className="text-xl font-semibold mb-2"
                />
              ) : (
                <h1 className="text-2xl font-bold text-gray-900 mb-2">
                  {product.name}
                </h1>
              )}
              
              {isEditing ? (
                <Input
                  value={editForm.sku}
                  onChange={(e) => setEditForm({ ...editForm, sku: e.target.value })}
                  placeholder="SKU"
                />
              ) : (
                <p className="text-gray-600">SKU: {product.sku}</p>
              )}
            </div>
            
            <div className="ml-4">
              {product.image ? (
                <img
                  src={product.image}
                  alt={product.name}
                  className="w-20 h-20 rounded-xl object-cover"
                />
              ) : (
                <div className="w-20 h-20 bg-gray-100 rounded-xl flex items-center justify-center">
                  <Package className="w-10 h-10 text-gray-400" />
                </div>
              )}
            </div>
          </div>

          {/* Stock Status */}
          <div className={cn(
            'inline-flex items-center px-4 py-2 rounded-full text-sm font-medium',
            getStockStatusColor()
          )}>
            <Package className="w-4 h-4 mr-2" />
            {getStockStatusText()}
          </div>
        </div>

        {/* Stock Information */}
        <div className="bg-white rounded-xl shadow-sm border border-gray-200 p-6">
          <div className="flex items-center justify-between mb-4">
            <h2 className="text-lg font-semibold text-gray-900">Información de Stock</h2>
            <Button
              variant="outline"
              size="sm"
              onClick={() => setShowAdjustment(true)}
            >
              <BarChart3 className="w-4 h-4 mr-2" />
              Ajustar Stock
            </Button>
          </div>

          <div className="space-y-4">
            <div className="grid grid-cols-3 gap-4 text-center">
              <div>
                <p className="text-2xl font-bold text-gray-900">{product.currentStock}</p>
                <p className="text-sm text-gray-600">Actual</p>
              </div>
              <div>
                <p className="text-2xl font-bold text-orange-600">{product.minStock}</p>
                <p className="text-sm text-gray-600">Mínimo</p>
              </div>
              <div>
                <p className="text-2xl font-bold text-green-600">{product.maxStock}</p>
                <p className="text-sm text-gray-600">Máximo</p>
              </div>
            </div>

            {/* Stock Progress Bar */}
            <div className="mt-4">
              <div className="flex justify-between text-sm text-gray-600 mb-2">
                <span>Progreso del Stock</span>
                <span>{Math.round((product.currentStock / product.maxStock) * 100)}%</span>
              </div>
              <div className="w-full bg-gray-200 rounded-full h-3">
                <div
                  className={cn(
                    'h-3 rounded-full transition-all duration-300',
                    getStockStatus() === 'out_of_stock' ? 'bg-red-500' :
                    getStockStatus() === 'low_stock' ? 'bg-orange-500' : 'bg-green-500'
                  )}
                  style={{
                    width: `${Math.min((product.currentStock / product.maxStock) * 100, 100)}%`
                  }}
                />
              </div>
            </div>
          </div>
        </div>

        {/* Product Details */}
        <div className="bg-white rounded-xl shadow-sm border border-gray-200 p-6">
          <h2 className="text-lg font-semibold text-gray-900 mb-4">Detalles del Producto</h2>
          
          <div className="space-y-4">
            <div className="flex items-center">
              <MapPin className="w-5 h-5 text-gray-400 mr-3" />
              <div>
                <p className="text-sm text-gray-600">Ubicación</p>
                {isEditing ? (
                  <Input
                    value={editForm.location}
                    onChange={(e) => setEditForm({ ...editForm, location: e.target.value })}
                  />
                ) : (
                  <p className="font-medium text-gray-900">{product.location}</p>
                )}
              </div>
            </div>

            <div className="flex items-center">
              <Package className="w-5 h-5 text-gray-400 mr-3" />
              <div>
                <p className="text-sm text-gray-600">Categoría</p>
                {isEditing ? (
                  <Input
                    value={editForm.category}
                    onChange={(e) => setEditForm({ ...editForm, category: e.target.value })}
                  />
                ) : (
                  <p className="font-medium text-gray-900">{product.category}</p>
                )}
              </div>
            </div>

            <div className="flex items-center">
              <Calendar className="w-5 h-5 text-gray-400 mr-3" />
              <div>
                <p className="text-sm text-gray-600">Última Actualización</p>
                <p className="font-medium text-gray-900">
                  {new Date(product.lastUpdated).toLocaleString('es-ES')}
                </p>
              </div>
            </div>
          </div>

          {/* Description */}
          <div className="mt-6">
            <p className="text-sm text-gray-600 mb-2">Descripción</p>
            {isEditing ? (
              <textarea
                value={editForm.description}
                onChange={(e) => setEditForm({ ...editForm, description: e.target.value })}
                className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500"
                rows={4}
              />
            ) : (
              <p className="text-gray-900">{product.description}</p>
            )}
          </div>
        </div>

        {/* Quick Actions */}
        <div className="grid grid-cols-2 gap-4">
          <Button
            variant="outline"
            onClick={() => onUpdate({ ...product, currentStock: Math.max(0, product.currentStock - 1) })}
            className="h-12"
          >
            <Minus className="w-4 h-4 mr-2" />
            Salida Stock
          </Button>
          <Button
            onClick={() => onUpdate({ ...product, currentStock: product.currentStock + 1 })}
            className="h-12"
          >
            <Plus className="w-4 h-4 mr-2" />
            Entrada Stock
          </Button>
        </div>

        {/* Action Buttons */}
        {isEditing && (
          <div className="flex gap-4">
            <Button
              variant="outline"
              onClick={() => {
                setIsEditing(false);
                setEditForm(product);
              }}
              className="flex-1"
            >
              Cancelar
            </Button>
            <Button
              onClick={handleSave}
              className="flex-1"
            >
              <Save className="w-4 h-4 mr-2" />
              Guardar Cambios
            </Button>
          </div>
        )}
      </div>

      {/* Stock Adjustment Modal */}
      {showAdjustment && (
        <div className="fixed inset-0 bg-black bg-opacity-50 z-50 flex items-end md:items-center justify-center p-4">
          <div className="bg-white rounded-t-3xl md:rounded-3xl w-full max-w-md p-6">
            <div className="flex items-center justify-between mb-6">
              <h3 className="text-lg font-semibold text-gray-900">Ajustar Stock</h3>
              <button
                onClick={() => setShowAdjustment(false)}
                className="text-gray-400 hover:text-gray-600"
              >
                ✕
              </button>
            </div>

            <div className="space-y-4">
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-2">
                  Cantidad a ajustar
                </label>
                <div className="flex items-center gap-2">
                  <Button
                    variant="outline"
                    size="sm"
                    onClick={() => setStockAdjustment(Math.max(-100, stockAdjustment - 1))}
                  >
                    <Minus className="w-4 h-4" />
                  </Button>
                  <Input
                    type="number"
                    value={stockAdjustment}
                    onChange={(e) => setStockAdjustment(parseInt(e.target.value) || 0)}
                    className="text-center"
                  />
                  <Button
                    variant="outline"
                    size="sm"
                    onClick={() => setStockAdjustment(Math.min(100, stockAdjustment + 1))}
                  >
                    <Plus className="w-4 h-4" />
                  </Button>
                </div>
                <p className="text-sm text-gray-600 mt-1">
                  Stock actual: {product.currentStock} → 
                  <span className="font-semibold"> {Math.max(0, product.currentStock + stockAdjustment)}</span>
                </p>
              </div>

              <div>
                <label className="block text-sm font-medium text-gray-700 mb-2">
                  Motivo del ajuste
                </label>
                <select
                  value={adjustmentReason}
                  onChange={(e) => setAdjustmentReason(e.target.value)}
                  className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500"
                >
                  <option value="">Selecciona un motivo</option>
                  <option value="ajuste_inventario">Ajuste de inventario</option>
                  <option value="merma">Merma/Deterioro</option>
                  <option value="perdida">Pérdida/Robo</option>
                  <option value="devolucion">Devolución</option>
                  <option value="otro">Otro</option>
                </select>
              </div>

              <Button
                onClick={handleStockAdjustment}
                disabled={stockAdjustment === 0}
                className="w-full"
              >
                <Save className="w-4 h-4 mr-2" />
                Aplicar Ajuste
              </Button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}