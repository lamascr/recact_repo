// Edge Function: generate-advanced-report
// Generación de reportes PDF y Excel avanzados con múltiples formatos

Deno.serve(async (req) => {
  const corsHeaders = {
    'Access-Control-Allow-Origin': '*',
    'Access-Control-Allow-Headers': 'authorization, x-client-info, apikey, content-type',
    'Access-Control-Allow-Methods': 'POST, OPTIONS',
    'Access-Control-Max-Age': '86400',
  };

  if (req.method === 'OPTIONS') {
    return new Response(null, { status: 200, headers: corsHeaders });
  }

  const supabaseUrl = Deno.env.get('SUPABASE_URL') || '';
  const supabaseKey = Deno.env.get('SUPABASE_SERVICE_ROLE_KEY') || '';

  try {
    const { 
      report_type,
      format = 'pdf',
      filters = {},
      generated_by
    } = await req.json();

    if (!report_type) {
      return new Response(JSON.stringify({
        error: { code: 'INVALID_INPUT', message: 'report_type es requerido' }
      }), {
        status: 400,
        headers: { ...corsHeaders, 'Content-Type': 'application/json' }
      });
    }

    const startedAt = new Date().toISOString();

    // Obtener datos según tipo de reporte
    const reportData = await fetchReportData(supabaseUrl, supabaseKey, report_type, filters);

    // Generar reporte según formato
    let reportContent: string;
    let fileName: string;
    let mimeType: string;

    if (format === 'pdf') {
      reportContent = generatePDFReport(report_type, reportData);
      fileName = `${report_type}_${Date.now()}.pdf`;
      mimeType = 'application/pdf';
    } else if (format === 'excel' || format === 'xlsx') {
      reportContent = generateExcelReport(report_type, reportData);
      fileName = `${report_type}_${Date.now()}.xlsx`;
      mimeType = 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet';
    } else if (format === 'csv') {
      reportContent = generateCSVReport(report_type, reportData);
      fileName = `${report_type}_${Date.now()}.csv`;
      mimeType = 'text/csv';
    } else {
      reportContent = JSON.stringify(reportData, null, 2);
      fileName = `${report_type}_${Date.now()}.json`;
      mimeType = 'application/json';
    }

    const completedAt = new Date().toISOString();

    // Guardar registro del reporte
    await fetch(`${supabaseUrl}/rest/v1/generated_reports`, {
      method: 'POST',
      headers: {
        'apikey': supabaseKey,
        'Authorization': `Bearer ${supabaseKey}`,
        'Content-Type': 'application/json',
        'Prefer': 'return=minimal'
      },
      body: JSON.stringify({
        report_type,
        report_name: getReportName(report_type),
        file_format: format,
        file_path: `/reports/${fileName}`,
        file_size: reportContent.length,
        filters,
        generated_by,
        status: 'completed',
        started_at: startedAt,
        completed_at: completedAt
      })
    });

    return new Response(JSON.stringify({
      success: true,
      data: {
        report_content: reportContent,
        file_name: fileName,
        mime_type: mimeType,
        size: reportContent.length,
        generated_at: completedAt
      }
    }), {
      headers: { ...corsHeaders, 'Content-Type': 'application/json' }
    });

  } catch (error: any) {
    console.error('Error generando reporte:', error);
    return new Response(JSON.stringify({
      error: {
        code: 'REPORT_GENERATION_ERROR',
        message: error.message
      }
    }), {
      status: 500,
      headers: { ...corsHeaders, 'Content-Type': 'application/json' }
    });
  }
});

async function fetchReportData(
  supabaseUrl: string, 
  supabaseKey: string, 
  reportType: string, 
  filters: any
) {
  let query = `${supabaseUrl}/rest/v1/`;
  
  switch (reportType) {
    case 'inventory_full':
      query += 'products?select=*,categories(name,color),locations(name)';
      break;
    case 'stock_movement':
      query += 'inventory_movements?select=*,products(sku,name),users(email)&order=movement_date.desc&limit=500';
      break;
    case 'abc_analysis':
      query += 'products?select=*,categories(name)';
      break;
    case 'critical_stock':
      query += 'products?stock_current=lte.stock_minimum&select=*,categories(name),locations(name)';
      break;
    case 'valuation':
      query += 'products?select=*,categories(name),locations(name)';
      break;
    case 'rotation':
      query += 'products?select=*,categories(name)';
      break;
    default:
      query += 'products?select=*,categories(name)';
  }

  // Aplicar filtros adicionales
  if (filters.category_id) {
    query += `&category_id=eq.${filters.category_id}`;
  }
  if (filters.location_id) {
    query += `&location_id=eq.${filters.location_id}`;
  }

  const res = await fetch(query, {
    headers: {
      'apikey': supabaseKey,
      'Authorization': `Bearer ${supabaseKey}`,
    }
  });

  if (!res.ok) {
    throw new Error(`Error obteniendo datos: ${res.statusText}`);
  }

  return await res.json();
}

