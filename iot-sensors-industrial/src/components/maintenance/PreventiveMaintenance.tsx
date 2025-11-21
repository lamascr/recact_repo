import React, { useState } from 'react';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '../ui/card';
import { Badge } from '../ui/badge';
import { Button } from '../ui/button';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '../ui/tabs';
import { 
  Wrench, 
  Calendar, 
  Clock, 
  AlertTriangle, 
  CheckCircle, 
  Settings, 
  Play,
  Pause,
  RotateCcw,
  TrendingUp,
  TrendingDown,
  Zap,
  Thermometer,
  Droplets,
  Gauge,
  Activity,
  Timer,
  FileText,
  Download,
  Mail,
  Bell,
  Plus,
  Filter,
  Search,
  Eye
} from 'lucide-react';
import { ResponsiveContainer, LineChart, Line, XAxis, YAxis, CartesianGrid, Tooltip, AreaChart, Area, BarChart, Bar } from 'recharts';
import { motion } from 'framer-motion';
import useIoTData from '../../hooks/useIoTData';

interface MaintenanceTask {
  id: string;
  sensorId: string;
  sensorName: string;
  type: 'calibration' | 'cleaning' | 'replacement' | 'inspection' | 'firmware_update';
  description: string;
  scheduledDate: Date;
  frequency: 'daily' | 'weekly' | 'monthly' | 'quarterly' | 'annually';
  priority: 'low' | 'medium' | 'high' | 'critical';
  status: 'pending' | 'in_progress' | 'completed' | 'overdue';
  estimatedDuration: number; // minutos
  assignedTo: string;
  lastPerformed?: Date;
  notes: string;
  cost: number;
}

