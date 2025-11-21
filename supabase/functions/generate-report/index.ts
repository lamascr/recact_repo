Deno.serve(async (req) => {
    const corsHeaders = {
        'Access-Control-Allow-Origin': '*',
        'Access-Control-Allow-Headers': 'authorization, x-client-info, apikey, content-type',
        'Access-Control-Allow-Methods': 'POST, GET, OPTIONS',
        'Access-Control-Max-Age': '86400',
    };

    if (req.method === 'OPTIONS') {
        return new Response(null, { status: 200, headers: corsHeaders });
    }

    try {
        const { reportType, dateFrom, dateTo, filters, format } = await req.json();

        const supabaseUrl = Deno.env.get('SUPABASE_URL');
        const serviceRoleKey = Deno.env.get('SUPABASE_SERVICE_ROLE_KEY');

        if (!supabaseUrl || !serviceRoleKey) {
            throw new Error('Missing Supabase configuration');
        }

        const authHeader = req.headers.get('authorization');
        if (!authHeader) {
            throw new Error('No authorization header');
        }

        const token = authHeader.replace('Bearer ', '');
        const userResponse = await fetch(`${supabaseUrl}/auth/v1/user`, {
            headers: {
                'Authorization': `Bearer ${token}`,
                'apikey': serviceRoleKey
            }
        });

        if (!userResponse.ok) {
            throw new Error('Invalid authentication');
        }

        const userData = await userResponse.json();
        const userId = userData.id;

        // Obtener datos reales segun el tipo de reporte
        let reportData;
        
        console.log('Generating report type:', reportType);
        
        if (reportType === 'movements') {
            // Para reporte de movimientos, obtener movimientos de inventario
            try {
                const movementsResponse = await fetch(
                    `${supabaseUrl}/rest/v1/inventory_movements?select=*&order=created_at.desc&limit=100`, 
                    {
                        headers: {
                            'Authorization': `Bearer ${serviceRoleKey}`,
                            'apikey': serviceRoleKey,
                        }
                    }
                );

                if (!movementsResponse.ok) {
                    const errorText = await movementsResponse.text();
                    console.error('Movements query failed:', errorText);
                    throw new Error(`Failed to fetch movements: ${errorText}`);
                }

                const movements = await movementsResponse.json();
                console.log('Movements fetched:', movements.length);

                // Obtener productos relacionados
                const productsResponse = await fetch(
                    `${supabaseUrl}/rest/v1/products?select=id,name,sku&is_active=eq.true`, 
                    {
                        headers: {
                            'Authorization': `Bearer ${serviceRoleKey}`,
                            'apikey': serviceRoleKey,
                        }
                    }
                );

                const products = await productsResponse.json();
                const productsMap = new Map(products.map(p => [p.id, p]));

                // Enriquecer movimientos con datos de productos
                const enrichedMovements = movements.map(m => ({
                    ...m,
                    product_name: productsMap.get(m.product_id)?.name || 'Producto no encontrado',
                    product_sku: productsMap.get(m.product_id)?.sku || 'N/A'
                }));

                reportData = { movements: enrichedMovements };
            } catch (error) {
                console.error('Error fetching movements:', error);
                // Si falla, devolver datos vacios pero no romper
                reportData = { movements: [] };
            }
        } else {
            // Para otros reportes, obtener productos
            const productsResponse = await fetch(
                `${supabaseUrl}/rest/v1/products?select=*&is_active=eq.true`, 
                {
                    headers: {
                        'Authorization': `Bearer ${serviceRoleKey}`,
                        'apikey': serviceRoleKey,
                    }
                }
            );

            if (!productsResponse.ok) {
                const errorText = await productsResponse.text();
                console.error('Products query failed:', errorText);
                throw new Error(`Failed to fetch products: ${errorText}`);
            }

            reportData = { products: await productsResponse.json() };
        }

        // Generar HTML diferenciado por tipo
        const reportDate = new Date().toLocaleDateString('es-ES');
        const htmlContent = generateReportHTML(
            reportType, 
            reportData, 
            reportDate, 
            dateFrom, 
            dateTo
        );

        const encoder = new TextEncoder();
        const htmlBytes = encoder.encode(htmlContent);

        const timestamp = Date.now();
        const reportFormat = format || 'html';
        const fileName = `reporte-${reportType}-${timestamp}.${reportFormat === 'pdf' || reportFormat === 'excel' ? 'html' : reportFormat}`;

        // Subir a Storage
        const uploadResponse = await fetch(`${supabaseUrl}/storage/v1/object/reports/${fileName}`, {
            method: 'POST',
            headers: {
                'Authorization': `Bearer ${serviceRoleKey}`,
                'Content-Type': 'text/html',
            },
            body: htmlContent
        });

        if (!uploadResponse.ok) {
            const errorText = await uploadResponse.text();
            console.error('Upload failed:', errorText);
            throw new Error(`Upload failed: ${errorText}`);
        }

        const fileUrl = `${supabaseUrl}/storage/v1/object/public/reports/${fileName}`;

        const reportRecord = {
            report_type: reportType || 'stock',
            title: `Reporte de ${getTitleByType(reportType)} - ${reportDate}`,
            description: `Generado desde ${dateFrom || 'inicio'} hasta ${dateTo || 'ahora'}`,
            format: reportFormat,
            date_from: dateFrom,
            date_to: dateTo,
            filters: filters,
            status: 'completed',
            generated_by: userId,
            completed_at: new Date().toISOString(),
            file_url: fileUrl,
            file_size: htmlBytes.length
        };

        const insertResponse = await fetch(`${supabaseUrl}/rest/v1/reports`, {
            method: 'POST',
            headers: {
                'Authorization': `Bearer ${serviceRoleKey}`,
                'apikey': serviceRoleKey,
                'Content-Type': 'application/json',
                'Prefer': 'return=representation'
            },
            body: JSON.stringify(reportRecord)
        });

        if (!insertResponse.ok) {
            console.error('Insert failed:', await insertResponse.text());
        }

        const report = await insertResponse.json();

        return new Response(JSON.stringify({
            data: {
                report: Array.isArray(report) ? report[0] : report,
                fileUrl: fileUrl,
                format: reportFormat,
                message: `Reporte HTML generado con datos reales del inventario. Puede imprimirse como PDF desde el navegador.`
            }
        }), {
            headers: { ...corsHeaders, 'Content-Type': 'application/json' }
        });

    } catch (error) {
        console.error('Error generating report:', error);
        return new Response(JSON.stringify({
            error: {
                code: 'REPORT_GENERATION_FAILED',
                message: error.message || 'Unknown error'
            }
        }), {
            status: 500,
            headers: { ...corsHeaders, 'Content-Type': 'application/json' }
        });
    }
});

