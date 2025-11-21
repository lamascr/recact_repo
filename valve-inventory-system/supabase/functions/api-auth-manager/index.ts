// API Auth Manager Edge Function - Gestión avanzada de autenticación OAuth 2.0 + JWT
import { serve } from "https://deno.land/std@0.168.0/http/server.ts";

const corsHeaders = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Headers': 'authorization, x-client-info, apikey, content-type, x-oauth-client-id',
  'Access-Control-Allow-Methods': 'POST, GET, OPTIONS, PUT, DELETE',
  'Access-Control-Max-Age': '86400',
};

serve(async (req) => {
  if (req.method === 'OPTIONS') {
    return new Response(null, { status: 200, headers: corsHeaders });
  }

  try {
    const url = new URL(req.url);
    const path = url.pathname;
    const method = req.method;

    switch (true) {
      case path === '/oauth/authorize' && method === 'GET':
        return await handleOAuthAuthorize(url);
      case path === '/oauth/token' && method === 'POST':
        return await handleOAuthToken(req);
      case path === '/oauth/validate' && method === 'POST':
        return await handleOAuthValidate(req);
      case path === '/api-keys' && method === 'POST':
        return await handleCreateAPIKey(req);
      case path === '/api-keys' && method === 'GET':
        return await handleListAPIKeys();
      case path === '/oauth/scopes' && method === 'GET':
        return await handleListScopes();
      case path.startsWith('/oauth/revoke') && method === 'POST':
        return await handleOAuthRevoke(req);
      default:
        return new Response(JSON.stringify({
          error: { code: 'NOT_FOUND', message: 'Endpoint not found' }
        }), {
          status: 404,
          headers: { ...corsHeaders, 'Content-Type': 'application/json' }
        });
    }

  } catch (error) {
    console.error('Auth Manager error:', error);
    return new Response(JSON.stringify({
      error: {
        code: 'AUTH_ERROR',
        message: 'Authentication error occurred',
        details: error.message
      }
    }), {
      status: 500,
      headers: { ...corsHeaders, 'Content-Type': 'application/json' }
    });
  }
});

// OAuth 2.0 Authorization Endpoint
async function handleOAuthAuthorize(url: URL) {
  const responseType = url.searchParams.get('response_type');
  const clientId = url.searchParams.get('client_id');
  const redirectUri = url.searchParams.get('redirect_uri');
  const scope = url.searchParams.get('scope') || '';
  const state = url.searchParams.get('state') || '';

  // Validar parámetros OAuth
  if (!responseType || !clientId || !redirectUri) {
    return new Response('Missing required OAuth parameters', { status: 400 });
  }

  if (responseType !== 'code') {
    return new Response(JSON.stringify({
      error: 'unsupported_response_type',
      error_description: 'Only authorization code flow is supported'
    }), {
      status: 400,
      headers: { ...corsHeaders, 'Content-Type': 'application/json' }
    });
  }

  // En producción, validar client_id contra registered applications
  const validClient = await validateClientId(clientId);
  if (!validClient) {
    return new Response(JSON.stringify({
      error: 'invalid_client',
      error_description: 'Invalid client_id'
    }), {
      status: 400,
      headers: { ...corsHeaders, 'Content-Type': 'application/json' }
    });
  }

  // Validar redirect_uri
  const validRedirect = await validateRedirectUri(clientId, redirectUri);
  if (!validRedirect) {
    return new Response(JSON.stringify({
      error: 'invalid_redirect_uri',
      error_description: 'Redirect URI not registered for this client'
    }), {
      status: 400,
      headers: { ...corsHeaders, 'Content-Type': 'application/json' }
    });
  }

  // Generar authorization code
  const authCode = generateSecureCode();
  const expiresAt = Date.now() + (5 * 60 * 1000); // 5 minutos

  // Almacenar código temporalmente
  await storeAuthorizationCode({
    code: authCode,
    client_id: clientId,
    redirect_uri: redirectUri,
    scope,
    state,
    expires_at: expiresAt
  });

  // Redirect con código de autorización
  const redirectUrl = new URL(redirectUri);
  redirectUrl.searchParams.set('code', authCode);
  if (state) {
    redirectUrl.searchParams.set('state', state);
  }

  return Response.redirect(redirectUrl.toString(), 302);
}

