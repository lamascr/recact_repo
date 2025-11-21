import { useEffect, useState } from 'react';
import { NavigationBar } from '@/components/NavigationBar';
import { DataTable } from '@/components/DataTable';
import { DataCard } from '@/components/DataCard';
import { Button } from '@/components/Button';
import { supabase } from '@/lib/supabase';
import { License } from '@/types/database';
import { Key, CheckCircle, AlertCircle, Clock } from 'lucide-react';

export function LicensesPage() {
  const [licenses, setLicenses] = useState<License[]>([]);
  const [loading, setLoading] = useState(true);
  const [stats, setStats] = useState({
    total: 0,
    active: 0,
    expiring: 0,
  });

  useEffect(() => {
    loadLicenses();
  }, []);

  async function loadLicenses() {
    try {
      const { data } = await supabase
        .from('licenses')
        .select('*')
        .order('created_at', { ascending: false });

      if (data) {
        setLicenses(data);
        
        const now = new Date();
        const sevenDaysFromNow = new Date(now.getTime() + 7 * 24 * 60 * 60 * 1000);
        
        const active = data.filter(l => 
          l.status === 'active' && new Date(l.expiration_date) > now
        ).length;
        
        const expiring = data.filter(l => {
          const expDate = new Date(l.expiration_date);
          return l.status === 'active' && expDate > now && expDate <= sevenDaysFromNow;
        }).length;

        setStats({
          total: data.length,
          active,
          expiring,
        });
      }
    } finally {
      setLoading(false);
    }
  }

  const columns = [
    {
      key: 'user_id',
      header: 'Usuario',
      width: '200px',
      render: (license: License) => license.user_id.substring(0, 8) + '...',
    },
    {
      key: 'activation_date',
      header: 'Activación',
      width: '150px',
      render: (license: License) => new Date(license.activation_date).toLocaleDateString('es-ES'),
    },
    {
      key: 'expiration_date',
      header: 'Expiración',
      width: '150px',
      render: (license: License) => new Date(license.expiration_date).toLocaleDateString('es-ES'),
    },
    {
      key: 'days_remaining',
      header: 'Días Restantes',
      width: '150px',
      render: (license: License) => {
        const days = Math.ceil((new Date(license.expiration_date).getTime() - new Date().getTime()) / (1000 * 60 * 60 * 24));
        return (
          <span className={`font-semibold ${
            days < 0 ? 'text-error-700' :
            days <= 7 ? 'text-warning-700' :
            'text-success-700'
          }`}>
            {days < 0 ? 'Expirada' : `${days} días`}
          </span>
        );
      },
    },
    {
      key: 'status',
      header: 'Estado',
      width: '120px',
      render: (license: License) => (
        <span className={`px-3 py-1 rounded-full text-xs font-medium ${
          license.status === 'active' ? 'bg-success-500 text-white' :
          license.status === 'expired' ? 'bg-error-500 text-white' :
          'bg-neutral-500 text-white'
        }`}>
          {license.status === 'active' ? 'Activa' :
           license.status === 'expired' ? 'Expirada' : 'Suspendida'}
        </span>
      ),
    },
  ];

  return (
    <div className="min-h-screen bg-bg-page">
      <NavigationBar />

      <div className="container mx-auto px-8 py-16">
        <div className="flex items-center justify-between mb-8">
          <div>
            <h1 className="text-4xl font-bold text-neutral-900 mb-2">Licencias</h1>
            <p className="text-base text-neutral-700">
              Administración de licencias con expiración mensual
            </p>
          </div>
        </div>

        {/* Resumen de Licencias */}
        <div className="grid grid-cols-1 md:grid-cols-3 gap-6 mb-12">
          <DataCard
            icon={Key}
            label="Total de Licencias"
            value={stats.total}
          />
          <DataCard
            icon={CheckCircle}
            label="Licencias Activas"
            value={stats.active}
            trend={{ value: 'En buen estado', isPositive: true }}
          />
          <DataCard
            icon={AlertCircle}
            label="Por Vencer (7 días)"
            value={stats.expiring}
            trend={{ value: 'Requieren renovación', isPositive: false }}
          />
        </div>

        {/* Sistema de Verificación */}
        <div className="bg-primary-50 border border-primary-500 rounded-lg p-8 mb-12">
          <div className="flex items-start gap-4">
            <Clock className="w-6 h-6 text-primary-500 flex-shrink-0 mt-1" />
            <div>
              <h3 className="text-xl font-semibold text-neutral-900 mb-2">
                Sistema de Verificación Única
              </h3>
              <p className="text-base text-neutral-700 mb-4">
                Cada licencia está vinculada a un único usuario y expira automáticamente cada 30 días.
                El sistema verifica la validez de la licencia en cada sesión y bloquea el acceso si está expirada.
              </p>
              <ul className="list-disc list-inside text-sm text-neutral-700 space-y-1">
                <li>Renovación manual requerida antes del vencimiento</li>
                <li>Notificaciones automáticas 7 días antes de la expiración</li>
                <li>Bloqueo automático al vencer la licencia</li>
              </ul>
            </div>
          </div>
        </div>

        {/* Tabla de Licencias */}
        <div className="mb-8">
          <h2 className="text-2xl font-bold text-neutral-900 mb-4">Todas las Licencias</h2>
        </div>

        <DataTable
          columns={columns}
          data={licenses}
          loading={loading}
        />
      </div>
    </div>
  );
}
