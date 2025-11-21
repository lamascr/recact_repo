// Edge Function: valve-report-generator
// Genera reportes especializados para válvulas hidráulicas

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
    const { report_type, filters } = await req.json();
    
    const supabaseUrl = Deno.env.get('SUPABASE_URL') || '';
    const supabaseKey = Deno.env.get('SUPABASE_SERVICE_ROLE_KEY') || '';

    let reportData: any = {};
    let reportTitle = '';

    switch (report_type) {
      case 'stock_by_valve_type':
        reportTitle = 'Reporte de Stock por Tipo de Válvula';
        
        // Obtener categorías
        const categoriesRes = await fetch(`${supabaseUrl}/rest/v1/valve_categories?select=id,name,code`, {
          headers: {
            'apikey': supabaseKey,
            'Authorization': `Bearer ${supabaseKey}`,
          },
        });
        const categories = await categoriesRes.json();

        // Obtener stock por categoría
        const categoryData = await Promise.all(
          categories.map(async (cat: any) => {
            const stockRes = await fetch(
              `${supabaseUrl}/rest/v1/inventory_stock?select=quantity,total_value,valve_products!inner(category_id)&valve_products.category_id=eq.${cat.id}`,
              {
                headers: {
                  'apikey': supabaseKey,
                  'Authorization': `Bearer ${supabaseKey}`,
                },
              }
            );
            const stock = await stockRes.json();
            const totalQty = stock.reduce((sum: number, s: any) => sum + Number(s.quantity || 0), 0);
            const totalVal = stock.reduce((sum: number, s: any) => sum + Number(s.total_value || 0), 0);

            return {
              category: cat.name,
              code: cat.code,
              quantity: Math.round(totalQty),
              value: Math.round(totalVal * 100) / 100,
              items: stock.length,
            };
          })
        );

        reportData = { categories: categoryData };
        break;

      case 'compliance_report':
        reportTitle = 'Reporte de Cumplimiento Normativo';
        
        // Obtener especificaciones con productos
        const specsRes = await fetch(
          `${supabaseUrl}/rest/v1/valve_specifications?select=*,valve_products(name,sku,category_id)`,
          {
            headers: {
              'apikey': supabaseKey,
              'Authorization': `Bearer ${supabaseKey}`,
            },
          }
        );
        const specs = await specsRes.json();

        const complianceStats = {
          total_products: specs.length,
          ansi_compliant: specs.filter((s: any) => s.standard_ansi).length,
          iso_compliant: specs.filter((s: any) => s.standard_iso).length,
          api_compliant: specs.filter((s: any) => s.standard_api).length,
          din_compliant: specs.filter((s: any) => s.standard_din).length,
          iso9001_certified: specs.filter((s: any) => s.certification_iso9001).length,
          ce_certified: specs.filter((s: any) => s.certification_ce).length,
          api_certified: specs.filter((s: any) => s.certification_api).length,
          fire_safe: specs.filter((s: any) => s.fire_safe_api607).length,
        };

        reportData = { compliance: complianceStats, details: specs };
        break;

      case 'rotation_analysis':
        reportTitle = 'Análisis de Rotación de Inventario (ABC)';
        
        // Obtener movimientos de los últimos 90 días
        const ninetyDaysAgo = new Date();
        ninetyDaysAgo.setDate(ninetyDaysAgo.getDate() - 90);

        const movementsRes = await fetch(
          `${supabaseUrl}/rest/v1/inventory_movements?movement_date=gte.${ninetyDaysAgo.toISOString()}&select=product_id,quantity,movement_type`,
          {
            headers: {
              'apikey': supabaseKey,
              'Authorization': `Bearer ${supabaseKey}`,
            },
          }
        );
        const movements = await movementsRes.json();

        // Agrupar por producto
        const productMovements: any = {};
        movements.forEach((m: any) => {
          if (!productMovements[m.product_id]) {
            productMovements[m.product_id] = { in: 0, out: 0 };
          }
          if (m.movement_type === 'entrada' || m.movement_type === 'compra') {
            productMovements[m.product_id].in += Math.abs(Number(m.quantity || 0));
          } else if (m.movement_type === 'salida' || m.movement_type === 'venta') {
            productMovements[m.product_id].out += Math.abs(Number(m.quantity || 0));
          }
        });

        // Obtener detalles de productos
        const productsRes = await fetch(`${supabaseUrl}/rest/v1/valve_products?select=id,name,sku`, {
          headers: {
            'apikey': supabaseKey,
            'Authorization': `Bearer ${supabaseKey}`,
          },
        });
        const products = await productsRes.json();

        const rotationData = products
          .map((p: any) => ({
            product: p.name,
            sku: p.sku,
            inbound: productMovements[p.id]?.in || 0,
            outbound: productMovements[p.id]?.out || 0,
            rotation: productMovements[p.id]?.out || 0,
          }))
          .sort((a: any, b: any) => b.rotation - a.rotation);

        // Clasificación ABC
        const totalRotation = rotationData.reduce((sum: number, item: any) => sum + item.rotation, 0);
        let accumulated = 0;
        const classified = rotationData.map((item: any) => {
          accumulated += item.rotation;
          const percentage = totalRotation > 0 ? (accumulated / totalRotation) * 100 : 0;
          let classification = 'C';
          if (percentage <= 80) classification = 'A';
          else if (percentage <= 95) classification = 'B';

          return { ...item, classification };
        });

        reportData = { rotation: classified, period_days: 90 };
        break;

      case 'inventory_valuation':
        reportTitle = 'Valoración de Inventario';
        
        // Obtener stock completo con productos
        const valuationRes = await fetch(
          `${supabaseUrl}/rest/v1/inventory_stock?select=*,valve_products(name,sku),stock_locations(name,code)`,
          {
            headers: {
              'apikey': supabaseKey,
              'Authorization': `Bearer ${supabaseKey}`,
            },
          }
        );
        const valuationData = await valuationRes.json();

        const totalValue = valuationData.reduce((sum: number, s: any) => sum + Number(s.total_value || 0), 0);
        const totalQuantity = valuationData.reduce((sum: number, s: any) => sum + Number(s.quantity || 0), 0);

        reportData = {
          total_value: Math.round(totalValue * 100) / 100,
          total_quantity: Math.round(totalQuantity),
          items: valuationData.length,
          details: valuationData.map((v: any) => ({
            product: v.valve_products?.name,
            sku: v.valve_products?.sku,
            location: v.stock_locations?.name,
            quantity: v.quantity,
            unit_cost: v.unit_cost,
            total_value: v.total_value,
          })),
        };
        break;

      default:
        return new Response(JSON.stringify({
          error: {
            code: 'INVALID_REPORT_TYPE',
            message: 'Tipo de reporte no válido',
          },
        }), {
          status: 400,
          headers: { ...corsHeaders, 'Content-Type': 'application/json' },
        });
    }

    return new Response(JSON.stringify({
      success: true,
      data: {
        report_title: reportTitle,
        report_type,
        generated_at: new Date().toISOString(),
        ...reportData,
      },
    }), {
      headers: { ...corsHeaders, 'Content-Type': 'application/json' },
      status: 200,
    });

  } catch (error: any) {
    return new Response(JSON.stringify({
      error: {
        code: 'REPORT_GENERATION_ERROR',
        message: error.message,
      },
    }), {
      status: 500,
      headers: { ...corsHeaders, 'Content-Type': 'application/json' },
    });
  }
});