// OAuth 2.0 Token Endpoint
async function handleOAuthToken(req: Request) {
  const body = await req.json();
  const {
    grant_type,
    client_id,
    client_secret,
    code,
    redirect_uri,
    refresh_token
  } = body;

  // Validar grant_type
  if (grant_type === 'authorization_code') {
    return await handleAuthorizationCodeGrant(body);
  } else if (grant_type === 'refresh_token') {
    return await handleRefreshTokenGrant(body);
  } else if (grant_type === 'client_credentials') {
    return await handleClientCredentialsGrant(body);
  } else {
    return new Response(JSON.stringify({
      error: 'unsupported_grant_type',
      error_description: 'Unsupported grant type'
    }), {
      status: 400,
      headers: { ...corsHeaders, 'Content-Type': 'application/json' }
    });
  }
}

// Authorization Code Grant
async function handleAuthorizationCodeGrant(body: any) {
  const { client_id, client_secret, code, redirect_uri } = body;

  // Validar client credentials
  const validClient = await validateClientCredentials(client_id, client_secret);
  if (!validClient) {
    return new Response(JSON.stringify({
      error: 'invalid_client',
      error_description: 'Invalid client credentials'
    }), {
      status: 401,
      headers: { ...corsHeaders, 'Content-Type': 'application/json' }
    });
  }

  // Recuperar y validar authorization code
  const storedCode = await getAuthorizationCode(code);
  if (!storedCode) {
    return new Response(JSON.stringify({
      error: 'invalid_grant',
      error_description: 'Invalid or expired authorization code'
    }), {
      status: 400,
      headers: { ...corsHeaders, 'Content-Type': 'application/json' }
    });
  }

  // Validar redirect_uri y client_id
  if (storedCode.client_id !== client_id || storedCode.redirect_uri !== redirect_uri) {
    return new Response(JSON.stringify({
      error: 'invalid_grant',
      error_description: 'Authorization code does not match client or redirect URI'
    }), {
      status: 400,
      headers: { ...corsHeaders, 'Content-Type': 'application/json' }
    });
  }

  // Generar tokens
  const accessToken = await generateJWT(storedCode.scope, client_id);
  const refreshToken = generateRefreshToken();

  // Almacenar tokens
  await storeTokens({
    access_token: accessToken,
    refresh_token: refreshToken,
    client_id,
    scope: storedCode.scope,
    expires_in: 3600 // 1 hora
  });

  // Invalidar authorization code después del uso
  await invalidateAuthorizationCode(code);

  return new Response(JSON.stringify({
    access_token: accessToken,
    token_type: 'Bearer',
    expires_in: 3600,
    refresh_token: refreshToken,
    scope: storedCode.scope
  }), {
    status: 200,
    headers: { ...corsHeaders, 'Content-Type': 'application/json' }
  });
}

// Refresh Token Grant
async function handleRefreshTokenGrant(body: any) {
  const { client_id, client_secret, refresh_token } = body;

  // Validar client credentials
  const validClient = await validateClientCredentials(client_id, client_secret);
  if (!validClient) {
    return new Response(JSON.stringify({
      error: 'invalid_client',
      error_description: 'Invalid client credentials'
    }), {
      status: 401,
      headers: { ...corsHeaders, 'Content-Type': 'application/json' }
    });
  }

  // Validar refresh token
  const tokenData = await getRefreshToken(refresh_token);
  if (!tokenData || tokenData.client_id !== client_id) {
    return new Response(JSON.stringify({
      error: 'invalid_grant',
      error_description: 'Invalid refresh token'
    }), {
      status: 400,
      headers: { ...corsHeaders, 'Content-Type': 'application/json' }
    });
  }

  // Generar nuevo access token
  const accessToken = await generateJWT(tokenData.scope, client_id);

  // Almacenar nuevo token
  await storeTokens({
    access_token: accessToken,
    refresh_token: refresh_token,
    client_id,
    scope: tokenData.scope,
    expires_in: 3600
  });

  return new Response(JSON.stringify({
    access_token: accessToken,
    token_type: 'Bearer',
    expires_in: 3600,
    refresh_token: refresh_token,
    scope: tokenData.scope
  }), {
    status: 200,
    headers: { ...corsHeaders, 'Content-Type': 'application/json' }
  });
}