const PreventiveMaintenance: React.FC = () => {
  const { sensors, gateways } = useIoTData();
  const [selectedFilter, setSelectedFilter] = useState<string>('all');
  const [selectedStatus, setSelectedStatus] = useState<string>('all');
  const [viewMode, setViewMode] = useState<'calendar' | 'list'>('list');

  // Tareas de mantenimiento preventivo simuladas
  const maintenanceTasks: MaintenanceTask[] = [
    {
      id: 'mt-001',
      sensorId: 'temp-001',
      sensorName: 'Sensor Temperatura - Zona A',
      type: 'calibration',
      description: 'Calibración de precisión temperatura ±0.1°C',
      scheduledDate: new Date(2024, 10, 5), // 5 Nov 2024
      frequency: 'monthly',
      priority: 'high',
      status: 'pending',
      estimatedDuration: 30,
      assignedTo: 'Técnico Juan Pérez',
      lastPerformed: new Date(2024, 9, 5),
      notes: 'Utilizar patrones NIST certificados',
      cost: 150
    },
    {
      id: 'mt-002',
      sensorId: 'humidity-001',
      sensorName: 'Sensor Humedad - Zona A',
      type: 'cleaning',
      description: 'Limpieza de sensor y reemplazar filtro',
      scheduledDate: new Date(2024, 10, 7),
      frequency: 'weekly',
      priority: 'medium',
      status: 'pending',
      estimatedDuration: 15,
      assignedTo: 'Técnico María García',
      lastPerformed: new Date(2024, 10, 3),
      notes: 'Usar alcohol isopropílico 99%',
      cost: 25
    },
    {
      id: 'mt-003',
      sensorId: 'vibration-001',
      sensorName: 'Sensor Vibración - Motor Principal',
      type: 'inspection',
      description: 'Inspección de conexiones y cables',
      scheduledDate: new Date(2024, 10, 10),
      frequency: 'monthly',
      priority: 'high',
      status: 'pending',
      estimatedDuration: 45,
      assignedTo: 'Ingeniero Carlos López',
      lastPerformed: new Date(2024, 9, 10),
      notes: 'Verificar conectores XLR y alimentación',
      cost: 200
    },
    {
      id: 'mt-004',
      sensorId: 'pressure-001',
      sensorName: 'Sensor Presión - Sistema Hidráulico',
      type: 'replacement',
      description: 'Reemplazo de sello hidráulico',
      scheduledDate: new Date(2024, 10, 15),
      frequency: 'quarterly',
      priority: 'critical',
      status: 'pending',
      estimatedDuration: 120,
      assignedTo: 'Técnico Roberto Silva',
      lastPerformed: new Date(2024, 7, 15),
      notes: 'Usar sello ORB serie 500',
      cost: 500
    },
    {
      id: 'mt-005',
      sensorId: 'flow-001',
      sensorName: 'Sensor Flujo - Tubería Principal',
      type: 'firmware_update',
      description: 'Actualización de firmware a v2.3.1',
      scheduledDate: new Date(2024, 10, 12),
      frequency: 'quarterly',
      priority: 'medium',
      status: 'pending',
      estimatedDuration: 20,
      assignedTo: 'Técnico Ana Martínez',
      lastPerformed: new Date(2024, 7, 12),
      notes: 'Backup configuración antes de actualizar',
      cost: 75
    },
    {
      id: 'mt-006',
      sensorId: 'air-quality-001',
      sensorName: 'Calidad Aire - Zona Administrativa',
      type: 'calibration',
      description: 'Calibración sensor PM2.5',
      scheduledDate: new Date(2024, 10, 8),
      frequency: 'monthly',
      priority: 'medium',
      status: 'in_progress',
      estimatedDuration: 25,
      assignedTo: 'Técnico Luis Fernández',
      lastPerformed: new Date(2024, 9, 8),
      notes: 'Calibración con gases de referencia',
      cost: 120
    }
  ];

  const getTaskIcon = (type: string) => {
    switch (type) {
      case 'calibration':
        return <Settings className="h-4 w-4" />;
      case 'cleaning':
        return <Wrench className="h-4 w-4" />;
      case 'replacement':
        return <RotateCcw className="h-4 w-4" />;
      case 'inspection':
        return <Eye className="h-4 w-4" />;
      case 'firmware_update':
        return <Download className="h-4 w-4" />;
      default:
        return <Settings className="h-4 w-4" />;
    }
  };

  const getPriorityColor = (priority: string) => {
    switch (priority) {
      case 'critical':
        return 'bg-red-100 text-red-800';
      case 'high':
        return 'bg-orange-100 text-orange-800';
      case 'medium':
        return 'bg-yellow-100 text-yellow-800';
      case 'low':
        return 'bg-green-100 text-green-800';
      default:
        return 'bg-gray-100 text-gray-800';
    }
  };

  const getStatusIcon = (status: string) => {
    switch (status) {
      case 'completed':
        return <CheckCircle className="h-4 w-4 text-green-500" />;
      case 'in_progress':
        return <Timer className="h-4 w-4 text-blue-500" />;
      case 'pending':
        return <Clock className="h-4 w-4 text-yellow-500" />;
      case 'overdue':
        return <AlertTriangle className="h-4 w-4 text-red-500" />;
      default:
        return <Clock className="h-4 w-4 text-gray-500" />;
    }
  };

  const getStatusColor = (status: string) => {
    switch (status) {
      case 'completed':
        return 'text-green-600';
      case 'in_progress':
        return 'text-blue-600';
      case 'pending':
        return 'text-yellow-600';
      case 'overdue':
        return 'text-red-600';
      default:
        return 'text-gray-600';
    }
  };

  // Estadísticas de mantenimiento
  const maintenanceStats = React.useMemo(() => {
    const total = maintenanceTasks.length;
    const completed = maintenanceTasks.filter(t => t.status === 'completed').length;
    const inProgress = maintenanceTasks.filter(t => t.status === 'in_progress').length;
    const overdue = maintenanceTasks.filter(t => t.status === 'overdue').length;
    const totalCost = maintenanceTasks.reduce((sum, task) => sum + task.cost, 0);
    
    return { total, completed, inProgress, overdue, totalCost };
  }, []);

  // Datos para gráficos
  const monthlyTrends = React.useMemo(() => {
    const months = ['Ene', 'Feb', 'Mar', 'Abr', 'May', 'Jun', 'Jul', 'Ago', 'Sep', 'Oct', 'Nov', 'Dic'];
    return months.map(month => ({
      month,
      tasks: Math.floor(Math.random() * 20) + 10,
      cost: Math.floor(Math.random() * 5000) + 2000
    }));
  }, []);

  const filteredTasks = React.useMemo(() => {
    return maintenanceTasks.filter(task => {
      const matchesFilter = selectedFilter === 'all' || task.type === selectedFilter;
      const matchesStatus = selectedStatus === 'all' || task.status === selectedStatus;
      return matchesFilter && matchesStatus;
    });
  }, [selectedFilter, selectedStatus]);

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-3xl font-bold text-gray-900">Mantenimiento Preventivo</h1>
          <p className="text-gray-600 mt-1">
            Programación y seguimiento de mantenimiento de sensores IoT industriales
          </p>
        </div>
        
        <div className="flex items-center space-x-4">
          <div className="flex items-center space-x-2">
            <Button
              variant={viewMode === 'list' ? 'default' : 'outline'}
              size="sm"
              onClick={() => setViewMode('list')}
            >
              Lista
            </Button>
            <Button
              variant={viewMode === 'calendar' ? 'default' : 'outline'}
              size="sm"
              onClick={() => setViewMode('calendar')}
            >
              Calendario
            </Button>
          </div>
          
          <Button>
            <Plus className="h-4 w-4 mr-2" />
            Nueva Tarea
          </Button>
        </div>
      </div>

      {/* Estadísticas */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-5 gap-6">
        <Card>
          <CardContent className="p-6">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-sm font-medium text-gray-600">Total Tareas</p>
                <p className="text-2xl font-bold text-blue-600">{maintenanceStats.total}</p>
              </div>
              <FileText className="h-8 w-8 text-blue-500" />
            </div>
          </CardContent>
        </Card>

        <Card>
          <CardContent className="p-6">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-sm font-medium text-gray-600">Completadas</p>
                <p className="text-2xl font-bold text-green-600">{maintenanceStats.completed}</p>
              </div>
              <CheckCircle className="h-8 w-8 text-green-500" />
            </div>
          </CardContent>
        </Card>

        <Card>
          <CardContent className="p-6">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-sm font-medium text-gray-600">En Progreso</p>
                <p className="text-2xl font-bold text-blue-600">{maintenanceStats.inProgress}</p>
              </div>
              <Timer className="h-8 w-8 text-blue-500" />
            </div>
          </CardContent>
        </Card>

        <Card>
          <CardContent className="p-6">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-sm font-medium text-gray-600">Vencidas</p>
                <p className="text-2xl font-bold text-red-600">{maintenanceStats.overdue}</p>
              </div>
              <AlertTriangle className="h-8 w-8 text-red-500" />
            </div>
          </CardContent>
        </Card>

        <Card>
          <CardContent className="p-6">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-sm font-medium text-gray-600">Costo Total</p>
                <p className="text-2xl font-bold text-purple-600">${maintenanceStats.totalCost}</p>
              </div>
              <TrendingUp className="h-8 w-8 text-purple-500" />
            </div>
          </CardContent>
        </Card>
      </div>

      {/* Pestañas principales */}
      <Tabs defaultValue="overview" className="space-y-6">
        <TabsList className="grid w-full grid-cols-3">
          <TabsTrigger value="overview">Resumen</TabsTrigger>
          <TabsTrigger value="schedule">Programación</TabsTrigger>
          <TabsTrigger value="reports">Reportes</TabsTrigger>
        </TabsList>

        <TabsContent value="overview" className="space-y-6">
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
            <Card>
              <CardHeader>
                <CardTitle>Tareas por Completar</CardTitle>
                <CardDescription>Próximas tareas programadas</CardDescription>
              </CardHeader>
              <CardContent>
                <div className="space-y-3">
                  {filteredTasks.slice(0, 5).map((task) => (
                    <div key={task.id} className="flex items-center justify-between p-3 border rounded">
                      <div className="flex items-center space-x-3">
                        {getTaskIcon(task.type)}
                        <div>
                          <h4 className="font-medium text-sm">{task.sensorName}</h4>
                          <p className="text-xs text-gray-600">{task.description}</p>
                        </div>
                      </div>
                      <div className="text-right">
                        <div className="text-sm font-medium">
                          {task.scheduledDate.toLocaleDateString('es-ES')}
                        </div>
                        <Badge className={getPriorityColor(task.priority)} variant="outline">
                          {task.priority}
                        </Badge>
                      </div>
                    </div>
                  ))}
                </div>
              </CardContent>
            </Card>

            <Card>
              <CardHeader>
                <CardTitle>Tendencias de Mantenimiento</CardTitle>
                <CardDescription>Tareas y costos mensuales</CardDescription>
              </CardHeader>
              <CardContent>
                <ResponsiveContainer width="100%" height={300}>
                  <BarChart data={monthlyTrends}>
                    <CartesianGrid strokeDasharray="3 3" />
                    <XAxis dataKey="month" />
                    <YAxis />
                    <Tooltip />
                    <Bar dataKey="tasks" fill="#3b82f6" name="Tareas" />
                    <Bar dataKey="cost" fill="#10b981" name="Costo ($)" />
                  </BarChart>
                </ResponsiveContainer>
              </CardContent>
            </Card>
          </div>
        </TabsContent>

        <TabsContent value="schedule" className="space-y-6">
          {/* Filtros */}
          <Card>
            <CardContent className="p-4">
              <div className="flex items-center justify-between">
                <div className="flex items-center space-x-4">
                  <div className="flex items-center space-x-2">
                    <Filter className="h-4 w-4" />
                    <select
                      value={selectedFilter}
                      onChange={(e) => setSelectedFilter(e.target.value)}
                      className="px-3 py-1 border rounded text-sm"
                    >
                      <option value="all">Todos los tipos</option>
                      <option value="calibration">Calibración</option>
                      <option value="cleaning">Limpieza</option>
                      <option value="replacement">Reemplazo</option>
                      <option value="inspection">Inspección</option>
                      <option value="firmware_update">Actualización</option>
                    </select>
                  </div>
                  
                  <div className="flex items-center space-x-2">
                    <select
                      value={selectedStatus}
                      onChange={(e) => setSelectedStatus(e.target.value)}
                      className="px-3 py-1 border rounded text-sm"
                    >
                      <option value="all">Todos los estados</option>
                      <option value="pending">Pendiente</option>
                      <option value="in_progress">En Progreso</option>
                      <option value="completed">Completada</option>
                      <option value="overdue">Vencida</option>
                    </select>
                  </div>
                </div>
                
                <div className="flex items-center space-x-2">
                  <Button variant="outline" size="sm">
                    <Calendar className="h-4 w-4 mr-2" />
                    Exportar
                  </Button>
                  <Button variant="outline" size="sm">
                    <Mail className="h-4 w-4 mr-2" />
                    Notificar
                  </Button>
                </div>
              </div>
            </CardContent>
          </Card>

          {/* Lista de tareas */}
          <div className="space-y-4">
            {filteredTasks.map((task, index) => (
              <motion.div
                key={task.id}
                initial={{ opacity: 0, y: 20 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ duration: 0.3, delay: index * 0.05 }}
              >
                <Card className="hover:shadow-md transition-shadow">
                  <CardContent className="p-6">
                    <div className="flex items-start justify-between">
                      <div className="flex items-start space-x-4 flex-1">
                        <div className="flex items-center justify-center w-10 h-10 bg-blue-100 rounded-full">
                          {getTaskIcon(task.type)}
                        </div>
                        
                        <div className="flex-1 min-w-0">
                          <div className="flex items-center space-x-3 mb-2">
                            <h4 className="font-semibold text-gray-900">{task.sensorName}</h4>
                            <Badge className={getPriorityColor(task.priority)} variant="outline">
                              {task.priority}
                            </Badge>
                            <span className={getStatusColor(task.status)}>
                              {getStatusIcon(task.status)}
                            </span>
                          </div>
                          
                          <p className="text-sm text-gray-700 mb-3">{task.description}</p>
                          
                          <div className="grid grid-cols-2 md:grid-cols-4 gap-4 text-sm">
                            <div>
                              <span className="text-gray-600">Programada:</span>
                              <div className="font-medium">{task.scheduledDate.toLocaleDateString('es-ES')}</div>
                            </div>
                            <div>
                              <span className="text-gray-600">Duración:</span>
                              <div className="font-medium">{task.estimatedDuration} min</div>
                            </div>
                            <div>
                              <span className="text-gray-600">Asignado a:</span>
                              <div className="font-medium">{task.assignedTo}</div>
                            </div>
                            <div>
                              <span className="text-gray-600">Costo estimado:</span>
                              <div className="font-medium">${task.cost}</div>
                            </div>
                          </div>
                          
                          {task.notes && (
                            <div className="mt-3 p-2 bg-gray-50 rounded text-sm">
                              <span className="text-gray-600">Notas:</span> {task.notes}
                            </div>
                          )}
                        </div>
                      </div>
                      
                      <div className="flex items-center space-x-2 ml-4">
                        {task.status === 'pending' && (
                          <Button
                            size="sm"
                            onClick={() => console.log('Iniciar tarea', task.id)}
                          >
                            <Play className="h-3 w-3 mr-1" />
                            Iniciar
                          </Button>
                        )}
                        
                        {task.status === 'in_progress' && (
                          <Button
                            size="sm"
                            variant="outline"
                            onClick={() => console.log('Completar tarea', task.id)}
                          >
                            <CheckCircle className="h-3 w-3 mr-1" />
                            Completar
                          </Button>
                        )}
                        
                        <Button size="sm" variant="outline">
                          <Settings className="h-3 w-3 mr-1" />
                          Editar
                        </Button>
                      </div>
                    </div>
                  </CardContent>
                </Card>
              </motion.div>
            ))}
          </div>
        </TabsContent>

        <TabsContent value="reports" className="space-y-6">
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
            <Card>
              <CardHeader>
                <CardTitle>Eficiencia de Mantenimiento</CardTitle>
                <CardDescription>Porcentaje de tareas completadas a tiempo</CardDescription>
              </CardHeader>
              <CardContent>
                <div className="text-center">
                  <div className="text-4xl font-bold text-green-600 mb-2">
                    {Math.round((maintenanceStats.completed / maintenanceStats.total) * 100)}%
                  </div>
                  <p className="text-gray-600">Tareas completadas</p>
                </div>
              </CardContent>
            </Card>

            <Card>
              <CardHeader>
                <CardTitle>Costo Promedio por Tarea</CardTitle>
                <CardDescription>Costo promedio de mantenimiento</CardDescription>
              </CardHeader>
              <CardContent>
                <div className="text-center">
                  <div className="text-4xl font-bold text-blue-600 mb-2">
                    ${Math.round(maintenanceStats.totalCost / maintenanceStats.total)}
                  </div>
                  <p className="text-gray-600">Por tarea</p>
                </div>
              </CardContent>
            </Card>
          </div>
        </TabsContent>
      </Tabs>
    </div>
  );
};

export default PreventiveMaintenance;