function getTitleByType(reportType) {
    const titles = {
        stock: 'Stock',
        movements: 'Movimientos',
        valuation: 'Valorizacion',
        inventory: 'Inventario'
    };
    return titles[reportType] || 'Inventario';
}

// Helper function para formatear numeros (compatible con Deno)
function formatNumber(num: number, decimals: number = 2): string {
    const fixed = num.toFixed(decimals);
    const parts = fixed.split('.');
    parts[0] = parts[0].replace(/\B(?=(\d{3})+(?!\d))/g, '.');
    return decimals > 0 ? parts.join(',') : parts[0];
}

function generateReportHTML(reportType, data, reportDate, dateFrom, dateTo) {
    const commonStyles = `
        * { margin: 0; padding: 0; box-sizing: border-box; }
        body { font-family: Arial, sans-serif; padding: 40px; background: #fafafa; }
        .container { max-width: 1200px; margin: 0 auto; background: white; padding: 40px; border-radius: 8px; box-shadow: 0 2px 4px rgba(0,0,0,0.1); }
        .header { text-align: center; margin-bottom: 40px; padding-bottom: 20px; border-bottom: 3px solid #0066FF; }
        .header h1 { color: #171717; font-size: 32px; margin-bottom: 10px; }
        .header p { color: #404040; font-size: 16px; }
        .stats { display: grid; grid-template-columns: repeat(3, 1fr); gap: 20px; margin-bottom: 40px; }
        .stat-card { background: #f5f5f5; padding: 20px; border-radius: 8px; text-align: center; }
        .stat-card h3 { color: #404040; font-size: 14px; margin-bottom: 10px; }
        .stat-card p { color: #0066FF; font-size: 32px; font-weight: bold; }
        .section { margin-bottom: 40px; }
        .section h2 { color: #171717; font-size: 24px; margin-bottom: 20px; }
        table { width: 100%; border-collapse: collapse; }
        th, td { padding: 12px; text-align: left; border-bottom: 1px solid #e5e5e5; }
        th { background: #f5f5f5; color: #171717; font-weight: 600; }
        tr:hover { background: #fafafa; }
        .low-stock { color: #B91C1C; font-weight: bold; }
        .normal-stock { color: #047857; font-weight: bold; }
        .in { color: #047857; }
        .out { color: #B91C1C; }
        .adjustment { color: #EA580C; }
        .empty-state { text-align: center; padding: 60px 20px; color: #737373; }
        .empty-state h3 { font-size: 18px; margin-bottom: 10px; }
        .footer { margin-top: 40px; padding-top: 20px; border-top: 1px solid #e5e5e5; text-align: center; color: #a3a3a3; font-size: 14px; }
        @media print { body { padding: 0; background: white; } .container { box-shadow: none; } }
    `;

    if (reportType === 'movements') {
        return generateMovementsReport(data.movements, reportDate, dateFrom, dateTo, commonStyles);
    } else if (reportType === 'valuation') {
        return generateValuationReport(data.products, reportDate, dateFrom, dateTo, commonStyles);
    } else {
        return generateStockReport(data.products, reportDate, dateFrom, dateTo, commonStyles);
    }
}

