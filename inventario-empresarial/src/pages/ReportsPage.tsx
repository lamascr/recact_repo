import { useEffect, useState, useCallback } from 'react';
import { NavigationBar } from '@/components/NavigationBar';
import { DataTable } from '@/components/DataTable';
import { Button } from '@/components/Button';
import { Modal } from '@/components/Modal';
import { supabase } from '@/lib/supabase';
import { Report } from '@/types/database';
import { useToast } from '@/hooks/useToast';
import { FileText, Download, Plus, ExternalLink } from 'lucide-react';

export function ReportsPage() {
  const toast = useToast();
  const [reports, setReports] = useState<Report[]>([]);
  const [loading, setLoading] = useState(true);
  const [generating, setGenerating] = useState(false);
  const [showConfigModal, setShowConfigModal] = useState(false);
  
  const [reportConfig, setReportConfig] = useState({
    reportType: 'stock',
    dateFrom: new Date(Date.now() - 30 * 24 * 60 * 60 * 1000).toISOString().split('T')[0],
    dateTo: new Date().toISOString().split('T')[0],
    format: 'html',
    includeImages: true,
    includeCharts: true,
  });

  useEffect(() => {
    loadReports();
  }, []);

  async function loadReports() {
    try {
      setLoading(true);
      const { data, error } = await supabase
        .from('reports')
        .select('*')
        .order('created_at', { ascending: false });

      if (error) throw error;
      setReports(data || []);
    } catch (error: any) {
      toast.error('Error al cargar reportes: ' + error.message);
    } finally {
      setLoading(false);
    }
  }

  function validateDates(): boolean {
    const from = new Date(reportConfig.dateFrom);
    const to = new Date(reportConfig.dateTo);

    if (from > to) {
      toast.error('La fecha desde no puede ser posterior a la fecha hasta');
      return false;
    }

    if (to > new Date()) {
      toast.warning('La fecha hasta no puede ser futura');
      return false;
    }

    return true;
  }

  async function handleGenerateReport(e: React.FormEvent) {
    e.preventDefault();
    
    if (!validateDates()) return;
    if (generating) return;
    
    setGenerating(true);
    
    try {
      const { data, error } = await supabase.functions.invoke('generate-report', {
        body: {
          reportType: reportConfig.reportType,
          dateFrom: reportConfig.dateFrom,
          dateTo: reportConfig.dateTo,
          format: reportConfig.format,
        }
      });

      if (error) throw error;

      // Abrir el reporte en nueva pestaña si se generó correctamente
      if (data?.data?.fileUrl) {
        window.open(data.data.fileUrl, '_blank');
        toast.success('Reporte generado exitosamente');
      } else {
        toast.warning('Reporte generado pero no se pudo obtener la URL');
      }

      await loadReports();
      setShowConfigModal(false);
    } catch (error: any) {
      toast.error('Error al generar reporte: ' + error.message);
    } finally {
      setGenerating(false);
    }
  }

  const openConfigModal = useCallback((reportType: string) => {
    setReportConfig(prev => ({...prev, reportType}));
    setShowConfigModal(true);
  }, []);

  const columns = [
    {
      key: 'title',
      header: 'Título',
    },
    {
      key: 'report_type',
      header: 'Tipo',
      width: '150px',
      render: (report: Report) => {
        const types: Record<string, string> = {
          stock: 'Stock',
          movements: 'Movimientos',
          valuation: 'Valorización',
          inventory: 'Inventario',
        };
        return types[report.report_type] || report.report_type;
      },
    },
    {
      key: 'format',
      header: 'Formato',
      width: '100px',
      render: (report: Report) => report.format.toUpperCase(),
    },
    {
      key: 'status',
      header: 'Estado',
      width: '120px',
      render: (report: Report) => (
        <span className={`px-3 py-1 rounded-full text-xs font-medium ${
          report.status === 'completed' ? 'bg-success-500 text-white' :
          report.status === 'failed' ? 'bg-error-500 text-white' :
          'bg-warning-500 text-white'
        }`}>
          {report.status === 'completed' ? 'Completado' :
           report.status === 'failed' ? 'Fallido' : 'Pendiente'}
        </span>
      ),
    },
    {
      key: 'created_at',
      header: 'Fecha',
      width: '180px',
      render: (report: Report) => new Date(report.created_at).toLocaleString('es-ES'),
    },
    {
      key: 'actions',
      header: 'Acciones',
      width: '120px',
      render: (report: Report) => (
        <div className="flex gap-2">
          {report.file_url && (
            <>
              <a
                href={report.file_url}
                target="_blank"
                rel="noopener noreferrer"
                className="p-2 hover:bg-neutral-100 rounded transition-colors"
                title="Abrir reporte"
              >
                <ExternalLink className="w-5 h-5 text-primary-500" />
              </a>
              <a
                href={report.file_url}
                download
                className="p-2 hover:bg-neutral-100 rounded transition-colors"
                title="Descargar reporte"
              >
                <Download className="w-5 h-5 text-neutral-700" />
              </a>
            </>
          )}
        </div>
      ),
    },
  ];

  return (
    <div className="min-h-screen bg-bg-page">
      <NavigationBar />
      <toast.ToastContainer />

      <div className="container mx-auto px-8 py-16">
        <div className="flex items-center justify-between mb-8">
          <div>
            <h1 className="text-4xl font-bold text-neutral-900 mb-2">Reportes</h1>
            <p className="text-base text-neutral-700">
              Generación y descarga de reportes automáticos
            </p>
          </div>
          <Button
            variant="primary"
            icon={<Plus className="w-5 h-5" />}
            onClick={() => setShowConfigModal(true)}
          >
            Generar Reporte
          </Button>
        </div>

        {/* Tipos de Reportes */}
        <div className="grid grid-cols-1 md:grid-cols-3 gap-6 mb-12">
          <div className="bg-bg-surface rounded-lg p-8 border border-neutral-200 shadow-sm hover:shadow-md transition-shadow">
            <FileText className="w-8 h-8 text-primary-500 mb-4" />
            <h3 className="text-xl font-semibold text-neutral-900 mb-2">Reporte de Stock</h3>
            <p className="text-sm text-neutral-700 mb-4">
              Estado actual del inventario con niveles de stock
            </p>
            <Button 
              variant="secondary" 
              className="w-full"
              onClick={() => openConfigModal('stock')}
            >
              Configurar
            </Button>
          </div>

          <div className="bg-bg-surface rounded-lg p-8 border border-neutral-200 shadow-sm hover:shadow-md transition-shadow">
            <FileText className="w-8 h-8 text-success-500 mb-4" />
            <h3 className="text-xl font-semibold text-neutral-900 mb-2">Reporte de Movimientos</h3>
            <p className="text-sm text-neutral-700 mb-4">
              Historial de entradas y salidas de productos
            </p>
            <Button 
              variant="secondary" 
              className="w-full"
              onClick={() => openConfigModal('movements')}
            >
              Configurar
            </Button>
          </div>

          <div className="bg-bg-surface rounded-lg p-8 border border-neutral-200 shadow-sm hover:shadow-md transition-shadow">
            <FileText className="w-8 h-8 text-warning-500 mb-4" />
            <h3 className="text-xl font-semibold text-neutral-900 mb-2">Reporte de Valorización</h3>
            <p className="text-sm text-neutral-700 mb-4">
              Valor total del inventario por categoría
            </p>
            <Button 
              variant="secondary" 
              className="w-full"
              onClick={() => openConfigModal('valuation')}
            >
              Configurar
            </Button>
          </div>
        </div>

        {/* Tabla de Reportes Generados */}
        <div className="bg-bg-surface rounded-lg border border-neutral-200 shadow-sm">
          <div className="p-6 border-b border-neutral-200">
            <h2 className="text-xl font-semibold text-neutral-900">Reportes Generados</h2>
          </div>
          <DataTable
            columns={columns}
            data={reports}
            loading={loading}
          />
        </div>
      </div>

      {/* Modal Configuración de Reporte */}
      <Modal
        isOpen={showConfigModal}
        onClose={() => setShowConfigModal(false)}
        title="Configurar Reporte"
        size="md"
      >
        <form onSubmit={handleGenerateReport} className="space-y-6">
          <div>
            <label className="block text-sm font-medium text-neutral-700 mb-2">
              Tipo de Reporte *
            </label>
            <select
              value={reportConfig.reportType}
              onChange={(e) => setReportConfig({...reportConfig, reportType: e.target.value})}
              className="w-full px-4 py-3 rounded-lg border border-neutral-300 focus:border-primary-500 focus:ring-2 focus:ring-primary-500/20 transition-all disabled:opacity-50"
              required
              disabled={generating}
            >
              <option value="stock">Reporte de Stock</option>
              <option value="movements">Reporte de Movimientos</option>
              <option value="valuation">Reporte de Valorización</option>
              <option value="inventory">Inventario Completo</option>
            </select>
          </div>

          <div className="grid grid-cols-2 gap-4">
            <div>
              <label className="block text-sm font-medium text-neutral-700 mb-2">
                Fecha Desde *
              </label>
              <input
                type="date"
                value={reportConfig.dateFrom}
                onChange={(e) => setReportConfig({...reportConfig, dateFrom: e.target.value})}
                className="w-full px-4 py-3 rounded-lg border border-neutral-300 focus:border-primary-500 focus:ring-2 focus:ring-primary-500/20 transition-all disabled:opacity-50"
                required
                disabled={generating}
                max={reportConfig.dateTo}
              />
            </div>
            <div>
              <label className="block text-sm font-medium text-neutral-700 mb-2">
                Fecha Hasta *
              </label>
              <input
                type="date"
                value={reportConfig.dateTo}
                onChange={(e) => setReportConfig({...reportConfig, dateTo: e.target.value})}
                className="w-full px-4 py-3 rounded-lg border border-neutral-300 focus:border-primary-500 focus:ring-2 focus:ring-primary-500/20 transition-all disabled:opacity-50"
                required
                disabled={generating}
                min={reportConfig.dateFrom}
                max={new Date().toISOString().split('T')[0]}
              />
            </div>
          </div>

          <div>
            <label className="block text-sm font-medium text-neutral-700 mb-2">
              Formato *
            </label>
            <div className="grid grid-cols-3 gap-4">
              <label className={`flex items-center p-4 border rounded-lg cursor-pointer transition-all ${
                reportConfig.format === 'html' 
                  ? 'border-primary-500 bg-primary-50' 
                  : 'border-neutral-300 hover:border-primary-300'
              }`}>
                <input
                  type="radio"
                  name="format"
                  value="html"
                  checked={reportConfig.format === 'html'}
                  onChange={(e) => setReportConfig({...reportConfig, format: e.target.value})}
                  className="mr-3"
                  disabled={generating}
                />
                <span className="text-sm font-medium">HTML</span>
              </label>
              <label className={`flex items-center p-4 border rounded-lg cursor-pointer transition-all ${
                reportConfig.format === 'pdf' 
                  ? 'border-primary-500 bg-primary-50' 
                  : 'border-neutral-300 hover:border-primary-300'
              }`}>
                <input
                  type="radio"
                  name="format"
                  value="pdf"
                  checked={reportConfig.format === 'pdf'}
                  onChange={(e) => setReportConfig({...reportConfig, format: e.target.value})}
                  className="mr-3"
                  disabled={generating}
                />
                <span className="text-sm font-medium">PDF</span>
              </label>
              <label className={`flex items-center p-4 border rounded-lg cursor-pointer transition-all ${
                reportConfig.format === 'excel' 
                  ? 'border-primary-500 bg-primary-50' 
                  : 'border-neutral-300 hover:border-primary-300'
              }`}>
                <input
                  type="radio"
                  name="format"
                  value="excel"
                  checked={reportConfig.format === 'excel'}
                  onChange={(e) => setReportConfig({...reportConfig, format: e.target.value})}
                  className="mr-3"
                  disabled={generating}
                />
                <span className="text-sm font-medium">Excel</span>
              </label>
            </div>
            <p className="text-xs text-neutral-600 mt-2">
              Nota: PDF y Excel se generan en formato HTML que puede imprimirse como PDF
            </p>
          </div>

          <div className="flex justify-end gap-4 pt-4 border-t border-neutral-200">
            <Button
              type="button"
              variant="secondary"
              onClick={() => setShowConfigModal(false)}
              disabled={generating}
            >
              Cancelar
            </Button>
            <Button 
              type="submit" 
              variant="primary"
              disabled={generating}
            >
              {generating ? 'Generando...' : 'Generar Reporte'}
            </Button>
          </div>
        </form>
      </Modal>
    </div>
  );
}
