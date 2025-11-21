import { useState, useEffect } from 'react';
import { BrowserRouter as Router, Routes, Route, Navigate } from 'react-router-dom';
import { AuthProvider, useAuth } from './contexts/AuthContext';
import { useDevice } from './hooks/useDevice';
import { LoginPage } from './pages/LoginPage';
import { DashboardPage } from './pages/DashboardPage';
import { InventoryPage } from './pages/InventoryPage';
import { ProductDetailsPage } from './pages/ProductDetailsPage';
import { StockManagementPage } from './pages/StockManagementPage';
import { BottomNavigation, SideNavigation } from './components/ui/Navigation';
import { QRBarcodeScanner } from './components/ui/QRBarcodeScanner';
import { Product } from './types';
import { 
  Home, 
  Package, 
  BarChart3, 
  Settings, 
  QrCode,
  Bell,
  Menu
} from 'lucide-react';

function AppContent() {
  const { user, isLoading } = useAuth();
  const { isIndustrialTablet } = useDevice();
  const [currentSection, setCurrentSection] = useState('dashboard');
  const [selectedProduct, setSelectedProduct] = useState<Product | null>(null);
  const [showQRScanner, setShowQRScanner] = useState(false);
  const [sidebarOpen, setSidebarOpen] = useState(false);

  // Mock products data for demo
  const [products, setProducts] = useState<Product[]>([]);

  useEffect(() => {
    // Mock products data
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
      }
    ];
    setProducts(mockProducts);
  }, []);

  const handleProductSelect = (product: Product) => {
    setSelectedProduct(product);
    setCurrentSection('product-details');
  };

  const handleProductUpdate = (updatedProduct: Product) => {
    setProducts(prev => prev.map(p => p.id === updatedProduct.id ? updatedProduct : p));
    if (selectedProduct?.id === updatedProduct.id) {
      setSelectedProduct(updatedProduct);
    }
  };

  const handleBackToInventory = () => {
    setCurrentSection('inventory');
    setSelectedProduct(null);
  };

  const handleVoiceSearch = (query: string) => {
    console.log('Voice search:', query);
    setCurrentSection('inventory');
  };

  const handleQRCodeResult = (result: string) => {
    setShowQRScanner(false);
    
    // Buscar producto por código
    const product = products.find(p => p.sku === result || p.barcode === result);
    if (product) {
      setSelectedProduct(product);
      setCurrentSection('product-details');
    }
  };

  const navigationItems = [
    { id: 'dashboard', label: 'Inicio', icon: <Home className="w-5 h-5" /> },
    { id: 'inventory', label: 'Inventario', icon: <Package className="w-5 h-5" /> },
    { id: 'stock', label: 'Stock', icon: <BarChart3 className="w-5 h-5" /> },
    { id: 'scan', label: 'Escanear', icon: <QrCode className="w-5 h-5" /> },
    { id: 'alerts', label: 'Alertas', icon: <Bell className="w-5 h-5" />, badge: 3 },
  ];

  const sidebarItems = [
    { id: 'dashboard', label: 'Dashboard', icon: <Home className="w-5 h-5" /> },
    { id: 'inventory', label: 'Inventario', icon: <Package className="w-5 h-5" /> },
    { id: 'stock', label: 'Gestión de Stock', icon: <BarChart3 className="w-5 h-5" /> },
    { id: 'movements', label: 'Movimientos', icon: <BarChart3 className="w-5 h-5" /> },
    { id: 'reports', label: 'Reportes', icon: <BarChart3 className="w-5 h-5" /> },
    { id: 'alerts', label: 'Alertas', icon: <Bell className="w-5 h-5" />, badge: 3 },
    { id: 'settings', label: 'Configuración', icon: <Settings className="w-5 h-5" /> },
  ];

  if (isLoading) {
    return (
      <div className="min-h-screen bg-gray-50 flex items-center justify-center">
        <div className="text-center">
          <div className="w-12 h-12 border-4 border-blue-600 border-t-transparent rounded-full animate-spin mx-auto mb-4"></div>
          <p className="text-gray-600">Cargando aplicación...</p>
        </div>
      </div>
    );
  }

  if (!user) {
    return <LoginPage />;
  }

  return (
    <div className="min-h-screen bg-gray-50 flex">
      {/* Side Navigation for Tablets */}
      <SideNavigation
        items={sidebarItems}
        activeItem={currentSection}
        onItemChange={setCurrentSection}
        isOpen={sidebarOpen}
        onClose={() => setSidebarOpen(false)}
      />

      {/* Main Content */}
      <div className="flex-1 flex flex-col">
        {/* Top Navigation for Tablets */}
        {isIndustrialTablet && (
          <div className="bg-white shadow-sm border-b border-gray-200 p-4">
            <div className="flex items-center justify-between">
              <button
                onClick={() => setSidebarOpen(true)}
                className="p-2 text-gray-600 hover:text-gray-900 hover:bg-gray-100 rounded-lg transition-colors"
              >
                <Menu className="w-6 h-6" />
              </button>
              
              <h1 className="text-xl font-semibold text-gray-900">
                Inventario Mobile - Enterprise
              </h1>
              
              <div className="flex items-center gap-4">
                <span className="text-sm text-gray-600">
                  {user.name}
                </span>
                <div className="w-8 h-8 bg-blue-600 rounded-full flex items-center justify-center">
                  <span className="text-white text-sm font-medium">
                    {user.name.charAt(0).toUpperCase()}
                  </span>
                </div>
              </div>
            </div>
          </div>
        )}

        {/* Page Content */}
        <main className="flex-1 overflow-auto">
          {currentSection === 'dashboard' && (
            <DashboardPage
              onNavigate={setCurrentSection}
              onSearch={(query) => {
                console.log('Search:', query);
                setCurrentSection('inventory');
              }}
              onVoiceSearch={handleVoiceSearch}
              onQRScanner={() => setShowQRScanner(true)}
            />
          )}

          {currentSection === 'inventory' && (
            <InventoryPage
              onProductSelect={handleProductSelect}
              onQRScanner={() => setShowQRScanner(true)}
              onVoiceSearch={handleVoiceSearch}
            />
          )}

          {currentSection === 'product-details' && selectedProduct && (
            <ProductDetailsPage
              product={selectedProduct}
              onBack={handleBackToInventory}
              onUpdate={handleProductUpdate}
            />
          )}

          {currentSection === 'stock' && (
            <StockManagementPage onBack={() => setCurrentSection('dashboard')} />
          )}

          {currentSection === 'scan' && (
            <div className="min-h-screen bg-gray-50 flex items-center justify-center p-4">
              <div className="text-center">
                <QrCode className="w-16 h-16 text-gray-400 mx-auto mb-4" />
                <h2 className="text-xl font-semibold text-gray-900 mb-2">Scanner QR/Barcode</h2>
                <p className="text-gray-600 mb-6">
                  Usa esta función para escanear códigos QR y de barras de productos
                </p>
                <button
                  onClick={() => setShowQRScanner(true)}
                  className="px-6 py-3 bg-blue-600 text-white rounded-xl hover:bg-blue-700 transition-colors"
                >
                  Iniciar Scanner
                </button>
              </div>
            </div>
          )}

          {currentSection === 'alerts' && (
            <div className="min-h-screen bg-gray-50 flex items-center justify-center p-4">
              <div className="text-center">
                <Bell className="w-16 h-16 text-gray-400 mx-auto mb-4" />
                <h2 className="text-xl font-semibold text-gray-900 mb-2">Alertas</h2>
                <p className="text-gray-600">
                  Centro de notificaciones y alertas del sistema
                </p>
              </div>
            </div>
          )}

          {currentSection === 'settings' && (
            <div className="min-h-screen bg-gray-50 flex items-center justify-center p-4">
              <div className="text-center">
                <Settings className="w-16 h-16 text-gray-400 mx-auto mb-4" />
                <h2 className="text-xl font-semibold text-gray-900 mb-2">Configuración</h2>
                <p className="text-gray-600">
                  Ajustes y configuración de la aplicación
                </p>
              </div>
            </div>
          )}
        </main>

        {/* Bottom Navigation for Mobile */}
        {!isIndustrialTablet && (
          <BottomNavigation
            items={navigationItems}
            activeItem={currentSection}
            onItemChange={setCurrentSection}
          />
        )}
      </div>

      {/* QR Scanner Modal */}
      {showQRScanner && (
        <QRBarcodeScanner
          onScan={handleQRCodeResult}
          onClose={() => setShowQRScanner(false)}
          title="Escanear Producto"
        />
      )}
    </div>
  );
}

function App() {
  return (
    <AuthProvider>
      <Router>
        <AppContent />
      </Router>
    </AuthProvider>
  );
}

export default App;