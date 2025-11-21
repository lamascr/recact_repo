import { useState, useEffect } from 'react';
import { Product, InventoryMovement } from '@/types';
import { Button } from '@/components/ui/Button';
import { Input } from '@/components/ui/Input';
import { QRBarcodeScanner } from '@/components/ui/QRBarcodeScanner';
import { 
  Package, 
  ArrowLeft, 
  Plus, 
  Minus, 
  Save, 
  QrCode,
  Search,
  TrendingUp,
  TrendingDown,
  BarChart3
} from 'lucide-react';
import { cn } from '@/lib/utils';

interface StockManagementPageProps {
  onBack: () => void;
}

export function StockManagementPage({ onBack }: StockManagementPageProps) {
  const [movements, setMovements] = useState<InventoryMovement[]>([]);
  const [products, setProducts] = useState<Product[]>([]);
  const [showQRScanner, setShowQRScanner] = useState(false);
  const [selectedProduct, setSelectedProduct] = useState<Product | null>(null);
  const [movementForm, setMovementForm] = useState({
    type: 'in' as 'in' | 'out' | 'adjustment',
    quantity: 1,
    reason: '',
    location: ''
  });

  // Datos simulados
  useEffect(() => {
    const mockProducts: Product[] = [
      {
        id: '1',
        name: 'Laptop Dell Inspiron 15',
        sku: 'LAP-DEL-001',
        category: 'Electrónicos',
        description: 'Laptop para oficina',
        currentStock: 5,
        minStock: 10,
        maxStock: 50,
        unit: 'unidades',
        location: 'Almacén A',
        lastUpdated: new Date().toISOString(),
        status: 'active'
      },
      {
        id: '2',
        name: 'Mouse Inalámbrico Logitech',
        sku: 'MOU-LOG-002',
        category: 'Accesorios',
        description: 'Mouse ergonómico',
        currentStock: 25,
        minStock: 20,
        maxStock: 100,
        unit: 'unidades',
        location: 'Almacén B',
        lastUpdated: new Date().toISOString(),
        status: 'active'
      }
    ];

    setProducts(mockProducts);

    // Movimientos simulados
    const mockMovements: InventoryMovement[] = [
      {
        id: '1',
        productId: '1',
        type: 'in',
        quantity: 10,
        reason: 'Compra nueva',
        timestamp: new Date(Date.now() - 86400000).toISOString(), // ayer
        userId: 'user1',
        location: 'Almacén A'
      },
      {
        id: '2',
        productId: '1',
        type: 'out',
        quantity: 3,
        reason: 'Venta',
        timestamp: new Date(Date.now() - 43200000).toISOString(), // hace 12 horas
        userId: 'user2',
        location: 'Almacén A'
      },
      {
        id: '3',
        productId: '2',
        type: 'in',
        quantity: 50,
        reason: 'Reposición de stock',
        timestamp: new Date(Date.now() - 3600000).toISOString(), // hace 1 hora
        userId: 'user1',
        location: 'Almacén B'
      }
    ];

    setMovements(mockMovements);
  }, []);

  const handleQRCodeResult = (result: string) => {
    setShowQRScanner(false);
    
    // Buscar producto por código QR/barcode
    const product = products.find(p => p.sku === result || p.barcode === result);
    if (product) {
      setSelectedProduct(product);
    }
  };

  const handleMovementSubmit = () => {
    if (!selectedProduct) return;

    const newMovement: InventoryMovement = {
      id: Date.now().toString(),
      productId: selectedProduct.id,
      type: movementForm.type,
      quantity: movementForm.quantity,
      reason: movementForm.reason,
      timestamp: new Date().toISOString(),
      userId: 'current-user',
      location: movementForm.location || selectedProduct.location
    };

    // Actualizar stock del producto
    const updatedProducts = products.map(p => {
      if (p.id === selectedProduct.id) {
        const newStock = movementForm.type === 'out' 
          ? Math.max(0, p.currentStock - movementForm.quantity)
          : p.currentStock + movementForm.quantity;
        return { ...p, currentStock: newStock };
      }
      return p;
    });

    setProducts(updatedProducts);
    setMovements([newMovement, ...movements]);
    setSelectedProduct(null);
    setMovementForm({
      type: 'in',
      quantity: 1,
      reason: '',
      location: ''
    });
  };

  const getMovementIcon = (type: string) => {
    switch (type) {
      case 'in': return <TrendingUp className="w-4 h-4 text-green-600" />;
      case 'out': return <TrendingDown className="w-4 h-4 text-red-600" />;
      default: return <BarChart3 className="w-4 h-4 text-blue-600" />;
    }
  };

  const getMovementColor = (type: string) => {
    switch (type) {
      case 'in': return 'text-green-600 bg-green-50';
      case 'out': return 'text-red-600 bg-red-50';
      default: return 'text-blue-600 bg-blue-50';
    }
  };

  const getProductName = (productId: string) => {
    const product = products.find(p => p.id === productId);
    return product?.name || 'Producto no encontrado';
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
              Gestión de Stock
            </h1>
          </div>
          
          <Button
            variant="outline"
            size="sm"
            onClick={() => setShowQRScanner(true)}
          >
            <QrCode className="w-4 h-4 mr-2" />
            Escanear
          </Button>
        </div>
      </div>

      <div className="p-4 space-y-6">
        {/* Quick Movement Form */}
        <div className="bg-white rounded-xl shadow-sm border border-gray-200 p-6">
          <h2 className="text-lg font-semibold text-gray-900 mb-4">
            Nuevo Movimiento de Stock
          </h2>

          {/* Product Selection */}
          <div className="mb-4">
            <label className="block text-sm font-medium text-gray-700 mb-2">
              Producto Seleccionado
            </label>
            {selectedProduct ? (
              <div className="flex items-center justify-between p-4 bg-blue-50 rounded-lg border border-blue-200">
                <div className="flex-1">
                  <h3 className="font-medium text-gray-900">{selectedProduct.name}</h3>
                  <p className="text-sm text-gray-600">SKU: {selectedProduct.sku}</p>
                  <p className="text-sm text-blue-600 font-medium">
                    Stock actual: {selectedProduct.currentStock} {selectedProduct.unit}
                  </p>
                </div>
                <button
                  onClick={() => setSelectedProduct(null)}
                  className="text-gray-400 hover:text-gray-600"
                >
                  ✕
                </button>
              </div>
            ) : (
              <div className="p-4 border-2 border-dashed border-gray-300 rounded-lg text-center">
                <Package className="w-8 h-8 text-gray-400 mx-auto mb-2" />
                <p className="text-gray-600">
                  Selecciona un producto escaneando un código o buscándolo manualmente
                </p>
              </div>
            )}
          </div>

          {/* Movement Form */}
          {selectedProduct && (
            <div className="space-y-4">
              <div className="grid grid-cols-2 gap-4">
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-2">
                    Tipo de Movimiento
                  </label>
                  <select
                    value={movementForm.type}
                    onChange={(e) => setMovementForm({ ...movementForm, type: e.target.value as any })}
                    className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500"
                  >
                    <option value="in">Entrada (+)</option>
                    <option value="out">Salida (-)</option>
                    <option value="adjustment">Ajuste</option>
                  </select>
                </div>

                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-2">
                    Cantidad
                  </label>
                  <Input
                    type="number"
                    min="1"
                    value={movementForm.quantity}
                    onChange={(e) => setMovementForm({ ...movementForm, quantity: parseInt(e.target.value) || 1 })}
                  />
                </div>
              </div>

              <div>
                <label className="block text-sm font-medium text-gray-700 mb-2">
                  Motivo
                </label>
                <select
                  value={movementForm.reason}
                  onChange={(e) => setMovementForm({ ...movementForm, reason: e.target.value })}
                  className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500"
                >
                  <option value="">Selecciona un motivo</option>
                  <option value="compra">Compra/Adquisición</option>
                  <option value="venta">Venta</option>
                  <option value="ajuste_inventario">Ajuste de inventario</option>
                  <option value="merma">Merma/Deterioro</option>
                  <option value="transferencia">Transferencia</option>
                  <option value="devolucion">Devolución</option>
                  <option value="otro">Otro</option>
                </select>
              </div>

              <div>
                <label className="block text-sm font-medium text-gray-700 mb-2">
                  Ubicación (opcional)
                </label>
                <Input
                  type="text"
                  value={movementForm.location}
                  onChange={(e) => setMovementForm({ ...movementForm, location: e.target.value })}
                  placeholder={selectedProduct.location}
                />
              </div>

              {/* Preview */}
              <div className="p-4 bg-gray-50 rounded-lg">
                <h4 className="font-medium text-gray-900 mb-2">Vista Previa</h4>
                <div className="flex items-center justify-between">
                  <span className="text-sm text-gray-600">
                    {movementForm.type === 'out' ? '-' : '+'}{movementForm.quantity} unidades
                  </span>
                  <span className="text-sm font-medium text-gray-900">
                    Nuevo stock: {
                      movementForm.type === 'out'
                        ? Math.max(0, selectedProduct.currentStock - movementForm.quantity)
                        : selectedProduct.currentStock + movementForm.quantity
                    }
                  </span>
                </div>
              </div>

              <Button
                onClick={handleMovementSubmit}
                disabled={!movementForm.reason}
                className="w-full"
              >
                <Save className="w-4 h-4 mr-2" />
                Registrar Movimiento
              </Button>
            </div>
          )}
        </div>

        {/* Recent Movements */}
        <div className="bg-white rounded-xl shadow-sm border border-gray-200">
          <div className="p-6 border-b border-gray-200">
            <h2 className="text-lg font-semibold text-gray-900">
              Movimientos Recientes
            </h2>
          </div>

          <div className="divide-y divide-gray-200">
            {movements.map((movement) => (
              <div key={movement.id} className="p-4 hover:bg-gray-50 transition-colors">
                <div className="flex items-center justify-between">
                  <div className="flex-1">
                    <div className="flex items-center mb-2">
                      {getMovementIcon(movement.type)}
                      <span className="ml-2 font-medium text-gray-900">
                        {getProductName(movement.productId)}
                      </span>
                      <span className={cn(
                        'ml-2 px-2 py-1 text-xs font-medium rounded-full',
                        getMovementColor(movement.type)
                      )}>
                        {movement.type === 'in' ? 'ENTRADA' : 
                         movement.type === 'out' ? 'SALIDA' : 'AJUSTE'}
                      </span>
                    </div>
                    
                    <div className="text-sm text-gray-600 space-y-1">
                      <p>
                        <span className="font-medium">Cantidad:</span> {movement.quantity}
                      </p>
                      <p>
                        <span className="font-medium">Motivo:</span> {movement.reason}
                      </p>
                      <p>
                        <span className="font-medium">Fecha:</span> {new Date(movement.timestamp).toLocaleString('es-ES')}
                      </p>
                      {movement.location && (
                        <p>
                          <span className="font-medium">Ubicación:</span> {movement.location}
                        </p>
                      )}
                    </div>
                  </div>
                  
                  <div className="text-right">
                    <span className="text-2xl font-bold text-gray-900">
                      {movement.type === 'out' ? '-' : '+'}{movement.quantity}
                    </span>
                  </div>
                </div>
              </div>
            ))}

            {movements.length === 0 && (
              <div className="p-8 text-center">
                <Package className="w-12 h-12 text-gray-400 mx-auto mb-4" />
                <h3 className="text-lg font-medium text-gray-900 mb-2">
                  No hay movimientos registrados
                </h3>
                <p className="text-gray-600">
                  Los movimientos de stock aparecerán aquí
                </p>
              </div>
            )}
          </div>
        </div>
      </div>

      {/* QR Scanner Modal */}
      {showQRScanner && (
        <QRBarcodeScanner
          onScan={handleQRCodeResult}
          onClose={() => setShowQRScanner(false)}
          title="Escanear Producto para Stock"
        />
      )}
    </div>
  );
}