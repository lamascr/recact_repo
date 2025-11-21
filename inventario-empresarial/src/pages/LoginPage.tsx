import { useState, FormEvent } from 'react';
import { useNavigate } from 'react-router-dom';
import { Input } from '@/components/Input';
import { Button } from '@/components/Button';
import { useAuth } from '@/contexts/AuthContext';
import { Mail, Lock } from 'lucide-react';

export function LoginPage() {
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);
  const { signIn } = useAuth();
  const navigate = useNavigate();

  async function handleSubmit(e: FormEvent) {
    e.preventDefault();
    setError('');
    setLoading(true);

    try {
      const { error } = await signIn(email, password);
      if (error) throw error;
      navigate('/dashboard');
    } catch (err: any) {
      setError(err.message || 'Error al iniciar sesión');
    } finally {
      setLoading(false);
    }
  }

  return (
    <div className="min-h-screen bg-bg-page flex items-center justify-center px-4">
      <div className="w-full max-w-md space-y-8">
        {/* Logo y Título */}
        <div className="text-center">
          <div className="inline-flex items-center justify-center w-20 h-20 bg-primary-500 rounded-xl mb-6">
            <span className="text-white font-bold text-3xl">SI</span>
          </div>
          <h1 className="text-4xl font-bold text-neutral-900 mb-2">
            Sistema de Inventario
          </h1>
          <p className="text-base text-neutral-700">
            Ingrese sus credenciales para continuar
          </p>
        </div>

        {/* Formulario */}
        <div className="bg-bg-surface rounded-xl shadow-card p-8 border border-neutral-200">
          <form onSubmit={handleSubmit} className="space-y-6">
            <Input
              label="Correo Electrónico"
              type="email"
              icon={Mail}
              placeholder="usuario@empresa.com"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              required
            />

            <Input
              label="Contraseña"
              type="password"
              icon={Lock}
              placeholder="••••••••"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              required
            />

            {error && (
              <div className="p-4 bg-error-50 border border-error-500 rounded-lg">
                <p className="text-sm text-error-700">{error}</p>
              </div>
            )}

            <Button
              type="submit"
              variant="primary"
              loading={loading}
              className="w-full"
            >
              Iniciar Sesión
            </Button>
          </form>
        </div>

        {/* Footer */}
        <div className="text-center text-sm text-neutral-500">
          <p>Sistema de Inventario Empresarial v1.0</p>
          <p className="mt-2">© 2025 MiniMax Agent. Todos los derechos reservados.</p>
        </div>
      </div>
    </div>
  );
}