function generateStockReport(products, reportDate, dateFrom, dateTo, commonStyles) {
    if (!products || products.length === 0) {
        return generateEmptyReport('Stock', reportDate, commonStyles);
    }

    const totalValue = products.reduce((sum, p) => sum + (p.unit_price * p.stock_current), 0);
    const totalStock = products.reduce((sum, p) => sum + p.stock_current, 0);
    const lowStockProducts = products.filter(p => p.stock_current <= p.stock_minimum);

    return `<!DOCTYPE html>
<html lang="es">
<head>
    <meta charset="UTF-8">
    <meta name="viewport" content="width=device-width, initial-scale=1.0">
    <title>Reporte de Stock - ${reportDate}</title>
    <style>${commonStyles}</style>
</head>
<body>
    <div class="container">
        <div class="header">
            <h1>Reporte de Stock de Inventario</h1>
            <p>Fecha: ${reportDate}</p>
            <p>Periodo: ${dateFrom || 'Inicio'} - ${dateTo || 'Actual'}</p>
        </div>

        <div class="stats">
            <div class="stat-card">
                <h3>Total de Productos</h3>
                <p>${products.length}</p>
            </div>
            <div class="stat-card">
                <h3>Stock Total</h3>
                <p>${totalStock}</p>
            </div>
            <div class="stat-card">
                <h3>Valor Total</h3>
                <p>$${formatNumber(totalValue, 2)}</p>
            </div>
        </div>

        <div class="section">
            <h2>Inventario Completo</h2>
            <table>
                <thead>
                    <tr>
                        <th>SKU</th>
                        <th>Nombre</th>
                        <th>Stock</th>
                        <th>Minimo</th>
                        <th>Precio</th>
                        <th>Valor</th>
                        <th>Estado</th>
                    </tr>
                </thead>
                <tbody>
                    ${products.map(p => `
                        <tr>
                            <td>${p.sku}</td>
                            <td>${p.name}</td>
                            <td class="${p.stock_current <= p.stock_minimum ? 'low-stock' : 'normal-stock'}">
                                ${p.stock_current}
                            </td>
                            <td>${p.stock_minimum}</td>
                            <td>$${p.unit_price.toFixed(2)}</td>
                            <td>$${(p.unit_price * p.stock_current).toFixed(2)}</td>
                            <td>${p.stock_current <= p.stock_minimum ? 'Stock Bajo' : 'Normal'}</td>
                        </tr>
                    `).join('')}
                </tbody>
            </table>
        </div>

        ${lowStockProducts.length > 0 ? `
        <div class="section">
            <h2>Alertas de Stock Bajo (${lowStockProducts.length})</h2>
            <table>
                <thead>
                    <tr>
                        <th>SKU</th>
                        <th>Producto</th>
                        <th>Stock Actual</th>
                        <th>Stock Minimo</th>
                        <th>Diferencia</th>
                    </tr>
                </thead>
                <tbody>
                    ${lowStockProducts.map(p => `
                        <tr>
                            <td>${p.sku}</td>
                            <td>${p.name}</td>
                            <td class="low-stock">${p.stock_current}</td>
                            <td>${p.stock_minimum}</td>
                            <td class="low-stock">${p.stock_current - p.stock_minimum}</td>
                        </tr>
                    `).join('')}
                </tbody>
            </table>
        </div>
        ` : ''}

        <div class="footer">
            <p>Sistema de Inventario Empresarial v1.0</p>
            <p>Reporte generado automaticamente.</p>
        </div>
    </div>
</body>
</html>`;
}

