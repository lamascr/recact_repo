import { useState, useEffect, useRef } from 'react';
import { BrowserMultiFormatReader, DecodeHintType, BarcodeFormat } from '@zxing/library';
import { Camera, CameraOff, Scan, X } from 'lucide-react';
import { Button } from '@/components/ui';

interface QRScannerProps {
  onScan: (result: string) => void;
  onError?: (error: string) => void;
  onClose?: () => void;
  formats?: BarcodeFormat[];
  continuous?: boolean;
}

export function QRScanner({
  onScan,
  onError,
  onClose,
  formats,
  continuous = false,
}: QRScannerProps) {
  const [isScanning, setIsScanning] = useState(false);
  const [hasPermission, setHasPermission] = useState<boolean | null>(null);
  const [devices, setDevices] = useState<MediaDeviceInfo[]>([]);
  const [selectedDevice, setSelectedDevice] = useState<string>('');
  const videoRef = useRef<HTMLVideoElement>(null);
  const codeReaderRef = useRef<BrowserMultiFormatReader | null>(null);

  useEffect(() => {
    // Inicializar el lector de códigos
    const hints = new Map();
    const formatList = formats || [
      BarcodeFormat.QR_CODE,
      BarcodeFormat.CODE_128,
      BarcodeFormat.CODE_39,
      BarcodeFormat.EAN_13,
      BarcodeFormat.EAN_8,
    ];
    hints.set(DecodeHintType.POSSIBLE_FORMATS, formatList);

    const codeReader = new BrowserMultiFormatReader(hints);
    codeReaderRef.current = codeReader;

    // Obtener dispositivos de cámara
    codeReader
      .listVideoInputDevices()
      .then((videoInputDevices) => {
        setDevices(videoInputDevices);
        if (videoInputDevices.length > 0) {
          // Preferir cámara trasera en móviles
          const backCamera = videoInputDevices.find(device => 
            device.label.toLowerCase().includes('back') || 
            device.label.toLowerCase().includes('rear') ||
            device.label.toLowerCase().includes('trasera')
          );
          setSelectedDevice(backCamera?.deviceId || videoInputDevices[0].deviceId);
          setHasPermission(true);
        }
      })
      .catch((err) => {
        console.error('Error al acceder a la cámara:', err);
        setHasPermission(false);
        onError?.('No se pudo acceder a la cámara');
      });

    return () => {
      stopScanning();
    };
  }, [formats, onError]);

  const startScanning = async () => {
    if (!codeReaderRef.current || !videoRef.current || !selectedDevice) return;

    setIsScanning(true);

    try {
      await codeReaderRef.current.decodeFromVideoDevice(
        selectedDevice,
        videoRef.current,
        (result, error) => {
          if (result) {
            onScan(result.getText());
            if (!continuous) {
              stopScanning();
            }
          }
          if (error && error.name !== 'NotFoundException') {
            console.error('Error al escanear:', error);
          }
        }
      );
    } catch (err) {
      console.error('Error al iniciar escaneo:', err);
      onError?.('Error al iniciar el escaneo');
      setIsScanning(false);
    }
  };

  const stopScanning = () => {
    if (codeReaderRef.current) {
      codeReaderRef.current.reset();
    }
    setIsScanning(false);
  };

  const handleChangeCamera = (deviceId: string) => {
    stopScanning();
    setSelectedDevice(deviceId);
  };

  if (hasPermission === false) {
    return (
      <div className="flex flex-col items-center justify-center p-8 bg-gray-50 dark:bg-gray-900 rounded-lg">
        <CameraOff className="h-16 w-16 text-gray-400 mb-4" />
        <h3 className="text-lg font-semibold mb-2 dark:text-white">Acceso a cámara denegado</h3>
        <p className="text-sm text-gray-600 dark:text-gray-400 text-center mb-4">
          Por favor, permite el acceso a la cámara en la configuración de tu navegador
        </p>
        {onClose && (
          <Button onClick={onClose} variant="secondary">
            Cerrar
          </Button>
        )}
      </div>
    );
  }

  return (
    <div className="relative bg-black rounded-lg overflow-hidden">
      {/* Video */}
      <video
        ref={videoRef}
        className="w-full h-auto max-h-[600px] object-cover"
        style={{ display: hasPermission ? 'block' : 'none' }}
      />

      {/* Overlay con marco de escaneo */}
      {isScanning && (
        <div className="absolute inset-0 flex items-center justify-center pointer-events-none">
          <div className="relative w-64 h-64 border-4 border-blue-500 rounded-lg shadow-lg">
            <div className="absolute top-0 left-0 w-6 h-6 border-t-4 border-l-4 border-blue-400 rounded-tl-lg"></div>
            <div className="absolute top-0 right-0 w-6 h-6 border-t-4 border-r-4 border-blue-400 rounded-tr-lg"></div>
            <div className="absolute bottom-0 left-0 w-6 h-6 border-b-4 border-l-4 border-blue-400 rounded-bl-lg"></div>
            <div className="absolute bottom-0 right-0 w-6 h-6 border-b-4 border-r-4 border-blue-400 rounded-br-lg"></div>
            
            {/* Línea de escaneo animada */}
            <div className="absolute top-0 left-0 w-full h-1 bg-blue-500 animate-scan"></div>
          </div>
        </div>
      )}

      {/* Controles */}
      <div className="absolute bottom-0 left-0 right-0 p-4 bg-gradient-to-t from-black/80 to-transparent">
        <div className="flex items-center justify-between gap-2">
          {/* Selector de cámara */}
          {devices.length > 1 && (
            <select
              value={selectedDevice}
              onChange={(e) => handleChangeCamera(e.target.value)}
              disabled={isScanning}
              className="flex-1 px-3 py-2 bg-white/20 backdrop-blur-sm text-white rounded-lg border border-white/30 text-sm disabled:opacity-50"
            >
              {devices.map((device) => (
                <option key={device.deviceId} value={device.deviceId} className="text-black">
                  {device.label || `Cámara ${devices.indexOf(device) + 1}`}
                </option>
              ))}
            </select>
          )}

          {/* Botón de escaneo */}
          <Button
            onClick={isScanning ? stopScanning : startScanning}
            variant={isScanning ? 'danger' : 'primary'}
            size="sm"
            className="flex-shrink-0"
          >
            {isScanning ? (
              <>
                <CameraOff className="h-4 w-4 mr-2" />
                Detener
              </>
            ) : (
              <>
                <Scan className="h-4 w-4 mr-2" />
                Escanear
              </>
            )}
          </Button>

          {/* Botón de cerrar */}
          {onClose && (
            <Button
              onClick={onClose}
              variant="ghost"
              size="sm"
              className="flex-shrink-0 text-white hover:bg-white/20"
            >
              <X className="h-4 w-4" />
            </Button>
          )}
        </div>
      </div>
    </div>
  );
}

// Modal wrapper para el escáner
import { Dialog, DialogContent, DialogHeader, DialogTitle } from '@/components/ui';

interface QRScannerModalProps {
  isOpen: boolean;
  onClose: () => void;
  onScan: (result: string) => void;
  title?: string;
}

export function QRScannerModal({ isOpen, onClose, onScan, title = 'Escanear código' }: QRScannerModalProps) {
  const handleScan = (result: string) => {
    onScan(result);
    onClose();
  };

  return (
    <Dialog open={isOpen} onOpenChange={onClose}>
      <DialogContent className="sm:max-w-[600px] p-0">
        <DialogHeader className="p-4 pb-0">
          <DialogTitle>{title}</DialogTitle>
        </DialogHeader>
        <div className="p-4">
          <QRScanner
            onScan={handleScan}
            onClose={onClose}
            continuous={false}
          />
        </div>
      </DialogContent>
    </Dialog>
  );
}
