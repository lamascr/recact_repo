import { useState } from 'react'
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { 
  FileText, 
  Download, 
  Calendar, 
  TrendingUp,
  BarChart3,
  PieChart,
  Activity,
  Clock,
  Filter
} from 'lucide-react'

export function Reports() {
  const [selectedReport, setSelectedReport] = useState<string>('oee')
  const [dateRange, setDateRange] = useState('7days')

  const reports = [
    {
      id: 'oee',
      name: 'Reporte OEE',
      description: 'Overall Equipment Effectiveness por línea de producción',
      icon: TrendingUp,
      category: 'Producción'
    },
    {
      id: 'throughput',
      name: 'Reporte de Throughput',
      description: 'Cantidad de productos procesados por período',
      icon: Activity,
      category: 'Producción'
    },
    {
      id: 'quality',
      name: 'Reporte de Calidad',
      description: 'Tasa de productos buenos vs defectuosos',
      icon: PieChart,
      category: 'Calidad'
    },
    {
      id: 'downtime',
      name: 'Reporte de Tiempo Muerto',
      description: 'Análisis de paradas y mantenimiento',
      icon: Clock,
      category: 'Mantenimiento'
    },
    {
      id: 'inventory',
      name: 'Reporte de Inventario',
      description: 'Estado actual y movimientos de stock',
      icon: BarChart3,
      category: 'Inventario'
    },
    {
      id: 'summary',
      name: 'Resumen Ejecutivo',
      description: 'Dashboard ejecutivo con KPIs principales',
      icon: FileText,
      category: 'Ejecutivo'
    }
  ]

  const handleGenerateReport = (reportId: string) => {
    console.log(`Generando reporte: ${reportId}`)
    // Aquí se implementaría la lógica de generación
  }

  const handleDownloadReport = (reportId: string, format: string) => {
    console.log(`Descargando reporte: ${reportId} en formato: ${format}`)
    // Aquí se implementaría la lógica de descarga
  }

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex justify-between items-center">
        <div>
          <h1 className="text-3xl font-bold text-gray-900">Reportes</h1>
          <p className="text-gray-600 mt-1">
            Generación y gestión de reportes de manufactura
          </p>
        </div>
      </div>

      {/* Filtros */}
      <Card>
        <CardContent className="pt-6">
          <div className="flex flex-col sm:flex-row gap-4">
            <div className="flex-1">
              <label className="block text-sm font-medium text-gray-700 mb-2">
                Seleccionar Reporte
              </label>
              <select 
                value={selectedReport}
                onChange={(e) => setSelectedReport(e.target.value)}
                className="w-full border border-gray-300 rounded-md px-3 py-2 focus:outline-none focus:ring-2 focus:ring-primary focus:border-transparent"
              >
                {reports.map(report => (
                  <option key={report.id} value={report.id}>
                    {report.name}
                  </option>
                ))}
              </select>
            </div>
            
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-2">
                Período
              </label>
              <select 
                value={dateRange}
                onChange={(e) => setDateRange(e.target.value)}
                className="border border-gray-300 rounded-md px-3 py-2 focus:outline-none focus:ring-2 focus:ring-primary focus:border-transparent"
              >
                <option value="1day">Último día</option>
                <option value="7days">Últimos 7 días</option>
                <option value="30days">Últimos 30 días</option>
                <option value="90days">Últimos 90 días</option>
                <option value="custom">Personalizado</option>
              </select>
            </div>

            <div className="flex items-end">
              <Button 
                onClick={() => handleGenerateReport(selectedReport)}
                className="bg-primary hover:bg-primary/90"
              >
                <FileText className="h-4 w-4 mr-2" />
                Generar
              </Button>
            </div>
          </div>
        </CardContent>
      </Card>

      {/* Tipos de reportes disponibles */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
        {reports.map((report) => (
          <Card key={report.id} className="hover:shadow-md transition-shadow cursor-pointer">
            <CardHeader>
              <div className="flex items-center space-x-3">
                <div className="p-2 bg-primary/10 rounded-lg">
                  <report.icon className="h-5 w-5 text-primary" />
                </div>
                <div>
                  <CardTitle className="text-lg">{report.name}</CardTitle>
                  <CardDescription>{report.description}</CardDescription>
                </div>
              </div>
            </CardHeader>
            
            <CardContent>
              <div className="flex items-center justify-between">
                <span className="text-xs text-gray-500 bg-gray-100 px-2 py-1 rounded">
                  {report.category}
                </span>
                
                <div className="flex space-x-2">
                  <Button 
                    variant="outline" 
                    size="sm"
                    onClick={() => handleGenerateReport(report.id)}
                  >
                    <FileText className="h-3 w-3 mr-1" />
                    Generar
                  </Button>
                  
                  <Button 
                    variant="outline" 
                    size="sm"
                    onClick={() => handleDownloadReport(report.id, 'pdf')}
                  >
                    <Download className="h-3 w-3 mr-1" />
                    PDF
                  </Button>
                </div>
              </div>
            </CardContent>
          </Card>
        ))}
      </div>

      {/* Reportes recientes */}
      <Card>
        <CardHeader>
          <CardTitle>Reportes Recientes</CardTitle>
          <CardDescription>
            Últimos reportes generados en el sistema
          </CardDescription>
        </CardHeader>
        <CardContent>
          <div className="space-y-3">
            {[
              {
                name: 'Reporte OEE - Enero 2025',
                date: '2025-01-15 10:30:00',
                type: 'OEE',
                format: 'PDF',
                status: 'completed'
              },
              {
                name: 'Reporte de Calidad - Semana 2',
                date: '2025-01-14 16:45:00',
                type: 'Calidad',
                format: 'Excel',
                status: 'completed'
              },
              {
                name: 'Resumen Ejecutivo - Enero',
                date: '2025-01-14 09:15:00',
                type: 'Ejecutivo',
                format: 'PDF',
                status: 'completed'
              }
            ].map((report, index) => (
              <div key={index} className="flex items-center justify-between p-3 bg-gray-50 rounded-lg">
                <div className="flex items-center space-x-3">
                  <FileText className="h-4 w-4 text-gray-400" />
                  <div>
                    <div className="font-medium text-gray-900">{report.name}</div>
                    <div className="text-sm text-gray-500">
                      {report.date} • {report.type} • {report.format}
                    </div>
                  </div>
                </div>
                
                <div className="flex space-x-2">
                  <Button variant="ghost" size="sm">
                    <Download className="h-3 w-3" />
                  </Button>
                </div>
              </div>
            ))}
          </div>
        </CardContent>
      </Card>
    </div>
  )
}