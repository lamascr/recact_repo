// Edge Function para enviar notificaciones push a usuarios suscritos

import { serve } from 'https://deno.land/std@0.168.0/http/server.ts'
import { createClient } from 'https://esm.sh/@supabase/supabase-js@2.78.0'

const corsHeaders = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Headers': 'authorization, x-client-info, apikey, content-type',
  'Access-Control-Allow-Methods': 'POST, OPTIONS',
}

interface PushMessage {
  title: string
  body: string
  icon?: string
  badge?: string
  data?: any
  actions?: Array<{ action: string; title: string }>
}

serve(async (req) => {
  if (req.method === 'OPTIONS') {
    return new Response(null, { status: 200, headers: corsHeaders })
  }

  try {
    const supabaseClient = createClient(
      Deno.env.get('SUPABASE_URL') ?? '',
      Deno.env.get('SUPABASE_SERVICE_ROLE_KEY') ?? ''
    )

    const { user_ids, message, notification_type = 'general' } = await req.json()

    // Verificar autenticación
    const authHeader = req.headers.get('Authorization')
    if (!authHeader) {
      throw new Error('No authorization header')
    }

    // Obtener suscripciones de los usuarios
    const { data: subscriptions, error: subError } = await supabaseClient
      .from('push_subscriptions')
      .select('*')
      .in('user_id', user_ids || [])

    if (subError) throw subError

    if (!subscriptions || subscriptions.length === 0) {
      return new Response(
        JSON.stringify({ message: 'No subscriptions found', sent: 0 }),
        { headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
      )
    }

    // Preparar mensaje de notificación
    const pushMessage: PushMessage = {
      title: message.title || 'Valve Inventory',
      body: message.body || '',
      icon: message.icon || '/icons/icon-192x192.png',
      badge: message.badge || '/icons/icon-72x72.png',
      data: {
        type: notification_type,
        timestamp: new Date().toISOString(),
        ...(message.data || {}),
      },
    }

    // Enviar notificaciones (implementación simplificada)
    // En producción, usar web-push library o servicio de push
    const results = []
    
    for (const subscription of subscriptions) {
      try {
        // Aquí iría la lógica real de envío de push notifications
        // usando web-push library con VAPID keys
        
        // Por ahora, solo registramos la notificación
        const { error: notifError } = await supabaseClient
          .from('notifications')
          .insert({
            user_id: subscription.user_id,
            title: pushMessage.title,
            message: pushMessage.body,
            type: notification_type,
            data: pushMessage.data,
            read: false,
          })

        if (notifError) {
          console.error('Error saving notification:', notifError)
          results.push({ success: false, user_id: subscription.user_id })
        } else {
          results.push({ success: true, user_id: subscription.user_id })
        }
      } catch (error) {
        console.error('Error processing subscription:', error)
        results.push({ success: false, user_id: subscription.user_id })
      }
    }

    const successCount = results.filter(r => r.success).length

    return new Response(
      JSON.stringify({
        message: 'Push notifications processed',
        sent: successCount,
        total: results.length,
        results,
      }),
      { headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
    )
  } catch (error) {
    console.error('Error in push-notification-sender:', error)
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