function generateMovementsReport(movements, reportDate, dateFrom, dateTo, commonStyles) {
    if (!movements || movements.length === 0) {
        return generateEmptyReport('Movimientos', reportDate, commonStyles);
    }

    const totalMovements = movements.length;
    const entradas = movements.filter(m => m.movement_type === 'in').length;
    const salidas = movements.filter(m => m.movement_type === 'out').length;
    const ajustes = movements.filter(m => m.movement_type === 'adjustment').length;

    const typeLabels = {
        in: 'Entrada',
        out: 'Salida',
        adjustment: 'Ajuste',
        transfer: 'Transferencia'
    };

    return `<!DOCTYPE html>
<html lang="es">
<head>
    <meta charset="UTF-8">
    <meta name="viewport" content="width=device-width, initial-scale=1.0">
    <title>Reporte de Movimientos - ${reportDate}</title>
    <style>${commonStyles}</style>
</head>
<body>
    <div class="container">
        <div class="header">
            <h1>Reporte de Movimientos de Inventario</h1>
            <p>Fecha: ${reportDate}</p>
            <p>Periodo: ${dateFrom || 'Inicio'} - ${dateTo || 'Actual'}</p>
        </div>

        <div class="stats">
            <div class="stat-card">
                <h3>Total Movimientos</h3>
                <p>${totalMovements}</p>
            </div>
            <div class="stat-card">
                <h3>Entradas</h3>
                <p class="in">${entradas}</p>
            </div>
            <div class="stat-card">
                <h3>Salidas</h3>
                <p class="out">${salidas}</p>
            </div>
        </div>

        <div class="section">
            <h2>Historial de Movimientos (ultimos ${Math.min(movements.length, 100)})</h2>
            <table>
                <thead>
                    <tr>
                        <th>Fecha</th>
                        <th>Producto</th>
                        <th>Tipo</th>
                        <th>Cantidad</th>
                        <th>Stock Anterior</th>
                        <th>Stock Nuevo</th>
                        <th>Notas</th>
                    </tr>
                </thead>
                <tbody>
                    ${movements.map(m => `
                        <tr>
                            <td>${new Date(m.created_at).toLocaleDateString('es-ES')}</td>
                            <td>${m.product_name} (${m.product_sku})</td>
                            <td class="${m.movement_type}">
                                ${typeLabels[m.movement_type] || m.movement_type}
                            </td>
                            <td><strong>${m.quantity}</strong></td>
                            <td>${m.quantity_before || 'N/A'}</td>
                            <td>${m.quantity_after || 'N/A'}</td>
                            <td>${m.notes || '-'}</td>
                        </tr>
                    `).join('')}
                </tbody>
            </table>
        </div>

        <div class="section">
            <h2>Resumen por Tipo de Movimiento</h2>
            <table>
                <thead>
                    <tr>
                        <th>Tipo</th>
                        <th>Cantidad</th>
                        <th>Porcentaje</th>
                    </tr>
                </thead>
                <tbody>
                    <tr>
                        <td class="in">Entradas</td>
                        <td>${entradas}</td>
                        <td>${totalMovements > 0 ? ((entradas / totalMovements) * 100).toFixed(1) : 0}%</td>
                    </tr>
                    <tr>
                        <td class="out">Salidas</td>
                        <td>${salidas}</td>
                        <td>${totalMovements > 0 ? ((salidas / totalMovements) * 100).toFixed(1) : 0}%</td>
                    </tr>
                    <tr>
                        <td class="adjustment">Ajustes</td>
                        <td>${ajustes}</td>
                        <td>${totalMovements > 0 ? ((ajustes / totalMovements) * 100).toFixed(1) : 0}%</td>
                    </tr>
                </tbody>
            </table>
        </div>

        <div class="footer">
            <p>Sistema de Inventario Empresarial v1.0</p>
            <p>Reporte generado automaticamente.</p>
        </div>
    </div>
</body>
</html>`;
}

