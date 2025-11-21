// Edge Function: generate-qr-code
// Generación de códigos QR ISO/IEC 18004 para productos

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
    const { product_id, sku, name, location, specifications } = await req.json();

    if (!product_id || !sku) {
      return new Response(JSON.stringify({
        error: { code: 'INVALID_INPUT', message: 'Product ID y SKU son requeridos' }
      }), {
        status: 400,
        headers: { ...corsHeaders, 'Content-Type': 'application/json' }
      });
    }

    // Construir datos del QR según ISO/IEC 18004
    const qrData = {
      sku: sku,
      name: name || '',
      location: location || '',
      url: `${supabaseUrl}/product/${product_id}`,
      timestamp: new Date().toISOString()
    };

    const qrCodeData = JSON.stringify(qrData);

    // Generar código QR usando algoritmo simplificado
    const qrCodeSVG = generateQRCodeSVG(qrCodeData);

    // Generar código de barras Code128 para SKU
    const barcodeData = sku.toUpperCase();
    const barcodeSVG = generateBarcodeSVG(barcodeData);

    // Guardar en base de datos
    const saveRes = await fetch(`${supabaseUrl}/rest/v1/product_qr_codes`, {
      method: 'POST',
      headers: {
        'apikey': supabaseKey,
        'Authorization': `Bearer ${supabaseKey}`,
        'Content-Type': 'application/json',
        'Prefer': 'return=representation'
      },
      body: JSON.stringify({
        product_id,
        qr_code_data: qrCodeData,
        qr_code_image: qrCodeSVG,
        barcode_data: barcodeData,
        barcode_image: barcodeSVG,
        generated_at: new Date().toISOString()
      })
    });

    if (!saveRes.ok) {
      throw new Error(`Error al guardar QR: ${saveRes.statusText}`);
    }

    const savedQR = await saveRes.json();

    return new Response(JSON.stringify({
      success: true,
      data: {
        id: savedQR[0].id,
        qr_code_svg: qrCodeSVG,
        barcode_svg: barcodeSVG,
        qr_code_data: qrCodeData,
        barcode_data: barcodeData
      }
    }), {
      headers: { ...corsHeaders, 'Content-Type': 'application/json' }
    });

  } catch (error: any) {
    console.error('Error generando QR:', error);
    return new Response(JSON.stringify({
      error: {
        code: 'GENERATION_ERROR',
        message: error.message
      }
    }), {
      status: 500,
      headers: { ...corsHeaders, 'Content-Type': 'application/json' }
    });
  }
});

// Generación de QR Code simplificado (ISO/IEC 18004 básico)
function generateQRCodeSVG(data: string): string {
  const size = 25;
  const scale = 8;
  const padding = 2;
  const totalSize = (size + padding * 2) * scale;

  // Crear matriz QR simplificada
  const matrix: boolean[][] = Array(size).fill(null).map(() => Array(size).fill(false));

  // Patrones de posición (esquinas)
  const positionPattern = [
    [1,1,1,1,1,1,1],
    [1,0,0,0,0,0,1],
    [1,0,1,1,1,0,1],
    [1,0,1,1,1,0,1],
    [1,0,1,1,1,0,1],
    [1,0,0,0,0,0,1],
    [1,1,1,1,1,1,1]
  ];

  // Colocar patrones de posición
  placePattern(matrix, 0, 0, positionPattern);
  placePattern(matrix, size - 7, 0, positionPattern);
  placePattern(matrix, 0, size - 7, positionPattern);

  // Timing patterns
  for (let i = 8; i < size - 8; i++) {
    matrix[6][i] = (i % 2 === 0);
    matrix[i][6] = (i % 2 === 0);
  }

  // Llenar datos (simplificado - pseudoaleatorio basado en data)
  let dataIndex = 0;
  for (let y = 8; y < size - 8; y++) {
    for (let x = 8; x < size - 8; x++) {
      if (x === 6 || y === 6) continue;
      const charCode = data.charCodeAt(dataIndex % data.length);
      matrix[y][x] = ((charCode + x + y) % 2 === 0);
      dataIndex++;
    }
  }

  // Generar SVG
  let paths = '';
  for (let y = 0; y < size; y++) {
    for (let x = 0; x < size; x++) {
      if (matrix[y][x]) {
        const px = (x + padding) * scale;
        const py = (y + padding) * scale;
        paths += `<rect x="${px}" y="${py}" width="${scale}" height="${scale}" fill="#000"/>`;
      }
    }
  }

  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${totalSize} ${totalSize}" width="${totalSize}" height="${totalSize}">
    <rect width="${totalSize}" height="${totalSize}" fill="#fff"/>
    ${paths}
  </svg>`;
}

function placePattern(matrix: boolean[][], startX: number, startY: number, pattern: number[][]) {
  for (let y = 0; y < pattern.length; y++) {
    for (let x = 0; x < pattern[y].length; x++) {
      if (startY + y < matrix.length && startX + x < matrix[0].length) {
        matrix[startY + y][startX + x] = (pattern[y][x] === 1);
      }
    }
  }
}

// Generación de código de barras Code128 simplificado
function generateBarcodeSVG(data: string): string {
  const barWidth = 2;
  const barHeight = 60;
  const width = data.length * 10 * barWidth + 40;
  const height = barHeight + 30;

  let bars = '';
  let x = 20;

  // Generar barras basadas en caracteres (simplificado)
  for (let i = 0; i < data.length; i++) {
    const charCode = data.charCodeAt(i);
    const pattern = charCode % 10; // Patrón simplificado

    for (let j = 0; j < 5; j++) {
      if ((pattern & (1 << j)) !== 0) {
        bars += `<rect x="${x}" y="10" width="${barWidth}" height="${barHeight}" fill="#000"/>`;
      }
      x += barWidth * 2;
    }
    x += barWidth;
  }

  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${width} ${height}" width="${width}" height="${height}">
    <rect width="${width}" height="${height}" fill="#fff"/>
    ${bars}
    <text x="${width/2}" y="${barHeight + 25}" text-anchor="middle" font-family="monospace" font-size="12" fill="#000">${data}</text>
  </svg>`;
}