function generatePDFReport(reportType: string, data: any[]): string {
  // Generar contenido HTML que puede ser convertido a PDF
  const reportName = getReportName(reportType);
  const date = new Date().toLocaleString('es-ES');
  
  let html = `
    <!DOCTYPE html>
    <html>
    <head>
      <meta charset="UTF-8">
      <title>${reportName}</title>
      <style>
        body { font-family: Arial, sans-serif; margin: 40px; }
        h1 { color: #1F2937; border-bottom: 3px solid #3B82F6; padding-bottom: 10px; }
        h2 { color: #374151; margin-top: 30px; }
        table { width: 100%; border-collapse: collapse; margin-top: 20px; }
        th { background-color: #3B82F6; color: white; padding: 12px; text-align: left; }
        td { padding: 10px; border-bottom: 1px solid #E5E7EB; }
        tr:nth-child(even) { background-color: #F9FAFB; }
        .summary { background-color: #EFF6FF; padding: 20px; border-radius: 8px; margin: 20px 0; }
        .footer { margin-top: 40px; text-align: center; color: #6B7280; font-size: 12px; }
      </style>
    </head>
    <body>
      <h1>${reportName}</h1>
      <p><strong>Fecha de generación:</strong> ${date}</p>
      <div class="summary">
        <h2>Resumen</h2>
        <p><strong>Total de registros:</strong> ${data.length}</p>
      </div>
  `;

  // Generar tabla según tipo de reporte
  html += '<table><thead><tr>';
  
  if (reportType === 'inventory_full' || reportType === 'critical_stock' || reportType === 'valuation') {
    html += '<th>SKU</th><th>Nombre</th><th>Categoría</th><th>Stock</th><th>Precio</th><th>Valor Total</th>';
    html += '</tr></thead><tbody>';
    
    let totalValue = 0;
    data.forEach(item => {
      const value = (item.unit_price || 0) * (item.stock_current || 0);
      totalValue += value;
      html += `<tr>
        <td>${item.sku || '-'}</td>
        <td>${item.name || '-'}</td>
        <td>${item.categories?.name || '-'}</td>
        <td>${item.stock_current || 0}</td>
        <td>$${(item.unit_price || 0).toFixed(2)}</td>
        <td>$${value.toFixed(2)}</td>
      </tr>`;
    });
    
    html += `</tbody></table>`;
    html += `<div class="summary"><h3>Valor Total del Inventario: $${totalValue.toFixed(2)}</h3></div>`;
    
  } else if (reportType === 'stock_movement') {
    html += '<th>Fecha</th><th>Producto</th><th>Tipo</th><th>Cantidad</th><th>Usuario</th>';
    html += '</tr></thead><tbody>';
    
    data.forEach(item => {
      html += `<tr>
        <td>${new Date(item.movement_date).toLocaleDateString('es-ES')}</td>
        <td>${item.products?.name || '-'}</td>
        <td>${item.movement_type || '-'}</td>
        <td>${item.quantity || 0}</td>
        <td>${item.users?.email || '-'}</td>
      </tr>`;
    });
    
    html += `</tbody></table>`;
  }

  html += `
      <div class="footer">
        <p>Reporte generado automáticamente - Sistema de Inventario de Válvulas Hidráulicas</p>
      </div>
    </body>
    </html>
  `;

  return html;
}

function generateExcelReport(reportType: string, data: any[]): string {
  // Generar formato CSV compatible con Excel
  return generateCSVReport(reportType, data);
}

function generateCSVReport(reportType: string, data: any[]): string {
  if (data.length === 0) return '';

  let csv = '';
  
  if (reportType === 'inventory_full' || reportType === 'critical_stock' || reportType === 'valuation') {
    csv = 'SKU,Nombre,Categoría,Stock Actual,Stock Mínimo,Precio Unitario,Valor Total\n';
    
    data.forEach(item => {
      const value = (item.unit_price || 0) * (item.stock_current || 0);
      csv += `"${item.sku || ''}","${item.name || ''}","${item.categories?.name || ''}",${item.stock_current || 0},${item.stock_minimum || 0},${item.unit_price || 0},${value.toFixed(2)}\n`;
    });
    
  } else if (reportType === 'stock_movement') {
    csv = 'Fecha,Producto SKU,Producto,Tipo Movimiento,Cantidad,Usuario\n';
    
    data.forEach(item => {
      csv += `"${item.movement_date}","${item.products?.sku || ''}","${item.products?.name || ''}","${item.movement_type || ''}",${item.quantity || 0},"${item.users?.email || ''}"\n`;
    });
  }

  return csv;
}

function getReportName(reportType: string): string {
  const names: Record<string, string> = {
    'inventory_full': 'Reporte de Inventario Completo',
    'stock_movement': 'Reporte de Movimientos de Stock',
    'abc_analysis': 'Análisis ABC de Productos',
    'critical_stock': 'Reporte de Stock Crítico',
    'valuation': 'Reporte de Valorización de Inventario',
    'rotation': 'Reporte de Rotación de Productos'
  };
  
  return names[reportType] || 'Reporte de Inventario';
}
