// Edge Function para configuración y verificación de 2FA (Two-Factor Authentication)
// Usa algoritmo TOTP (Time-based One-Time Password) RFC 6238

import { serve } from 'https://deno.land/std@0.168.0/http/server.ts'
import { createClient } from 'https://esm.sh/@supabase/supabase-js@2.78.0'

const corsHeaders = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Headers': 'authorization, x-client-info, apikey, content-type',
  'Access-Control-Allow-Methods': 'POST, OPTIONS',
}

// Implementación TOTP simplificada (sin dependencias externas)
function base32Decode(base32: string): Uint8Array {
  const alphabet = 'ABCDEFGHIJKLMNOPQRSTUVWXYZ234567';
  const cleanedBase32 = base32.replace(/=+$/, '').toUpperCase();
  let bits = '';
  
  for (const char of cleanedBase32) {
    const val = alphabet.indexOf(char);
    if (val === -1) throw new Error('Invalid base32 character');
    bits += val.toString(2).padStart(5, '0');
  }
  
  const bytes = new Uint8Array(Math.floor(bits.length / 8));
  for (let i = 0; i < bytes.length; i++) {
    bytes[i] = parseInt(bits.slice(i * 8, (i + 1) * 8), 2);
  }
  
  return bytes;
}

async function hmacSha1(key: Uint8Array, message: Uint8Array): Promise<Uint8Array> {
  const cryptoKey = await crypto.subtle.importKey(
    'raw',
    key,
    { name: 'HMAC', hash: 'SHA-1' },
    false,
    ['sign']
  );
  const signature = await crypto.subtle.sign('HMAC', cryptoKey, message);
  return new Uint8Array(signature);
}

function generateTOTP(secret: string, timeStep = 30): string {
  const key = base32Decode(secret);
  const time = Math.floor(Date.now() / 1000 / timeStep);
  const timeBuffer = new Uint8Array(8);
  const view = new DataView(timeBuffer.buffer);
  view.setBigUint64(0, BigInt(time), false);
  
  return hmacSha1(key, timeBuffer).then(hash => {
    const offset = hash[hash.length - 1] & 0x0f;
    const truncated = (
      ((hash[offset] & 0x7f) << 24) |
      ((hash[offset + 1] & 0xff) << 16) |
      ((hash[offset + 2] & 0xff) << 8) |
      (hash[offset + 3] & 0xff)
    );
    const code = (truncated % 1000000).toString().padStart(6, '0');
    return code;
  });
}

async function verifyTOTP(secret: string, token: string, window = 1): Promise<boolean> {
  const timeStep = 30;
  const currentTime = Math.floor(Date.now() / 1000 / timeStep);
  
  // Verificar ventana de tiempo (permite códigos de ±window períodos)
  for (let i = -window; i <= window; i++) {
    const adjustedTime = currentTime + i;
    const timeBuffer = new Uint8Array(8);
    const view = new DataView(timeBuffer.buffer);
    view.setBigUint64(0, BigInt(adjustedTime), false);
    
    const key = base32Decode(secret);
    const hash = await hmacSha1(key, timeBuffer);
    const offset = hash[hash.length - 1] & 0x0f;
    const truncated = (
      ((hash[offset] & 0x7f) << 24) |
      ((hash[offset + 1] & 0xff) << 16) |
      ((hash[offset + 2] & 0xff) << 8) |
      (hash[offset + 3] & 0xff)
    );
    const code = (truncated % 1000000).toString().padStart(6, '0');
    
    if (code === token) {
      return true;
    }
  }
  
  return false;
}

function generateSecret(): string {
  const alphabet = 'ABCDEFGHIJKLMNOPQRSTUVWXYZ234567';
  const length = 32;
  let secret = '';
  const randomBytes = crypto.getRandomValues(new Uint8Array(length));
  
  for (let i = 0; i < length; i++) {
    secret += alphabet[randomBytes[i] % alphabet.length];
  }
  
  return secret;
}

function generateQRCodeDataURL(secret: string, email: string): string {
  const issuer = 'Valve Inventory';
  const otpauthURL = `otpauth://totp/${encodeURIComponent(issuer)}:${encodeURIComponent(email)}?secret=${secret}&issuer=${encodeURIComponent(issuer)}`;
  
  // Generar QR code como data URL (implementación simplificada)
  // En producción, usar una librería de QR
  const qrData = encodeURIComponent(otpauthURL);
  return `https://api.qrserver.com/v1/create-qr-code/?size=300x300&data=${qrData}`;
}

serve(async (req) => {
  // Manejar OPTIONS para CORS
  if (req.method === 'OPTIONS') {
    return new Response(null, { status: 200, headers: corsHeaders })
  }

  try {
    const supabaseClient = createClient(
      Deno.env.get('SUPABASE_URL') ?? '',
      Deno.env.get('SUPABASE_SERVICE_ROLE_KEY') ?? ''
    )

    const { action, user_id, email, secret, code } = await req.json()

    // Verificar autenticación
    const authHeader = req.headers.get('Authorization')
    if (!authHeader) {
      throw new Error('No authorization header')
    }

    if (action === 'generate') {
      // Generar nuevo secreto y QR code
      const newSecret = generateSecret()
      const qrCodeURL = generateQRCodeDataURL(newSecret, email)

      return new Response(
        JSON.stringify({
          secret: newSecret,
          qrCode: qrCodeURL,
        }),
        { headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
      )
    } 
    
    else if (action === 'verify') {
      // Verificar código TOTP
      const isValid = await verifyTOTP(secret, code)

      return new Response(
        JSON.stringify({
          valid: isValid,
        }),
        { headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
      )
    }
    
    else {
      throw new Error('Invalid action')
    }
  } catch (error) {
    console.error('Error in two-factor-setup:', error)
    return new Response(
      JSON.stringify({
        error: {
          code: 'FUNCTION_ERROR',
          message: error.message || 'Internal server error',
        },
      }),
      {
        status: 500,
        headers: { ...corsHeaders, 'Content-Type': 'application/json' },
      }
    )
  }
})
