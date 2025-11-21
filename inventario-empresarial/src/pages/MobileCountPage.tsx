import { useState, useEffect, useRef, useCallback } from 'react';
import { useNavigate } from 'react-router-dom';
import { Button } from '@/components/Button';
import { Input } from '@/components/Input';
import { supabase } from '@/lib/supabase';
import { useAuth } from '@/contexts/AuthContext';
import { useToast } from '@/hooks/useToast';
import { Camera, Save, Wifi, WifiOff, ArrowLeft, Check, X } from 'lucide-react';
import { Html5Qrcode } from 'html5-qrcode';

interface PhysicalCount {
  id: string;
  product_id: string;
  sku: string;
  product_name: string;
  system_stock: number;
  counted_stock: number;
  difference: number;
  photo_url?: string;
  synced: boolean;
  timestamp: string;
}

export function MobileCountPage() {
  const navigate = useNavigate();
  const { user } = useAuth();
  const toast = useToast();
  const [isOnline, setIsOnline] = useState(navigator.onLine);
  const [scanning, setScanning] = useState(false);
  const [scannedCode, setScannedCode] = useState('');
  const [product, setProduct] = useState<any>(null);
  const [countedStock, setCountedStock] = useState('');
  const [photo, setPhoto] = useState<string | null>(null);
  const [pendingCounts, setPendingCounts] = useState<PhysicalCount[]>([]);
  const [isSaving, setIsSaving] = useState(false);
  const html5QrCodeRef = useRef<Html5Qrcode | null>(null);
  const qrCodeRegionId = "qr-reader";

  useEffect(() => {
    const handleOnline = () => {
      setIsOnline(true);
      toast.success('Conexión restaurada');
    };
    const handleOffline = () => {
      setIsOnline(false);
      toast.warning('Sin conexión a internet');
    };

    window.addEventListener('online', handleOnline);
    window.addEventListener('offline', handleOffline);

    // Cargar conteos pendientes del localStorage
    const stored = localStorage.getItem('pending_counts');
    if (stored) {
      try {
        setPendingCounts(JSON.parse(stored));
      } catch (error) {
        console.error('Error al cargar conteos pendientes:', error);
        localStorage.removeItem('pending_counts');
      }
    }

    return () => {
      window.removeEventListener('online', handleOnline);
      window.removeEventListener('offline', handleOffline);
      stopScanner();
    };
  }, []);

  const startScanner = useCallback(async () => {
    try {
      setScanning(true);
      
      // Inicializar el scanner si no existe
      if (!html5QrCodeRef.current) {
        html5QrCodeRef.current = new Html5Qrcode(qrCodeRegionId);
      }

      const config = {
        fps: 10,
        qrbox: { width: 250, height: 250 }
      };

      await html5QrCodeRef.current.start(
        { facingMode: "environment" },
        config,
        onScanSuccess,
        onScanFailure
      );
    } catch (error: any) {
      console.error('Error al iniciar scanner:', error);
      toast.error('No se pudo acceder a la cámara. Intente buscar manualmente.');
      setScanning(false);
    }
  }, []);

  const stopScanner = useCallback(async () => {
    try {
      if (html5QrCodeRef.current && scanning) {
        await html5QrCodeRef.current.stop();
        html5QrCodeRef.current.clear();
      }
      setScanning(false);
    } catch (error) {
      console.error('Error al detener scanner:', error);
    }
  }, [scanning]);

  function onScanSuccess(decodedText: string, decodedResult: any) {
    console.log('Código escaneado:', decodedText);
    setScannedCode(decodedText);
    stopScanner();
    searchProduct(decodedText);
  }

  function onScanFailure(error: any) {
    // No hacer nada, esto se llama constantemente mientras escanea
  }

  async function searchProduct(code: string) {
    if (!code || code.trim() === '') {
      toast.warning('Ingrese un código o nombre para buscar');
      return;
    }

    try {
      // Primero intentar búsqueda exacta por SKU o barcode
      let { data, error } = await supabase
        .from('products')
        .select('*')
        .or(`sku.eq.${code},barcode.eq.${code}`)
        .is('is_active', true)
        .maybeSingle();

      // Si no se encuentra, buscar por nombre (búsqueda parcial)
      if (!data && !error) {
        const { data: nameResults, error: nameError } = await supabase
          .from('products')
          .select('*')
          .ilike('name', `%${code}%`)
          .is('is_active', true)
          .limit(1)
          .maybeSingle();

        data = nameResults;
        error = nameError;
      }

      if (error) throw error;

      if (data) {
        setProduct(data);
        toast.success(`Producto encontrado: ${data.name}`);
      } else {
        toast.warning('Producto no encontrado. Intente con el código SKU, barcode o parte del nombre');
      }
    } catch (error: any) {
      toast.error('Error al buscar producto: ' + (error.message || 'Error desconocido'));
      console.error('Search error:', error);
    }
  }

  function saveCount() {
    if (!product) {
      toast.warning('Primero busque un producto');
      return;
    }

    if (!countedStock || countedStock.trim() === '') {
      toast.warning('Ingrese la cantidad contada');
      return;
    }

    const counted = parseInt(countedStock);
    
    if (isNaN(counted) || counted < 0) {
      toast.error('La cantidad debe ser un número válido y no negativo');
      return;
    }

    const difference = counted - product.stock_current;

    const newCount: PhysicalCount = {
      id: `count-${Date.now()}`,
      product_id: product.id,
      sku: product.sku,
      product_name: product.name,
      system_stock: product.stock_current,
      counted_stock: counted,
      difference: difference,
      photo_url: photo || undefined,
      synced: false,
      timestamp: new Date().toISOString(),
    };

    const updated = [...pendingCounts, newCount];
    setPendingCounts(updated);
    localStorage.setItem('pending_counts', JSON.stringify(updated));

    // Reset form
    setProduct(null);
    setScannedCode('');
    setCountedStock('');
    setPhoto(null);

    toast.success('Conteo guardado localmente');
  }

  async function syncCounts() {
    if (!isOnline) {
      toast.error('No hay conexión a internet');
      return;
    }

    const unsyncedCounts = pendingCounts.filter(c => !c.synced);
    
    if (unsyncedCounts.length === 0) {
      toast.info('No hay conteos pendientes de sincronizar');
      return;
    }

    setIsSaving(true);

    try {
      let syncedCount = 0;

      for (const count of unsyncedCounts) {
        try {
          // Crear movimiento de ajuste
          const { error: movementError } = await supabase.from('inventory_movements').insert({
            product_id: count.product_id,
            movement_type: 'adjustment',
            quantity: Math.abs(count.difference),
            quantity_before: count.system_stock,
            quantity_after: count.counted_stock,
            notes: `Conteo físico: Diferencia de ${count.difference}`,
            performed_by: user?.id,
          });

          if (movementError) throw movementError;

          // Actualizar stock del producto
          const { error: updateError } = await supabase
            .from('products')
            .update({ stock_current: count.counted_stock })
            .eq('id', count.product_id);

          if (updateError) throw updateError;

          // Marcar como sincronizado
          count.synced = true;
          syncedCount++;
        } catch (error: any) {
          console.error(`Error al sincronizar conteo ${count.id}:`, error);
          toast.error(`Error en producto ${count.product_name}: ${error.message}`);
        }
      }

      // Actualizar localStorage
      localStorage.setItem('pending_counts', JSON.stringify(pendingCounts));
      setPendingCounts([...pendingCounts]);

      if (syncedCount > 0) {
        toast.success(`${syncedCount} conteo(s) sincronizado(s) exitosamente`);
      }
    } catch (error: any) {
      toast.error('Error general al sincronizar: ' + error.message);
    } finally {
      setIsSaving(false);
    }
  }

  return (
    <div className="min-h-screen bg-bg-page pb-20">
      <toast.ToastContainer />

      {/* Header Móvil */}
      <div className="sticky top-0 z-50 bg-primary-500 text-white px-4 py-4 shadow-lg">
        <div className="flex items-center justify-between">
          <button onClick={() => navigate('/dashboard')} className="p-2">
            <ArrowLeft className="w-6 h-6" />
          </button>
          <div className="flex-1 text-center">
            <h1 className="text-lg font-semibold">Conteo Físico</h1>
            <div className="flex items-center justify-center gap-2 mt-1">
              {isOnline ? (
                <>
                  <Wifi className="w-4 h-4" />
                  <span className="text-xs">En línea</span>
                </>
              ) : (
                <>
                  <WifiOff className="w-4 h-4" />
                  <span className="text-xs">Sin conexión</span>
                </>
              )}
            </div>
          </div>
          <div className="w-10"></div>
        </div>
      </div>

      <div className="p-4 space-y-6">
        {/* Scanner Section */}
        <div className="bg-bg-surface rounded-lg p-6 shadow-sm border border-neutral-200">
          <h2 className="text-xl font-semibold text-neutral-900 mb-4">
            Escanear Producto
          </h2>

          {!scanning ? (
            <div className="space-y-4">
              <Input
                label="Código SKU / Barras / QR"
                placeholder="Ingrese o escanee el código"
                value={scannedCode}
                onChange={(e) => setScannedCode(e.target.value)}
                onKeyPress={(e) => {
                  if (e.key === 'Enter' && scannedCode.trim()) {
                    searchProduct(scannedCode);
                  }
                }}
              />
              <div className="grid grid-cols-2 gap-3">
                <Button
                  variant="primary"
                  icon={<Camera className="w-5 h-5" />}
                  onClick={startScanner}
                  className="w-full"
                >
                  Escanear
                </Button>
                <Button
                  variant="secondary"
                  onClick={() => searchProduct(scannedCode)}
                  disabled={!scannedCode.trim()}
                  className="w-full"
                >
                  Buscar
                </Button>
              </div>
            </div>
          ) : (
            <div className="space-y-4">
              <div id={qrCodeRegionId} className="w-full rounded-lg overflow-hidden"></div>
              <div className="flex gap-3">
                <Button 
                  variant="secondary" 
                  icon={<X className="w-5 h-5" />}
                  onClick={stopScanner} 
                  className="w-full"
                >
                  Cancelar
                </Button>
              </div>
              <p className="text-sm text-neutral-700 text-center">
                Apunte la cámara al código QR o de barras
              </p>
            </div>
          )}
        </div>

        {/* Product Info & Count */}
        {product && (
          <div className="bg-bg-surface rounded-lg p-6 shadow-sm border border-neutral-200 space-y-4">
            <div>
              <h3 className="text-lg font-semibold text-neutral-900">{product.name}</h3>
              <p className="text-sm text-neutral-700">SKU: {product.sku}</p>
              <p className="text-sm text-neutral-700">Stock Sistema: {product.stock_current}</p>
            </div>

            <Input
              label="Stock Contado"
              type="number"
              min="0"
              placeholder="Ingrese cantidad contada"
              value={countedStock}
              onChange={(e) => setCountedStock(e.target.value)}
            />

            {countedStock && !isNaN(parseInt(countedStock)) && (
              <div className={`p-4 rounded-lg ${
                parseInt(countedStock) === product.stock_current
                  ? 'bg-success-50 border border-success-500'
                  : 'bg-warning-50 border border-warning-500'
              }`}>
                <p className="text-sm font-semibold">
                  Diferencia: {parseInt(countedStock) - product.stock_current}
                </p>
              </div>
            )}

            <Button
              variant="primary"
              icon={<Save className="w-5 h-5" />}
              onClick={saveCount}
              className="w-full"
              disabled={!countedStock || isNaN(parseInt(countedStock))}
            >
              Guardar Conteo
            </Button>
          </div>
        )}

        {/* Conteos Pendientes */}
        {pendingCounts.length > 0 && (
          <div className="bg-bg-surface rounded-lg p-6 shadow-sm border border-neutral-200">
            <div className="flex items-center justify-between mb-4">
              <h2 className="text-xl font-semibold text-neutral-900">
                Conteos Pendientes ({pendingCounts.filter(c => !c.synced).length})
              </h2>
              {isOnline && pendingCounts.some(c => !c.synced) && (
                <Button
                  variant="primary"
                  icon={<Check className="w-5 h-5" />}
                  onClick={syncCounts}
                  disabled={isSaving}
                  className="text-sm"
                >
                  {isSaving ? 'Sincronizando...' : 'Sincronizar'}
                </Button>
              )}
            </div>

            <div className="space-y-3">
              {pendingCounts.map((count) => (
                <div
                  key={count.id}
                  className={`p-4 rounded-lg border ${
                    count.synced
                      ? 'bg-success-50 border-success-200'
                      : 'bg-warning-50 border-warning-200'
                  }`}
                >
                  <div className="flex items-center justify-between mb-2">
                    <p className="font-semibold text-neutral-900">{count.product_name}</p>
                    {count.synced && <Check className="w-5 h-5 text-success-700" />}
                  </div>
                  <p className="text-sm text-neutral-700">SKU: {count.sku}</p>
                  <p className="text-sm text-neutral-700">
                    Sistema: {count.system_stock} | Contado: {count.counted_stock} | 
                    Diferencia: <span className={count.difference >= 0 ? 'text-success-700' : 'text-error-700'}>
                      {count.difference > 0 ? '+' : ''}{count.difference}
                    </span>
                  </p>
                  <p className="text-xs text-neutral-600 mt-1">
                    {new Date(count.timestamp).toLocaleString('es-ES')}
                  </p>
                </div>
              ))}
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