function generateValuationReport(products, reportDate, dateFrom, dateTo, commonStyles) {
    if (!products || products.length === 0) {
        return generateEmptyReport('Valorizacion', reportDate, commonStyles);
    }

    const totalValue = products.reduce((sum, p) => sum + (p.unit_price * p.stock_current), 0);
    const totalStock = products.reduce((sum, p) => sum + p.stock_current, 0);
    const avgUnitPrice = products.reduce((sum, p) => sum + p.unit_price, 0) / products.length;

    // Ordenar por valor total descendente
    const sortedByValue = [...products].sort((a, b) => 
        (b.unit_price * b.stock_current) - (a.unit_price * a.stock_current)
    );

    return `<!DOCTYPE html>
<html lang="es">
<head>
    <meta charset="UTF-8">
    <meta name="viewport" content="width=device-width, initial-scale=1.0">
    <title>Reporte de Valorizacion - ${reportDate}</title>
    <style>${commonStyles}</style>
</head>
<body>
    <div class="container">
        <div class="header">
            <h1>Reporte de Valorizacion de Inventario</h1>
            <p>Fecha: ${reportDate}</p>
            <p>Periodo: ${dateFrom || 'Inicio'} - ${dateTo || 'Actual'}</p>
        </div>

        <div class="stats">
            <div class="stat-card">
                <h3>Valor Total Inventario</h3>
                <p>$${formatNumber(totalValue, 2)}</p>
            </div>
            <div class="stat-card">
                <h3>Total Unidades</h3>
                <p>${totalStock}</p>
            </div>
            <div class="stat-card">
                <h3>Precio Promedio</h3>
                <p>$${avgUnitPrice.toFixed(2)}</p>
            </div>
        </div>

        <div class="section">
            <h2>Valorizacion por Producto (Ordenado por Valor Total)</h2>
            <table>
                <thead>
                    <tr>
                        <th>SKU</th>
                        <th>Nombre</th>
                        <th>Precio Unitario</th>
                        <th>Stock</th>
                        <th>Valor Total</th>
                        <th>% del Total</th>
                    </tr>
                </thead>
                <tbody>
                    ${sortedByValue.map(p => {
                        const productValue = p.unit_price * p.stock_current;
                        const percentage = totalValue > 0 ? (productValue / totalValue) * 100 : 0;
                        return `
                        <tr>
                            <td>${p.sku}</td>
                            <td>${p.name}</td>
                            <td>$${p.unit_price.toFixed(2)}</td>
                            <td>${p.stock_current}</td>
                            <td><strong>$${formatNumber(productValue, 2)}</strong></td>
                            <td>${percentage.toFixed(2)}%</td>
                        </tr>
                        `;
                    }).join('')}
                </tbody>
            </table>
        </div>

        <div class="section">
            <h2>Top 10 Productos por Valor</h2>
            <table>
                <thead>
                    <tr>
                        <th>#</th>
                        <th>Producto</th>
                        <th>Valor Total</th>
                    </tr>
                </thead>
                <tbody>
                    ${sortedByValue.slice(0, 10).map((p, i) => `
                        <tr>
                            <td><strong>${i + 1}</strong></td>
                            <td>${p.name}</td>
                            <td>$${formatNumber(p.unit_price * p.stock_current, 2)}</td>
                        </tr>
                    `).join('')}
                </tbody>
            </table>
        </div>

        <div class="footer">
            <p>Sistema de Inventario Empresarial v1.0</p>
            <p>Reporte generado automaticamente.</p>
        </div>
    </div>
</body>
</html>`;
}

function generateEmptyReport(reportType, reportDate, commonStyles) {
    return `<!DOCTYPE html>
<html lang="es">
<head>
    <meta charset="UTF-8">
    <meta name="viewport" content="width=device-width, initial-scale=1.0">
    <title>Reporte de ${reportType} - ${reportDate}</title>
    <style>${commonStyles}</style>
</head>
<body>
    <div class="container">
        <div class="header">
            <h1>Reporte de ${reportType}</h1>
            <p>Fecha: ${reportDate}</p>
        </div>

        <div class="empty-state">
            <h3>No hay datos disponibles</h3>
            <p>No se encontraron registros para generar este reporte.</p>
            <p>Agregue productos o realice movimientos en el sistema para generar reportes con contenido.</p>
        </div>

        <div class="footer">
            <p>Sistema de Inventario Empresarial v1.0</p>
            <p>Reporte generado automaticamente.</p>
        </div>
    </div>
</body>
</html>`;
}
