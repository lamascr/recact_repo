import { useState, useEffect, useRef } from 'react';
import { Mic, MicOff, Loader2 } from 'lucide-react';
import { Button } from '@/components/ui';

interface VoiceSearchProps {
  onResult: (transcript: string) => void;
  onError?: (error: string) => void;
  language?: string;
  continuous?: boolean;
}

export function VoiceSearch({ 
  onResult, 
  onError, 
  language = 'es-ES',
  continuous = false 
}: VoiceSearchProps) {
  const [isListening, setIsListening] = useState(false);
  const [isSupported, setIsSupported] = useState(true);
  const recognitionRef = useRef<any>(null);

  useEffect(() => {
    // Verificar soporte de Web Speech API
    const SpeechRecognition = (window as any).SpeechRecognition || (window as any).webkitSpeechRecognition;
    
    if (!SpeechRecognition) {
      setIsSupported(false);
      onError?.('Búsqueda por voz no soportada en este navegador');
      return;
    }

    // Inicializar reconocimiento de voz
    const recognition = new SpeechRecognition();
    recognition.lang = language;
    recognition.continuous = continuous;
    recognition.interimResults = true;
    recognition.maxAlternatives = 1;

    recognition.onstart = () => {
      setIsListening(true);
    };

    recognition.onresult = (event: any) => {
      const transcript = Array.from(event.results)
        .map((result: any) => result[0])
        .map((result: any) => result.transcript)
        .join('');

      onResult(transcript);
    };

    recognition.onerror = (event: any) => {
      console.error('Error de reconocimiento de voz:', event.error);
      setIsListening(false);
      
      let errorMessage = 'Error en búsqueda por voz';
      switch (event.error) {
        case 'no-speech':
          errorMessage = 'No se detectó habla';
          break;
        case 'audio-capture':
          errorMessage = 'No se pudo acceder al micrófono';
          break;
        case 'not-allowed':
          errorMessage = 'Permiso de micrófono denegado';
          break;
        default:
          errorMessage = `Error: ${event.error}`;
      }
      
      onError?.(errorMessage);
    };

    recognition.onend = () => {
      setIsListening(false);
    };

    recognitionRef.current = recognition;

    return () => {
      if (recognitionRef.current) {
        recognitionRef.current.stop();
      }
    };
  }, [language, continuous, onResult, onError]);

  const toggleListening = () => {
    if (!recognitionRef.current) return;

    if (isListening) {
      recognitionRef.current.stop();
    } else {
      try {
        recognitionRef.current.start();
      } catch (error) {
        console.error('Error al iniciar reconocimiento:', error);
        onError?.('No se pudo iniciar búsqueda por voz');
      }
    }
  };

  if (!isSupported) {
    return null; // No mostrar el botón si no hay soporte
  }

  return (
    <Button
      variant={isListening ? 'danger' : 'secondary'}
      size="sm"
      onClick={toggleListening}
      className={`transition-all duration-200 ${isListening ? 'animate-pulse' : ''}`}
      title={isListening ? 'Detener búsqueda por voz' : 'Iniciar búsqueda por voz'}
    >
      {isListening ? (
        <>
          <MicOff className="h-4 w-4 mr-2" />
          Escuchando...
        </>
      ) : (
        <>
          <Mic className="h-4 w-4 mr-2" />
          Buscar por voz
        </>
      )}
    </Button>
  );
}

// Componente compacto solo con icono
export function VoiceSearchButton({
  onResult,
  onError,
  language = 'es-ES'
}: VoiceSearchProps) {
  const [isListening, setIsListening] = useState(false);
  const [isSupported, setIsSupported] = useState(true);
  const recognitionRef = useRef<any>(null);

  useEffect(() => {
    const SpeechRecognition = (window as any).SpeechRecognition || (window as any).webkitSpeechRecognition;
    
    if (!SpeechRecognition) {
      setIsSupported(false);
      return;
    }

    const recognition = new SpeechRecognition();
    recognition.lang = language;
    recognition.continuous = false;
    recognition.interimResults = false;

    recognition.onstart = () => setIsListening(true);
    recognition.onend = () => setIsListening(false);
    
    recognition.onresult = (event: any) => {
      const transcript = event.results[0][0].transcript;
      onResult(transcript);
    };

    recognition.onerror = (event: any) => {
      setIsListening(false);
      onError?.(event.error);
    };

    recognitionRef.current = recognition;

    return () => {
      if (recognitionRef.current) {
        recognitionRef.current.stop();
      }
    };
  }, [language, onResult, onError]);

  if (!isSupported) return null;

  const toggleListening = () => {
    if (!recognitionRef.current) return;
    
    if (isListening) {
      recognitionRef.current.stop();
    } else {
      recognitionRef.current.start();
    }
  };

  return (
    <Button
      variant="ghost"
      size="sm"
      onClick={toggleListening}
      className={`h-10 w-10 p-0 ${isListening ? 'text-red-600 animate-pulse' : ''}`}
      title="Búsqueda por voz"
    >
      {isListening ? (
        <Loader2 className="h-5 w-5 animate-spin" />
      ) : (
        <Mic className="h-5 w-5" />
      )}
    </Button>
  );
}
