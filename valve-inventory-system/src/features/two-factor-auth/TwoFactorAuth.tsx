import { useState, useEffect } from 'react';
import { supabase } from '@/lib/supabase';
import { Shield, Key, Smartphone, AlertCircle, CheckCircle2 } from 'lucide-react';
import { Button } from '@/components/ui';
import { Input } from '@/components/ui';
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogDescription } from '@/components/ui';

interface TwoFactorAuthProps {
  userId: string;
  onSuccess?: () => void;
  onError?: (error: string) => void;
}

export function TwoFactorSetup({ userId, onSuccess, onError }: TwoFactorAuthProps) {
  const [isEnabled, setIsEnabled] = useState(false);
  const [loading, setLoading] = useState(false);
  const [qrCodeUrl, setQrCodeUrl] = useState('');
  const [secret, setSecret] = useState('');
  const [verificationCode, setVerificationCode] = useState('');
  const [showSetup, setShowSetup] = useState(false);

  useEffect(() => {
    checkTwoFactorStatus();
  }, [userId]);

  const checkTwoFactorStatus = async () => {
    try {
      const { data, error } = await supabase
        .from('user_profiles')
        .select('two_factor_enabled')
        .eq('id', userId)
        .single();

      if (error) throw error;
      setIsEnabled(data?.two_factor_enabled || false);
    } catch (error) {
      console.error('Error al verificar estado 2FA:', error);
    }
  };

  const generateSecret = async () => {
    setLoading(true);
    try {
      // Llamar a edge function para generar secreto y QR
      const { data: { user } } = await supabase.auth.getUser();
      if (!user) throw new Error('Usuario no autenticado');

      const response = await supabase.functions.invoke('two-factor-setup', {
        body: {
          action: 'generate',
          user_id: userId,
          email: user.email,
        },
      });

      if (response.error) throw response.error;

      setSecret(response.data.secret);
      setQrCodeUrl(response.data.qrCode);
      setShowSetup(true);
    } catch (error: any) {
      console.error('Error al generar secreto:', error);
      onError?.(error.message || 'Error al configurar 2FA');
    } finally {
      setLoading(false);
    }
  };

  const verifyAndEnable = async () => {
    if (!verificationCode || verificationCode.length !== 6) {
      onError?.('Por favor ingresa un código de 6 dígitos');
      return;
    }

    setLoading(true);
    try {
      const response = await supabase.functions.invoke('two-factor-setup', {
        body: {
          action: 'verify',
          user_id: userId,
          secret: secret,
          code: verificationCode,
        },
      });

      if (response.error) throw response.error;

      if (response.data.valid) {
        // Actualizar estado en base de datos
        await supabase
          .from('user_profiles')
          .update({
            two_factor_enabled: true,
            two_factor_secret: secret,
          })
          .eq('id', userId);

        setIsEnabled(true);
        setShowSetup(false);
        onSuccess?.();
      } else {
        onError?.('Código inválido. Por favor intenta de nuevo');
      }
    } catch (error: any) {
      console.error('Error al verificar código:', error);
      onError?.(error.message || 'Error al verificar código');
    } finally {
      setLoading(false);
    }
  };

  const disable2FA = async () => {
    if (!confirm('¿Estás seguro de que deseas desactivar la autenticación de dos factores?')) {
      return;
    }

    setLoading(true);
    try {
      await supabase
        .from('user_profiles')
        .update({
          two_factor_enabled: false,
          two_factor_secret: null,
        })
        .eq('id', userId);

      setIsEnabled(false);
      onSuccess?.();
    } catch (error: any) {
      console.error('Error al desactivar 2FA:', error);
      onError?.(error.message || 'Error al desactivar 2FA');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="space-y-6">
      {/* Estado actual */}
      <div className="flex items-center justify-between p-4 bg-gray-50 dark:bg-gray-800 rounded-lg">
        <div className="flex items-center gap-3">
          <div className={`p-2 rounded-lg ${isEnabled ? 'bg-green-100 dark:bg-green-900' : 'bg-gray-200 dark:bg-gray-700'}`}>
            <Shield className={`h-5 w-5 ${isEnabled ? 'text-green-600 dark:text-green-400' : 'text-gray-600 dark:text-gray-400'}`} />
          </div>
          <div>
            <h3 className="font-semibold dark:text-white">Autenticación de Dos Factores (2FA)</h3>
            <p className="text-sm text-gray-600 dark:text-gray-400">
              {isEnabled ? 'Activada y protegiendo tu cuenta' : 'Agrega una capa extra de seguridad'}
            </p>
          </div>
        </div>
        <div className="flex items-center gap-2">
          {isEnabled ? (
            <>
              <CheckCircle2 className="h-5 w-5 text-green-600 dark:text-green-400" />
              <span className="text-sm font-medium text-green-600 dark:text-green-400">Activa</span>
            </>
          ) : (
            <span className="text-sm text-gray-500 dark:text-gray-400">Inactiva</span>
          )}
        </div>
      </div>

      {/* Acciones */}
      <div className="flex gap-3">
        {!isEnabled ? (
          <Button onClick={generateSecret} disabled={loading} className="flex-1">
            <Key className="h-4 w-4 mr-2" />
            {loading ? 'Configurando...' : 'Configurar 2FA'}
          </Button>
        ) : (
          <Button onClick={disable2FA} disabled={loading} variant="danger" className="flex-1">
            {loading ? 'Desactivando...' : 'Desactivar 2FA'}
          </Button>
        )}
      </div>

      {/* Modal de configuración */}
      <Dialog open={showSetup} onOpenChange={setShowSetup}>
        <DialogContent className="sm:max-w-[500px]">
          <DialogHeader>
            <DialogTitle>Configurar Autenticación de Dos Factores</DialogTitle>
            <DialogDescription>
              Escanea el código QR con tu aplicación de autenticación (Google Authenticator, Authy, etc.)
            </DialogDescription>
          </DialogHeader>

          <div className="space-y-6 py-4">
            {/* QR Code */}
            {qrCodeUrl && (
              <div className="flex flex-col items-center gap-4">
                <div className="p-4 bg-white rounded-lg">
                  <img src={qrCodeUrl} alt="QR Code 2FA" className="w-48 h-48" />
                </div>
                <div className="text-center">
                  <p className="text-sm text-gray-600 dark:text-gray-400 mb-2">
                    O ingresa manualmente el código:
                  </p>
                  <code className="px-3 py-2 bg-gray-100 dark:bg-gray-800 rounded text-sm font-mono">
                    {secret}
                  </code>
                </div>
              </div>
            )}

            {/* Verificación */}
            <div className="space-y-2">
              <label className="text-sm font-medium dark:text-white">
                Ingresa el código de verificación
              </label>
              <Input
                type="text"
                placeholder="123456"
                value={verificationCode}
                onChange={(e) => setVerificationCode(e.target.value.replace(/\D/g, '').slice(0, 6))}
                maxLength={6}
                className="text-center text-2xl tracking-widest font-mono"
              />
              <p className="text-xs text-gray-500 dark:text-gray-400">
                Ingresa el código de 6 dígitos de tu aplicación
              </p>
            </div>

            {/* Botones */}
            <div className="flex gap-3">
              <Button
                onClick={() => setShowSetup(false)}
                variant="secondary"
                className="flex-1"
                disabled={loading}
              >
                Cancelar
              </Button>
              <Button
                onClick={verifyAndEnable}
                className="flex-1"
                disabled={loading || verificationCode.length !== 6}
              >
                {loading ? 'Verificando...' : 'Verificar y Activar'}
              </Button>
            </div>
          </div>
        </DialogContent>
      </Dialog>

      {/* Información */}
      <div className="flex items-start gap-3 p-4 bg-blue-50 dark:bg-blue-900/20 rounded-lg">
        <AlertCircle className="h-5 w-5 text-blue-600 dark:text-blue-400 mt-0.5 flex-shrink-0" />
        <div className="text-sm text-blue-800 dark:text-blue-300">
          <p className="font-medium mb-1">¿Qué es la autenticación de dos factores?</p>
          <p>
            La autenticación de dos factores (2FA) agrega una capa adicional de seguridad a tu cuenta.
            Además de tu contraseña, necesitarás un código de verificación de tu dispositivo móvil para iniciar sesión.
          </p>
        </div>
      </div>
    </div>
  );
}

// Componente para verificar código 2FA al iniciar sesión
export function TwoFactorVerification({
  userId,
  onVerified,
  onError,
}: {
  userId: string;
  onVerified: () => void;
  onError: (error: string) => void;
}) {
  const [code, setCode] = useState('');
  const [loading, setLoading] = useState(false);

  const verifyCode = async () => {
    if (code.length !== 6) {
      onError('Por favor ingresa un código de 6 dígitos');
      return;
    }

    setLoading(true);
    try {
      // Obtener secreto del usuario
      const { data: profile, error: profileError } = await supabase
        .from('user_profiles')
        .select('two_factor_secret')
        .eq('id', userId)
        .single();

      if (profileError) throw profileError;

      // Verificar código
      const response = await supabase.functions.invoke('two-factor-setup', {
        body: {
          action: 'verify',
          user_id: userId,
          secret: profile.two_factor_secret,
          code: code,
        },
      });

      if (response.error) throw response.error;

      if (response.data.valid) {
        onVerified();
      } else {
        onError('Código inválido. Por favor intenta de nuevo');
        setCode('');
      }
    } catch (error: any) {
      console.error('Error al verificar código:', error);
      onError(error.message || 'Error al verificar código');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="space-y-6 p-6">
      <div className="text-center">
        <div className="inline-flex items-center justify-center w-16 h-16 bg-blue-100 dark:bg-blue-900 rounded-full mb-4">
          <Smartphone className="h-8 w-8 text-blue-600 dark:text-blue-400" />
        </div>
        <h2 className="text-2xl font-bold mb-2 dark:text-white">Verificación Requerida</h2>
        <p className="text-gray-600 dark:text-gray-400">
          Ingresa el código de tu aplicación de autenticación
        </p>
      </div>

      <div className="space-y-4">
        <Input
          type="text"
          placeholder="000000"
          value={code}
          onChange={(e) => setCode(e.target.value.replace(/\D/g, '').slice(0, 6))}
          maxLength={6}
          className="text-center text-3xl tracking-widest font-mono"
          autoFocus
        />

        <Button
          onClick={verifyCode}
          disabled={loading || code.length !== 6}
          className="w-full"
        >
          {loading ? 'Verificando...' : 'Verificar Código'}
        </Button>
      </div>
    </div>
  );
}