// Client Credentials Grant
async function handleClientCredentialsGrant(body: any) {
  const { client_id, client_secret, scope } = body;

  // Validar client credentials
  const validClient = await validateClientCredentials(client_id, client_secret);
  if (!validClient) {
    return new Response(JSON.stringify({
      error: 'invalid_client',
      error_description: 'Invalid client credentials'
    }), {
      status: 401,
      headers: { ...corsHeaders, 'Content-Type': 'application/json' }
    });
  }

  // Generar token para machine-to-machine
  const accessToken = await generateJWT(scope || 'api:read', client_id);

  await storeTokens({
    access_token: accessToken,
    client_id,
    scope: scope || 'api:read',
    expires_in: 3600
  });

  return new Response(JSON.stringify({
    access_token: accessToken,
    token_type: 'Bearer',
    expires_in: 3600,
    scope: scope || 'api:read'
  }), {
    status: 200,
    headers: { ...corsHeaders, 'Content-Type': 'application/json' }
  });
}

// Validar token
async function handleOAuthValidate(req: Request) {
  const { token } = await req.json();

  if (!token) {
    return new Response(JSON.stringify({
      error: 'invalid_request',
      error_description: 'Token is required'
    }), {
      status: 400,
      headers: { ...corsHeaders, 'Content-Type': 'application/json' }
    });
  }

  const tokenData = await validateToken(token);
  if (!tokenData) {
    return new Response(JSON.stringify({
      valid: false,
      error: 'invalid_token'
    }), {
      status: 200,
      headers: { ...corsHeaders, 'Content-Type': 'application/json' }
    });
  }

  return new Response(JSON.stringify({
    valid: true,
    client_id: tokenData.client_id,
    scope: tokenData.scope,
    expires_in: tokenData.expires_in
  }), {
    status: 200,
    headers: { ...corsHeaders, 'Content-Type': 'application/json' }
  });
}

// Crear API Key
async function handleCreateAPIKey(req: Request) {
  const {
    name,
    permissions,
    rate_limit = 1000,
    expires_at,
    ip_whitelist = []
  } = await req.json();

  // Generar API key
  const apiKey = `vk_live_${generateSecureString(20)}`;
  const apiSecret = generateSecureString(32);

  const keyData = {
    id: `key_${Date.now()}`,
    key: apiKey,
    secret: apiSecret,
    name,
    permissions,
    rate_limit,
    expires_at,
    ip_whitelist,
    status: 'active',
    created_at: new Date().toISOString()
  };

  // Almacenar en base de datos
  await createAPIKeyInDB(keyData);

  return new Response(JSON.stringify({
    id: keyData.id,
    name: keyData.name,
    key: apiKey,
    secret: apiSecret,
    permissions,
    rate_limit,
    created_at: keyData.created_at
  }), {
    status: 201,
    headers: { ...corsHeaders, 'Content-Type': 'application/json' }
  });
}

// Listar API Keys
async function handleListAPIKeys() {
  const keys = await getAPIKeysFromDB();
  
  // Ocultar secrets en la respuesta
  const sanitizedKeys = keys.map(key => ({
    id: key.id,
    name: key.name,
    key: key.key.substring(0, 12) + '...',
    permissions: key.permissions,
    rate_limit: key.rate_limit,
    status: key.status,
    created_at: key.created_at,
    last_used: key.last_used
  }));

  return new Response(JSON.stringify({
    keys: sanitizedKeys,
    total: keys.length
  }), {
    status: 200,
    headers: { ...corsHeaders, 'Content-Type': 'application/json' }
  });
}

