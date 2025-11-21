import { useState, useEffect, useRef } from 'react';
import { useSpeechSynthesis, useSpeechRecognition } from 'react-speech-kit';
import { Mic, MicOff, Volume2 } from 'lucide-react';
import { Button } from './Button';
import { cn } from '@/lib/utils';

interface VoiceSearchProps {
  onResult: (transcript: string) => void;
  onStart?: () => void;
  onEnd?: () => void;
  placeholder?: string;
  language?: string;
}

export function VoiceSearch({ 
  onResult, 
  onStart, 
  onEnd, 
  placeholder = "Habla para buscar...",
  language = "es-ES" 
}: VoiceSearchProps) {
  const [isListening, setIsListening] = useState(false);
  const [transcript, setTranscript] = useState('');
  const [isSupported, setIsSupported] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const { speak, speaking } = useSpeechSynthesis();

  const {
    listen,
    listening,
    stop,
    supported: speechSupported
  } = useSpeechRecognition({
    onResult: (result: string) => {
      setTranscript(result);
      onResult(result);
    },
    onError: (error: any) => {
      console.error('Speech recognition error:', error);
      setError('Error en el reconocimiento de voz');
      setIsListening(false);
      onEnd?.();
    },
    onEnd: () => {
      setIsListening(false);
      onEnd?.();
    },
  });

  useEffect(() => {
    setIsListening(listening);
    if (listening) {
      onStart?.();
    }
  }, [listening, onStart]);

  useEffect(() => {
    setIsSupported(speechSupported);
  }, [speechSupported]);

  const handleToggleListening = () => {
    if (isListening) {
      stop();
      setIsListening(false);
    } else {
      setError(null);
      setTranscript('');
      listen({ continuous: false, language });
    }
  };

  const speakTranscript = () => {
    if (transcript && !speaking) {
      speak({ text: transcript });
    }
  };

  if (!isSupported) {
    return (
      <div className="p-4 bg-yellow-50 border border-yellow-200 rounded-lg">
        <p className="text-yellow-800 text-sm">
          La búsqueda por voz no está disponible en este navegador.
        </p>
      </div>
    );
  }

  return (
    <div className="w-full">
      {/* Voice Search Input */}
      <div className={cn(
        'relative flex items-center border rounded-xl transition-all duration-200',
        isListening 
          ? 'border-blue-500 bg-blue-50' 
          : 'border-gray-300 bg-white hover:border-gray-400'
      )}>
        <div className="flex-1 px-4 py-3">
          {isListening && (
            <div className="flex items-center mb-2">
              <div className="flex space-x-1">
                <div className="w-2 h-2 bg-red-500 rounded-full animate-pulse" />
                <div className="w-2 h-2 bg-red-500 rounded-full animate-pulse" style={{ animationDelay: '0.1s' }} />
                <div className="w-2 h-2 bg-red-500 rounded-full animate-pulse" style={{ animationDelay: '0.2s' }} />
              </div>
              <span className="ml-2 text-sm text-red-600 font-medium">Escuchando...</span>
            </div>
          )}
          
          <div className="flex items-center justify-between">
            <span className={cn(
              'text-base',
              transcript ? 'text-gray-900' : 'text-gray-400'
            )}>
              {transcript || placeholder}
            </span>
            
            {transcript && (
              <button
                onClick={speakTranscript}
                className="p-1 text-gray-400 hover:text-gray-600 transition-colors"
                disabled={speaking}
              >
                <Volume2 className="w-4 h-4" />
              </button>
            )}
          </div>
        </div>

        {/* Voice Button */}
        <button
          onClick={handleToggleListening}
          className={cn(
            'm-2 p-3 rounded-full transition-all duration-200 active:scale-95',
            isListening
              ? 'bg-red-500 text-white hover:bg-red-600'
              : 'bg-blue-500 text-white hover:bg-blue-600'
          )}
        >
          {isListening ? (
            <MicOff className="w-5 h-5" />
          ) : (
            <Mic className="w-5 h-5" />
          )}
        </button>
      </div>

      {/* Voice Wave Animation */}
      {isListening && (
        <div className="flex justify-center mt-4">
          <div className="flex space-x-1">
            {[...Array(5)].map((_, i) => (
              <div
                key={i}
                className="w-1 bg-blue-500 rounded-full animate-pulse"
                style={{
                  height: `${Math.random() * 20 + 10}px`,
                  animationDelay: `${i * 0.1}s`,
                  animationDuration: '0.8s'
                }}
              />
            ))}
          </div>
        </div>
      )}

      {/* Error Message */}
      {error && (
        <div className="mt-2 p-3 bg-red-50 border border-red-200 rounded-lg">
          <p className="text-red-800 text-sm">{error}</p>
          <Button
            variant="outline"
            size="sm"
            onClick={() => setError(null)}
            className="mt-2"
          >
            Reintentar
          </Button>
        </div>
      )}

      {/* Quick Commands */}
      {!isListening && !transcript && (
        <div className="mt-3 flex flex-wrap gap-2">
          <button
            onClick={() => onResult("buscar productos con stock bajo")}
            className="px-3 py-1 text-xs bg-gray-100 text-gray-700 rounded-full hover:bg-gray-200 transition-colors"
          >
            Stock bajo
          </button>
          <button
            onClick={() => onResult("mostrar productos de electrónica")}
            className="px-3 py-1 text-xs bg-gray-100 text-gray-700 rounded-full hover:bg-gray-200 transition-colors"
          >
            Electrónica
          </button>
          <button
            onClick={() => onResult("buscar ubicación almacén")}
            className="px-3 py-1 text-xs bg-gray-100 text-gray-700 rounded-full hover:bg-gray-200 transition-colors"
          >
            Almacén
          </button>
        </div>
      )}
    </div>
  );
}