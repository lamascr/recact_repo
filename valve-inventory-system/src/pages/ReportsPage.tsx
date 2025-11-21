import { useState } from 'react';
import { supabase } from '../lib/supabase';
import { FileText, Download, Loader2 } from 'lucide-react';

export default function ReportsPage() {
  const [loading, setLoading] = useState(false);
  const [reportData, setReportData] = useState<any>(null);

  const generateReport = async (reportType: string) => {
    setLoading(true);
    setReportData(null);

    try {
      const { data, error } = await supabase.functions.invoke('valve-report-generator', {
        body: { report_type: reportType, filters: {} },
      });

      if (error) throw error;
      setReportData(data.data);
    } catch (error) {
      console.error('Error generating report:', error);
      alert('Error al generar el reporte');
    } finally {
      setLoading(false);
    }
  };

  const reportTypes = [
    {
      id: 'stock_by_valve_type',
      title: 'Stock por Tipo de Válvula',
      description: 'Resumen de inventario agrupado por categoría de válvula',
    },
    {
      id: 'compliance_report',
      title: 'Cumplimiento Normativo',
      description: 'Estado de certificaciones y normativas ANSI, ISO, API, DIN',
    },
    {
      id: 'rotation_analysis',
      title: 'Análisis de Rotación (ABC)',
      description: 'Clasificación ABC de productos según movimiento en últimos 90 días',
    },
    {
      id: 'inventory_valuation',
      title: 'Valoración de Inventario',
      description: 'Valor total del inventario por ubicación y producto',
    },
  ];

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold text-gray-900">Reportes Especializados</h1>
        <p className="text-gray-600">Generación de reportes analíticos para válvulas hidráulicas</p>
      </div>

      {/* Tipos de reportes */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
        {reportTypes.map((report) => (
          <div
            key={report.id}
            className="bg-white rounded-xl shadow-sm border border-gray-200 p-6 hover:shadow-md transition-shadow"
          >
            <div className="flex items-start justify-between mb-4">
              <FileText className="text-blue-600" size={32} />
            </div>
            <h3 className="text-lg font-semibold text-gray-900 mb-2">{report.title}</h3>
            <p className="text-sm text-gray-600 mb-4">{report.description}</p>
            <button
              onClick={() => generateReport(report.id)}
              disabled={loading}
              className="w-full inline-flex items-center justify-center gap-2 px-4 py-2 bg-blue-600 hover:bg-blue-700 text-white rounded-lg transition-colors disabled:opacity-50 disabled:cursor-not-allowed"
            >
              {loading ? (
                <>
                  <Loader2 className="animate-spin" size={18} />
                  Generando...
                </>
              ) : (
                <>
                  <Download size={18} />
                  Generar Reporte
                </>
              )}
            </button>
          </div>
        ))}
      </div>

      {/* Resultados del reporte */}
      {reportData && (
        <div className="bg-white rounded-xl shadow-sm border border-gray-200 p-6">
          <h2 className="text-xl font-semibold text-gray-900 mb-4">{reportData.report_title}</h2>
          <pre className="bg-gray-50 p-4 rounded-lg overflow-auto text-sm">
            {JSON.stringify(reportData, null, 2)}
          </pre>
          <p className="text-xs text-gray-500 mt-4">
            Generado: {new Date(reportData.generated_at).toLocaleString('es-ES')}
          </p>
        </div>
      )}
    </div>
  );
}
