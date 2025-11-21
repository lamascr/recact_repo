import React, { useEffect } from 'react';
import { 
  FileText, 
  Users, 
  CheckCircle, 
  XCircle,
  Clock,
  Activity,
  TrendingUp,
  AlertTriangle,
  BarChart3
} from 'lucide-react';
import { useEDISystem } from '../contexts/EDISystemContext';
import { DashboardChart } from '../components/DashboardChart';
import { RecentActivity } from '../components/RecentActivity';
import { StatusOverview } from '../components/StatusOverview';

export function Dashboard() {
  const { 
    state, 
    loadMetrics, 
    loadHealthStatus, 
    loadDocuments, 
    loadPartners,
    loadLogs 
  } = useEDISystem();

  useEffect(() => {
    // Cargar datos del dashboard
    const loadDashboardData = async () => {
      try {
        await Promise.all([
          loadMetrics(),
          loadHealthStatus(),
          loadDocuments({ limit: 10 }),
          loadPartners({ limit: 5 }),
          loadLogs({ limit: 10 })
        ]);
      } catch (error) {
        console.error('Error loading dashboard data:', error);
      }
    };

    loadDashboardData();

    // Configurar polling cada 30 segundos
    const interval = setInterval(loadDashboardData, 30000);
    return () => clearInterval(interval);
  }, []);

  // Calcular métricas del dashboard
  const metrics = {
    totalDocuments: state.metrics?.documents?.total || 0,
    totalPartners: state.metrics?.partners?.total || 0,
    pendingDocuments: state.metrics?.documents?.byStatus?.pending || 0,
    errorDocuments: state.metrics?.documents?.byStatus?.error || 0,
    processedToday: state.metrics?.documents?.byDay?.[new Date().toISOString().split('T')[0]] || 0,
    activePartners: state.metrics?.partners?.byStatus?.active || 0,
  };

  const statsCards = [
    {
      title: 'Total Documentos',
      value: metrics.totalDocuments,
      change: '+12%',
      changeType: 'positive',
      icon: FileText,
      color: 'blue'
    },
    {
      title: 'Partners Activos',
      value: metrics.activePartners,
      change: '+3%',
      changeType: 'positive',
      icon: Users,
      color: 'green'
    },
    {
      title: 'Procesados Hoy',
      value: metrics.processedToday,
      change: '+8%',
      changeType: 'positive',
      icon: CheckCircle,
      color: 'purple'
    },
    {
      title: 'Con Errores',
      value: metrics.errorDocuments,
      change: '-5%',
      changeType: 'negative',
      icon: XCircle,
      color: 'red'
    }
  ];

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-bold text-gray-900">Dashboard EDI</h1>
          <p className="text-gray-600">Resumen del sistema de intercambio electrónico de datos</p>
        </div>
        <div className="flex items-center space-x-2">
          <div className={`px-3 py-1 rounded-full text-sm font-medium ${
            state.healthStatus?.status === 'healthy' 
              ? 'bg-green-100 text-green-800' 
              : 'bg-red-100 text-red-800'
          }`}>
            {state.healthStatus?.status === 'healthy' ? 'Sistema Operativo' : 'Sistema con Errores'}
          </div>
          <span className="text-sm text-gray-500">
            Última actualización: {new Date().toLocaleTimeString()}
          </span>
        </div>
      </div>

      {/* Stats Cards */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6">
        {statsCards.map((stat) => (
          <div key={stat.title} className="bg-white rounded-lg shadow-sm border border-gray-200 p-6">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-sm font-medium text-gray-600">{stat.title}</p>
                <p className="text-2xl font-semibold text-gray-900">{stat.value}</p>
              </div>
              <div className={`p-3 rounded-full bg-${stat.color}-100`}>
                <stat.icon className={`h-6 w-6 text-${stat.color}-600`} />
              </div>
            </div>
            <div className="mt-4 flex items-center">
              <TrendingUp className={`h-4 w-4 ${
                stat.changeType === 'positive' ? 'text-green-500' : 'text-red-500'
              }`} />
              <span className={`ml-1 text-sm ${
                stat.changeType === 'positive' ? 'text-green-600' : 'text-red-600'
              }`}>
                {stat.change}
              </span>
              <span className="ml-2 text-sm text-gray-500">vs mes anterior</span>
            </div>
          </div>
        ))}
      </div>

      {/* Charts and Status Overview */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        {/* Document Processing Chart */}
        <div className="bg-white rounded-lg shadow-sm border border-gray-200 p-6">
          <div className="flex items-center justify-between mb-4">
            <h3 className="text-lg font-semibold text-gray-900">Procesamiento de Documentos</h3>
            <BarChart3 className="h-5 w-5 text-gray-400" />
          </div>
          <DashboardChart 
            data={state.metrics?.documents?.byDay || {}}
            type="line"
          />
        </div>

        {/* System Status Overview */}
        <div className="bg-white rounded-lg shadow-sm border border-gray-200 p-6">
          <div className="flex items-center justify-between mb-4">
            <h3 className="text-lg font-semibold text-gray-900">Estado del Sistema</h3>
            <Activity className="h-5 w-5 text-gray-400" />
          </div>
          <StatusOverview 
            healthStatus={state.healthStatus}
            metrics={state.metrics}
          />
        </div>
      </div>

      {/* Recent Activity and Quick Actions */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        {/* Recent Activity */}
        <div className="lg:col-span-2 bg-white rounded-lg shadow-sm border border-gray-200 p-6">
          <div className="flex items-center justify-between mb-4">
            <h3 className="text-lg font-semibold text-gray-900">Actividad Reciente</h3>
            <Clock className="h-5 w-5 text-gray-400" />
          </div>
          <RecentActivity logs={state.logs} />
        </div>

        {/* Quick Actions */}
        <div className="bg-white rounded-lg shadow-sm border border-gray-200 p-6">
          <h3 className="text-lg font-semibold text-gray-900 mb-4">Acciones Rápidas</h3>
          <div className="space-y-3">
            <button className="w-full flex items-center px-4 py-3 text-sm font-medium text-gray-700 bg-gray-50 rounded-lg hover:bg-gray-100 transition-colors">
              <FileText className="h-5 w-5 mr-3 text-blue-500" />
              Nuevo Documento EDI
            </button>
            <button className="w-full flex items-center px-4 py-3 text-sm font-medium text-gray-700 bg-gray-50 rounded-lg hover:bg-gray-100 transition-colors">
              <CheckCircle className="h-5 w-5 mr-3 text-green-500" />
              Validar Mensaje
            </button>
            <button className="w-full flex items-center px-4 py-3 text-sm font-medium text-gray-700 bg-gray-50 rounded-lg hover:bg-gray-100 transition-colors">
              <Users className="h-5 w-5 mr-3 text-purple-500" />
              Agregar Partner
            </button>
            <button className="w-full flex items-center px-4 py-3 text-sm font-medium text-gray-700 bg-gray-50 rounded-lg hover:bg-gray-100 transition-colors">
              <BarChart3 className="h-5 w-5 mr-3 text-orange-500" />
              Ver Métricas
            </button>
          </div>
        </div>
      </div>

      {/* System Alerts */}
      {state.healthStatus?.status !== 'healthy' && (
        <div className="bg-yellow-50 border border-yellow-200 rounded-lg p-4">
          <div className="flex">
            <AlertTriangle className="h-5 w-5 text-yellow-400 mt-0.5" />
            <div className="ml-3">
              <h3 className="text-sm font-medium text-yellow-800">
                Alertas del Sistema
              </h3>
              <div className="mt-2 text-sm text-yellow-700">
                <ul className="list-disc pl-5 space-y-1">
                  {state.healthStatus?.checks && Object.entries(state.healthStatus.checks)
                    .filter(([_, check]: [string, any]) => !check.healthy)
                    .map(([key, check]: [string, any]) => (
                      <li key={key}>
                        {key}: {check.message}
                      </li>
                    ))
                  }
                </ul>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
