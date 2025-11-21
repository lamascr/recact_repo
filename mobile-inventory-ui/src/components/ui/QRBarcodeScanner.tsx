import { useState, useRef, useCallback } from 'react';
import { Html5QrcodeScanner, Html5Qrcode } from 'html5-qrcode';
import { cn } from '@/lib/utils';
import { Camera, X, Flashlight, RotateCcw } from 'lucide-react';
import { Button } from './Button';

interface QRBarcodeScannerProps {
  onScan: (result: string) => void;
  onClose: () => void;
  title?: string;
}

export function QRBarcodeScanner({ onScan, onClose, title = 'Escanear Código' }: QRBarcodeScannerProps) {
  const [isScanning, setIsScanning] = useState(false);
  const [hasFlash, setHasFlash] = useState(false);
  const [isFlashOn, setIsFlashOn] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const scannerRef = useRef<Html5QrcodeScanner | null>(null);
  const scannerElementId = useRef(`qr-scanner-${Date.now()}`);

  const startScanning = useCallback(async () => {
    try {
      setIsScanning(true);
      setError(null);

      const scanner = new Html5QrcodeScanner(
        scannerElementId.current,
        {
          fps: 10,
          qrbox: { width: 250, height: 250 },
          aspectRatio: 1.0,
        },
        false
      );

      scanner.render(
        (decodedText) => {
          setIsScanning(false);
          onScan(decodedText);
        },
        (error) => {
          // Silenciar errores de escaneo continuo
          console.debug('Scan error:', error);
        }
      );

      scannerRef.current = scanner;

      // Verificar si tiene flash
      const videoTrack = await navigator.mediaDevices.getUserMedia({ video: true })
        .then(stream => stream.getVideoTracks()[0])
        .catch(() => null);

      if (videoTrack) {
        const capabilities = videoTrack.getCapabilities();
        setHasFlash('torch' in capabilities);
        videoTrack.stop();
      }

    } catch (err) {
      setError('Error al iniciar la cámara. Verifica los permisos.');
      setIsScanning(false);
    }
  }, [onScan]);

  const stopScanning = useCallback(() => {
    if (scannerRef.current) {
      scannerRef.current.clear().catch(console.error);
      scannerRef.current = null;
    }
    setIsScanning(false);
  }, []);

  const toggleFlash = useCallback(async () => {
    try {
      // La funcionalidad de flash no está estandarizada en getUserMedia
      // Esto es específico de algunos navegadores móviles
      setIsFlashOn(!isFlashOn);
      
      // En dispositivos que soportan torch, se puede usar con capacidades específicas
      // pero requiere permisos y es específico del navegador
    } catch (err) {
      console.error('Error controlling flash:', err);
    }
  }, [isFlashOn]);

  const switchCamera = useCallback(async () => {
    if (scannerRef.current) {
      stopScanning();
      setTimeout(startScanning, 100);
    }
  }, [startScanning, stopScanning]);

  return (
    <div className="fixed inset-0 bg-black z-50 flex flex-col">
      {/* Header */}
      <div className="bg-white px-4 py-3 flex items-center justify-between safe-area-pt">
        <h2 className="text-lg font-semibold text-gray-900">{title}</h2>
        <div className="flex items-center gap-2">
          {hasFlash && (
            <button
              onClick={toggleFlash}
              className={cn(
                'p-2 rounded-full transition-colors',
                isFlashOn ? 'bg-yellow-100 text-yellow-600' : 'bg-gray-100 text-gray-600'
              )}
            >
              <Flashlight className="w-5 h-5" />
            </button>
          )}
          <button
            onClick={switchCamera}
            className="p-2 rounded-full bg-gray-100 text-gray-600 hover:bg-gray-200 transition-colors"
          >
            <RotateCcw className="w-5 h-5" />
          </button>
          <button
            onClick={() => {
              stopScanning();
              onClose();
            }}
            className="p-2 rounded-full bg-gray-100 text-gray-600 hover:bg-gray-200 transition-colors"
          >
            <X className="w-5 h-5" />
          </button>
        </div>
      </div>

      {/* Scanner Area */}
      <div className="flex-1 flex flex-col">
        {!isScanning ? (
          <div className="flex-1 flex flex-col items-center justify-center p-8">
            <div className="w-48 h-48 bg-gray-100 rounded-2xl flex items-center justify-center mb-8">
              <Camera className="w-24 h-24 text-gray-400" />
            </div>
            <Button
              onClick={startScanning}
              size="lg"
              className="w-full max-w-xs"
            >
              <Camera className="w-5 h-5 mr-2" />
              Iniciar Escaneo
            </Button>
          </div>
        ) : (
          <div className="flex-1 relative">
            <div 
              id={scannerElementId.current}
              className="w-full h-full"
            />
            
            {/* Overlay con guías */}
            <div className="absolute inset-0 pointer-events-none">
              <div className="absolute inset-0 bg-black bg-opacity-50" />
              <div className="absolute top-1/2 left-1/2 transform -translate-x-1/2 -translate-y-1/2">
                <div className="w-64 h-64 border-2 border-white rounded-2xl">
                  <div className="absolute top-0 left-0 w-8 h-8 border-t-4 border-l-4 border-blue-500 rounded-tl-2xl" />
                  <div className="absolute top-0 right-0 w-8 h-8 border-t-4 border-r-4 border-blue-500 rounded-tr-2xl" />
                  <div className="absolute bottom-0 left-0 w-8 h-8 border-b-4 border-l-4 border-blue-500 rounded-bl-2xl" />
                  <div className="absolute bottom-0 right-0 w-8 h-8 border-b-4 border-r-4 border-blue-500 rounded-br-2xl" />
                </div>
              </div>
              
              <div className="absolute bottom-8 left-0 right-0 text-center">
                <p className="text-white text-lg font-medium mb-2">
                  Posiciona el código dentro del marco
                </p>
                <p className="text-gray-300 text-sm">
                  El escaneo se realizará automáticamente
                </p>
              </div>
            </div>
          </div>
        )}
      </div>

      {/* Error Message */}
      {error && (
        <div className="bg-red-50 border-t border-red-200 px-4 py-3">
          <p className="text-red-800 text-sm">{error}</p>
          <Button
            variant="outline"
            size="sm"
            onClick={() => setError(null)}
            className="mt-2"
          >
            Intentar de nuevo
          </Button>
        </div>
      )}
    </div>
  );
}