// Listar scopes disponibles
async function handleListScopes() {
  const scopes = [
    {
      scope: 'products.read',
      description: 'Read access to products',
      resource: '/api/v1/products',
      actions: ['GET']
    },
    {
      scope: 'products.write',
      description: 'Write access to products',
      resource: '/api/v1/products',
      actions: ['POST', 'PUT', 'PATCH', 'DELETE']
    },
    {
      scope: 'inventory.read',
      description: 'Read access to inventory',
      resource: '/api/v1/inventory',
      actions: ['GET']
    },
    {
      scope: 'inventory.write',
      description: 'Write access to inventory',
      resource: '/api/v1/inventory',
      actions: ['POST', 'PUT', 'PATCH']
    },
    {
      scope: 'orders.read',
      description: 'Read access to orders',
      resource: '/api/v1/orders',
      actions: ['GET']
    },
    {
      scope: 'orders.write',
      description: 'Write access to orders',
      resource: '/api/v1/orders',
      actions: ['POST', 'PUT', 'PATCH', 'DELETE']
    },
    {
      scope: 'analytics.read',
      description: 'Read access to analytics',
      resource: '/api/v1/analytics',
      actions: ['GET']
    },
    {
      scope: 'admin',
      description: 'Full administrative access',
      resource: '*',
      actions: ['*']
    }
  ];

  return new Response(JSON.stringify({
    scopes
  }), {
    status: 200,
    headers: { ...corsHeaders, 'Content-Type': 'application/json' }
  });
}

// Revocar token
async function handleOAuthRevoke(req: Request) {
  const { token, token_type_hint = 'access_token' } = await req.json();

  // En producción, validar client credentials primero
  // await validateRevocationRequest(req);

  await revokeToken(token, token_type_hint);

  return new Response(JSON.stringify({
    revoked: true
  }), {
    status: 200,
    headers: { ...corsHeaders, 'Content-Type': 'application/json' }
  });
}

// Funciones auxiliares
function generateSecureCode(): string {
  return generateSecureString(32);
}

function generateRefreshToken(): string {
  return generateSecureString(64);
}

function generateSecureString(length: number): string {
  const chars = 'ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789';
  let result = '';
  const randomValues = new Uint8Array(length);
  crypto.getRandomValues(randomValues);
  
  for (let i = 0; i < length; i++) {
    result += chars[randomValues[i] % chars.length];
  }
  
  return result;
}

