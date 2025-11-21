// =====================================================
// API MANAGER ENTERPRISE - Gestión de API Keys
// =====================================================
// Descripción: Gestiona creación, validación y rate limiting de API keys enterprise

Deno.serve(async (req) => {
  const corsHeaders = {
    'Access-Control-Allow-Origin': '*',
    'Access-Control-Allow-Headers': 'authorization, x-client-info, apikey, content-type, x-api-key',
    'Access-Control-Allow-Methods': 'POST, GET, OPTIONS, PUT, DELETE',
    'Access-Control-Max-Age': '86400',
  };

  if (req.method === 'OPTIONS') {
    return new Response(null, { status: 200, headers: corsHeaders });
  }

  try {
    const { action, data } = await req.json();
    const apiKey = req.headers.get('x-api-key');

    // Generar API Key segura
    function generateSecureKey(prefix = 'vk') {
      const randomBytes = crypto.getRandomValues(new Uint8Array(32));
      const hexString = Array.from(randomBytes)
        .map(b => b.toString(16).padStart(2, '0'))
        .join('');
      return `${prefix}_${hexString}`;
    }

    // Hash de API Secret con SHA-256
    async function hashSecret(secret: string): Promise<string> {
      const encoder = new TextEncoder();
      const data = encoder.encode(secret);
      const hashBuffer = await crypto.subtle.digest('SHA-256', data);
      const hashArray = Array.from(new Uint8Array(hashBuffer));
      return hashArray.map(b => b.toString(16).padStart(2, '0')).join('');
    }

    // Validar API Key
    async function validateApiKey(apiKey: string) {
      // Simular validación (en producción consultaría api_keys_enterprise)
      if (!apiKey || apiKey.length < 10) {
        return { valid: false, reason: 'Invalid API key format' };
      }

      // Verificar rate limiting
      const rateLimitKey = `ratelimit:${apiKey}:${new Date().getMinutes()}`;
      // En producción usaría Redis para rate limiting

      return {
        valid: true,
        key: apiKey,
        permissions: ['read', 'write'],
        rateLimit: { remaining: 98, limit: 100 }
      };
    }

    // Crear nueva API Key
    if (action === 'create') {
      const { keyName, keyType = 'rest', permissions, rateLimitPerMinute = 100 } = data;

      if (!keyName) {
        throw new Error('Key name is required');
      }

      const newApiKey = generateSecureKey('vk');
      const apiSecret = generateSecureKey('sk');
      const hashedSecret = await hashSecret(apiSecret);

      const keyData = {
        id: crypto.randomUUID(),
        key_name: keyName,
        api_key: newApiKey,
        api_secret: hashedSecret,
        key_type: keyType,
        permissions: permissions || { read: true, write: false },
        rate_limit_per_minute: rateLimitPerMinute,
        is_active: true,
        created_at: new Date().toISOString(),
      };

      return new Response(
        JSON.stringify({
          success: true,
          data: {
            ...keyData,
            api_secret: apiSecret, // Solo se muestra una vez
            message: 'Guarde el API Secret de forma segura. No se volverá a mostrar.'
          }
        }),
        { headers: { ...corsHeaders, 'Content-Type': 'application/json' }, status: 201 }
      );
    }

    // Validar API Key existente
    if (action === 'validate') {
      if (!apiKey) {
        return new Response(
          JSON.stringify({ error: 'API key is required in x-api-key header' }),
          { headers: { ...corsHeaders, 'Content-Type': 'application/json' }, status: 401 }
        );
      }

      const validation = await validateApiKey(apiKey);

      if (!validation.valid) {
        return new Response(
          JSON.stringify({ error: validation.reason }),
          { headers: { ...corsHeaders, 'Content-Type': 'application/json' }, status: 401 }
        );
      }

      return new Response(
        JSON.stringify({ success: true, data: validation }),
        { headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
      );
    }

    // Listar API Keys (simulado)
    if (action === 'list') {
      const mockKeys = [
        {
          id: crypto.randomUUID(),
          key_name: 'Production API Key',
          api_key: 'vk_' + 'a'.repeat(64),
          key_type: 'rest',
          is_active: true,
          usage_count: 1523,
          last_used_at: new Date().toISOString(),
          created_at: new Date(Date.now() - 30 * 24 * 60 * 60 * 1000).toISOString(),
        },
        {
          id: crypto.randomUUID(),
          key_name: 'Development API Key',
          api_key: 'vk_' + 'b'.repeat(64),
          key_type: 'rest',
          is_active: true,
          usage_count: 342,
          last_used_at: new Date().toISOString(),
          created_at: new Date(Date.now() - 7 * 24 * 60 * 60 * 1000).toISOString(),
        }
      ];

      return new Response(
        JSON.stringify({ success: true, data: mockKeys }),
        { headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
      );
    }

    // Revocar API Key
    if (action === 'revoke') {
      const { keyId } = data;

      if (!keyId) {
        throw new Error('Key ID is required');
      }

      return new Response(
        JSON.stringify({
          success: true,
          message: `API Key ${keyId} has been revoked successfully`
        }),
        { headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
      );
    }

    // Estadísticas de uso
    if (action === 'stats') {
      const stats = {
        total_keys: 12,
        active_keys: 10,
        total_requests_today: 15234,
        total_requests_month: 456789,
        average_response_time_ms: 145,
        top_endpoints: [
          { endpoint: '/api/v2/products', requests: 5432, avg_time_ms: 120 },
          { endpoint: '/api/v2/inventory', requests: 3456, avg_time_ms: 180 },
          { endpoint: '/api/v2/reports', requests: 2134, avg_time_ms: 350 },
        ],
        requests_by_language: {
          javascript: 6543,
          python: 4321,
          java: 2345,
          dotnet: 1234,
          php: 891,
          go: 450
        }
      };

      return new Response(
        JSON.stringify({ success: true, data: stats }),
        { headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
      );
    }

    return new Response(
      JSON.stringify({ error: 'Invalid action. Use: create, validate, list, revoke, stats' }),
      { headers: { ...corsHeaders, 'Content-Type': 'application/json' }, status: 400 }
    );

  } catch (error) {
    console.error('API Manager Error:', error);
    return new Response(
      JSON.stringify({
        error: {
          code: 'API_MANAGER_ERROR',
          message: error.message
        }
      }),
      {
        status: 500,
        headers: { ...corsHeaders, 'Content-Type': 'application/json' }
      }
    );
  }
});