async function generateJWT(scope: string, clientId: string): Promise<string> {
  const header = {
    alg: 'HS256',
    typ: 'JWT'
  };

  const payload = {
    iss: 'valve-inventory-api',
    sub: clientId,
    aud: 'api.valve-inventory.com',
    scope,
    iat: Math.floor(Date.now() / 1000),
    exp: Math.floor(Date.now() / 1000) + 3600 // 1 hora
  };

  const encoder = new TextEncoder();
  const encodedHeader = btoa(JSON.stringify(header)).replace(/=/g, '').replace(/\+/g, '-').replace(/\//g, '_');
  const encodedPayload = btoa(JSON.stringify(payload)).replace(/=/g, '').replace(/\+/g, '-').replace(/\//g, '_');
  
  const data = `${encodedHeader}.${encodedPayload}`;
  const secret = await getJWTSecret();
  
  const key = await crypto.subtle.importKey(
    'raw',
    encoder.encode(secret),
    { name: 'HMAC', hash: 'SHA-256' },
    false,
    ['sign']
  );

  const signature = await crypto.subtle.sign('HMAC', key, encoder.encode(data));
  const encodedSignature = btoa(String.fromCharCode(...new Uint8Array(signature)))
    .replace(/=/g, '').replace(/\+/g, '-').replace(/\//g, '_');

  return `${data}.${encodedSignature}`;
}

// Simulaciones de base de datos
async function validateClientId(clientId: string): Promise<boolean> {
  const validClients = ['valve-inventory-client', 'mobile-app-client', 'web-app-client'];
  return validClients.includes(clientId);
}

async function validateRedirectUri(clientId: string, redirectUri: string): Promise<boolean> {
  const redirectUris = {
    'valve-inventory-client': ['https://app.valve-inventory.com/callback'],
    'mobile-app-client': ['valveinventory://callback'],
    'web-app-client': ['https://web.valve-inventory.com/callback']
  };
  
  const clientUris = redirectUris[clientId as keyof typeof redirectUris] || [];
  return clientUris.includes(redirectUri);
}

async function validateClientCredentials(clientId: string, clientSecret: string): Promise<boolean> {
  // Simular validación de credenciales
  const validClients = {
    'valve-inventory-client': 'secret_' + clientId,
    'mobile-app-client': 'secret_' + clientId,
    'web-app-client': 'secret_' + clientId
  };
  
  return validClients[clientId as keyof typeof validClients] === clientSecret;
}

async function storeAuthorizationCode(data: any): Promise<void> {
  console.log('Stored authorization code:', data.code);
  // En producción, almacenar temporalmente en Redis o similar
}

async function getAuthorizationCode(code: string): Promise<any | null> {
  // Simular recuperación de código
  if (code === 'test_auth_code') {
    return {
      code,
      client_id: 'valve-inventory-client',
      redirect_uri: 'https://app.valve-inventory.com/callback',
      scope: 'products.read inventory.read',
      expires_at: Date.now() + (5 * 60 * 1000)
    };
  }
  return null;
}

async function invalidateAuthorizationCode(code: string): Promise<void> {
  console.log('Invalidated authorization code:', code);
}

async function storeTokens(data: any): Promise<void> {
  console.log('Stored tokens:', data.access_token.substring(0, 20) + '...');
  // En producción, almacenar en base de datos
}

async function getRefreshToken(refreshToken: string): Promise<any | null> {
  // Simular recuperación de refresh token
  if (refreshToken === 'test_refresh_token') {
    return {
      refresh_token: refreshToken,
      client_id: 'valve-inventory-client',
      scope: 'products.read inventory.read'
    };
  }
  return null;
}

async function validateToken(token: string): Promise<any | null> {
  // Simular validación de JWT
  if (token === 'valid_jwt_token') {
    return {
      client_id: 'valve-inventory-client',
      scope: 'products.read inventory.read',
      expires_in: 3000
    };
  }
  return null;
}

async function revokeToken(token: string, tokenType: string): Promise<void> {
  console.log('Revoked token:', token.substring(0, 20) + '...');
  // En producción, marcar token como revocado en base de datos
}

async function getJWTSecret(): Promise<string> {
  // En producción, obtener secret de variable de entorno o KMS
  return 'super-secret-jwt-key-for-demo-purposes-only';
}

async function createAPIKeyInDB(keyData: any): Promise<void> {
  console.log('Created API key:', keyData.id);
  // En producción, insertar en api_keys table
}

async function getAPIKeysFromDB(): Promise<any[]> {
  return [
    {
      id: 'key_001',
      key: 'vk_live_abc123def456ghi789',
      name: 'Production App',
      permissions: ['products.read', 'inventory.read', 'orders.read'],
      rate_limit: 1000,
      status: 'active',
      created_at: '2024-01-15T10:00:00Z',
      last_used: '2024-11-02T21:30:00Z'
    },
    {
      id: 'key_002',
      key: 'vk_live_xyz789uvw012rst345',
      name: 'Mobile App',
      permissions: ['products.read', 'inventory.read'],
      rate_limit: 500,
      status: 'active',
      created_at: '2024-01-20T14:30:00Z',
      last_used: '2024-11-02T21:00:00Z'
    }
  ];
}